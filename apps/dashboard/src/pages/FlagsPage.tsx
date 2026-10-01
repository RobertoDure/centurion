import { useState } from 'react';

import { errorMessage } from '../api/client';
import type { FlagEntry, FlagListQuery } from '../api/flags';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '../components/ui/Card';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { Input } from '../components/ui/Input';
import { PageHeader } from '../components/ui/PageHeader';
import { Select } from '../components/ui/Select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';
import { FlagDetailsDrawer } from '../features/flags/FlagDetailsDrawer';
import { useFlags } from '../hooks/useFlags';
import { useRules } from '../hooks/useRules';
import { formatDateTime } from '../lib/format';

const PAGE_SIZE = 25;

const DETAIL_LINK =
  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-brand-700 transition-colors hover:bg-brand-50';

interface FilterDraft {
  ruleId: string;
  sourceId: string;
  outcome: '' | 'triggered' | 'uncertain';
  from: string;
  to: string;
}

const EMPTY_FILTERS: FilterDraft = {
  ruleId: '',
  sourceId: '',
  outcome: '',
  from: '',
  to: '',
};

function toQuery(filters: FilterDraft, offset: number): FlagListQuery {
  return {
    ...(filters.ruleId === '' ? {} : { ruleId: filters.ruleId }),
    ...(filters.sourceId === '' ? {} : { sourceId: filters.sourceId }),
    ...(filters.outcome === '' ? {} : { outcome: filters.outcome }),
    ...(filters.from === '' ? {} : { from: new Date(filters.from).toISOString() }),
    ...(filters.to === '' ? {} : { to: new Date(filters.to).toISOString() }),
    limit: PAGE_SIZE,
    offset,
  };
}

export function FlagsPage() {
  const [draft, setDraft] = useState<FilterDraft>(EMPTY_FILTERS);
  const [applied, setApplied] = useState<FilterDraft>(EMPTY_FILTERS);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<FlagEntry | null>(null);
  const rulesQuery = useRules();
  const flagsQuery = useFlags(toQuery(applied, offset));
  const rules = rulesQuery.data?.items ?? [];
  const items = flagsQuery.data?.items ?? [];
  const hasMore = items.length === PAGE_SIZE;

  const ruleName = (ruleId: string): string =>
    rules.find((rule) => rule.id === ruleId)?.name ?? ruleId.slice(0, 8);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Flags"
        description="Inspect GET /api/v1/flags with rule, source, outcome and time filters."
      />

      <Card>
        <CardHeader
          icon="filter"
          title="Filters"
          description="Narrow the flag history before it is queried."
        />
        <form
          aria-label="Flag filters"
          onSubmit={(event) => {
            event.preventDefault();
            setApplied(draft);
            setOffset(0);
          }}
        >
          <CardBody className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Select
              label="Rule"
              value={draft.ruleId}
              options={[
                { value: '', label: 'All rules' },
                ...rules.map((rule) => ({ value: rule.id, label: rule.name })),
              ]}
              onChange={(event) => setDraft({ ...draft, ruleId: event.target.value })}
            />
            <Input
              label="Source"
              placeholder="checkout-service"
              value={draft.sourceId}
              onChange={(event) => setDraft({ ...draft, sourceId: event.target.value })}
            />
            <Select
              label="Outcome"
              value={draft.outcome}
              options={[
                { value: '', label: 'All outcomes' },
                { value: 'triggered', label: 'triggered' },
                { value: 'uncertain', label: 'uncertain' },
              ]}
              onChange={(event) =>
                setDraft({
                  ...draft,
                  outcome:
                    event.target.value === 'triggered' || event.target.value === 'uncertain'
                      ? event.target.value
                      : '',
                })
              }
            />
            <Input
              label="From"
              type="datetime-local"
              value={draft.from}
              onChange={(event) => setDraft({ ...draft, from: event.target.value })}
            />
            <Input
              label="To"
              type="datetime-local"
              value={draft.to}
              onChange={(event) => setDraft({ ...draft, to: event.target.value })}
            />
          </CardBody>
          <CardFooter className="justify-end">
            <Button
              variant="secondary"
              onClick={() => {
                setDraft(EMPTY_FILTERS);
                setApplied(EMPTY_FILTERS);
                setOffset(0);
              }}
            >
              Reset
            </Button>
            <Button type="submit">Apply filters</Button>
          </CardFooter>
        </form>
      </Card>

      {flagsQuery.isError && (
        <Alert tone="danger" title="Could not load flags">
          {errorMessage(flagsQuery.error)}
        </Alert>
      )}

      {flagsQuery.isLoading && (
        <div className="rounded-card border border-line bg-surface p-6 text-sm text-ink-subtle shadow-card">
          Loading flags…
        </div>
      )}

      {flagsQuery.data !== undefined && items.length === 0 && (
        <EmptyState
          icon="flags"
          title="No flags match these filters."
          description="Adjust the filters above or wait for the consumer to process more logs."
        />
      )}

      {items.length > 0 && (
        <Table className="min-w-[780px]">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Created</TableHeaderCell>
              <TableHeaderCell>Rule</TableHeaderCell>
              <TableHeaderCell>Source</TableHeaderCell>
              <TableHeaderCell>Outcome</TableHeaderCell>
              <TableHeaderCell>Version</TableHeaderCell>
              <TableHeaderCell>Message</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map((entry) => {
              if ('invalid' in entry) {
                return (
                  <TableRow key={entry.id}>
                    <TableCell className="text-ink-subtle">—</TableCell>
                    <TableCell className="text-ink-subtle">—</TableCell>
                    <TableCell className="text-ink-subtle">—</TableCell>
                    <TableCell>
                      <Badge variant="danger" dot title={entry.invalidReason}>
                        invalid
                      </Badge>
                    </TableCell>
                    <TableCell className="text-ink-subtle">—</TableCell>
                    <TableCell className="text-xs text-danger-700">{entry.invalidReason}</TableCell>
                    <TableCell className="text-right">
                      <button
                        type="button"
                        className={DETAIL_LINK}
                        onClick={() => setSelected(entry)}
                      >
                        Details
                        <Icon name="chevronRight" className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                );
              }
              return (
                <TableRow key={entry.id}>
                  <TableCell className="whitespace-nowrap text-xs text-ink-subtle">
                    {formatDateTime(entry.createdAt)}
                  </TableCell>
                  <TableCell className="font-medium text-ink">{ruleName(entry.ruleId)}</TableCell>
                  <TableCell>{entry.sourceId}</TableCell>
                  <TableCell>
                    <Badge variant={entry.outcome === 'triggered' ? 'danger' : 'warning'} dot>
                      {entry.outcome}
                    </Badge>
                  </TableCell>
                  <TableCell className="tabular-nums">v{entry.ruleVersion}</TableCell>
                  <TableCell className="font-mono text-xs text-ink-subtle">
                    {entry.messageId}
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      className={DETAIL_LINK}
                      onClick={() => setSelected(entry)}
                    >
                      Details
                      <Icon name="chevronRight" className="h-3.5 w-3.5" />
                    </button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      {flagsQuery.data !== undefined && items.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
          <span className="text-ink-subtle">
            Showing {offset + 1}–{offset + items.length}
          </span>
          <div className="flex gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              <Icon name="arrowLeft" className="h-3.5 w-3.5" />
              Previous
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasMore}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              Next
              <Icon name="chevronRight" className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}

      <FlagDetailsDrawer flag={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
