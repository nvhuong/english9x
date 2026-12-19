import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../design';

type State = 'checking' | 'up' | 'down';

/** Tiny health probe of the Spring app (`/actuator/health`); useful while few backend routes exist. */
export function BackendStatus() {
  const { t } = useTranslation();
  const [state, setState] = useState<State>('checking');
  useEffect(() => {
    let live = true;
    fetch('/actuator/health')
      .then((r) => r.json() as Promise<{ status?: string }>)
      .then((b) => live && setState(b.status === 'UP' ? 'up' : 'down'))
      .catch(() => live && setState('down'));
    return () => {
      live = false;
    };
  }, []);
  return (
    <span
      role="status"
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-bold',
        state === 'up'
          ? 'border-success/30 bg-success-bg text-success'
          : state === 'down'
          ? 'border-danger/30 bg-danger-bg text-danger'
          : 'border-line bg-sunken text-muted',
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'size-2 rounded-full',
          state === 'up' ? 'bg-success' : state === 'down' ? 'bg-danger' : 'bg-warning motion-safe:animate-pulse',
        )}
      />
      {t(`backend.${state}`)}
    </span>
  );
}
