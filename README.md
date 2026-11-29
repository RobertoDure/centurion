<!--
  Centurion — README
  Keep this file in sync with config.ts, docs/openapi.json and the task list in PLAN.md.
-->
<div align="center">

<img src="apps/dashboard/public/brand/mark.png" alt="Centurion logo" width="96" height="96" />

# Centurion

**Kafka → Jev → Rules → Actions, with a live React dashboard.**

Send logs from any system to Kafka. Centurion consumes them one by one, asks
[Jev](https://docs.typesafe.ai) to evaluate each log against your rules, flags the matches, runs
actions, and streams everything to a dashboard in real time.

[![TypeScript](https://img.shields.io/badge/TypeScript-6.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![pnpm](https://img.shields.io/badge/pnpm-12-F69220?logo=pnpm&logoColor=white)](https://pnpm.io/)
[![tests](https://img.shields.io/badge/tests-343%20unit%20%2B%2018%20integration%20%2B%20e2e-3fb950)](#testing)
[![coverage](https://img.shields.io/badge/contracts%20%26%20engine-100%25-3fb950)](#coverage)
[![code style: prettier](https://img.shields.io/badge/code_style-prettier-ff69b4)](https://prettier.io/)
[![Jev](https://img.shields.io/badge/Jev-jev--1.13.0-0b5fff)](https://docs.typesafe.ai/models)

</div>

---

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Getting started](#getting-started)
- [Sending logs](#sending-logs)
- [Managing rules and actions](#managing-rules-and-actions)
- [Configuration](#configuration)
- [REST API](#rest-api)
- [Data model](#data-model)
- [Jev integration](#jev-integration)
- [Development](#development)
- [Testing](#testing)
- [Operations](#operations)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)
- [Design decisions](#design-decisions)
- [Roadmap and non-goals](#roadmap-and-non-goals)
- [Contributing](#contributing)
- [Security](#security)
- [License](#license)
- [Acknowledgements](#acknowledgements)

## Overview

Centurion is a log-monitoring system built around a deliberately small idea: **one log in, one
judgment out, in order.**

1. A client library publishes versioned log envelopes to the `logs.raw` Kafka topic.
2. `apps/api` consumes them sequentially with manual offset commits, validates each envelope with
   [zod](https://zod.dev), and pre-filters rules by scope **in code** (no model call).
3. It asks Jev to answer each in-scope rule's question against the log payload, then turns the typed
   answers into verdicts with a pure rule engine.
4. Triggered (and optionally uncertain) verdicts become **flags**; each flag queues its actions in a
   transactional outbox.
5. Flags are exposed over REST and streamed to the dashboard over Server-Sent Events.

Because Jev's primitives (Noul / Choice / Score) are the discriminator everywhere, the same schema
validates the form you fill in, the HTTP body you send, the JSONB row in Postgres, and the response
Jev returns.

## Features

- **Log envelope contract** — versioned JSON schema with a published JSON Schema for non-TypeScript
  producers; unknown major versions are rejected to a dead-letter queue.
- **Rules as first-class data** — a rule is a scope, one Jev question, one typed condition, an
  uncertainty policy and a set of actions. Every edit writes an immutable version.
- **Deterministic pre-filtering** — `scope.sources` / `scope.levels` are evaluated in code before any
  Jev call, so out-of-scope logs cost nothing.
- **Size guard** — a conservative token heuristic plus `chunk` / `truncate` / `reject` oversize
  policies keep requests inside Jev's context limits; chunked evaluations are combined
  strongest-verdict-first.
- **Question batching** — all in-scope questions travel in as few requests as the two token budgets
  allow (question id = rule id).
- **Resilience** — SDK backoff for 429/529, consumer pause-and-redeliver, 422 bisection that
  auto-disables the offending rule, and an outbox with exponential backoff for actions.
- **At-least-once, idempotent** — offsets commit only after the database transaction; flags are
  unique on `(message_id, rule_id)` and executions on `(flag_id, action_id)`.
- **Safe actions** — webhook (HMAC-SHA256 signed, SSRF-guarded, timeouts) and Kafka topic handlers are
  registered by type; more are added by registering a handler.
- **Observability** — structured `pino` logs, Prometheus metrics (lag, throughput, Jev latency,
  429/529 counts, verdicts, DLQ, token calibration), `/health` and `/ready` probes.
- **Live dashboard** — rules list/editor with an inline test panel, actions management, a virtualized
  live feed and flag history over SSE, and a system-status page.
- **Strict toolchain** — TypeScript strict with `noUncheckedIndexedAccess`, no `any`, ESLint,
  Prettier, 100% coverage on contracts and the rule engine.

## Screenshots

The screenshots below show the main surfaces of the Centurion dashboard: authoring and testing a
rule, inspecting the flags it produces, watching the live feed, and operating the actions and
consumer. All images are stored in [docs/screenshots](docs/screenshots).

### Rules

The rules list is the dashboard's home: every rule shows its primitive, deterministic scope,
current version, status and enabled toggle, with summary tiles for the totals. Rules whose stored
JSONB fails validation, or that Jev auto-disabled, are surfaced rather than hidden.

![Rules dashboard showing total, enabled and attention counts plus the rule table](docs/screenshots/rules-list.png)

The editor is a five-step form — scope, question, condition, actions and test — backed by the same
contracts schema the API enforces. Editing a saved rule writes the next immutable version.

![Rule editor on the Question step, with primitive selection, instructions and criteria](docs/screenshots/rule-editor.png)

The final step dry-runs the unsaved rule against a sample log envelope. The verdict, the typed
answer and the token usage come back before the rule is saved or enabled.

![Rule test panel showing a TRIGGERED verdict and a Noul probability of 86%](docs/screenshots/rule-test.png)

### Flags and live telemetry

Flag history supports rule, source, outcome and time filters. The table keeps invalid rows visible
with their validation reason, while pagination stays server-side.

![Flags page with filters and seven flags, including triggered, uncertain and invalid rows](docs/screenshots/flags.png)

Opening a flag shows the exact answer Jev returned and the outbox executions for each action on the
rule, so a triggered verdict can be traced end to end.

![Flag details drawer showing the outcome, rule version, Noul answer and action execution](docs/screenshots/flag-details.png)

The live feed consumes the same SSE stream as any external client, with `Last-Event-ID` replay.
Processed logs arrive newest first in a virtualized list beside the flags they produced.

![Live feed with ten processed logs, four recent flags and the connected stream state](docs/screenshots/live-feed.png)

### Actions and operations

Actions are the "run" half of a rule. Webhook secrets are write-only, and each row reports the
latest outbox execution and its attempt count.

![Actions page showing a webhook with a configured secret and a Kafka topic action, with execution status](docs/screenshots/actions.png)

System status combines SSE consumer state with `/ready` and Prometheus `/metrics`: lag, Jev error
rate, throttling, DLQ depth and the three readiness checks.

![System status page showing a running consumer, lag, Jev error rate and readiness checks](docs/screenshots/system-status.png)

### Landing page

`/` is the public product page; the dashboard itself lives under `/dashboard`. It explains the
pipeline, guarantees, rule primitives and API surface before linking into the app.

![Centurion landing page hero with the pipeline diagram and dashboard call to action](docs/screenshots/landing-page.png)

## Architecture

```
                         ┌──────────────────────────────────────────────────────────┐
 any system ──logs.raw──► │ apps/api                                                 │
 + client-lib            │                                                          │
                         │  Kafka consumer (manual commit, sequential)              │
                         │    ├─ validate envelope ───────────────► logs.dlq        │
                         │    ├─ rule cache (enabled, valid rules)                  │
                         │    ├─ scope filter (code)                                │
                         │    ├─ state builder + size guard                         │
                         │    ├─ question batcher ─► JevGateway ─► Jev / jev-mock   │
                         │    ├─ rule engine (pure) → verdicts                      │
                         │    ├─ flags + action outbox (one Postgres transaction)   │
                         │    └─ commit offset, emit SSE                            │
                         │  action executor (outbox worker)                         │
                         │  REST API  +  SSE /api/v1/stream                         │
                         └───────┬───────────────────────────────┬──────────────────┘
                                 │ SQL                           │ REST + SSE
                          ┌──────▼──────┐                 ┌──────▼──────────────┐
                          │  Postgres   │                 │  apps/dashboard      │
                          │  rules, …   │                 │  React + TypeScript  │
                          └─────────────┘                 └──────────────────────┘
```

**Pipeline steps per message** (PLAN.md §7):

1. Receive from `logs.raw` (manual commit, `CONSUMER_CONCURRENCY=1`).
2. Validate the envelope; invalid JSON/schema → `logs.dlq` (`INVALID_ENVELOPE` /
   `UNSUPPORTED_SCHEMA_VERSION`), commit.
3. Select enabled rules from the in-memory cache, apply scope in code; none in scope → emit a clean
   event, commit, no Jev call.
4. Build the Jev state from the payload (optional key redaction) and run the size guard.
5. Batch questions within both token budgets.
6. Call Jev through `JevGateway`; combine answers across chunks/groups.
7. Evaluate every answer with the pure rule engine.
8. Persist flags for `TRIGGERED` and `UNCERTAIN(review)` plus one `action_executions` row per
   `(flag, action)` — one transaction, a transactional outbox.
9. Commit the offset, then emit `log.processed` / `flag.created`.
10. The executor claims pending rows with `FOR UPDATE SKIP LOCKED`, runs handlers, retries with
    backoff.

**Only `apps/api` talks to Jev**, and only through `JevGateway`; the SDK is imported in exactly one
module (`src/jev/sdk-transport.ts`).

## Tech stack

| Concern                    | Choice                                                                         |
| -------------------------- | ------------------------------------------------------------------------------ |
| Language / runtime         | TypeScript 6 (strict) on Node ≥ 20                                             |
| Package manager / monorepo | pnpm 12 workspaces                                                             |
| Backend                    | Fastify 5 + `fastify-type-provider-zod`, `pino`                                |
| Kafka client               | [kafkajs](https://kafka.js.org) (pure JS)                                      |
| Jev client                 | `@typesafe-ai/sdk` (base URL overridable)                                      |
| Database                   | PostgreSQL + Drizzle ORM / drizzle-kit                                         |
| Validation / contracts     | zod 4 (shared package)                                                         |
| Frontend                   | Vite + React 19, React Router 7, TanStack Query 5, react-hook-form, Tailwind 4 |
| Tests                      | Vitest, React Testing Library, MSW, Testcontainers, Playwright                 |
| Local infra                | Docker Compose (Kafka KRaft, Postgres, optional jev-mock)                      |
| Metrics                    | prom-client                                                                    |

> Why kafkajs rather than the Confluent client? The Confluent native module has no prebuilt binary
> for Node 25 (ABI 141) and cannot build from source here; kafkajs is pure JS and PLAN.md §4 allows
> it. See [docs/DECISIONS.md](docs/DECISIONS.md).

## Repository layout

```
centurion/
├── apps/
│   ├── api/            # Kafka consumer + Jev evaluator + REST + SSE + action worker
│   │   ├── drizzle/    # generated SQL migrations
│   │   ├── src/
│   │   │   ├── actions/      # registry, webhook, kafka_topic, executor, SSRF guard
│   │   │   ├── consumer/     # kafkajs adapter + sequential runner
│   │   │   ├── db/           # schema, client, repositories
│   │   │   ├── http/         # Fastify app, routes, problem+json, OpenAPI
│   │   │   ├── jev/          # gateway, SDK transport, errors, state/size/batcher, isolation
│   │   │   ├── ops/          # metrics, instrumentation, readiness
│   │   │   ├── pipeline/     # orchestrator, rule cache, question batcher
│   │   │   ├── security/     # secret codec (AES-256-GCM)
│   │   │   └── sse/          # SSE hub (ring buffer, replay, heartbeat)
│   │   └── test/             # unit, route, integration (Testcontainers), e2e
│   ├── dashboard/      # React + TypeScript dashboard (Vite, Tailwind, MSW for tests)
│   └── jev-mock/       # deterministic fake of POST /v1/systemone (dev + tests)
├── packages/
│   ├── contracts/      # zod schemas + rule engine (single source of truth)
│   └── client-lib/     # LogClient producer library (ESM + CJS)
├── infra/
│   ├── docker-compose.yml
│   └── scripts/create-topics.sh
├── docs/               # DECISIONS, JEV_NOTES, RULE_AUTHORING, RUNBOOK, openapi.json
│   └── screenshots/    # README screenshots from the dashboard
├── README.md
└── PLAN.md
```

## Getting started

### Prerequisites

| Requirement      | Version | Notes                                         |
| ---------------- | ------- | --------------------------------------------- |
| Node.js          | ≥ 20    | CI and development                            |
| pnpm             | 12.x    | `corepack enable` or `npm i -g pnpm`          |
| Docker + Compose | recent  | Kafka, Postgres, optional jev-mock            |
| Jev API key      | —       | only for real Jev; local dev can use jev-mock |

### 1. Install

```bash
git clone <your-fork> centurion && cd centurion
pnpm install
```

### 2. Start local infrastructure

```bash
pnpm infra:up          # Kafka (KRaft) + Postgres
pnpm infra:topics      # creates logs.raw, logs.dlq, logs.flags
# offline mode (optional): pnpm infra:mock   -> starts jev-mock on :8080
```

### 3. Configure

```bash
cp .env.example .env
```

The defaults run against the **real Jev API** (`JEV_BASE_URL=https://api.typesafe.ai`). To run
entirely offline, run `pnpm infra:mock` and set `JEV_BASE_URL=http://localhost:8080`.
`api` scripts load the root `.env` automatically.

### 4. Migrate and run

```bash
pnpm --filter @centurion/api db:migrate
pnpm --filter @centurion/api dev            # API on http://localhost:3000
pnpm --filter @centurion/dashboard dev      # landing page on http://localhost:5173
```

`/` is the public landing page; the dashboard itself lives at
[localhost:5173/dashboard](http://localhost:5173/dashboard). The dashboard calls the
real API by default; MSW is opt-in for tests/dev with `VITE_ENABLE_MSW=true`.

## Sending logs

```ts
import { LogClient } from '@centurion/client-lib';

const logs = new LogClient({
  brokers: ['localhost:9092'],
  topic: 'logs.raw',
  source: { id: 'checkout-api', environment: 'production' },
  failureMode: 'drop', // 'drop' | 'throw' | 'callback'
  batch: { maxRecords: 500, lingerMs: 5, maxBufferBytes: 8 * 1024 * 1024 },
});

// one record
await logs.send({
  level: 'error',
  payload: { message: 'payment declined by issuer', code: 402 },
  attributes: { region: 'eu-west-1' },
});

// many records
await logs.sendBatch([
  { level: 'info', payload: 'order created' },
  { level: 'warn', payload: { message: 'retrying charge' }, attributes: { attempt: '2' } },
]);

await logs.flush();
await logs.close();
```

The client generates `id` and `timestamp` when absent, validates every record against the shared
envelope schema, keys messages by `source.id`, and sets the `schema-version` and `content-type`
headers. See [packages/client-lib/README.md](packages/client-lib/README.md).

## Managing rules and actions

Create a webhook action:

```bash
curl -sS -X POST http://localhost:3000/api/v1/actions \
  -H 'content-type: application/json' \
  -d '{
    "type": "webhook",
    "name": "Notify on-call",
    "enabled": true,
    "config": { "url": "https://hooks.example.com/centurion", "secret": "s3cr3t" }
  }'
```

Create a Choice rule:

```bash
curl -sS -X POST http://localhost:3000/api/v1/rules \
  -H 'content-type: application/json' \
  -d '{
    "name": "Payment failures",
    "enabled": true,
    "scope": { "sources": ["checkout-api"], "levels": ["error"] },
    "question": {
      "type": "choice",
      "instructions": "What kind of payment failure is this?",
      "criteria": { "card_declined": "The card was declined", "timeout": "A dependency timed out" }
    },
    "condition": { "type": "choice", "anyOf": ["card_declined"], "minConfidence": 0.6 },
    "uncertainPolicy": "review",
    "actionIds": ["<action-id>"]
  }'
```

Dry-run a rule before enabling it:

```bash
curl -sS -X POST http://localhost:3000/api/v1/rules/test \
  -H 'content-type: application/json' \
  -d '{
    "question": { "type": "noul", "instructions": "Does the log report a declined payment?" },
    "condition": { "type": "noul", "op": "gte", "threshold": 0.5 },
    "sample": {
      "schemaVersion": 1, "id": "sample-1", "source": { "id": "checkout-api" },
      "timestamp": "2026-10-01T00:00:00.000Z", "payload": "payment declined by issuer"
    }
  }'
```

The same cross-field rules are enforced in the dashboard editor, the HTTP API and every JSONB read:
a Choice condition cannot reference a missing option, a Score threshold cannot exceed the level
count, and a Noul condition cannot carry `minConfidence`.

## Configuration

Every setting is an environment variable. See [.env.example](.env.example) for a copy-ready file.

### API and database

| Variable       | Default      | Description                |
| -------------- | ------------ | -------------------------- |
| `HOST`         | `0.0.0.0`    | HTTP bind address          |
| `PORT`         | `3000`       | HTTP port                  |
| `DATABASE_URL` | — (required) | Postgres connection string |

### Kafka

| Variable                                      | Default          | Description                                 |
| --------------------------------------------- | ---------------- | ------------------------------------------- |
| `KAFKA_BROKERS`                               | `localhost:9092` | Comma-separated brokers                     |
| `KAFKA_CLIENT_ID`                             | `centurion-api`  | Kafka client id                             |
| `KAFKA_GROUP_ID`                              | `centurion-api`  | Consumer group                              |
| `KAFKA_TOPIC_RAW`                             | `logs.raw`       | Input topic                                 |
| `KAFKA_TOPIC_DLQ`                             | `logs.dlq`       | Dead-letter topic                           |
| `KAFKA_TOPIC_FLAGS`                           | `logs.flags`     | Default topic for the `kafka_topic` action  |
| `KAFKA_SSL`                                   | `false`          | Enable TLS                                  |
| `KAFKA_SASL_MECHANISM`                        | —                | `plain`, `scram-sha-256` or `scram-sha-512` |
| `KAFKA_SASL_USERNAME` / `KAFKA_SASL_PASSWORD` | —                | SASL credentials                            |

### Jev

| Variable           | Default                   | Description                                                       |
| ------------------ | ------------------------- | ----------------------------------------------------------------- |
| `TYPESAFE_API_KEY` | —                         | Bearer token (required for real Jev)                              |
| `JEV_MODEL`        | `jev-1.13.0`              | Pinned model id; the response `model` is stored with every result |
| `JEV_BASE_URL`     | `https://api.typesafe.ai` | API root (set to jev-mock for offline)                            |
| `JEV_MAX_RPS`      | `10`                      | Token-bucket request rate                                         |
| `JEV_TIMEOUT_MS`   | `10000`                   | Timeout per attempt                                               |
| `JEV_MAX_RETRIES`  | `2`                       | SDK retries for 429/529                                           |

### Size guard and pipeline

| Variable                         | Default | Description                                      |
| -------------------------------- | ------- | ------------------------------------------------ |
| `JEV_STATE_QUESTION_TOKEN_LIMIT` | `32000` | State + longest question budget                  |
| `JEV_REQUEST_TOKEN_LIMIT`        | `64000` | State + all questions budget                     |
| `TOKEN_SAFETY_MARGIN`            | `0.1`   | Fraction reserved below the limits               |
| `OVERSIZE_POLICY`                | `chunk` | `chunk` \| `truncate` \| `reject`                |
| `MAX_CHUNKS`                     | `8`     | Cap for the chunk policy (sets `partial`)        |
| `REDACT_KEYS`                    | —       | Comma-separated object keys redacted from state  |
| `CONSUMER_CONCURRENCY`           | `1`     | Sequential processing (assumption A9)            |
| `PERSIST_ALL_EVALUATIONS`        | `false` | Persist clean evaluations too                    |
| `EXCERPT_CHARS`                  | `0`     | Optional short excerpt stored with an evaluation |
| `RULE_CACHE_REFRESH_SECONDS`     | `15`    | Background rule-cache refresh                    |

### Actions, secrets and SSE

| Variable                      | Default | Description                                                |
| ----------------------------- | ------- | ---------------------------------------------------------- |
| `ACTION_MAX_ATTEMPTS`         | `5`     | Attempts before an execution is `failed`                   |
| `ACTION_EXECUTOR_INTERVAL_MS` | `1000`  | Outbox poll interval                                       |
| `WEBHOOK_ALLOWED_HOSTS`       | —       | Hosts allowed to bypass the SSRF private-range check       |
| `SECRETS_ENCRYPTION_KEY`      | —       | Base64 32-byte AES-256-GCM key for webhook secrets at rest |
| `SSE_RING_BUFFER_SIZE`        | `500`   | Replay buffer for `Last-Event-ID`                          |

## REST API

Base URL `/api/v1`. Errors use `application/problem+json` (RFC 9457). The generated contract lives
in [docs/openapi.json](docs/openapi.json).

| Method   | Path                               | Purpose                                                                                  |
| -------- | ---------------------------------- | ---------------------------------------------------------------------------------------- |
| `GET`    | `/rules`                           | List rules (`{ items, total }`; invalid rows flagged)                                    |
| `POST`   | `/rules`                           | Create a rule (201)                                                                      |
| `GET`    | `/rules/{id}`                      | Read a rule                                                                              |
| `PUT`    | `/rules/{id}`                      | Update a rule (writes version N+1)                                                       |
| `DELETE` | `/rules/{id}`                      | Delete a rule                                                                            |
| `POST`   | `/rules/{id}/enable` \| `/disable` | Toggle without consuming a version                                                       |
| `GET`    | `/rules/{id}/versions`             | Version history (`{ items, total }`)                                                     |
| `POST`   | `/rules/test`                      | Dry-run a question + condition against a sample log                                      |
| `GET`    | `/actions`                         | List actions (secrets never returned)                                                    |
| `POST`   | `/actions`                         | Create an action (201)                                                                   |
| `GET`    | `/actions/{id}`                    | Read an action                                                                           |
| `PUT`    | `/actions/{id}`                    | Update an action                                                                         |
| `DELETE` | `/actions/{id}`                    | Delete an action                                                                         |
| `GET`    | `/actions/{id}/executions`         | Recent outbox rows for the action                                                        |
| `GET`    | `/flags`                           | Flags with `ruleId`/`sourceId`/`outcome`/`from`/`to` filters; `{ items, limit, offset }` |
| `GET`    | `/flags/{id}`                      | Read one flag (answer + metadata)                                                        |
| `GET`    | `/stream`                          | SSE: `log.processed`, `flag.created`, `consumer.status`                                  |
| `GET`    | `/health`                          | Liveness                                                                                 |
| `GET`    | `/ready`                           | Readiness (Postgres, Kafka, Jev auth)                                                    |
| `GET`    | `/metrics`                         | Prometheus metrics                                                                       |

SSE supports `Last-Event-ID` replay from the ring buffer and sends heartbeat comments. Reconnect
with the last id you saw and missed events are replayed.

## Data model

| Table               | Key columns                                                                                                         | Notes                                                    |
| ------------------- | ------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| `rules`             | `id`, `name`, `enabled`, `scope`, `question`, `condition`, `uncertain_policy`, `current_version`, `disabled_reason` | JSONB validated on every read                            |
| `rule_versions`     | `(rule_id, version)`, `snapshot`, `created_at`                                                                      | Immutable history                                        |
| `actions`           | `id`, `name`, `type`, `config` (secret encrypted), `enabled`                                                        |                                                          |
| `rule_actions`      | `(rule_id, action_id)`, `position`                                                                                  | Ordered many-to-many                                     |
| `evaluations`       | `message_id`, source, `topic/partition/offset`, `model`, `token_estimate`, `partial`, `status`, `excerpt`           | Written for flags/errors (and all messages when enabled) |
| `flags`             | `id`, `message_id`, `rule_id`, `rule_version`, `outcome`, `answer`                                                  | Unique on `(message_id, rule_id)`                        |
| `action_executions` | `id`, `flag_id`, `action_id`, `status`, `attempts`, `next_attempt_at`, `last_error`                                 | Unique on `(flag_id, action_id)`                         |

A row whose JSONB fails the matching schema is surfaced as **invalid** in the UI and skipped by the
engine; it never crashes the consumer.

## Jev integration

- **Endpoint**: `POST /v1/systemone`; the gateway validates both directions and maps errors to
  `JevAuthError`, `JevRateLimitError`, `JevOverloadedError`, `JevValidationError`,
  `JevNetworkError`.
- **Primitives**: **Noul** (0..1, no confidence), **Choice** (2..255 labelled options, probabilities,
  confidence), **Score** (2..10 ordered levels, confidence).
- **Limits (jev-1.13.0)**: 64k tokens per request, 32k for state + the longest single question, text
  only; rate limits are dynamic, so they are configuration, never constants.
- **Cost**: input tokens only; the estimate/actual ratio is exported as a metric.
- **Pitfalls**: Jev reads literally and is unreliable at counting, arithmetic and date comparison.
  See [docs/JEV_NOTES.md](docs/JEV_NOTES.md) and [docs/RULE_AUTHORING.md](docs/RULE_AUTHORING.md).

`JEV_BASE_URL` is passed to the SDK explicitly (the SDK reads `TYPESAFE_BASE_URL`), which is what
lets the whole stack point at `apps/jev-mock` without code changes.

## Development

### Root scripts

| Command                             | Description                                                 |
| ----------------------------------- | ----------------------------------------------------------- |
| `pnpm typecheck`                    | Strict TypeScript across every workspace package            |
| `pnpm lint` / `pnpm lint:fix`       | ESLint                                                      |
| `pnpm format` / `pnpm format:check` | Prettier                                                    |
| `pnpm test`                         | Unit and component tests for every package                  |
| `pnpm build`                        | Build the packages that emit artifacts                      |
| `pnpm infra:up` / `pnpm infra:down` | Start/stop local infrastructure                             |
| `pnpm infra:topics`                 | Create/re-create the three topics                           |
| `pnpm infra:mock`                   | Start the optional jev-mock test double (profile `mock`)    |
| `pnpm test:integration`             | Integration suite (starts jev-mock; Testcontainers + Kafka) |
| `pnpm e2e`                          | Full end-to-end scenario (see below)                        |

### Per-package scripts

| Package                 | Notable scripts                                                                               |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| `@centurion/api`        | `dev`, `test`, `test:integration`, `test:e2e`, `db:generate`, `db:migrate`, `openapi`, `soak` |
| `@centurion/dashboard`  | `dev`, `build`, `test`, `test:e2e` (Playwright), `brand:assets`                               |
| `@centurion/client-lib` | `build` (ESM+CJS+types), `test`, `test:integration`, `example`                                |
| `@centurion/contracts`  | `test:coverage`                                                                               |
| `@centurion/jev-mock`   | `start`                                                                                       |

### Landing page and routing

`/` is a public landing page (`src/pages/LandingPage.tsx` with its sections in
`src/features/landing/`). It describes the pipeline, the guarantees, the rule model
and the API surface, then links into the app. The dashboard itself is mounted under
`/dashboard`, so the landing page can stay public and crawlable; the pre-existing
top-level paths (`/rules`, `/flags`, `/live`, `/actions`, `/status`) redirect to their
`/dashboard` equivalents so old bookmarks keep working.

The landing page is imported eagerly while every dashboard page is lazily loaded, so
the entry document does not pull in the app shell or open the SSE stream until
someone actually opens the dashboard. `LandingLayout` owns the landing navigation,
the skip link and the document title (the dashboard keeps the title from
`index.html`).

### Themes

Light and dark are the same tokens with different values, so no component knows
which theme is active. `src/index.css` declares every semantic name twice: once in
`:root` and once in `.dark`, and Tailwind's utilities read them through
`@theme inline` (`--color-surface: var(--c-surface)`), which is what lets a class
as ordinary as `bg-surface` follow the theme at runtime.

Two rules keep the dark theme honest:

- **Some surfaces never change.** The identity navy is the brand plate, so the
  sidebar panel, the mobile brand chip and the landing hero stay navy in both
  themes. Their type therefore cannot use themeable tokens: it uses `on-navy`,
  `on-navy-muted` and `on-navy-strong`, and `--c-on-brand` for the label on a
  cyan primary button (white on light, navy on dark).
- **The `navy-*` scale is fixed brand colour, not text colour.** Headings and
  subjects use `text-strong`, body copy `text-ink`/`text-ink-muted`/`text-ink-subtle`.
  Reaching for `text-navy-900` on a dark background is the bug this avoids.

The preference is `system` | `light` | `dark`, stored under
`centurion.theme` and cycled by `ThemeToggle` (sidebar footer, and the landing
header). `src/lib/theme.ts` owns the resolution rules; the inline script at the
top of `index.html` applies them before the first paint so a stored dark
preference never flashes a light page. `color-scheme` and the `theme-color` meta
tag follow the resolved theme, so form controls and the browser chrome match.

### Brand assets and theming

The dashboard is skinned from the Centurion visual identity. The raw design
deliverables live in `apps/dashboard/public/assets` and are never served to the
browser; `apps/dashboard/scripts/generate-brand-assets.py` derives the small PNGs
the app actually loads into `apps/dashboard/public/brand`:

| Asset                       | Used for                                                |
| --------------------------- | ------------------------------------------------------- |
| `mark.png`                  | the helmet mark alone, on light chrome and empty states |
| `logo-lockup.png`           | the official lockup: mark + "Centurion" + the tagline   |
| `icon-192` / `icon-512`     | install icons and the web manifest                      |
| `favicon.ico`, `-16`, `-32` | the browser tab, referenced from `index.html`           |
| `apple-touch-icon.png`      | the iOS home-screen icon                                |

The identity's tagline is **"From logs to action."** and its wordmark is
sentence-case _Centurion_ — both matter: the lockup is white type drawn for the
navy plate, so the sidebar panel and the mobile top bar show it on navy (the
mobile bar on a white surface wraps it in a navy chip), while light surfaces use
`mark.png` with the wordmark set in the app's own type.

```bash
pnpm --filter @centurion/dashboard brand:assets   # requires Pillow + NumPy
```

The palette itself is one file: `apps/dashboard/src/index.css`. It defines the
identity navy (`#021236`) and the cyan family the mark's gradient uses
(`#0c60f0 -> #00ccfc -> #00e2fa`), plus the semantic names (`surface`/`line`/`ink`,
`brand`, `success`/`danger`/`warning`/`info`) that every component consumes.
Re-skinning the dashboard — including the `.bg-brand-gradient` accent used on
cards, table headers and page headings — means editing those tokens, not the
components.

### Migrations

```bash
# after changing apps/api/src/db/schema.ts
pnpm --filter @centurion/api db:generate     # writes apps/api/drizzle/000x_*.sql
pnpm --filter @centurion/api db:migrate      # applies pending migrations
```

### Standards

- TypeScript strict, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`; **no `any`**, no unchecked
  casts in business code.
- Every external boundary (Kafka, HTTP, JSONB, Jev) is validated with the shared zod schemas.
- The rule engine is pure and has no I/O; business logic lives in hooks/contracts, never in React
  components.
- Commit messages follow `<task-id>: <summary>`.

## Testing

| Layer            | Command                                                          | What it covers                                                                                               |
| ---------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Unit / component | `pnpm test`                                                      | 343 tests across contracts, api, client-lib, jev-mock, dashboard                                             |
| Integration      | `pnpm test:integration`                                          | Testcontainers Postgres, real Kafka, repositories, executor, pipeline E2E, adversarial pack; starts jev-mock |
| HTTP E2E         | `pnpm e2e`                                                       | Real Kafka + Postgres + jev-mock, client-lib production, flags, signed webhook, live SSE                     |
| Frontend E2E     | `pnpm --filter @centurion/dashboard test:e2e`                    | Playwright smoke: create rule → verdict → live flag                                                          |
| Soak             | `SOAK_MESSAGES=10000 pnpm --filter @centurion/api soak`          | Injected latency + 429/529; zero loss, no duplicates, bounded heap                                           |
| Live Jev         | `JEV_LIVE_TESTS=1 pnpm --filter @centurion/api test:integration` | Opt-in real-API validation (requires `TYPESAFE_API_KEY`)                                                     |

<a id="coverage"></a>

### Coverage

`pnpm --filter @centurion/contracts test:coverage` enforces **100%** statements, branches,
functions and lines for the contracts package (including the rule engine). The thresholds are
checked in CI-style runs.

### Test doubles

`apps/jev-mock` is a deterministic fake of `POST /v1/systemone` used by the automated suites; the
dashboard uses MSW for component tests. Neither is required by the running system.

## Operations

- **Probes**: `GET /api/v1/health` (liveness) and `GET /api/v1/ready` (Postgres, Kafka, and Jev
  auth state). A 401 from Jev flips readiness to `not_ready` with an `auth_error` check.
- **Metrics**: lag, messages processed by status, Jev request latency, 429/529 counts, verdict
  counts, DLQ count, and the token estimate/actual ratio.
- **DLQ**: rejected messages carry `reason`, `original-topic` and `original-offset` headers.
- **Throttling**: on sustained 429/529 the consumer pauses and does not commit, so messages are
  redelivered rather than lost.
- **Key rotation**, backups and recovery procedures live in [docs/RUNBOOK.md](docs/RUNBOOK.md).

## Deployment

A minimal production checklist:

1. Run Postgres and Kafka (or a managed equivalent) and apply migrations.
2. Set `TYPESAFE_API_KEY`, `JEV_MODEL=jev-1.13.0`, and `SECRETS_ENCRYPTION_KEY` (base64 32 bytes).
3. Configure Kafka auth (`KAFKA_SSL`, `KAFKA_SASL_*`) and keep `CONSUMER_CONCURRENCY=1`.
4. Restrict webhooks with `WEBHOOK_ALLOWED_HOSTS`; keep `EXCERPT_CHARS` and `PERSIST_ALL_EVALUATIONS`
   conservative unless you need them.
5. Run a single `apps/api` instance (multi-instance SSE fan-out is a planned stretch goal), scrape
   `/metrics`, and alert on `not_ready` and DLQ growth.
6. Build the dashboard (`pnpm --filter @centurion/dashboard build`) and serve it behind the API.

## Troubleshooting

| Symptom                                                        | Likely cause / fix                                                                                        |
| -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `TYPESAFE_API_KEY is not configured` and `/ready` is not ready | Set the key in `.env`; the API loads the root `.env` via the `dev` script                                 |
| `401` / `authentication_error` from Jev                        | Wrong or expired key                                                                                      |
| `JEV_BASE_URL` appears ignored                                 | The SDK reads `TYPESAFE_BASE_URL`; Centurion passes `JEV_BASE_URL` explicitly — ensure you set the latter |
| Consumer connects but never receives                           | `KAFKA_TOPIC_RAW` differs from the producer topic, or the topic does not exist (`pnpm infra:topics`)      |
| Messages land in `logs.dlq`                                    | Inspect the `reason` header: `INVALID_ENVELOPE`, `UNSUPPORTED_SCHEMA_VERSION` or `OVERSIZE`               |
| Webhook action fails with a blocked address                    | Add the host to `WEBHOOK_ALLOWED_HOSTS` (private/loopback ranges are blocked by default)                  |
| `SECRETS_ENCRYPTION_KEY is not set` warning                    | Expected in dev; set it in production to encrypt secrets at rest                                          |
| KafkaJS `TimeoutNegativeWarning`                               | Benign warning emitted by kafkajs 2.2.4                                                                   |

## Design decisions

Every default taken from PLAN.md §2 and every deviation from the documentation is recorded in
[docs/DECISIONS.md](docs/DECISIONS.md). Highlights:

- Kafka client is **kafkajs** (Node 25 ABI constraint on the Confluent native client).
- TypeScript is pinned to 6.x because typescript-eslint does not support TS 7 yet.
- Rule enable/disable does not create a new version; content edits do.
- Empty scope lists mean "no restriction".
- The dashboard uses hand-written Tailwind primitives instead of the shadcn/ui generator.

## Roadmap and non-goals

**Non-goals for the MVP**: storing raw logs long-term, multi-tenant isolation/SSO/RBAC, client
libraries beyond TypeScript, and generating text with Jev (it does not generate text).

**Stretch goals**: composite AND/OR rules evaluated in code, a Noul relevance prefilter for large
states, multi-instance SSE fan-out via Postgres `LISTEN/NOTIFY`, OIDC behind the existing
`authenticate` hook, and more actions (Slack, email).

## Contributing

1. Create a branch and make the change in small, focused commits.
2. Keep the build green: `pnpm typecheck && pnpm lint && pnpm test`.
3. Add or update tests; contracts and the rule engine must stay at 100% coverage.
4. Validate every new external boundary with a schema from `@centurion/contracts`.
5. Open a pull request describing the motivation and the verification you ran.

Bug reports and feature requests are welcome; please include the relevant logs (redact secrets and
log payloads).

## Security

- The Jev key and database credentials live only in the backend; never commit secrets.
  `.env` is gitignored and `.env.example` is the only tracked env file.
- Webhook secrets are encrypted at rest and never returned by the API.
- Outbound webhooks are SSRF-guarded (loopback, private, link-local, CGNAT and reserved ranges are
  blocked unless allowlisted).
- All log content is treated as untrusted data; confidence gates protect high-risk actions.
- Found a vulnerability? Please report it privately to the maintainers rather than opening a public
  issue.

## License

No license file is included yet. Choose a license (for example MIT or Apache-2.0) and add a
`LICENSE` file before distributing the project or accepting external contributions.

## Acknowledgements

- [Jev](https://docs.typesafe.ai) for the model and API this project is built around.
- [Apache Kafka](https://kafka.apache.org), [PostgreSQL](https://www.postgresql.org),
  [Fastify](https://fastify.dev), [Drizzle](https://orm.drizzle.team), [zod](https://zod.dev),
  [React](https://react.dev), [Vite](https://vitejs.dev) and [Playwright](https://playwright.dev).
- The [shields.io](https://shields.io) badge service.
