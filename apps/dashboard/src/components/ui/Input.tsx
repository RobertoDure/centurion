import { useId } from 'react';
import type { ComponentPropsWithRef } from 'react';

import { cn } from '../../lib/cn';

export interface InputProps extends ComponentPropsWithRef<'input'> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className, ref, ...rest }: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const describedBy =
    error !== undefined ? `${inputId}-error` : hint !== undefined ? `${inputId}-hint` : undefined;
  return (
    <div className="space-y-1.5">
      {label !== undefined && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <input
        id={inputId}
        ref={ref}
        aria-invalid={error !== undefined || undefined}
        aria-describedby={describedBy}
        className={cn(
          'block w-full rounded-md border-0 bg-surface px-3 py-2 text-sm text-ink shadow-sm ring-1 ring-inset ring-line-strong transition',
          'placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-600',
          'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle',
          error !== undefined && 'ring-danger-500 focus:ring-danger-600',
          className,
        )}
        {...rest}
      />
      {hint !== undefined && (
        <p id={`${inputId}-hint`} className="text-xs text-ink-subtle">
          {hint}
        </p>
      )}
      {error !== undefined && (
        <p id={`${inputId}-error`} role="alert" className="text-xs text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
