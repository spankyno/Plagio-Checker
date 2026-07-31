import type { SourceCandidate } from "../types";
import { fetchWithTimeout, truncate } from "./utils";

/**
 * Serper.dev ofrece resultados de Google reales vía API (no scraping), con
 * un tier gratuito de créditos al registrarse. Es opcional: solo se activa
 * si se configura SERPER_API_KEY. A diferencia de DuckDuckGo (scraping HTML,
 * bloqueado con frecuencia desde IPs de centros de datos como las de
 * Vercel), esta fuente es la más fiable para encontrar plagio de contenido
 * web general (blogs, artículos, tiendas, foros...), que los buscadores
 * académicos (Semantic Scholar, OpenAlex, Crossref, arXiv) no indexan.
 */
export async function searchSerper(query: string): Promise<SourceCandidate[]> {
  const apiKey = process.env.SERPER_API_KEY;
  if (!apiKey) return [];

  const res = await fetchWithTimeout(
    "https://google.serper.dev/search",
    {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ q: query, gl: "es", hl: "es", num: 8 }),
    },
    7000
  );
  const data = await res.json();

  interface SerperResult {
    title: string;
    link: string;
    snippet?: string;
  }

  const results: SerperResult[] = data?.organic ?? [];
  return results.map((item) => ({
    id: `serper-${hashKey(item.link)}`,
    provider: "serper" as const,
    title: item.title,
    url: item.link,
    snippet: truncate(item.snippet ?? item.title),
  }));
}

function hashKey(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}
