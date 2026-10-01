import { useId } from 'react';
import type { ComponentPropsWithRef } from 'react';

import { cn } from '../../lib/cn';

export interface CheckboxProps extends Omit<ComponentPropsWithRef<'input'>, 'type'> {
  label: string;
  description?: string;
}

export function Checkbox({ label, description, id, className, ref, ...rest }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <label
      htmlFor={inputId}
      className={cn(
        'group flex items-start gap-2.5 text-sm text-ink-muted',
        rest.disabled === true ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
        className,
      )}
    >
      <input
        id={inputId}
        ref={ref}
        type="checkbox"
        className="mt-0.5 h-4 w-4 shrink-0 rounded border-line-strong text-brand-600 accent-brand-600 focus:ring-2 focus:ring-brand-600 focus:ring-offset-1 disabled:cursor-not-allowed"
        {...rest}
      />
      <span>
        <span className="font-medium text-ink group-hover:text-ink">{label}</span>
        {description !== undefined && (
          <span className="block text-xs text-ink-subtle">{description}</span>
        )}
      </span>
    </label>
  );
}
