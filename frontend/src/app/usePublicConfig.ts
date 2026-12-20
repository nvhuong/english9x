import { useQuery } from '@tanstack/react-query';
import { publicKey } from './stores/context';

export interface PublicRuntimeConfig {
  learningHeartbeatIntervalSeconds?: number;
  examAutosaveIntervalSeconds?: number;
  demoMode?: boolean;
}

export function usePublicConfig() {
  return useQuery({
    queryKey: publicKey('runtime-public-config'),
    queryFn: async (): Promise<PublicRuntimeConfig> => {
      try {
        if (import.meta.env.MODE === 'test' || typeof fetch !== 'function') return { demoMode: false };
        const res = await fetch('/api/config/public');
        if (!res.ok) return { demoMode: false };
        const body = (await res.json()) as PublicRuntimeConfig;
        return { demoMode: Boolean(body?.demoMode), ...body };
      } catch {
        return { demoMode: false };
      }
    },
    staleTime: 5 * 60_000,
    retry: false,
  });
}
