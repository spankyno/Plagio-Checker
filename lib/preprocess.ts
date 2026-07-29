import type { SentenceSpan, NgramWindow } from "./types";

/**
 * Normaliza el texto de entrada: unifica espacios, comillas y saltos de línea
 * sin destruir los índices necesarios para el resaltado posterior.
 */
export function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, "\n")
    .replace(/[""]/g, '"')
    .replace(/['']/g, "'")
    .replace(/[ \t]+/g, " ")
    .trim();
}

/**
 * Divide el texto en oraciones conservando posiciones (start/end) sobre el
 * texto normalizado, para poder mapear coincidencias de vuelta al original.
 */
export function splitSentences(text: string): SentenceSpan[] {
  const sentenceRegex = /[^.!?¡¿\n]+[.!?]+(\s+|$)|[^.!?¡¿\n]+$/g;
  const spans: SentenceSpan[] = [];
  let match: RegExpExecArray | null;
  let index = 0;

  while ((match = sentenceRegex.exec(text)) !== null) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (trimmed.length === 0) continue;

    const start = text.indexOf(raw, match.index);
    const end = start + raw.trimEnd().length;

    spans.push({
      index: index++,
      start,
      end,
      text: trimmed,
    });
  }

  return spans;
}

/** Tokeniza una oración en palabras, eliminando puntuación sobrante. */
export function tokenizeWords(sentence: string): string[] {
  return sentence
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // quita acentos para comparación robusta
    .replace(/[^a-z0-9ñ\s]/gi, " ")
    .split(/\s+/)
    .filter(Boolean);
}

const STOPWORDS_ES = new Set([
  "el","la","los","las","un","una","unos","unas","de","del","al","a","ante",
  "bajo","cabe","con","contra","desde","en","entre","hacia","hasta","para",
  "por","segun","sin","so","sobre","tras","y","o","u","e","que","como","cuando",
  "donde","porque","pero","mas","si","no","se","su","sus","le","les","lo","es",
  "son","fue","ser","estar","este","esta","estos","estas","ese","esa","esos",
  "esas","muy","tambien","ya","ha","han","he","hemos","habia",
]);

export function isStopword(word: string): boolean {
  return STOPWORDS_ES.has(word);
}

/**
 * Genera ventanas deslizantes de n-gramas de palabras (por defecto 6-12)
 * dentro de cada oración, usadas como unidad base para el fingerprinting.
 */
export function generateNgramWindows(
  sentences: SentenceSpan[],
  minSize = 6,
  maxSize = 12
): NgramWindow[] {
  const windows: NgramWindow[] = [];

  for (const sentence of sentences) {
    const words = tokenizeWords(sentence.text);
    if (words.length === 0) continue;

    // Usamos un tamaño intermedio fijo por oración para no explotar el
    // número de ventanas; si la oración es corta, se toma completa.
    const size = Math.min(Math.max(minSize, Math.floor(words.length / 2)), maxSize);
    const step = Math.max(1, Math.floor(size / 2)); // solape del 50%

    if (words.length <= size) {
      windows.push({
        sentenceIndex: sentence.index,
        start: 0,
        end: words.length,
        text: words.join(" "),
      });
      continue;
    }

    for (let i = 0; i + size <= words.length; i += step) {
      windows.push({
        sentenceIndex: sentence.index,
        start: i,
        end: i + size,
        text: words.slice(i, i + size).join(" "),
      });
    }
  }

  return windows;
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}
