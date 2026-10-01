import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';

import { useLiveEvents } from '../hooks/useLiveEvents';
import { cn } from '../lib/cn';
import { Badge } from './ui/Badge';
import { Icon } from './ui/Icon';
import type { IconName } from './ui/Icon';

interface NavEntry {
  to: string;
  label: string;
  icon: IconName;
  end?: boolean;
}

interface NavSection {
  label: string;
  items: NavEntry[];
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Monitor',
    items: [
      { to: '/', label: 'Rules', icon: 'rules', end: true },
      { to: '/flags', label: 'Flags', icon: 'flags' },
      { to: '/live', label: 'Live feed', icon: 'live' },
    ],
  },
  {
    label: 'Configure',
    items: [
      { to: '/actions', label: 'Actions', icon: 'actions' },
      { to: '/status', label: 'System status', icon: 'status' },
    ],
  },
];

interface Crumb {
  label: string;
  to?: string;
}

function crumbsFor(pathname: string): Crumb[] {
  const home: Crumb = { label: 'Home', to: '/' };
  if (pathname === '/') return [home, { label: 'Rules' }];
  if (pathname === '/rules/new') return [home, { label: 'Rules', to: '/' }, { label: 'New rule' }];
  if (/^\/rules\/[^/]+\/edit$/.test(pathname)) {
    return [home, { label: 'Rules', to: '/' }, { label: 'Edit rule' }];
  }
  if (pathname === '/flags') return [home, { label: 'Flags' }];
  if (pathname === '/actions') return [home, { label: 'Actions' }];
  if (pathname === '/live') return [home, { label: 'Live feed' }];
  if (pathname === '/status') return [home, { label: 'System status' }];
  return [home, { label: 'Not found' }];
}

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2.5 rounded-md focus-visible:outline-none">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-sm">
        <Icon name="shield" className="h-4.5 w-4.5" />
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-semibold tracking-tight text-ink">Centurion</span>
        <span className="block text-xs text-ink-subtle">Rule engine</span>
      </span>
    </Link>
  );
}

function SidebarLink({ to, label, icon, end }: NavEntry) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'relative flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors',
          isActive
            ? 'bg-brand-50 text-brand-700'
            : 'text-ink-muted hover:bg-surface-muted hover:text-ink',
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span
              aria-hidden="true"
              className="absolute inset-y-1.5 left-0 w-0.5 rounded-full bg-brand-600"
            />
          )}
          <Icon
            name={icon}
            className={cn('h-4.5 w-4.5 shrink-0', isActive ? 'text-brand-600' : 'text-ink-subtle')}
          />
          {label}
        </>
      )}
    </NavLink>
  );
}

function LiveIndicator() {
  const { connected, reconnectAttempts } = useLiveEvents();
  const label = connected ? 'Live' : reconnectAttempts > 0 ? 'Reconnecting' : 'Offline';
  return (
    <Badge variant={connected ? 'success' : 'neutral'} dot title="Streaming connection">
      {label}
    </Badge>
  );
}

function Breadcrumbs() {
  const { pathname } = useLocation();
  const crumbs = crumbsFor(pathname);
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1.5 text-sm">
        {crumbs.map((crumb, index) => {
          const isLast = index === crumbs.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && (
                <Icon name="chevronRight" className="h-3.5 w-3.5 shrink-0 text-ink-subtle" />
              )}
              {crumb.to !== undefined && !isLast ? (
                <Link
                  to={crumb.to}
                  className="truncate rounded text-ink-subtle transition-colors hover:text-brand-700"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="truncate font-medium text-ink">{crumb.label}</span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function SidebarBody({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 py-4">
        <Brand />
        <button
          type="button"
          aria-label="Close navigation"
          onClick={onNavigate}
          className="grid h-8 w-8 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 lg:hidden"
        >
          <Icon name="close" className="h-4.5 w-4.5" />
        </button>
      </div>
      <nav
        aria-label="Main"
        className="flex-1 space-y-6 overflow-y-auto px-3 pb-4"
        onClick={onNavigate}
      >
        {NAV_SECTIONS.map((section) => (
          <div key={section.label}>
            <p className="px-3 pb-1.5 text-xs font-semibold uppercase tracking-wide text-ink-subtle">
              {section.label}
            </p>
            <ul className="space-y-1">
              {section.items.map((item) => (
                <li key={item.to}>
                  <SidebarLink {...item} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-t border-line px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <LiveIndicator />
          <span className="text-xs text-ink-subtle">v0.0.0</span>
        </div>
      </div>
    </div>
  );
}

export function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-brand-600 focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
        <button
          type="button"
          aria-label="Open navigation"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-md text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600"
        >
          <Icon name="menu" className="h-5 w-5" />
        </button>
        <Brand />
        <div className="ml-auto">
          <LiveIndicator />
        </div>
      </div>

      {/* Sidebar */}
      <aside
        aria-label="Sidebar"
        className={cn(
          'fixed inset-y-0 left-0 z-40 w-64 border-r border-line bg-surface transition-transform duration-200 ease-out lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <SidebarBody onNavigate={() => setMobileOpen(false)} />
      </aside>

      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 backdrop-blur-sm lg:hidden"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 hidden border-b border-line bg-surface/90 backdrop-blur lg:block">
          <div className="flex items-center justify-between gap-4 px-6 py-3">
            <Breadcrumbs />
            <div className="flex items-center gap-3">
              <LiveIndicator />
            </div>
          </div>
        </header>
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
