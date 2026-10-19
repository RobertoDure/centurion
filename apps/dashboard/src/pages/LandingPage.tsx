import { Link } from 'react-router-dom';

import { Icon } from '../components/ui/Icon';
import { Container, Eyebrow } from '../features/landing/kit';
import {
  ApiSection,
  ClosingSection,
  DashboardSection,
  FeaturesSection,
  HighlightsStrip,
  PipelineSection,
  PrimitivesSection,
} from '../features/landing/sections';

const DASHBOARD_HREF = '/dashboard';

const TOPICS = [
  { name: 'logs.raw', detail: 'producers in' },
  { name: 'logs.flags', detail: 'actions out' },
  { name: 'logs.dlq', detail: 'rejects' },
];

const JUDGMENTS = [
  { label: 'TRIGGERED', type: 'flag' as const },
  { label: 'CLEAN', type: 'clean' as const },
  { label: 'UNCERTAIN', type: 'review' as const },
];

function HeroDiagram() {
  return (
    <div
      aria-hidden="true"
      className="relative rounded-card border border-white/10 bg-navy-950/60 p-5 shadow-pop"
    >
      <div className="flex flex-wrap gap-2">
        {TOPICS.map((topic) => (
          <span
            key={topic.name}
            className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5"
          >
            <span className="font-mono text-[11px] text-brand-200">{topic.name}</span>
            <span className="text-[11px] text-on-navy-muted">{topic.detail}</span>
          </span>
        ))}
      </div>

      <ol className="mt-4 space-y-2">
        {[
          { label: 'logs.raw', meta: 'consume', step: 1 },
          { label: 'scope filter — in code', meta: 'no model call', step: 2 },
          { label: 'Jev questions, batched', meta: 'jev-1.13.0', step: 3 },
          { label: 'verdicts + outbox', meta: 'one transaction', step: 4 },
        ].map((row) => (
          <li
            key={row.label}
            className="flex items-baseline justify-between gap-4 rounded-md border border-white/10 bg-white/[0.04] px-3 py-2"
          >
            <span className="flex min-w-0 items-baseline gap-2">
              <span className="font-mono text-[10px] text-brand-300">{row.step}</span>
              <span className="truncate font-mono text-[11px] text-on-navy-strong">
                {row.label}
              </span>
            </span>
            <span className="shrink-0 font-mono text-[10px] uppercase tracking-wide text-on-navy-muted">
              {row.meta}
            </span>
          </li>
        ))}
      </ol>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
        {JUDGMENTS.map((judgment) => (
          <span
            key={judgment.label}
            className={
              'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold ' +
              (judgment.type === 'flag'
                ? 'bg-danger-500/15 text-danger-100 ring-1 ring-inset ring-danger-400/40'
                : judgment.type === 'review'
                  ? 'bg-warning-500/15 text-warning-100 ring-1 ring-inset ring-warning-400/40'
                  : 'bg-success-500/15 text-success-100 ring-1 ring-inset ring-success-400/40')
            }
          >
            {judgment.label}
          </span>
        ))}
        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 font-mono text-[10px] text-on-navy-muted ring-1 ring-inset ring-white/10">
          GET /api/v1/stream
        </span>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="on-navy relative overflow-hidden bg-navy-900"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-brand-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-brand-700/25 blur-3xl"
      />
      <Container className="relative py-16 sm:py-20 lg:py-24">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <Eyebrow tone="navy">Log triage · Kafka → Jev → Rules → Actions</Eyebrow>
            <h1
              id="hero-heading"
              className="mt-4 text-balance text-4xl font-semibold tracking-tight text-on-navy sm:text-5xl"
            >
              One log in, one judgment out, in order.
            </h1>
            <p className="mt-5 max-w-2xl text-pretty text-lg leading-relaxed text-on-navy">
              Send logs from any system to Kafka. Centurion consumes them one by one, asks{' '}
              <a
                href="https://docs.typesafe.ai"
                className="font-medium text-on-navy underline decoration-brand-300/40 underline-offset-4 transition-colors hover:text-white hover:decoration-white"
              >
                Jev
              </a>{' '}
              to evaluate each log against your rules, flags what matches, runs the actions you
              attached, and streams all of it to a live dashboard.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to={DASHBOARD_HREF}
                className="inline-flex items-center gap-2 rounded-md bg-brand-600 px-5 py-3 text-sm font-semibold text-on-brand shadow-brand transition-colors hover:bg-brand-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
              >
                Open the dashboard
                <Icon name="chevronRight" className="h-4 w-4" />
              </Link>
              <a
                href="#pipeline"
                className="inline-flex items-center gap-2 rounded-md border border-white/15 px-5 py-3 text-sm font-semibold text-on-navy transition-colors hover:border-white/30 hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
              >
                See how it works
              </a>
            </div>

            <p className="mt-4 text-xs text-on-navy-muted">
              No build step to try it — the dashboard runs against the API, or entirely offline
              against jev-mock.
            </p>
          </div>

          <HeroDiagram />
        </div>
      </Container>
    </section>
  );
}

/**
 * Public landing page: what Centurion is, how a log travels through it, what it
 * guarantees, and how to reach the dashboard or the API.
 */
export function LandingPage() {
  return (
    <>
      <Hero />
      <HighlightsStrip />
      <PipelineSection />
      <FeaturesSection />
      <PrimitivesSection />
      <ApiSection />
      <DashboardSection />
      <ClosingSection dashboardHref={DASHBOARD_HREF} />
    </>
  );
}
