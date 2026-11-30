---
title: Managed AI Service
status: implementable
authors:
  - '@schultzp2020'
owners:
  - '@backstage/maintainers'
project-areas:
  - core-maintainers
creation-date: 2026-11-20
---

# BEP: Managed AI Service

- [Summary](#summary)
- [Motivation](#motivation)
  - [Goals](#goals)
  - [Non-Goals](#non-goals)
- [Proposal](#proposal)
  - [The managed harness](#the-managed-harness)
  - [Guarded dispatch](#guarded-dispatch)
  - [Separation of responsibilities](#separation-of-responsibilities)
  - [System overview](#system-overview)
  - [Extension points and deployment boundaries](#extension-points-and-deployment-boundaries)
  - [Package layout](#package-layout)
- [API Design](#api-design)
  - [Service interface](#service-interface)
  - [Consumer examples](#consumer-examples)
  - [Harness lifecycle](#harness-lifecycle)
  - [Dispatch of a single attempt](#dispatch-of-a-single-attempt)
  - [Module registration](#module-registration)
- [Design Details](#design-details)
  - [Permissions and access control](#permissions-and-access-control)
  - [The decision journal](#the-decision-journal)
  - [Credentials and gateways](#credentials-and-gateways)
  - [Certified provider modules](#certified-provider-modules)
  - [Tool mediation](#tool-mediation)
  - [Storage, durability, and lease fencing](#storage-durability-and-lease-fencing)
  - [Configuration and observability](#configuration-and-observability)
  - [Test utilities](#test-utilities)
- [Limitations and Open Questions](#limitations-and-open-questions)
- [Release Plan](#release-plan)
- [Dependencies](#dependencies)
- [Alternatives](#alternatives)
  - [A second agent framework](#a-second-agent-framework)
  - [An AI SDK with a durable execution platform](#an-ai-sdk-with-a-durable-execution-platform)
  - [A model access service without durability](#a-model-access-service-without-durability)
  - [Command-based API instead of a harness](#command-based-api-instead-of-a-harness)
  - [A request-shaped credential vault](#a-request-shaped-credential-vault)
  - [Enforcing authorization above the transport layer](#enforcing-authorization-above-the-transport-layer)
  - [The auditor service as the journal](#the-auditor-service-as-the-journal)
  - [Per-plugin AI backends](#per-plugin-ai-backends)

## Summary

Backstage plugins increasingly need to call AI models, and today every plugin
solves the same problems independently: holding provider API keys, making raw
HTTP calls, inventing ad-hoc permission checks, and leaving no durable record of
what ran. For adopters, that produces credentials scattered across
configuration, inconsistent access controls, and no audit trail that holds up in
a security review.

This BEP proposes a managed AI service: a shared backend service that plugins
call instead of talking to model providers directly. A plugin opens a _harness_
for a session, and every model or tool call runs through a single guarded path.
The service evaluates Backstage permissions using the caller's own credentials,
resolves provider keys from scoped stores, verifies the request targets a
certified provider route, and writes the decision to an append-only journal
before anything leaves the process.

Under the hood, the service wraps
[Pi Durable](https://www.npmjs.com/package/@earendil-works/pi-durable).
Conversation, task, and streaming operations ship as Backstage-owned types in
`@backstage/ai-node` backed by Pi Durable, while the service handles identity,
permissions, credentials, storage, multi-instance ownership, and audit.
Everything the service controls fails closed: missing configuration,
uncertified routes, requests that cannot be inspected, and authorization or
storage errors all block dispatch before reaching a provider. (Backstage's
own default permission policy remains under adopter control; see
[Permissions and access control](#permissions-and-access-control).)

A reference implementation exists in
[#36983](https://github.com/backstage/backstage/pull/36983) across
`@backstage/ai-node` and its companion provider, backend, scaffolder, and
test-utility packages, with adopter documentation under
`docs/features/ai-service/`.

## Motivation

Plugins calling model providers typically read API keys straight from plugin
configuration or environment variables, which exposes those keys to the entire
plugin codebase. Rotating a key means tracking down every plugin that uses it,
and any misconfigured proxy or plugin bug risks leaking it.

Access control has the same fragmentation. Controlling which users, groups, or
plugins can invoke a given model or tool is left to each plugin and often
omitted. Adopters cannot express rules like "catalog maintainers may use
GPT-class models and nothing else" in the Backstage permission framework
alongside the rest of their policy.

Security-sensitive installations also need a durable record of who triggered a
model or tool call and whether it was allowed. Plugin-local logs mix with
operational output and give no pre-dispatch guarantees, and Backstage's core
auditor service writes through the logger, which is not a persistent ledger.

On top of the security gaps, OAuth token refresh, streaming, retries, tool
dispatch, and crash recovery are subtle to implement reliably. Without a shared
service, every plugin rebuilds that plumbing against different providers with
different failure modes.

Adopter-built and third-party AI plugins already cover chat UIs, notebooks,
MCP tooling, and agent workflows. Those backends typically proxy to external model
servers or agent stacks with feature-level permissions and no per-attempt
authorization, database fencing, or durable pre-dispatch journal. A
Backstage-native guarded execution service gives those plugins a shared,
policy-enforced runtime layer to build on.

### Goals

- Give backend plugins a managed, permission-checked path for AI model and tool
  dispatch using the caller's own Backstage credentials.
- Centralize provider credentials in scoped stores (`org` and `service` scopes
  in configuration, plus an encrypted per-user store in the database) so
  consuming plugins never handle raw keys.
- Record every allow and deny decision in an append-only durable journal before
  execution, with crash recovery and configurable retention, without storing
  prompts or completions.
- Expose conversation, task, fork, and streaming operations through
  Backstage-owned types, with no third-party types in the service interface,
  while allowing higher-level helpers to build solely on the public API.
- Support multiple providers through certified provider modules whose routes and
  response envelopes are validated, with custom gateways layered on top.
- Recover durably across backend restarts using the installation's existing
  database, with lease fencing so a stale instance cannot commit after another
  owner takes over.
- Ship as opt-in packages outside the core distribution, with nothing enabled
  until explicitly configured.
- Expose the service ref through the backend's core-API declaration pattern
  under an experimental namespace (for example `coreServices.experimental.ai`).

### Non-Goals

- Product UIs and workflows (chat interfaces, notebooks, RAG pipelines, agent
  visualizations). Those belong in consuming plugins.
- A new agent framework. Pi Durable remains the execution engine; the
  Backstage-owned types declare a guarded subset of its operations without
  reimplementing them.
- Model aliases or capability tiers. Plugins reference actual provider and
  model identifiers along with native reasoning settings.
- In-process plugin sandboxing. Backstage plugins share a process, so the
  service's guarantees cover its managed paths, not arbitrary HTTP calls made
  directly by a plugin.
- Exactly-once external effects. Interrupted work may be repeated, and the
  journal records uncertainty when an outcome is unknown.
- Prompt or completion logging. Request and response payloads never enter the
  journal.

## Proposal

### The managed harness

Plugins interact with the service through a plugin-scoped dependency,
`aiServiceRef` (declared under the experimental core namespace, for example
`coreServices.experimental.ai`), which exposes a single `openHarness` entry
point (see [Harness lifecycle](#harness-lifecycle)).

The harness is a restricted view over a shared, process-local Pi Durable
engine instance. The plugin supplies its session ID and reproducible
definitions; the service composes Backstage's database, auth, permissions,
lifecycle, and plugin metadata services, authenticates the caller, checks stored
session ownership, and acquires a database lease for the session.

Two boundaries keep the harness safe:

- Explicit lifecycle. Handles are reference-counted and must be released
  explicitly. Releasing a handle does not cancel admitted durable work, and any
  further calls on a released or lease-lost handle are rejected.
- Restricted API and single authority. Capabilities that could bypass the
  guard (raw providers, auth handles, mutable model registries) are omitted, and
  unsupported access fails closed. Opening a harness binds one immutable
  credentials object for the lifetime of that live namespace: concurrent
  requests for the same principal share the live namespace when they present
  the same credentials object, while presenting a different credentials object
  is rejected so two callers' credentials can never mix (see
  [Limitations and Open Questions](#limitations-and-open-questions)).

Higher-level helpers, such as the `ai:generate` and `ai:transform` scaffolder
actions in `@backstage/plugin-scaffolder-backend-module-ai`, are built strictly
on `openHarness` with no private backdoors.

### Guarded dispatch

When a plugin triggers a model or tool call (for example, a scaffolder template
running `ai:generate`), the service binds the request to a trusted operation
record containing the actor, plugin/session/conversation/call IDs, provider and
model, credential scope, lease fence, and abort controller.

Because Pi's provider-internal retries re-send requests beneath its Models
facade without re-entering the caller, checking permissions once per logical
call would only cover the first attempt. Instead, the service enforces the same
sequence on every network attempt through host-owned transport shims installed
after any caller-supplied options:

1. Validate the final request: verify the canonical destination, operation, and
   resolved model selection (including transformed payloads). Requests that
   cannot be inspected fail closed.
1. Recheck live permissions and credential generation for this attempt, so a
   grant revoked mid-flight stops subsequent retries.
1. Commit the decision and send intent to the durable journal. If authorization
   or journal persistence fails, nothing is sent and the logical operation
   latches as blocked so later retries cannot proceed under a stale decision.
1. Dispatch through the captured real transport to the certified provider
   module.
1. Journal the outcome (response status, stream end, abort, or error) separately
   from the send intent, and emit observability events.

Denials are recorded with no send intent. If the process crashes after step 4,
recovery leaves the unresolved intent as an _unknown outcome_ and does not guess
whether the provider completed the request.

### Separation of responsibilities

| Layer                               | Owns                                                                                                                                              | Does not own                                                 |
| :---------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :----------------------------------------------------------- |
| Core service (`@backstage/ai-node`) | Guard invariants, permission checks, scoped credential stores, decision journal, database storage adapter, lease fencing, observability interface | Provider wire protocols, access policy rules, chat/agent UIs |
| Provider and tool modules           | Certified routes, response envelope validation, pinned SDK adapters, tool declarations, module conformance suites                                 | Global guard ordering, credential storage, policy decisions  |
| Consuming plugins                   | Session definitions, prompts, workflows, UIs, explicit handle release                                                                             | Raw provider keys, transport interception, audit persistence |
| Installation adopters               | Provider/gateway configuration, Backstage permission policies, journal retention and redaction settings                                           | Building custom AI proxies or per-plugin audit plumbing      |

### System overview

```mermaid
flowchart LR
  subgraph consuming["Consuming plugin (scaffolder module)"]
    P[Plugin code] -->|"openHarness(session, caller credentials)"| HS
  end

  subgraph service["@backstage/ai-node (service core)"]
    HS["Managed harness<br/>admission: session ownership,<br/>ai.feature.use + ai.session.use"] --> GUARD
    GUARD[Operation guard<br/>bind trusted operation] --> PERM
    PERM["Per-attempt permission recheck<br/>ai.model.use / ai.tool.use"]
    GUARD --> CRED
    CRED[Scoped credential stores<br/>org / service / user + OAuth refresh]
    GUARD --> JRN
    JRN["Decision journal<br/>intent before send, outcomes after"]
    GUARD --> GF[Guarded fetch<br/>per-attempt enforcement]
    LEASE[Namespace lease + fencing]
    STORE[Knex storage adapter<br/>PostgreSQL / SQLite]
    JRN --- LEASE
    HS --- STORE
  end

  subgraph providers["Certified provider modules"]
    GF --> OAI["ai-node-provider-openai<br/>(Responses, SSE)"]
    GF --> ANT["ai-node-provider-anthropic"]
    GF --> AZR["ai-node-provider-azure"]
    GF --> GGL["ai-node-provider-google<br/>(isolated worker)"]
    GF --> TSR["ai-node-provider-typesafe<br/>openrouter, gateways"]
  end

  subgraph tools["Tool mediation"]
    GF -->|"tools.* ops"| MCP[HTTP tool servers<br/>MCP and peers]
    GUARD -->|"guarded local execution"| LOCAL[Local tools<br/>ai-node-shell]
  end

  BE["@backstage/plugin-ai-backend<br/>sessions, SSE, signals, health"] --> HS
  PERM --> PF[Backstage permission framework]
  CRED --> CFG[app-config secrets]
  JRN --> DB[(Installation database)]
  STORE --> DB
  LEASE --> DB

  OAI --> EXT[External model providers]
  ANT --> EXT
  AZR --> EXT
  GGL --> EXT
  TSR --> EXT
```

### Extension points and deployment boundaries

The guard, decision journal, storage adapter, and lease fencing are fixed core
invariants that every module is certified against. Providers, tools, extensions,
and credential adapters are registered at the composition root and run either
in the backend process, in an isolated worker thread, or remotely:

```mermaid
flowchart TB
  subgraph process["Backend process"]
    subgraph core["Service core (fixed, not pluggable)"]
      HS[Managed harness]
      GUARD[Operation guard<br/>rechecks, latching, intent-before-send]
      JRN[Decision journal]
      LEASE[Lease fencing]
      STORE[Knex storage adapter<br/>PostgreSQL / SQLite]
    end
    subgraph modules["Registered modules (pluggable, in-process)"]
      PROV[Provider modules<br/>openai, anthropic, azure, typesafe]
      LTOOLS[Local tool modules<br/>ai-node-shell]
      CODEMODE[Code-mode extension<br/>permission-checked]
      AUTH[Credential store adapters<br/>config, OIDC, Vault]
    end
    WORKER["Google provider worker<br/>worker thread, global-fetch shim"]
  end

  subgraph remote["Remote"]
    EXT[External model providers<br/>and gateways]
    MCP[HTTP tool servers<br/>MCP and peers]
    DB[(Installation database)]
    IDP[External identity and<br/>secret systems]
  end

  HS --> CODEMODE
  GUARD --> PROV
  GUARD -->|google| WORKER
  GUARD --> AUTH
  GUARD -->|"guarded local execution"| LTOOLS
  GUARD -->|"guarded transport"| MCP
  PROV --> EXT
  WORKER --> EXT
  AUTH --> IDP
  JRN --> DB
  STORE --> DB
  LEASE --> DB
```

Local tools and HTTP tool servers share the `ai-tool` permission model but run
through different enforcement paths: local tools execute under the guard inside
the backend process, while HTTP tool servers go through the guarded transport.
The Google provider is the only module isolated off the main thread; it runs in
a worker thread with its own global scope so global `fetch` can be shimmed for
an SDK that exposes no request-scoped hook.

### Package layout

| Package                                                                                                  | Role                                                                        |
| :------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------- |
| `@backstage/ai-node`                                                                                     | Service core: guard, journal, credentials, permission rules, Pi integration |
| `@backstage/ai-node-provider-anthropic` / `-openai` / `-azure` / `-google` / `-typesafe` / `-openrouter` | Certified provider modules                                                  |
| `@backstage/ai-node-shell`                                                                               | Reference local (raw shell) tool module                                     |
| `@backstage/ai-node-codemode`                                                                            | Sandboxed code-mode extension                                               |
| `@backstage/ai-node-test-utils`                                                                          | Journal harnesses, provider fixtures, typed transport and service doubles   |
| `@backstage/plugin-ai-backend`                                                                           | HTTP plugin: sessions, SSE, health, signals, notifications                  |
| `@backstage/plugin-ai-common`                                                                            | Permissions and resource types                                              |
| `@backstage/plugin-scaffolder-backend-module-ai`                                                         | `ai:generate` and `ai:transform` scaffolder actions                         |

## API Design

The service exposes seven public contracts. Converging on these interfaces is
the main decision for this BEP; internal storage, guard, and adapter code can
evolve behind them without breaking callers.

### Service interface

This is the complete TypeScript API the platform would maintain. It ships from
`packages/ai-node/src/contracts.ts` in the reference implementation. The
interface is Backstage-owned end to end: no third-party types appear in it.
Core services that leaked implementation libraries before (the database service
exposes Knex, the HTTP router exposes Express) turned every upstream major bump
into an ecosystem-wide breaking change, so Pi Durable types stay inside
`@backstage/ai-node`. Plugins that explicitly depend on Pi Durable can still
use it directly like any other library; the service's guarantees simply cover
its managed paths.

```ts
// @backstage/ai-node (alpha)
import type { BackstageCredentials } from '@backstage/backend-plugin-api';
import type { Config } from '@backstage/config';

/**
 * Low-level primitive for backend plugins. Every guarantee in this BEP runs
 * behind `openHarness`.
 */
export interface AiService {
  openHarness(options: OpenHarnessOptions): Promise<ManagedHarness>;
}

/**
 * The consumer's config root plus the path to its own section within it; a
 * plugin never reads another plugin's config.
 */
export type ConfigAtPath = Readonly<{ root: Config; path: string }>;

/** Harness features a plugin can request. */
export type AiFeatureName = 'tools' | 'codemode';

/**
 * Opaque context bound to one admission; carries the caller and cancellation
 * state that guarded operations run under.
 */
export type AiContext = object;

export type OpenHarnessOptions = Readonly<{
  /** Stable session identity; namespaces are keyed by (trusted pluginId, sessionId). */
  sessionId: string;
  /**
   * Config scoped to the plugin's own config path. There is no implicit or
   * required `ai.*` path; configuration errors name the plugin, exact path,
   * and offending field.
   */
  config: ConfigAtPath;
  /**
   * The original authenticated caller (user or service). Never substitute a
   * service identity on a user's behalf.
   */
  credentials: BackstageCredentials;
  /**
   * Reproducible plugin definitions (models, tools, prompts), matched by
   * version on reopen. Persisted sessions whose definitions cannot be
   * reconstructed stay blocked instead of resuming under substituted ones.
   */
  registry: AiRegistry;
  /** Version identifier for the registry above. */
  registryVersion: string;
  /**
   * Requested features (for example 'tools' or 'codemode'), each authorized
   * with `ai.feature.use` before the harness opens. When omitted, the harness
   * exposes no tools and no code-mode globals.
   */
  features?: readonly AiFeatureName[];
}>;

/**
 * Reference-counted session handle. `release()` is idempotent per acquisition
 * and never cancels admitted durable work; calls on a released handle reject.
 */
export interface ManagedHarness {
  /** Session, document, task, and lifecycle operations; see AiSession. */
  readonly session: AiSession;
  /** Conversation operations: submit, wait, watch, fork. */
  readonly conversation: AiConversation;
  /** Context bound to this admission, passed to session and conversation calls. */
  readonly context: AiContext;
  /** Guarded tool operations, permission-checked on every attempt. */
  readonly tools?: GuardedToolOperations;
  release(): Promise<void>;
}
```

The types a consumer needs for custom work are Backstage-owned declarations of
the guarded operation subset. Pi Durable implements them underneath through an
internal adapter behind the compile-checked allowlist of permitted Pi APIs,
so upstream type changes break our adapter at compile time instead of shifting
adopter-facing types:

```ts
/** Plugin-supplied definitions: models, tools, prompts, extensions. */
export interface AiRegistry {
  install(module: AiModule): void;
  uninstall(module: AiModule): void;
  snapshot(): AiRegistrySnapshot;
  subscribe(listener: () => void): () => void;
}

/** A named bundle the registry installs: tools, prompt sections, tasks. */
export type AiModule = Readonly<{
  name: string;
  /** Code-mode namespace of this module's tools: listed in the
   * code-mode section while this module is selected. */
  namespace?: { name: string; description: string; instructions?: string };
  tools?: readonly AiToolRegistration[];
  sections?: readonly AiPromptSection[];
  tasks?: readonly AiTaskDefinition[];
  /** Lifecycle and generation hooks, as Backstage-owned function types. */
  hooks?: readonly AiHookRegistration[];
  /** Middleware wraps applied where this module is selected. */
  wraps?: readonly AiWrap[];
}>;

/** Immutable view of one published registry state. */
export interface AiRegistrySnapshot {
  installed(): readonly AiModule[];
  tools(): readonly { module: AiModule; tool: AiToolRegistration }[];
  sections(): readonly { module: AiModule; section: AiPromptSection }[];
}

/** A durable conversation. */
export interface AiConversation {
  readonly id: AiConversationId;
  submit(draft: AiSubmissionDraft, context: AiContext): Promise<AiSubmission>;
  fork(
    at: AiEntryId,
    options: AiConversationOptions,
    context: AiContext,
  ): Promise<AiConversation>;
  watch(
    context: AiContext,
    window?: AiConversationWindow,
  ): Promise<AiConversationWatch>;
  abort(context: AiContext): Promise<void>;
  waitForIdle(context: AiContext): Promise<void>;
  configure(change: AiAgentChange, context: AiContext): Promise<void>;
  reset(handoff: string | undefined, context: AiContext): Promise<void>;
  compact(
    instructions: string | undefined,
    context: AiContext,
  ): Promise<AiTaskId>;
  commit<T>(
    change: (tx: AiTx) => T | Promise<T>,
    context: AiContext,
  ): Promise<T>;
  entries(
    query: AiEntryQuery,
    limit: number,
    cursor: AiCursor | undefined,
    context: AiContext,
  ): Promise<AiPage<AiEntryRecord, AiCursor>>;
}

/** Session, document, task, and lifecycle operations. */
export interface AiSession {
  readonly closed: Promise<AiSessionEnd>;
  root(context: AiContext): Promise<AiConversation>;
  conversation(
    id: AiConversationId,
    context: AiContext,
  ): Promise<AiConversation | undefined>;
  createConversation(
    options: AiConversationOptions,
    context: AiContext,
  ): Promise<AiConversation>;
  observeConversation(
    id: AiConversationId,
    listener: (view: AiConversationView) => void,
    context: AiContext,
  ): Promise<AiObservation<AiConversationView>>;
  commit<T>(
    change: (tx: AiTx) => T | Promise<T>,
    context: AiContext,
  ): Promise<T>;
  snapshot<T extends object>(
    token: AiDocToken<T>,
    context: AiContext,
  ): Promise<Readonly<T> | undefined>;
  snapshotAsOf<T extends object>(
    token: AiRewindableDocToken<T>,
    conversationId: AiConversationId,
    at: AiEntryId,
    context: AiContext,
  ): Promise<Readonly<T> | undefined>;
  watchDoc<T extends object>(
    token: AiDocToken<T>,
    context: AiContext,
  ): Promise<AiWatchHandle<Readonly<T>>>;
  observeDoc<T extends object>(
    token: AiDocToken<T>,
    listener: (view: Readonly<T>) => void,
    context: AiContext,
  ): Promise<AiObservation<Readonly<T>> | undefined>;
  observeCommits(listener: (entry: AiEntryRecord) => void): () => void;
  subscribeClose(listener: () => void): () => void;
  getTask(id: AiTaskId, context: AiContext): Promise<AiTaskRecord | undefined>;
  waitForTask(id: AiTaskId, context: AiContext): Promise<AiSettledTask>;
  abortTask(id: AiTaskId, context: AiContext): Promise<'marked' | 'terminal'>;
  /** Deliver a typed value to a sleeping task's wait key. */
  signal<T>(
    taskId: AiTaskId,
    token: AiSignalToken<T>,
    key: string,
    value: T,
    context: AiContext,
  ): Promise<AiSignalResult>;
  watchTaskGraph(context: AiContext): Promise<AiWatchHandle<AiTaskGraph>>;
  observeTaskGraph(
    listener: (graph: AiTaskGraph) => void,
  ): Promise<AiObservation<AiTaskGraph>>;
  submission(
    id: AiSubmissionId,
    context: AiContext,
  ): Promise<AiSubmission | undefined>;
  abortSubmission(
    id: AiSubmissionId,
    context: AiContext,
  ): Promise<'aborted' | 'already_placed' | 'settled' | 'not_found'>;
  waitForIdle(context: AiContext): Promise<void>;
  resume(): void;
  wake(): AiWake;
  inspect(context: AiContext): Promise<AiInspection>;
  usage(context: AiContext): Promise<AiUsage>;
}

/** Opaque identifiers. */
export type AiConversationId = string;
export type AiEntryId = string;
export type AiSubmissionId = string;
export type AiTaskId = string;

/** Provider and model resolved through the registry. */
export type AiModelRef = Readonly<{ provider: string; modelId: string }>;

export type AiThinkingLevel =
  | 'off'
  | 'minimal'
  | 'low'
  | 'medium'
  | 'high'
  | 'xhigh'
  | 'max';

/** Defines a typed signal kind for waking sleeping tasks: a unique name, a
 * positive version, a schema, and an optional migration from older stored
 * values. */
export function defineSignal<T>(spec: {
  name: string;
  version: number;
  schema: unknown;
  migrate?: (value: unknown, fromVersion: number) => T;
}): AiSignalToken<T>;

/** A typed signal kind: values of type `T` delivered under string keys to
 * sleeping tasks. */
export interface AiSignalToken<T> {
  readonly name: string;
  readonly version: number;
  key(key: string): { readonly signal: string; readonly key: string };
}

/** What a delivery did: delivered, duplicate key, schema-invalid value,
 * closed task or expired key, or no such task. */
export type AiSignalResult =
  | 'delivered'
  | 'duplicate'
  | 'invalid'
  | 'closed'
  | 'not_found';

/** What a plugin submits: user input, a document write, or a continue. */
export type AiSubmissionDraft =
  | {
      readonly type: 'input';
      readonly content: AiUserInput;
      /** What happens when the conversation is mid-turn. */
      readonly whenBusy?: 'steer' | 'followUp' | 'reject';
      /** Deliver the settled record to a sleeping task under this key. */
      readonly notify?: { taskId: AiTaskId; key: string };
    }
  | { readonly type: 'write'; readonly entry: AiEntryDraft }
  | { readonly type: 'continue' };

/** A placed submission the caller can settle or abort. */
export interface AiSubmission {
  readonly id: AiSubmissionId;
  status(context: AiContext): Promise<AiSubmissionRecord>;
  wait(context: AiContext): Promise<AiSettledSubmissionRecord>;
  abort(context: AiContext): Promise<'aborted' | 'already_placed' | 'settled'>;
}

/** Model and reasoning changes for a conversation. */
export type AiAgentChange = Readonly<{
  model?: AiModelRef | null;
  thinkingLevel?: AiThinkingLevel | null;
}>;

/** An attached observer: the value at attachment, and how to detach it. */
export type AiObservation<T> = Readonly<{
  readonly value: T;
  detach(): void;
}>;

/** Push-based view of a conversation or task graph. */
export interface AiWatchHandle<T> extends AsyncIterable<T> {
  close(): void;
}

export type AiConversationWatch = AiWatchHandle<AiConversationView>;

/** Guarded tool calls, present when the tools feature was granted. */
export interface GuardedToolOperations {
  callTool(input: {
    serverId: string;
    toolName: string;
    arguments: unknown;
    credentials: BackstageCredentials;
    caller?: Record<string, unknown>;
  }): Promise<unknown>;
}

/** One cataloged model a policy may allow or deny. */
export type AiModelDescriptor = Readonly<{
  provider: string;
  modelId: string;
  /** Certified adapter identifier of the provider module. */
  api?: string;
  /** Model type, for example 'chat', 'classifier', or 'image'. */
  type?: string;
  /** Context window in tokens. */
  contextWindow?: number;
  /** Output limit in tokens. */
  maxTokens?: number;
}>;

/** Authorized reads for a plugin's managed AI sessions. */
export interface AiHttpSupport {
  listModels(
    credentials: BackstageCredentials,
  ): Promise<readonly AiModelDescriptor[]>;
  listSessions(
    credentials: BackstageCredentials,
    options?: { cursor?: string; limit?: number },
  ): Promise<{ items: string[]; nextCursor?: string }>;
  assertSessionOwner(
    credentials: BackstageCredentials,
    sessionId: string,
  ): Promise<void>;
}

/** Journal reads: ai.audit.read plus session ownership. */
export interface AiAuditLog {
  read(
    credentials: BackstageCredentials,
    query: AiAuditQuery,
  ): Promise<AiAuditPage>;
}

export type AiAuditQuery = Readonly<{
  pluginId: string;
  sessionId: string;
  /** Opaque cursor from a previous page. */
  cursor?: string;
  /** Page size, 1 to 500; defaults to 100. */
  limit?: number;
}>;

export type AiAuditPage = Readonly<{
  readonly items: readonly AiAuditEventView[];
  readonly nextCursor?: string;
}>;

/** Creates the session-level definition registry. */
export function createAiRegistry(): AiRegistry;

/** One declared tool. */
export type ToolDeclaration = Readonly<{
  name: string;
  description?: string;
}>;

/** The result of one mediated tool dispatch. */
export type ToolCallResult = Readonly<{
  value: unknown;
  outcome: 'completed' | 'failed' | 'cancelled';
}>;

/**
 * A tool module: a local tool that runs in process (`run`), or an HTTP tool
 * server mediated through the guarded transport (`destination`,
 * `destinationTemplates`, `validateToolCall`, `adapter`).
 */
export type ToolModule = Readonly<{
  id: string;
  tools: readonly ToolDeclaration[];
  destination?(toolName: string): string;
  destinationTemplates?: readonly string[];
  validateToolCall?(
    envelope: ToolCallEnvelope,
    request: Request,
  ): Promise<void>;
  adapter?: Readonly<{
    kind: 'tool';
    invoke(input: ToolDispatchInput): Promise<ToolCallResult>;
  }>;
  run?(input: ToolDispatchInput): Promise<ToolCallResult>;
}>;

/**
 * A certified provider module, trimmed to its certification-critical
 * members; see [Certified provider modules](#certified-provider-modules).
 */
export type ProviderModule = Readonly<{
  id: string;
  certifiedOperations: readonly string[];
  destinationTemplates: readonly string[];
  validateEnvelope(operation: string, request: Request): Promise<void>;
}>;

/** Creates the composition-root module registry. */
export function createAiModuleRegistry(initial: {
  providerModules: readonly ProviderModule[];
  toolModules: readonly ToolModule[];
}): AiModuleRegistry;
```

Every mediated operation is a method on `AiSession` or `AiConversation`;
signatures may be refined during alpha while the operation set stays fixed.
All remaining referenced types are declared alongside these interfaces in
`@backstage/ai-node` with no Pi imports: message parts (`AiUserInput`), entry
and task records, document and conversation views, snapshots, wake and
inspection results, doc and session-end tokens, and the request and response
envelopes are plain JSON values, while tool, prompt-section, task, hook, and
wrap registrations carry functions using Backstage-owned shapes.
`createAiRegistry` builds the per-session definition registry passed to
`openHarness`, whereas `createAiModuleRegistry` builds the composition-root
registry of certified `ProviderModule` and `ToolModule` entries; the
overlapping names may be revisited during alpha. The transactional forms
(`admit` on conversations and the `tx` forms of `commit`) carry over behind the
same adapter. Companion read interfaces sit beside `AiService` in
`@backstage/ai-node`: `createAiHttpSupport` builds `AiHttpSupport` for
`@backstage/plugin-ai-backend` (model listing, session listing, and session
ownership), and `AiAuditLog` handles journal reads, including the
`GET /v1/sessions/:sessionId/audit` endpoint, under `ai.audit.read` plus
session ownership.

Tasks can also wait on typed signals defined with `defineSignal` (name,
version, schema, and optional migration). Callers deliver values through
`session.signal(taskId, token, key, value, context)` and receive a status
indicating whether the value was durably accepted, duplicated an existing key,
failed schema validation, or hit a closed or missing task. A sleeping task
wakes on the first listed key that holds a value, tools read signals through
their execution API inside the guard, and a submission can route its settled
record to a task's wait key via `notify`. Signals commit through the same
durable store as submissions, so a delivered signal survives a restart.

Owning the types also decouples consumer API stability from upstream Pi
breaking changes, so Pi can be upgraded or replaced behind the adapter once
the Backstage-owned types settle. The cost is the translation layer itself and
the discipline of keeping the owned API small. Single-request consumers such
as the `ai:generate` and `ai:transform` scaffolder actions stay single-shot
calls on the same primitive, and a plain request-response helper can sit on it
without changing the guarded path.

### Consumer examples

A catalog-assistant plugin exercising each capability a consumer touches:

```ts
// Declare what this plugin enables for the session (prompts, workflows, and
// bindings to registered tools); matched by version when a session reopens.
// Certified tool and provider modules register separately, at the backend
// composition root (see the authoring example below).
const registry = createAiRegistry();
registry.install(shellTools);
registry.install(catalogPrompts);

const { conversation, context, tools, release } = await ai.openHarness({
  sessionId,
  config,
  credentials, // the original authenticated caller
  registry,
  registryVersion: '1',
  features: ['tools'],
});

try {
  // Submit a prompt; the guard journals the intent before any send.
  await conversation.submit(
    { type: 'input', content: 'Summarize this catalog entity' },
    context,
  );

  // Stream the conversation while the turn runs.
  const watch = await conversation.watch(context);
  for await (const view of watch) {
    publish(view.messages.at(-1));
  }

  // Fork from the conversation's latest entry before a risky follow-up,
  // keeping the original branch untouched.
  const page = await conversation.entries({}, 1, undefined, context);
  const scratch = await conversation.fork(page.items.at(-1)!.id, {}, context);
  await scratch.submit(
    { type: 'input', content: 'Now draft action items' },
    context,
  );

  // Point the conversation at a different model.
  await conversation.configure(
    { model: { provider: 'anthropic', modelId: 'claude-sonnet-4.5' } },
    context,
  );

  // Call a registered tool through the guarded path (ai.tool.use per attempt).
  // Credentials must match the caller bound when the harness was opened.
  const hits = await tools?.callTool({
    serverId: 'docs',
    toolName: 'search',
    arguments: { query: 'bucket policy' },
    credentials,
  });

  // Cancel what is in flight; committed work stays committed.
  await conversation.abort(context);
} finally {
  // Ends the handle; admitted durable work keeps running.
  await release();
}
```

The same plugin (or the installation) can author the tools those calls
resolve to. A local tool runs in process on the backend host; an HTTP tool
server routes through the guarded transport with certified routes and envelope
validation:

```ts
// A local tool. Unsandboxed by design: it is host code with the backend's own
// privileges, so the guard authorizes each attempt with the caller's
// credentials and journals it by identity, but does not constrain what the
// function does.
const catalogLookup: ToolModule = {
  id: 'catalog',
  tools: [
    { name: 'lookupEntity', description: 'Fetch a catalog entity by ref' },
  ],
  async run(input) {
    const entity = await catalog.getEntityByName(input.arguments.ref);
    return { value: entity, outcome: 'completed' };
  },
};

// An HTTP tool server (for example, an MCP server), mediated end to end.
const docsSearch: ToolModule = {
  id: 'docs',
  tools: [{ name: 'search', description: 'Search the docs site' }],
  destination: toolName => `https://docs.example.com/mcp/${toolName}`,
  destinationTemplates: ['https://docs.example.com/mcp/*'],
  async validateToolCall(operation, request) {
    // Reject any final envelope outside the certified shape.
  },
  adapter: {
    kind: 'tool',
    async invoke(input) {
      // Dispatch to the server through the guarded fetch.
    },
  },
};

// Long-running tools checkpoint their progress through the same execution
// API and park: sleep until a deadline or a signal key, with the checkpoint
// restored and the run resumed after a crash or restart instead of
// re-executed from scratch. A registration can also declare how a cancelled
// call is cleaned up.

// Both register at the composition root, alongside provider modules.
const moduleRegistry = createAiModuleRegistry({
  providerModules: [anthropic],
  toolModules: [catalogLookup, docsSearch],
});
```

### Harness lifecycle

A plugin opens a harness once per session through `aiServiceRef` and receives a
Backstage-owned conversation surface plus an explicit release function (the
full call pattern is in [Consumer examples](#consumer-examples)):

```mermaid
sequenceDiagram
  participant PL as Consuming plugin
  participant AI as openHarness (aiServiceRef)
  participant PF as Permission framework
  participant DB as Database (ownership, lease)

  PL->>AI: openHarness(sessionId, credentials, definitions)
  AI->>DB: authenticate caller, check session ownership
  AI->>PF: ai.feature.use / ai.session.use (admission)
  alt denied
    AI-->>PL: reject: no harness, nothing admitted
  else admitted
    AI->>DB: acquire namespace lease (fence token)
    AI-->>PL: { session, conversation, context, tools, release }
    PL->>AI: conversation operations (submit, wait, watch, fork)
    Note over AI: every model/tool attempt runs guarded dispatch
    PL->>AI: release()
    Note over AI: handles are reference-counted, admitted durable work continues,<br/>and further calls on a released handle are rejected
  end
```

Admission binds one immutable credentials object for the lifetime of the live
namespace (see
[Limitations and Open Questions](#limitations-and-open-questions)). If the lease
is lost mid-session, handles are invalidated and in-flight work is aborted.

### Dispatch of a single attempt

Every network attempt, including provider-internal retries, runs the same
sequence so authorization and intent-before-send are enforced on each outbound
request:

```mermaid
sequenceDiagram
  participant H as Harness (conversation operation)
  participant G as Operation guard
  participant PF as Permission framework
  participant J as Decision journal
  participant M as Certified provider module
  participant X as External provider

  H->>G: model/tool attempt (trusted operation record)
  G->>G: validate final request (destination, operation, model)
  G->>PF: recheck ai.model.use / ai.tool.use (caller credentials)
  alt denied or validation fails
    G->>J: record denial (no send intent)
    G-->>H: blocked, latched so retries cannot reuse a stale decision
  else allowed
    G->>J: commit decision + send intent
    J-->>G: persisted: write failure blocks send
    G->>M: dispatch via captured real transport
    M->>X: network send
    M-->>G: response, stream end, or error
    G->>J: record outcome (separate row)
  end
```

### Module registration

Provider and tool modules extend the service through a single registration
interface; the core guard stays provider-agnostic:

```mermaid
flowchart LR
  subgraph module["Provider or tool module (module author)"]
    CERT[Certified routes<br/>destination templates]
    ENV[Response envelope validation]
    ADP[Pinned SDK adapter]
    TL[Tool declarations +<br/>permission mappings]
    CONF[Module conformance suite]
  end

  REG[Registration at the composition root]
  GUARD[Core guard<br/>ordering, rechecks, journal, latching]
  CAT[Permission-filtered<br/>model catalog]

  CERT --> REG
  ENV --> REG
  ADP --> REG
  TL --> REG
  CONF --> REG
  REG --> GUARD
  REG --> CAT
```

Adding a provider requires only module registration. A module ships only if
its conformance suite passes; routes outside its certified set are rejected
before dispatch.

| Interface                           | Contract                                                                                                        | Primary consumer            |
| :---------------------------------- | :-------------------------------------------------------------------------------------------------------------- | :-------------------------- |
| `openHarness`                       | Single entry point; admission checks, lease, guarded session and conversation handles, explicit release         | Consuming plugins           |
| Session and conversation operations | Backstage-owned session, document, conversation, task, fork, and stream types; Pi Durable implements underneath | Consuming plugins           |
| Module registration                 | Certified routes, envelope validation, pinned adapter, tools, conformance suite                                 | Module authors              |
| Model and session discovery         | Permission-filtered model listing and session ownership checks                                                  | Consuming plugins           |
| Settlement events                   | `ai.submissionSettled` and `ai.taskSettled` topics on the events service                                        | Consuming plugins           |
| Scoped credential stores            | `org`/`service` read-only from config, `user` encrypted in the database                                         | Adopters and administrators |
| Journal read                        | `ai.audit.read` plus session ownership; redacted, identity-only rows                                            | Auditors and tooling        |

## Design Details

### Permissions and access control

Model, tool, and feature access are modeled as Backstage permissions, so access
control stays in the RBAC or OPA policy setup installations already run and
audit. Five permissions cover the surface:

- `ai.feature.use` and `ai.session.use`: evaluated once at harness admission.
- `ai.model.use` and `ai.tool.use`: rechecked on every network or tool attempt
  (see [Guarded dispatch](#guarded-dispatch)).
- `ai.audit.read`: required alongside session ownership to read journal entries.

Fine-grained policies use the `ai-model` and `ai-tool` resource types with rules
including `isModel`, `isProvider`, `isTool`, `isPlugin`, and `isFeature`. The
service registers permissions and enforces checks at dispatch. Installations own
the policy.

The service always queries the injected Backstage permission evaluator with the
original caller's credentials and restrictions intact; service callers receive
no implicit bypass. Model discovery and listing run through the same permission
evaluator, so users only see models they are permitted to invoke.

One adopter caveat: while the service fails closed on validation, missing
configuration, and runtime errors, Backstage's own default permission policy is
open when no policy is configured (and a blanket `ALLOW` rule grants every
configured model). That matches how the rest of Backstage works; installations
that want restrictive AI access configure a permission policy, as they do for
other plugins.

Denials surface as errors naming the permission and the evaluated resource
attributes, so a plugin can distinguish a policy denial from a validation
failure. A handle whose lease was lost rejects further calls with its own
error, and a session blocked on recovery reports that state instead of
hanging.

### The decision journal

The journal is a dedicated, append-only Knex table and the authoritative audit
record. Each row records the redacted actor, plugin,
session/conversation/task/call IDs, definition and config versions,
provider/model, operation, attempt number, decision, and lease fence. Send
intent commits before network dispatch; denials are logged without a send
intent; outcomes and recovery events are written as separate rows. Crash
recovery leaves unresolved intents as _unknown outcome_.

Credentials, auth headers, prompts, raw payloads, and completions are excluded.
Retention and redaction rules are configurable per installation. Backstage's
core auditor service receives a best-effort mirror for operational visibility;
mirroring failures never affect committed journal rows, whereas a journal write
failure blocks dispatch.

Two scoping choices shape this design:

- Durability belongs to the service, not logging infrastructure. Because the
  core auditor writes through the logger, relying on it would push durable audit
  onto each adopter's log pipeline. A dedicated database table lets the service
  enforce intent-before-send directly.
- Identity-only audit over leaky content logging. Raw prompts and shell
  commands routinely contain tokens, connection strings, and sensitive paths.
  Regex-based redaction cannot guarantee those will never leak, so payload
  content is omitted to keep leaked secrets out of the audit table.

The journal is guaranteed to be append-only and crash-consistent, but we do not
claim cryptographic tamper-evidence; that would require integrity mechanisms
outside the scope of this design.

### Credentials and gateways

Backstage caller identity and provider account identity stay strictly separate:
a Backstage token is never used as a provider API key. Provider credentials live
in scoped stores:

- `org` and `service:<id>` scopes are loaded from installation configuration
  and exposed as read-only through the store interface (no silent mutation,
  deletion, or in-place rotation).
- `user:<id>` scopes are stored encrypted in the installation database using
  authenticated encryption with config-supplied key material, unique nonces, and
  key/algorithm versioning. Missing or invalid keys, corrupted ciphertext, and
  storage errors all fail closed.

Personal and service accounts are required from day one. Backing per-user
credentials with an encrypted database table lets installations enable them
immediately, without standing up new infrastructure or waiting on a general
Backstage secrets service. External identity providers or secret managers (such
as external OIDC providers or HashiCorp Vault) can still integrate as adapters
behind the store interface without coupling the core service to a single
vendor.

The `org` and `service:<id>` scopes intentionally mirror the shape of
[BEP-0014](../0014-connection-service/README.md) connection data, so a future
connection-service adapter can feed these stores without changes to the guard
or the credential kinds. What stays local is everything the connection service
explicitly excludes: the encrypted per-user store and guarded OAuth refresh
recorded in the journal, both of which must sit inside the dispatch path to
enforce per-attempt authorization.

OAuth token refreshes run as guarded operations recorded in the journal under
a cross-process `(scope, provider)` lock. Once a refresh starts, caller
cancellation does not abort it, because losing the only valid refresh token
is worse than completing the write. Custom AI gateways and enterprise
proxies (such as Cloudflare AI Gateway or OpenAI-compatible routers) are
supported by wrapping certified
provider modules onto path-prefixed base URLs without weakening route
certification.

### Certified provider modules

Provider-specific code (allowed destinations, response envelope shapes, pinned
SDK adapters, and a conformance suite) is packaged in one module per provider
family, while the core guard owns provider-agnostic invariants (ordering,
permission rechecks, intent-before-send, denial latching, and outcome
recording). Keeping provider specifics out of the core guard means adding a
provider only requires registering a module, with no edits to core packages.

Before every send, the guard checks the final destination against the module's
certified routes and rejects anything outside them. Because the transport shim
is installed after caller options and requests that cannot be inspected fail
closed, payload mutations, request overrides, or caller-supplied `fetch`
implementations cannot redirect a provider call or bypass envelope validation.

Transport coverage varies by provider family because Pi's underlying adapters
differ in what interception hooks they expose:

| Transport                           | Guarded?          | Mechanism                                                                                       |
| :---------------------------------- | :---------------- | :---------------------------------------------------------------------------------------------- |
| OpenAI Responses/Completions (HTTP) | Yes               | Injected request-scoped `fetch`                                                                 |
| OpenAI Codex SSE                    | Yes               | Injected `fetch` per retry iteration                                                            |
| OpenAI Codex WebSocket              | No (fails closed) | No pre-send async hook on reused sockets                                                        |
| Anthropic HTTP                      | Yes               | Injected `fetch`, incl. thread/strict-tool resends                                              |
| Google Gemini/Vertex (HTTP)         | Yes, via worker   | Worker-backed modules with a lifetime global-fetch shim; verified by pinned-SDK isolation tests |
| Amazon Bedrock                      | No (fails closed) | No request-handler hook to inject in the Pi adapter                                             |

The remaining shipped families, Azure and OpenAI-compatible routers such as
OpenRouter and custom gateways via `ai-node-provider-typesafe`, are plain HTTP
transports guarded by the same injected request-scoped `fetch` mechanism.

Unsupported transports fail closed until the upstream Pi adapter exposes a
request-level hook; the service does not reimplement provider wire protocols
internally. Where a provider SDK lacks a request-scoped hook, the service
isolates it at the runtime boundary (the Google provider runs in a worker with
a global-fetch shim). Enforcing at the transport layer keeps provider retries
enabled on all supported transports without letting a revoked grant ride a
retry. Native Pi OAuth auto-refresh is blocked in favor of the guarded refresh
path recorded in the journal.

### Tool mediation

Tools follow the same registration pattern as models: each module declares its
tools, permission mappings, and journal category, while the guard enforces
per-attempt checks on tool operations. Two tool categories ship initially:

- HTTP tool servers (such as MCP servers), mediated through the guarded
  transport.
- Local tools, operating under an identity-only audit boundary;
  `@backstage/ai-node-shell` is the reference raw-shell module.

Within the HTTP tool category, a certified `backstage:*` tool family targets
internal Backstage APIs. Instead of static `destinationTemplates`, those tools
resolve target base URLs through the discovery service and authenticate calls
on behalf of the original caller through Backstage's auth service and guarded
fetch, so catalog, scaffolder, and search tools need no per-plugin HTTP
configuration.

The sandboxed code-mode extension (`@backstage/ai-node-codemode`) is enabled
only when a harness declares a permission-checked feature request.
Classification calls use the same guarded dispatch path as any other model
operation, while authorization itself stays strictly deterministic: permission
decisions never depend on AI classifier output.

### Storage, durability, and lease fencing

Pi's `Storage` interface is implemented as a Knex adapter supporting PostgreSQL
and SQLite (`better-sqlite3`), verified against Pi's upstream conformance suite
on both dialects alongside real process-restart, crash, and stale-fence tests.
Namespaces are keyed by trusted plugin ID plus stable session ID, never a
caller-supplied plugin ID. The AI service tracks its schema migrations in a
dedicated ledger table separate from consuming plugins and honors
`database.migrations.skip`. In-memory databases are rejected when restart
durability is enabled.

Because Pi Durable expects a single writer per storage namespace and does not
provide cross-process locking, the service manages namespace leases in the same
database using monotonically increasing fence tokens, database-clock expiry, and
serialized acquire/renew/release updates on the lease row. Keeping leases in the
existing database avoids deploying a separate lock service, and scoping
namespaces to `(pluginId, sessionId)` lets independent sessions run
concurrently without serializing an entire plugin.

Every state-changing storage transaction and journal append checks that the
lease token is still current and unexpired inside the same database transaction.
If that check fails (for example, after a process pause or failover), local
handles are invalidated, in-flight work is aborted and drained, and the stale
owner cannot commit after a successor takes over.

Crash recovery distinguishes three states:

- Needs re-authentication: user-origin work stays paused until the user
  returns. A stored user reference is audit metadata, never a renewable
  credential, and is never escalated to service identity.
- Blocked definition: the persisted session's registry or configuration cannot
  be reconstructed.
- Unknown dispatch outcome: an outbound send was recorded before a crash with
  no matching outcome row.

In-process timers cannot deliver deadlines that land after a restart, so
parked tools and sleeping tasks store database-clock deadlines instead. One
backend-wide scheduled task registered with Backstage's scheduler service
scans namespaces for due deadlines and expired leases and calls `resume()`.
Automatic cross-restart resumption for persisted sessions depends on the
versioned resolver registration described in [Limitations and open
questions](#limitations-and-open-questions); until that lands, scheduled wakes
apply to namespaces whose owning plugin has reopened or registered a
resolver. Graceful shutdown drains admitted work and releases leases through a
lifecycle shutdown hook, so a clean stop leaves no fenced work behind.

Service-origin work resumes only under the originating plugin's own service
credentials. Across a backend restart, existing handles end while sessions
persist and reopen on demand once the owning plugin opens the namespace with a
matching registry. Configuration sets defaults only for new conversations
(including persisted model and thinking-level choices); reopening an existing
conversation
never resets its state or forks, and attempting to generate with no selected
model fails with actionable guidance.

### Configuration and observability

Nothing is enabled by default. Without explicit configuration, no providers are
registered; without a declared, permission-checked feature request, a harness
receives no tools and no code-mode globals. Configuration splits cleanly
between installation-level settings (configured providers, gateways, scoped
credentials, encryption keys, and journal retention) and per-plugin defaults.
Each consuming plugin chooses its own configuration path (there is no required
`ai.*` path for plugin defaults) and passes the root configuration plus that
path to `openHarness`. The schema at a plugin-selected path is:

```yaml
<plugin-chosen-path>:
  mode: service | interactive
  model:
    provider: <provider-id>
    modelId: <model-id>
  thinkingLevel: off | minimal | low | medium | high | xhigh | max
```

`mode: service` requires `model.provider` and `model.modelId`; the scaffolder
module, for example, reads `scaffolder.ai`. Credential kinds are opaque
to the core config schema and interpreted by the provider or auth modules that
consume them, so new credential kinds do not require core schema changes. The
generic backend's HTTP endpoints (login challenges, session status) are bound to
the initiating user, expire automatically, and never return stored credentials.

Metrics and health reporting subscribe to a typed event emitter (covering
denials, dispatch outcomes, lease contention, journal appends, and pruning),
keeping instrumentation out of the guard, journal, and storage code. Because watch handles are async iterables, a single adapter publishes
conversation and task-graph updates to the session owner's signals channel,
streams them to the submitter over SSE, and derives completion notifications
for disconnected clients from the same settle event.
Settlement also publishes `ai.submissionSettled` and `ai.taskSettled` on
Backstage's events service, so plugins such as catalog ingest, search
indexing, or scaffolder pipelines can react to finished AI work without
holding a harness handle.

### Test utilities

`@backstage/ai-node-test-utils` packages the verification tooling for plugin and
module authors: a journal harness running against the real durable journal on
both database dialects, `SIGKILL` crash fixtures, provider fixtures with
migration loading, and typed transport and service doubles (including real
`Response` builders for streamed SSE and envelope-aware permission and lifecycle
doubles).

## Limitations and Open Questions

Several known limitations remain in the current design. Each is either an
explicit boundary of what the service guarantees or follow-up work required
before graduation:

1. Attributing concurrent or queued work inside a shared engine. Pi's scheduler
   captures the open-time context, which is not enough to correlate every
   queued, concurrent, nested, or resumed call back to its authorizing caller.
   Until a verified identity-propagation mechanism exists, the service enforces
   a single-authority boundary per live namespace: one immutable credentials
   object per namespace, rejecting later opens with a different credentials
   object even for the same principal.
1. Database fencing cannot atomically fence a third-party network send. A
   process can pass its fenced journal transaction, stall, lose its lease, and
   then resume sending the HTTP request; external providers do not verify our
   database fence. Abort handling, lease renewal, and pre-send checks shrink
   this window but cannot eliminate it. Callers should treat external effects as
   potentially overlapping and rely on idempotency or reconciliation where
   needed.
1. OAuth token rotation is not transactional with local storage. A provider can
   invalidate the old refresh token and the process can crash before the new
   token commits. Uncertain rotations surface a re-login-required state; we do
   not promise lossless or exactly-once refresh.
1. The guarded operation surface is still alpha. Declaring the operation
   subset as Backstage-owned types works, but the exact allowed subset may
   evolve while the API is in alpha.
1. No cross-plugin routing interface yet. The generic backend's plugin-scoped
   database cannot automatically inspect another plugin's sessions or personal
   credentials. Generic endpoints do not claim cross-plugin discovery or session
   status until an explicitly authorized routing interface is designed.
1. Startup recovery cannot yet re-read consuming plugins' registries. Persisted
   state cannot reconstruct closures or injected dependencies, and the default
   integration keeps the startup resolver set empty so recovery marks persisted
   sessions as blocked instead of resuming them under substituted definitions.
   Sessions still reopen on demand once the owning plugin opens its namespace
   with a matching registry. Supporting stable, versioned resolver registration
   for automatic startup resumption is remaining work.
1. Policies cannot express the split between local and HTTP tools. Both share
   the `ai.tool.use` permission with `isTool` and `isPlugin` rules, so a policy
   that wants to allow HTTP tools while denying local execution (or the
   reverse) currently has to enumerate tool IDs. Whether to solve this with a
   locality attribute on `ai-tool` or a separate resource kind for internal
   tools is an open question. Backstage's MCP server draws the same
   internal/external line (modeling internal tools as Actions), so the
   vocabulary should be settled alongside that work. Either option is additive
   and preserves existing policies.

## Release Plan

The service ships as opt-in packages outside the core Backstage distribution
(`yarn add` plus configuration, documented in `docs/features/ai-service/`).
The ref follows the backend's core-API declaration pattern instead of a
standalone package namespace: it is exposed under an experimental core
namespace (for example `coreServices.experimental.ai`), matching how the
frontend system groups platform-adjacent APIs under `coreApis.internal`. All
runtime packages are new, and the only planned change to an existing core
package is declaring that experimental ref, so existing installations see no
behavior change and rolling back means removing the new packages. Core
guarantees (per-attempt enforcement, a durable decision journal, and crash
recovery) ship in the initial release, subject to the boundaries in
[Limitations and Open Questions](#limitations-and-open-questions).

All new service exports ship under `/alpha` entry points, and the Pi Durable
dependency follows Pi's 1.x line while upstream Pi remains
experimental. Because Pi Durable is the runtime engine underneath, the service
stays experimental until Pi Durable reaches a stable release and the
Backstage-owned operation types have settled.

The reference implementation in
[#36983](https://github.com/backstage/backstage/pull/36983) already includes the
service core (storage adapter, scoped credential stores, guard, journal,
leases), the provider-module registration interface, configuration source,
guarded OAuth operations, certified provider modules (including the
worker-isolated Google provider), tool registration, key rotation, the
observability event interface, journal-based usage accounting, and the scaffolder
actions as the first consumer.

Remaining work before graduation:

- Design and add the cross-plugin routing interface (limitation 5).
- Support versioned resolver registration for consuming plugins to enable
  automatic startup resumption (limitation 6).
- Add guarded transport support for Codex WebSocket and Amazon Bedrock. Each
  stays denied in the dispatch matrix until it passes the per-module conformance
  suite with per-attempt enforcement verified.
- Graduate `/alpha` exports and promote the service ref out of the experimental
  namespace once Pi Durable is no longer experimental and the Backstage-owned
  operation types have settled.

## Dependencies

- Pi Durable (`@earendil-works/pi-durable`, `pi-ai`, `chord`): the execution
  engine, tracked within Pi's 1.x line, where the compile-checked allowlist
  makes any breaking change fail the build. Pi is ESM-only and requires
  Node >= 22.19.0; compatibility with the Backstage backend build (CJS
  emission importing ESM dependencies) is handled by existing CLI runtime
  transforms and verified in the test matrix.
- Backstage permission framework: all authorization, with no implicit bypass
  for service callers.
- Backstage core services: database, auth, discovery, lifecycle, scheduler,
  signals, events, notifications,
  plugin metadata, plus the auditor service as a best-effort mirror.
- [BEP-0013: AI skills for Backstage development](../0013-backstage-ai/README.md):
  complementary; BEP-0013 covers AI-assisted development guidance, while this
  BEP provides the runtime execution service.
- [BEP-0014: Connection Service](../0014-connection-service/README.md):
  complementary; once available, connection types can feed the `org` and
  `service:<id>` credential stores through the store interface, while encrypted
  user credentials and guarded OAuth refresh remain in the AI service (see
  [Credentials and gateways](#credentials-and-gateways)).
- Provider SDKs pinned by each provider module (OpenAI, Anthropic, Google GenAI,
  and peers).

## Alternatives

### A second agent framework

We considered building a Backstage-native agent runtime from scratch with
normalized model abstractions, our own conversation/task state machine, and
custom provider adapters. That would shift maintenance effort toward re-solving
streaming, retries, forks, and replay (problems Pi Durable already solves)
instead of focusing on identity, permissions, credentials, durability, and
audit. Wrapping Pi keeps upstream improvements behind Backstage-owned types. A
compile-checked allowlist of permitted Pi APIs makes upstream drift fail the
build instead of changing behavior silently.

### An AI SDK with a durable execution platform

Durability and traceability were the first requirements, and they rule out
plain model SDKs: long-running agent work must resume after a crash, and every
dispatch decision must be recorded before it takes effect. That left two
candidates: Pi Durable, or a model SDK such as the Vercel AI SDK paired with a
durable execution platform such as Temporal.

The pairing meets both requirements, but it asks installations to deploy and
operate a separate execution platform, and the model SDK on top still needs
its own durable state layer. Pi Durable runs on the installation's existing
database through its `Storage` interface with fewer dependencies, and wrapping
a single engine keeps the guarded boundary in one place instead of spanning an
SDK and a workflow platform.

Vercel's own experimental
[durable-harness](https://github.com/vercel-labs/durable-harness) package for
running durable coding agents follows the same pattern, building its
recommended mode on Pi Durable despite Vercel maintaining the AI SDK.

### A model access service without durability

[PR #33906](https://github.com/backstage/backstage/pull/33906) proposed a
`coreServices.aiModels` service: provider-agnostic model access for backend
plugins, with the AI SDK as the transport layer, provider families contributed
through a multiton factory ref, and all provider configuration under a single
`ai.providers.*` key. The proposal was closed without merging.

It overlaps with this BEP where the community already agrees: centralized
provider configuration, provider families registered as factories, and
capabilities enabled only when configured. Its design stopped at stateless
model access: tool execution, agent execution engines, and durable execution
were explicitly excluded, and it defined no per-attempt authorization or
pre-dispatch journal. Because this BEP requires crash recovery, per-attempt
authorization, and pre-dispatch journal records across both models and tools,
model access stays inside the guarded dispatch path instead of living in a
standalone service.

### Command-based API instead of a harness

Instead of `openHarness` returning conversation operations, every interaction
could go through a typed command interface (`execute({ command })`). Representing
transactions, streaming, typed documents, and extensions as serializable
commands would duplicate the entire engine surface and introduce new
serialization and unknown-command failure modes. Exposing direct conversation
operations on the harness does not prevent an HTTP layer from providing a
command-oriented API on top, which is what `@backstage/plugin-ai-backend`
already does.

### A request-shaped credential vault

A single entry point like
`vault.perform({ principal, action: 'read' | 'refresh' | ... })` looks simpler
on the surface than scoped stores. In practice, it forces the host to
reimplement per-scope mutation serialization behind string action names, loses
type correlation, and mixes remote OAuth side effects with simple credential
reads. Binding the scope once at the store interface keeps locking local and
makes the store directly reusable.

### Enforcing authorization above the transport layer

We evaluated two ways to keep authorization out of the HTTP transport layer:

- Caller-managed permit tickets that adapters attach before sending. This
  pushes enforcement onto every adapter author across every error and retry
  path, and ticket checks still cannot be atomic with third-party dispatch.
- Disabling provider-internal retries so every network attempt maps to a fresh
  logical call. This sacrifices resilience without solving attribution.

Enforcing inside the transport layer (guarded fetch) avoids both drawbacks:
forgetting to check is impossible because there is no other path to the network,
provider retries stay enabled for resilience, and denials latch so a later retry
cannot slip through under a stale decision.

### The auditor service as the journal

Writing audit records exclusively through Backstage's core auditor service would
avoid adding new database tables. However, the core auditor writes through the
logger, so it is neither durable nor append-only and cannot enforce
intent-before-send where a persistence failure blocks dispatch. Keeping a
dedicated journal table and treating the auditor service as a best-effort mirror
satisfies both durability and operational logging.

### Per-plugin AI backends

Having each plugin ship its own AI backend with its own keys and checks (the
common pattern today) leaves adopters with the scattered credentials,
inconsistent authorization, and missing pre-dispatch audit described in
[Motivation](#motivation). A shared managed service still supports
plugin-specific AI backends and chat UIs on top; they simply delegate
model and tool dispatch to the service instead of rebuilding the plumbing.
