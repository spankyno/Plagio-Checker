import { Redis } from "@upstash/redis";

/**
 * Capa de caché agresiva para resultados de búsqueda y otras respuestas
 * costosas. Usa Upstash Redis (free tier) si hay credenciales configuradas;
 * si no, cae a un Map en memoria (válido solo durante la vida de la instancia
 * serverless, suficiente para desarrollo local o despliegues sin KV).
 */

let redis: Redis | null = null;
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  redis = new Redis({
    url: process.env.UPSTASH_REDIS_REST_URL,
    token: process.env.UPSTASH_REDIS_REST_TOKEN,
  });
}

interface MemoryEntry {
  value: unknown;
  expiresAt: number;
}

const memoryStore = new Map<string, MemoryEntry>();

export async function getCached<T>(key: string): Promise<T | null> {
  try {
    if (redis) {
      const value = await redis.get<T>(key);
      return value ?? null;
    }
    const entry = memoryStore.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      memoryStore.delete(key);
      return null;
    }
    return entry.value as T;
  } catch {
    // La caché nunca debe romper el flujo principal.
    return null;
  }
}

export async function setCached<T>(key: string, value: T, ttlSeconds: number): Promise<void> {
  try {
    if (redis) {
      await redis.set(key, value, { ex: ttlSeconds });
      return;
    }
    memoryStore.set(key, { value, expiresAt: Date.now() + ttlSeconds * 1000 });
  } catch {
    // Ignorar errores de caché: no debe afectar la detección.
  }
}

export function isRedisConfigured(): boolean {
  return redis !== null;
}
