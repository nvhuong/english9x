import { useTranslation } from 'react-i18next';
import { Badge, cn } from '../../design';
import { examUiMeta } from '../exam/examMeta';

export interface PickableCourse {
  id: string;
  code: string;
  title: string;
  examCode: string;
}

/** Courses to put in the order. Once `max` are ticked the others are disabled: an order never holds more than the plan allows. */
export function CoursePicker({ courses, max, value, onChange }: { courses: PickableCourse[]; max: number; value: string[]; onChange: (ids: string[]) => void }) {
  const { t } = useTranslation('billing');
  const full = value.length >= max;
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((x) => x !== id) : value.length >= max ? value : [...value, id]);
  return (
    <fieldset className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <legend className="font-sans text-lg font-black tracking-tight text-ink sm:text-xl">{t('checkout.courseLegend')}</legend>
        <p role="status" className="rounded-full bg-sunken px-3 py-1 text-xs font-extrabold text-primary" data-testid="course-count">
          {t('checkout.courseCount', { count: value.length, max })}
        </p>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {courses.map((c) => {
          const checked = value.includes(c.id);
          const disabled = full && !checked;
          return (
            <label
              key={c.id}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-4 py-3 transition-all',
                checked
                  ? 'border-primary bg-sunken/80 shadow-xs'
                  : disabled
                  ? 'cursor-not-allowed border-line/60 bg-paper/40 opacity-60'
                  : 'border-line bg-paper/60 hover:border-primary/50 hover:bg-surface',
              )}
            >
              <input
                type="checkbox"
                className="mt-1 size-4 shrink-0 accent-primary"
                checked={checked}
                disabled={disabled}
                onChange={() => toggle(c.id)}
              />
              <span className="flex flex-col gap-1">
                <span className="font-sans text-sm font-extrabold text-ink">{c.title}</span>
                <span className="inline-flex flex-wrap items-center gap-1.5 text-xs text-muted">
                  <Badge tone={examUiMeta(c.examCode).tone}>{c.examCode}</Badge>
                  <span className="font-mono">{c.code}</span>
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
