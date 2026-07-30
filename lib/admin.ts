import { isClerkConfigured } from "./clerk-config";

/**
 * Determina si la petición actual tiene acceso de administrador al panel.
 *
 * - Con Clerk configurado: el usuario debe haber iniciado sesión y su ID de
 *   Clerk debe estar en la variable ADMIN_USER_IDS (lista separada por
 *   comas). Encuentra tu ID en el panel de Clerk → Users → tu usuario.
 * - Sin Clerk: se exige un token compartido por query string (?token=...)
 *   que debe coincidir con ADMIN_PANEL_TOKEN. Si esa variable no está
 *   configurada, el panel queda inaccesible por defecto (fail-closed).
 */
export async function isAdminRequest(providedToken?: string | null): Promise<boolean> {
  if (isClerkConfigured) {
    try {
      const { auth } = await import("@clerk/nextjs/server");
      const { userId } = await auth();
      if (!userId) return false;

      const allowedIds = (process.env.ADMIN_USER_IDS ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      return allowedIds.includes(userId);
    } catch {
      return false;
    }
  }

  const adminToken = process.env.ADMIN_PANEL_TOKEN;
  if (!adminToken) return false;
  return providedToken === adminToken;
}
