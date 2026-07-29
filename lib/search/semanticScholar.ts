import type { SourceCandidate } from "../types";
import { fetchWithTimeout, truncate } from "./utils";

/**
 * Busca artículos académicos en Semantic Scholar (API pública gratuita).
 * Docs: https://api.semanticscholar.org/api-docs/graph
 */
export async function searchSemanticScholar(query: string): Promise<SourceCandidate[]> {
  const url = new URL("https://api.semanticscholar.org/graph/v1/paper/search");
  url.searchParams.set("query", query);
  url.searchParams.set("limit", "5");
  url.searchParams.set("fields", "title,abstract,url,year,externalIds");

  const apiKey = process.env.SEMANTIC_SCHOLAR_API_KEY;

  const res = await fetchWithTimeout(url.toString(), {
    headers: apiKey ? { "x-api-key": apiKey } : {},
  });
  const data = await res.json();

  interface SemanticScholarItem {
    paperId: string;
    title?: string;
    abstract?: string;
    url?: string;
    year?: number;
  }

  const results: SemanticScholarItem[] = data?.data ?? [];
  return results
    .filter((item) => item.title)
    .map((item) => ({
      id: `semantic_scholar-${item.paperId}`,
      provider: "semantic_scholar" as const,
      title: item.title as string,
      url: item.url ?? `https://www.semanticscholar.org/paper/${item.paperId}`,
      snippet: truncate(item.abstract ?? item.title ?? ""),
      publishedYear: item.year ?? undefined,
    }));
}
