import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';

import { Container } from '../features/landing/kit';
import { cn } from '../lib/cn';
import { ThemeToggle } from './ui/ThemeToggle';

const NAV_LINKS: { href: string; label: string }[] = [
  { href: '#pipeline', label: 'Pipeline' },
  { href: '#capabilities', label: 'Guarantees' },
  { href: '#primitives', label: 'Rule model' },
  { href: '#api', label: 'API' },
  { href: '#dashboard', label: 'Dashboard' },
];

const DOC_LINKS: { href: string; label: string }[] = [
  { href: '/api/v1/metrics', label: 'Metrics' },
  { href: '/api/v1/health', label: 'Health' },
  { href: '/api/v1/ready', label: 'Readiness' },
];

const DASHBOARD_HREF = '/dashboard';

/**
 * Marketing/documentation shell for the landing page. It is deliberately a
 * sibling of the dashboard shell: a public, crawlable page with its own
 * navigation, and a single primary call to action into the app.
 */
export function LandingLayout() {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();

  // The landing page owns the document title; the dashboard keeps index.html's.
  useEffect(() => {
    document.title = 'Centurion — Kafka → Jev → Rules → Actions';
    return () => {
      document.title = 'Centurion';
    };
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname, hash]);

  return (
    <div className="bg-canvas-wash min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-600 focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-on-brand"
      >
        Skip to content
      </a>

      <div aria-hidden="true" className="bg-brand-gradient h-1 w-full" />

      <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur">
        <Container>
          <div className="flex h-16 items-center gap-4">
            <Link
              to="/"
              aria-label="Centurion — from logs to action"
              className="flex shrink-0 items-center rounded-md px-2 py-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2"
            >
              <span
                aria-hidden="true"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-navy-900 ring-1 ring-inset ring-brand-300/25"
              >
                <img src="/brand/mark.png" alt="" width={256} height={256} className="h-5 w-5" />
              </span>
              <span className="ml-2.5 flex flex-col leading-none">
                <span className="text-sm font-semibold tracking-tight text-strong">Centurion</span>
                <span className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-ink-subtle">
                  From logs to action
                </span>
              </span>
            </Link>

            <nav aria-label="Sections" className="ml-4 hidden lg:block">
              <ul className="flex items-center gap-1">
                {NAV_LINKS.map((link) => {
                  const active = hash === link.href;
                  return (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        aria-current={active ? 'true' : undefined}
                        className={cn(
                          'rounded-md px-3 py-2 text-sm font-medium transition-colors',
                          active
                            ? 'bg-brand-50 text-strong'
                            : 'text-ink-muted hover:bg-surface-muted hover:text-strong',
                        )}
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <ThemeToggle />
              <Link
                to={DASHBOARD_HREF}
                className="hidden items-center gap-2 rounded-md bg-brand-600 px-3.5 py-2 text-sm font-semibold text-on-brand shadow-brand transition-colors hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2 sm:inline-flex"
              >
                Open dashboard
              </Link>
              <button
                type="button"
                aria-label={open ? 'Close sections menu' : 'Open sections menu'}
                aria-expanded={open}
                onClick={() => setOpen((value) => !value)}
                className="grid h-9 w-9 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 lg:hidden"
              >
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.75}
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  {open ? (
                    <>
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </>
                  ) : (
                    <>
                      <path d="M4 7h16" />
                      <path d="M4 12h16" />
                      <path d="M4 17h16" />
                    </>
                  )}
                </svg>
              </button>
            </div>
          </div>

          {open && (
            <nav aria-label="Sections" className="border-t border-line pb-3 pt-2 lg:hidden">
              <ul className="flex flex-col">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      className="block rounded-md px-3 py-2 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-strong"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
                <li>
                  <Link
                    to={DASHBOARD_HREF}
                    className="mt-1 block rounded-md bg-brand-600 px-3 py-2 text-center text-sm font-semibold text-on-brand sm:hidden"
                  >
                    Open dashboard
                  </Link>
                </li>
              </ul>
            </nav>
          )}
        </Container>
      </header>

      <main id="main-content">
        <Outlet />
      </main>

      <footer className="border-t border-line bg-surface">
        <Container>
          <div className="flex flex-col gap-6 py-10 sm:flex-row sm:items-start sm:justify-between">
            <div className="max-w-sm">
              <div className="flex items-center gap-2.5">
                <img
                  src="/brand/logo-lockup.png"
                  alt="Centurion"
                  width={520}
                  height={184}
                  className="h-8 w-auto"
                />
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink-muted">
                Log triage for teams who want the model to answer questions and the code to decide
                what the answers mean.
              </p>
            </div>

            <nav aria-label="Documentation" className="flex flex-wrap gap-x-10 gap-y-4 text-sm">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  On this page
                </h2>
                <ul className="mt-2 space-y-1.5">
                  {NAV_LINKS.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        className="text-ink-muted transition-colors hover:text-brand-700"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wide text-ink-subtle">
                  Service endpoints
                </h2>
                <ul className="mt-2 space-y-1.5">
                  {DOC_LINKS.map((link) => (
                    <li key={link.href}>
                      <a
                        href={link.href}
                        className="text-ink-muted transition-colors hover:text-brand-700"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-5 text-xs text-ink-subtle">
            <p>Centurion — rule and action dashboard for Jev-scored logs.</p>
            <p className="font-mono">Kafka KRaft · Postgres · Jev jev-1.13.0</p>
          </div>
        </Container>
        <div aria-hidden="true" className="bg-brand-gradient h-1 w-full" />
      </footer>
    </div>
  );
}

export { DASHBOARD_HREF };
