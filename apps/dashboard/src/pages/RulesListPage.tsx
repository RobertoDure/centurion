import type { RuleDto } from '@centurion/contracts';
import { useState } from 'react';
import { Link } from 'react-router-dom';

import { errorMessage } from '../api/client';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button, buttonClasses } from '../components/ui/Button';
import { StatCard } from '../components/ui/Card';
import { Checkbox } from '../components/ui/Checkbox';
import { Dialog } from '../components/ui/Dialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Icon } from '../components/ui/Icon';
import { PageHeader } from '../components/ui/PageHeader';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '../components/ui/Table';
import { useToast } from '../components/ui/Toast';
import { VersionHistoryDrawer } from '../features/rules/VersionHistoryDrawer';
import { useDeleteRule, useRules, useToggleRule } from '../hooks/useRules';

const ACTION_LINK =
  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink';

function scopeSummary(rule: RuleDto): string {
  const sources = rule.scope.sources ?? [];
  const levels = rule.scope.levels ?? [];
  const sourceLabel = sources.length > 0 ? sources.join(', ') : 'any source';
  const levelLabel = levels.length > 0 ? levels.join(', ') : 'any level';
  return `${sourceLabel} · ${levelLabel}`;
}

export function RulesListPage() {
  const rulesQuery = useRules();
  const toggleRule = useToggleRule();
  const deleteRule = useDeleteRule();
  const { toast } = useToast();
  const [historyRule, setHistoryRule] = useState<RuleDto | null>(null);
  const [pendingDelete, setPendingDelete] = useState<RuleDto | null>(null);

  const handleToggle = async (rule: RuleDto, enabled: boolean) => {
    try {
      await toggleRule.mutateAsync({ id: rule.id, enabled });
      toast({ title: enabled ? 'Rule enabled' : 'Rule disabled', variant: 'success' });
    } catch (caught) {
      toast({
        title: 'Could not update the rule',
        description: errorMessage(caught),
        variant: 'error',
      });
    }
  };

  const handleDelete = async (rule: RuleDto) => {
    try {
      await deleteRule.mutateAsync(rule.id);
      toast({ title: 'Rule deleted', variant: 'success' });
      setPendingDelete(null);
    } catch (caught) {
      toast({
        title: 'Could not delete the rule',
        description: errorMessage(caught),
        variant: 'error',
      });
    }
  };

  const rules = rulesQuery.data?.items ?? [];
  const enabledCount = rules.filter((rule) => rule.enabled).length;
  const invalidCount = rules.filter((rule) => rule.invalid).length;
  const attentionCount = rules.filter((rule) => !rule.enabled).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rules"
        description="Deterministic pre-filter by scope, then one Jev question per rule."
        actions={
          <Link to="/rules/new" className={buttonClasses('primary', 'md')}>
            <Icon name="plus" className="h-4 w-4" />
            New rule
          </Link>
        }
      />

      {rulesQuery.isError && (
        <Alert tone="danger" title="Could not load rules">
          {errorMessage(rulesQuery.error)}
        </Alert>
      )}

      {rulesQuery.data !== undefined && rules.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Total rules" icon="rules" tone="brand">
            <p className="text-2xl font-semibold tabular-nums text-strong">{rules.length}</p>
          </StatCard>
          <StatCard label="Enabled" icon="check" tone="success">
            <p className="text-2xl font-semibold tabular-nums text-strong">{enabledCount}</p>
          </StatCard>
          <StatCard
            label="Needs attention"
            icon="alertTriangle"
            tone={invalidCount > 0 ? 'danger' : 'warning'}
          >
            <p className="text-2xl font-semibold tabular-nums text-strong">{attentionCount}</p>
            <p className="mt-0.5 text-xs text-ink-subtle">
              {invalidCount} invalid · {attentionCount - invalidCount} disabled
            </p>
          </StatCard>
        </div>
      )}

      {rulesQuery.isLoading && (
        <div className="rounded-card border border-line bg-surface p-6 text-sm text-ink-subtle shadow-card">
          Loading rules…
        </div>
      )}

      {rulesQuery.data !== undefined && rules.length === 0 && (
        <EmptyState
          icon="rules"
          title="No rules yet"
          description="Create your first rule to start classifying logs with Jev."
          action={
            <Link to="/rules/new" className={buttonClasses('primary', 'md')}>
              <Icon name="plus" className="h-4 w-4" />
              New rule
            </Link>
          }
        />
      )}

      {rules.length > 0 && (
        <Table className="min-w-[840px]">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Primitive</TableHeaderCell>
              <TableHeaderCell>Scope</TableHeaderCell>
              <TableHeaderCell>Version</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Enabled</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {rules.map((rule) => (
              <TableRow key={rule.id}>
                <TableCell>
                  <div className="font-medium text-ink">{rule.name}</div>
                  {rule.description !== undefined && (
                    <div className="mt-0.5 max-w-md text-xs text-ink-subtle">
                      {rule.description}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant="info">{rule.question.type}</Badge>
                </TableCell>
                <TableCell className="text-xs text-ink-subtle">{scopeSummary(rule)}</TableCell>
                <TableCell className="tabular-nums">v{rule.version}</TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-1.5">
                    {rule.invalid && (
                      <Badge variant="danger" dot title={rule.invalidReason}>
                        invalid
                      </Badge>
                    )}
                    {!rule.enabled && rule.disabledReason !== undefined && (
                      <Badge variant="warning" dot title={rule.disabledReason}>
                        auto-disabled
                      </Badge>
                    )}
                    {!rule.enabled && rule.disabledReason === undefined && (
                      <Badge variant="neutral" dot>
                        disabled
                      </Badge>
                    )}
                    {rule.enabled && (
                      <Badge variant="success" dot>
                        active
                      </Badge>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <Checkbox
                    label={rule.enabled ? 'enabled' : 'disabled'}
                    aria-label={`${rule.enabled ? 'Disable' : 'Enable'} ${rule.name}`}
                    checked={rule.enabled}
                    disabled={toggleRule.isPending}
                    onChange={(event) => void handleToggle(rule, event.target.checked)}
                  />
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1 whitespace-nowrap">
                    <Link to={`/rules/${rule.id}/edit`} className={ACTION_LINK}>
                      <Icon name="external" className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      className={ACTION_LINK}
                      onClick={() => setHistoryRule(rule)}
                    >
                      <Icon name="clock" className="h-3.5 w-3.5" />
                      Versions
                    </button>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-danger-700 transition-colors hover:bg-danger-50"
                      onClick={() => setPendingDelete(rule)}
                    >
                      <Icon name="close" className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <VersionHistoryDrawer rule={historyRule} onClose={() => setHistoryRule(null)} />

      <Dialog
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete rule"
        description={pendingDelete?.name}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteRule.isPending}
              onClick={() => {
                if (pendingDelete !== null) void handleDelete(pendingDelete);
              }}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">
          This removes the rule and its version history. This cannot be undone.
        </p>
      </Dialog>
    </div>
  );
}
