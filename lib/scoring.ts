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
import { computeMinHashSignature, minHashSimilarity, shingles } from "./minhash";
import { textCosineSimilarity } from "./tfidf";
import { detectAiContent } from "./aiDetection";

const EXACT_THRESHOLD = 0.55; // solapamiento de huellas Winnowing
const PARTIAL_MINHASH_THRESHOLD = 0.35;
const PARAPHRASE_COSINE_THRESHOLD = 0.3;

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
  const docWindows = generateNgramWindows(sentences);
  const docFingerprints = winnow(docWindows);
  const docShingles = shingles(tokenizeWords(rawText), 3);
  const docSignature = computeMinHashSignature(docShingles);

  const sentenceInfo: SentenceMatchInfo[] = sentences.map((s) => ({
    sentence: s,
    bestSimilarity: 0,
    bestMatchType: "ninguno",
    sourceIds: [],
  }));

  const sourceMatches: SourceMatch[] = [];

  for (const candidate of candidates) {
    const snippet = candidate.snippet || candidate.title;
    if (!snippet || snippet.length < 20) continue;

    const snippetSentences = splitSentences(snippet);
    const snippetWindows = generateNgramWindows(snippetSentences.length ? snippetSentences : [
      { index: 0, start: 0, end: snippet.length, text: snippet },
    ]);
    const snippetFingerprints = winnow(snippetWindows);
    const snippetShingles = shingles(tokenizeWords(snippet), 3);
    const snippetSignature = computeMinHashSignature(snippetShingles);

    const { overlapRatio: fingerprintOverlap } = compareFingerprints(docFingerprints, snippetFingerprints);
    const minhashScore = minHashSimilarity(docSignature, snippetSignature);
    const cosineScore = textCosineSimilarity(rawText, snippet);

    // Score combinado para decidir si esta fuente es relevante en absoluto.
    const relevance = Math.max(fingerprintOverlap, minhashScore, cosineScore);
    if (relevance < PARAPHRASE_COSINE_THRESHOLD) continue;

    const matchedFragments: MatchedFragment[] = [];
    let sentencesMatchedForSource = 0;

    for (const info of sentenceInfo) {
      const sentenceCosine = textCosineSimilarity(info.sentence.text, snippet);
      if (sentenceCosine < PARAPHRASE_COSINE_THRESHOLD) continue;

      const matchType = classifyMatch(fingerprintOverlap, minhashScore, sentenceCosine);
      sentencesMatchedForSource++;

      matchedFragments.push({
        userText: info.sentence.text,
        sourceText: snippet.slice(0, 200),
        sentenceIndex: info.sentence.index,
        similarity: sentenceCosine,
      });

      if (sentenceCosine > info.bestSimilarity) {
        info.bestSimilarity = sentenceCosine;
        info.bestMatchType = matchType;
      }
      if (!info.sourceIds.includes(candidate.id)) {
        info.sourceIds.push(candidate.id);
      }
    }

    if (matchedFragments.length === 0) continue;

    const overlapPercent = Math.round(
      (sentencesMatchedForSource / Math.max(sentences.length, 1)) * 100
    );

    sourceMatches.push({
      source: candidate,
      overlapPercent: Math.min(100, overlapPercent),
      matchType: classifyMatch(fingerprintOverlap, minhashScore, cosineScore),
      matchedFragments: matchedFragments
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, 5),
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
    },
  };
}

function classifyMatch(
  fingerprintOverlap: number,
  minhashScore: number,
  cosineScore: number
): "exacto" | "parcial" | "parafraseado" {
  if (fingerprintOverlap >= EXACT_THRESHOLD) return "exacto";
  // Solapamiento léxico (MinHash) alto pero sin huellas exactas: reordenado
  // o con cambios menores → coincidencia parcial.
  if (minhashScore >= PARTIAL_MINHASH_THRESHOLD) return "parcial";
  // Solo similitud temática/vocabulario (TF-IDF) sin solapamiento léxico
  // relevante → probable paráfrasis con redacción propia.
  if (cosineScore >= PARAPHRASE_COSINE_THRESHOLD) return "parafraseado";
  return "parafraseado";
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
