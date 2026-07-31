"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, ScanSearch, FileText, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScoreCards } from "@/components/score-cards";
import { HighlightedText } from "@/components/highlighted-text";
import { SourceList } from "@/components/source-list";
import { TurnstileGate } from "@/components/turnstile-gate";
import type { PlagiarismReport } from "@/lib/types";

const MAX_WORDS = 5000;
const MIN_WORDS = 30;

interface AvailableSource {
  id: string;
  title: string;
  provider: string;
}

interface QuotaInfo {
  plan: "anonimo" | "registrado" | "pro";
  planLabel: string;
  remaining: number | null;
  limit: number | null;
}

interface ApiResponse {
  report: PlagiarismReport;
  availableSources: AvailableSource[];
  rateLimit: { remaining: number; limit: number };
  quota: QuotaInfo;
}

type Status = "idle" | "loading" | "error" | "done";

export function HomeClient({ clerkConfigured }: { clerkConfigured: boolean }) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [excludedIds, setExcludedIds] = useState<Set<string>>(new Set());
  const [recalculating, setRecalculating] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState<{ plan: string } | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  const wordCount = useMemo(
    () => (text.trim().length ? text.trim().split(/\s+/).length : 0),
    [text]
  );

  const tooShort = wordCount > 0 && wordCount < MIN_WORDS;
  const tooLong = wordCount > MAX_WORDS;
  const canSubmit = wordCount >= MIN_WORDS && wordCount <= MAX_WORDS && status !== "loading";

  async function runCheck(excluded: string[] = []) {
    setError(null);
    setQuotaExceeded(null);
    if (excluded.length === 0) {
      setStatus("loading");
      setData(null);
    } else {
      setRecalculating(true);
    }

    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text,
          excludedSourceIds: excluded,
          turnstileToken: turnstileToken ?? undefined,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        setError(json.error ?? "Ha ocurrido un error inesperado.");
        if (res.status === 429 && json.quota) {
          setQuotaExceeded({ plan: json.quota.plan });
        }
        setStatus("error");
        return;
      }

      setData(json);
      setStatus("done");
      setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    } catch {
      setError("No se ha podido contactar con el servidor. Inténtalo de nuevo.");
      setStatus("error");
    } finally {
      setRecalculating(false);
    }
  }

  function toggleExclude(id: string) {
    setExcludedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleRecalculate() {
    runCheck(Array.from(excludedIds));
  }

  const visibleSources = useMemo(() => {
    if (!data) return [];
    return data.report.sources;
  }, [data]);

  return (
    <>
      <main className="flex-1">
        <section className="mx-auto max-w-5xl px-6 pt-14 pb-8">
          <p className="font-mono-data text-xs uppercase tracking-[0.2em] text-muted mb-3">
            Informe de originalidad · gratuito y anónimo
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-medium leading-[1.05] max-w-2xl mb-4">
            Comprueba el plagio y el contenido generado por IA en tu texto.
          </h1>
          <p className="text-muted max-w-xl leading-relaxed">
            Pega tu texto y lo contrastamos contra la web abierta y varias bases
            académicas (Semantic Scholar, OpenAlex, Crossref, arXiv, Wikipedia),
            combinando algoritmos clásicos de similitud con un detector de IA
            gratuito. Sin registro. No guardamos tu texto.
          </p>
        </section>

        <section className="mx-auto max-w-5xl px-6 pb-16">
          <Card>
            <CardContent className="p-0">
              <div className="p-5">
                <Textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="Pega aquí el texto que quieres analizar (mínimo 30 palabras)…"
                  rows={12}
                  className="border-0 shadow-none focus-visible:ring-0 px-0 py-0 text-lg resize-y min-h-[220px]"
                  maxLength={40000}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-t border-border">
                <div className="font-mono-data text-sm text-muted">
                  {wordCount.toLocaleString("es-ES")} / {MAX_WORDS.toLocaleString("es-ES")} palabras
                  {tooShort && (
                    <span className="text-accent-plagio ml-2">
                      (mínimo {MIN_WORDS} palabras)
                    </span>
                  )}
                  {tooLong && <span className="text-accent-plagio ml-2">(demasiado largo)</span>}
                </div>
                <div className="flex items-center gap-3">
                  <TurnstileGate clerkConfigured={clerkConfigured} onToken={setTurnstileToken} />
                  <Button
                    onClick={() => {
                      setExcludedIds(new Set());
                      runCheck();
                    }}
                    disabled={!canSubmit}
                  >
                    {status === "loading" ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Analizando…
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4" />
                        Comprobar plagio y IA
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {error && (
            <div className="mt-4 rounded-md border border-accent-plagio bg-accent-plagio-bg text-accent-plagio px-4 py-3 text-sm animate-rise">
              {error}
              {quotaExceeded && (
                <div className="mt-2 flex flex-wrap gap-3">
                  {quotaExceeded.plan === "anonimo" && (
                    <Link href="/acerca-de" className="underline hover:no-underline">
                      Ver planes y crear una cuenta gratuita
                    </Link>
                  )}
                  {quotaExceeded.plan === "registrado" && (
                    <Link href="/acerca-de" className="underline hover:no-underline">
                      Ver cómo pasarte a Pro
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}

          {status === "loading" && (
            <div className="mt-8 space-y-3 animate-rise">
              <SkeletonLine text="Preprocesando texto y generando huellas Winnowing…" />
              <SkeletonLine text="Consultando DuckDuckGo, Semantic Scholar, OpenAlex, Crossref, arXiv y Wikipedia…" />
              <SkeletonLine text="Calculando similitud MinHash y TF-IDF…" />
              <SkeletonLine text="Estimando probabilidad de contenido generado por IA…" />
            </div>
          )}

          {data && status === "done" && (
            <div ref={resultsRef} className="mt-10 space-y-6 animate-rise scroll-mt-8">
              <ScoreCards report={data.report} />

              <div className="flex flex-wrap items-center gap-4 text-xs text-muted-2 font-mono-data">
                <span>{data.report.stats.wordCount} palabras</span>
                <span>·</span>
                <span>{data.report.stats.sentenceCount} oraciones</span>
                <span>·</span>
                <span>{data.report.stats.candidatesFound} candidatos encontrados</span>
                <span>·</span>
                <span>{data.report.stats.candidatesWithFullText} con texto completo analizado</span>
                <span>·</span>
                <span>{data.report.stats.processingTimeMs} ms de análisis</span>
                <span>·</span>
                <span>
                  Plan {data.quota.planLabel}
                  {data.quota.limit !== null &&
                    ` · ${data.quota.remaining} de ${data.quota.limit} comprobaciones restantes hoy`}
                </span>
                {data.report.stats.sourcesFailed.length > 0 && (
                  <>
                    <span>·</span>
                    <span className="text-accent-partial">
                      {data.report.stats.sourcesFailed.length} fuente(s) no disponible(s) en este momento
                    </span>
                  </>
                )}
              </div>

              {data.report.stats.candidatesFound === 0 && (
                <div className="rounded-md border border-accent-partial bg-accent-partial-bg text-accent-partial px-4 py-3 text-sm">
                  Ninguna fuente devolvió candidatos para este texto. Es
                  habitual si DuckDuckGo ha bloqueado la petición (ocurre con
                  frecuencia en despliegues en la nube) y el texto no
                  coincide con contenido académico o de Wikipedia. Añadir una
                  clave gratuita de Serper.dev mejora mucho la cobertura de
                  la web general — ver la sección correspondiente en el README.
                </div>
              )}

              <Card>
                <CardContent className="p-5">
                  <Tabs defaultValue="texto">
                    <TabsList>
                      <TabsTrigger value="texto">
                        <FileText className="h-3.5 w-3.5 mr-1.5 inline" />
                        Texto resaltado
                      </TabsTrigger>
                      <TabsTrigger value="fuentes">
                        <ScanSearch className="h-3.5 w-3.5 mr-1.5 inline" />
                        Fuentes encontradas ({visibleSources.length})
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="texto">
                      <div className="flex flex-wrap gap-4 text-xs text-muted mb-4 font-mono-data">
                        <LegendDot className="match-exacto" label="Coincidencia exacta" />
                        <LegendDot className="match-parcial" label="Coincidencia parcial" />
                        <LegendDot className="match-parafraseado" label="Posible paráfrasis" />
                      </div>
                      <HighlightedText text={text} highlights={data.report.highlights} />
                    </TabsContent>

                    <TabsContent value="fuentes">
                      <SourceList
                        sources={visibleSources}
                        excludedIds={excludedIds}
                        onToggleExclude={toggleExclude}
                      />
                      {visibleSources.length > 0 && (
                        <div className="pt-4 border-t border-border flex justify-end">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRecalculate}
                            disabled={recalculating}
                          >
                            {recalculating ? (
                              <>
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                Recalculando…
                              </>
                            ) : (
                              "Recalcular excluyendo fuentes desmarcadas"
                            )}
                          </Button>
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>
          )}
        </section>
      </main>
    </>
  );
}

function SkeletonLine({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-3 rounded-md border border-border bg-background-raised px-4 py-3">
      <Loader2 className="h-3.5 w-3.5 animate-spin text-muted shrink-0" />
      <span className="text-sm text-muted font-mono-data">{text}</span>
    </div>
  );
}

function LegendDot({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <mark className={`${className} inline-block h-3 w-3 rounded-sm p-0`} />
      {label}
    </span>
  );
}
