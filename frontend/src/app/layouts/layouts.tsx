import { useTranslation } from 'react-i18next';
import { NavLink, Outlet } from 'react-router-dom';
import { cn } from '../../design';
import { AREA_ROLES, type Area } from '../areas';
import { AppFooter } from '../components/AppFooter';
import { AppHeader, SkipLink } from '../components/AppHeader';
import { VerifyEmailBanner } from '../../features/auth/VerifyEmailBanner';
import { useLearnerOverview } from '../../features/learning/useLearnerOverview';
import { RequireRole } from '../guards/RequireRole';
import { useAreaNav } from '../nav';
import { useContextStore } from '../stores/context';
import { hasRole, useRoleStore } from '../stores/roles';

/** Area-level guard around the page outlet (the chrome stays visible so the user can navigate away). */
function Guarded({ area }: { area: Area }) {
  const roles = AREA_ROLES[area];
  return roles ? (
    <RequireRole role={roles}>
      <Outlet />
    </RequireRole>
  ) : (
    <Outlet />
  );
}

const MOBILE_SHORT_LABEL: Record<string, string> = {
  '/learn': 'Học tập',
  '/courses': 'Khoá học',
  '/practice': 'Luyện bài',
  '/mock-exams': 'Thi thử',
  '/progress': 'Tiến độ',
  '/assignments': 'Lớp học',
  '/checkout': 'Mua gói',
};

const NAV_ICON: Record<string, string> = {
  '/courses': '📚',
  '/practice': '🧩',
  '/mock-exams': '🖥️',
  '/learn': '🚀',
  '/progress': '📈',
  '/results/weakness': '🎯',
  '/assignments': '📝',
  '/schedule': '📅',
  '/checkout': '✨',
  '/orders': '🧾',
  '/join': '🎟️',
  '/invitations': '💌',
  '/notifications': '🔔',
  '/preferences': '🎨',
};

function NavItems({ area, vertical }: { area: Area; vertical?: boolean }) {
  const { t } = useTranslation();
  const all = useAreaNav(area);
  const grants = useRoleStore((s) => s.grants);
  const orgId = useContextStore((s) => s.orgId);
  const overview = useLearnerOverview(area === 'learner');
  const showClassroomInLearner = Boolean(orgId) || Boolean(overview.data?.hasClassroom);
  const items = all.filter((it) => {
    if (it.role && !hasRole(grants, orgId, it.role)) return false;
    if (area === 'learner' && it.to === '/assignments' && !showClassroomInLearner) return false;
    return true;
  });
  if (items.length === 0) return null;
  const isLearnerHorizontal = !vertical && area === 'learner';

  return (
    <nav
      aria-label={t('app.areaNav')}
      className={cn(
        vertical
          ? 'no-scrollbar flex gap-1 overflow-x-auto md:flex-col md:overflow-visible'
          : isLearnerHorizontal
            ? 'no-scrollbar max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-30 max-md:flex max-md:items-stretch max-md:justify-around max-md:border-t max-md:border-line max-md:bg-surface/95 max-md:px-1 max-md:py-1 max-md:backdrop-blur-md md:flex md:flex-nowrap md:items-center md:gap-1.5 md:overflow-x-auto md:rounded-2xl md:border md:border-line md:bg-surface md:p-1.5 md:shadow-xs'
            : 'no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 shadow-xs',
      )}
    >
      {items.map((it) => {
        const icon = NAV_ICON[it.to];
        return (
          <NavLink
            key={it.to}
            to={it.to}
            className={({ isActive }) =>
              cn(
                isLearnerHorizontal
                  ? 'flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[10.5px] font-semibold no-underline transition-colors md:flex-none md:flex-row md:gap-1.5 md:whitespace-nowrap md:px-2.5 md:py-2 md:text-xs md:font-bold lg:px-3.5'
                  : 'inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold no-underline transition-colors',
                isActive
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'text-muted hover:bg-sunken hover:text-ink',
              )
            }
          >
            {icon && <span aria-hidden="true" className={cn(isLearnerHorizontal && 'text-sm md:text-xs')}>{icon}</span>}
            {isLearnerHorizontal && MOBILE_SHORT_LABEL[it.to] ? (
              <>
                <span aria-hidden="true" className="md:hidden">{MOBILE_SHORT_LABEL[it.to]}</span>
                <span className="sr-only md:not-sr-only">{t(it.labelKey, { ns: it.ns ?? 'common' })}</span>
              </>
            ) : (
              <span className={cn(isLearnerHorizontal && 'max-w-full truncate')}>{t(it.labelKey, { ns: it.ns ?? 'common' })}</span>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

/** Learner area: calm minimalist daylight canvas, native bottom tab bar on mobile, single-row top bar on iPad & desktop. */
export function LearnerLayout() {
  return (
    <div className="bg-genz-canvas flex min-h-screen flex-col pb-16 md:pb-0">
      <SkipLink />
      <AppHeader area="learner" />
      <VerifyEmailBanner />
      <div className="mx-auto w-full max-w-6xl px-3.5 md:pt-4 sm:px-4">
        <NavItems area="learner" />
      </div>
      <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-3.5 py-5 outline-none sm:px-4 sm:py-7">
        <Guarded area="learner" />
      </main>
      <AppFooter />
    </div>
  );
}

/** CMS / Organisation / System admin: crisp workspace with horizontal scrollable nav on mobile/tablet and sidebar on desktop. */
export function DenseLayout({ area }: { area: Exclude<Area, 'learner' | 'exam'> }) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-screen flex-col bg-paper text-[0.9375rem]">
      <SkipLink />
      <AppHeader area={area} dense />
      <div className="flex flex-1 flex-col md:flex-row">
        <aside className="border-b border-line bg-surface p-3 md:w-60 md:shrink-0 md:border-b-0 md:border-r lg:w-64">
          <div className="mb-2 hidden items-center gap-2 px-2 md:flex">
            <span aria-hidden="true" className="size-2 rounded-full bg-primary" />
            <p className="text-xs font-extrabold uppercase tracking-wider text-muted">{t(`area.${area}`)}</p>
          </div>
          <NavItems area={area} vertical />
        </aside>
        <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none sm:p-6">
          <Guarded area={area} />
        </main>
      </div>
      <AppFooter />
    </div>
  );
}

export const CmsLayout = () => <DenseLayout area="cms" />;
export const OrgLayout = () => <DenseLayout area="org" />;
export const AdminLayout = () => <DenseLayout area="admin" />;

/** Exam room: full-viewport zero-distraction surface; each exam skin renders its own authentic official top chrome. */
export function ExamLayout() {
  return (
    <div data-surface="exam" className="flex min-h-screen flex-col bg-paper text-ink">
      <SkipLink />
      <main id="main" tabIndex={-1} className="flex flex-1 flex-col outline-none">
        <Guarded area="exam" />
      </main>
    </div>
  );
}
