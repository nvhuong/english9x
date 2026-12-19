import type { ReactNode } from 'react';
import { cn } from '../../design';

export interface FormattedPassageProps {
  passage: string;
  highlights?: readonly string[];
  activeGap?: number | string;
}

interface PassageSection {
  header: string | null;
  body: string;
}

function splitMultiPassages(raw: string): PassageSection[] {
  const regex = /---\[\s*([^\]]+?)\s*\]---\s*/g;
  const matches = [...raw.matchAll(regex)];
  if (matches.length === 0) {
    return [{ header: null, body: raw.trim() }];
  }
  const sections: PassageSection[] = [];
  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i]!;
    const start = (cur.index ?? 0) + cur[0].length;
    const end = i + 1 < matches.length ? (matches[i + 1]!.index ?? raw.length) : raw.length;
    sections.push({
      header: cur[1]!.trim(),
      body: raw.slice(start, end).trim(),
    });
  }
  return sections;
}

function renderWithHighlights(chunk: string, phrases: readonly string[]): ReactNode {
  if (phrases.length === 0) return chunk;
  const escaped = [...phrases]
    .sort((a, b) => b.length - a.length)
    .map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (escaped.length === 0) return chunk;
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  return chunk.split(regex).map((part, idx) =>
    idx % 2 === 1 ? (
      <mark key={idx} className="rounded-xs bg-mark-bg px-0.5 font-medium text-mark">
        {part}
      </mark>
    ) : (
      part
    ),
  );
}

function renderInlineMarkers(text: string, highlights: readonly string[], activeGap?: number | string): ReactNode {
  // Match TOEIC Part 6 blanks [131]..[146], Part 7 / TOEFL / VSTEP insertion markers [1]..[4] or [A]..[D]
  const tokenRegex = /(\[(?:\d{1,3}|[A-D])\])/g;
  const parts = text.split(tokenRegex);
  return parts.map((part, idx) => {
    if (idx % 2 === 1) {
      const inner = part.slice(1, -1);
      const isActive = activeGap !== undefined && String(activeGap) === inner;
      return (
        <span
          key={idx}
          className={cn(
            'mx-0.5 inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-xs font-extrabold align-baseline',
            isActive
              ? 'border-primary bg-primary text-on-primary shadow-xs'
              : 'border-primary/35 bg-sunken text-primary',
          )}
        >
          {part}
        </span>
      );
    }
    return <span key={idx}>{renderWithHighlights(part, highlights)}</span>;
  });
}

/**
 * Authentic ETS / Cambridge Passage Formatter:
 * - Splits Double & Triple Passages (`---[ Passage 1: ... ]---`) into distinct bordered Document Cards
 * - Preserves line breaks (`whitespace-pre-line`) for emails (`To:/From:/Subject:`), invoices, schedules & chat chains
 * - Highlights numbered blanks `[131]..[146]` and sentence-insertion slots `[1]..[4]`
 */
export function FormattedPassage({ passage, highlights = [], activeGap }: FormattedPassageProps) {
  const sections = splitMultiPassages(passage);

  if (sections.length === 1 && !sections[0]!.header) {
    return (
      <div className="flex flex-col gap-3.5">
        {sections[0]!.body.split(/\n\s*\n/).map((para, i) => (
          <p key={i} className="whitespace-pre-line leading-relaxed text-ink">
            {renderInlineMarkers(para, highlights, activeGap)}
          </p>
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4" data-testid="multi-passage-stack">
      {sections.map((sec, idx) => (
        <article
          key={idx}
          data-testid="ets-document-card"
          className="overflow-hidden rounded-xl border border-line bg-surface shadow-xs"
        >
          {sec.header && (
            <header className="flex items-center justify-between gap-2 border-b border-line bg-sunken px-3.5 py-2 font-sans text-xs font-extrabold text-ink">
              <span>📄 {sec.header}</span>
              <span className="rounded-md border border-line bg-surface px-2 py-0.5 font-mono text-[11px] text-primary">
                Doc {idx + 1}/{sections.length}
              </span>
            </header>
          )}
          <div className="flex flex-col gap-3 p-3.5 sm:p-4">
            {sec.body.split(/\n\s*\n/).map((para, pIdx) => (
              <p key={pIdx} className="whitespace-pre-line leading-relaxed text-ink">
                {renderInlineMarkers(para, highlights, activeGap)}
              </p>
            ))}
          </div>
        </article>
      ))}
    </div>
  );
}
