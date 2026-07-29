import type { AiDetectionResult } from "./types";
import { tokenizeWords, isStopword } from "./preprocess";
import { getCached, setCached } from "./cache";

const HF_MODEL = process.env.HF_AI_DETECTOR_MODEL || "Hello-SimpleAI/chatgpt-detector-roberta";

/**
 * Detección de contenido generado por IA, 100% gratuita:
 * 1. Intenta usar un modelo open-source ligero vía Hugging Face Inference
 *    API (gratuito con o sin token; con token se evita el rate limit anónimo).
 * 2. Combina el resultado del modelo con heurísticas clásicas (burstiness,
 *    repetición de n-gramas, "perplejidad" aproximada por frecuencia de
 *    palabras poco comunes) que no dependen de ningún servicio externo.
 * 3. Si el modelo falla o no hay conectividad, se usa solo el heurístico.
 */
export async function detectAiContent(text: string): Promise<AiDetectionResult> {
  const heuristics = computeHeuristics(text);
  const modelScore = await queryHuggingFaceModel(text);

  if (modelScore === null) {
    return {
      aiProbability: Math.round(heuristics.combined * 100),
      label: labelFromScore(heuristics.combined),
      method: "heuristico",
      details: {
        perplexityScore: heuristics.perplexityScore,
        burstinessScore: heuristics.burstinessScore,
        repetitionScore: heuristics.repetitionScore,
      },
    };
  }

  // Combinación ponderada: el modelo pesa más si respondió con confianza,
  // pero las heurísticas actúan de contrapeso ante falsos positivos/negativos.
  const combined = modelScore * 0.65 + heuristics.combined * 0.35;

  return {
    aiProbability: Math.round(combined * 100),
    label: labelFromScore(combined),
    method: "combinado",
    details: {
      modelScore: Math.round(modelScore * 100),
      perplexityScore: heuristics.perplexityScore,
      burstinessScore: heuristics.burstinessScore,
      repetitionScore: heuristics.repetitionScore,
    },
  };
}

function labelFromScore(score: number): AiDetectionResult["label"] {
  if (score >= 0.66) return "ia";
  if (score >= 0.35) return "mixto";
  return "humano";
}

async function queryHuggingFaceModel(text: string): Promise<number | null> {
  const token = process.env.HF_API_TOKEN;
  const cacheKey = `ai-detect:${HF_MODEL}:${hashText(text)}`;
  const cached = await getCached<number>(cacheKey);
  if (cached !== null) return cached;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    const res = await fetch(
      `https://api-inference.huggingface.co/models/${HF_MODEL}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        // Truncamos a ~2000 caracteres: suficiente contexto para el
        // clasificador y dentro de límites razonables del free tier.
        body: JSON.stringify({ inputs: text.slice(0, 2000), options: { wait_for_model: true } }),
      }
    );
    clearTimeout(timeout);

    if (!res.ok) return null;
    const data = await res.json();

    const score = extractAiScoreFromHfResponse(data);
    if (score !== null) {
      await setCached(cacheKey, score, 60 * 60 * 6);
    }
    return score;
  } catch {
    return null;
  }
}

/**
 * Los modelos de clasificación de HF devuelven algo como:
 * [[{label: "Real", score: 0.2}, {label: "Fake", score: 0.8}]]
 * Buscamos la etiqueta asociada a "IA/Fake/generated" de forma flexible.
 */
interface HfClassificationEntry {
  label: string;
  score: number;
}

function extractAiScoreFromHfResponse(data: unknown): number | null {
  try {
    const flat: HfClassificationEntry[] | null = Array.isArray(data)
      ? (Array.isArray(data[0]) ? data[0] : data)
      : null;
    if (!flat) return null;

    const aiLabelPattern = /(fake|chatgpt|generated|ai|machine)/i;
    const humanLabelPattern = /(real|human)/i;

    const aiEntry = flat.find((e) => aiLabelPattern.test(e.label));
    const humanEntry = flat.find((e) => humanLabelPattern.test(e.label));

    if (aiEntry) return aiEntry.score;
    if (humanEntry) return 1 - humanEntry.score;
    return null;
  } catch {
    return null;
  }
}

function hashText(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

interface HeuristicScores {
  perplexityScore: number;
  burstinessScore: number;
  repetitionScore: number;
  combined: number;
}

/**
 * Heurísticas clásicas, sin dependencias externas:
 * - Perplejidad aproximada: proporción de palabras poco frecuentes en
 *   español general (proxy simple: longitud media de palabra + variedad
 *   léxica). Texto de IA tiende a ser más uniforme/predecible.
 * - Burstiness: varianza en la longitud de las oraciones (texto humano
 *   suele ser más irregular; IA tiende a oraciones de longitud similar).
 * - Repetición: frecuencia de bigramas repetidos (IA tiende a reutilizar
 *   construcciones y conectores).
 */
function computeHeuristics(text: string): HeuristicScores {
  const sentences = text.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  const lengths = sentences.map((s) => tokenizeWords(s).length).filter((n) => n > 0);

  const burstinessScore = 1 - normalizedVariance(lengths);

  const words = tokenizeWords(text).filter((w) => !isStopword(w));
  const uniqueRatio = words.length > 0 ? new Set(words).size / words.length : 1;
  const perplexityScore = 1 - uniqueRatio; // menor variedad léxica -> más "IA"

  const bigrams: string[] = [];
  for (let i = 0; i < words.length - 1; i++) bigrams.push(words[i] + " " + words[i + 1]);
  const bigramCounts = new Map<string, number>();
  for (const b of bigrams) bigramCounts.set(b, (bigramCounts.get(b) ?? 0) + 1);
  const repeated = Array.from(bigramCounts.values()).filter((c) => c > 1).length;
  const repetitionScore = bigrams.length > 0 ? repeated / bigrams.length : 0;

  const combined = clamp01(
    burstinessScore * 0.4 + perplexityScore * 0.35 + repetitionScore * 0.25
  );

  return {
    perplexityScore: Math.round(perplexityScore * 100),
    burstinessScore: Math.round(burstinessScore * 100),
    repetitionScore: Math.round(repetitionScore * 100),
    combined,
  };
}

function normalizedVariance(values: number[]): number {
  if (values.length < 2) return 0.5;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const stdDev = Math.sqrt(variance);
  const coefficientOfVariation = mean > 0 ? stdDev / mean : 0;
  // Normalizamos a [0,1] asumiendo que CoV > 0.6 ya es "alta variedad".
  return clamp01(coefficientOfVariation / 0.6);
}

function clamp01(n: number): number {
  return Math.max(0, Math.min(1, n));
}
