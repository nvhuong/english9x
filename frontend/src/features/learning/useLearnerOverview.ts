import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../../app/stores/auth';
import { ctxKey, useContextStore } from '../../app/stores/context';

export interface NextStudyAction {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  examCode: string;
  itemId: string;
  refId: string | null;
  kind: 'LESSON' | 'CHAPTER_TEST' | 'MOCK_TEST' | string;
  itemTitle: string;
  chapterTitle: string;
}

export interface OverviewCourse {
  courseId: string;
  courseCode: string;
  title: string;
  examCode: string;
  validUntil: string;
  daysLeft: number;
  remainingMonths: number;
  completedItems: number;
  totalItems: number;
  progressPercent: number;
  nextItemId: string | null;
  nextItemRefId: string | null;
  nextItemKind: string | null;
  nextItemTitle: string | null;
}

export interface LearnerOverview {
  streakDays: number;
  todayMinutes: number;
  hasClassroom: boolean;
  pendingOrderCode: string | null;
  nextAction: NextStudyAction | null;
  courses: OverviewCourse[];
}

export function studyItemHref(kind: string | null | undefined, itemId: string | null | undefined, refId?: string | null): string | null {
  if (!itemId) return null;
  if (kind === 'MOCK_TEST' && refId) return `/exam/start/${refId}`;
  if (kind === 'CHAPTER_TEST') return `/learn/chapter-tests/${itemId}`;
  return `/learn/lessons/${itemId}`;
}

export function useLearnerOverview(enabled = true) {
  const status = useAuthStore((s) => s.status);
  const accessToken = useAuthStore((s) => s.accessToken);
  const orgId = useContextStore((s) => s.orgId);

  return useQuery({
    queryKey: ctxKey(orgId, 'learning', 'overview'),
    enabled: enabled && status === 'authenticated' && Boolean(accessToken),
    staleTime: 0,
    refetchOnMount: 'always',
    queryFn: async (): Promise<LearnerOverview> => {
      const headers: Record<string, string> = {};
      if (accessToken) headers.Authorization = `Bearer ${accessToken}`;
      if (orgId) headers['X-Org-Id'] = orgId;
      const res = await fetch('/api/learning/overview', { headers });
      if (!res.ok) throw new Error(`overview ${res.status}`);
      return (await res.json()) as LearnerOverview;
    },
  });
}
