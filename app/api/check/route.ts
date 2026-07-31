import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { normalizeText, countWords } from "@/lib/preprocess";
import { selectSearchQueries, buildPlagiarismReport, quickRelevanceScore } from "@/lib/scoring";
import { searchAllSources } from "@/lib/search";
import { fetchPageText } from "@/lib/search/pageFetch";
import { getCached, setCached } from "@/lib/cache";
import { verifyTurnstile, type TurnstileResult } from "@/lib/turnstile";
import { resolvePlan, consumeQuotaFor } from "@/lib/quota";
import { PLAN_LABELS } from "@/lib/plans";
import { recordCheckLog, buildLogEntryFromReport, hashIdentifier } from "@/lib/log";
import type { CheckRequestBody, SourceCandidate } from "@/lib/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const MAX_WORDS = Number(process.env.MAX_WORDS ?? 5000);
const MIN_WORDS = 30;
// Nº de candidatos a los que descargamos la página completa. Se priorizan
// por una similitud rápida y barata (texto completo vs. snippet), para no
// gastar tiempo/latencia bajándonos páginas irrelevantes.
const MAX_FULL_TEXT_FETCHES = 12;

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  // 1) Rate limiting genérico por IP (protección anti-abuso, independiente
  //    del plan del usuario).
  const rate = await checkRateLimit(`check:${ip}`);
  if (!rate.success) {
    return NextResponse.json(
      {
        error:
          "Has alcanzado el límite de comprobaciones por hora. Inténtalo de nuevo más tarde.",
        resetAt: rate.resetAt,
      },
      { status: 429 }
    );
  }

  let body: CheckRequestBody;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Cuerpo de la petición inválido." }, { status: 400 });
  }

  // 2) Resolver el plan del visitante (usa la sesión de Clerk si existe).
  //    Se hace antes de Turnstile para poder omitir el captcha a quien ya
  //    tiene una cuenta: con sesión iniciada hay identidad y cuota propia,
  //    así que el captcha deja de aportar protección adicional.
  const { plan: resolvedPlan, identifier } = await resolvePlan(ip);
  const isAuthenticated = resolvedPlan !== "anonimo";

  let turnstileResult: TurnstileResult = "no-configurado";
  if (!isAuthenticated) {
    turnstileResult = await verifyTurnstile(body.turnstileToken, ip);
    if (turnstileResult === "fallido") {
      return NextResponse.json(
        {
          error:
            "No se ha podido verificar que no eres un robot. Recarga la página e inténtalo de nuevo.",
        },
        { status: 403 }
      );
    }
  }

  const text = normalizeText(body.text ?? "");
  const wordCount = countWords(text);

  if (!text || wordCount < MIN_WORDS) {
    return NextResponse.json(
      { error: `El texto debe tener al menos ${MIN_WORDS} palabras.` },
      { status: 400 }
    );
  }

  if (wordCount > MAX_WORDS) {
    return NextResponse.json(
      { error: `El texto supera el límite de ${MAX_WORDS} palabras.` },
      { status: 400 }
    );
  }

  // 3) Cuota diaria según plan (sin registro / registrado / pro).
  const quota = await consumeQuotaFor(resolvedPlan, identifier);
  if (!quota.allowed) {
    return NextResponse.json(
      {
        error:
          quota.plan === "anonimo"
            ? "Has agotado tu comprobación gratuita de hoy. Crea una cuenta gratuita para tener hasta 3 al día, o hazte Pro para no tener límite."
            : "Has agotado tus comprobaciones de hoy para tu plan. Hazte Pro para no tener límite.",
        quota,
      },
      { status: 429 }
    );
  }

  const textHash = simpleHash(text);
  const candidatesCacheKey = `candidates:${textHash}`;

  let candidates = await getCached<SourceCandidate[]>(candidatesCacheKey);
  let queried: string[] = [];
  let failed: string[] = [];

  if (!candidates) {
    const queries = selectSearchQueries(text);
    const result = await searchAllSources(queries as string[]);
    candidates = result.candidates;
    queried = result.queried;
    failed = result.failed;
    // Cache corta (10 min) para permitir recalcular excluyendo fuentes sin
    // volver a golpear las APIs externas.
    await setCached(candidatesCacheKey, candidates, 60 * 10);
    await setCached(`${candidatesCacheKey}:meta`, { queried, failed }, 60 * 10);
  } else {
    const meta = await getCached<{ queried: string[]; failed: string[] }>(
      `${candidatesCacheKey}:meta`
    );
    queried = meta?.queried ?? [];
    failed = meta?.failed ?? [];
  }

  const excluded = new Set(body.excludedSourceIds ?? []);
  const filteredCandidates = candidates.filter((c) => !excluded.has(c.id));

  await ensureFullTextForTopCandidates(text, filteredCandidates);

  const report = await buildPlagiarismReport(
    text,
    filteredCandidates,
    queried as never,
    failed as never
  );

  // 4) Log de observabilidad (sin texto del usuario), para el panel.
  await recordCheckLog(
    buildLogEntryFromReport(report, {
      plan: quota.plan,
      turnstile: turnstileResult,
      identifierHash: hashIdentifier(quota.identifier),
    })
  );

  return NextResponse.json({
    report,
    availableSources: candidates.map((c) => ({ id: c.id, title: c.title, provider: c.provider })),
    rateLimit: { remaining: rate.remaining, limit: rate.limit },
    quota: {
      plan: quota.plan,
      planLabel: PLAN_LABELS[quota.plan],
      remaining: quota.remaining,
      limit: quota.limit,
    },
  });
}

function simpleHash(text: string): string {
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
  }
  return `${hash.toString(36)}-${text.length}`;
}

/**
 * Descarga la página completa solo de los candidatos más prometedores
 * (según una similitud rápida texto-vs-snippet), y muta cada candidato en
 * el sitio añadiéndole `pageText`. Sin este paso, el pipeline solo tendría
 * el snippet de 1-2 frases del buscador para comparar, lo que produce
 * falsos negativos graves en textos copiados de páginas web normales.
 */
async function ensureFullTextForTopCandidates(
  text: string,
  candidates: SourceCandidate[]
): Promise<void> {
  const ranked = [...candidates].sort(
    (a, b) =>
      quickRelevanceScore(text, b.snippet || b.title) -
      quickRelevanceScore(text, a.snippet || a.title)
  );

  const toFetch = ranked.slice(0, MAX_FULL_TEXT_FETCHES);

  await Promise.allSettled(
    toFetch.map(async (candidate) => {
      const pageText = await fetchPageText(candidate.url);
      if (pageText) candidate.pageText = pageText;
    })
  );
}
