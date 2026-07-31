import type { SourceMatch, SourceProvider } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { ExternalLink } from "lucide-react";

const PROVIDER_LABELS: Record<SourceProvider, string> = {
  duckduckgo: "Web (DuckDuckGo)",
  serper: "Web (Google vía Serper)",
  google_cse: "Web (Google CSE)",
  tavily: "Web (Tavily)",
  semantic_scholar: "Semantic Scholar",
  openalex: "OpenAlex",
  crossref: "Crossref",
  arxiv: "arXiv",
  wikipedia: "Wikipedia",
};

const MATCH_VARIANT = {
  exacto: "plagio",
  parcial: "parcial",
  parafraseado: "ia",
} as const;

interface Props {
  sources: SourceMatch[];
  excludedIds: Set<string>;
  onToggleExclude: (id: string) => void;
}

export function SourceList({ sources, excludedIds, onToggleExclude }: Props) {
  if (sources.length === 0) {
    return (
      <p className="text-sm text-muted py-6 text-center">
        No se encontraron fuentes con coincidencias relevantes.
      </p>
    );
  }

  return (
    <ul className="divide-y divide-border">
      {sources.map((match) => {
        const excluded = excludedIds.has(match.source.id);
        return (
          <li key={match.source.id} className={excluded ? "opacity-40" : ""}>
            <div className="py-4 flex items-start gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1.5">
                  <Badge variant={MATCH_VARIANT[match.matchType]}>{match.matchType}</Badge>
                  <Badge>{PROVIDER_LABELS[match.source.provider]}</Badge>
                  <span className="font-mono-data text-sm text-muted">
                    {match.overlapPercent}% de coincidencia
                  </span>
                </div>
                <a
                  href={match.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-display text-base font-medium hover:underline inline-flex items-center gap-1.5"
                >
                  {match.source.title}
                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-muted" />
                </a>
                {match.matchedFragments[0] && (
                  <p className="text-sm text-muted mt-1.5 line-clamp-2">
                    &ldquo;{match.matchedFragments[0].userText}&rdquo;
                  </p>
                )}
              </div>
              <div className="flex flex-col items-center gap-1 pt-1 shrink-0">
                <Switch
                  checked={!excluded}
                  onCheckedChange={() => onToggleExclude(match.source.id)}
                  aria-label={excluded ? "Incluir fuente" : "Excluir fuente"}
                />
                <span className="text-[10px] text-muted-2 uppercase tracking-wide">
                  {excluded ? "Excluida" : "Incluida"}
                </span>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
