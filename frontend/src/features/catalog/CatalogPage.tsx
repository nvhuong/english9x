import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../app/stores/auth';
import { Badge, EmptyState, Select, cn } from '../../design';
import { useMyEntitlements } from '../billing/queries';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../exam/examMeta';
import { useCatalog } from './queries';

const ALL = 'all';
const KNOWN_EXAMS = new Set<string>(EXAM_CATALOG_ORDER);
type SortKey = 'default' | 'lessons' | 'alpha';

/** /courses: what the catalog offers, for anybody. Outlines only. */
export default function CatalogPage() {
  const { t } = useTranslation('catalog');
  const [params, setParams] = useSearchParams();
  const initialExam = params.get('exam');
  const [exam, setExamState] = useState(initialExam && KNOWN_EXAMS.has(initialExam) ? initialExam : ALL);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortKey>('default');
  const isAuthed = useAuthStore((s) => s.status === 'authenticated');
  const myEnts = useMyEntitlements(isAuthed);
  const ownedByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const e of myEnts.data ?? []) {
      if (e.active && e.courseCode) map.set(e.courseCode, e.courseId);
    }
    return map;
  }, [myEnts.data]);
  const list = useCatalog(exam === ALL ? undefined : exam);

  const setExam = (next: string) => {
    setExamState(next);
    const updated = new URLSearchParams(params);
    if (next === ALL) updated.delete('exam');
    else updated.set('exam', next);
    setParams(updated, { replace: true });
  };

  const filteredCourses = useMemo(() => {
    if (!list.data) return [];
    const q = searchQuery.trim().toLowerCase();
    const matched = q
      ? list.data.filter(
          (c) =>
            c.title.toLowerCase().includes(q) ||
            c.code.toLowerCase().includes(q) ||
            (c.description && c.description.toLowerCase().includes(q)) ||
            (c.authorDisplay && c.authorDisplay.toLowerCase().includes(q)),
        )
      : [...list.data];

    if (sortBy === 'lessons') matched.sort((a, b) => b.lessons - a.lessons);
    else if (sortBy === 'alpha') matched.sort((a, b) => a.title.localeCompare(b.title));
    return matched;
  }, [list.data, searchQuery, sortBy]);

  return (
    <div className="flex flex-col gap-8 pb-12">
      {/* 1. CLEAN MINIMALIST HEADER */}
      <header className="bg-genz-hero-card relative overflow-hidden rounded-2xl border border-line p-5 shadow-card sm:rounded-3xl sm:p-8">
        <div className="max-w-3xl">
          <Badge tone="neutral">
            <span aria-hidden="true">📚</span> GIÁO TRÌNH &amp; ĐỀ THI CHÍNH THỨC
          </Badge>
          <h1 className="mt-2.5 font-sans text-2xl font-black tracking-tight text-ink sm:text-4xl">
            {t('list.title')}
          </h1>
          <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-base">
            {t('list.description')}
          </p>
        </div>

        {/* Filters, Horizontal Swipeable Pills & Search Bar */}
        <div className="mt-5 flex flex-col gap-3.5 border-t border-line pt-5">
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-2xl border border-line bg-sunken/70 p-1">
            {[
              { id: ALL, label: 'Tất cả' },
              ...EXAM_CATALOG_ORDER.map((code) => {
                const m = examUiMeta(code);
                return { id: code, label: `${m.icon} ${m.shortLabel}` };
              }),
            ].map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setExam(pill.id)}
                className={cn(
                  'shrink-0 cursor-pointer whitespace-nowrap rounded-xl px-3 py-2 text-xs font-bold transition-colors',
                  exam === pill.id
                    ? 'bg-primary text-on-primary shadow-xs'
                    : 'text-muted hover:bg-surface hover:text-ink',
                )}
              >
                {pill.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
            <div className="flex flex-wrap items-end gap-2.5">
              <Select
                label={t('list.exam')}
                value={exam}
                onValueChange={setExam}
                options={[
                  { value: ALL, label: t('list.all') },
                  { value: 'TOEIC', label: 'TOEIC' },
                  { value: 'TOEIC_SW', label: 'TOEIC Speaking & Writing' },
                  { value: 'IELTS', label: 'IELTS' },
                  { value: 'TOEFL', label: 'TOEFL iBT' },
                  { value: 'VSTEP', label: 'VSTEP' },
                  { value: 'APTIS', label: 'Aptis ESOL' },
                ]}
                className="w-full sm:w-48"
              />

              {/* Sort switcher */}
              <div className="flex items-center gap-1 rounded-xl border border-line bg-sunken/70 p-1">
                {(
                  [
                    { id: 'default', label: 'Nổi bật' },
                    { id: 'lessons', label: 'Nhiều bài' },
                    { id: 'alpha', label: 'A–Z' },
                  ] as const
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={cn(
                      'cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors',
                      sortBy === s.id ? 'bg-surface text-primary shadow-xs' : 'text-muted hover:text-ink',
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Search Input */}
            <div className="w-full sm:w-64">
              <label htmlFor="course-search" className="mb-1 block text-xs font-bold text-muted">
                Tìm kiếm khoá học
              </label>
              <input
                id="course-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Nhập tên khoá, mã khoá..."
                className="min-h-10 w-full rounded-xl border border-edge bg-surface px-3.5 text-sm text-ink placeholder:text-muted transition-colors focus:border-primary focus:outline-none"
              />
            </div>
          </div>
        </div>
      </header>

      {/* 2. COURSE LIST / STATES */}
      {list.isPending ? (
        <div role="status" className="flex flex-col gap-4">
          <p className="text-sm font-medium text-muted">{t('loading')}</p>
          <div className="grid gap-6 sm:grid-cols-2">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 rounded-3xl border border-line bg-surface p-6 motion-safe:animate-pulse" />
            ))}
          </div>
        </div>
      ) : list.isError ? (
        <EmptyState icon="⚡" title={t('errors.generic')} />
      ) : list.data.length === 0 ? (
        <EmptyState icon="📚" title={t('list.emptyTitle')} description={t('list.empty')} />
      ) : filteredCourses.length === 0 ? (
        <EmptyState
          icon="🔍"
          title="Không tìm thấy kết quả phù hợp"
          description={`Không có khoá học nào khớp với từ khoá "${searchQuery}".`}
          action={
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="cursor-pointer rounded-xl bg-primary px-4 py-2 text-sm font-bold text-on-primary"
            >
              Xoá bộ lọc tìm kiếm
            </button>
          }
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-bold text-muted">
            <span>Hiển thị {filteredCourses.length} khoá học tiêu chuẩn</span>
            <Badge tone="mint">Cập nhật mới nhất 2026</Badge>
          </div>

          <ul className="grid gap-6 sm:grid-cols-2" aria-label={t('list.caption')}>
            {filteredCourses.map((c) => {
              const meta = examUiMeta(c.examCode);
              const ownedCourseId = ownedByCode.get(c.code);
              return (
                <li
                  key={c.code}
                  className="card-bento group relative flex flex-col justify-between overflow-hidden rounded-3xl hover:-translate-y-0.5 hover:border-primary"
                >
                  <div>
                    {/* Vibrant pastel gradient cover strip */}
                    <div className={cn('flex items-center justify-between gap-2 border-b border-line px-6 py-4', meta.trackBg)}>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={meta.tone}>
                          <span aria-hidden="true">{meta.icon}</span> {meta.shortLabel}
                        </Badge>
                        {ownedCourseId && <Badge tone="mint">✓ Đã mở khoá</Badge>}
                      </div>
                      <span className="rounded-lg border border-line bg-surface/90 px-2.5 py-0.5 font-mono text-xs font-bold text-muted">
                        {c.code}
                      </span>
                    </div>

                    <div className="flex flex-col gap-3 p-6">
                      {/* Course Title */}
                      <h2 className="font-sans text-xl font-black tracking-tight text-ink transition-colors group-hover:text-primary sm:text-2xl">
                        <Link to={`/courses/${c.code}`} className="no-underline hover:underline">
                          {c.title}
                        </Link>
                      </h2>

                      {/* Description */}
                      {c.description && (
                        <p className="line-clamp-3 text-sm leading-relaxed text-muted">
                          {c.description}
                        </p>
                      )}

                      {/* Metadata & Counts */}
                      <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-xs font-bold">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-sunken px-3 py-1 text-ink">
                          <span aria-hidden="true">📖</span>
                          <span>{t('list.counts', { chapters: c.chapters, lessons: c.lessons })}</span>
                        </span>
                        {c.authorDisplay && (
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-paper border border-line px-3 py-1 text-muted">
                            <span aria-hidden="true">👤</span>
                            <span>{t('list.by', { author: c.authorDisplay })}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer CTA Button */}
                  <div className="flex flex-wrap items-center gap-2 border-t border-line bg-paper/60 px-6 py-4">
                    {ownedCourseId ? (
                      <>
                        <Link
                          to={`/learn/courses/${ownedCourseId}`}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-extrabold text-on-primary no-underline transition-all hover:opacity-95"
                        >
                          <span>🚀 Vào học ngay</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                        <Link
                          to={`/courses/${c.code}`}
                          className="inline-flex items-center justify-center rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs font-extrabold text-ink no-underline hover:border-primary"
                        >
                          Giáo trình
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to={`/courses/${c.code}`}
                          className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-sunken px-4 py-2.5 text-sm font-extrabold text-primary no-underline transition-all group-hover:bg-primary group-hover:text-on-primary"
                        >
                          <span>Xem giáo trình chi tiết</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                        <Link
                          to={`/checkout?course=${encodeURIComponent(c.code)}`}
                          className="inline-flex items-center justify-center rounded-xl border border-primary/40 bg-surface px-3.5 py-2.5 text-xs font-extrabold text-primary no-underline hover:bg-sunken"
                        >
                          🛒 Đăng ký
                        </Link>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
