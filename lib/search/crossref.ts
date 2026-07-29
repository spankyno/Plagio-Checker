import type { SourceCandidate } from "../types";
import { fetchWithTimeout, stripHtml, truncate } from "./utils";

/**
 * Busca metadatos de publicaciones en Crossref (API pública gratuita).
 * Docs: https://api.crossref.org/swagger-ui/index.html
 */
export async function searchCrossref(query: string): Promise<SourceCandidate[]> {
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", query);
  url.searchParams.set("rows", "5");
  url.searchParams.set("mailto", "plagio-checker@example.com");

  const res = await fetchWithTimeout(url.toString());
  const data = await res.json();

  interface CrossrefItem {
    DOI: string;
    title?: string[];
    URL?: string;
    abstract?: string;
    "published-print"?: { "date-parts"?: number[][] };
    "published-online"?: { "date-parts"?: number[][] };
  }

  const items: CrossrefItem[] = data?.message?.items ?? [];
  return items
    .filter((item) => item.title?.length)
    .map((item) => ({
      id: `crossref-${item.DOI}`,
      provider: "crossref" as const,
      title: item.title?.[0] ?? "Sin título",
      url: item.URL ?? `https://doi.org/${item.DOI}`,
      snippet: truncate(stripHtml(item.abstract ?? item.title?.[0] ?? "")),
      publishedYear: item["published-print"]?.["date-parts"]?.[0]?.[0]
        ?? item["published-online"]?.["date-parts"]?.[0]?.[0]
        ?? undefined,
    }));
}
