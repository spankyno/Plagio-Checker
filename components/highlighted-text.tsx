import type { HighlightSpan } from "@/lib/types";

interface Props {
  text: string;
  highlights: HighlightSpan[];
}

export function HighlightedText({ text, highlights }: Props) {
  if (highlights.length === 0) {
    return <p className="whitespace-pre-wrap leading-relaxed">{text}</p>;
  }

  const sorted = [...highlights].sort((a, b) => a.start - b.start);
  const nodes: React.ReactNode[] = [];
  let cursor = 0;

  sorted.forEach((h, i) => {
    if (h.start > cursor) {
      nodes.push(<span key={`plain-${i}`}>{text.slice(cursor, h.start)}</span>);
    }
    nodes.push(
      <mark key={`mark-${i}`} className={`match-${h.matchType}`}>
        {text.slice(h.start, h.end)}
      </mark>
    );
    cursor = Math.max(cursor, h.end);
  });

  if (cursor < text.length) {
    nodes.push(<span key="plain-last">{text.slice(cursor)}</span>);
  }

  return <p className="whitespace-pre-wrap leading-relaxed">{nodes}</p>;
}
