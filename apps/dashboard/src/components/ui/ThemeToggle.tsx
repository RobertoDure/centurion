import { useTheme } from '../../hooks/useTheme';
import { cn } from '../../lib/cn';
import type { ThemePreference } from '../../lib/theme';
import { Icon } from './Icon';
import type { IconName } from './Icon';

interface ThemeLabels {
  icon: IconName;
  title: string;
  next: ThemePreference;
}

const LABELS: Record<ThemePreference, ThemeLabels> = {
  system: { icon: 'overview', title: 'Theme: system', next: 'light' },
  light: { icon: 'sun', title: 'Theme: light', next: 'dark' },
  dark: { icon: 'moon', title: 'Theme: dark', next: 'system' },
};

export interface ThemeToggleProps {
  className?: string;
}

/**
 * Cycles system -> light -> dark. The accessible name states the current
 * preference and what activating the button does, so the control is usable with
 * a screen reader without having to interpret the icon.
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
  const { preference, cycle } = useTheme();
  const { icon, title, next } = LABELS[preference];

  return (
    <button
      type="button"
      onClick={cycle}
      title={`${title} — switch to ${next}`}
      aria-label={`${title}. Switch to ${next} theme.`}
      className={cn(
        'grid h-8 w-8 shrink-0 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600',
        className,
      )}
    >
      <Icon name={icon} className="h-4.5 w-4.5" />
    </button>
  );
}
