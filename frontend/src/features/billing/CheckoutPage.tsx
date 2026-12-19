import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ApiProblemError } from '../../api/problem';
import { Badge, Button, EmptyState, cn } from '../../design';
import { FormAlert } from '../auth/components';
import { useCatalog } from '../catalog/queries';
import { examUiMeta } from '../exam/examMeta';
import { CoursePicker } from './CoursePicker';
import { PlanPicker, isAiPackagePlan, isAllCoursesPlan } from './PlanPicker';
import {
  formatRuleQuotaVi,
  formatRuleRangeVi,
  useCreateOrder,
  useMyAiEntitlement,
  usePlanRules,
  usePlans,
} from './queries';

const money = (vnd: number, locale: string) => new Intl.NumberFormat(locale).format(vnd);
const day = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale);

/**
 * /checkout:
 *  - Course plans (kind = 'COURSE'):
 *      * 1..3m -> max 3 courses, 4..6m -> max 5 simultaneous courses, 12m+ -> ALL courses.
 *  - Dynamic User-Scoped AI Subscription (`?kind=AI` or AI mode):
 *      * Learner chooses from `1` up to `maxSubscribableMonths` (the remaining months of their longest active course)
 *        at `100.000 đ / tháng` (`monthlyPriceVnd`).
 *      * Explicitly displays every active course of the learner that this AI subscription will serve, plus exact coverage!
 */
export default function CheckoutPage() {
  const { t, i18n } = useTranslation('billing');
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const initialTab = params.get('kind') === 'AI' ? 'AI' : 'COURSE';
  const [checkoutMode, setCheckoutMode] = useState<'COURSE' | 'AI'>(initialTab);

  const plans = usePlans();
  const planRules = usePlanRules();
  const catalog = useCatalog(undefined);
  const aiStatus = useMyAiEntitlement();
  const create = useCreateOrder();

  const [planId, setPlanId] = useState<string | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [customAiMonths, setCustomAiMonths] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const allPlans = useMemo(() => plans.data ?? [], [plans.data]);
  const coursePlans = useMemo(() => allPlans.filter((p) => !isAiPackagePlan(p)), [allPlans]);

  const servedCourses = useMemo(() => aiStatus.data?.servedCourses ?? [], [aiStatus.data?.servedCourses]);
  const maxAiMonths = aiStatus.data?.maxSubscribableMonths ?? 0;
  const monthlyAiPrice = aiStatus.data?.monthlyPriceVnd ?? 100_000;
  const selectedAiMonths = useMemo(() => {
    if (maxAiMonths <= 0) return 0;
    if (customAiMonths !== null && customAiMonths >= 1 && customAiMonths <= maxAiMonths) {
      return customAiMonths;
    }
    return maxAiMonths;
  }, [customAiMonths, maxAiMonths]);

  const courses = useMemo(
    () => (catalog.data ?? []).filter((c) => !c.shared).map((c) => ({ id: c.id, code: c.code, title: c.title, examCode: c.examCode })),
    [catalog.data],
  );

  // Seamless deep-link from /courses or /courses/:code -> /checkout?course=CODE pre-selects the requested course & a suitable Course plan!
  const requestedCourseParam = params.get('course');
  const preselectCourse = useMemo(() => {
    if (!requestedCourseParam || courses.length === 0) return null;
    const norm = requestedCourseParam.trim().toUpperCase();
    return courses.find((c) => c.code.toUpperCase() === norm || c.id === requestedCourseParam.trim()) ?? null;
  }, [courses, requestedCourseParam]);

  const effectivePlanId = planId ?? (preselectCourse && checkoutMode === 'COURSE' ? (coursePlans[0]?.id ?? null) : null);
  const effectivePlan = coursePlans.find((p) => p.id === effectivePlanId);
  const effectiveIsAllCourses = effectivePlan ? isAllCoursesPlan(effectivePlan) : false;
  const effectiveNeedsPicker = Boolean(checkoutMode === 'COURSE' && effectivePlan && !effectiveIsAllCourses);
  const effectivePicked = picked.length > 0 ? picked : preselectCourse && effectiveNeedsPicker ? [preselectCourse.id] : picked;

  const problemText = (err: unknown) => {
    if (err instanceof ApiProblemError) {
      if (err.type === 'urn:e9x:problem:email-not-verified') return t('checkout.unverified');
      if (err.type === 'urn:e9x:problem:simultaneous-courses-limit-exceeded') return t('checkout.simultaneousExceeded');
      if (err.type === 'urn:e9x:problem:no-active-course-for-ai') return t('checkout.noActiveCourseForAi');
      if (err.type === 'urn:e9x:problem:ai-months-exceed-course-remaining') return t('checkout.aiMonthsExceeded');
      if (err.status === 401) return t('checkout.signIn');
      if (err.status === 400) return t('checkout.invalid');
    }
    return t('checkout.failed');
  };

  const switchMode = (next: 'COURSE' | 'AI') => {
    setCheckoutMode(next);
    setError(null);
    const p = new URLSearchParams(params);
    if (next === 'COURSE') p.delete('kind');
    else p.set('kind', 'AI');
    setParams(p, { replace: true });
  };

  const canSubmit =
    checkoutMode === 'AI'
      ? maxAiMonths >= 1 && selectedAiMonths >= 1 && selectedAiMonths <= maxAiMonths
      : Boolean(effectivePlan && (effectiveIsAllCourses || effectivePicked.length > 0));

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-5 pb-12">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">{t('checkout.title')}</h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">Thanh toán chuyển khoản VietQR nhanh — kích hoạt ngay sau khi đối soát.</p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 py-2 text-xs font-extrabold text-ink no-underline shadow-xs transition-colors hover:border-primary/40 hover:bg-sunken"
          >
            <span aria-hidden="true">🧾</span> Đơn hàng &amp; gói đang mở →
          </Link>
        </div>

        {/* Clean 2-Tab Segmented Switch: Course Plans vs Dynamic 1..N Month AI Subscription (WCAG AA High Contrast) */}
        <div
          className="mt-4 grid grid-cols-1 gap-2 rounded-2xl border border-line bg-sunken p-1.5 sm:grid-cols-2"
          role="group"
          aria-label="Chọn loại đăng ký"
        >
          <button
            type="button"
            data-testid="checkout-tab-COURSE"
            aria-pressed={checkoutMode === 'COURSE'}
            onClick={() => switchMode('COURSE')}
            className={cn(
              'flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 px-4 py-2.5 text-left transition-all',
              checkoutMode === 'COURSE'
                ? 'border-primary bg-surface text-ink shadow-xs'
                : 'border-transparent bg-transparent text-ink hover:bg-surface/70',
            )}
          >
            <span className="text-xs font-extrabold sm:text-sm">📚 1. Mua Gói Khoá Học (6 kỳ thi)</span>
            <Badge tone={checkoutMode === 'COURSE' ? 'mint' : 'sky'}>
              {checkoutMode === 'COURSE' ? 'Đang chọn' : 'Theo thời hạn'}
            </Badge>
          </button>

          <button
            type="button"
            data-testid="checkout-tab-AI"
            aria-pressed={checkoutMode === 'AI'}
            onClick={() => switchMode('AI')}
            className={cn(
              'flex cursor-pointer items-center justify-between gap-2 rounded-xl border-2 px-4 py-2.5 text-left transition-all',
              checkoutMode === 'AI'
                ? 'border-violet bg-surface text-ink shadow-xs'
                : 'border-transparent bg-transparent text-ink hover:bg-surface/70',
            )}
          >
            <span className="text-xs font-extrabold sm:text-sm">
              🤖 2. Gói Chấm AI ({money(monthlyAiPrice, i18n.language)} đ/tháng)
            </span>
            {aiStatus.data?.active ? (
              <Badge tone="mint">Đang bật ({aiStatus.data.daysLeft}n)</Badge>
            ) : (
              <Badge tone="violet">
                {maxAiMonths > 0 ? `Chọn 1–${maxAiMonths} tháng` : 'Toàn tài khoản'}
              </Badge>
            )}
          </button>
        </div>

        {/* Compact Single-Line Duration -> Course Quota Rules Strip */}
        {planRules.data && planRules.data.length > 0 && (
          <div
            data-testid="checkout-plan-rules-banner"
            className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-line bg-surface/90 px-3.5 py-2 text-xs"
          >
            <span className="font-extrabold text-primary">📐 Quy tắc khoá đồng thời:</span>
            {planRules.data.map((rule) => (
              <span
                key={rule.id}
                data-testid="checkout-rule-tier"
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper/80 px-2.5 py-1 font-semibold text-ink"
              >
                <span className="text-muted">{formatRuleRangeVi(rule)}:</span>
                <strong className="font-extrabold text-ink">{formatRuleQuotaVi(rule)}</strong>
              </span>
            ))}
          </div>
        )}
      </header>

      {(plans.isPending || catalog.isPending) && <p role="status" className="text-sm font-medium text-muted">{t('checkout.loading')}</p>}
      {(plans.isError || catalog.isError) && <FormAlert>{t('checkout.loadFailed')}</FormAlert>}
      {checkoutMode === 'COURSE' && plans.data && coursePlans.length === 0 && <EmptyState icon="🛒" title={t('checkout.noPlans')} />}

      {((checkoutMode === 'COURSE' && coursePlans.length > 0) || checkoutMode === 'AI') && (
        <form
          aria-label={t('checkout.title')}
          className="flex flex-col gap-7"
          onSubmit={(e) => {
            e.preventDefault();
            if (!canSubmit) return;
            setError(null);
            if (checkoutMode === 'AI') {
              create.mutate(
                { aiMonths: selectedAiMonths, courseIds: [] },
                {
                  onSuccess: (o) => navigate(`/orders/${o.orderCode}`),
                  onError: (err) => setError(problemText(err)),
                },
              );
            } else if (effectivePlan) {
              create.mutate(
                { planId: effectivePlan.id, courseIds: effectiveNeedsPicker ? effectivePicked : [] },
                {
                  onSuccess: (o) => navigate(`/orders/${o.orderCode}`),
                  onError: (err) => setError(problemText(err)),
                },
              );
            }
          }}
        >
          {/* COURSE CHECKOUT MODE */}
          {checkoutMode === 'COURSE' && (
            <>
              <div className="card-bento rounded-3xl p-5 sm:p-6">
                <PlanPicker
                  plans={coursePlans}
                  value={effectivePlanId}
                  onChange={(id) => {
                    setPlanId(id);
                    setError(null);
                    const chosen = coursePlans.find((p) => p.id === id);
                    if (!chosen || isAllCoursesPlan(chosen)) {
                      setPicked([]);
                    } else {
                      setPicked((cur) => {
                        const base = cur.length > 0 ? cur : preselectCourse ? [preselectCourse.id] : [];
                        return base.slice(0, chosen.maxCourses);
                      });
                    }
                  }}
                />
              </div>

              {effectivePlan && effectiveNeedsPicker && (
                <div className="card-bento rounded-3xl p-5 sm:p-6">
                  <CoursePicker courses={courses} max={effectivePlan.maxCourses} value={effectivePicked} onChange={setPicked} />
                </div>
              )}

              {effectivePlan && effectiveIsAllCourses && (
                <div
                  data-testid="all-courses-package-scope"
                  className="card-bento flex flex-col gap-3 rounded-3xl border-2 border-primary/40 bg-sunken/45 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-sans text-lg font-black text-ink sm:text-xl">
                      🌟 Gói Mở Khoá Toàn Bộ Khoá Học ({effectivePlan.months} tháng — Không cần chọn từng khoá)
                    </h2>
                    <Badge tone="mint">Tự động mở 100% khoá học ({courses.length} khoá hiện có + khoá mới)</Badge>
                  </div>
                  <p className="text-sm leading-relaxed text-ink">
                    Theo quy tắc gói dài hạn <strong>{effectivePlan.months} tháng</strong>, đơn hàng của bạn sẽ tự động kích hoạt quyền học <strong>toàn bộ khoá học của cả 6 kỳ thi</strong> (bao gồm cả các khoá học mới được English9x xuất bản trong suốt thời hạn gói):
                  </p>
                  {courses.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {courses.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2 text-xs">
                          <span className="font-bold text-ink">✓ {c.title}</span>
                          <Badge tone={examUiMeta(c.examCode).tone}>{c.examCode}</Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}

          {/* DYNAMIC USER-SCOPED AI SUBSCRIPTION MODE (1..maxAiMonths * 100k/month + Served Courses) */}
          {checkoutMode === 'AI' && (
            <div data-testid="ai-package-global-scope" className="flex flex-col gap-6">
              {maxAiMonths <= 0 ? (
                <div
                  data-testid="ai-no-active-course"
                  className="card-bento flex flex-col items-start gap-4 rounded-3xl border-2 border-violet/35 bg-violet-bg/25 p-6"
                >
                  <Badge tone="warning">Cần có khoá học đang hoạt động</Badge>
                  <h2 className="font-sans text-xl font-black text-ink">
                    Bạn chưa có khoá học nào đang còn hạn để đăng ký Gói AI
                  </h2>
                  <p className="text-sm leading-relaxed text-muted">
                    Thời hạn đăng ký Gói AI ({money(monthlyAiPrice, i18n.language)} đ/tháng) được tính từ <strong>1 tháng đến số tháng còn lại của khoá học dài nhất</strong> trên tài khoản của bạn. Hãy chọn mua ít nhất 1 khoá học trước, sau đó bật Gói AI phục vụ cho toàn bộ khoá học!
                  </p>
                  <Button type="button" variant="primary" onClick={() => switchMode('COURSE')}>
                    📚 Chọn Gói Khoá Học trước →
                  </Button>
                </div>
              ) : (
                <>
                  {/* PANEL 1: WHICH COURSES OF THE USER THIS AI PACKAGE SERVES */}
                  <section
                    data-testid="ai-served-courses-panel"
                    aria-labelledby="ai-served-heading"
                    className="card-bento flex flex-col gap-4 rounded-3xl border-2 border-violet/40 bg-violet-bg/20 p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 id="ai-served-heading" className="font-sans text-lg font-black text-ink sm:text-xl">
                          📚 Gói AI Này Sẽ Phục Vụ Cho {servedCourses.length} Khoá Học Đang Học Của Bạn
                        </h2>
                        <p className="mt-1 text-xs leading-relaxed text-muted sm:text-sm">
                          Khoá học có thời gian còn lại dài nhất của bạn là{' '}
                          <strong className="text-ink">
                            {aiStatus.data?.longestCourseTitle ?? aiStatus.data?.longestCourseCode}
                          </strong>{' '}
                          (còn <strong className="text-violet">{maxAiMonths} tháng</strong>) ⇒ bạn được chọn đăng ký AI từ{' '}
                          <strong className="text-ink">1 đến {maxAiMonths} tháng</strong>.
                        </p>
                      </div>
                      <Badge tone="mint">Áp dụng chung toàn bộ {servedCourses.length} khoá</Badge>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2">
                      {servedCourses.map((c) => {
                        const fullCover = selectedAiMonths >= c.remainingMonths;
                        return (
                          <div
                            key={c.courseId}
                            data-testid="ai-served-course-card"
                            className={cn(
                              'flex flex-col justify-between gap-2 rounded-2xl border-2 bg-surface p-4',
                              c.longest ? 'border-violet shadow-xs' : 'border-line',
                            )}
                          >
                            <div className="flex flex-col gap-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-1.5">
                                <div className="flex items-center gap-1.5">
                                  <Badge tone={examUiMeta(c.examCode).tone}>{c.examCode}</Badge>
                                  <span className="font-mono text-xs font-bold text-muted">{c.courseCode}</span>
                                </div>
                                {c.longest && (
                                  <Badge tone="violet" data-testid="longest-course-badge">
                                    🌟 Còn dài nhất: {c.remainingMonths} tháng
                                  </Badge>
                                )}
                              </div>
                              <p className="font-sans text-sm font-extrabold text-ink">{c.courseTitle}</p>
                              <p className="text-xs text-muted">
                                Thời hạn học còn lại: <strong className="text-ink">còn {c.remainingMonths} tháng</strong> ({c.daysLeft} ngày · đến{' '}
                                {day(c.validUntil, i18n.language)})
                              </p>
                            </div>
                            <div
                              className={cn(
                                'rounded-xl px-3 py-1.5 text-xs font-bold',
                                fullCover ? 'bg-sunken text-primary' : 'bg-paper text-ink',
                              )}
                            >
                              {fullCover
                                ? `✓ AI ${selectedAiMonths} tháng phục vụ trọn 100% thời gian còn lại của khoá này`
                                : `✓ AI phục vụ ${selectedAiMonths}/${c.remainingMonths} tháng học tiếp theo của khoá này`}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <p className="rounded-xl border border-line bg-surface/90 px-3.5 py-2.5 text-xs font-semibold text-ink">
                      💡 <strong>Quyền lợi gắn theo User:</strong> Nếu trong thời gian Gói AI còn hiệu lực bạn mua thêm khoá học mới (IELTS, TOEFL, VSTEP, TOEIC S&amp;W, Aptis) hoặc nộp bài tự luận trên Đấu trường <code>/practice</code>, Gói AI này cũng <strong>tự động phục vụ luôn</strong> mà không cần mua lại!
                    </p>
                  </section>

                  {/* PANEL 2: PICK 1..maxAiMonths MONTHS AT 100K/MONTH */}
                  <fieldset
                    data-testid="ai-months-picker"
                    className="card-bento flex flex-col gap-4 rounded-3xl p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <legend className="font-sans text-lg font-black tracking-tight text-ink sm:text-xl">
                        🗓️ Chọn Số Tháng Đăng Ký AI (1 đến {maxAiMonths} tháng · {money(monthlyAiPrice, i18n.language)} đ/tháng)
                      </legend>
                      <Badge tone="violet">Tối đa {maxAiMonths} tháng theo khoá dài nhất</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
                      {Array.from({ length: maxAiMonths }, (_, i) => i + 1).map((m) => {
                        const checked = selectedAiMonths === m;
                        const total = m * monthlyAiPrice;
                        return (
                          <label
                            key={m}
                            data-testid={`ai-month-option-${m}`}
                            className={cn(
                              'flex cursor-pointer flex-col justify-between gap-1.5 rounded-2xl border-2 p-3 transition-all sm:p-3.5',
                              checked
                                ? 'border-primary bg-info-bg/50 shadow-xs'
                                : 'border-line bg-paper/60 hover:border-primary/50 hover:bg-surface',
                            )}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-sans text-sm font-black text-ink sm:text-base">{m} tháng</span>
                              <input
                                type="radio"
                                name="aiMonths"
                                className="size-4 accent-primary"
                                value={m}
                                checked={checked}
                                onChange={() => {
                                  setCustomAiMonths(m);
                                  setError(null);
                                }}
                              />
                            </div>
                            <span className="font-mono text-sm font-extrabold text-primary">
                              {money(total, i18n.language)} đ
                            </span>
                            <span className="text-[11px] font-semibold text-muted">
                              {m === maxAiMonths ? '🌟 Trọn khoá dài nhất' : `${money(monthlyAiPrice, i18n.language)} đ/tháng`}
                            </span>
                          </label>
                        );
                      })}
                    </div>

                    <div
                      data-testid="ai-price-summary"
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-sunken px-4 py-3.5"
                    >
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                          Tóm tắt đăng ký Gói Chấm AI Writing &amp; Speaking
                        </span>
                        <span className="text-sm font-bold text-ink">
                          Phục vụ {servedCourses.length} khoá đang học ({servedCourses.map((c) => c.courseCode).join(', ')}) + mọi khoá mua thêm
                        </span>
                      </div>
                      <div className="text-left sm:text-right">
                        <span className="block text-xs font-semibold text-muted">
                          {selectedAiMonths} tháng × {money(monthlyAiPrice, i18n.language)} đ/tháng
                        </span>
                        <span data-testid="ai-total-price" className="font-mono text-xl font-black text-ink">
                          {money(selectedAiMonths * monthlyAiPrice, i18n.language)} đ
                        </span>
                      </div>
                    </div>
                  </fieldset>
                </>
              )}
            </div>
          )}

          {error && <FormAlert>{error}</FormAlert>}
          <div className="flex items-center justify-end">
            <Button type="submit" size="lg" className="w-full sm:w-auto" loading={create.isPending} disabled={!canSubmit}>
              {t('checkout.submit')}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
