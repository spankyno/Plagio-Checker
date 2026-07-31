import type { SourceCandidate } from "../types";
import { fetchWithTimeout, truncate } from "./utils";

/**
 * Busca trabajos académicos en OpenAlex (API pública gratuita, sin clave).
 * Docs: https://docs.openalex.org/api-entities/works/search-works
 */
export async function searchOpenAlex(query: string): Promise<SourceCandidate[]> {
  const url = new URL("https://api.openalex.org/works");
  url.searchParams.set("search", query);
  url.searchParams.set("per-page", "5");
  // "mailto" es una buena práctica de OpenAlex para entrar en el pool "polite".
  url.searchParams.set("mailto", "plagio-checker@example.com");

  const res = await fetchWithTimeout(url.toString());
  const data = await res.json();

  interface OpenAlexItem {
    id: string;
    title?: string;
    display_name?: string;
    doi?: string;
    abstract_inverted_index?: Record<string, number[]>;
    publication_year?: number;
  }

  const results: OpenAlexItem[] = data?.results ?? [];
  return results.map((item) => ({
    id: `openalex-${item.id}`,
    provider: "openalex" as const,
    title: item.title ?? item.display_name ?? "Sin título",
    url: item.doi ? `https://doi.org/${item.doi.replace("https://doi.org/", "")}` : item.id,
    snippet: truncate(reconstructAbstract(item.abstract_inverted_index) ?? item.title ?? ""),
    publishedYear: item.publication_year ?? undefined,
  }));
}

/**
 * OpenAlex devuelve el abstract como un índice invertido (palabra -> posiciones)
 * para evitar problemas de derechos de autor. Lo reconstruimos para poder
 * compararlo por similitud de texto.
 */
function reconstructAbstract(invertedIndex: Record<string, number[]> | undefined): string | null {
  if (!invertedIndex) return null;
  const positions: [number, string][] = [];
  for (const [word, indices] of Object.entries(invertedIndex)) {
    for (const idx of indices) positions.push([idx, word]);
  }
  positions.sort((a, b) => a[0] - b[0]);
  return positions.map(([, word]) => word).join(" ");
}
