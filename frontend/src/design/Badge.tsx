import type { HTMLAttributes } from 'react';
import { cn } from './cn';

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger' | 'accent' | 'violet' | 'mint' | 'sky' | 'peach' | 'lime';

/**
 * Calm Minimalist Badge Tones:
 * - Only semantic states (success/mint, warning, danger) and soft primary (info/violet) carry hue.
 * - All decorative category tags (neutral, sky, peach, lime, accent) use clean monochrome slate so pages never look like a rainbow.
 */
const tones: Record<BadgeTone, string> = {
  neutral: 'bg-sunken text-ink border-line',
  sky: 'bg-sunken text-ink border-line',
  peach: 'bg-sunken text-ink border-line',
  lime: 'bg-sunken text-ink border-line',
  accent: 'bg-sunken text-ink border-line',
  info: 'bg-info-bg text-info border-info/25',
  violet: 'bg-info-bg text-info border-info/25',
  success: 'bg-success-bg text-success border-success/25',
  mint: 'bg-success-bg text-success border-success/25',
  warning: 'bg-warning-bg text-warning border-warning/30',
  danger: 'bg-danger-bg text-danger border-danger/30',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

/** Status label. Meaning is carried by the text, never by colour alone. */
export function Badge({ tone = 'neutral', className, ...rest }: BadgeProps) {
  return <span className={cn('inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight', tones[tone], className)} {...rest} />;
}
