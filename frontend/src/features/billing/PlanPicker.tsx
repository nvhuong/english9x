import { useTranslation } from 'react-i18next';
import { Badge, cn } from '../../design';
import type { PlanView } from './queries';

const money = (vnd: number, locale: string) => new Intl.NumberFormat(locale).format(vnd);

export function isAiPackagePlan(plan: Pick<PlanView, 'kind' | 'maxCourses' | 'allCourses'>): boolean {
  if (plan.kind === 'AI') return true;
  if (plan.kind === 'COURSE') return false;
  return !plan.allCourses && plan.maxCourses === 0;
}

export function isAllCoursesPlan(plan: Pick<PlanView, 'kind' | 'allCourses'>): boolean {
  return plan.kind !== 'AI' && Boolean(plan.allCourses);
}

/** The plans on sale as a radio group: Course plans (1..maxCourses or 12m+ All-Courses) and User-scoped AI packages (bound to user account across all courses). */
export function PlanPicker({ plans, value, onChange }: { plans: PlanView[]; value: string | null; onChange: (id: string) => void }) {
  const { t, i18n } = useTranslation('billing');
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 font-sans text-lg font-black tracking-tight text-ink sm:text-xl">{t('checkout.planLegend')}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {plans.map((p) => {
          const checked = value === p.id;
          const isAi = isAiPackagePlan(p);
          const isAll = isAllCoursesPlan(p);
          return (
            <label
              key={p.id}
              data-testid={`plan-card-${isAi ? 'AI' : isAll ? 'ALL_COURSES' : 'COURSE'}`}
              className={cn(
                'flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 transition-all',
                checked
                  ? isAi
                    ? 'border-violet bg-violet-bg/40 shadow-xs'
                    : 'border-primary bg-sunken/80 shadow-xs'
                  : 'border-line bg-paper/60 hover:border-primary/50 hover:bg-surface',
              )}
            >
              <input
                type="radio"
                name="plan"
                className="mt-1 size-4 shrink-0 accent-primary"
                value={p.id}
                checked={checked}
                onChange={() => onChange(p.id)}
              />
              <span className="flex flex-1 flex-col gap-1.5">
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-sans text-base font-extrabold text-ink">{p.name}</span>
                  <span className="flex items-center gap-1.5">
                    <Badge tone={isAi ? 'violet' : isAll ? 'mint' : 'sky'}>
                      {isAi ? '🤖 Gói AI theo User' : isAll ? '🌟 Toàn bộ khoá học' : `📚 Tối đa ${p.maxCourses} khoá đồng thời`}
                    </Badge>
                    {checked && <Badge tone="mint">Đã chọn</Badge>}
                  </span>
                </span>
                <span className="block text-sm font-medium text-muted">
                  {isAi
                    ? t('checkout.aiPlanDetail', { months: p.months, price: money(p.priceVnd, i18n.language) })
                    : isAll
                    ? t('checkout.allCoursesPlanDetail', { months: p.months, price: money(p.priceVnd, i18n.language) })
                    : t('checkout.planDetail', { months: p.months, max: p.maxCourses, price: money(p.priceVnd, i18n.language) })}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
