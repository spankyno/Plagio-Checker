// Tipos compartidos por todo el pipeline de detección.

export interface SentenceSpan {
  index: number;
  start: number;
  end: number;
  text: string;
}

export interface NgramWindow {
  sentenceIndex: number;
  start: number; // índice de palabra dentro de la oración
  end: number;
  text: string;
}

export interface Fingerprint {
  hash: number;
  ngramIndex: number; // referencia al n-grama que generó esta huella
}

export interface SourceCandidate {
  id: string;
  provider: SourceProvider;
  title: string;
  url: string;
  snippet: string;
  publishedYear?: number;
  /**
   * Texto completo de la página (extraído y limpiado de HTML), obtenido
   * solo para los candidatos más prometedores. Si no se pudo obtener,
   * el pipeline usa `snippet` como respaldo (mucho menos fiable).
   */
  pageText?: string;
}

export type SourceProvider =
  | "duckduckgo"
  | "serper"
  | "google_cse"
  | "tavily"
  | "semantic_scholar"
  | "openalex"
  | "crossref"
  | "arxiv"
  | "wikipedia";

export interface SourceMatch {
  source: SourceCandidate;
  overlapPercent: number; // % del texto del usuario cubierto por esta fuente
  matchType: "exacto" | "parcial" | "parafraseado";
  matchedFragments: MatchedFragment[];
}

export interface MatchedFragment {
  userText: string;
  sourceText: string;
  sentenceIndex: number;
  similarity: number; // 0-1
  matchType: "exacto" | "parcial" | "parafraseado";
}

export interface HighlightSpan {
  start: number;
  end: number;
  matchType: "exacto" | "parcial" | "parafraseado" | "ninguno";
  sourceIds: string[];
}

export interface AiDetectionResult {
  aiProbability: number; // 0-100
  label: "humano" | "mixto" | "ia";
  method: "modelo" | "heuristico" | "combinado";
  details: {
    modelScore?: number;
    perplexityScore?: number;
    burstinessScore?: number;
    repetitionScore?: number;
  };
}

export interface PlagiarismReport {
  originalityPercent: number;
  plagiarismPercent: number;
  exactPercent: number;
  partialPercent: number;
  aiDetection: AiDetectionResult;
  sources: SourceMatch[];
  highlights: HighlightSpan[];
  stats: {
    wordCount: number;
    sentenceCount: number;
    sourcesQueried: SourceProvider[];
    sourcesFailed: SourceProvider[];
    processingTimeMs: number;
    /** Nº total de páginas/candidatos distintos devueltos por las fuentes. */
    candidatesFound: number;
    /** De esos candidatos, cuántos pudimos leer a texto completo (no solo snippet). */
    candidatesWithFullText: number;
  };
}

export interface CheckRequestBody {
  text: string;
  excludedSourceIds?: string[];
  turnstileToken?: string;
}
