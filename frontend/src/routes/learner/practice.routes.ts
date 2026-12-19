import { defineRoutes } from '../../app/routeTypes';

/** Public & learner Practice Exercise Bank (/practice) and Virtual Exam Hall (/mock-exams) backed by PostgreSQL. */
export default defineRoutes([
  {
    path: 'practice',
    nav: { labelKey: 'nav.practice', ns: 'practice', order: 25 },
    lazy: async () => ({ Component: (await import('../../features/practice/PracticeArenaPage')).default }),
  },
  {
    path: 'mock-exams',
    nav: { labelKey: 'nav.mockExams', ns: 'practice', order: 26 },
    lazy: async () => ({ Component: (await import('../../features/practice/VirtualExamHallPage')).default }),
  },
]);
