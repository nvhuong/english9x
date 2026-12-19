import * as RadixSelect from '@radix-ui/react-select';
import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from './cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  label: ReactNode;
  options: readonly SelectOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  error?: ReactNode;
  disabled?: boolean;
  name?: string;
  className?: string;
}

/** Accessible listbox select (Radix): keyboard type-ahead, arrows, Home/End, Escape. */
export function Select({ label, options, placeholder, error, className, ...rest }: SelectProps) {
  const { t } = useTranslation();
  const id = useId();
  const errId = `${id}-error`;
  const isControlled = 'value' in rest;
  const selected = options.find((o) => o.value === (rest.value ?? rest.defaultValue));
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <span id={`${id}-label`} className="text-sm font-semibold text-ink">
        {label}
      </span>
      <RadixSelect.Root {...rest} value={isControlled ? (rest.value ?? '') : undefined}>
        <RadixSelect.Trigger
          id={id}
          aria-labelledby={`${id}-label`}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
          className={cn(
            'inline-flex min-h-11 items-center justify-between gap-2 rounded-xl border bg-surface px-3.5 text-base text-ink shadow-xs transition-colors',
            error ? 'border-danger' : 'border-edge hover:border-primary',
            'data-[placeholder]:text-muted disabled:cursor-not-allowed disabled:opacity-60',
          )}
        >
          <RadixSelect.Value placeholder={placeholder ?? t('common.selectPlaceholder')}>
            {selected?.label}
          </RadixSelect.Value>
          <RadixSelect.Icon aria-hidden="true" className="text-muted">▾</RadixSelect.Icon>
        </RadixSelect.Trigger>
        <RadixSelect.Portal>
          <RadixSelect.Content position="popper" sideOffset={6} className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-surface text-ink shadow-hover">
            <RadixSelect.Viewport className="max-h-[min(24rem,var(--radix-select-content-available-height))] p-1.5">
              {options.map((o) => (
                <RadixSelect.Item
                  key={o.value}
                  value={o.value}
                  disabled={o.disabled}
                  className="flex min-h-9 cursor-pointer items-center rounded-lg px-3 text-sm font-medium data-[disabled]:opacity-50 data-[highlighted]:bg-primary data-[highlighted]:text-on-primary"
                >
                  <RadixSelect.ItemText>{o.label}</RadixSelect.ItemText>
                </RadixSelect.Item>
              ))}
            </RadixSelect.Viewport>
          </RadixSelect.Content>
        </RadixSelect.Portal>
      </RadixSelect.Root>
      {error && (
        <p id={errId} role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
