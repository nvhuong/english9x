import { useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

export interface NavigatorQuestion {
  id: string;
  /** Number shown to the candidate (may be "5a"). */
  number: number | string;
  answered: boolean;
  flagged?: boolean;
}

/** A run of questions shown together (IELTS "Part 1", "Passage 2"): only the current one is expanded, like the real CDI footer. */
export interface NavigatorSegment {
  label: string;
  /** Inclusive indices into `questions`. */
  start: number;
  end: number;
}

export interface QuestionNavigatorProps {
  questions: readonly NavigatorQuestion[];
  currentId: string;
  onSelect: (id: string) => void;
  /** Buttons per row, used by Up/Down. Default 10. */
  columns?: number;
  className?: string;
  /** Compact single-row footer layout (small buttons, no legend). */
  compact?: boolean;
  segments?: readonly NavigatorSegment[];
}

/**
 * Question grid for the exam room. One tab stop (roving tabindex): arrows/Home/End move focus, Enter/Space select.
 * State is conveyed by text in the accessible name and by shape (filled = answered, flag glyph = flagged), not colour alone.
 */
export function QuestionNavigator({ questions, currentId, onSelect, columns = 10, className, compact = false, segments }: QuestionNavigatorProps) {
  const { t } = useTranslation();
  const [focusId, setFocusId] = useState(currentId);
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const active = questions.some((q) => q.id === focusId) ? focusId : currentId;

  const move = (to: number) => {
    const q = questions[Math.max(0, Math.min(questions.length - 1, to))];
    if (!q) return;
    setFocusId(q.id);
    refs.current.get(q.id)?.focus();
  };

  const onKeyDown = (e: KeyboardEvent, index: number) => {
    const target: Record<string, number> = {
      ArrowRight: index + 1,
      ArrowLeft: index - 1,
      ArrowDown: index + columns,
      ArrowUp: index - columns,
      Home: 0,
      End: questions.length - 1,
    };
    const to = target[e.key];
    if (to !== undefined) {
      e.preventDefault();
      move(to);
    }
  };

  const renderButton = (q: NavigatorQuestion, i: number) => {
    const isCurrent = q.id === currentId;
    const name = [t('navigator.question', { n: q.number }), q.answered ? t('navigator.answered') : t('navigator.unanswered'), q.flagged ? t('navigator.flagged') : null].filter(Boolean).join(', ');
    return (
      <button
        key={q.id}
        ref={(el) => {
          if (el) refs.current.set(q.id, el);
          else refs.current.delete(q.id);
        }}
        type="button"
        aria-label={name}
        aria-current={isCurrent ? 'step' : undefined}
        tabIndex={q.id === active ? 0 : -1}
        onFocus={() => setFocusId(q.id)}
        onKeyDown={(e) => onKeyDown(e, i)}
        onClick={() => onSelect(q.id)}
        className={cn(
          'relative shrink-0 cursor-pointer border-2 font-bold tabular-nums transition-all',
          compact ? 'size-8 rounded-lg text-xs' : 'size-10 rounded-xl text-sm',
          q.answered ? 'border-primary bg-primary text-on-primary shadow-xs' : 'border-edge bg-surface text-ink hover:border-primary hover:bg-sunken',
          isCurrent && (compact ? 'ring-2 ring-focus ring-offset-1 ring-offset-paper' : 'ring-2 ring-focus ring-offset-2 ring-offset-paper'),
        )}
      >
        <span aria-hidden="true">{q.number}</span>
        {q.flagged && (
          <span aria-hidden="true" className="absolute -right-1 -top-2 text-base leading-none text-accent">
            ⚑
          </span>
        )}
      </button>
    );
  };

  if (segments && segments.length > 0) {
    return (
      <div className={cn('min-w-0', className)}>
        <div role="group" aria-label={t('navigator.label')} className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto py-1">
          {segments.map((seg) => {
            const segQs = questions.slice(seg.start, seg.end + 1);
            if (segQs.length === 0) return null;
            const expanded = segQs.some((q) => q.id === currentId);
            const done = segQs.filter((q) => q.answered).length;
            if (!expanded) {
              return (
                <button
                  key={seg.label}
                  type="button"
                  data-testid="nav-segment"
                  onClick={() => onSelect(segQs[0]!.id)}
                  className="shrink-0 cursor-pointer whitespace-nowrap rounded-lg border border-edge bg-surface px-2.5 py-1.5 text-xs font-bold text-ink transition-colors hover:border-primary hover:bg-sunken"
                >
                  {seg.label} <span className="font-mono text-muted">{done}/{segQs.length}</span>
                </button>
              );
            }
            return (
              <div key={seg.label} className="flex shrink-0 items-center gap-1 rounded-xl border border-primary/30 bg-sunken/60 px-1.5 py-1">
                <span className="whitespace-nowrap px-1 text-xs font-extrabold text-ink">{seg.label}</span>
                {segQs.map((q, k) => renderButton(q, seg.start + k))}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div role="group" aria-label={t('navigator.label')} className={cn('flex gap-1.5', compact ? 'no-scrollbar flex-nowrap overflow-x-auto py-1' : 'flex-wrap')}>
        {questions.map((q, i) => renderButton(q, i))}
      </div>
      {!compact && (
        <ul aria-label={t('navigator.legend')} className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <li>■ {t('navigator.answered')}</li>
          <li>□ {t('navigator.unanswered')}</li>
          <li>⚑ {t('navigator.flagged')}</li>
        </ul>
      )}
    </div>
  );
}
