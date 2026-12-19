import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiProblemError } from '../../api/problem';
import { useApi } from '../../api/useApi';
import { useAuthStore } from '../../app/stores/auth';
import { ctxKey, useContextStore, useCtxKey } from '../../app/stores/context';
import type { AttemptHistoryItem, AttemptResult, Weakness } from './types';

/** The result of one attempt. Polls while SCORING or while AI grading is actively running after unlock. */
export function useAttemptResult(attemptId: string) {
  const api = useApi();
  return useQuery({
    queryKey: useCtxKey('results', 'attempt', attemptId),
    retry: (count, err) => !(err instanceof ApiProblemError) && count < 2,
    refetchInterval: (q) => {
      const d = q.state.data;
      if (!d) return false;
      if (d.state === 'SCORING') return 4000;
      const hasPendingProductive = d.skills.some((s) => s.label === 'PENDING' && (s.skill === 'WRITING' || s.skill === 'SPEAKING'));
      if (hasPendingProductive && d.hasActiveAi && d.aiStatus !== 'AI_FAILED' && d.aiStatus !== 'AI_LOCKED') {
        return 4000;
      }
      return false;
    },
    queryFn: async () => (await api.GET('/api/results/attempts/{id}', { params: { path: { id: attemptId } } })).data as unknown as AttemptResult,
  });
}

/** My submitted exam attempt history across all 6 exams. */
export function useMyAttemptHistory(exam: string, enabled = true) {
  const authStatus = useAuthStore((s) => s.status);
  return useQuery({
    queryKey: useCtxKey('results', 'history', exam),
    enabled: enabled && authStatus === 'authenticated',
    retry: false,
    queryFn: async (): Promise<AttemptHistoryItem[]> => {
      const token = useAuthStore.getState().accessToken;
      const qs = exam ? `?exam=${encodeURIComponent(exam)}` : '';
      const res = await fetch(`/api/results/attempts${qs}`, {
        headers: {
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) return [];
      return (await res.json()) as AttemptHistoryItem[];
    },
  });
}

/** Trigger AI grading on a submitted attempt after activating a user-scoped AI package. */
export function useUnlockAi(attemptId: string) {
  const qc = useQueryClient();
  const ctx = useContextStore((s) => s.orgId);
  return useMutation({
    mutationFn: async () => {
      const token = useAuthStore.getState().accessToken;
      const res = await fetch('/api/results/unlock-ai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ attemptId }),
      });
      if (!res.ok) {
        throw new Error(`Failed to unlock AI grading (${res.status})`);
      }
      return (await res.json()) as { attemptId: string; queued: boolean; message: string };
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ctxKey(ctx, 'results', 'attempt', attemptId) });
    },
  });
}

/** The share of right answers per question type over my scored attempts, and the method lessons to open. */
export function useWeakness(exam: string) {
  const api = useApi();
  return useQuery({
    queryKey: useCtxKey('results', 'weakness', exam),
    retry: false,
    queryFn: async () => (await api.GET('/api/results/weakness', { params: { query: exam ? { exam } : {} } })).data as unknown as Weakness,
  });
}
