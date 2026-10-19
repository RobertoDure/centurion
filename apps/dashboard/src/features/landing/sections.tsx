import { Icon } from '../../components/ui/Icon';
import type { IconName } from '../../components/ui/Icon';
import { Code, Container, Eyebrow, FeatureCard, Section, SurfaceCard } from './kit';

/**
 * The landing page body. Every claim here mirrors README.md / PLAN.md — this is
 * a product surface for the real system, not marketing copy about a hypothetical
 * one, so the numbers and limits are the ones the code enforces.
 */

interface Step {
  title: string;
  detail: string;
}

const PIPELINE: Step[] = [
  {
    title: 'Receive',
    detail:
      'Consume logs.raw sequentially with manual offset commits, so a crash redelivers instead of losing work.',
  },
  {
    title: 'Validate',
    detail:
      'Every envelope is checked with the shared zod contract. Unknown major versions go to logs.dlq.',
  },
  {
    title: 'Scope filter',
    detail:
      'Sources and levels are matched in code before any model call, so out-of-scope logs cost nothing.',
  },
  {
    title: 'Build state',
    detail:
      'Assemble the payload for Jev, optionally redacting configured keys, then run the token size guard.',
  },
  {
    title: 'Batch',
    detail:
      'Pack all in-scope questions into as few requests as the two token budgets allow, largest first.',
  },
  {
    title: 'Ask Jev',
    detail:
      'One gateway, one pinned model, both directions validated. Backoff for 429, pause-and-redeliver for 529.',
  },
  {
    title: 'Judge',
    detail:
      'A pure rule engine turns typed answers into verdicts. No I/O, no clock, no database access.',
  },
  {
    title: 'Persist',
    detail:
      'Flags and one outbox row per action land in one Postgres transaction, then the offset is committed.',
  },
  {
    title: 'Emit',
    detail:
      'The outbox worker claims rows with FOR UPDATE SKIP LOCKED and retries with exponential backoff.',
  },
];

const FEATURES: { icon: IconName; title: string; body: string; detail: string }[] = [
  {
    icon: 'rules',
    title: 'Rules as first-class data',
    body: 'A rule is a scope, one Jev question, one typed condition, an uncertainty policy and its actions. Every edit appends an immutable version.',
    detail: 'rules · rule_versions · rule_actions',
  },
  {
    icon: 'zap',
    title: 'Deterministic pre-filtering',
    body: 'scope.sources and scope.levels are evaluated in code before the fan-out. A log nobody asked about never reaches the model.',
    detail: 'scope filter runs pre-request',
  },
  {
    icon: 'database',
    title: 'Exactly the context that fits',
    body: 'A token heuristic plus a configurable oversize policy keeps requests inside Jev context limits. Chunked evaluations combine strongest verdict first.',
    detail: 'OVERSIZE_POLICY=chunk|truncate|reject',
  },
  {
    icon: 'activity',
    title: 'At-least-once, made idempotent',
    body: 'Offsets commit only after the transaction. Flags are unique on (message_id, rule_id) and executions on (flag_id, action_id), so redelivery is a no-op.',
    detail: 'unique(message_id, rule_id)',
  },
  {
    icon: 'shield',
    title: 'Actions that fail safely',
    body: 'Webhooks are HMAC-SHA256 signed, SSRF-guarded and time-boxed; Kafka topic handlers publish to a configured topic. Handlers register by type.',
    detail: 'AES-256-GCM secrets at rest',
  },
  {
    icon: 'status',
    title: 'Built to be watched',
    body: 'Structured pino logs, Prometheus counters for lag, throughput, Jev latency, 429/529 and verdicts, plus /health and /ready probes.',
    detail: 'GET /metrics · /health · /ready',
  },
];

function StepCard({ index, step }: { index: number; step: Step }) {
  return (
    <li className="relative rounded-card border border-line bg-surface p-4 shadow-card">
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-0.5 rounded-t-card bg-brand-gradient"
      />
      <div className="flex items-center gap-2">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-navy-900 font-mono text-[11px] font-semibold text-on-navy">
          {index + 1}
        </span>
        <h3 className="text-sm font-semibold text-strong">{step.title}</h3>
      </div>
      <p className="mt-2 text-sm leading-relaxed text-ink-muted">{step.detail}</p>
    </li>
  );
}

export function PipelineSection() {
  return (
    <Section
      id="pipeline"
      eyebrow="How a log is judged"
      title="One log in, one verdict out, in order."
      lead="The whole pipeline is sequential by design: a single consumer, a single judgment per log, and a database transaction between the model call and the offset commit. Every step below is a real stage in apps/api."
    >
      <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PIPELINE.map((step, index) => (
          <StepCard key={step.title} index={index} step={step} />
        ))}
      </ol>

      <div className="mt-8 rounded-card border border-line bg-surface-subtle p-5">
        <h3 className="text-sm font-semibold text-strong">Three topics, two directions</h3>
        <p className="mt-1.5 text-sm text-ink-muted">
          Producers write to <Code>logs.raw</Code>. Centurion writes flags to{' '}
          <Code>logs.flags</Code> when a <Code>kafka_topic</Code> action runs, and anything it
          cannot trust to <Code>logs.dlq</Code> — malformed JSON, unknown schema versions, failed
          rules.
        </p>
      </div>
    </Section>
  );
}

export function FeaturesSection() {
  return (
    <Section
      id="capabilities"
      eyebrow="What it guarantees"
      title="Small surface, strict edges."
      lead="Centurion is opinionated about where intelligence lives: the model answers questions, the code decides what they mean, and the database records both."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <FeatureCard
            key={feature.title}
            icon={feature.icon}
            title={feature.title}
            detail={feature.detail}
          >
            {feature.body}
          </FeatureCard>
        ))}
      </div>
    </Section>
  );
}

const PRIMITIVES = [
  {
    name: 'Noul',
    kind: 'boolean',
    body: 'A yes/no question about the log payload. The condition compares the returned confidence with a threshold.',
    code: `{
  "question": {
    "type": "noul",
    "instructions": "Does this log report a declined payment?"
  },
  "condition": {
    "type": "noul",
    "op": "gte",
    "threshold": 0.5
  }
}`,
  },
  {
    name: 'Choice',
    kind: 'enum',
    body: 'Classify the log into one of your own options. The condition matches any or all of the returned options, optionally above a confidence floor.',
    code: `{
  "question": {
    "type": "choice",
    "instructions": "What kind of payment failure is this?",
    "criteria": {
      "card_declined": "The card was declined",
      "timeout": "A dependency timed out"
    }
  },
  "condition": {
    "type": "choice",
    "anyOf": ["card_declined"],
    "minConfidence": 0.6
  }
}`,
  },
  {
    name: 'Score',
    kind: 'scale',
    body: 'Ask for a level on a scale you define, then threshold it — useful for severity and frustration scores that should escalate.',
    code: `{
  "question": {
    "type": "score",
    "instructions": "How frustrated is the customer?",
    "levels": ["calm", "annoyed", "angry"]
  },
  "condition": {
    "type": "score",
    "op": "gte",
    "threshold": 2
  }
}`,
  },
];

export function PrimitivesSection() {
  return (
    <Section
      id="primitives"
      eyebrow="Rule model"
      title="Three question types, one shared schema."
      lead="Jev's primitives are the discriminator everywhere: the same zod schema validates the editor form, the HTTP body, the JSONB row in Postgres and the response coming back. Cross-field rules are enforced in all four places — a Choice condition cannot name an option that does not exist, and a Noul condition cannot carry a confidence floor."
    >
      <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-3">
        {PRIMITIVES.map((primitive) => (
          <SurfaceCard key={primitive.name} className="flex min-w-0 flex-col">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="font-mono text-sm font-semibold text-strong">{primitive.name}</h3>
              <span className="font-mono text-[11px] uppercase tracking-wide text-ink-subtle">
                {primitive.kind}
              </span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">{primitive.body}</p>
            <pre className="mt-4 overflow-x-auto rounded-md border border-line bg-navy-950 p-3 text-[11px] leading-relaxed text-on-navy">
              <code>{primitive.code}</code>
            </pre>
          </SurfaceCard>
        ))}
      </div>

      <div className="mt-4 rounded-card border border-brand-200 bg-brand-50 p-4">
        <h3 className="text-sm font-semibold text-strong">Uncertainty is a policy, not a bug</h3>
        <p className="mt-1.5 text-sm text-ink-muted">
          Each rule declares what happens when the answer is not clear enough — <Code>ignore</Code>,{' '}
          <Code>review</Code> or <Code>trigger</Code>. A <Code>review</Code> verdict becomes a flag
          with the outcome <Code>uncertain</Code> instead of <Code>triggered</Code>, so
          low-confidence judgments are visible without pretending to be certain.
        </p>
      </div>
    </Section>
  );
}

const ENDPOINTS: { method: string; path: string; purpose: string }[] = [
  { method: 'GET', path: '/rules', purpose: 'List rules; invalid rows are flagged, never hidden' },
  { method: 'POST', path: '/rules', purpose: 'Create a rule' },
  { method: 'PUT', path: '/rules/{id}', purpose: 'Update a rule, writing version N+1' },
  { method: 'POST', path: '/rules/{id}/enable', purpose: 'Toggle without consuming a version' },
  { method: 'GET', path: '/rules/{id}/versions', purpose: 'Immutable version history' },
  { method: 'POST', path: '/rules/test', purpose: 'Dry-run a question and condition on a sample' },
  { method: 'GET', path: '/actions', purpose: 'List actions; secrets are never returned' },
  { method: 'GET', path: '/actions/{id}/executions', purpose: 'Recent outbox rows for an action' },
  { method: 'GET', path: '/flags', purpose: 'Filter by rule, source, outcome and time window' },
  { method: 'GET', path: '/stream', purpose: 'SSE: log.processed, flag.created, consumer.status' },
  { method: 'GET', path: '/metrics', purpose: 'Prometheus exposition' },
  { method: 'GET', path: '/ready', purpose: 'Readiness: Postgres, Kafka, Jev auth' },
];

const METHOD_TONES: Record<string, string> = {
  GET: 'bg-brand-50 text-brand-800 ring-brand-200',
  POST: 'bg-success-50 text-success-700 ring-success-200',
  PUT: 'bg-warning-50 text-warning-800 ring-warning-200',
  DELETE: 'bg-danger-50 text-danger-700 ring-danger-200',
};

function MethodChip({ method }: { method: string }) {
  return (
    <span
      className={
        'inline-flex w-14 shrink-0 justify-center rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ring-1 ring-inset ' +
        (METHOD_TONES[method] ?? METHOD_TONES.GET)
      }
    >
      {method}
    </span>
  );
}

export function ApiSection() {
  return (
    <Section
      id="api"
      eyebrow="Interfaces"
      title="Everything the dashboard does, you can script."
      lead="The dashboard is a client of the same public API. Errors come back as RFC 9457 problem+json, the contract is generated into docs/openapi.json, and the SSE stream supports Last-Event-ID replay from a ring buffer so a reconnecting client misses nothing."
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <SurfaceCard className="min-w-0 p-0">
          <ul className="divide-y divide-line">
            {ENDPOINTS.map((endpoint) => (
              <li
                key={endpoint.method + endpoint.path}
                className="flex items-center gap-3 px-4 py-2.5"
              >
                <MethodChip method={endpoint.method} />
                <code className="shrink-0 font-mono text-xs font-medium text-strong">
                  {endpoint.path}
                </code>
                <span className="min-w-0 truncate text-xs text-ink-subtle">{endpoint.purpose}</span>
              </li>
            ))}
          </ul>
        </SurfaceCard>

        <div className="min-w-0 space-y-4">
          <SurfaceCard>
            <h3 className="text-sm font-semibold text-strong">Send a log</h3>
            <p className="mt-1.5 text-sm text-ink-muted">
              The producer library generates ids and timestamps, validates every record against the
              shared envelope, keys messages by source, and sets the schema-version headers.
            </p>
            <pre className="mt-3 overflow-x-auto rounded-md border border-line bg-navy-950 p-3 text-[11px] leading-relaxed text-on-navy">
              <code>{`import { LogClient } from '@centurion/client-lib';

const logs = new LogClient({
  brokers: ['localhost:9092'],
  topic: 'logs.raw',
  source: { id: 'checkout-api', environment: 'production' },
  failureMode: 'drop',
});

await logs.send({
  level: 'error',
  payload: { message: 'payment declined by issuer', code: 402 },
});`}</code>
            </pre>
          </SurfaceCard>

          <SurfaceCard>
            <h3 className="text-sm font-semibold text-strong">Fail closed, stay up</h3>
            <ul className="mt-2 space-y-2 text-sm text-ink-muted">
              {[
                'A row whose JSONB fails its schema is surfaced as invalid and skipped by the engine — it never crashes the consumer.',
                'A 422 from Jev bisects the batch and auto-disables the offending rule instead of poisoning the stream.',
                'Webhook secrets are write-only over HTTP, encrypted at rest with a 32-byte AES-256-GCM key.',
              ].map((line) => (
                <li key={line} className="flex gap-2.5">
                  <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                  <span className="leading-relaxed">{line}</span>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </div>
      </div>
    </Section>
  );
}

export function DashboardSection() {
  return (
    <Section
      id="dashboard"
      eyebrow="The dashboard"
      title="Rule authoring with a test panel, and a feed that updates itself."
      lead="Edit a rule and dry-run it against a sample log before it ever sees production traffic. Watch logs and flags arrive over SSE, inspect the answer Jev gave for any flag, and see consumer lag and Jev error rate on the status page."
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Author',
            body: 'A five-step editor — scope, question, condition, actions, test — with the same cross-field validation the API enforces.',
          },
          {
            title: 'Observe',
            body: 'A virtualized live feed of processed logs beside the flags they produced, newest first, without letting the DOM grow unbounded.',
          },
          {
            title: 'Operate',
            body: 'Consumer status, lag, Jev error rate, throttling, DLQ depth and per-action execution history in one place.',
          },
        ].map((item) => (
          <SurfaceCard key={item.title}>
            <h3 className="text-sm font-semibold text-strong">{item.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">{item.body}</p>
          </SurfaceCard>
        ))}
      </div>
    </Section>
  );
}

export function ClosingSection({ dashboardHref }: { dashboardHref: string }) {
  return (
    <Section id="start" tone="navy" className="overflow-hidden">
      <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <Eyebrow tone="navy">Run it locally</Eyebrow>
          <h2 className="mt-3 text-balance text-2xl font-semibold tracking-tight text-on-navy sm:text-3xl">
            Kafka, Postgres and an optional Jev double — up in three commands.
          </h2>
          <p className="mt-3 max-w-2xl text-pretty text-base leading-relaxed text-on-navy">
            Docker Compose brings up Kafka in KRaft mode and Postgres. jev-mock stands in for Jev so
            the whole pipeline can be exercised offline, deterministically, in tests and in CI.
          </p>
          <pre className="mt-5 overflow-x-auto rounded-md border border-white/10 bg-navy-950 p-3 text-[11px] leading-relaxed text-on-navy">
            <code>{`pnpm install
pnpm infra:up        # Kafka + Postgres
pnpm --filter @centurion/api db:migrate
pnpm --filter @centurion/api dev`}</code>
          </pre>
        </div>
        <div className="rounded-card border border-white/10 bg-navy-950/60 p-5">
          <p className="text-sm leading-relaxed text-on-navy">
            Explore the running dashboard: rules, flags, the live feed, actions and system status.
          </p>
          <a
            href={dashboardHref}
            className="mt-4 inline-flex items-center justify-center gap-2 rounded-md bg-brand-600 px-4 py-2.5 text-sm font-semibold text-on-brand shadow-brand transition-colors hover:bg-brand-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:ring-offset-2 focus-visible:ring-offset-navy-900"
          >
            Open the dashboard
            <Icon name="chevronRight" className="h-4 w-4" />
          </a>
          <dl className="mt-6 space-y-3 text-sm">
            {[
              ['Offline mode', 'JEV_BASE_URL=http://localhost:8080'],
              ['Model', 'JEV_MODEL=jev-1.13.0'],
              ['Concurrency', 'CONSUMER_CONCURRENCY=1'],
            ].map(([term, value]) => (
              <div key={term}>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-on-navy-muted">
                  {term}
                </dt>
                <dd className="mt-0.5">
                  <code className="font-mono text-xs text-brand-200">{value}</code>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Section>
  );
}

/** A quiet band of factual highlights, placed directly under the hero. */
export function HighlightsStrip() {
  const items = [
    ['One model call site', 'only apps/api talks to Jev'],
    ['100% coverage', 'contracts and rule engine'],
    ['Sequential by design', 'in-order judgment, manual commits'],
    ['Offline-testable', 'jev-mock stands in for the model'],
  ];
  return (
    <div className="border-y border-line bg-surface/70">
      <Container>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 py-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map(([term, detail]) => (
            <div key={term} className="border-l-2 border-brand-200 pl-3">
              <dt className="text-sm font-semibold text-strong">{term}</dt>
              <dd className="mt-0.5 text-xs text-ink-subtle">{detail}</dd>
            </div>
          ))}
        </dl>
      </Container>
    </div>
  );
}
