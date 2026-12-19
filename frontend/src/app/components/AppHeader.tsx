import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { cn } from '../../design';
import { AREAS, AREA_PATH, AREA_ROLES, type Area } from '../areas';
import { AuthMenu } from '../../features/auth/AuthMenu';
import { NotificationBell } from '../../features/notifications/NotificationBell';
import { useContextStore } from '../stores/context';
import { ContextSwitcher } from '../ContextSwitcher';
import { hasRole, useRoleStore } from '../stores/roles';
import { LanguageSwitch } from './LanguageSwitch';
import { ThemeSwitch } from './ThemeSwitch';

export function SkipLink() {
  const { t } = useTranslation();
  return (
    <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-on-primary">
      {t('app.skipToContent')}
    </a>
  );
}

/** Areas the signed-in user may enter (learner is open to all; the others need a role). */
function useVisibleAreas(): Area[] {
  const grants = useRoleStore((s) => s.grants);
  const orgId = useContextStore((s) => s.orgId);
  return AREAS.filter((a) => a !== 'exam' && (AREA_ROLES[a] === undefined || hasRole(grants, orgId, AREA_ROLES[a]!)));
}

export function AppHeader({ area, dense }: { area: Area; dense?: boolean }) {
  const { t } = useTranslation();
  const areas = useVisibleAreas();
  const location = useLocation();
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const mobileOpen = menuOpenPath === location.pathname;

  return (
    <header className={cn('sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur-md transition-colors', dense && 'bg-surface')}>
      <div className={cn('mx-auto flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5 px-3.5 py-2.5 sm:px-4', dense ? 'max-w-none' : 'max-w-6xl')}>
        <div className="flex min-w-0 items-center gap-3">
          <Link to="/" className="group flex shrink-0 items-center gap-2 font-sans text-lg font-black tracking-tight text-ink no-underline sm:text-xl">
            <span
              aria-hidden="true"
              className="bg-genz-brand flex size-8 items-center justify-center rounded-lg text-xs font-black text-on-primary sm:size-9 sm:rounded-xl sm:text-sm"
            >
              9x
            </span>
            <span className="tracking-tight text-ink transition-colors group-hover:text-primary">{t('app.name')}</span>
          </Link>

          {areas.length > 1 && (
            <nav aria-label={t('app.mainNav')} className="no-scrollbar hidden items-center gap-1 overflow-x-auto rounded-xl border border-line bg-sunken p-1 md:flex">
              {areas.map((a) => (
                <NavLink
                  key={a}
                  to={AREA_PATH[a]}
                  end={a === 'learner'}
                  className={({ isActive }) =>
                    cn(
                      'whitespace-nowrap rounded-lg px-3 py-1 text-xs font-bold no-underline transition-colors lg:text-sm',
                      isActive || a === area
                        ? 'bg-primary text-on-primary'
                        : 'text-muted hover:bg-surface hover:text-ink',
                    )
                  }
                  aria-current={a === area ? 'page' : undefined}
                >
                  {t(`area.${a}`)}
                </NavLink>
              ))}
            </nav>
          )}
        </div>

        {/* Mobile compact top-right actions (< md) */}
        <div className="ml-auto flex items-center gap-1.5 md:hidden">
          <NotificationBell />
          <button
            type="button"
            data-testid="mobile-menu-toggle"
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Đóng menu tài khoản' : 'Mở menu tài khoản & cài đặt'}
            onClick={() => setMenuOpenPath((cur) => (cur === location.pathname ? null : location.pathname))}
            className="inline-flex min-h-9 min-w-9 cursor-pointer items-center justify-center rounded-xl border border-line bg-sunken px-2.5 text-sm font-bold text-ink transition-colors hover:bg-paper"
          >
            <span aria-hidden="true">{mobileOpen ? '✕' : '☰'}</span>
          </button>
        </div>

        {/* Unified Controls: Drawer on Mobile (< md), Single-Row Inline Bar on iPad & Desktop (md+) */}
        <div
          className={cn(
            'w-full flex-col gap-3 border-t border-line pt-3 md:ml-auto md:flex md:w-auto md:flex-row md:flex-nowrap md:items-center md:gap-2 md:border-t-0 md:pt-0 lg:gap-2.5',
            mobileOpen ? 'flex' : 'hidden',
          )}
        >
          {areas.length > 1 && (
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-line bg-sunken p-1 md:hidden">
              {areas.map((a) => (
                <NavLink
                  key={a}
                  to={AREA_PATH[a]}
                  end={a === 'learner'}
                  className={({ isActive }) =>
                    cn(
                      'rounded-lg px-3 py-1.5 text-xs font-bold no-underline',
                      isActive || a === area ? 'bg-primary text-on-primary' : 'text-muted',
                    )
                  }
                >
                  {t(`area.${a}`)}
                </NavLink>
              ))}
            </div>
          )}

          <div className="hidden md:block">
            <NotificationBell />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 md:flex-nowrap md:justify-end">
            <ContextSwitcher />
            <div className="flex items-center gap-1.5">
              <LanguageSwitch />
              <ThemeSwitch />
            </div>
          </div>
          <AuthMenu />
        </div>
      </div>
    </header>
  );
}
