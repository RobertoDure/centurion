import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { Icon } from './Icon';
import type { IconName } from './Icon';

export interface EmptyStateProps {
  icon?: IconName;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}

/** Explains an empty collection and offers the next step when there is one. */
export function EmptyState({
  icon = 'inbox',
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-card border border-dashed border-line-strong bg-surface/70 px-6 py-12 text-center',
        className,
      )}
    >
      <span className="relative grid h-12 w-12 place-items-center">
        <img
          src="/brand/icon-192.png"
          alt=""
          aria-hidden="true"
          width={192}
          height={192}
          className="absolute inset-0 h-12 w-12 rounded-xl opacity-20"
        />
        <Icon name={icon} className="relative h-5 w-5 text-strong" />
      </span>
      <p className="text-sm font-semibold text-strong">{title}</p>
      {description !== undefined && (
        <p className="max-w-md text-sm text-ink-subtle">{description}</p>
      )}
      {action !== undefined && <div className="mt-1">{action}</div>}
    </div>
  );
}
