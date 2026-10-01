import { useId } from 'react';
import type { ComponentPropsWithRef } from 'react';

import { cn } from '../../lib/cn';

export interface TextareaProps extends ComponentPropsWithRef<'textarea'> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Textarea({
  label,
  error,
  hint,
  id,
  className,
  rows = 3,
  ref,
  ...rest
}: TextareaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <div className="space-y-1.5">
      {label !== undefined && (
        <label htmlFor={inputId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <textarea
        id={inputId}
        ref={ref}
        rows={rows}
        aria-invalid={error !== undefined || undefined}
        className={cn(
          'block w-full rounded-md border-0 bg-surface px-3 py-2 font-mono text-xs text-ink shadow-sm ring-1 ring-inset ring-line-strong transition',
          'placeholder:text-ink-subtle focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-600',
          'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle',
          error !== undefined && 'ring-danger-500 focus:ring-danger-600',
          className,
        )}
        {...rest}
      />
      {hint !== undefined && <p className="text-xs text-ink-subtle">{hint}</p>}
      {error !== undefined && (
        <p role="alert" className="text-xs text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
