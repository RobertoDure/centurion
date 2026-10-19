import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';

export type BadgeVariant = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-surface-muted text-ink-muted ring-line',
  success: 'bg-success-50 text-success-700 ring-success-200',
  warning: 'bg-warning-50 text-warning-800 ring-warning-200',
  danger: 'bg-danger-50 text-danger-700 ring-danger-200',
  info: 'bg-brand-50 text-brand-800 ring-brand-200',
};

const DOT_VARIANTS: Record<BadgeVariant, string> = {
  neutral: 'bg-ink-subtle',
  success: 'bg-success-500',
  warning: 'bg-warning-500',
  danger: 'bg-danger-600',
  info: 'bg-brand-500',
};

export interface BadgeProps {
  variant?: BadgeVariant;
  title?: string;
  /** Renders a leading status dot for scannable state. */
  dot?: boolean;
  children: ReactNode;
  className?: string;
}

export function Badge({
  variant = 'neutral',
  title,
  dot = false,
  children,
  className,
}: BadgeProps) {
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
        VARIANTS[variant],
        className,
      )}
    >
      {dot && <span className={cn('h-1.5 w-1.5 rounded-full', DOT_VARIANTS[variant])} />}
      {children}
    </span>
  );
}
