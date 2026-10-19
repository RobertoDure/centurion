import type { ReactNode } from 'react';

import { cn } from '../../lib/cn';
import { Icon } from '../../components/ui/Icon';
import type { IconName } from '../../components/ui/Icon';

/**
 * Small presentational kit shared by the landing page sections. Everything is
 * semantic, keyboard reachable and built from the same design tokens as the
 * dashboard, so the marketing surface and the product cannot drift apart.
 */

export function Container({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('mx-auto w-full max-w-6xl px-5 sm:px-8', className)}>{children}</div>;
}

export interface SectionProps {
  id: string;
  eyebrow?: string;
  title?: ReactNode;
  lead?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Navy surfaces are used for the hero and the closing call to action. */
  tone?: 'light' | 'navy';
}

export function Section({
  id,
  eyebrow,
  title,
  lead,
  children,
  className,
  tone = 'light',
}: SectionProps) {
  const headingId = `${id}-heading`;
  return (
    <section
      id={id}
      aria-labelledby={title === undefined ? undefined : headingId}
      className={cn(
        'scroll-mt-20 py-16 sm:py-20',
        tone === 'navy' ? 'on-navy bg-navy-900' : 'text-ink',
        className,
      )}
    >
      <Container>
        {title !== undefined && (
          <header className="max-w-3xl">
            {eyebrow !== undefined && <Eyebrow tone={tone}>{eyebrow}</Eyebrow>}
            <h2
              id={headingId}
              className={cn(
                'mt-3 text-balance text-2xl font-semibold tracking-tight sm:text-3xl',
                tone === 'navy' ? 'text-white' : 'text-strong',
              )}
            >
              {title}
            </h2>
            {lead !== undefined && (
              <p
                className={cn(
                  'mt-3 text-pretty text-base leading-relaxed',
                  tone === 'navy' ? 'text-on-navy' : 'text-ink-muted',
                )}
              >
                {lead}
              </p>
            )}
          </header>
        )}
        <div className="mt-8">{children}</div>
      </Container>
    </section>
  );
}

export function Eyebrow({
  children,
  tone = 'light',
}: {
  children: ReactNode;
  tone?: 'light' | 'navy';
}) {
  return (
    <p
      className={cn(
        'flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]',
        tone === 'navy' ? 'text-brand-200' : 'text-brand-700',
      )}
    >
      <span aria-hidden="true" className="bg-brand-gradient h-1 w-6 rounded-full" />
      {children}
    </p>
  );
}

export function SurfaceCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'min-w-0 rounded-card border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-raised',
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A feature card: icon, heading, copy and an optional detail line. */
export function FeatureCard({
  icon,
  title,
  children,
  detail,
}: {
  icon: IconName;
  title: string;
  children: ReactNode;
  detail?: string;
}) {
  return (
    <SurfaceCard className="flex h-full min-w-0 flex-col">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
        <Icon name={icon} className="h-4.5 w-4.5" />
      </span>
      <h3 className="mt-3.5 text-sm font-semibold text-strong">{title}</h3>
      <p className="mt-1.5 flex-1 text-sm leading-relaxed text-ink-muted">{children}</p>
      {detail !== undefined && (
        <p className="mt-3 border-t border-line pt-2.5 font-mono text-[11px] text-ink-subtle">
          {detail}
        </p>
      )}
    </SurfaceCard>
  );
}

/** Monospace chip used for env vars, endpoints and token names. */
export function Code({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <code
      className={cn(
        'rounded border border-line bg-surface-muted px-1.5 py-0.5 font-mono text-[0.8em] text-strong',
        className,
      )}
    >
      {children}
    </code>
  );
}
