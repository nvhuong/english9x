import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useInRouterContext } from 'react-router-dom';
import { Badge, Button, type BadgeTone } from '../../design';
import { examUiMeta } from '../exam/examMeta';
import type { OrderView } from './queries';

const TONE: Record<string, BadgeTone> = { PENDING_PAYMENT: 'warning', CONFIRMED: 'mint', REJECTED: 'danger', EXPIRED: 'neutral' };

const money = (vnd: number) => new Intl.NumberFormat('vi-VN').format(vnd);

/** A value the payer must type into the bank app exactly, with a button that copies it. */
function CopyField({ label, value, copyLabel }: { label: string; value: string; copyLabel: string }) {
  const { t } = useTranslation('billing');
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-line bg-paper/80 px-4 py-3">
      <div>
        <p className="text-xs font-bold text-muted">{label}</p>
        <p className="font-mono text-base font-black text-ink sm:text-lg" data-testid={`copy-value-${copyLabel}`}>
          {value}
        </p>
      </div>
      <Button
        variant={copied ? 'primary' : 'secondary'}
        size="sm"
        aria-label={t('order.copy', { what: label })}
        onClick={() => {
          void navigator.clipboard?.writeText(value).then(() => setCopied(true));
        }}
      >
        {copied ? t('order.copied') : t('order.copyButton')}
      </Button>
    </div>
  );
}

function ConfirmedActionLinks({ order }: { order: OrderView }) {
  const inRouter = useInRouterContext();
  const isAi = order.planKind === 'AI';
  const primaryHref = isAi
    ? '/mock-exams'
    : order.courses.length === 1
    ? `/learn/courses/${order.courses[0]!.id}`
    : '/learn';
  const primaryLabel = isAi
    ? '🖥️ Vào Phòng Thi Ảo Chấm AI Ngay →'
    : order.courses.length === 1
    ? `🚀 Vào học ${order.courses[0]!.title ?? order.courses[0]!.code} ngay →`
    : '🚀 Mở Góc Học Tập Ngay →';
  const secondaryHref = isAi ? '/practice' : '/checkout?kind=AI';
  const secondaryLabel = isAi ? '✍️ Luyện Viết Cùng AI Pro Coach →' : '🤖 Đăng ký thêm Gói AI (100k/tháng)';

  if (!inRouter) {
    return (
      <div className="flex flex-wrap items-center gap-2.5">
        <a href={primaryHref} className="rounded-xl bg-primary px-4 py-2 text-xs font-extrabold text-on-primary no-underline">
          {primaryLabel}
        </a>
        <a href={secondaryHref} className="rounded-xl border border-line bg-surface px-4 py-2 text-xs font-extrabold text-ink no-underline">
          {secondaryLabel}
        </a>
      </div>
    );
  }
  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button asChild size="sm">
        <Link to={primaryHref} data-testid="confirmed-primary-cta">
          {primaryLabel}
        </Link>
      </Button>
      <Button asChild size="sm" variant="secondary">
        <Link to={secondaryHref} data-testid="confirmed-secondary-cta">
          {secondaryLabel}
        </Link>
      </Button>
    </div>
  );
}

/** What the payer sees for one order: the QR, the account, the exact amount and the exact transfer note, plus which courses an AI order serves. */
export function OrderStatusView({
  order,
  qrSrc,
  qrFailed,
  onDemoConfirm,
  demoConfirmLoading = false,
}: {
  order: OrderView;
  qrSrc: string | null;
  qrFailed: boolean;
  onDemoConfirm?: () => void;
  demoConfirmLoading?: boolean;
}) {
  const { t } = useTranslation('billing');
  const pending = order.status === 'PENDING_PAYMENT';
  const isAi = order.planKind === 'AI';
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 pb-12">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={isAi ? 'violet' : 'sky'}>
            <span aria-hidden="true">{isAi ? '🤖' : '🧾'}</span> {isAi ? `ĐƠN ĐĂNG KÝ GÓI AI (${order.planMonths} THÁNG)` : 'CHI TIẾT ĐƠN HÀNG'}
          </Badge>
          {order.allCourses && <Badge tone="mint">🌟 Toàn bộ khoá học</Badge>}
        </div>
        <h1 className="mt-3 font-sans text-2xl font-black tracking-tight text-ink sm:text-4xl">{t('order.title', { code: order.code })}</h1>
        <p className="mt-3 flex flex-wrap items-center gap-3 text-sm font-semibold text-muted">
          <Badge tone={TONE[order.status] ?? 'neutral'} data-testid="order-status">
            {t(`order.status.${order.status}`)}
          </Badge>
          <span className="font-mono text-base font-black text-primary">{t('order.amount', { amount: money(order.amountVnd) })}</span>
          <span className="text-xs font-bold text-muted">· Thời hạn: {order.planMonths} tháng</span>
        </p>
      </header>

      {/* Explicitly show which courses of the user this AI subscription serves */}
      {isAi && (
        <section
          data-testid="order-ai-served-courses"
          className="card-bento flex flex-col gap-3 rounded-3xl border-2 border-violet/35 bg-violet-bg/20 p-5 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-sans text-base font-black text-ink sm:text-lg">
              📚 Các khoá học của bạn được Gói AI ({order.planMonths} tháng) phục vụ
            </h2>
            <Badge tone="mint">Gắn theo tài khoản User</Badge>
          </div>
          {order.courses.length > 0 ? (
            <div className="grid gap-2.5 sm:grid-cols-2">
              {order.courses.map((c) => (
                <div
                  key={c.id}
                  data-testid="order-served-course-item"
                  className="flex items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2.5"
                >
                  <div className="flex flex-col">
                    <span className="font-sans text-sm font-extrabold text-ink">{c.title ?? c.code}</span>
                    <span className="font-mono text-xs text-muted">{c.code}</span>
                  </div>
                  {c.examCode && <Badge tone={examUiMeta(c.examCode).tone}>{c.examCode}</Badge>}
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs font-semibold text-ink">Áp dụng cho toàn bộ khoá học trên tài khoản của bạn.</p>
          )}
          <p className="text-xs text-muted">
            ✓ Bao gồm chấm chi tiết AI Writing &amp; Speaking trên Phòng thi ảo, Đấu trường Luyện tập 93 dạng bài và tự động phục vụ mọi khoá học bạn đăng ký thêm trong thời hạn Gói AI.
          </p>
        </section>
      )}

      {order.status === 'CONFIRMED' && (
        <div role="status" data-testid="order-confirmed-actions" className="flex flex-col gap-3 rounded-3xl border border-success/40 bg-success-bg p-5">
          <p className="font-semibold text-success">{t('order.confirmed')}</p>
          <ConfirmedActionLinks order={order} />
        </div>
      )}
      {order.status === 'EXPIRED' && <p role="status" className="rounded-2xl border border-line bg-sunken px-4 py-3 font-medium text-muted">{t('order.expired')}</p>}
      {order.status === 'REJECTED' && (
        <div role="status" className="rounded-2xl border border-danger/40 bg-danger-bg px-4 py-3 text-danger">
          <p className="font-extrabold">{t('order.rejected')}</p>
          {/* the administrator's text is data: shown as text only */}
          {order.rejectReason && <p data-testid="reject-reason" className="mt-1 text-sm">{t('order.reason', { reason: order.rejectReason })}</p>}
        </div>
      )}

      {pending && onDemoConfirm && (
        <div
          data-testid="demo-vietqr-sandbox-banner"
          className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-primary/35 bg-surface p-5 shadow-xs"
        >
          <div className="flex flex-col gap-1">
            <span className="text-sm font-extrabold text-ink">⚡ Môi trường Local / Demo — Đối soát VietQR tức thì</span>
            <span className="text-xs text-muted">
              Bấm nút bên cạnh để giả lập ngân hàng xác nhận chuyển khoản VietQR và kích hoạt quyền học / Gói AI ngay lập tức.
            </span>
          </div>
          <Button
            variant="primary"
            size="md"
            data-testid="btn-demo-confirm-order"
            loading={demoConfirmLoading}
            onClick={onDemoConfirm}
          >
            ⚡ Xác nhận đã thanh toán VietQR ngay →
          </Button>
        </div>
      )}

      {pending && !order.payTo && <p role="status" className="rounded-2xl border border-line bg-sunken px-4 py-3 text-sm">{t('order.noAccount')}</p>}
      {pending && order.payTo && (
        <section aria-labelledby="pay-heading" className="card-bento grid gap-6 rounded-3xl p-6 md:grid-cols-[auto_1fr] sm:p-8">
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-line bg-paper p-5">
            <h2 id="pay-heading" className="font-sans text-lg font-black text-ink">
              {t('order.payTitle')}
            </h2>
            {qrSrc && <img src={qrSrc} width={256} height={256} alt={t('order.qrAlt', { code: order.code })} className="rounded-2xl border border-line bg-surface p-2 shadow-xs" />}
            {!qrSrc && !qrFailed && <p role="status" className="text-sm text-muted">{t('order.qrLoading')}</p>}
            {qrFailed && <p role="alert" className="text-sm font-semibold text-danger">{t('order.qrFailed')}</p>}
            <p className="max-w-xs text-center text-xs leading-relaxed text-muted">{t('order.qrHint')}</p>
          </div>
          <div className="flex flex-col gap-3">
            <p className="text-sm font-medium text-muted">{t('order.manualHint')}</p>
            <CopyField label={t('order.bank')} value={order.payTo.bankBin} copyLabel="bank" />
            <CopyField label={t('order.accountNo')} value={order.payTo.accountNo} copyLabel="account" />
            <p className="px-1 text-xs font-bold text-muted">{t('order.accountName', { name: order.payTo.accountName })}</p>
            <CopyField label={t('order.amountLabel')} value={String(order.amountVnd)} copyLabel="amount" />
            <CopyField label={t('order.noteLabel')} value={order.transferNote} copyLabel="note" />
            <p className="px-1 text-xs font-medium text-muted">{t('order.noteHint')}</p>
          </div>
        </section>
      )}
    </div>
  );
}
