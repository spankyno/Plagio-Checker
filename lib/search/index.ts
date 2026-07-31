import type { SourceCandidate, SourceProvider } from "../types";
import { getCached, setCached } from "../cache";
import { searchDuckDuckGo } from "./duckduckgo";
import { searchSerper } from "./serper";
import { searchGoogleCse } from "./googleCse";
import { searchTavily } from "./tavily";
import { searchSemanticScholar } from "./semanticScholar";
import { searchOpenAlex } from "./openAlex";
import { searchCrossref } from "./crossref";
import { searchArxiv } from "./arxiv";
import { searchWikipedia } from "./wikipedia";

export type ProviderFn = (query: string) => Promise<SourceCandidate[]>;

export const PROVIDERS: Record<SourceProvider, ProviderFn> = {
  duckduckgo: searchDuckDuckGo,
  serper: searchSerper,
  google_cse: searchGoogleCse,
  tavily: searchTavily,
  semantic_scholar: searchSemanticScholar,
  openalex: searchOpenAlex,
  crossref: searchCrossref,
  arxiv: searchArxiv,
  wikipedia: searchWikipedia,
};

/**
 * Serper, Google CSE y Tavily requieren credenciales; si no están
 * configuradas, se excluyen del conjunto de proveedores activos en vez de
 * fallar en cada consulta.
 */
function activeProviders(requested: SourceProvider[]): SourceProvider[] {
  return requested.filter((p) => {
    if (p === "serper") return Boolean(process.env.SERPER_API_KEY);
    if (p === "google_cse") {
      return Boolean(process.env.GOOGLE_CSE_API_KEY && process.env.GOOGLE_CSE_ENGINE_ID);
    }
    if (p === "tavily") return Boolean(process.env.TAVILY_API_KEY);
    return true;
  });
}

export interface AggregatedSearchResult {
  candidates: SourceCandidate[];
  queried: SourceProvider[];
  failed: SourceProvider[];
}

/**
 * Ejecuta todas las fuentes en paralelo para una lista de queries
 * (fragmentos representativos del texto del usuario), con caché agresiva
 * por (proveedor, query) y tolerancia a fallos individuales.
 */
export async function searchAllSources(
  queries: string[],
  enabledProviders: SourceProvider[] = Object.keys(PROVIDERS) as SourceProvider[]
): Promise<AggregatedSearchResult> {
  const providers = activeProviders(enabledProviders);
  const failed = new Set<SourceProvider>();
  const queried = new Set<SourceProvider>();
  const seen = new Map<string, SourceCandidate>();

  const tasks: Promise<void>[] = [];

  for (const provider of providers) {
    for (const query of queries) {
      queried.add(provider);
      tasks.push(
        runOne(provider, query).then((results) => {
          for (const r of results) {
            if (!seen.has(r.id)) seen.set(r.id, r);
          }
        }).catch(() => {
          failed.add(provider);
        })
      );
    }
  }

  await Promise.allSettled(tasks);

  return {
    candidates: Array.from(seen.values()),
    queried: Array.from(queried),
    failed: Array.from(failed),
  };
}

async function runOne(provider: SourceProvider, query: string): Promise<SourceCandidate[]> {
  const cacheKey = `search:${provider}:${normalizeQueryForCache(query)}`;
  const cached = await getCached<SourceCandidate[]>(cacheKey);
  if (cached) return cached;

  const fn = PROVIDERS[provider];
  const results = await fn(query);

  // Cache agresiva (24h) para maximizar el aprovechamiento de free tiers.
  await setCached(cacheKey, results, 60 * 60 * 24);
  return results;
}

function normalizeQueryForCache(query: string): string {
  return query.toLowerCase().trim().slice(0, 120);
}
