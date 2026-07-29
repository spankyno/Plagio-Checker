/**
 * MinHash + LSH (Locality-Sensitive Hashing)
 *
 * MinHash estima la similitud de Jaccard entre dos conjuntos de shingles
 * (n-gramas de palabras) usando un número reducido de "firmas" (permutaciones
 * hash), lo que evita comparar todos los n-gramas exhaustivamente.
 *
 * LSH agrupa documentos en "bandas" de la firma para preseleccionar
 * candidatos con alta probabilidad de similitud antes de comparar en detalle
 * (aquí lo usamos a escala de un solo documento vs. varias fuentes, por lo
 * que actúa principalmente como filtro rápido de similitud aproximada).
 */

const NUM_HASHES = 64;

// Coeficientes fijos (a, b) para simular NUM_HASHES funciones hash
// independientes del tipo h(x) = (a * x + b) mod p, con p primo grande.
const PRIME = 4294967311; // primo > 2^32
const COEFFICIENTS: { a: number; b: number }[] = Array.from(
  { length: NUM_HASHES },
  (_, i) => ({
    a: (i * 2654435761 + 1) >>> 0,
    b: (i * 2246822519 + 1) >>> 0,
  })
);

function baseHash(str: string): number {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) + hash + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export type MinHashSignature = number[];

/** Genera shingles de palabras de tamaño `k` a partir de una lista de tokens. */
export function shingles(tokens: string[], k = 3): string[] {
  if (tokens.length <= k) return [tokens.join(" ")];
  const result: string[] = [];
  for (let i = 0; i + k <= tokens.length; i++) {
    result.push(tokens.slice(i, i + k).join(" "));
  }
  return result;
}

/** Calcula la firma MinHash de un conjunto de shingles. */
export function computeMinHashSignature(shingleSet: string[]): MinHashSignature {
  const signature = new Array(NUM_HASHES).fill(Infinity);
  if (shingleSet.length === 0) return signature;

  const baseHashes = shingleSet.map(baseHash);

  for (let h = 0; h < NUM_HASHES; h++) {
    const { a, b } = COEFFICIENTS[h];
    let min = Infinity;
    for (const bh of baseHashes) {
      const val = (a * bh + b) % PRIME;
      if (val < min) min = val;
    }
    signature[h] = min;
  }

  return signature;
}

/** Similitud de Jaccard estimada a partir de dos firmas MinHash. */
export function minHashSimilarity(
  sigA: MinHashSignature,
  sigB: MinHashSignature
): number {
  if (sigA.length !== sigB.length || sigA.length === 0) return 0;
  let equal = 0;
  for (let i = 0; i < sigA.length; i++) {
    if (sigA[i] === sigB[i]) equal++;
  }
  return equal / sigA.length;
}

/**
 * Divide la firma en bandas para LSH. Documentos que comparten al menos una
 * banda idéntica son candidatos de alta similitud ("bucketing" aproximado).
 */
export function lshBands(signature: MinHashSignature, bands = 16): string[] {
  const rows = Math.floor(signature.length / bands);
  const bucketKeys: string[] = [];
  for (let b = 0; b < bands; b++) {
    const slice = signature.slice(b * rows, (b + 1) * rows);
    bucketKeys.push(`${b}:${slice.join(",")}`);
  }
  return bucketKeys;
}

export function shareLshBucket(a: string[], b: string[]): boolean {
  const setB = new Set(b);
  return a.some((bucket) => setB.has(bucket));
}
