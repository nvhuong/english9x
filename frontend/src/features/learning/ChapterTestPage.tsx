import { useQueries } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { ApiProblemError } from '../../api/problem';
import { ctxKey, useContextStore } from '../../app/stores/context';
import { Badge, Button, EmptyState } from '../../design';
import { useApi } from '../../api/useApi';
import { FormattedPassage } from '../exam/FormattedPassage';
import { QuestionInput } from '../exam/QuestionInput';
import { ZoomableImage } from '../exam/ZoomableImage';
import { isAnswered, kindOfQuestion } from '../exam/kinds';
import type { Json, JsonObject } from '../exam/types';
import { PracticeAudioPlayer } from '../practice/PracticeAudioPlayer';
import { lessonPath } from './ChapterMap';
import { sendHeartbeat, useChapterMap, useChapterTest, useHeartbeatIntervalMs, useSubmitAttempt } from './queries';
import { useStudyHeartbeat } from './useStudyHeartbeat';
import type { AttemptResultData, ChapterTestData, LearningQuestion } from './types';

function Question({
  q,
  n,
  value,
  onChange,
  mediaUrl,
}: {
  q: LearningQuestion;
  n: number;
  value: Json | undefined;
  onChange: (v: Json) => void;
  mediaUrl?: (id: string) => string | undefined;
}) {
  const { t } = useTranslation('learning');
  const content = q.content as JsonObject;
  const kind = kindOfQuestion(q.typeCode, content);
  const audioUrl = typeof content.audioMediaId === 'string' ? mediaUrl?.(content.audioMediaId) : undefined;
  const imageUrl = typeof content.imageMediaId === 'string' ? mediaUrl?.(content.imageMediaId) : undefined;
  const isToeicBlind = /^TOEIC_P[12]_/.test(q.typeCode);

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-edge bg-surface p-4 font-sans shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-extrabold uppercase tracking-wider text-muted">{t('test.questionN', { n })}</span>
        <Badge tone="sky">{kind}</Badge>
      </div>
      {audioUrl && <PracticeAudioPlayer src={audioUrl} label={`Audio câu ${n}`} />}
      {imageUrl && <ZoomableImage src={imageUrl} alt={`Hình minh hoạ câu ${n}`} />}
      <QuestionInput
        kind={kind}
        content={content}
        value={value}
        onChange={onChange}
        number={n}
        blindListening={isToeicBlind}
      />
    </div>
  );
}

export function AttemptResult({
  result,
  threshold,
  questions,
  givenAnswers,
}: {
  result: AttemptResultData;
  threshold: number;
  questions?: LearningQuestion[];
  givenAnswers?: Record<string, Json>;
}) {
  const { t } = useTranslation('learning');
  const reviewById = new Map((result.review ?? []).map((r) => [r.questionVersionId, r]));
  const hasReview = Boolean(result.review && result.review.length > 0);

  return (
    <div className="flex flex-col gap-4">
      <div role="status" data-testid="attempt-result" className="rounded-2xl border border-edge bg-surface p-4 font-sans text-ink shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-lg font-bold">{result.passed ? t('test.passed') : t('test.notPassed', { threshold: Math.round(threshold * 100) })}</p>
          <Badge tone={result.passed ? 'mint' : 'warning'}>
            {Math.round(result.score * 100)}% ({result.raw}/{result.rawMax})
          </Badge>
        </div>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
          <span>{t('test.score', { score: Math.round(result.score * 100), raw: result.raw, max: result.rawMax })}</span>
          <span>{t('test.best', { score: Math.round(result.bestScore * 100) })}</span>
          <span>{result.attemptsLeft === null || result.attemptsLeft === undefined ? t('test.unlimited') : t('test.attemptsLeft', { count: result.attemptsLeft })}</span>
        </div>
        {!hasReview && !result.passed && (
          <p className="mt-2.5 rounded-xl border border-line bg-sunken px-3 py-2 text-xs font-medium text-muted">
            💡 Để đảm bảo tính khách quan khi làm lại, đáp án và lời giải chi tiết sẽ tự động mở ngay khi bạn <strong>Đạt yêu cầu chương ({Math.round(threshold * 100)}%)</strong> hoặc dùng hết số lượt thi.
          </p>
        )}
      </div>

      {hasReview && questions && questions.length > 0 && (
        <section
          data-testid="chapter-test-review"
          aria-label="Đối chiếu đáp án và giải thích chi tiết"
          className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <h2 className="font-sans text-base font-extrabold text-ink sm:text-lg">
              📋 Đối chiếu đáp án &amp; Giải thích chi tiết ({questions.length} câu)
            </h2>
            <Badge tone="mint">Đã mở khoá lời giải</Badge>
          </div>
          <ol className="flex flex-col gap-3">
            {questions.map((q, idx) => {
              const rev = reviewById.get(q.versionId);
              if (!rev) return null;
              const userAns = givenAnswers?.[q.versionId];
              const userAnsLabel =
                userAns === undefined || userAns === null || userAns === ''
                  ? 'Chưa chọn'
                  : Array.isArray(userAns)
                    ? userAns.join(', ')
                    : typeof userAns === 'object'
                      ? JSON.stringify(userAns)
                      : String(userAns);
              return (
                <li
                  key={q.versionId}
                  data-testid="chapter-test-review-item"
                  className="flex flex-col gap-2 rounded-xl border border-line bg-paper/70 p-3.5 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-ink">
                      Câu {idx + 1}
                      {typeof q.content.stem === 'string' ? `: ${q.content.stem}` : ''}
                    </span>
                    <Badge tone={rev.correct ? 'mint' : 'danger'}>
                      {rev.correct ? '✓ Chính xác' : '✕ Sai'}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-4 text-xs font-semibold">
                    <span className="text-muted">
                      Bạn chọn: <strong className="font-mono text-ink">{userAnsLabel}</strong>
                    </span>
                    <span className="text-muted">
                      Đáp án đúng: <strong className="font-mono text-primary">{rev.correctAnswer}</strong>
                    </span>
                  </div>
                  {rev.explanation && (
                    <p className="rounded-lg border border-line bg-surface px-3 py-2 text-xs leading-relaxed text-ink">
                      <strong className="text-primary">Giải thích:</strong> {rev.explanation}
                    </p>
                  )}
                  {rev.transcript && (
                    <p className="rounded-lg border border-line bg-surface px-3 py-2 font-serif text-xs leading-relaxed text-muted">
                      <strong className="font-sans text-ink">Transcript:</strong> {rev.transcript}
                    </p>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </div>
  );
}

/** The form of a chapter test: the questions (no answers), submit once, get the score. Pure: the page below feeds it. */
export function ChapterTestForm({ test, onSubmit, busy, result, failed, mediaUrl }: {
  test: ChapterTestData;
  onSubmit: (answers: { questionVersionId: string; answer: Json }[]) => void;
  busy?: boolean;
  result?: AttemptResultData | null;
  failed?: boolean;
  mediaUrl?: (id: string) => string | undefined;
}) {
  const { t } = useTranslation('learning');
  const [answers, setAnswers] = useState<Record<string, Json>>({});
  const canSit = test.canRetake && !result;
  const totalQuestions = test.groups.reduce((acc, g) => acc + g.questions.length, 0);
  const budgetSec = Math.max(60, totalQuestions * 90);
  const [elapsedSec, setElapsedSec] = useState(0);
  useEffect(() => {
    if (!canSit) return;
    const id = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [canSit]);
  const remSec = Math.max(0, budgetSec - elapsedSec);
  const fmt = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
  let n = 0;
  return (
    <form
      className="flex max-w-prose flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const all = test.groups.flatMap((g) => g.questions);
        onSubmit(all.filter((q) => isAnswered(answers[q.versionId])).map((q) => ({ questionVersionId: q.versionId, answer: answers[q.versionId]! })));
      }}
    >
      <h1 className="font-sans text-2xl sm:text-3xl font-black tracking-tight text-ink">{test.title}</h1>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/35 bg-sunken px-4 py-2.5">
        <div role="timer" aria-label="Bộ đếm giờ kiểm tra chương" data-testid="chapter-test-timer" className="flex items-center gap-2 font-mono text-sm font-black text-primary">
          <span aria-hidden="true">⏳</span>
          <span>{canSit ? `Thời gian còn lại: ${fmt(remSec)}` : `Hoàn thành trong: ${fmt(elapsedSec)}`}</span>
        </div>
        <span className="text-xs font-bold text-muted">Khuyến nghị: {fmt(budgetSec)} ({totalQuestions} câu)</span>
      </div>
      <p className="text-sm text-muted">
        {t('test.rules', { threshold: Math.round(test.passThreshold * 100) })}{' '}
        {test.maxAttempts === 0 ? t('test.unlimited') : t('test.attempts', { used: test.attemptsUsed, max: test.maxAttempts })}
        {test.bestScore !== null && test.bestScore !== undefined ? ` ${t('test.best', { score: Math.round(test.bestScore * 100) })}` : ''}
      </p>
      {!test.canRetake && !result && (
        <p role="alert" className="font-medium text-danger">
          {t('test.exhausted')}
        </p>
      )}
      {canSit &&
        test.groups.map((g, gi) => {
          const gContent = (g.content ?? {}) as Record<string, unknown>;
          const gAudio = typeof gContent.audioMediaId === 'string' ? mediaUrl?.(gContent.audioMediaId) : undefined;
          const gImage = typeof gContent.imageMediaId === 'string' ? mediaUrl?.(gContent.imageMediaId) : undefined;
          return (
            <section key={gi} className="flex flex-col gap-3">
              {g.content?.title && <h2 className="font-sans text-lg sm:text-xl font-bold text-ink">{g.content.title}</h2>}
              {gAudio && <PracticeAudioPlayer src={gAudio} label={g.content?.title ?? 'Audio đề kiểm tra'} />}
              {gImage && <ZoomableImage src={gImage} alt={g.content?.title ?? 'Hình đề kiểm tra'} />}
              {g.content?.passage && (
                <div className="rounded-2xl border border-line bg-paper p-4 font-serif text-base">
                  <FormattedPassage passage={g.content.passage} />
                </div>
              )}
              {g.questions.map((q) => {
                n += 1;
                return (
                  <Question
                    key={q.versionId}
                    q={q}
                    n={n}
                    value={answers[q.versionId]}
                    onChange={(v) => setAnswers((a) => ({ ...a, [q.versionId]: v }))}
                    mediaUrl={mediaUrl}
                  />
                );
              })}
            </section>
          );
        })}
      {failed && (
        <p role="alert" className="text-sm font-medium text-danger">
          {t('errors.generic')}
        </p>
      )}
      {result && (
        <AttemptResult
          result={result}
          threshold={test.passThreshold}
          questions={test.groups.flatMap((g) => g.questions)}
          givenAnswers={answers}
        />
      )}
      {canSit && (
        <Button type="submit" loading={busy}>
          {t('test.submit')}
        </Button>
      )}
    </form>
  );
}

/** /learn/chapter-tests/:lessonId (F23). */
export default function ChapterTestPage() {
  const { t } = useTranslation('learning');
  const { lessonId = '' } = useParams();
  const test = useChapterTest(lessonId);
  const submit = useSubmitAttempt(lessonId);
  const api = useApi();
  const intervalMs = useHeartbeatIntervalMs();
  const courseId = test.data?.courseId;
  const courseMap = useChapterMap(courseId);
  const orgId = useContextStore((st) => st.orgId);
  const [attemptKey, setAttemptKey] = useState(0);
  const mediaIds = (() => {
    const ids = new Set<string>();
    for (const g of test.data?.groups ?? []) {
      const gc = (g.content ?? {}) as Record<string, unknown>;
      if (typeof gc.audioMediaId === 'string' && gc.audioMediaId) ids.add(gc.audioMediaId);
      if (typeof gc.imageMediaId === 'string' && gc.imageMediaId) ids.add(gc.imageMediaId);
      for (const q of g.questions) {
        if (typeof q.content.audioMediaId === 'string' && q.content.audioMediaId) ids.add(q.content.audioMediaId);
        if (typeof q.content.imageMediaId === 'string' && q.content.imageMediaId) ids.add(q.content.imageMediaId);
      }
    }
    return [...ids];
  })();
  const mediaLinks = useQueries({
    queries: mediaIds.map((id) => ({
      queryKey: ctxKey(orgId, 'media-link', id),
      staleTime: 60_000,
      retry: false,
      queryFn: async () => ((await api.GET('/api/media/{id}/url', { params: { path: { id } } })).data as unknown as { url: string }).url,
    })),
  });
  const mediaMap = new Map(mediaIds.map((id, i) => [id, mediaLinks[i]?.data]));
  useStudyHeartbeat({ enabled: Boolean(courseId), intervalMs, send: () => sendHeartbeat(api, courseId!, lessonId) });
  if (test.isPending) return <p role="status" className="text-muted">{t('loading')}</p>;
  if (test.isError || !test.data) {
    const status = test.error instanceof ApiProblemError ? test.error.status : 0;
    return <EmptyState title={t(status === 403 ? 'errors.notEntitled' : status === 409 ? 'errors.locked' : 'errors.notFound')} action={<Link to="/learn" className="text-primary underline">{t('back')}</Link>} />;
  }
  const ordered = (courseMap.data?.chapters ?? []).flatMap((ch) => ch.lessons);
  const curIdx = ordered.findIndex((item) => item.id === lessonId);
  const nextItem = curIdx >= 0 ? ordered.slice(curIdx + 1).find((item) => !item.locked) : undefined;
  const canRetryNow =
    Boolean(submit.data) &&
    (submit.data?.attemptsLeft === null || submit.data?.attemptsLeft === undefined || (submit.data?.attemptsLeft ?? 0) > 0);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 pb-10">
      <div>
        <Link
          to={`/learn/courses/${test.data.courseId}`}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-extrabold text-primary no-underline shadow-xs hover:bg-sunken"
        >
          <span aria-hidden="true">←</span> {t('back')}
        </Link>
      </div>
      <ChapterTestForm
        key={attemptKey}
        test={test.data}
        onSubmit={(a) => submit.mutate(a)}
        busy={submit.isPending}
        result={submit.data}
        failed={submit.isError}
        mediaUrl={(id) => mediaMap.get(id)}
      />
      {submit.data && (
        <div className="flex flex-wrap items-center gap-3">
          {canRetryNow && !submit.data.passed && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                submit.reset();
                setAttemptKey((k) => k + 1);
                void test.refetch();
              }}
            >
              🔄 Làm lại bài kiểm tra
            </Button>
          )}
          {nextItem && (
            <Button asChild>
              <Link to={lessonPath(nextItem)} data-testid="next-after-chapter-test">
                Tiếp tục: {nextItem.title} →
              </Link>
            </Button>
          )}
          <Button asChild variant="secondary">
            <Link to={`/learn/courses/${test.data.courseId}`}>Về Bản đồ chương</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
