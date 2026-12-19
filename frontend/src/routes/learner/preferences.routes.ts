import { defineRoutes } from '../../app/routeTypes';

/** Real route file for the learner area; also the proof that `src/routes/<area>/*.routes.ts` is loaded without editing the router. */
export default defineRoutes([
  {
    path: 'preferences',
    lazy: async () => ({ Component: (await import('../../app/pages/PreferencesPage')).default }),
  },
]);
