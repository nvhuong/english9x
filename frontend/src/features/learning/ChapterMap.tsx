import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge, cn } from '../../design';
import type { ChapterMapData, MapLessonData } from './types';

export function lessonPath(l: MapLessonData): string {
  if (l.kind === 'CHAPTER_TEST') return `/learn/chapter-tests/${l.id}`;
  if (l.kind === 'MOCK_TEST') return l.refId ? `/exam/start/${l.refId}` : '/mock-exams';
  return `/learn/lessons/${l.id}`;
}

function percent(score: number | null | undefined): string | null {
  return score === null || score === undefined ? null : `${Math.round(score * 100)}%`;
}

/** The map of a course for its learner (F22): chapters, lessons and chapter tests with their state, and the day's study. Locked ones are named, not linked. */
export function ChapterMap({ map }: { map: ChapterMapData }) {
  const { t } = useTranslation('learning');
  const totalLessons = map.chapters.reduce((sum, ch) => sum + ch.lessons.length, 0);
  const doneLessons = map.chapters.reduce((sum, ch) => sum + ch.lessons.filter((l) => l.completed).length, 0);
  const overallPct = totalLessons > 0 ? Math.round((doneLessons / totalLessons) * 100) : 0;

  return (
    <div className="flex flex-col gap-7 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/learn"
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-extrabold text-primary no-underline shadow-xs transition-colors hover:bg-sunken"
        >
          <span aria-hidden="true">←</span> Góc học tập của tôi
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/mock-exams"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink no-underline hover:border-primary"
          >
            🖥️ Phòng thi ảo
          </Link>
          <Link
            to="/results/weakness"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink no-underline hover:border-primary"
          >
            📡 Radar điểm yếu
          </Link>
        </div>
      </div>

      <header className="bg-genz-hero-card flex flex-col gap-4 rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <Badge tone="violet">
              <span aria-hidden="true">🗺️</span> BẢN ĐỒ LỘ TRÌNH HỌC
            </Badge>
            <h1 className="mt-3 font-sans text-2xl font-black tracking-tight text-ink sm:text-4xl">{map.title}</h1>
            <p className="mt-1 text-sm text-muted">{t(`map.rule.${map.unlockRule}`)}</p>
          </div>

          <div className="flex flex-wrap gap-2 text-xs font-bold">
            <span
              data-testid="streak"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-sunken px-3 py-1.5 text-ink"
            >
              <span aria-hidden="true">🔥</span>
              {t('map.streak', { count: map.streakDays })}
            </span>
            <span
              data-testid="today"
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-sunken px-3 py-1.5 text-ink"
            >
              <span aria-hidden="true">⏱️</span>
              {t('map.today', { minutes: map.todayMinutes })}
            </span>
          </div>
        </div>

        {/* Overall course progress bar */}
        <div className="mt-1 flex flex-col gap-1.5 border-t border-line/80 pt-4">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-muted">Tiến độ hoàn thành khoá học</span>
            <span className="text-primary">{doneLessons}/{totalLessons} bài ({overallPct}%)</span>
          </div>
          <div aria-hidden="true" className="h-2.5 w-full overflow-hidden rounded-full bg-sunken">
            <div className="bg-genz-brand h-full rounded-full transition-all duration-300" style={{ width: `${overallPct}%` }} />
          </div>
        </div>
      </header>

      <ol className="flex flex-col gap-5">
        {map.chapters.map((c, i) => {
          const chDone = c.lessons.filter((l) => l.completed).length;
          const chPct = c.lessons.length > 0 ? Math.round((chDone / c.lessons.length) * 100) : 0;
          return (
            <li key={i} className="card-bento rounded-3xl p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div className="flex items-center gap-3">
                  <span className="bg-genz-brand flex size-9 shrink-0 items-center justify-center rounded-xl text-xs font-black text-on-primary">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <h2 className="font-sans text-lg font-extrabold text-ink">
                      {t('map.chapterN', { n: i + 1, title: c.title })}
                    </h2>
                    <p className="text-xs font-medium text-muted">{chDone}/{c.lessons.length} hoàn thành</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div aria-hidden="true" className="h-2 w-24 overflow-hidden rounded-full bg-sunken">
                    <div className="h-full rounded-full bg-mint transition-all" style={{ width: `${chPct}%` }} />
                  </div>
                  <span className="font-mono text-xs font-extrabold text-primary">{chPct}%</span>
                </div>
              </div>

              <ul className="mt-3 flex flex-col gap-2">
                {c.lessons.map((l) => (
                  <li
                    key={l.id}
                    className={cn(
                      'flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-3 text-ink transition-all',
                      l.locked
                        ? 'border-line/70 bg-paper/60 opacity-75'
                        : l.completed
                        ? 'border-mint/35 bg-mint-bg/35 hover:border-mint'
                        : 'border-line bg-surface hover:border-primary hover:bg-sunken/40',
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span aria-hidden="true" className="text-base">
                        {l.locked ? '🔒' : l.completed ? '✅' : l.kind === 'MOCK_TEST' ? '🖥️' : l.kind === 'CHAPTER_TEST' ? '📝' : '▶️'}
                      </span>
                      {l.locked ? (
                        <span aria-disabled="true" className="font-semibold text-muted">
                          {l.title}
                        </span>
                      ) : (
                        <Link to={lessonPath(l)} className="font-bold text-primary no-underline hover:underline">
                          {l.title}
                        </Link>
                      )}
                      <Badge tone={l.kind === 'MOCK_TEST' ? 'sky' : l.kind === 'CHAPTER_TEST' ? 'violet' : 'neutral'}>{t(`map.kind.${l.kind}`)}</Badge>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {l.locked && <Badge tone="neutral">{t('map.locked')}</Badge>}
                      {l.completed && <Badge tone="mint">{t('map.done')}</Badge>}
                      {percent(l.bestScore) && (
                        <Badge tone="sky">{t('map.best', { score: percent(l.bestScore) })}</Badge>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
