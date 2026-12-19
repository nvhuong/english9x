import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '../../design';

/** Card for the sign-in family of pages: one heading, a short description, the form, links underneath. */
export function AuthCard({ title, description, children, footer }: { title: string; description?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <section className="bg-genz-hero-card mx-auto w-full max-w-md rounded-3xl border border-line p-6 shadow-hover sm:p-9">
      <div className="mb-4 flex items-center gap-2.5">
        <span aria-hidden="true" className="bg-genz-brand flex size-9 items-center justify-center rounded-xl text-sm font-black text-on-primary shadow-pop">
          9x
        </span>
        <div>
          <span className="block font-sans text-xs font-black uppercase tracking-wider text-primary">English9x</span>
          <span className="block text-[11px] font-semibold text-muted">Học nhanh • Lên band chất</span>
        </div>
      </div>
      <h1 className="font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">{title}</h1>
      {description && <p className="mt-2 text-sm leading-relaxed text-muted">{description}</p>}
      <div className="mt-6 flex flex-col gap-4">{children}</div>
      {footer && <div className="mt-6 border-t border-line pt-4 text-sm text-muted">{footer}</div>}
    </section>
  );
}

/** Announced message for a failure that belongs to the whole form. */
export function FormAlert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-2xl border border-danger/40 bg-danger-bg px-4 py-2.5 text-sm font-semibold text-danger">
      {children}
    </p>
  );
}

export function FormNotice({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'info' }) {
  return (
    <p role="status" className={cn('rounded-2xl border px-4 py-2.5 text-sm font-medium', tone === 'success' ? 'border-success/40 bg-success-bg text-success' : 'border-line bg-sunken text-ink')}>
      {children}
    </p>
  );
}

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'size'> {
  label: ReactNode;
  error?: ReactNode;
}

/** Labelled checkbox with an announced error (the design system has text inputs only). */
export const CheckboxField = forwardRef<HTMLInputElement, CheckboxProps>(function CheckboxField({ label, error, id, ...rest }, ref) {
  const auto = useId();
  const inputId = id ?? auto;
  const errId = `${inputId}-error`;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-start gap-3">
        <input
          ref={ref}
          id={inputId}
          type="checkbox"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
          className="mt-1 size-5 shrink-0 cursor-pointer accent-primary"
          {...rest}
        />
        <label htmlFor={inputId} className="cursor-pointer text-sm leading-relaxed text-ink">
          {label}
        </label>
      </div>
      {error && (
        <p id={errId} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
});
