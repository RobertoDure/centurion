import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { Icon } from './Icon';
import type { IconName } from './Icon';

/**
 * A bordered, softly raised surface — the base container for content blocks.
 * Set `accent` to hang the Centurion gradient off the top edge.
 */
export function Card({
  className,
  accent = false,
  children,
}: {
  className?: string;
  accent?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-card border border-line bg-surface shadow-card',
        className,
      )}
    >
      {accent && <div aria-hidden="true" className="bg-brand-gradient h-1 w-full" />}
      {children}
    </div>
  );
}

export interface CardHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  icon?: IconName;
  className?: string;
}

export function CardHeader({ title, description, action, icon, className }: CardHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3',
        className,
      )}
    >
      <div className="flex min-w-0 items-start gap-2.5">
        {icon !== undefined && (
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
            <Icon name={icon} className="h-4 w-4" />
          </span>
        )}
        <div className="min-w-0">
          <h2 className="text-sm font-semibold text-strong">{title}</h2>
          {description !== undefined && (
            <p className="mt-0.5 text-xs text-ink-subtle">{description}</p>
          )}
        </div>
      </div>
      {action !== undefined && <div className="flex items-center gap-2">{action}</div>}
    </div>
  );
}

export function CardBody({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('px-4 py-4', className)}>{children}</div>;
}

export function CardFooter({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-subtle px-4 py-3',
        className,
      )}
    >
      {children}
    </div>
  );
}

export type StatTone = 'default' | 'brand' | 'success' | 'danger' | 'warning';

const STAT_TONES: Record<StatTone, string> = {
  default: 'border-line',
  brand: 'border-brand-200',
  success: 'border-success-200',
  danger: 'border-danger-200',
  warning: 'border-warning-200',
};

const STAT_ICON_TONES: Record<StatTone, string> = {
  default: 'bg-surface-muted text-ink-muted',
  brand: 'bg-brand-50 text-brand-700',
  success: 'bg-success-50 text-success-700',
  danger: 'bg-danger-50 text-danger-700',
  warning: 'bg-warning-50 text-warning-700',
};

const STAT_BARS: Record<StatTone, string> = {
  default: 'bg-line-strong',
  brand: 'bg-brand-gradient',
  success: 'bg-success-500',
  danger: 'bg-danger-500',
  warning: 'bg-warning-500',
};

/** A compact KPI tile: label, optional icon and an arbitrary value slot. */
export function StatCard({
  label,
  icon,
  tone = 'default',
  children,
  className,
}: {
  label: string;
  icon?: IconName;
  tone?: StatTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-card border bg-surface p-4 shadow-card',
        STAT_TONES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className={cn('absolute inset-x-0 top-0 h-0.5', STAT_BARS[tone])} />
      <div className="flex items-center gap-2">
        {icon !== undefined && (
          <span className={cn('grid h-6 w-6 place-items-center rounded-md', STAT_ICON_TONES[tone])}>
            <Icon name={icon} className="h-3.5 w-3.5" />
          </span>
        )}
        <p className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">{label}</p>
      </div>
      <div className="mt-2">{children}</div>
    </div>
  );
}
