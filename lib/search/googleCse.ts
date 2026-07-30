import type { SourceCandidate } from "../types";
import { fetchWithTimeout, truncate } from "./utils";

/**
 * Google Programmable Search Engine (antes "Custom Search Engine"): free
 * tier de 100 consultas/día. Requiere dos credenciales (API key + ID del
 * motor de búsqueda), ambas gratuitas de crear pero con configuración
 * manual en Google Cloud Console + Programmable Search. Se activa solo si
 * ambas variables están definidas.
 */
export async function searchGoogleCse(query: string): Promise<SourceCandidate[]> {
  const apiKey = process.env.GOOGLE_CSE_API_KEY;
  const engineId = process.env.GOOGLE_CSE_ENGINE_ID;
  if (!apiKey || !engineId) return [];

  const url = new URL("https://www.googleapis.com/customsearch/v1");
  url.searchParams.set("key", apiKey);
  url.searchParams.set("cx", engineId);
  url.searchParams.set("q", query);
  url.searchParams.set("num", "8");

  const res = await fetchWithTimeout(url.toString(), {}, 7000);
  const data = await res.json();

  interface GoogleCseItem {
    title: string;
    link: string;
    snippet?: string;
  }

  const items: GoogleCseItem[] = data?.items ?? [];
  return items.map((item) => ({
    id: `google_cse-${hashKey(item.link)}`,
    provider: "google_cse" as const,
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
