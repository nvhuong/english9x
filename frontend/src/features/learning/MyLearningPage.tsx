import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useApi } from '../../api/useApi';
import { useAuthStore } from '../../app/stores/auth';
import { ctxKey, useContextStore } from '../../app/stores/context';
import { Badge, Button, EmptyState, cn } from '../../design';
import { useMyAiEntitlement } from '../billing/queries';
import { examUiMeta } from '../exam/examMeta';
import { fetchMockExams, type MockExamSummary } from '../practice/practiceApi';
import { studyItemHref, useLearnerOverview, type OverviewCourse } from './useLearnerOverview';

interface LearnerEntitlement {
  id: string;
  courseId: string;
  courseCode?: string | null;
  courseTitle?: string | null;
  examCode?: string | null;
  validUntil: string;
  active: boolean;
  daysLeft?: number;
  remainingMonths?: number;
}

const day = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale);

/**
 * /learn: Minimalist 1-Click Study Hub.
 * - Single primary action: "▶️ Học tiếp: [Bài đang học dở] →"
 * - Per-course completion progress bar (`X/Y bài · Z%`) + direct resume link
 * - Compact 1-line AI status strip & pending VietQR order reminder
 */
export default function MyLearningPage() {
  const { t, i18n } = useTranslation('learning');
  const api = useApi();
  const ctx = useContextStore((s) => s.orgId);
  const user = useAuthStore((s) => s.user);
  const aiEnt = useMyAiEntitlement();
  const overview = useLearnerOverview();
  const [savedExam, setSavedExam] = useState<MockExamSummary | null>(null);
  useEffect(() => {
    if (import.meta.env.MODE === 'test' || !user) return;
    const ctrl = new AbortController();
    fetchMockExams(undefined, ctrl.signal)
      .then((rows) => {
        if (!ctrl.signal.aborted) {
          setSavedExam(rows.find((r) => Boolean(r.activeAttemptId)) ?? null);
        }
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [user]);
  const plans = useQuery({
    queryKey: ctxKey(ctx, 'learning', 'plans'),
    queryFn: async () => ((await api.GET('/api/me/entitlements')).data ?? []) as unknown as LearnerEntitlement[],
  });

  const activeCourses = useMemo(() => {
    const byCourse = new Map<string, LearnerEntitlement>();
    for (const p of plans.data ?? []) {
      if (!p.active) continue;
      const prev = byCourse.get(p.courseId);
      if (!prev || new Date(p.validUntil).getTime() > new Date(prev.validUntil).getTime()) {
        byCourse.set(p.courseId, p);
      }
    }
    return Array.from(byCourse.values());
  }, [plans.data]);

  const overviewByCourse = useMemo(() => {
    const map = new Map<string, OverviewCourse>();
    for (const c of overview.data?.courses ?? []) {
      map.set(c.courseId, c);
    }
    return map;
  }, [overview.data?.courses]);

  if (plans.isPending) return <p role="status" className="text-sm font-medium text-muted">{t('loading')}</p>;

  if (activeCourses.length === 0) {
    return (
      <div className="flex flex-col gap-4">
        {overview.data?.pendingOrderCode && (
          <div
            data-testid="learn-pending-order-banner"
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/35 bg-surface px-4 py-3 shadow-xs"
          >
            <span className="text-xs font-bold text-ink sm:text-sm">
              ⏳ Đơn <strong className="font-mono">#{overview.data.pendingOrderCode}</strong> đang chờ chuyển khoản VietQR.
            </span>
            <Button asChild size="sm" variant="primary">
              <Link to={`/orders/${overview.data.pendingOrderCode}`}>Mở mã QR thanh toán →</Link>
            </Button>
          </div>
        )}
        <EmptyState
          icon="🚀"
          title={t('mine.empty')}
          description="Chọn khoá học thuộc 6 hệ thống kỳ thi (TOEIC, IELTS, TOEFL iBT, VSTEP, Aptis ESOL) để bắt đầu ngay."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Button asChild>
                <Link to="/courses">{t('mine.browse')}</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link to="/checkout">Mua gói học →</Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  const nextAction = overview.data?.nextAction ?? null;
  const nextHref = nextAction ? studyItemHref(nextAction.kind, nextAction.itemId, nextAction.refId) : null;

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Pending VietQR reminder if any */}
      {overview.data?.pendingOrderCode && (
        <div
          data-testid="learn-pending-order-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/35 bg-surface px-4 py-2.5 shadow-xs"
        >
          <span className="text-xs font-bold text-ink">
            ⏳ Bạn có đơn <strong className="font-mono">#{overview.data.pendingOrderCode}</strong> đang chờ xác nhận thanh toán.
          </span>
          <Link to={`/orders/${overview.data.pendingOrderCode}`} className="text-xs font-extrabold text-primary no-underline hover:underline">
            Xem mã VietQR →
          </Link>
        </div>
      )}

      {/* Saved In-Progress Exam Quick-Resume Banner */}
      {savedExam?.activeAttemptId && (
        <div
          data-testid="learn-saved-attempt-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-primary/40 bg-surface px-4 py-3 shadow-xs"
        >
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm">
            <Badge tone="sky">💾 Đang làm dở</Badge>
            <span className="font-bold text-ink">
              Bạn có ca thi đã lưu: <strong>{savedExam.title}</strong>
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button asChild size="sm" variant="accent">
              <Link to={`/exam/attempts/${savedExam.activeAttemptId}`}>⚡ Tiếp tục làm bài ngay →</Link>
            </Button>
            <Button asChild size="sm" variant="secondary">
              <Link to={`/exam/attempts/${savedExam.activeAttemptId}?mode=practice`}>🎓 Mở ở Chế độ Luyện đề</Link>
            </Button>
          </div>
        </div>
      )}

      {/* Classroom Homework & Live Schedule Quick Strip when enrolled in a B2B Class */}
      {overview.data?.hasClassroom && (
        <div
          data-testid="learn-classroom-quick-strip"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-2.5 text-xs shadow-2xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sky">🏫 Lớp học Trung tâm</Badge>
            <span className="font-semibold text-ink">
              Bạn có lịch học trực tuyến/trực tiếp và bài tập giảng viên giao trên lớp.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 font-extrabold">
            <Link to="/assignments" className="text-primary no-underline hover:underline">
              📝 Bài tập về nhà →
            </Link>
            <Link to="/schedule" className="text-primary no-underline hover:underline">
              📅 Lịch học &amp; Link Zoom →
            </Link>
          </div>
        </div>
      )}

      {/* Clean 1-Click Continue Learning Header */}
      <header className="bg-genz-hero-card rounded-2xl border border-line p-4 shadow-card sm:rounded-3xl sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-sans text-xl font-black tracking-tight text-ink sm:text-3xl">
                {user?.displayName ? `Chào ${user.displayName}` : t('mine.title')}
              </h1>
              <Badge tone="neutral">{activeCourses.length} khoá đang học</Badge>
              {overview.data && (
                <>
                  <Badge tone="neutral">🔥 {overview.data.streakDays} ngày</Badge>
                  <Badge tone="neutral">⏱️ {overview.data.todayMinutes}p hôm nay</Badge>
                </>
              )}
            </div>
            <p className="text-xs text-muted sm:text-sm">
              {nextAction
                ? `Bài tiếp theo trong ${nextAction.courseTitle} (${nextAction.chapterTitle}):`
                : 'Chọn khoá học bên dưới để ôn bài hoặc vào Phòng thi ảo.'}
            </p>
          </div>

          {/* ONE Primary Hero Action: 1-Click Resume (wraps cleanly on 390px mobile) */}
          <div className="flex w-full sm:w-auto">
            {nextAction && nextHref ? (
              <Button
                asChild
                size="lg"
                variant="primary"
                className="w-full whitespace-normal py-2.5 text-left leading-snug sm:w-auto sm:text-center"
              >
                <Link to={nextHref} data-testid="learn-continue-cta">
                  ▶️ Học tiếp: {nextAction.itemTitle} →
                </Link>
              </Button>
            ) : (
              <Button asChild size="md" variant="primary" className="w-full sm:w-auto">
                <Link to="/mock-exams">🖥️ Thi thử 6 kỳ thi →</Link>
              </Button>
            )}
          </div>
        </div>

        {/* Compact 1-Line AI Subscription Strip */}
        {aiEnt.data && (
          <div
            data-testid="learn-ai-status-bar"
            className={cn(
              'mt-4 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 sm:rounded-2xl sm:px-4',
              aiEnt.data.active ? 'border-success/30 bg-success-bg/50' : 'border-line bg-sunken/80',
            )}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <Badge tone={aiEnt.data.active ? 'mint' : 'neutral'}>
                {aiEnt.data.active ? `🤖 AI đang bật (${aiEnt.data.daysLeft} ngày)` : '🤖 Chấm AI Writing & Speaking'}
              </Badge>
              <span className="font-medium text-ink">
                {aiEnt.data.active
                  ? `Áp dụng tự động cho toàn bộ ${activeCourses.length} khoá học của bạn.`
                  : `Đăng ký Gói AI từ 1 đến ${aiEnt.data.maxSubscribableMonths ?? 1} tháng (100.000 đ/tháng) cho toàn bộ ${activeCourses.length} khoá đang học.`}
              </span>
            </div>
            {!aiEnt.data.active && (
              <Link to="/checkout?kind=AI" className="text-xs font-bold text-primary no-underline hover:underline">
                Đăng ký Gói AI →
              </Link>
            )}
          </div>
        )}
      </header>

      {/* Active Courses Grid with Inline Progress & 1-Click Resume */}
      <ul className="grid grid-cols-1 gap-4 md:grid-cols-2" data-testid="my-learning-courses">
        {activeCourses.map((p) => {
          const ov = overviewByCourse.get(p.courseId);
          const meta = examUiMeta(ov?.examCode ?? p.examCode ?? 'TOEIC');
          const resumeHref = studyItemHref(ov?.nextItemKind, ov?.nextItemId, ov?.nextItemRefId);
          const done = ov?.completedItems ?? 0;
          const total = ov?.totalItems ?? 0;
          const pct = ov?.progressPercent ?? 0;

          return (
            <li
              key={p.courseId}
              data-testid="my-learning-course-card"
              className="card-bento flex flex-col justify-between overflow-hidden rounded-3xl transition-all hover:border-primary"
            >
              <div>
                <Link
                  to={`/learn/courses/${p.courseId}`}
                  className="group block no-underline"
                >
                  <div className={cn('flex items-center justify-between gap-2 border-b border-line px-5 py-3', meta.trackBg)}>
                    <div className="flex items-center gap-2">
                      <Badge tone={meta.tone}>
                        <span aria-hidden="true">{meta.icon}</span> {meta.shortLabel}
                      </Badge>
                      <span className="font-mono text-xs font-bold text-muted">{ov?.courseCode ?? p.courseCode ?? 'COURSE'}</span>
                    </div>
                    <span className="text-xs font-bold text-ink">
                      {p.remainingMonths ? `Còn ${p.remainingMonths} tháng` : 'Đang mở'}
                      {p.daysLeft ? ` (${p.daysLeft} ngày)` : ''}
                    </span>
                  </div>

                  <div className="px-5 pt-5 pb-2">
                    <h2 className="font-sans text-lg font-black text-ink transition-colors group-hover:text-primary sm:text-xl">
                      {ov?.title ?? p.courseTitle ?? p.courseCode ?? p.courseId}
                    </h2>
                  </div>
                </Link>

                <div className="flex flex-col gap-2.5 px-5 pb-5">
                  {/* Real Course Completion Progress Bar */}
                  {total > 0 && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-muted">
                          Tiến độ: <strong className="text-ink">{done}/{total} bài</strong>
                        </span>
                        <span className="font-mono text-primary">{pct}%</span>
                      </div>
                      <div
                        role="progressbar"
                        aria-label={`Tiến độ ${ov?.title ?? p.courseCode ?? 'khoá học'}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={pct}
                        className="h-2 overflow-hidden rounded-full bg-sunken"
                      >
                        <div className="bg-genz-brand h-full rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-muted">
                    Hiệu lực đến {day(p.validUntil, i18n.language)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/60 px-5 py-3.5">
                <Link
                  to={`/learn/courses/${p.courseId}`}
                  className="text-xs font-bold text-muted no-underline hover:text-ink hover:underline"
                >
                  🗺️ Bản đồ chương
                </Link>
                {resumeHref && ov?.nextItemTitle ? (
                  <Link
                    to={resumeHref}
                    className="max-w-60 truncate rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-on-primary no-underline shadow-xs transition-colors hover:bg-primary-hover"
                    title={ov.nextItemTitle}
                  >
                    ▶️ {ov.nextItemTitle} →
                  </Link>
                ) : (
                  <Link
                    to={`/learn/courses/${p.courseId}`}
                    className="text-xs font-extrabold text-primary no-underline hover:underline"
                  >
                    Vào học ngay →
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
