import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { ApiProblemError } from '../../api/problem';
import { useAuthStore } from '../../app/stores/auth';
import { Badge, Button, EmptyState, cn } from '../../design';
import { useMyEntitlements } from '../billing/queries';
import { examUiMeta } from '../exam/examMeta';
import { useCourseOutline } from './queries';

/** /courses/:code: the outline of a course (chapters and lesson titles, author), never a lesson's content. */
export default function CourseOutlinePage() {
  const { t } = useTranslation('catalog');
  const { code } = useParams();
  const isAuthed = useAuthStore((s) => s.status === 'authenticated');
  const myEnts = useMyEntitlements(isAuthed);
  const course = useCourseOutline(code);
  const ownedCourseId = useMemo(() => {
    if (!course.data) return null;
    const hit = (myEnts.data ?? []).find((e) => e.active && e.courseCode === course.data?.code);
    return hit ? hit.courseId : null;
  }, [course.data, myEnts.data]);

  const totalLessons = useMemo(() => {
    if (!course.data?.chapters) return 0;
    return course.data.chapters.reduce((acc, ch) => acc + (ch.lessons?.length || 0), 0);
  }, [course.data]);

  if (course.isPending) {
    return (
      <div role="status" className="flex flex-col gap-6 py-8">
        <p className="text-sm font-medium text-muted">{t('loading')}</p>
        <div className="h-52 rounded-3xl border border-line bg-surface motion-safe:animate-pulse" />
        <div className="h-64 rounded-3xl border border-line bg-surface motion-safe:animate-pulse" />
      </div>
    );
  }

  const c = course.data;
  if (course.isError || !c) {
    const notFound = course.error instanceof ApiProblemError && course.error.status === 404;
    return (
      <EmptyState
        icon="📭"
        title={t(notFound ? 'outline.notFoundTitle' : 'errors.generic')}
        description={notFound ? t('outline.notFound') : undefined}
        action={<Link to="/courses" className="font-bold text-primary underline">{t('outline.back')}</Link>}
      />
    );
  }

  const meta = examUiMeta(c.examCode);

  return (
    <div className="flex flex-col gap-8 pb-16">
      {/* 1. COURSE HERO CARD */}
      <header className="card-bento overflow-hidden rounded-3xl">
        <div className={cn('flex flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-4 sm:px-8', meta.trackBg)}>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 rounded-xl bg-surface/90 px-3 py-1.5 text-xs font-extrabold text-primary no-underline shadow-xs transition-colors hover:bg-surface"
          >
            <span aria-hidden="true">←</span>
            <span>{t('outline.back')}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={meta.tone}>
              <span aria-hidden="true">{meta.icon}</span> {meta.shortLabel}
            </Badge>
            <span className="rounded-lg border border-line bg-surface/90 px-2.5 py-0.5 font-mono text-xs font-bold text-muted">
              {c.code}
            </span>
          </div>
        </div>

        <div className="flex flex-col gap-4 p-6 sm:p-8 lg:p-10">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="mint">
              {c.unlockRule === 'FREE' ? '🔓 Tự do học' : c.unlockRule === 'COMPLETION' ? '⚡ Mở tuần tự' : '🔒 Nghiêm ngặt'}
            </Badge>
            {c.authorDisplay && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sunken px-3 py-0.5 text-xs font-bold text-muted">
                <span aria-hidden="true">👤</span>
                <span>{t('list.by', { author: c.authorDisplay })}</span>
              </span>
            )}
          </div>

          <h1 className="font-sans text-3xl font-black tracking-tight text-ink sm:text-4xl">
            {c.title}
          </h1>

          {c.description && (
            <p className="max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
              {c.description}
            </p>
          )}

          {/* Quick Metrics Bar */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
            <div className="flex flex-wrap items-center gap-3 text-xs font-bold text-ink">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-sunken px-3 py-2">
                <span aria-hidden="true">📚</span>
                <span>{c.chapters.length} chương</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-sunken px-3 py-2">
                <span aria-hidden="true">📝</span>
                <span>{totalLessons} bài giảng &amp; kiểm tra</span>
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-sunken px-3 py-2 text-muted">
                <span aria-hidden="true">⚙️</span>
                <span>{t(`rule.${c.unlockRule}`)}</span>
              </span>
            </div>

            {ownedCourseId ? (
              <Button asChild size="md">
                <Link to={`/learn/courses/${ownedCourseId}`} data-testid="outline-start-learning">
                  🚀 Vào học ngay trên Bản đồ chương →
                </Link>
              </Button>
            ) : (
              <Button asChild size="md">
                <Link to={`/checkout?course=${encodeURIComponent(c.code)}`} data-testid="outline-enroll-course">
                  🛒 Đăng ký khoá học này ngay →
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* 2. SYLLABUS / CHAPTERS TIMELINE */}
      <section aria-labelledby="outline-h" className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div>
            <h2 id="outline-h" className="font-sans text-2xl font-black tracking-tight text-ink">
              {t('outline.heading')}
            </h2>
            <p className="mt-0.5 text-xs font-medium text-muted">Toàn bộ cấu trúc lộ trình và nội dung bài học</p>
          </div>
          <Badge tone="neutral">
            {c.chapters.length} Phần • {totalLessons} Bài học
          </Badge>
        </div>

        <ol className="flex flex-col gap-5">
          {c.chapters.map((ch, i) => (
            <li key={i} className="card-bento rounded-3xl p-5 sm:p-6">
              {/* Chapter title header */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                <div className="flex items-center gap-3">
                  <span className="bg-genz-brand flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-black text-on-primary shadow-xs">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <h3 className="font-sans text-lg font-extrabold text-ink sm:text-xl">
                    {t('outline.chapterN', { n: i + 1, title: ch.title })}
                  </h3>
                </div>
                <Badge tone="sky">{ch.lessons.length} bài</Badge>
              </div>

              {/* Lesson items list */}
              <ul className="mt-3 flex flex-col divide-y divide-line">
                {ch.lessons.map((l, lessonIdx) => {
                  const isTest = l.kind === 'CHAPTER_TEST' || l.kind === 'MOCK_TEST';
                  return (
                    <li
                      key={l.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl px-2.5 py-3 text-ink transition-colors hover:bg-sunken/50"
                    >
                      <div className="flex items-center gap-3">
                        <span className="w-5 text-right font-mono text-xs font-bold text-muted">
                          {lessonIdx + 1}.
                        </span>
                        <span aria-hidden="true" className="text-base">{isTest ? '📝' : '📖'}</span>
                        <span className="text-sm font-semibold sm:text-base">{l.title}</span>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Badge tone={l.kind === 'MOCK_TEST' ? 'sky' : l.kind === 'CHAPTER_TEST' ? 'violet' : 'neutral'}>
                          {t(`kind.${l.kind}`)}
                        </Badge>
                        <span aria-hidden="true" className="text-xs text-muted" title="Nội dung khoá học">
                          {ownedCourseId ? '✅' : '🔒'}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ol>
      </section>

      {/* 3. CALL TO ACTION ENROLLMENT CARD */}
      <section className="bg-genz-banner rounded-3xl p-7 text-center text-on-primary shadow-hover sm:p-10">
        <h3 className="font-sans text-2xl font-black tracking-tight sm:text-3xl">
          Mở Khoá Toàn Bộ Bài Học &amp; Đề Thi Thử
        </h3>
        <p className="mx-auto mt-2.5 max-w-lg text-sm leading-relaxed opacity-95">
          Luyện tập đầy đủ hệ thống câu hỏi, làm bài kiểm tra từng chương và nhận đánh giá năng lực chi tiết từ AI Grader 24/7.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {ownedCourseId ? (
            <Button asChild variant="secondary" size="lg" className="border-surface bg-surface text-primary hover:bg-sunken">
              <Link to={`/learn/courses/${ownedCourseId}`}>🚀 Mở Bản đồ chương &amp; bắt đầu học →</Link>
            </Button>
          ) : (
            <Button asChild variant="secondary" size="lg" className="border-surface bg-surface text-primary hover:bg-sunken">
              <Link to={`/checkout?course=${encodeURIComponent(c.code)}`}>Chọn gói cho khoá {c.code} ngay →</Link>
            </Button>
          )}
          {!isAuthed && (
            <Button asChild variant="accent" size="lg" className="border border-on-accent/25">
              <Link to={`/login?next=${encodeURIComponent(`/courses/${c.code}`)}`}>Đăng nhập để học</Link>
            </Button>
          )}
        </div>
      </section>
    </div>
  );
}
