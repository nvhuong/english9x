import type { ReactNode } from 'react';
import { cn } from './cn';

export interface EmptyStateProps {
  title: string;
  description?: string;
  /** Decorative icon/illustration (hidden from assistive technology). */
  icon?: ReactNode;
  /** Call to action. */
  action?: ReactNode;
  /** Heading level to keep the page outline valid. Default 2. */
  headingLevel?: 1 | 2 | 3;
  /** Announce as an alert (e.g. access denied). */
  alert?: boolean;
  className?: string;
}

export function EmptyState({ title, description, icon, action, headingLevel = 2, alert, className }: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <section role={alert ? 'alert' : undefined} className={cn('mx-auto flex max-w-xl flex-col items-center gap-3.5 rounded-3xl border border-line bg-surface px-6 py-12 text-center shadow-card', className)}>
      {icon && (
        <div aria-hidden="true" className="flex size-16 items-center justify-center rounded-2xl bg-sunken text-4xl shadow-xs">
          {icon}
        </div>
      )}
      <Heading className="font-sans text-2xl font-black tracking-tight text-ink">{title}</Heading>
      {description && <p className="max-w-md text-sm leading-relaxed text-muted sm:text-base">{description}</p>}
      {action && <div className="mt-2">{action}</div>}
    </section>
  );
}
