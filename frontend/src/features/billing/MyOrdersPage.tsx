import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Badge, Button, EmptyState, type BadgeTone } from '../../design';
import { FormAlert } from '../auth/components';
import { examUiMeta } from '../exam/examMeta';
import { useMyAiEntitlement, useMyEntitlements, useMyOrders } from './queries';

const TONE: Record<string, BadgeTone> = { PENDING_PAYMENT: 'warning', CONFIRMED: 'mint', REJECTED: 'danger', EXPIRED: 'neutral' };
const money = (vnd: number, locale: string) => new Intl.NumberFormat(locale).format(vnd);
const day = (iso: string, locale: string) => new Date(iso).toLocaleDateString(locale);

/** /orders: the person's orders with their status, their user-scoped AI package status + served courses, and the course access they hold. */
export default function MyOrdersPage() {
  const { t, i18n } = useTranslation('billing');
  const lang = i18n.language;
  const orders = useMyOrders();
  const ents = useMyEntitlements();
  const aiEnt = useMyAiEntitlement();
  const servedCourses = aiEnt.data?.servedCourses ?? [];

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-7 pb-12">
      <header className="bg-genz-hero-card flex flex-wrap items-end justify-between gap-4 rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div>
          <Badge tone="sky">
            <span aria-hidden="true">🧾</span> ĐƠN HÀNG &amp; QUYỀN TRUY CẬP
          </Badge>
          <h1 className="mt-3 font-sans text-3xl font-black tracking-tight text-ink sm:text-4xl">{t('mine.title')}</h1>
          <p className="mt-2 max-w-prose text-sm text-muted sm:text-base">{t('mine.description')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button asChild variant="secondary" size="md">
            <Link to="/checkout?kind=AI">🤖 Đăng ký Gói AI</Link>
          </Button>
          <Button asChild size="md">
            <Link to="/checkout">{t('mine.buy')}</Link>
          </Button>
        </div>
      </header>

      {/* User-Scoped AI Entitlement Banner + Live Served Courses */}
      {aiEnt.data && (aiEnt.data.active || aiEnt.data.totalPurchases > 0) && (
        <section
          data-testid="my-ai-entitlement"
          className="card-bento flex flex-col gap-3 rounded-3xl border-2 border-violet/35 bg-violet-bg/25 px-5 py-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-sans text-base font-black text-ink">
                  🤖 Gói AI Đa Kỳ Thi (Gắn theo Tài khoản User)
                </span>
                <Badge tone={aiEnt.data.active ? 'mint' : 'neutral'}>
                  {aiEnt.data.active ? `Đang hiệu lực (${aiEnt.data.daysLeft} ngày)` : t('mine.readOnly')}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted">
                Áp dụng toàn bộ khoá học của bạn
                {aiEnt.data.validUntil ? ` · ${t('mine.until', { date: day(aiEnt.data.validUntil, lang) })}` : ''}
              </p>
            </div>
            {!aiEnt.data.active && (
              <Button asChild size="sm" variant="primary">
                <Link to="/checkout?kind=AI">Gia hạn Gói AI</Link>
              </Button>
            )}
          </div>
          {servedCourses.length > 0 && (
            <div data-testid="my-ai-served-courses" className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-2.5">
              <span className="text-xs font-extrabold text-ink">📚 Đang phục vụ {servedCourses.length} khoá học:</span>
              {servedCourses.map((c) => (
                <span
                  key={c.courseId}
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-bold text-ink"
                >
                  <Badge tone={examUiMeta(c.examCode).tone}>{c.examCode}</Badge>
                  <span>{c.courseTitle}</span>
                  <span className="font-mono text-[11px] text-muted">({c.courseCode} · còn {c.remainingMonths}T)</span>
                </span>
              ))}
            </div>
          )}
        </section>
      )}

      {orders.isPending && <p role="status" className="text-sm font-medium text-muted">{t('mine.loading')}</p>}
      {orders.isError && (
        <div className="flex flex-col items-start gap-2">
          <FormAlert>{t('mine.loadFailed')}</FormAlert>
          <Button variant="secondary" onClick={() => void orders.refetch()}>
            {t('order.retry')}
          </Button>
        </div>
      )}
      {orders.data && orders.data.length === 0 && <EmptyState icon="🧾" title={t('mine.empty')} description={t('mine.emptyHint')} />}
      {orders.data && orders.data.length > 0 && (
        <ul aria-label={t('mine.listCaption')} className="flex flex-col gap-3">
          {orders.data.map((o) => (
            <li key={o.code} data-testid="my-order" className="card-bento flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/orders/${o.code}`} className="font-mono text-base font-black text-primary no-underline hover:underline">
                    {o.code}
                  </Link>
                  {o.planKind === 'AI' && <Badge tone="violet">🤖 Gói AI {o.planMonths} tháng</Badge>}
                  {o.allCourses && <Badge tone="mint">🌟 Toàn bộ khoá học</Badge>}
                </div>
                <p className="mt-0.5 text-sm text-muted">
                  {t('mine.placed', { date: day(o.createdAt, lang), months: o.planMonths, amount: money(o.amountVnd, lang) })}
                </p>
                {o.planKind === 'AI' ? (
                  <p className="mt-1 text-xs font-semibold text-violet">
                    {o.courses.length > 0
                      ? `📚 Phục vụ khoá học: ${o.courses.map((c) => (c.title ? `${c.code} (${c.title})` : c.code)).join(' · ')} (+ khoá mua thêm)`
                      : 'Áp dụng cho toàn bộ khoá học của tài khoản'}
                  </p>
                ) : o.courses.length > 0 ? (
                  <p className="mt-1 font-mono text-xs font-semibold text-ink">{o.courses.map((c) => c.code).join(', ')}</p>
                ) : null}
              </div>
              <Badge tone={TONE[o.status] ?? 'neutral'}>{t(`order.status.${o.status}`)}</Badge>
            </li>
          ))}
        </ul>
      )}

      {ents.data && ents.data.length > 0 && (
        <section aria-labelledby="ents-heading" className="flex flex-col gap-3">
          <h2 id="ents-heading" className="font-sans text-xl font-black tracking-tight text-ink">
            {t('mine.access')} ({ents.data.filter((e) => e.active).length} khoá đang mở)
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {ents.data.map((e) => (
              <li key={e.id} data-testid="my-entitlement" className="card-bento flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-3.5">
                <span>
                  <span className="font-mono font-extrabold text-ink">{e.courseCode ?? '–'}</span>{' '}
                  <span className="block text-xs text-muted">{t('mine.until', { date: day(e.validUntil, lang) })}</span>
                </span>
                <Badge tone={e.active ? 'mint' : 'neutral'}>{e.active ? t('mine.active') : t('mine.readOnly')}</Badge>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
