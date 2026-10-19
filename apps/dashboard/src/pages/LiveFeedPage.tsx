import type { LogProcessedData } from '@centurion/contracts';

import { Badge } from '../components/ui/Badge';
import type { BadgeVariant } from '../components/ui/Badge';
import { Card, CardHeader, StatCard } from '../components/ui/Card';
import { Icon } from '../components/ui/Icon';
import { PageHeader } from '../components/ui/PageHeader';
import { Alert } from '../components/ui/Alert';
import { VirtualList } from '../components/VirtualList';
import { useLiveEvents } from '../hooks/useLiveEvents';

const STATUS_VARIANTS: Record<LogProcessedData['status'], BadgeVariant> = {
  clean: 'success',
  flagged: 'danger',
  uncertain: 'warning',
  error: 'danger',
  partial: 'info',
};

const ROW_HEIGHT = 52;
const MAX_ROWS = 500;

export function LiveFeedPage() {
  const { logs, flags, connected, lastEventId, error, reconnectAttempts } = useLiveEvents();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Live feed"
        description="Streaming GET /api/v1/stream (log.processed, flag.created, consumer.status)."
        actions={
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Badge variant={connected ? 'success' : 'neutral'} dot>
              {connected ? 'connected' : 'disconnected'}
            </Badge>
            {reconnectAttempts > 0 && (
              <span className="inline-flex items-center gap-1 text-warning-700">
                <Icon name="refresh" className="h-3.5 w-3.5" />
                reconnecting ({reconnectAttempts})
              </span>
            )}
            {lastEventId !== undefined && (
              <span className="text-ink-subtle">Last-Event-ID {lastEventId}</span>
            )}
          </div>
        }
      />

      {error !== undefined && (
        <Alert tone="danger" title="Stream error">
          {error}
        </Alert>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <StatCard label="Logs processed" icon="activity" tone="brand">
          <p className="text-2xl font-semibold tabular-nums text-strong">{logs.length}</p>
          <p className="mt-0.5 text-xs text-ink-subtle">of {MAX_ROWS} retained</p>
        </StatCard>
        <StatCard label="Recent flags" icon="flags" tone={flags.length > 0 ? 'warning' : 'default'}>
          <p className="text-2xl font-semibold tabular-nums text-strong">{flags.length}</p>
          <p className="mt-0.5 text-xs text-ink-subtle">latest 100 shown</p>
        </StatCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <Card className="overflow-hidden">
          <CardHeader
            icon="activity"
            title="Logs processed"
            description="Newest first, virtualized to keep the feed light."
          />
          <VirtualList
            items={logs}
            rowHeight={ROW_HEIGHT}
            height={480}
            ariaLabel="Live logs"
            className="rounded-none border-0"
            getKey={(log, index) => `${log.messageId}-${index}`}
            renderRow={(log) => <LogRow log={log} />}
          />
        </Card>

        <Card className="overflow-hidden">
          <CardHeader icon="flags" title="Recent flags" />
          <div className="h-[480px] overflow-y-auto">
            {flags.length === 0 ? (
              <p className="p-4 text-sm text-ink-subtle">No flags yet.</p>
            ) : (
              <ul data-testid="live-flags" className="divide-y divide-line">
                {[...flags]
                  .reverse()
                  .slice(0, 100)
                  .map((flag) => (
                    <li key={flag.id} className="space-y-1 px-4 py-3">
                      <div className="flex items-center gap-2">
                        <Badge variant={flag.outcome === 'triggered' ? 'danger' : 'warning'} dot>
                          {flag.outcome}
                        </Badge>
                        <span className="truncate text-xs text-ink-subtle">{flag.sourceId}</span>
                      </div>
                      <div className="text-xs text-ink-subtle">
                        {flag.answer.type} · rule {flag.ruleId.slice(0, 8)} · v{flag.ruleVersion}
                      </div>
                    </li>
                  ))}
              </ul>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function LogRow({ log }: { log: LogProcessedData }) {
  return (
    <>
      <Badge variant={STATUS_VARIANTS[log.status]} className="w-20 justify-center">
        {log.status}
      </Badge>
      <div className="min-w-0 flex-1">
        <div className="truncate text-sm font-medium text-ink">{log.messageId}</div>
        <div className="truncate text-xs text-ink-subtle">
          {log.sourceId}
          {log.level === undefined ? '' : ` · ${log.level}`}
          {log.model === undefined ? '' : ` · ${log.model}`}
        </div>
      </div>
      <div className="whitespace-nowrap text-xs text-ink-subtle">
        {log.flagCount > 0 ? `${log.flagCount} flag` : ''}
        {log.partial ? ' partial' : ''}
      </div>
    </>
  );
}
