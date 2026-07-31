import type { SourceCandidate } from "../types";
import { fetchWithTimeout, truncate } from "./utils";

/**
 * Tavily es una API de búsqueda pensada para agentes/LLMs, con free tier de
 * créditos al registrarte. Se activa solo si TAVILY_API_KEY está definida.
 * Es otra fuente más de "web general", en la misma categoría que Serper y
 * Google CSE — diversificar aquí ayuda a que un fallo o límite de una de
 * ellas no deje sin cobertura la búsqueda de contenido no académico.
 */
export async function searchTavily(query: string): Promise<SourceCandidate[]> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return [];

  const res = await fetchWithTimeout(
    "https://api.tavily.com/search",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: "basic",
        max_results: 8,
      }),
    },
    7000
  );
  const data = await res.json();

  interface TavilyResult {
    title: string;
    url: string;
    content?: string;
  }

  const results: TavilyResult[] = data?.results ?? [];
  return results.map((item) => ({
    id: `tavily-${hashKey(item.url)}`,
    provider: "tavily" as const,
    title: item.title,
    url: item.url,
    snippet: truncate(item.content ?? item.title),
  }));
}

function hashKey(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}
