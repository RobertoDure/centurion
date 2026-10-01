import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { Icon } from './Icon';
import type { IconName } from './Icon';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';

const TONES: Record<AlertTone, { panel: string; icon: IconName; iconClass: string }> = {
  info: {
    panel: 'border-info-200 bg-info-50 text-info-900',
    icon: 'info',
    iconClass: 'text-info-700',
  },
  success: {
    panel: 'border-success-200 bg-success-50 text-success-900',
    icon: 'check',
    iconClass: 'text-success-700',
  },
  warning: {
    panel: 'border-warning-200 bg-warning-50 text-warning-900',
    icon: 'alertTriangle',
    iconClass: 'text-warning-700',
  },
  danger: {
    panel: 'border-danger-200 bg-danger-50 text-danger-900',
    icon: 'alertCircle',
    iconClass: 'text-danger-700',
  },
};

export interface AlertProps {
  tone?: AlertTone;
  title: ReactNode;
  children?: ReactNode;
  testId?: string;
  className?: string;
}

/** Inline status banner for form, readiness and connection problems. */
export function Alert({ tone = 'info', title, children, testId, className }: AlertProps) {
  const style = TONES[tone];
  return (
    <div
      role="alert"
      data-testid={testId}
      className={cn('flex items-start gap-3 rounded-card border px-4 py-3', style.panel, className)}
    >
      <Icon name={style.icon} className={cn('mt-0.5 h-4.5 w-4.5 shrink-0', style.iconClass)} />
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {children !== undefined && <div className="mt-0.5 text-sm opacity-90">{children}</div>}
      </div>
    </div>
  );
}
