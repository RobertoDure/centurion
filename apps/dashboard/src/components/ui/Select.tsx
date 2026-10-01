import { useId } from 'react';
import type { ComponentPropsWithRef } from 'react';

import { cn } from '../../lib/cn';

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps extends Omit<ComponentPropsWithRef<'select'>, 'children'> {
  label?: string;
  error?: string;
  options: readonly SelectOption[];
}

export function Select({ label, error, options, id, className, ref, ...rest }: SelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  return (
    <div className="space-y-1.5">
      {label !== undefined && (
        <label htmlFor={selectId} className="block text-sm font-medium text-ink">
          {label}
        </label>
      )}
      <select
        id={selectId}
        ref={ref}
        aria-invalid={error !== undefined || undefined}
        className={cn(
          'block w-full rounded-md border-0 bg-surface px-3 py-2 text-sm text-ink shadow-sm ring-1 ring-inset ring-line-strong transition',
          'focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-600',
          'disabled:cursor-not-allowed disabled:bg-surface-muted disabled:text-ink-subtle',
          error !== undefined && 'ring-danger-500 focus:ring-danger-600',
          className,
        )}
        {...rest}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error !== undefined && (
        <p role="alert" className="text-xs text-danger-700">
          {error}
        </p>
      )}
    </div>
  );
}
