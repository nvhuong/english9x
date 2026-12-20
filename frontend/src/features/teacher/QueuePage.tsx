import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { ApiProblemError } from '../../api/problem';
import { Badge, Button, EmptyState, cn } from '../../design';
import { FormAlert } from '../auth/components';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../exam/examMeta';
import { useClaim, useQueue, useRelease } from './queries';

/** /cms/grading-queue: the submissions waiting for a teacher of this side, and the ones this teacher holds (F35). A claimed submission is hidden from the other teachers. */
export default function QueuePage() {
  const { t } = useTranslation('teacher');
  const [exam, setExam] = useState('');
  const q = useQueue(exam.trim().toUpperCase());
  const claim = useClaim();
  const release = useRelease();
  const lost = claim.error instanceof ApiProblemError && (claim.error.status === 409 || claim.error.status === 404);

  const items = q.data ?? [];
  const mineCount = items.filter((i) => i.mine).length;
  const openCount = items.length - mineCount;

  return (
    <div className="flex flex-col gap-6 pb-10">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="violet">🧑‍🏫 HỘI ĐỒNG CHẤM THI WRITING &amp; SPEAKING • 6 CHỨNG CHỈ</Badge>
            <h1 className="mt-2 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">{t('queue.title')}</h1>
            <p className="mt-1 max-w-2xl text-xs text-muted sm:text-sm">{t('queue.description')}</p>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-bold">
            <span className="rounded-xl border border-line bg-surface px-3 py-2 text-ink">
              Đang nhận chấm: <strong className="font-mono text-primary">{mineCount}</strong>
            </span>
            <span className="rounded-xl border border-line bg-surface px-3 py-2 text-ink">
              Chờ nhận bài: <strong className="font-mono text-accent">{openCount}</strong>
            </span>
          </div>
        </div>

        {/* 1-Click 6-Certificate Filter Pills */}
        <div className="no-scrollbar mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-line pt-3.5 sm:flex-wrap">
          <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-muted">{t('queue.exam')}:</span>
          {[
            { code: '', label: 'Tất cả 6 kỳ thi' },
            ...EXAM_CATALOG_ORDER.map((c) => ({ code: c, label: `${examUiMeta(c).icon} ${examUiMeta(c).shortLabel}` })),
          ].map((pill) => (
            <button
              key={pill.code || 'ALL'}
              type="button"
              data-testid={`queue-filter-${pill.code || 'ALL'}`}
              aria-pressed={exam === pill.code}
              onClick={() => setExam(pill.code)}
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

      {lost && <FormAlert>{t('queue.taken')}</FormAlert>}
      {q.isPending ? (
        <p role="status" className="text-muted">{t('loading')}</p>
      ) : q.isError ? (
        <div className="flex flex-col items-start gap-3">
          <EmptyState title={t('queue.errorTitle')} description={t('queue.error')} />
          <Button variant="secondary" onClick={() => void q.refetch()}>{t('retry')}</Button>
        </div>
      ) : q.data.length === 0 ? (
        <EmptyState icon="✨" title={t('queue.emptyTitle')} description={t('queue.empty')} />
      ) : (
        <ul aria-label={t('queue.title')} className="flex flex-col gap-3">
          {q.data.map((i) => {
            const meta = examUiMeta(i.examCode);
            return (
              <li
                key={i.id}
                data-testid="queue-item"
                data-item-id={i.id}
                className="card-bento flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 sm:p-5"
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={meta.tone}>
                      <span aria-hidden="true">{meta.icon}</span> {i.examCode}
                    </Badge>
                    {i.mine ? <Badge tone="info">{t('queue.mine')}</Badge> : <Badge tone="neutral">{t('queue.open')}</Badge>}
                    <span className="font-mono text-xs text-muted">#{i.id.slice(0, 8).toUpperCase()}</span>
                  </div>
                  <span className="text-xs font-medium text-muted">
                    {t('queue.submitted', { at: new Date(i.createdAt).toLocaleString() })}
                    {i.claimDueAt ? ` · ${t('queue.due', { at: new Date(i.claimDueAt).toLocaleString() })}` : ''}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {i.mine ? (
                    <>
                      <Button asChild variant="primary" size="sm">
                        <Link to={`/cms/grading-queue/${i.id}`}>{t('queue.grade')}</Link>
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => release.mutate(i.id)} disabled={release.isPending}>
                        {t('queue.release')}
                      </Button>
                    </>
                  ) : (
                    <Button size="sm" onClick={() => claim.mutate(i.id)} disabled={claim.isPending}>
                      {t('queue.claim')}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
