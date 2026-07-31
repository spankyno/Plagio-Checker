import { isClerkConfigured } from "./clerk-config";
import { getCached, setCached } from "./cache";
import { PLAN_LIMITS, type PlanId } from "./plans";

export interface QuotaStatus {
  plan: PlanId;
  used: number;
  limit: number | null; // null = ilimitado
  remaining: number | null;
  allowed: boolean;
  identifier: string; // clave usada para contar (userId o IP), para logs
}

/**
 * Determina el plan del visitante actual:
 * - Sin Clerk configurado: siempre "anonimo" (comportamiento previo).
 * - Con Clerk pero sin sesión: "anonimo", contado por IP.
 * - Con sesión: "pro" si su publicMetadata.plan === "pro" (lo marca el
 *   propietario del sitio manualmente desde el panel de Clerk), si no
 *   "registrado".
 */
export async function resolvePlan(ip: string): Promise<{ plan: PlanId; identifier: string }> {
  if (!isClerkConfigured) {
    return { plan: "anonimo", identifier: `ip:${ip}` };
  }

  try {
    // Import dinámico: evita que @clerk/nextjs se ejecute/valide claves
    // cuando Clerk no está configurado en absoluto.
    const { auth, clerkClient } = await import("@clerk/nextjs/server");
    const { userId } = await auth();

    if (!userId) {
      return { plan: "anonimo", identifier: `ip:${ip}` };
    }

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const isPro = user.publicMetadata?.plan === "pro";

    return { plan: isPro ? "pro" : "registrado", identifier: `user:${userId}` };
  } catch {
    // Si Clerk falla por cualquier motivo, degradamos a anónimo por IP en
    // vez de romper la comprobación de plagio.
    return { plan: "anonimo", identifier: `ip:${ip}` };
  }
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10); // YYYY-MM-DD (UTC)
}

/**
 * Comprueba si el visitante puede hacer una comprobación hoy y, si puede,
 * consume una unidad de su cuota. Debe llamarse solo después de validar la
 * petición (para no gastar cuota en peticiones inválidas).
 */
export async function consumeQuotaFor(plan: PlanId, identifier: string): Promise<QuotaStatus> {
  const limit = PLAN_LIMITS[plan];

  if (limit === null) {
    return { plan, used: 0, limit: null, remaining: null, allowed: true, identifier };
  }

  const key = `quota:${identifier}:${todayKey()}`;
  const current = (await getCached<number>(key)) ?? 0;

  if (current >= limit) {
    return { plan, used: current, limit, remaining: 0, allowed: false, identifier };
  }

  const next = current + 1;
  // TTL de 36h: cubre el día completo más margen por husos horarios; la
  // propia clave ya incluye la fecha, así que expira de forma natural.
  await setCached(key, next, 60 * 60 * 36);

  return {
    plan,
    used: next,
    limit,
    remaining: Math.max(0, limit - next),
    allowed: true,
    identifier,
  };
}

/** Atajo cuando no se necesita reutilizar el plan ya resuelto por separado. */
export async function checkAndConsumeQuota(ip: string): Promise<QuotaStatus> {
  const { plan, identifier } = await resolvePlan(ip);
  return consumeQuotaFor(plan, identifier);
}
