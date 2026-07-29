import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

/**
 * Rate limiting por IP. En producción (Vercel + Upstash Redis configurado)
 * usa una ventana deslizante distribuida. Sin configurar, cae a un limitador
 * en memoria por instancia (útil en desarrollo, no es 100% preciso en
 * despliegues serverless multi-instancia, pero evita bloquear el proyecto
 * para quien despliegue sin Redis).
 */

const MAX_REQUESTS = Number(process.env.RATE_LIMIT_MAX ?? 10);
const WINDOW_SECONDS = Number(process.env.RATE_LIMIT_WINDOW_SECONDS ?? 3600);

let ratelimit: Ratelimit | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  const redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
  ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(MAX_REQUESTS, `${WINDOW_SECONDS} s`),
    prefix: "plagio-checker:ratelimit",
  });
}

interface MemoryBucket {
  count: number;
  resetAt: number;
}
const memoryBuckets = new Map<string, MemoryBucket>();

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  limit: number;
  resetAt: number;
}

export async function checkRateLimit(identifier: string): Promise<RateLimitResult> {
  if (ratelimit) {
    const result = await ratelimit.limit(identifier);
    return {
      success: result.success,
      remaining: result.remaining,
      limit: result.limit,
      resetAt: result.reset,
    };
  }

  // Fallback en memoria.
  const now = Date.now();
  const bucket = memoryBuckets.get(identifier);

  if (!bucket || now > bucket.resetAt) {
    memoryBuckets.set(identifier, { count: 1, resetAt: now + WINDOW_SECONDS * 1000 });
    return { success: true, remaining: MAX_REQUESTS - 1, limit: MAX_REQUESTS, resetAt: now + WINDOW_SECONDS * 1000 };
  }

  if (bucket.count >= MAX_REQUESTS) {
    return { success: false, remaining: 0, limit: MAX_REQUESTS, resetAt: bucket.resetAt };
  }

  bucket.count++;
  return {
    success: true,
    remaining: MAX_REQUESTS - bucket.count,
    limit: MAX_REQUESTS,
    resetAt: bucket.resetAt,
  };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "desconocida";
}
