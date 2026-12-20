import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Badge, Button, EmptyState } from '../../design';
import { ExamHttpError, examApi } from './examApi';
import { examUiMeta } from './examMeta';
import { ExamRoom } from './ExamRoom';
import type { ExamAttemptView } from './types';
import { markFresh, useExamAttempt } from './useExamAttempt';

/** /exam/start/:testVersionId: starts (or continues) the attempt and goes to its room. */
export function StartExamPage() {
  const { testVersionId = '' } = useParams();
  const { t } = useTranslation('exam');
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<number | null>(null);
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const isPractice = new URLSearchParams(location.search).get('mode') === 'practice';
    examApi.start(testVersionId).then(
      (v) => {
        markFresh(v.attemptId);
        if (isPractice) {
          try {
            sessionStorage.setItem(`e9x.exam.practice.${v.attemptId}`, '1');
          } catch {
            /* ignore */
          }
        }
        navigate(`/exam/attempts/${v.attemptId}${location.search}`, { replace: true });
      },
      (e: unknown) => setError(e instanceof ExamHttpError ? e.status : 0),
    );
  }, [testVersionId, navigate, location.search]);
  if (error !== null) {
    return (
      <div className="mx-auto max-w-xl p-6">
        <EmptyState
          title={error === 403 ? t('start.notEntitled') : error === 404 ? t('start.notFound') : t('start.failed')}
          description={error === 403 ? t('start.notEntitledHelp') : undefined}
        />
        <div className="mt-4 flex flex-wrap gap-3">
          <Link to="/mock-exams" className="font-bold text-primary underline">
            ← Trung tâm Phòng thi ảo
          </Link>
          <Link to="/" className="text-primary underline">
            {t('result.home')}
          </Link>
        </div>
      </div>
    );
  }
  return <p role="status" className="p-8 text-center font-semibold text-muted">{t('start.starting')}</p>;
}

function Result({ view }: { view: ExamAttemptView }) {
  const { t } = useTranslation('exam');
  const r = view.result;
  const meta = examUiMeta(view.examCode);
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 py-12">
      <div className="rounded-3xl border border-line bg-surface p-8 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge tone={r?.interrupted ? 'danger' : 'success'}>
            {r?.interrupted ? '⚠️ CA THI BỊ GIÁN ĐOẠN' : '✅ BIÊN BẢN NỘP BÀI CHÍNH THỨC'}
          </Badge>
          <Badge tone={meta.tone}>
            <span aria-hidden="true">{meta.icon}</span> {meta.shortLabel}
          </Badge>
        </div>

        <h1 className="mt-4 font-sans text-3xl font-black tracking-tight text-ink sm:text-4xl">
          {r?.interrupted ? t('result.interruptedTitle') : t('result.title')}
        </h1>
        {view.title && <p className="mt-1 text-sm font-bold text-primary">{view.title}</p>}

        <p
          data-testid="exam-result"
          data-status={view.status}
          data-interrupted={String(Boolean(r?.interrupted))}
          className="mt-3 text-base font-medium text-ink"
        >
          {r?.interrupted ? t('result.interrupted') : t('result.submitted')}
        </p>
        <p className="mt-1 text-sm text-muted">{t('result.scoreLater')}</p>

        <div className="mt-6 flex flex-wrap gap-3 border-t border-line pt-6">
          <Button asChild>
            <Link to={`/results/attempts/${view.attemptId}`}>{t('result.viewResults')}</Link>
          </Button>
          <Button asChild variant="secondary">
            <Link to="/mock-exams">Về Trung tâm Phòng thi ảo</Link>
          </Button>
          <Button asChild variant="ghost">
            <Link to="/">{t('result.home')}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

/** /exam/attempts/:attemptId */
export function ExamAttemptPage() {
  const { attemptId = '' } = useParams();
  const { t } = useTranslation('exam');
  const navigate = useNavigate();
  const location = useLocation();
  const { load, setView, refresh } = useExamAttempt(attemptId);
  const urlPractice = new URLSearchParams(location.search).get('mode') === 'practice';
  if (load.status === 'loading') return <p role="status" className="p-8 text-center text-muted">{t('loading')}</p>;
  if (load.status === 'error') {
    return (
      <div className="mx-auto max-w-xl p-6">
        <EmptyState title={load.code === 404 ? t('start.notFound') : t('start.failed')} />
      </div>
    );
  }
  const view = load.view;
  if (view.status === 'SUBMITTED' || !view.currentSection) return <Result view={view} />;
  return (
    <ExamRoom
      key={`${view.attemptId}:${view.currentSection.sectionId}`}
      view={view}
      initialPracticeMode={urlPractice}
      onExit={() => navigate(`/mock-exams?exam=${encodeURIComponent(view.examCode)}`)}
      onView={setView}
      onRefresh={() => void refresh()}
    />
  );
}

export default ExamAttemptPage;
