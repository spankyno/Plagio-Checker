import type { SourceCandidate } from "../types";
import { fetchWithTimeout, stripHtml } from "./utils";

/**
 * Busca en Wikipedia en español (API pública, sin clave necesaria).
 * Docs: https://www.mediawiki.org/wiki/API:Search
 */
export async function searchWikipedia(query: string): Promise<SourceCandidate[]> {
  const url = new URL("https://es.wikipedia.org/w/api.php");
  url.searchParams.set("action", "query");
  url.searchParams.set("list", "search");
  url.searchParams.set("srsearch", query);
  url.searchParams.set("format", "json");
  url.searchParams.set("srlimit", "5");
  url.searchParams.set("origin", "*");

  const res = await fetchWithTimeout(url.toString());
  const data = await res.json();

  interface WikipediaSearchItem {
    pageid: number;
    title: string;
    snippet?: string;
  }

  const results: WikipediaSearchItem[] = data?.query?.search ?? [];
  return results.map((item) => ({
    id: `wikipedia-${item.pageid}`,
    provider: "wikipedia" as const,
    title: stripHtml(item.title),
    url: `https://es.wikipedia.org/?curid=${item.pageid}`,
    snippet: stripHtml(item.snippet ?? ""),
  }));
}
