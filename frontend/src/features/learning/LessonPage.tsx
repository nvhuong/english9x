import { useQueries } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { ApiProblemError } from '../../api/problem';
import { useApi } from '../../api/useApi';
import { ctxKey, useContextStore } from '../../app/stores/context';
import { Button, EmptyState } from '../../design';
import type { Block } from '../cms/lesson-editor/types';
import { lessonPath } from './ChapterMap';
import { PracticeScore, usePractice } from './PracticeBlock';
import { StrategyLessonView, type EmbeddedQuestionData, type StoredFileKind } from './StrategyLessonView';
import { sendHeartbeat, useChapterMap, useCompleteLesson, useHeartbeatIntervalMs, useLesson } from './queries';
import { useStudyHeartbeat } from './useStudyHeartbeat';

function mediaIds(
  blocks: Block[],
  questions: { content: Record<string, unknown> }[],
): { kind: StoredFileKind; id: string }[] {
  const seen = new Set<string>();
  const out: { kind: StoredFileKind; id: string }[] = [];
  const push = (kind: StoredFileKind, id: unknown) => {
    if (typeof id !== 'string' || !id) return;
    const key = `${kind}:${id}`;
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ kind, id });
  };
  for (const b of blocks) {
    if (b.type === 'image') push('IMAGE', b.imageMediaId);
    if (b.type === 'audio') push('AUDIO', b.audioMediaId);
    if (b.type === 'video-upload') push('VIDEO', b.videoMediaId);
  }
  for (const q of questions) {
    push('IMAGE', q.content.imageMediaId);
    push('AUDIO', q.content.audioMediaId);
  }
  return out;
}

/** /learn/lessons/:lessonId (F22): the lesson, practice with instant feedback, finish, and the study clock. */
export default function LessonPage() {
  const { t } = useTranslation('learning');
  const { lessonId = '' } = useParams();
  const api = useApi();
  const lesson = useLesson(lessonId);
  const complete = useCompleteLesson(lessonId);
  const { checkAnswer, tally } = usePractice(lessonId);
  const orgId = useContextStore((st) => st.orgId);
  const files = mediaIds(lesson.data?.blocks ?? [], lesson.data?.questions ?? []);
  const links = useQueries({
    queries: files.map((f) => ({
      queryKey: ctxKey(orgId, 'media-link', f.id),
      staleTime: 60_000,
      retry: false,
      queryFn: async () => ((await api.GET('/api/media/{id}/url', { params: { path: { id: f.id } } })).data as unknown as { url: string }).url,
    })),
  });
  const courseId = lesson.data?.courseId;
  const courseMap = useChapterMap(courseId);
  const intervalMs = useHeartbeatIntervalMs();
  useStudyHeartbeat({ enabled: Boolean(courseId), intervalMs, send: () => sendHeartbeat(api, courseId!, lessonId) });

  if (lesson.isPending) return <p role="status" className="text-muted">{t('loading')}</p>;
  if (lesson.isError || !lesson.data) {
    const status = lesson.error instanceof ApiProblemError ? lesson.error.status : 0;
    return <EmptyState title={t(status === 403 ? 'errors.notEntitled' : status === 409 ? 'errors.locked' : 'errors.notFound')} action={<Link to="/learn" className="text-primary underline">{t('back')}</Link>} />;
  }
  const l = lesson.data;
  const orderedUnlocked = (courseMap.data?.chapters ?? []).flatMap((ch) => ch.lessons);
  const curIdx = orderedUnlocked.findIndex((item) => item.id === lessonId);
  const nextItem = curIdx >= 0 ? orderedUnlocked.slice(curIdx + 1).find((item) => !item.locked) : undefined;
  const urls = new Map(files.map((f, i) => [`${f.kind}:${f.id}`, links[i]?.data]));
  const questions: Record<string, EmbeddedQuestionData | undefined> = {};
  for (const q of l.questions) questions[q.versionId] = { versionId: q.versionId, typeCode: q.typeCode, content: q.content };
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-10">
      <div>
        <Link to={`/learn/courses/${l.courseId}`} className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-extrabold text-primary no-underline shadow-xs transition-colors hover:bg-sunken">
          <span aria-hidden="true">←</span> {t('back')}
        </Link>
      </div>
      <div className="card-bento rounded-3xl p-6 sm:p-10">
        <StrategyLessonView title={l.title} blocks={l.blocks} questionTypeCodes={l.questionTypeCodes} mediaSrc={(kind, id) => urls.get(`${kind}:${id}`)} questions={questions} checkAnswer={checkAnswer} />
      </div>
      <PracticeScore tally={tally} total={l.questions.length} />
      <div className="card-bento flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div className="flex flex-wrap items-center gap-3">
          {l.completed || complete.isSuccess ? (
            <p role="status" className="inline-flex items-center gap-2 rounded-full bg-mint-bg px-4 py-1.5 text-sm font-extrabold text-mint">
              <span aria-hidden="true">✅</span> {t('lesson.completed')}
            </p>
          ) : (
            <Button loading={complete.isPending} onClick={() => complete.mutate()}>
              {t('lesson.complete')}
            </Button>
          )}
          {complete.isError && <p role="alert" className="text-sm font-semibold text-danger">{t('errors.generic')}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {nextItem && (
            <Button asChild variant="secondary" size="sm">
              <Link to={lessonPath(nextItem)} data-testid="next-learning-item">
                Bài tiếp theo: {nextItem.title} →
              </Link>
            </Button>
          )}
          <Link to={`/learn/courses/${l.courseId}`} className="text-sm font-extrabold text-primary no-underline hover:underline">
            {t('lesson.toMap')}
          </Link>
        </div>
      </div>
    </div>
  );
}
