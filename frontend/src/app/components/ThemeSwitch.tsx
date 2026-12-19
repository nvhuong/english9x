import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cn, getThemeMode, setThemeMode, type ThemeMode } from '../../design';

const MODES: Array<{ mode: ThemeMode; icon: string }> = [
  { mode: 'light', icon: '☀' },
  { mode: 'dark', icon: '☾' },
  { mode: 'system', icon: '◐' },
];

/** light / dark / system toggle; saved in this browser. */
export function ThemeSwitch({ className }: { className?: string }) {
  const { t } = useTranslation();
  const [current, setCurrent] = useState<ThemeMode>(getThemeMode);
  return (
    <div role="group" aria-label={t('theme.label')} className={cn('inline-flex items-center gap-0.5 rounded-xl border border-line bg-sunken p-0.5', className)}>
      {MODES.map(({ mode, icon }) => (
        <button
          key={mode}
          type="button"
          aria-pressed={current === mode}
          onClick={() => {
            setThemeMode(mode);
            setCurrent(mode);
          }}
          className={cn(
            'min-h-8 min-w-8 cursor-pointer rounded-lg px-2 text-sm font-bold transition-all duration-150',
            current === mode ? 'bg-primary text-on-primary shadow-xs' : 'bg-transparent text-ink hover:bg-surface',
          )}
        >
          <span aria-hidden="true">{icon}</span>
          <span className="sr-only">{t(`theme.${mode}`)}</span>
        </button>
      ))}
    </div>
  );
}
