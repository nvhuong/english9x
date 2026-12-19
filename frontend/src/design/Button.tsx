import { Slot } from '@radix-ui/react-slot';
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from './cn';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Busy: not clickable, announced via aria-busy. */
  loading?: boolean;
  /** Render the child element (e.g. a router <Link>) with button styling. */
  asChild?: boolean;
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary shadow-sm hover:bg-primary-hover hover:shadow-pop',
  accent: 'bg-accent text-on-accent shadow-sm hover:bg-accent-hover hover:shadow-hover',
  secondary: 'bg-surface text-ink border border-edge shadow-xs hover:bg-sunken hover:border-primary',
  ghost: 'bg-transparent text-primary hover:bg-sunken',
  danger: 'bg-danger-bg text-danger border border-danger hover:bg-surface',
};
const sizes: Record<ButtonSize, string> = {
  sm: 'min-h-8 px-3.5 text-sm rounded-lg',
  md: 'min-h-10 px-4.5 text-sm sm:text-base rounded-xl',
  lg: 'min-h-12 px-6 text-base sm:text-lg rounded-2xl',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', loading = false, asChild = false, className, disabled, children, type, ...rest },
  ref,
) {
  const Comp = asChild ? Slot : 'button';
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : (type ?? 'button')}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      aria-disabled={asChild && (disabled || loading) ? true : undefined}
      className={cn(
        'inline-flex cursor-pointer items-center justify-center gap-2 font-bold no-underline transition-all duration-150 active:scale-[0.98]',
        'disabled:cursor-not-allowed disabled:opacity-60 disabled:active:scale-100',
        variants[variant],
        sizes[size],
        className,
      )}
      {...rest}
    >
      {asChild ? (
        children
      ) : (
        <>
          {loading && <span aria-hidden="true" className="size-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />}
          {children}
        </>
      )}
    </Comp>
  );
});
