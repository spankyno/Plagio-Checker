import { getCached, setCached, isRedisConfigured } from "./cache";
import type { PlagiarismReport, SourceProvider } from "./types";
import type { PlanId } from "./plans";

/**
 * Log de observabilidad para el panel de administración.
 *
 * IMPORTANTE: nunca se guarda el texto analizado, ni siquiera un fragmento.
 * Solo metadatos del procesamiento (cuántas fuentes, cuánto tardó, qué
 * resultado dio), coherente con la promesa de "no almacenamos tu texto".
 *
 * Persistencia: si hay Upstash Redis configurado, se guarda en una lista
 * acotada (últimas 200 entradas) que sobrevive entre invocaciones
 * serverless. Sin Redis, se guarda solo en memoria del proceso actual
 * (válido en desarrollo local; en Vercet sin Redis el panel solo mostrará
 * lo ocurrido en la instancia todavía "caliente").
 */

export interface LogEntry {
  id: string;
  timestamp: string;
  wordCount: number;
  sentenceCount: number;
  providersQueried: SourceProvider[];
  providersFailed: SourceProvider[];
  candidatesFound: number;
  candidatesWithFullText: number;
  sourcesMatched: number;
  originalityPercent: number;
  plagiarismPercent: number;
  aiProbability: number;
  aiMethod: string;
  processingTimeMs: number;
  plan: PlanId;
  turnstile: "verificado" | "no-configurado" | "fallido";
  cacheBackend: "redis" | "memoria";
  identifierHash: string; // hash corto del IP/userId, no reversible a datos personales
}

const LOG_LIST_KEY = "observabilidad:log";
const MAX_ENTRIES = 200;

const memoryLog: LogEntry[] = [];

export async function recordCheckLog(entry: Omit<LogEntry, "id" | "timestamp">): Promise<void> {
  const fullEntry: LogEntry = {
    ...entry,
    id: cryptoRandomId(),
    timestamp: new Date().toISOString(),
  };

  try {
    if (isRedisConfigured()) {
      const current = (await getCached<LogEntry[]>(LOG_LIST_KEY)) ?? [];
      const next = [fullEntry, ...current].slice(0, MAX_ENTRIES);
      await setCached(LOG_LIST_KEY, next, 60 * 60 * 24 * 30);
    } else {
      memoryLog.unshift(fullEntry);
      memoryLog.length = Math.min(memoryLog.length, MAX_ENTRIES);
    }
  } catch {
    // El logging nunca debe romper el flujo principal de la comprobación.
  }
}

export async function getRecentLogs(): Promise<LogEntry[]> {
  try {
    if (isRedisConfigured()) {
      return (await getCached<LogEntry[]>(LOG_LIST_KEY)) ?? [];
    }
    return memoryLog;
  } catch {
    return [];
  }
}

export function buildLogEntryFromReport(
  report: PlagiarismReport,
  extra: {
    plan: PlanId;
    turnstile: LogEntry["turnstile"];
    identifierHash: string;
  }
): Omit<LogEntry, "id" | "timestamp"> {
  return {
    wordCount: report.stats.wordCount,
    sentenceCount: report.stats.sentenceCount,
    providersQueried: report.stats.sourcesQueried,
    providersFailed: report.stats.sourcesFailed,
    candidatesFound: report.stats.candidatesFound,
    candidatesWithFullText: report.stats.candidatesWithFullText,
    sourcesMatched: report.sources.length,
    originalityPercent: report.originalityPercent,
    plagiarismPercent: report.plagiarismPercent,
    aiProbability: report.aiDetection.aiProbability,
    aiMethod: report.aiDetection.method,
    processingTimeMs: report.stats.processingTimeMs,
    cacheBackend: isRedisConfigured() ? "redis" : "memoria",
    ...extra,
  };
}

export function hashIdentifier(identifier: string): string {
  let hash = 0;
  for (let i = 0; i < identifier.length; i++) {
    hash = (hash * 31 + identifier.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

function cryptoRandomId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
