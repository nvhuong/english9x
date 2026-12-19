import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge, Button, EmptyState } from '../../design';
import { FormAlert } from '../auth/components';
import { useMyAiEntitlement } from '../billing/queries';
import { examUiMeta } from '../exam/examMeta';
import { useMyProgress } from './queries';
import type { CourseProgress, PendingAssignment, PlanCard, Progress, Score } from './types';

/** /progress: what I have learnt, grouped by the plan (or the seat of my organisation) that gives me each course (F24). Plans that ended are read only. */
export default function ProgressPage() {
  const { t } = useTranslation('progress');
  const q = useMyProgress();
  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-7 pb-12">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-5 shadow-card sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">{t('title')}</h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">{t('description')}</p>
          </div>
          <div className="inline-flex items-center gap-1 rounded-2xl border border-line bg-sunken/85 p-1">
            <span className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-on-primary shadow-xs">
              📈 Tiến trình học
            </span>
            <Link
              to="/results/weakness"
              className="rounded-xl px-3.5 py-1.5 text-xs font-extrabold text-ink no-underline transition-colors hover:bg-surface"
            >
              🎯 Radar điểm yếu
            </Link>
          </div>
        </div>
      </header>
      {q.isPending && <p role="status" className="text-sm font-medium text-muted">{t('loading')}</p>}
      {q.isError && (
        <div className="flex flex-col items-start gap-2">
          <FormAlert>{t('loadFailed')}</FormAlert>
          <Button variant="secondary" onClick={() => void q.refetch()}>{t('retry')}</Button>
        </div>
      )}
      {q.data && <Body data={q.data} />}
    </div>
  );
}

function Body({ data }: { data: Progress }) {
  const { t } = useTranslation('progress');
  const aiEnt = useMyAiEntitlement();
  const none = data.plans.length === 0 && data.expired.length === 0;
  const activeCourses = data.plans.reduce((acc, p) => acc + p.courses.length, 0);
  const totalMinutes = data.weeklyMinutes.reduce((acc, w) => acc + w.minutes, 0);

  return (
    <>
      {/* User-Scoped AI Entitlement Global Status */}
      <section
        data-testid="progress-ai-package-card"
        className="card-bento flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line p-4 sm:rounded-3xl sm:p-5"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={aiEnt.data?.active ? 'mint' : 'neutral'}>
              {aiEnt.data?.active
                ? `🤖 GÓI AI ĐANG BẬT (${aiEnt.data.daysLeft} NGÀY)`
                : '🤖 GÓI CHẤM AI GẮN THEO TÀI KHOẢN'}
            </Badge>
            <span className="text-xs font-bold text-muted">
              Áp dụng chung cho toàn bộ {activeCourses} khoá đang học &amp; các khoá mua thêm
            </span>
          </div>
          <p className="mt-1.5 text-sm font-medium text-ink">
            {aiEnt.data?.active
              ? 'Tất cả bài thi Writing & Speaking trên mọi khoá học của bạn đều được AI chấm điểm tiêu chí & gỡ băng giọng nói tự động.'
              : 'Mua 1 Gói AI duy nhất gắn theo tài khoản để mở khoá chấm Writing & Speaking cho toàn bộ khoá học của bạn.'}
          </p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <Button asChild size="sm" variant={aiEnt.data?.active ? 'secondary' : 'primary'} className="flex-1 sm:flex-none">
            <Link to="/checkout?kind=AI">
              {aiEnt.data?.active ? 'Gia hạn Gói AI' : '🤖 Mua Gói AI Toàn Tài Khoản →'}
            </Link>
          </Button>
          <Button asChild size="sm" variant="secondary" className="flex-1 sm:flex-none">
            <Link to="/checkout">📚 Mua thêm khoá học</Link>
          </Button>
        </div>
      </section>
      {/* Calm Minimalist KPI Strip */}
      <section aria-label="Tóm tắt nhanh" className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="card-bento rounded-2xl p-4 sm:rounded-3xl sm:p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-sunken text-lg" aria-hidden="true">🔥</span>
          <p className="mt-2 font-sans text-2xl font-black text-ink sm:text-3xl">{data.streak.currentDays}</p>
          <p className="text-xs font-semibold text-muted">Chuỗi ngày hiện tại</p>
        </div>
        <div className="card-bento rounded-2xl p-4 sm:rounded-3xl sm:p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-sunken text-lg" aria-hidden="true">🏆</span>
          <p className="mt-2 font-sans text-2xl font-black text-ink sm:text-3xl">{data.streak.longestDays}</p>
          <p className="text-xs font-semibold text-muted">Kỷ lục chuỗi ngày</p>
        </div>
        <div className="card-bento rounded-2xl p-4 sm:rounded-3xl sm:p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-sunken text-lg" aria-hidden="true">📚</span>
          <p className="mt-2 font-sans text-2xl font-black text-ink sm:text-3xl">{activeCourses}</p>
          <p className="text-xs font-semibold text-muted">Khoá đang học</p>
        </div>
        <div className="card-bento rounded-2xl p-4 sm:rounded-3xl sm:p-5">
          <span className="inline-flex size-9 items-center justify-center rounded-xl bg-sunken text-lg" aria-hidden="true">⏱️</span>
          <p className="mt-2 font-sans text-2xl font-black text-ink sm:text-3xl">{totalMinutes}p</p>
          <p className="text-xs font-semibold text-muted">Tổng phút ghi nhận</p>
        </div>
      </section>

      {none && <EmptyState icon="📚" title={t('empty')} description={t('emptyHint')} />}
      {data.plans.length > 0 && (
        <section aria-labelledby="plans-h" className="flex flex-col gap-4">
          <h2 id="plans-h" className="font-sans text-xl font-black tracking-tight text-ink">{t('plansTitle')}</h2>
          {data.plans.map((p) => <Plan key={`${p.source}-${p.id}`} plan={p} />)}
        </section>
      )}
      {data.pendingAssignments.length > 0 && <Pending items={data.pendingAssignments} />}
      <Activity data={data} />
      <Series data={data} />
      {data.expired.length > 0 && (
        <section aria-labelledby="expired-h" className="flex flex-col gap-4">
          <div>
            <h2 id="expired-h" className="font-sans text-xl font-black tracking-tight text-ink">{t('expiredTitle')}</h2>
            <p className="text-sm text-muted">{t('expiredHint')}</p>
          </div>
          {data.expired.map((p) => <Plan key={`${p.source}-${p.id}`} plan={p} />)}
        </section>
      )}
    </>
  );
}

function date(value: string, lang: string) {
  return new Date(value).toLocaleDateString(lang);
}

function Plan({ plan }: { plan: PlanCard }) {
  const { t, i18n } = useTranslation('progress');
  const title = plan.source === 'SEAT' ? t('seatOf', { org: plan.organisation ?? '' }) : (plan.name ?? t('orderPlan'));
  return (
    <article data-testid="plan-card" data-source={plan.source} data-expired={plan.readOnly} aria-labelledby={`plan-${plan.id}`} className="card-bento rounded-3xl p-5 sm:p-6">
      <header className="flex flex-wrap items-center gap-2 border-b border-line pb-4">
        <h3 id={`plan-${plan.id}`} className="font-sans text-lg font-extrabold text-ink">{title}</h3>
        <Badge tone={plan.source === 'SEAT' ? 'sky' : 'violet'}>{t(`source.${plan.source}`)}</Badge>
        {plan.readOnly && <Badge tone="warning">{t('readOnly')}</Badge>}
      </header>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div className="rounded-2xl bg-sunken/70 p-3"><dt className="text-xs font-bold text-muted">{t('activated')}</dt><dd className="mt-0.5 font-semibold text-ink">{date(plan.activatedAt, i18n.language)}</dd></div>
        <div className="rounded-2xl bg-sunken/70 p-3"><dt className="text-xs font-bold text-muted">{t('validUntil')}</dt><dd className="mt-0.5 font-semibold text-ink">{date(plan.validUntil, i18n.language)}</dd></div>
        <div className="rounded-2xl bg-sunken/70 p-3"><dt className="text-xs font-bold text-muted">{t('daysLeftLabel')}</dt><dd className="mt-0.5 font-bold text-primary" data-testid="days-left">{plan.readOnly ? t('ended') : t('daysLeft', { count: plan.daysLeft })}</dd></div>
        <div className="rounded-2xl bg-sunken/70 p-3">
          <dt className="text-xs font-bold text-muted">{t('coursesUsed')}</dt>
          <dd className="mt-0.5 font-semibold text-ink">{plan.coursesMax === null ? plan.coursesUsed : t('usedOfMax', { used: plan.coursesUsed, max: plan.coursesMax })}</dd>
        </div>
      </dl>
      <ul className="mt-4 flex flex-col gap-3">
        {plan.courses.map((c) => <Course key={c.courseId} course={c} />)}
      </ul>
    </article>
  );
}

function ScoreText({ score }: { score: Score | null }) {
  const { t } = useTranslation('progress');
  if (!score) return <>{t('noScore')}</>;
  return <>{score.value} <span className="text-muted">({t(`label.${score.kind}`)})</span></>;
}

function Course({ course }: { course: CourseProgress }) {
  const { t } = useTranslation('progress');
  return (
    <li data-testid="course-progress" data-course={course.courseId} className="rounded-2xl border border-line bg-paper/70 p-4 transition-colors hover:border-primary">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-sans text-base font-extrabold text-ink">{course.title}</span>
        {course.resumeLessonId && (
          <Link className="rounded-xl bg-primary px-3.5 py-1.5 text-xs font-extrabold text-on-primary no-underline shadow-xs transition-colors hover:bg-primary-hover" to={`/learn/lessons/${course.resumeLessonId}`}>
            {t('resume')}
          </Link>
        )}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <div role="progressbar" aria-label={t('percentOf', { title: course.title })} aria-valuemin={0} aria-valuemax={100} aria-valuenow={course.percent} className="h-2.5 flex-1 max-w-xs overflow-hidden rounded-full bg-sunken">
          <div className="bg-genz-brand h-full rounded-full transition-all" style={{ width: `${course.percent}%` }} />
        </div>
        <span className="font-mono text-sm font-black text-primary" data-testid="course-percent">{t('percent', { value: course.percent })}</span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-3 text-xs sm:grid-cols-4">
        <div><dt className="font-bold text-muted">{t('lessons')}</dt><dd className="font-semibold text-ink">{course.lessonsDone} / {course.lessonsTotal}</dd></div>
        <div><dt className="font-bold text-muted">{t('chapters')}</dt><dd className="font-semibold text-ink">{course.chaptersDone} / {course.chaptersTotal}</dd></div>
        <div><dt className="font-bold text-muted">{t('chapterTests')}</dt><dd className="font-semibold text-ink">{course.chapterTestsDone} / {course.chapterTestsTotal}</dd></div>
        <div><dt className="font-bold text-muted">{t('examsTaken')}</dt><dd className="font-semibold text-ink">{course.examsTaken}</dd></div>
        <div><dt className="font-bold text-muted">{t('latestScore')}</dt><dd className="font-semibold text-ink"><ScoreText score={course.latestScore} /></dd></div>
        <div><dt className="font-bold text-muted">{t('bestScore')}</dt><dd className="font-semibold text-ink"><ScoreText score={course.bestScore} /></dd></div>
        <div><dt className="font-bold text-muted">{t('pendingAssignments')}</dt><dd className="font-semibold text-ink" data-testid="course-pending">{course.pendingAssignments}</dd></div>
      </dl>
    </li>
  );
}

function Pending({ items }: { items: PendingAssignment[] }) {
  const { t, i18n } = useTranslation('progress');
  return (
    <section aria-labelledby="pending-h" className="card-bento flex flex-col gap-3 rounded-3xl p-5 sm:p-6">
      <h2 id="pending-h" className="font-sans text-xl font-black text-ink">{t('pendingTitle')}</h2>
      <ul className="flex flex-col gap-2 text-sm">
        {items.map((a) => (
          <li key={a.id} data-testid="pending-assignment" className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-paper px-4 py-2.5 font-medium text-ink">
            <span>{a.className} · {t('due', { date: date(a.dueAt, i18n.language) })}</span>
            {a.overdue && <Badge tone="danger">{t('overdue')}</Badge>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Activity({ data }: { data: Progress }) {
  const { t, i18n } = useTranslation('progress');
  const max = Math.max(1, ...data.weeklyMinutes.map((w) => w.minutes));
  return (
    <section aria-labelledby="activity-h" className="card-bento flex flex-col gap-4 rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="activity-h" className="font-sans text-xl font-black text-ink">{t('activityTitle')}</h2>
        <p className="rounded-full bg-peach-bg px-3.5 py-1 text-xs font-extrabold text-peach" data-testid="streak">
          {t('streak', { current: data.streak.currentDays, longest: data.streak.longestDays })}
        </p>
      </div>
      <table className="w-full border-collapse text-left text-sm" data-testid="weekly-minutes">
        <caption className="sr-only">{t('weeklyCaption')}</caption>
        <thead>
          <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
            <th scope="col" className="py-2 pr-3 font-bold">{t('week')}</th>
            <th scope="col" className="py-2 font-bold">{t('minutes')}</th>
          </tr>
        </thead>
        <tbody>
          {data.weeklyMinutes.map((w) => (
            <tr key={w.weekStart} className="border-b border-line/70 last:border-b-0">
              <th scope="row" className="py-2.5 pr-3 font-medium text-ink">{date(w.weekStart, i18n.language)}</th>
              <td className="py-2.5">
                <div className="flex items-center gap-3">
                  <div aria-hidden="true" className="h-2.5 w-44 overflow-hidden rounded-full bg-sunken">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${(w.minutes / max) * 100}%` }} />
                  </div>
                  <span className="font-mono font-bold text-ink">{w.minutes}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

function Series({ data }: { data: Progress }) {
  const { t, i18n } = useTranslation('progress');
  return (
    <section aria-labelledby="series-h" className="card-bento flex flex-col gap-3 rounded-3xl p-5 sm:p-6">
      <div>
        <h2 id="series-h" className="font-sans text-xl font-black text-ink">{t('seriesTitle')}</h2>
        <p className="text-sm text-muted">{t('seriesHint')}</p>
      </div>
      {data.scoreSeries.length === 0 ? (
        <p className="rounded-2xl bg-sunken/70 p-4 text-sm text-muted">{t('seriesEmpty')}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm" data-testid="score-series">
            <caption className="sr-only">{t('seriesCaption')}</caption>
            <thead>
              <tr className="border-b border-line text-xs uppercase tracking-wider text-muted">
                <th scope="col" className="py-2 pr-3 font-bold">{t('date')}</th>
                <th scope="col" className="py-2 pr-3 font-bold">{t('exam')}</th>
                <th scope="col" className="py-2 pr-3 font-bold">{t('score')}</th>
                <th scope="col" className="py-2 pr-3 font-bold">{t('predicted')}</th>
                <th scope="col" className="py-2 text-right font-bold">Phiếu điểm</th>
              </tr>
            </thead>
            <tbody>
              {data.scoreSeries.map((p) => (
                <tr key={p.attemptId} className="border-b border-line/70 last:border-b-0">
                  <th scope="row" className="py-2.5 pr-3 font-medium text-ink">{date(p.at, i18n.language)}</th>
                  <td className="py-2.5 pr-3"><Badge tone={examUiMeta(p.examCode).tone}>{p.examCode}</Badge></td>
                  <td className="py-2.5 pr-3 font-semibold text-ink">{p.score} <span className="font-normal text-muted">({t(`label.${p.kind}`)})</span></td>
                  <td className="py-2.5 pr-3 font-mono font-black text-primary">{p.predicted}</td>
                  <td className="py-2.5 text-right">
                    <Link to={`/results/attempts/${p.attemptId}`} className="text-xs font-extrabold text-primary no-underline hover:underline">
                      Xem chi tiết →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
