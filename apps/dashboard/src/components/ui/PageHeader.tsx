import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';

export interface PageHeaderProps {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

/**
 * Consistent page title block: heading, supporting copy and primary actions.
 * The gradient rule under the heading carries the identity mark's palette.
 */
export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-wrap items-start justify-between gap-4', className)}>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="bg-brand-gradient h-5 w-1 rounded-full" />
          <h1 className="text-2xl font-semibold tracking-tight text-strong">{title}</h1>
        </div>
        <div aria-hidden="true" className="mt-2 h-px w-full max-w-xl bg-line" />
        {description !== undefined && (
          <p className="mt-2 max-w-3xl text-sm text-ink-subtle">{description}</p>
        )}
      </div>
      {actions !== undefined && (
        <div className="flex flex-wrap items-center gap-2 pt-1">{actions}</div>
      )}
    </div>
  );
}
