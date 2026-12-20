import { defineRoutes } from '../../app/routeTypes';

/** SYS_ADMIN: the queue of orders to confirm or reject, and the account that receives the money (F40). The server checks the role again. */
export default defineRoutes([
  {
    path: 'plans',
    role: 'SYS_ADMIN',
    nav: { labelKey: 'nav.plansAndRules', ns: 'billing', order: 59 },
    lazy: async () => ({ Component: (await import('../../features/admin/PlansAndRulesPage')).default }),
  },
  {
    path: 'orders',
    role: 'SYS_ADMIN',
    nav: { labelKey: 'nav.orders', ns: 'billing', order: 60 },
    lazy: async () => ({ Component: (await import('../../features/admin/PendingOrdersPage')).default }),
  },
  {
    path: 'payment-account',
    role: 'SYS_ADMIN',
    nav: { labelKey: 'nav.paymentAccount', ns: 'billing', order: 61 },
    lazy: async () => ({ Component: (await import('../../features/admin/PaymentAccountPage')).default }),
  },
  {
    path: 'org-licenses',
    role: 'SYS_ADMIN',
    nav: { labelKey: 'nav.orgLicenses', ns: 'billing', order: 62 },
    lazy: async () => ({ Component: (await import('../../features/admin/OrgLicensesPage')).default }),
  },
  {
    path: 'exam-import',
    role: 'SYS_ADMIN',
    nav: { labelKey: 'nav.examPackImport', ns: 'billing', order: 63 },
    lazy: async () => ({ Component: (await import('../../features/cms/import/ExamPackImportPage')).default }),
  },
]);
