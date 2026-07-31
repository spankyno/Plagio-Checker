import { isStopword, tokenizeWords } from "./preprocess";

export type TermFrequencyMap = Map<string, number>;
export type Vector = Map<string, number>;

/** Calcula la frecuencia de términos (TF) de un documento, sin stopwords. */
export function termFrequencies(text: string): TermFrequencyMap {
  const words = tokenizeWords(text).filter((w) => !isStopword(w) && w.length > 2);
  const map: TermFrequencyMap = new Map();
  for (const w of words) {
    map.set(w, (map.get(w) ?? 0) + 1);
  }
  const total = words.length || 1;
  for (const [k, v] of map) map.set(k, v / total);
  return map;
}

/**
 * Calcula IDF sobre un corpus de documentos (el texto del usuario +
 * fragmentos de las fuentes candidatas), para ponderar términos raros.
 */
export function inverseDocumentFrequencies(
  documents: TermFrequencyMap[]
): Map<string, number> {
  const df = new Map<string, number>();
  for (const doc of documents) {
    for (const term of doc.keys()) {
      df.set(term, (df.get(term) ?? 0) + 1);
    }
  }
  const idf = new Map<string, number>();
  const N = documents.length;
  for (const [term, count] of df) {
    idf.set(term, Math.log((1 + N) / (1 + count)) + 1);
  }
  return idf;
}

export function tfidfVector(tf: TermFrequencyMap, idf: Map<string, number>): Vector {
  const vector: Vector = new Map();
  for (const [term, freq] of tf) {
    vector.set(term, freq * (idf.get(term) ?? 1));
  }
  return vector;
}

export function cosineSimilarity(a: Vector, b: Vector): number {
  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (const [term, valA] of a) {
    normA += valA * valA;
    const valB = b.get(term);
    if (valB) dot += valA * valB;
  }
  for (const valB of b.values()) {
    normB += valB * valB;
  }

  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

/**
 * Utilidad de conveniencia: similitud TF-IDF + coseno entre dos textos
 * planos, calculando IDF sobre el mini-corpus de ambos.
 */
export function textCosineSimilarity(textA: string, textB: string): number {
  const tfA = termFrequencies(textA);
  const tfB = termFrequencies(textB);
  const idf = inverseDocumentFrequencies([tfA, tfB]);
  const vecA = tfidfVector(tfA, idf);
  const vecB = tfidfVector(tfB, idf);
  return cosineSimilarity(vecA, vecB);
}

/**
 * Vectoriza dos listas de frases con un IDF calculado sobre el corpus
 * conjunto (todas las frases de ambos lados). Esto permite comparar cada
 * frase del usuario contra cada frase de una fuente de forma consistente y
 * barata (sin recalcular IDF en cada par), evitando el problema de
 * "dilución": comparar una frase corta contra el documento completo de una
 * fuente larga infravalora coincidencias reales que sí aparecen en una
 * frase concreta de esa fuente.
 */
export function buildSharedVectors(
  textsA: string[],
  textsB: string[]
): { vectorsA: Vector[]; vectorsB: Vector[] } {
  const tfsA = textsA.map((t) => termFrequencies(t));
  const tfsB = textsB.map((t) => termFrequencies(t));
  const idf = inverseDocumentFrequencies([...tfsA, ...tfsB]);
  return {
    vectorsA: tfsA.map((tf) => tfidfVector(tf, idf)),
    vectorsB: tfsB.map((tf) => tfidfVector(tf, idf)),
  };
}
