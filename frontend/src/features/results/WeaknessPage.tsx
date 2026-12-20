import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../app/stores/auth';
import { Badge, Button, EmptyState, cn } from '../../design';
import { FormAlert } from '../auth/components';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../exam/examMeta';
import { fetchNotebookSummary, type NotebookSummary } from '../practice/practiceApi';
import { percent } from './format';
import { useWeakness } from './queries';
import type { Recommendation, TypeRate } from './types';

/** /results/weakness: the share of right answers per question type over my scored tests, worst first, with 1-click timed drilling & method lessons. */
export default function WeaknessPage() {
  const { t } = useTranslation('results');
  const [params, setParams] = useSearchParams();
  const exam = params.get('exam') ?? '';
  const q = useWeakness(exam);
  const isAuthed = useAuthStore((s) => s.status === 'authenticated');
  const [notebook, setNotebook] = useState<NotebookSummary | null>(null);

  useEffect(() => {
    if (!isAuthed) return;
    const ctrl = new AbortController();
    fetchNotebookSummary(exam || undefined, ctrl.signal)
      .then(setNotebook)
      .catch(() => setNotebook(null));
    return () => ctrl.abort();
  }, [isAuthed, exam]);

  const setExamFilter = (next: string) => {
    const p = new URLSearchParams(params);
    if (!next) p.delete('exam');
    else p.set('exam', next);
    setParams(p, { replace: true });
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-7 pb-12">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">{t('weakness.title')}</h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">{t('weakness.description')}</p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-2xl border border-line bg-sunken/85 p-1">
            <Link
              to="/progress"
              className="rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-ink no-underline transition-colors hover:bg-surface"
            >
              📈 Tiến trình học
            </Link>
            <span className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-on-primary shadow-xs">
              🎯 Radar điểm yếu
            </span>
          </div>
        </div>

        <div className="no-scrollbar mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-line pt-3.5 sm:flex-wrap">
          <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted">{t('weakness.exam')}:</span>
          {[
            { code: '', label: t('weakness.allExams') },
            ...EXAM_CATALOG_ORDER.map((c) => ({ code: c, label: `${examUiMeta(c).icon} ${examUiMeta(c).shortLabel}` })),
          ].map((pill) => (
            <button
              key={pill.code || 'ALL'}
              type="button"
              aria-pressed={exam === pill.code}
              onClick={() => setExamFilter(pill.code)}
              className={cn(
                'shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
                exam === pill.code
                  ? 'border-primary bg-primary text-on-primary shadow-xs'
                  : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
              )}
            >
              {pill.label}
            </button>
          ))}
        </div>
      </header>
      {notebook && (notebook.wrongActive > 0 || notebook.bookmarkedCount > 0 || notebook.masteredCount > 0) && (
        <section
          data-testid="weakness-notebook-card"
          className="card-bento flex flex-col gap-3.5 rounded-3xl border border-primary/30 bg-surface p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-sans text-lg font-black text-ink sm:text-xl">📕 Sổ Tay Câu Hay Sai &amp; Đánh Dấu ⭐</h2>
              <p className="mt-0.5 text-xs text-muted sm:text-sm">
                Đang có <strong className="text-danger">{notebook.wrongActive} câu cần làm lại</strong>,{' '}
                <strong className="text-primary">{notebook.bookmarkedCount} câu đánh dấu sao</strong> và{' '}
                <strong className="text-success">{notebook.masteredCount} câu đã khắc phục</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {notebook.wrongActive > 0 && (
                <Button asChild variant="primary" size="sm">
                  <Link
                    to={`/practice?mode=notebook${exam ? `&exam=${encodeURIComponent(exam)}` : ''}&filter=WRONG`}
                    data-testid="btn-weakness-retry-all-wrong"
                  >
                    🔄 Luyện lại toàn bộ {notebook.wrongActive} câu sai →
                  </Link>
                </Button>
              )}
              {notebook.bookmarkedCount > 0 && (
                <Button asChild variant="secondary" size="sm">
                  <Link to={`/practice?mode=notebook${exam ? `&exam=${encodeURIComponent(exam)}` : ''}&filter=BOOKMARKED`}>
                    ⭐ Mở câu đã lưu ({notebook.bookmarkedCount})
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </section>
      )}
      {q.isPending && <p role="status" className="text-sm font-medium text-muted">{t('weakness.loading')}</p>}
      {q.isError && (
        <div className="flex flex-col items-start gap-2">
          <FormAlert>{t('weakness.loadFailed')}</FormAlert>
          <Button variant="secondary" onClick={() => void q.refetch()}>{t('retry')}</Button>
        </div>
      )}
      {q.data && q.data.types.length === 0 && <EmptyState icon="📊" title={t('weakness.empty')} description={t('weakness.emptyHint')} />}
      {q.data && q.data.types.length > 0 && (
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-muted">
            <span>{t('weakness.basedOn', { count: q.data.attempts })}</span>
            <Badge tone="mint">Tự động cập nhật theo kết quả mới nhất</Badge>
          </div>
          <div className="card-bento rounded-3xl p-5 sm:p-6">
            <Rates types={q.data.types} />
          </div>
          <Recommendations items={q.data.recommendations} />
        </div>
      )}
    </div>
  );
}

function Rates({ types }: { types: TypeRate[] }) {
  const { t } = useTranslation('results');
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm" data-testid="weakness-table">
        <caption className="sr-only">{t('weakness.tableCaption')}</caption>
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
            <th scope="col" className="py-2.5 pr-3 font-bold">{t('weakness.type')}</th>
            <th scope="col" className="py-2.5 pr-3 font-bold">{t('weakness.rightOfTotal')}</th>
            <th scope="col" className="py-2.5 pr-3 font-bold">{t('weakness.rate')}</th>
            <th scope="col" className="py-2.5 text-right font-bold">Luyện ngay</th>
          </tr>
        </thead>
        <tbody>
          {types.map((r) => {
            const pct = percent(r.rate);
            const barTone = pct >= 80 ? 'bg-mint' : pct >= 50 ? 'bg-warning' : 'bg-accent';
            return (
              <tr key={r.typeCode} data-testid="type-rate" data-type={r.typeCode} className="border-b border-line/70 last:border-b-0">
                <th scope="row" className="py-3 pr-3 font-semibold text-ink">{r.typeName}</th>
                <td className="py-3 pr-3 font-mono text-ink">{r.correct} / {r.total}</td>
                <td className="py-3 pr-3">
                  <div className="flex items-center gap-3">
                    <div aria-hidden="true" className="h-2.5 w-32 overflow-hidden rounded-full bg-sunken">
                      <div className={cn('h-full rounded-full transition-all', barTone)} style={{ width: `${pct}%` }} />
                    </div>
                    <span className="font-mono font-extrabold text-ink">{t('weakness.percent', { value: pct })}</span>
                  </div>
                </td>
                <td className="py-3 text-right">
                  <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                    {r.total > r.correct && (
                      <Link
                        to={`/practice?mode=notebook&type=${encodeURIComponent(r.typeCode)}&filter=WRONG`}
                        data-testid={`retry-wrong-type-${r.typeCode}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-danger/40 bg-danger-bg/60 px-2.5 py-1.5 text-xs font-extrabold text-danger no-underline transition-colors hover:bg-danger-bg"
                      >
                        🔄 Làm lại {r.total - r.correct} câu sai
                      </Link>
                    )}
                    <Link
                      to={`/practice?type=${encodeURIComponent(r.typeCode)}`}
                      data-testid={`drill-weak-type-${r.typeCode}`}
                      className="inline-flex items-center gap-1 rounded-xl border border-edge bg-paper px-3 py-1.5 text-xs font-extrabold text-primary no-underline transition-colors hover:border-primary hover:bg-sunken"
                    >
                      🎯 Luyện bấm giờ →
                    </Link>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Recommendations({ items }: { items: Recommendation[] }) {
  const { t } = useTranslation('results');
  return (
    <section aria-labelledby="rec-h" className="flex flex-col gap-4">
      <div>
        <h2 id="rec-h" className="font-sans text-xl font-black tracking-tight text-ink">{t('weakness.recommendationsTitle')}</h2>
        <p className="mt-1 text-sm text-muted">{t('weakness.recommendationsHint')}</p>
      </div>
      {items.length === 0 ? (
        <p className="rounded-2xl bg-sunken/70 p-4 text-sm text-muted">{t('weakness.noRecommendations')}</p>
      ) : (
        <ul className="flex flex-col gap-4">
          {items.map((r) => (
            <li
              key={r.typeCode}
              data-testid="recommendation"
              data-type={r.typeCode}
              className="card-bento flex flex-col gap-3 rounded-3xl p-5 hover:border-primary"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <span className="font-sans text-base font-extrabold text-ink">{r.typeName}</span>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="danger">
                    {t('weakness.percent', { value: percent(r.rate) })} chính xác
                  </Badge>
                  <Link
                    to={`/practice?type=${encodeURIComponent(r.typeCode)}`}
                    className="rounded-xl bg-primary px-3 py-1 text-xs font-extrabold text-on-primary no-underline hover:bg-primary-hover"
                  >
                    🎯 Luyện ngay dạng này
                  </Link>
                </div>
              </div>
              <ul className="flex flex-col gap-2">
                {r.lessons.map((l) => (
                  <li key={l.lessonId} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-paper px-3.5 py-2.5 text-sm">
                    <Link
                      to={`/learn/lessons/${l.lessonId}`}
                      className="inline-flex items-center gap-2 font-bold text-primary no-underline hover:underline"
                    >
                      <span aria-hidden="true">📖</span>
                      <span>{t('weakness.openLesson', { title: l.title })}</span>
                    </Link>
                    <span className="text-xs font-medium text-muted">{t('weakness.fromCourse', { course: l.courseTitle })}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
