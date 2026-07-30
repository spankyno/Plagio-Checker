"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { LogEntry } from "@/lib/log";

export function PanelDashboard({ token }: { token?: string }) {
  const [logs, setLogs] = useState<LogEntry[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const url = token ? `/api/logs?token=${encodeURIComponent(token)}` : "/api/logs";
      const res = await fetch(url);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error ?? "No se han podido cargar los logs.");
        return;
      }
      setLogs(json.logs);
    } catch {
      setError("No se ha podido contactar con el servidor.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    // Carga inicial de datos al montar: patrón estándar de fetch-on-mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
  }, [load]);

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button variant="outline" size="sm" onClick={load} disabled={loading}>
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          Actualizar
        </Button>
      </div>

      {error && (
        <div className="rounded-md border border-accent-plagio bg-accent-plagio-bg text-accent-plagio px-4 py-3 text-sm mb-4">
          {error}
        </div>
      )}

      {logs && logs.length === 0 && (
        <p className="text-sm text-muted text-center py-10">
          Todavía no hay comprobaciones registradas.
        </p>
      )}

      {logs && logs.length > 0 && (
        <Card>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-sm font-mono-data">
              <thead>
                <tr className="border-b border-border text-left text-muted-2 text-xs uppercase tracking-wide">
                  <th className="px-4 py-3 font-medium">Hora</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Palabras</th>
                  <th className="px-4 py-3 font-medium">Candidatos</th>
                  <th className="px-4 py-3 font-medium">Con texto completo</th>
                  <th className="px-4 py-3 font-medium">Fuentes con match</th>
                  <th className="px-4 py-3 font-medium">Original.</th>
                  <th className="px-4 py-3 font-medium">Plagio</th>
                  <th className="px-4 py-3 font-medium">IA</th>
                  <th className="px-4 py-3 font-medium">Turnstile</th>
                  <th className="px-4 py-3 font-medium">Fuentes falladas</th>
                  <th className="px-4 py-3 font-medium">ms</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap text-muted">
                      {new Date(log.timestamp).toLocaleString("es-ES")}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge>{log.plan}</Badge>
                    </td>
                    <td className="px-4 py-2.5">{log.wordCount}</td>
                    <td className="px-4 py-2.5">{log.candidatesFound}</td>
                    <td className="px-4 py-2.5">{log.candidatesWithFullText}</td>
                    <td className="px-4 py-2.5">{log.sourcesMatched}</td>
                    <td className="px-4 py-2.5 text-accent-original">
                      {log.originalityPercent}%
                    </td>
                    <td className="px-4 py-2.5 text-accent-plagio">{log.plagiarismPercent}%</td>
                    <td className="px-4 py-2.5 text-accent-ai">{log.aiProbability}%</td>
                    <td className="px-4 py-2.5">
                      <Badge
                        variant={
                          log.turnstile === "verificado"
                            ? "original"
                            : log.turnstile === "fallido"
                              ? "plagio"
                              : "default"
                        }
                      >
                        {log.turnstile}
                      </Badge>
                    </td>
                    <td className="px-4 py-2.5 text-muted-2">
                      {log.providersFailed.length > 0 ? log.providersFailed.join(", ") : "—"}
                    </td>
                    <td className="px-4 py-2.5 text-muted-2">{log.processingTimeMs}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
