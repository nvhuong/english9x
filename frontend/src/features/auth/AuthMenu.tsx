import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../design';
import { useAuthStore } from '../../app/stores/auth';
import { logout } from './session';

/** Header entry: sign in / sign up links, or the signed-in person's name, orders shortcut, and sign-out button. */
export function AuthMenu() {
  const { t } = useTranslation('auth');
  const navigate = useNavigate();
  const status = useAuthStore((s) => s.status);
  const user = useAuthStore((s) => s.user);
  if (status === 'loading') return null;
  if (status === 'authenticated' && user) {
    const label = user.displayName || user.email;
    const initial = label.trim().charAt(0).toUpperCase() || 'U';
    return (
      <div className="flex flex-wrap items-center justify-between gap-1.5 md:flex-nowrap">
        <Link
          to="/orders"
          title="Đơn hàng & quyền truy cập của tôi"
          className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink no-underline transition-colors hover:border-primary/40 hover:bg-sunken"
        >
          <span aria-hidden="true">🧾</span>
          <span className="md:hidden lg:inline">Đơn của tôi</span>
        </Link>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-sunken py-1 pl-1.5 pr-2.5 text-xs font-semibold text-ink"
          title={user.email}
        >
          <span aria-hidden="true" className="bg-genz-brand flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-on-primary">
            {initial}
          </span>
          <span className="max-w-44 truncate md:max-w-24 lg:max-w-36">{t('nav.signedInAs', { name: label })}</span>
        </span>
        <Button
          size="sm"
          variant="secondary"
          onClick={async () => {
            await logout();
            void navigate('/login', { replace: true });
          }}
        >
          {t('nav.logout')}
        </Button>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-2">
      <Link
        to="/login"
        className="whitespace-nowrap rounded-xl px-3 py-2 text-sm font-bold text-primary no-underline transition-colors hover:bg-sunken"
      >
        {t('nav.login')}
      </Link>
      <Link
        to="/register"
        className="whitespace-nowrap rounded-xl bg-primary px-3.5 py-2 text-sm font-bold text-on-primary no-underline transition-colors hover:bg-primary-hover"
      >
        {t('nav.register')}
      </Link>
    </div>
  );
}
