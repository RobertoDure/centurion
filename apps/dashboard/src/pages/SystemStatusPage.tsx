import type { ConsumerStatus } from '@centurion/contracts';

import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import type { BadgeVariant } from '../components/ui/Badge';
import { Card, CardBody, CardHeader, StatCard } from '../components/ui/Card';
import { Icon } from '../components/ui/Icon';
import { PageHeader } from '../components/ui/PageHeader';
import { useLiveEvents } from '../hooks/useLiveEvents';
import { useSystemStatus } from '../hooks/useSystemStatus';
import { formatDateTime, formatPercent } from '../lib/format';

const STATUS_VARIANTS: Record<ConsumerStatus, BadgeVariant> = {
  running: 'success',
  paused: 'warning',
  stopped: 'neutral',
  degraded: 'warning',
  error: 'danger',
};

export function SystemStatusPage() {
  const { consumerStatus, connected } = useLiveEvents();
  const status = useSystemStatus();
  const lag = consumerStatus?.lag ?? status.lag;
  const jevAuth = status.ready?.checks.find((check) => check.name === 'jev_auth');
  const authProblem = jevAuth !== undefined && !jevAuth.ok;

  return (
    <div className="space-y-6">
      <PageHeader
        title="System status"
        description="Consumer status from the SSE stream, plus /ready and /metrics polling."
      />

      {authProblem && (
        <Alert tone="danger" testId="auth-problem" title="Jev authentication problem">
          {jevAuth?.detail ?? 'The API key is missing or was rejected.'}
        </Alert>
      )}

      {status.ready?.status === 'not_ready' && (
        <Alert tone="warning" testId="not-ready" title="The API reports not_ready">
          One or more readiness checks are failing. See the list below.
        </Alert>
      )}

      {status.healthError !== undefined && (
        <Alert tone="danger" title="Health check failed">
          {status.healthError}
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Consumer status"
          icon="server"
          tone={consumerStatus?.status === 'error' ? 'danger' : 'brand'}
        >
          {consumerStatus !== null ? (
            <div className="flex flex-wrap items-center gap-2" data-testid="consumer-status">
              <Badge variant={STATUS_VARIANTS[consumerStatus.status]} dot>
                {consumerStatus.status}
              </Badge>
              <span className="text-xs text-ink-subtle">{formatDateTime(consumerStatus.at)}</span>
            </div>
          ) : (
            <span className="text-sm text-ink-subtle">
              {connected ? 'waiting for an event…' : 'not connected'}
            </span>
          )}
          {consumerStatus?.detail !== undefined && (
            <p className="mt-1.5 text-xs text-ink-subtle">{consumerStatus.detail}</p>
          )}
        </StatCard>

        <StatCard
          label="Consumer lag"
          icon="activity"
          tone={lag !== undefined && lag > 0 ? 'warning' : 'success'}
        >
          <span
            data-testid="consumer-lag"
            className="text-2xl font-semibold tabular-nums text-strong"
          >
            {lag ?? '—'}
          </span>
          <p className="mt-0.5 text-xs text-ink-subtle">messages behind</p>
        </StatCard>

        <StatCard
          label="Jev error rate"
          icon="alertTriangle"
          tone={(status.jevErrorRate ?? 0) > 0 ? 'danger' : 'success'}
        >
          <span
            data-testid="jev-error-rate"
            className="text-2xl font-semibold tabular-nums text-strong"
          >
            {status.jevErrorRate === undefined ? '—' : formatPercent(status.jevErrorRate, 2)}
          </span>
          <p className="mt-0.5 text-xs text-ink-subtle">
            {status.jevThrottled} throttled / {status.jevRequests} requests
          </p>
        </StatCard>

        <StatCard
          label="DLQ messages"
          icon="database"
          tone={status.dlqTotal > 0 ? 'warning' : 'success'}
        >
          <span data-testid="dlq-total" className="text-2xl font-semibold tabular-nums text-strong">
            {status.dlqTotal}
          </span>
          <p className="mt-0.5 text-xs text-ink-subtle">
            {status.uncertainIgnored} uncertain ignored
          </p>
        </StatCard>
      </div>

      {status.metricsError !== undefined && (
        <Alert tone="warning" title="Metrics unavailable">
          {status.metricsError}
        </Alert>
      )}
      {status.readyError !== undefined && (
        <Alert tone="warning" title="Readiness unavailable">
          {status.readyError}
        </Alert>
      )}

      <Card>
        <CardHeader
          icon="shield"
          title="Readiness checks"
          description="Reported by GET /api/v1/ready."
        />
        <CardBody>
          {status.ready === undefined ? (
            <p className="text-sm text-ink-subtle">Loading…</p>
          ) : (
            <ul className="space-y-2">
              {status.ready.checks.map((check) => (
                <li
                  key={check.name}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface-subtle px-3 py-2"
                >
                  <span className="flex items-center gap-2 text-sm text-ink">
                    <Icon
                      name={check.ok ? 'check' : 'xCircle'}
                      className="h-4 w-4 text-ink-subtle"
                    />
                    {check.name}
                  </span>
                  <span className="flex items-center gap-2">
                    {check.detail !== undefined && (
                      <span className="text-xs text-ink-subtle">{check.detail}</span>
                    )}
                    <Badge variant={check.ok ? 'success' : 'danger'} dot>
                      {check.ok ? 'ok' : 'failed'}
                    </Badge>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
