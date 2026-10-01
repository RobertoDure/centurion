import { useParams } from 'react-router-dom';

import { errorMessage } from '../api/client';
import { Alert } from '../components/ui/Alert';
import { PageHeader } from '../components/ui/PageHeader';
import { RuleEditorForm } from '../features/rules/RuleEditorForm';
import { useRule } from '../hooks/useRules';
import { ruleToFormValues } from '../lib/rule-drafts';

export function RuleEditorPage() {
  const { id } = useParams<{ id: string }>();
  const ruleQuery = useRule(id);
  const isEdit = id !== undefined;
  const rule = ruleQuery.data;

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? 'Edit rule' : 'New rule'}
        description={
          isEdit
            ? 'Update the scope, question or condition. Saving creates a new version.'
            : 'A rule pairs one scoped Jev question with the actions to run when it triggers.'
        }
      />
      {isEdit && ruleQuery.isLoading && (
        <div className="rounded-card border border-line bg-surface p-6 text-sm text-ink-subtle shadow-card">
          Loading rule…
        </div>
      )}
      {isEdit && ruleQuery.isError && (
        <Alert tone="danger" title="Could not load rule">
          {errorMessage(ruleQuery.error)}
        </Alert>
      )}
      {(!isEdit || rule !== undefined) && (
        <RuleEditorForm
          key={id ?? 'new'}
          ruleId={id}
          initialValues={rule !== undefined ? ruleToFormValues(rule) : undefined}
        />
      )}
    </div>
  );
}
