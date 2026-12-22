import { useRef, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../design';
import { FormattedPassage } from './FormattedPassage';

export type SplitRatio = 'balanced' | 'wide-passage' | 'wide-questions';
export type ExamFontScale = 'normal' | 'large' | 'xlarge';

export interface ReadingSplitViewProps {
  passage: string;
  title?: string;
  examCode?: string;
  storageKey?: string;
  fontScale?: ExamFontScale;
  activeGap?: number | string;
  children: ReactNode;
}

function readStoredList(key: string): string[] {
  try {
    const raw = sessionStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string' && x.length >= 2) : [];
  } catch {
    return [];
  }
}

const FONT_CLASS: Record<ExamFontScale, string> = {
  normal: 'text-[1rem] leading-[1.8]',
  large: 'text-[1.125rem] leading-[1.85]',
  xlarge: 'text-[1.25rem] leading-[1.9]',
};

const GRID_CLASS: Record<SplitRatio, string> = {
  balanced: 'md:grid-cols-2',
  'wide-passage': 'md:grid-cols-[1.25fr_1fr]',
  'wide-questions': 'md:grid-cols-[1fr_1.25fr]',
};

/**
 * Official CBT Split-Screen Passage Reader:
 * - Independent left/right scrolling panes
 * - Interactive Text Highlighter (<mark>) & Margin Notes persisted per passage in sessionStorage
 * - Adjustable split ratio (42/58, 50/50, 58/42) and dynamic font scaling (A / A+ / A++)
 */
export function ReadingSplitView({
  passage,
  title,
  examCode,
  storageKey = 'default',
  fontScale = 'normal',
  activeGap,
  children,
}: ReadingSplitViewProps) {
  const { t } = useTranslation('exam');
  const hlKey = `e9x.exam.hl.${storageKey}`;
  const noteKey = `e9x.exam.note.${storageKey}`;

  const passageRef = useRef<HTMLElement | null>(null);
  const [highlights, setHighlights] = useState<string[]>(() => readStoredList(hlKey));
  const [notesOpen, setNotesOpen] = useState(false);
  const [noteText, setNoteText] = useState<string>(() => {
    try {
      return sessionStorage.getItem(noteKey) ?? '';
    } catch {
      return '';
    }
  });
  const [ratio, setRatio] = useState<SplitRatio>('balanced');
  const [hlHint, setHlHint] = useState(false);

  const applySelectionHighlight = () => {
    const sel = typeof window !== 'undefined' ? window.getSelection() : null;
    const raw = sel?.toString().trim() ?? '';
    if (!raw || raw.length < 2) {
      setHlHint(true);
      setTimeout(() => setHlHint(false), 2600);
      return;
    }
    if (passageRef.current && sel?.anchorNode && !passageRef.current.contains(sel.anchorNode)) {
      return;
    }
    const clean = raw.slice(0, 240);
    setHighlights((prev) => {
      const next = prev.includes(clean) ? prev : [...prev, clean];
      try {
        sessionStorage.setItem(hlKey, JSON.stringify(next));
      } catch {
        /* ignore quota */
      }
      return next;
    });
    sel?.removeAllRanges();
    setHlHint(false);
  };

  const clearHighlights = () => {
    setHighlights([]);
    try {
      sessionStorage.removeItem(hlKey);
    } catch {
      /* ignore */
    }
  };

  const updateNotes = (val: string) => {
    setNoteText(val);
    try {
      sessionStorage.setItem(noteKey, val);
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={cn('grid gap-5', GRID_CLASS[ratio])} data-testid="reading-split-view">
      {/* LEFT PANE: OFFICIAL READING STIMULUS WITH HIGHLIGHTER & NOTES */}
      <div className="flex min-w-0 flex-col overflow-hidden rounded-xl border border-edge/50 bg-surface shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-sunken px-3.5 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-extrabold uppercase tracking-wider text-ink">
              {examCode === 'TOEFL'
                ? '📖 Academic Passage'
                : examCode === 'TOEIC'
                  ? '📄 Document Stimulus'
                  : examCode === 'IELTS'
                    ? '📖 IELTS Reading Text'
                    : '📖 Bài đọc học thuật'}
            </span>
            <button
              type="button"
              data-testid="btn-highlight-selection"
              onClick={applySelectionHighlight}
              className="cursor-pointer rounded-lg border border-edge bg-surface px-2.5 py-1 font-bold text-ink transition-colors hover:bg-mark-bg hover:text-mark"
            >
              🖍️ Tô sáng
            </button>
            {highlights.length > 0 && (
              <button
                type="button"
                data-testid="btn-clear-highlights"
                onClick={clearHighlights}
                className="cursor-pointer rounded-lg border border-line bg-surface px-2 py-1 font-semibold text-muted hover:text-danger"
              >
                Xoá ({highlights.length})
              </button>
            )}
            <button
              type="button"
              data-testid="btn-toggle-passage-notes"
              aria-pressed={notesOpen}
              onClick={() => setNotesOpen((o) => !o)}
              className={cn(
                'cursor-pointer rounded-lg border px-2.5 py-1 font-bold transition-colors',
                notesOpen || noteText.trim().length > 0
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-edge bg-surface text-ink hover:bg-paper',
              )}
            >
              📝 Ghi chú{noteText.trim().length > 0 ? ' •' : ''}
            </button>
          </div>

          {/* Split Width Controls (visible on iPad & Desktop) */}
          <div className="hidden items-center gap-1 md:flex" role="group" aria-label="Tỷ lệ khung đọc">
            {(
              [
                { id: 'wide-passage', label: '60/40' },
                { id: 'balanced', label: '50/50' },
                { id: 'wide-questions', label: '40/60' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRatio(opt.id)}
                className={cn(
                  'cursor-pointer rounded-md px-2 py-0.5 text-[11px] font-bold',
                  ratio === opt.id ? 'bg-primary text-on-primary' : 'text-muted hover:bg-surface hover:text-ink',
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {hlHint && (
          <p role="status" className="border-b border-line bg-warning-bg px-3.5 py-1.5 text-xs font-semibold text-warning">
            Hãy bôi đen cụm từ bất kỳ trong bài đọc rồi bấm &ldquo;🖍️ Tô sáng&rdquo; (giống phần mềm thi IELTS CDI / VSTEP thật).
          </p>
        )}

        {notesOpen && (
          <div className="border-b border-line bg-paper p-3">
            <label htmlFor={`passage-note-${storageKey}`} className="mb-1 block text-xs font-bold text-ink">
              Ghi chú nháp cho bài đọc này (tự lưu khi chuyển câu):
            </label>
            <textarea
              id={`passage-note-${storageKey}`}
              rows={2}
              value={noteText}
              onChange={(e) => updateNotes(e.target.value)}
              placeholder="Ghi từ khoá từng đoạn (P1, P2, P3...), mốc thời gian hoặc tên nhà nghiên cứu..."
              className="w-full rounded-lg border border-edge bg-surface p-2 text-xs text-ink focus:border-primary focus:outline-none"
            />
          </div>
        )}

        <section
          ref={passageRef}
          aria-label={t('reading.passage')}
          className={cn('p-4 font-serif text-ink sm:p-5 md:max-h-[68vh] md:overflow-y-auto', FONT_CLASS[fontScale])}
          tabIndex={0}
        >
          {title && <h2 className="mb-3 font-serif text-xl font-bold text-ink">{title}</h2>}
          <FormattedPassage passage={passage} highlights={highlights} activeGap={activeGap} />
        </section>
      </div>

      {/* RIGHT PANE: NUMBERED EXAM QUESTION SHEET */}
      <div className={cn('min-w-0 rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5 md:max-h-[74vh] md:overflow-y-auto', FONT_CLASS[fontScale])}>
        {children}
      </div>
    </div>
  );
}
