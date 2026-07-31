import * as cheerio from "cheerio";
import { getCached, setCached } from "../cache";
import { fetchWithTimeout } from "./utils";

const MAX_CHARS = 9000;

/**
 * Descarga la página de una fuente candidata y extrae su texto principal.
 *
 * Este paso es el que realmente permite detectar plagio de contenido web
 * general: los snippets que devuelven los buscadores son fragmentos de
 * 1-2 frases, insuficientes para comparar el texto completo del usuario.
 * Sin este paso, solo se puede comparar contra ese fragmento diminuto, lo
 * que produce falsos negativos (0% de plagio) incluso cuando el texto fue
 * copiado íntegramente de una página real.
 */
export async function fetchPageText(url: string): Promise<string | null> {
  const cacheKey = `pagetext:${hashUrl(url)}`;
  const cached = await getCached<string>(cacheKey);
  if (cached !== null) return cached.length > 0 ? cached : null;

  try {
    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          // User-Agent de navegador real: muchos sitios bloquean bots
          // identificados, y aquí solo leemos texto público para comparar,
          // igual que haría un lector humano.
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
        },
      },
      9000
    );

    const contentType = res.headers.get("content-type") ?? "";
    if (!contentType.includes("text/html")) {
      await setCached(cacheKey, "", 60 * 60 * 6);
      return null;
    }

    const html = await res.text();
    const text = extractMainText(html).slice(0, MAX_CHARS);

    if (text.length < 50) {
      await setCached(cacheKey, "", 60 * 60 * 2);
      return null;
    }

    // Caché agresiva (24h): el contenido de una URL no cambia a cada rato,
    // y así evitamos volver a descargar la misma página en comprobaciones
    // distintas que compartan fuentes.
    await setCached(cacheKey, text, 60 * 60 * 24);
    return text;
  } catch {
    await setCached(cacheKey, "", 60 * 60 * 2);
    return null;
  }
}

function extractMainText(html: string): string {
  const $ = cheerio.load(html);
  $("script, style, noscript, nav, header, footer, form, iframe, svg, aside").remove();

  // cheerio/`.text()` concatena el contenido de etiquetas de bloque SIN
  // insertar espacio en el límite (p. ej. "<p>A</p><p>B</p>" → "AB"). En
  // HTML real (casi siempre minificado, sin saltos de línea entre
  // etiquetas) esto fusiona palabras de párrafos/títulos distintos y
  // corrompe por completo la tokenización posterior. Insertamos un espacio
  // explícito al final de cada elemento de bloque antes de extraer el texto.
  $(
    "p, div, li, tr, td, th, h1, h2, h3, h4, h5, h6, br, blockquote, section, article, ul, ol, table"
  ).append(" ");

  const container = $("article").length
    ? $("article")
    : $("main").length
      ? $("main")
      : $("body");

  return container
    .text()
    .replace(/\s+/g, " ")
    .trim();
}

function hashUrl(url: string): string {
  let hash = 0;
  for (let i = 0; i < url.length; i++) {
    hash = (hash * 31 + url.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}
