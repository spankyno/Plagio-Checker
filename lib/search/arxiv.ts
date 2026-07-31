import type { SourceCandidate } from "../types";
import { fetchWithTimeout, truncate } from "./utils";

/**
 * Busca preprints en arXiv (API pública gratuita, responde Atom/XML).
 * Docs: https://info.arxiv.org/help/api/user-manual.html
 */
export async function searchArxiv(query: string): Promise<SourceCandidate[]> {
  const url = new URL("http://export.arxiv.org/api/query");
  url.searchParams.set("search_query", `all:${query}`);
  url.searchParams.set("max_results", "5");

  const res = await fetchWithTimeout(url.toString());
  const xml = await res.text();

  return parseArxivEntries(xml);
}

function parseArxivEntries(xml: string): SourceCandidate[] {
  const entries: SourceCandidate[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/g;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(xml)) !== null) {
    const block = match[1];
    const id = extractTag(block, "id");
    const title = cleanXmlText(extractTag(block, "title"));
    const summary = cleanXmlText(extractTag(block, "summary"));
    const published = extractTag(block, "published");

    if (!id || !title) continue;

    entries.push({
      id: `arxiv-${id}`,
      provider: "arxiv",
      title,
      url: id,
      snippet: truncate(summary ?? title),
      publishedYear: published ? new Date(published).getFullYear() : undefined,
    });
  }

  return entries;
}

function extractTag(block: string, tag: string): string | null {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`);
  const m = block.match(regex);
  return m ? m[1].trim() : null;
}

function cleanXmlText(text: string | null): string {
  if (!text) return "";
  return text.replace(/\s+/g, " ").trim();
}
