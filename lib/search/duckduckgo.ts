import * as cheerio from "cheerio";
import type { SourceCandidate } from "../types";
import { fetchWithTimeout, truncate } from "./utils";

/**
 * DuckDuckGo no ofrece una API pública oficial y gratuita para búsqueda web
 * general, así que usamos su endpoint HTML "lite" (el mismo que consultan
 * herramientas como `ddgs`), sin API key. Es un mecanismo "best effort":
 * puede fallar o cambiar de estructura, por eso siempre se ejecuta dentro de
 * un `Promise.allSettled` junto al resto de fuentes y nunca bloquea el
 * resultado global si no responde.
 */
export async function searchDuckDuckGo(query: string): Promise<SourceCandidate[]> {
  const url = new URL("https://html.duckduckgo.com/html/");
  url.searchParams.set("q", query);

  const res = await fetchWithTimeout(
    url.toString(),
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `q=${encodeURIComponent(query)}`,
    },
    7000
  );
  const html = await res.text();
  const $ = cheerio.load(html);

  const results: SourceCandidate[] = [];

  $(".result").each((_, el) => {
    if (results.length >= 5) return;

    const linkEl = $(el).find("a.result__a").first();
    const snippetEl = $(el).find(".result__snippet").first();

    const rawHref = linkEl.attr("href");
    const title = linkEl.text().trim();
    const snippet = snippetEl.text().trim();

    if (!rawHref || !title) return;

    const realUrl = extractRealUrl(rawHref);

    results.push({
      id: `duckduckgo-${hashKey(realUrl)}`,
      provider: "duckduckgo",
      title,
      url: realUrl,
      snippet: truncate(snippet),
    });
  });

  return results;
}

/** DuckDuckGo envuelve las URLs reales en un redirect propio (uddg=...). */
function extractRealUrl(href: string): string {
  try {
    const parsed = new URL(href, "https://duckduckgo.com");
    const uddg = parsed.searchParams.get("uddg");
    return uddg ? decodeURIComponent(uddg) : href;
  } catch {
    return href;
  }
}

function hashKey(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}
