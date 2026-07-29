import type {
  HighlightSpan,
  MatchedFragment,
  PlagiarismReport,
  SentenceSpan,
  SourceCandidate,
  SourceMatch,
} from "./types";
import { generateNgramWindows, splitSentences, tokenizeWords } from "./preprocess";
import { winnow, compareFingerprints } from "./winnowing";
import { minHashSimilarity, computeMinHashSignature, shingles } from "./minhash";
import { buildSharedVectors, cosineSimilarity, textCosineSimilarity } from "./tfidf";
import { detectAiContent } from "./aiDetection";

// Umbral para aceptar una coincidencia frase-a-frase (TF-IDF + coseno,
// calculado sobre un vocabulario compartido solo entre las frases en juego,
// por eso puede ser más bajo que en una comparación documento-a-documento).
const FRAGMENT_COSINE_THRESHOLD = 0.32;
// A partir de aquí, dentro de una coincidencia ya aceptada, se considera
// "exacta" (huellas Winnowing muy solapadas) o "parcial" (MinHash alto).
const EXACT_FINGERPRINT_THRESHOLD = 0.5;
const PARTIAL_FINGERPRINT_THRESHOLD = 0.22;
const PARTIAL_MINHASH_THRESHOLD = 0.3;

const MAX_CANDIDATE_SENTENCES = 180; // acota el coste de la comparación N×M

interface SentenceMatchInfo {
  sentence: SentenceSpan;
  bestSimilarity: number;
  bestMatchType: "exacto" | "parcial" | "parafraseado" | "ninguno";
  sourceIds: string[];
}

export async function buildPlagiarismReport(
  rawText: string,
  candidates: SourceCandidate[],
  sourcesQueried: PlagiarismReport["stats"]["sourcesQueried"],
  sourcesFailed: PlagiarismReport["stats"]["sourcesFailed"]
): Promise<PlagiarismReport> {
  const startTime = Date.now();

  const sentences = splitSentences(rawText);
  const userSentenceTexts = sentences.map((s) => s.text);

  const sentenceInfo: SentenceMatchInfo[] = sentences.map((s) => ({
    sentence: s,
    bestSimilarity: 0,
    bestMatchType: "ninguno",
    sourceIds: [],
  }));

  const sourceMatches: SourceMatch[] = [];
  let candidatesWithFullText = 0;

  for (const candidate of candidates) {
    // Usamos el texto completo de la página si se pudo descargar; si no,
    // caemos al snippet del buscador (mucho más limitado, pero mejor que
    // nada cuando la fuente no se pudo leer).
    const content = candidate.pageText || candidate.snippet || candidate.title;
    if (!content || content.length < 20) continue;
    if (candidate.pageText) candidatesWithFullText++;

    const candidateSentenceSpans = splitSentences(content);
    const candidateSentenceTexts = (
      candidateSentenceSpans.length ? candidateSentenceSpans.map((s) => s.text) : [content]
    ).slice(0, MAX_CANDIDATE_SENTENCES);

    if (candidateSentenceTexts.length === 0) continue;

    // Vectorizamos TODAS las frases (usuario + fuente) con un único IDF
    // compartido: así cada comparación frase-a-frase es barata (un producto
    // escalar) y no está distorsionada por el tamaño total de la fuente.
    const { vectorsA: userVectors, vectorsB: candidateVectors } = buildSharedVectors(
      userSentenceTexts,
      candidateSentenceTexts
    );

    const matchedFragments: MatchedFragment[] = [];
    let sentencesMatchedForSource = 0;

    for (let i = 0; i < sentences.length; i++) {
      let bestJ = -1;
      let bestCosine = 0;

      for (let j = 0; j < candidateVectors.length; j++) {
        const cos = cosineSimilarity(userVectors[i], candidateVectors[j]);
        if (cos > bestCosine) {
          bestCosine = cos;
          bestJ = j;
        }
      }

      if (bestJ === -1 || bestCosine < FRAGMENT_COSINE_THRESHOLD) continue;

      const info = sentenceInfo[i];
      const candidateSentenceText = candidateSentenceTexts[bestJ];
      const matchType = classifyFragment(info.sentence.text, candidateSentenceText, bestCosine);

      sentencesMatchedForSource++;
      matchedFragments.push({
        userText: info.sentence.text,
        sourceText: candidateSentenceText.slice(0, 240),
        sentenceIndex: info.sentence.index,
        similarity: bestCosine,
        matchType,
      });

      if (severityRank(matchType) > severityRank(info.bestMatchType)) {
        info.bestMatchType = matchType;
      }
      if (bestCosine > info.bestSimilarity) {
        info.bestSimilarity = bestCosine;
      }
      if (!info.sourceIds.includes(candidate.id)) {
        info.sourceIds.push(candidate.id);
      }
    }

    if (matchedFragments.length === 0) continue;

    const overlapPercent = Math.round(
      (sentencesMatchedForSource / Math.max(sentences.length, 1)) * 100
    );

    const overallMatchType = matchedFragments.reduce<"exacto" | "parcial" | "parafraseado">(
      (worst, f) => (severityRank(f.matchType) > severityRank(worst) ? f.matchType : worst),
      "parafraseado"
    );

    sourceMatches.push({
      source: candidate,
      overlapPercent: Math.min(100, overlapPercent),
      matchType: overallMatchType,
      matchedFragments: matchedFragments.sort((a, b) => b.similarity - a.similarity).slice(0, 5),
    });
  }

  sourceMatches.sort((a, b) => b.overlapPercent - a.overlapPercent);

  const highlights: HighlightSpan[] = sentenceInfo
    .filter((info) => info.bestMatchType !== "ninguno")
    .map((info) => ({
      start: info.sentence.start,
      end: info.sentence.end,
      matchType: info.bestMatchType,
      sourceIds: info.sourceIds,
    }));

  const totalSentences = sentences.length || 1;
  const exactSentences = sentenceInfo.filter((i) => i.bestMatchType === "exacto").length;
  const partialSentences = sentenceInfo.filter(
    (i) => i.bestMatchType === "parcial" || i.bestMatchType === "parafraseado"
  ).length;

  const exactPercent = Math.round((exactSentences / totalSentences) * 100);
  const partialPercent = Math.round((partialSentences / totalSentences) * 100);
  const plagiarismPercent = Math.min(100, exactPercent + partialPercent);
  const originalityPercent = Math.max(0, 100 - plagiarismPercent);

  const aiDetection = await detectAiContent(rawText);

  return {
    originalityPercent,
    plagiarismPercent,
    exactPercent,
    partialPercent,
    aiDetection,
    sources: sourceMatches.slice(0, 15),
    highlights,
    stats: {
      wordCount: tokenizeWords(rawText).length,
      sentenceCount: sentences.length,
      sourcesQueried,
      sourcesFailed,
      processingTimeMs: Date.now() - startTime,
      candidatesFound: candidates.length,
      candidatesWithFullText,
    },
  };
}

/**
 * Clasifica una coincidencia frase-a-frase ya aceptada (coseno por encima
 * del umbral) combinando dos señales adicionales, calculadas solo sobre
 * ese par de frases (barato, porque son textos cortos):
 * - Winnowing: ¿comparten n-gramas exactos? → "exacto".
 * - MinHash: ¿comparten buena parte de su vocabulario en el mismo orden
 *   aproximado, sin ser copia literal? → "parcial".
 * - Si no hay solapamiento léxico fuerte pero sí similitud temática → "parafraseado".
 */
function classifyFragment(
  userSentence: string,
  candidateSentence: string,
  cosine: number
): "exacto" | "parcial" | "parafraseado" {
  const userWindows = generateNgramWindows([
    { index: 0, start: 0, end: userSentence.length, text: userSentence },
  ]);
  const candidateWindows = generateNgramWindows([
    { index: 0, start: 0, end: candidateSentence.length, text: candidateSentence },
  ]);
  const userFingerprints = winnow(userWindows);
  const candidateFingerprints = winnow(candidateWindows);
  const { overlapRatio } = compareFingerprints(userFingerprints, candidateFingerprints);

  // Coincidencia casi literal: huellas Winnowing muy solapadas, o una
  // similitud de coseno extremadamente alta (frases prácticamente idénticas
  // aunque el tokenizado de Winnowing no las alinee perfectamente).
  if (overlapRatio >= EXACT_FINGERPRINT_THRESHOLD || cosine >= 0.92) return "exacto";

  const userSig = computeMinHashSignature(shingles(tokenizeWords(userSentence), 3));
  const candidateSig = computeMinHashSignature(shingles(tokenizeWords(candidateSentence), 3));
  const minhash = minHashSimilarity(userSig, candidateSig);

  if (overlapRatio >= PARTIAL_FINGERPRINT_THRESHOLD || minhash >= PARTIAL_MINHASH_THRESHOLD) {
    return "parcial";
  }

  return "parafraseado";
}

function severityRank(type: "exacto" | "parcial" | "parafraseado" | "ninguno"): number {
  switch (type) {
    case "exacto":
      return 3;
    case "parcial":
      return 2;
    case "parafraseado":
      return 1;
    default:
      return 0;
  }
}

/**
 * Similitud rápida y barata (documento completo vs. snippet corto) usada
 * SOLO para priorizar qué candidatos merecen que descarguemos su página
 * completa (ver pageFetch.ts). No se usa para la puntuación final: para eso
 * se compara frase a frase con el contenido completo ya descargado.
 */
export function quickRelevanceScore(rawText: string, snippet: string): number {
  return textCosineSimilarity(rawText, snippet);
}

/**
 * Selecciona las oraciones más "distintivas" del texto para usarlas como
 * queries de búsqueda externas (evita gastar cuota de las APIs en
 * conectores y frases genéricas).
 */
export function selectSearchQueries(rawText: string, maxQueries = 6): string[] {
  const sentences = splitSentences(rawText);
  const scored = sentences
    .map((s) => ({ text: s.text, wordCount: tokenizeWords(s.text).length }))
    .filter((s) => s.wordCount >= 6);

  scored.sort((a, b) => b.wordCount - a.wordCount);

  const queries = scored.slice(0, maxQueries).map((s) => s.text.slice(0, 200));

  // Si el texto es muy corto y no hay oraciones largas, usamos el texto completo.
  if (queries.length === 0) {
    return [rawText.slice(0, 200)];
  }

  return queries;
}
