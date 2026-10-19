import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { ErrorBoundary } from './components/ErrorBoundary';
import { LandingLayout } from './components/LandingLayout';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/ui/Toast';
import { LiveEventsProvider } from './hooks/useLiveEvents';
import { LandingPage } from './pages/LandingPage';
import { NotFoundPage } from './pages/NotFoundPage';

/**
 * The public landing page is the entry document, so the dashboard — and the SSE
 * connection it opens — is split into its own chunk and only fetched once
 * someone actually opens the app.
 */
const RulesListPage = lazy(() =>
  import('./pages/RulesListPage').then((module) => ({ default: module.RulesListPage })),
);
const RuleEditorPage = lazy(() =>
  import('./pages/RuleEditorPage').then((module) => ({ default: module.RuleEditorPage })),
);
const ActionsPage = lazy(() =>
  import('./pages/ActionsPage').then((module) => ({ default: module.ActionsPage })),
);
const FlagsPage = lazy(() =>
  import('./pages/FlagsPage').then((module) => ({ default: module.FlagsPage })),
);
const LiveFeedPage = lazy(() =>
  import('./pages/LiveFeedPage').then((module) => ({ default: module.LiveFeedPage })),
);
const SystemStatusPage = lazy(() =>
  import('./pages/SystemStatusPage').then((module) => ({ default: module.SystemStatusPage })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
      staleTime: 10_000,
    },
  },
});

function RouteFallback() {
  return (
    <div role="status" className="flex items-center gap-2 px-6 py-8 text-sm text-ink-subtle">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-brand-600" />
      Loading…
    </div>
  );
}

/** The live-event stream is a dashboard concern, so it only mounts there. */
function DashboardShell() {
  return (
    <LiveEventsProvider>
      <Layout />
    </LiveEventsProvider>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastProvider>
          <BrowserRouter>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public landing page. */}
                <Route element={<LandingLayout />}>
                  <Route index element={<LandingPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* The dashboard lives under its own prefix so "/" can stay public. */}
                <Route path="/dashboard" element={<DashboardShell />}>
                  <Route index element={<RulesListPage />} />
                  <Route path="rules/new" element={<RuleEditorPage />} />
                  <Route path="rules/:id/edit" element={<RuleEditorPage />} />
                  <Route path="actions" element={<ActionsPage />} />
                  <Route path="flags" element={<FlagsPage />} />
                  <Route path="live" element={<LiveFeedPage />} />
                  <Route path="status" element={<SystemStatusPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Pre-landing-page bookmarks keep working. */}
                <Route path="/rules" element={<Navigate to="/dashboard" replace />} />
                <Route path="/rules/new" element={<Navigate to="/dashboard/rules/new" replace />} />
                <Route path="/rules/:id/edit" element={<Navigate to="/dashboard" replace />} />
                <Route path="/actions" element={<Navigate to="/dashboard/actions" replace />} />
                <Route path="/flags" element={<Navigate to="/dashboard/flags" replace />} />
                <Route path="/live" element={<Navigate to="/dashboard/live" replace />} />
                <Route path="/status" element={<Navigate to="/dashboard/status" replace />} />
              </Routes>
            </Suspense>
          </BrowserRouter>
        </ToastProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
