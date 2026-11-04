import { NextRequest, NextResponse } from "next/server";
import { Redis } from "@upstash/redis";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Keep-alive de Upstash Redis.
 * Vercel Cron llama a este endpoint periódicamente para evitar que el free
 * tier elimine la base por inactividad (~30 días sin comandos).
 *
 * Protección: solo acepta peticiones con
 *   Authorization: Bearer <CRON_SECRET>
 * (Vercel inyecta este header automáticamente cuando defines el cron).
 */
export async function GET(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, error: "CRON_SECRET no configurado" },
      { status: 500 }
    );
  }

  const auth = req.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false, error: "No autorizado" }, { status: 401 });
  }

  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return NextResponse.json(
      { ok: false, error: "Upstash no configurado", redis: false },
      { status: 200 } // No fallar el cron si Redis no está; simplemente no hace nada
    );
  }

  try {
    const redis = new Redis({ url, token });
    // PING es el comando más ligero. También escribimos una clave con TTL
    // corto por si en el futuro queremos comprobar el último ping desde el panel.
    const pong = await redis.ping();
    await redis.set("plagio-checker:keepalive", new Date().toISOString(), { ex: 60 * 60 * 24 * 14 });

    return NextResponse.json({
      ok: true,
      redis: true,
      pong,
      at: new Date().toISOString(),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Error desconocido";
    return NextResponse.json(
      { ok: false, redis: true, error: message },
      { status: 500 }
    );
  }
}
