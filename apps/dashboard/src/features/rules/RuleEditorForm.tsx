import { zodResolver } from '@hookform/resolvers/zod';
import { ruleContentSchema } from '@centurion/contracts';
import type { RuleContent, RuleDto } from '@centurion/contracts';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import type { Resolver } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';

import { isValidAction } from '../../api/actions';
import { errorMessage } from '../../api/client';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardFooter, CardHeader } from '../../components/ui/Card';
import { Checkbox } from '../../components/ui/Checkbox';
import { Icon } from '../../components/ui/Icon';
import { Input } from '../../components/ui/Input';
import { Textarea } from '../../components/ui/Textarea';
import { useToast } from '../../components/ui/Toast';
import { useActions } from '../../hooks/useActions';
import { useCreateRule, useUpdateRule } from '../../hooks/useRules';
import { cn } from '../../lib/cn';
import { collectErrorMessages } from '../../lib/form-errors';
import { createCondition, emptyRuleFormValues } from '../../lib/rule-drafts';
import type { RuleFormValues } from '../../types/rule-form';
import { ActionsStep } from './ActionsStep';
import { ConditionStep } from './ConditionStep';
import { QuestionStep } from './QuestionStep';
import { RuleAuthoringGuidance } from './RuleAuthoringGuidance';
import { ScopeStep } from './ScopeStep';
import { TestPanel } from './TestPanel';

export interface RuleEditorFormProps {
  initialValues?: RuleFormValues;
  ruleId?: string;
  onSaved?: (rule: RuleDto) => void;
}

const STEPS = [
  { label: 'Scope', description: 'Which sources and levels this rule evaluates.' },
  { label: 'Question', description: 'The single judgment Jev should make.' },
  { label: 'Condition', description: 'The threshold or options that trigger the rule.' },
  { label: 'Actions', description: 'What runs when the rule triggers.' },
  { label: 'Test', description: 'Dry-run the rule against a sample log before saving.' },
] as const;

/**
 * The shared schema validates the form, but zod types the recursive Description
 * input as `unknown`; bridge that to the concrete form value type here.
 */
const ruleFormResolver = zodResolver(ruleContentSchema) as unknown as Resolver<
  RuleFormValues,
  unknown,
  RuleContent
>;

export function RuleEditorForm({ initialValues, ruleId, onSaved }: RuleEditorFormProps) {
  const [step, setStep] = useState(0);
  const navigate = useNavigate();
  const { toast } = useToast();
  const actionsQuery = useActions();
  const createRule = useCreateRule();
  const updateRule = useUpdateRule();

  const form = useForm<RuleFormValues, unknown, RuleContent>({
    resolver: ruleFormResolver,
    defaultValues: initialValues ?? emptyRuleFormValues(),
    mode: 'onTouched',
  });

  const question = form.watch('question');
  const condition = form.watch('condition');
  const scope = form.watch('scope');
  const actionIds = form.watch('actionIds');
  const uncertainPolicy = form.watch('uncertainPolicy');
  const errorMessages = Array.from(new Set(collectErrorMessages(form.formState.errors)));

  const handleQuestionChange = (next: typeof question) => {
    const previous = form.getValues('question');
    form.setValue('question', next, { shouldDirty: true, shouldValidate: true });
    if (previous.type !== next.type) {
      form.setValue('condition', createCondition(next.type), {
        shouldDirty: true,
        shouldValidate: true,
      });
    }
  };

  const onSubmit = form.handleSubmit(async (ruleContent) => {
    try {
      const saved =
        ruleId !== undefined
          ? await updateRule.mutateAsync({ id: ruleId, content: ruleContent })
          : await createRule.mutateAsync(ruleContent);
      toast({ title: 'Rule saved', variant: 'success' });
      if (onSaved !== undefined) {
        onSaved(saved);
      } else {
        navigate('/dashboard');
      }
    } catch (caught) {
      toast({
        title: 'Could not save rule',
        description: errorMessage(caught),
        variant: 'error',
      });
    }
  });

  const isSaving = createRule.isPending || updateRule.isPending;
  const errors = form.formState.errors;
  const current = STEPS[step] ?? STEPS[0];

  return (
    <form className="space-y-5" onSubmit={onSubmit} noValidate>
      {errorMessages.length > 0 && (
        <Alert tone="danger" testId="rule-form-errors" title="This rule cannot be saved yet:">
          <ul className="list-disc space-y-1 pl-5 text-xs">
            {errorMessages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </Alert>
      )}

      <Card>
        <CardHeader
          icon="rules"
          title="Rule details"
          description="A human-readable name and whether the rule is active."
        />
        <CardBody className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Name"
              placeholder="Payment failure needs follow-up"
              {...form.register('name')}
              error={errors.name?.message}
            />
            <div className="flex items-end pb-1">
              <Controller
                control={form.control}
                name="enabled"
                render={({ field }) => (
                  <Checkbox
                    label="Enabled"
                    checked={field.value}
                    onChange={(event) => field.onChange(event.target.checked)}
                  />
                )}
              />
            </div>
          </div>
          <Textarea label="Description (optional)" rows={2} {...form.register('description')} />
        </CardBody>
      </Card>

      <nav aria-label="Form steps" className="flex flex-wrap gap-2">
        {STEPS.map((entry, index) => {
          const isActive = step === index;
          const isDone = index < step;
          return (
            <button
              key={entry.label}
              type="button"
              onClick={() => setStep(index)}
              aria-current={isActive ? 'step' : undefined}
              className={cn(
                'inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-medium ring-1 ring-inset transition-colors',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600 focus-visible:ring-offset-2',
                isActive
                  ? 'bg-brand-600 text-on-brand ring-brand-600'
                  : isDone
                    ? 'bg-success-50 text-success-700 ring-success-200 hover:bg-success-100'
                    : 'bg-surface text-ink-muted ring-line-strong hover:bg-surface-muted',
              )}
            >
              {isDone && <Icon name="check" className="h-3.5 w-3.5" />}
              {index + 1}. {entry.label}
            </button>
          );
        })}
      </nav>

      <Card>
        <CardHeader
          title={`Step ${step + 1} of ${STEPS.length} · ${current.label}`}
          description={current.description}
        />
        <CardBody>
          {step === 0 && (
            <ScopeStep
              value={scope ?? {}}
              onChange={(next) =>
                form.setValue('scope', next, { shouldDirty: true, shouldValidate: true })
              }
            />
          )}
          {step === 1 && (
            <div className="space-y-4">
              <RuleAuthoringGuidance />
              <QuestionStep value={question} onChange={handleQuestionChange} />
            </div>
          )}
          {step === 2 && (
            <ConditionStep
              question={question}
              value={condition}
              onChange={(next) =>
                form.setValue('condition', next, { shouldDirty: true, shouldValidate: true })
              }
            />
          )}
          {step === 3 && (
            <ActionsStep
              actionIds={actionIds ?? []}
              onChange={(next) =>
                form.setValue('actionIds', next, { shouldDirty: true, shouldValidate: true })
              }
              actions={(actionsQuery.data?.items ?? []).filter(isValidAction)}
              uncertainPolicy={uncertainPolicy ?? 'ignore'}
              onUncertainPolicyChange={(next) =>
                form.setValue('uncertainPolicy', next, { shouldDirty: true, shouldValidate: true })
              }
            />
          )}
          {step === 4 && (
            <div className="space-y-3">
              <TestPanel
                question={question}
                condition={condition}
                uncertainPolicy={uncertainPolicy ?? 'ignore'}
              />
              <p className="text-xs text-ink-subtle">
                Saving validates the whole rule against the shared contracts schema.
              </p>
            </div>
          )}
        </CardBody>
        <CardFooter>
          <Button
            variant="secondary"
            onClick={() => setStep((currentStep) => Math.max(0, currentStep - 1))}
            disabled={step === 0}
          >
            <Icon name="arrowLeft" className="h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            {step < STEPS.length - 1 && (
              <Button
                variant="secondary"
                onClick={() =>
                  setStep((currentStep) => Math.min(STEPS.length - 1, currentStep + 1))
                }
              >
                Next
                <Icon name="chevronRight" className="h-4 w-4" />
              </Button>
            )}
            <Button type="submit" loading={isSaving}>
              Save rule
            </Button>
          </div>
        </CardFooter>
      </Card>
    </form>
  );
}
