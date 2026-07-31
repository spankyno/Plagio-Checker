import type { Fingerprint, NgramWindow } from "./types";

/**
 * Hash polinómico simple (tipo Rabin-Karp) de una cadena. No es criptográfico,
 * pero es suficiente y muy rápido para fingerprinting de texto.
 */
function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/**
 * Algoritmo de Winnowing (Schleimer, Wilkerson, Aiken 2003):
 * 1. Se hashea cada n-grama (ventana de palabras).
 * 2. Se desliza una ventana de tamaño `k` sobre la secuencia de hashes.
 * 3. En cada ventana se selecciona el hash mínimo (con desempate por la
 *    posición más a la derecha), garantizando cobertura de todo el documento
 *    con un número acotado de huellas ("fingerprints").
 *
 * Esto permite comparar documentos por un subconjunto representativo de
 * huellas en vez de todos los n-gramas, siendo robusto a pequeñas ediciones.
 */
export function winnow(windows: NgramWindow[], windowSize = 4): Fingerprint[] {
  if (windows.length === 0) return [];

  const hashes = windows.map((w) => hashString(w.text));
  const fingerprints: Fingerprint[] = [];
  let prevMinIndex = -1;

  for (let i = 0; i <= hashes.length - windowSize; i++) {
    const slice = hashes.slice(i, i + windowSize);
    let minIndex = i;
    let minValue = slice[0];

    for (let j = 1; j < slice.length; j++) {
      if (slice[j] <= minValue) {
        minValue = slice[j];
        minIndex = i + j;
      }
    }

    if (minIndex !== prevMinIndex) {
      fingerprints.push({ hash: hashes[minIndex], ngramIndex: minIndex });
      prevMinIndex = minIndex;
    }
  }

  // Documento más corto que la ventana: se toman todas las huellas.
  if (fingerprints.length === 0) {
    hashes.forEach((h, idx) => fingerprints.push({ hash: h, ngramIndex: idx }));
  }

  return fingerprints;
}

/**
 * Compara dos conjuntos de huellas y devuelve el porcentaje de solapamiento
 * (huellas de `a` que también aparecen en `b`) y los índices de n-grama
 * coincidentes en `a`, útil para localizar los fragmentos plagiados.
 */
export function compareFingerprints(
  a: Fingerprint[],
  b: Fingerprint[]
): { overlapRatio: number; matchedNgramIndices: number[] } {
  if (a.length === 0) return { overlapRatio: 0, matchedNgramIndices: [] };

  const setB = new Set(b.map((f) => f.hash));
  const matchedNgramIndices: number[] = [];
  let matches = 0;

  for (const fp of a) {
    if (setB.has(fp.hash)) {
      matches++;
      matchedNgramIndices.push(fp.ngramIndex);
    }
  }

  return {
    overlapRatio: matches / a.length,
    matchedNgramIndices,
  };
}
