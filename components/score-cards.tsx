import type { PlagiarismReport } from "@/lib/types";
import { Badge } from "@/components/ui/badge";

interface Props {
  report: PlagiarismReport;
}

export function ScoreCards({ report }: Props) {
  const { originalityPercent, plagiarismPercent, exactPercent, partialPercent, aiDetection } = report;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      <ScoreCard
        label="Originalidad"
        value={originalityPercent}
        colorVar="--accent-original"
        detail="Texto sin coincidencias relevantes"
      />
      <ScoreCard
        label="Plagio detectado"
        value={plagiarismPercent}
        colorVar="--accent-plagio"
        detail={`${exactPercent}% exacto · ${partialPercent}% parcial/parafraseado`}
      />
      <ScoreCard
        label="Probabilidad de IA"
        value={aiDetection.aiProbability}
        colorVar="--accent-ai"
        detail={
          aiDetection.method === "modelo" || aiDetection.method === "combinado"
            ? "Modelo open-source + heurísticas"
            : "Estimado por heurísticas (modelo no disponible)"
        }
        extra={<Badge variant="ia">{aiDetection.label}</Badge>}
      />
    </div>
  );
}

function ScoreCard({
  label,
  value,
  colorVar,
  detail,
  extra,
}: {
  label: string;
  value: number;
  colorVar: string;
  detail: string;
  extra?: React.ReactNode;
}) {
  return (
    <div className="rounded-md border border-border bg-background-raised p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-muted uppercase tracking-wide">{label}</span>
        {extra}
      </div>
      <div className="font-mono-data text-4xl font-semibold mb-3" style={{ color: `var(${colorVar})` }}>
        {value}%
      </div>
      <div className="h-2.5 w-full rounded-full bg-border overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{ width: `${value}%`, backgroundColor: `var(${colorVar})` }}
        />
      </div>
      <p className="text-xs text-muted-2 mt-3">{detail}</p>
    </div>
  );
}
