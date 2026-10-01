import type { ActionDto } from '@centurion/contracts';
import { useState } from 'react';

import { isValidAction } from '../api/actions';
import { errorMessage } from '../api/client';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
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
import { ActionExecutionStatus } from '../features/actions/ActionExecutionStatus';
import { ActionForm } from '../features/actions/ActionForm';
import { useActions, useDeleteAction } from '../hooks/useActions';

interface DeletableAction {
  id: string;
  name: string;
}

type EditingState = ActionDto | 'new' | null;

const ACTION_LINK =
  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-ink-muted transition-colors hover:bg-surface-muted hover:text-ink';

const DANGER_LINK =
  'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-danger-700 transition-colors hover:bg-danger-50';

export function ActionsPage() {
  const actionsQuery = useActions();
  const deleteAction = useDeleteAction();
  const { toast } = useToast();
  const [editing, setEditing] = useState<EditingState>(null);
  const [pendingDelete, setPendingDelete] = useState<DeletableAction | null>(null);

  const handleDelete = async (action: DeletableAction) => {
    try {
      await deleteAction.mutateAsync(action.id);
      toast({ title: 'Action deleted', variant: 'success' });
      setPendingDelete(null);
    } catch (caught) {
      toast({
        title: 'Could not delete the action',
        description: errorMessage(caught),
        variant: 'error',
      });
    }
  };

  const entries = actionsQuery.data?.items ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Actions"
        description="What runs when a rule triggers. Webhook secrets are write-only."
        actions={
          <Button onClick={() => setEditing('new')}>
            <Icon name="plus" className="h-4 w-4" />
            New action
          </Button>
        }
      />

      {actionsQuery.isError && (
        <Alert tone="danger" title="Could not load actions">
          {errorMessage(actionsQuery.error)}
        </Alert>
      )}

      {actionsQuery.isLoading && (
        <div className="rounded-card border border-line bg-surface p-6 text-sm text-ink-subtle shadow-card">
          Loading actions…
        </div>
      )}

      {actionsQuery.data !== undefined && entries.length === 0 && (
        <EmptyState
          icon="actions"
          title="No actions yet"
          description="Add a webhook or Kafka action that rules can run when they trigger."
          action={
            <Button onClick={() => setEditing('new')}>
              <Icon name="plus" className="h-4 w-4" />
              New action
            </Button>
          }
        />
      )}

      {entries.length > 0 && (
        <Table className="min-w-[760px]">
          <TableHead>
            <TableRow>
              <TableHeaderCell>Name</TableHeaderCell>
              <TableHeaderCell>Type</TableHeaderCell>
              <TableHeaderCell>Enabled</TableHeaderCell>
              <TableHeaderCell>Secret</TableHeaderCell>
              <TableHeaderCell>Last execution</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {entries.map((entry) => {
              if (isValidAction(entry)) {
                return (
                  <TableRow key={entry.id}>
                    <TableCell className="font-medium text-ink">{entry.name}</TableCell>
                    <TableCell>
                      <Badge variant={entry.type === 'webhook' ? 'info' : 'neutral'}>
                        {entry.type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={entry.enabled ? 'success' : 'neutral'} dot>
                        {entry.enabled ? 'enabled' : 'disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {entry.type === 'webhook' ? (
                        entry.hasSecret ? (
                          <Badge variant="success">configured</Badge>
                        ) : (
                          <span className="text-xs text-ink-subtle">not set</span>
                        )
                      ) : (
                        <span className="text-xs text-ink-subtle">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <ActionExecutionStatus actionId={entry.id} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1 whitespace-nowrap">
                        <button
                          type="button"
                          className={ACTION_LINK}
                          onClick={() => setEditing(entry)}
                        >
                          <Icon name="external" className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          className={DANGER_LINK}
                          onClick={() => setPendingDelete({ id: entry.id, name: entry.name })}
                        >
                          <Icon name="close" className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              }
              return (
                <TableRow key={entry.id}>
                  <TableCell>
                    <div className="font-medium text-ink">{entry.name}</div>
                    <div className="mt-0.5 text-xs text-danger-700">{entry.invalidReason}</div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="neutral">{entry.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={entry.enabled ? 'success' : 'neutral'} dot>
                      {entry.enabled ? 'enabled' : 'disabled'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="danger">invalid</Badge>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-ink-subtle">—</span>
                  </TableCell>
                  <TableCell className="text-right">
                    <button
                      type="button"
                      className={DANGER_LINK}
                      onClick={() => setPendingDelete({ id: entry.id, name: entry.name })}
                    >
                      <Icon name="close" className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === 'new' ? 'New action' : 'Edit action'}
        description={editing !== 'new' && editing !== null ? editing.name : undefined}
      >
        {editing !== null && (
          <ActionForm
            key={editing === 'new' ? 'new' : editing.id}
            initialAction={editing === 'new' ? undefined : editing}
            actionId={editing === 'new' ? undefined : editing.id}
            onSaved={() => setEditing(null)}
            onCancel={() => setEditing(null)}
          />
        )}
      </Dialog>

      <Dialog
        open={pendingDelete !== null}
        onClose={() => setPendingDelete(null)}
        title="Delete action"
        description={pendingDelete?.name}
        footer={
          <>
            <Button variant="secondary" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteAction.isPending}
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
          This removes the action. Rules that reference it keep the id and will fail until fixed.
        </p>
      </Dialog>
    </div>
  );
}
