---
title: Plugin Contribution Guidelines for Kestra
h1: How to Contribute to Kestra Plugins the Right Way
description: Guidelines for contributing to Kestra plugins. Covers PR rules, code quality, task lifecycle, HTTP and JSON conventions, test requirements, and how to add new plugins.
sidebarTitle: Contribution Guidelines
icon: /src/contents/docs/icons/dev.svg
---

This page outlines the guidelines to follow when contributing to **Kestra plugins**.

It helps ensure contributions are:
- easy to review
- easy to QA
- consistent with Kestra conventions
- safe and maintainable over time

---

## General Guidelines

Follow these baseline rules for every pull request.

- PR title and commits follow [conventional commits](https://www.conventionalcommits.org/en/v1.0.0/).
- Add a `closes #ISSUE_ID` or `fixes #ISSUE_ID` in the description if the PR relates to an opened issue.
- Documentation updated (plugin docs from `@Schema` for properties and outputs, `@Plugin` with examples, `README.md` file with basic knowledge and specifics).
- Setup instructions included if needed (API keys, accounts, etc.).
- Prefix all rendered properties by `r` not `rendered` (e.g., `rHost`).
- Use `runContext.logger()` to log important information with the right level (DEBUG, INFO, WARN, or ERROR), without leaking secrets in the message.
- Use `var` for local variables whenever the type is already obvious from the right-hand side; keep an explicit type only when it improves readability or resolves ambiguity.
- Default to no code comments. Only add one when the *why* is non-obvious (a hidden constraint, a subtle invariant, a workaround for an external bug); never restate what the code already says.
- Avoid reflection (`Class.forName`, `getMethod`, `getDeclaredField`, `setAccessible`, `MethodHandles` lookups by name). It hides calls from the compiler, so a renamed or re-typed core or SDK method breaks at runtime instead of at build time. Call the API directly. Use reflection only when no typed alternative exists, and justify it in the PR description.

---

## Supporting multiple Kestra versions

When a change needs a core API that differs between Kestra 1.3.x and 2.0.x, bump `kestraVersion` in `gradle.properties` to the 2.0.x line and call the 2.0 API directly. Do not keep the plugin on 1.3.x by picking the API at runtime through reflection: the code compiles against one signature, invokes another by name, and breaks silently on the next core change.

Bump `kestraVersion` to the latest released patch of its current line in every plugin PR, even when the issue is unrelated (1.3.x to the latest 1.3.PATCH, 2.0.x to the latest 2.0.PATCH). Put it in its own `chore(deps): bump kestraVersion to <version>` commit. This ships core security updates without rolling out every plugin just for a bump. Skip `-SNAPSHOT` versions. If the bump breaks the build and the fix is not trivial, drop the commit and say so in the PR description.

---

## Task and Trigger Lifecycle

A [`RunnableTask`](../03.task/index.md) also implements `WorkerJobLifecycle`, which ships no-op `kill()` (execution killed or timed out) and `stop()` (graceful worker shutdown) hooks. Both may run on a different thread than `run()`.

- **Override `kill()`** whenever the task holds a remote, cancellable resource that keeps running or billing after the Kestra execution stops: a submitted job ID, a running query, a spawned process, an open stream. Leaving the default no-op orphans that resource on SLA kill or manual kill.
- Store the cancellation logic behind an `AtomicReference<Runnable>` set once the remote resource ID is known, and guard it with a `compareAndSet` so a duplicate or racing kill signal is a no-op:

```java
private final AtomicReference<Runnable> killable = new AtomicReference<>();
private final AtomicBoolean isKilled = new AtomicBoolean(false);

// once the remote resource id is known, inside run():
killable.set(() -> cancelRemoteResource(runContext, resourceId));

@Override
public void kill() {
    if (isKilled.compareAndSet(false, true)) {
        Optional.ofNullable(killable.get()).ifPresent(Runnable::run);
    }
}
```

- `kill()` and `stop()` must never throw or block: catch and log cancellation failures instead of propagating them.
- Only override `stop()` too when a graceful shutdown should equally avoid orphaning the resource — typically the same cancellation logic as `kill()`.
- Prefer a shared base class when several tasks in a plugin submit the same kind of cancellable job: implement the hook once instead of duplicating it per task.
- Annotate mutable lifecycle fields (`AtomicBoolean`, `AtomicReference`, `CountDownLatch`, …) with `@EqualsAndHashCode.Exclude` and `@ToString.Exclude` — they are runtime state, not part of the task's declarative identity.

### Task durability (checkpoints)

From Kestra 2.1, a task can persist small recovery points through `runContext.checkpoints()` (`get(key)`, `set(key, value)`, `list()`). Checkpoints are scoped to the task run, survive a worker crash, restart or task retry, and are purged with the execution.

- **Use checkpoints when a task starts remote work it cannot cheaply redo and has no other way to find it again**: a submitted job ID (Spark, BigQuery, Dataproc, EMR, Glue, Databricks run, Airbyte or Fivetran sync, dbt Cloud run, batch API), or a pagination cursor or offset for a long export. Skip them when the remote system already lets you look the work up (labels, a deterministic ID, an idempotency key) or when redoing it is cheap.
- **Pattern for a remote job**: right after the job ID is known, call `runContext.checkpoints().set("jobId", id)`. At the start of `run()`, read `checkpoints().get("jobId")`. If present, fetch the job state and reattach (still running), build the outputs (succeeded), or submit a new job and overwrite the checkpoint (failed, cancelled, unknown).
- **`kill()` still cancels the remote job**: checkpoints complement the kill and stop hooks, they do not replace them. A task that stores a job ID in a checkpoint should also read it in `kill()` when the in-memory handle is missing.
- **Store only IDs and cursors**: never secrets, tokens or large payloads. Values are strings.
- **Script and CLI tasks**: a task extending `AbstractExecScript` already has a `durable` property. A task that builds a `CommandsWrapper` itself must declare `@PluginProperty(beta = true, group = "execution") Property<Boolean> durable = Property.ofValue(false)` and forward it with `.withDurable(...)`. Checkpoints are then exposed to the script as `CHECKPOINTS_<KEY>` environment variables and written back with the `::{"checkpoints": {"key": "value"}}::` log syntax.
- **Version**: `runContext.checkpoints()` and `CommandsWrapper.withDurable` do not exist before Kestra 2.1. Bump `kestraVersion` to the 2.1 line and never bridge with reflection, as described in the version compatibility rule above.

Without a checkpoint, a retry after a worker crash submits a second job while the first keeps running and billing, or restarts a multi-hour export from zero.

When a service ships both a polling [`Trigger`](../04.trigger/index.md) and a `RealtimeTrigger`, extract a shared `Abstract<Service>Trigger extends AbstractTrigger implements <Service>ConnectionInterface` that holds the connection properties and client factory, so both triggers inherit them instead of redeclaring each field. A `Task` and a `Trigger` for the same service cannot share a superclass, so connection properties are an accepted exception — keep the two declarations in lockstep (same validation, defaults, `@Schema` wording, and secret annotations on both copies).

**Polling triggers must never re-fire on an item they already delivered.** Persist a watermark (last-seen ID, sequence number, or timestamp) in the flow's namespace KV Store (`runContext.namespaceKv(namespace)`) and advance it on every poll, not only when the trigger fires. If the KV key concatenates several identifiers, length-prefix each segment (e.g. `svc_watermark_<flowId.length()>_<flowId>_<triggerId>`) so a plain `_` join can't let `("ab", "c")` and `("a", "bc")` collide onto the same key.

---

## Stateless tasks and triggers

Keep tasks and triggers **stateless**. Each `run()` or `evaluate()` call builds what it needs from its rendered properties, uses it, and releases it before returning. A task instance is a declarative definition: it can be re-created, run on any worker, and run many times in parallel, so nothing may survive between runs.

Do not keep any of these on a task or trigger, or in a `static` field:

- A connection pool (JDBC/HikariCP, HTTP, Redis, broker).
- A long-lived or cached client or SDK instance shared across runs.
- An open session, socket, or file handle.
- A cache, a counter, or a "last seen" value held in memory.
- Any other mutable field that one run writes and a later run reads.

Instead:

- Create the client inside `run()` and close it in a `try-with-resources` or `finally` block, so it never outlives the run.
- Persist state that must survive between runs outside the JVM, in the namespace KV Store (see the polling watermark rule above) or in internal storage.
- A realtime trigger may hold a connection for the life of the trigger, but it must free the connection on stop and rebuild it from its properties on restart.

The only instance fields allowed are the `kill()` and `stop()` lifecycle handles described above, and they are not shared across runs.

A pool or cached client tied to a task instance leaks connections when the instance is dropped, breaks when the same task runs on another worker or in parallel, and goes stale when properties are re-rendered.

---

## Properties

Ensure properties are declared and validated consistently.

- Prefer the `Property<T>` carrier type; use `@PluginProperty(dynamic = true)` only when dynamic rendering is required on a legacy `String` field — never on new code.
- **Every property must declare a group** via `@PluginProperty(group = "...")`. Use the standard groups below; introduce a custom group (e.g. `"logging"`, `"schema registry"`) only when none of the standard ones fit.

  | Group | What belongs here |
  |---|---|
  | `"main"` | Required properties and primary-intent properties (sql, query, prompt, commands, script, action, …) |
  | `"connection"` | Endpoint, account, and authentication properties |
  | `"source"` | Input origin and source location |
  | `"processing"` | Filtering, selection, and data-shaping options |
  | `"execution"` | Runner/runtime/environment controls |
  | `"destination"` | Output destination and write target |
  | `"reliability"` | Retries, failure handling, safety and consistency knobs |
  | `"advanced"` | Expert-level or rarely-changed options |

- Mandatory properties must be annotated with `@NotNull` and checked during the rendering.
- If a property has a default value, render it with `.orElse(THE_DEFAULT_VALUE)`, never `.orElseThrow()` — `orElseThrow()` defeats the declared default by forcing the user to set a property that was supposed to be optional.
- Any property that caps a count, a duration, a batch size, or otherwise expresses a numeric range must declare a sensible default and enforce valid bounds with `@Min` / `@Max` (or an equivalent Bean Validation constraint). Document the bounds and default in `@Schema(description = ...)`.
- Prefer a single enum property over two boolean flags that encode mutually exclusive modes (e.g. `FetchType`, `CompressionType`). Enums also render as an autocompleted dropdown in the Kestra UI.
- **Never convert an existing `String` property to an enum type**: existing flows may pass arbitrary or templated values through it, and narrowing it to an enum breaks deserialization for any value outside the enum set. Enums are for new properties only.
- You can model JSON with a simple `Property<Map<String, Object>>`.
- Inputs that accept either an inline list or a `kestra://` internal-storage URI (a batch of records, rows, messages, …) must use `io.kestra.core.models.property.Data` — never hand-roll URI detection or ION/NDJSON parsing.
- `version` is a reserved property name — never use it in custom plugins; it conflicts with Kestra internals.
- Never reuse a base-class property name with a different type. These names keep the meaning and type they have in the base class, even if your task does not extend it yet:
  - `Task`: `id`, `type`, `version`, `description`, `retry`, `timeout`, `disabled`, `workerSelector`, `logLevel`, `allowFailure`, `allowWarning`, `logToFile`, `runIf`, `taskCache`, `assets`.
  - `AbstractExecScript`: `runner`, `taskRunner`, `containerImage`, `docker`, `beforeCommands`, `env`, `interpreter`, `failFast`, `warningOnStdErr`, `namespaceFiles`, `inputFiles`, `outputFiles`, `outputDirectory`, `executionContext`, `targetOS`, `durable`.

  For example, `env` is always `Property<Map<String, String>>`. A task that declares `env` as a nested object can never extend `AbstractExecScript` (and inherit features such as `durable`) without a breaking rename. Name task-specific configuration after what it holds instead.

### Secret properties

- Secret properties (passwords, API keys, API tokens, private keys, and any credential) **must** be annotated with `@PluginProperty(secret = true)` to enable masking in logs and the UI. Omitting it on a secret property is a security defect.
- **Every secret field must also carry `@ToString.Exclude`** (and `@EqualsAndHashCode.Exclude` if the field type has no meaningful equality). `@PluginProperty(secret = true)` only masks the value in the schema and UI — it does not stop Lombok's generated `toString()` from printing the raw value, which would leak the token in worker debug logs or exception dumps. This applies to both a task and its sibling trigger when a secret field is redeclared on each.

---

## HTTP

Use the shared HTTP client for all outbound requests.

- Must use Kestra's internal HTTP client from `io.kestra.core.http.client`, unless an official or well-maintained SDK is explicitly required — prefer the SDK over raw HTTP calls when one is specified.
- Handle timeouts, non-2xx responses, and partial failures explicitly.
- Guard against a null or empty response body before typed deserialization: a `200` with an empty body still reaches the mapper and throws a raw, unhelpful error. Default to an empty collection or fail with a clear `"empty response from <Service> API"` message, applied consistently across every call site that parses the same endpoint shape.
- Never hand-roll a retry loop or use `io.kestra.core.utils.RetryUtils`. Tasks that expose `HttpConfiguration` get retry through `options.retry` (constant, exponential or random policy, plus `retryOn*` status codes and transport failures), available from Kestra 1.3.42 and 2.1. Core has no `Retry-After` hook, so a plugin that needs one documents the exception in its PR.
- Log meaningful context without leaking secrets.

---

## JSON

Use the standard serializers and avoid breaking changes from upstream APIs.

- Must use Jackson mappers provided by core (`io.kestra.core.serializers`).
- Add `@JsonIgnoreProperties(ignoreUnknown = true)` at the mapped class level when serializing responses from external APIs to prevent crashes when providers add new fields. Never assume response stability.
- **Never mutate the mappers returned by `JacksonMapper.of*()`**: they are process-wide shared singletons, and reconfiguring one (`registerModule`, `configure`, `setSerializationInclusion`, …) changes serialization for every plugin in the JVM. If you need a customized mapper, `.copy()` it first and mutate the copy.
- **Never call `activateDefaultTyping(...)` or use `@JsonTypeInfo(use = Id.CLASS)`**: both let the payload choose which class to instantiate. Use `Id.NAME` with registered subtypes.

---

## Outputs

Ensure outputs are minimal and non-duplicative.

- Do not send back as outputs the same information you already have in your properties, unless downstream tasks genuinely need it templated.
- If you do not have any output, declare `RunnableTask<VoidOutput>` but **return `null`** from `run()` — never `return new VoidOutput();`. On Kestra 2.0, Jackson has no serializer for `VoidOutput`, so returning an instance makes the worker fail to emit the task result and the execution hangs in `RUNNING` forever even though the task's work already completed (see [kestra-io/plugin-zoom#10](https://github.com/kestra-io/plugin-zoom/pull/10)).
- Do not output twice the same information (e.g., a status code and an error code saying the same thing).
- Never expose secrets or large raw payloads unless explicitly designed for it. Do not grow outputs proportionally to input size: store per-row results in the internal storage and return the URI instead of accumulating a list.
- Choose output names that are obvious in Pebble templates — `{{ outputs.myTask.fileUri }}` is clearer than `{{ outputs.myTask.internalStorageAddress }}`. Return typed values (dates, numbers, IDs), not raw strings.
- If the task retrieves data, add a `Property<FetchType> fetchType` supporting `FETCH_ONE`, `FETCH`, and `STORE` (mandatory for large datasets).

---

## Error Messages

- User-facing exceptions must say what went wrong **and** what to do: `"API returned 403 — check that the API key has read:buckets permission"` is actionable, `"Forbidden"` is not.
- Do not expose internal stack traces or SDK error types as the top-level message — wrap and translate them into plain language before throwing `IllegalStateException` or the appropriate Kestra exception.
- Avoid a bare `.orElseThrow()`, `.get()` on an empty `Optional`, or `getFirst()` on a possibly-empty list: these surface as an opaque `NoSuchElementException` / `IndexOutOfBoundsException` with no context. Pass a message naming the field or resource and the fix, e.g. `.orElseThrow(() -> new IllegalStateException("No stream named '" + rStream + "' — create it or check the region"))`.

---

## New plugins / subplugins

Keep new packages aligned with project conventions and metadata.

- Ensure your new plugin is configured as described in the [Gradle mandatory configuration guide](../02.gradle/index.md#mandatory-configuration).
- Add a `package-info.java` under each sub package respecting [this format](https://github.com/kestra-io/plugin-odoo/blob/main/src/main/java/io/kestra/plugin/odoo/package-info.java), choosing the right category (one or more of `AI`, `BUSINESS`, `CLOUD`, `CORE`, `DATA`, `INFRASTRUCTURE`).
- Every time you use `runContext.metric(...)` you have to add a `@Metric` ([see this doc](../07.document/index.md#document-the-plugin-metrics)).
- Docs don't support having both tasks/triggers in the root package (e.g. `io.kestra.plugin.kubernetes`) and in a sub package (e.g. `io.kestra.plugin.kubernetes.kubectl`) — either all tasks/triggers live in the root package, or only in sub packages.
- **Never create a Java package named `tasks`** inside a plugin or subplugin — it conflicts with Kestra internals and conventions. Group tasks directly under the subpackage (e.g. `io.kestra.plugin.aws.s3`, not `io.kestra.plugin.aws.s3.tasks`).
- Icons added in `src/main/resources/icons` in SVG format and not in thumbnail (keep it big):
  - `plugin-icon.svg`
  - One icon per package, e.g. `io.kestra.plugin.aws.svg`
- For subpackages, e.g. `io.kestra.plugin.aws.s3`, add `io.kestra.plugin.aws.s3.svg`. See the [Elasticsearch Search.java example](https://github.com/kestra-io/plugin-elasticsearch/blob/master/src/main/java/io/kestra/plugin/elasticsearch/Search.java#L76). Individual tasks never get their own icon — they inherit their sub-group's icon.
- Use `"{{ secret('YOUR_SECRET') }}"` in the examples for sensitive info such as an API key.
- Align the `"""` to close examples blocks with the flow id.
- Update the existing `index.yaml` for the main plugin, and for each new subpackage add a metadata file named exactly after the subpackage (e.g. `s3.yaml` for `io.kestra.plugin.aws.s3`) under `src/main/resources/metadata/`, following the same schema — never invent fields, and make sure `group` matches the Java package name of the subpackage.
- **Ticketing systems** (Jira, GitHub issues, ServiceNow, Zendesk, …): the task that **creates** a ticket must implement the marker interface `io.kestra.core.models.tasks.TicketingTaskInterface`, alongside `RunnableTask` (e.g., `public class Create extends JiraClient implements RunnableTask<Create.Output>, TicketingTaskInterface`). Kestra lists the plugin in `GET /api/v1/plugins/ticketing-systems` only through that marker — without it, the ticketing system is invisible to the catalog. Annotate its properties with `@TicketingField(role = ...)` so Cases knows how to use them: `CASE_TITLE`, `CASE_DESCRIPTION` (or `CASE_DESCRIPTION_HTML`), `CASE_ID`, `CASE_URL`, `CASE_SEVERITY` on inputs, `TICKET_KEY` and `TICKET_URL` on outputs. Use each role once, except `CASE_SEVERITY`. Optional `valueMap` (e.g. `CRITICAL=URGENT`) translates the case severity, `defaultValue` pre-fills the Cases form. See [kestra-io/plugin-jira#104](https://github.com/kestra-io/plugin-jira/pull/104).
  - Implement it on the ticket-creating task **only**: tasks that comment on, search, update, or transition a ticket are not ticketing tasks.
  - The interface ships from Kestra `1.3.42` and `2.0.5`: bump `kestraVersion` in `gradle.properties` to at least that patch of the plugin's line if it is older, or the build fails to resolve the import.
  - Add no test asserting the class implements the interface — the catalog behavior is covered by the Kestra core tests.

### Agent context files

Every plugin, storage and secret repository carries three files at its root so AI agents get immediate context:

- `AGENTS.md`: the real content, described below.
- `CLAUDE.md` and `GEMINI.md`: identical, containing the single line `@AGENTS.md`.

Write `AGENTS.md` for agents, not for people browsing docs: concise and factual, with real class names and package paths and no pasted blocks of source code. Never include real credentials, use `{{ secret('SECRET_NAME') }}` placeholders. Use this structure:

1. `# <Repository Display Name>`
2. `## What`: what the repository provides. For a plugin, the packages, the key tasks, triggers and conditions, and the external system it integrates with. For a storage or secret repository, the backend it implements.
3. `## Why`: 1 to 3 sentences on the problem it solves and the Kestra use case it enables.
4. `## How`: `### Architecture` (submodules, source packages, external APIs or SDKs, infrastructure and credential requirements), `### Key Plugin Classes` (fully qualified class names and their role), `### Project Structure` (a tree of the important directories and files). Add `### Important Commands` and `### Configuration` when they help an agent navigate the repository.
5. `## Local rules`: repository-specific rules for agents, based on the implemented packages and classes and not on template README text.
6. `## References`: the plugin developer guide and these contribution guidelines.
7. `## Agents`: states that the repository is a Kestra plugin repository (prefixed `plugin-`, `storage-` or `secret-`) and that coding tasks must be delegated to the `kestra-plugins:developer` agent.

Regenerate an outdated `AGENTS.md` instead of patching around it, and keep `CLAUDE.md` and `GEMINI.md` pointing to `@AGENTS.md`.

---

## Tests

Cover behavior and provide evidence of local validation.

- Unit tests added or updated to cover the change, injecting a `RunContextFactory` and actually running the task.
- Every task must include at least one **functional test covering the happy path** — testing only edge cases or failure scenarios is not sufficient. The happy path test must validate successful execution, expected outputs, and the absence of unexpected side effects. Also cover failure scenarios and rendering edge cases.
- Add sanity checks if possible with a YAML flow inside `src/test/resources/flows`.
- Prefer **Testcontainers** when possible, to avoid running extra Docker services that consume GitHub Actions runner disk space (and to reduce flakiness / CI setup complexity).
- If Testcontainers is not suitable, avoid disabling tests for CI. Instead, configure a local environment with `.github/setup-unit.sh` (executable, runnable both locally and in CI) along with a new `docker-compose-ci.yml` file (do **not** edit the existing `docker-compose.yml`). Add an executable `.github/cleanup-unit.sh` if needed to remove costly resources (tables, datasets, etc.) afterward.
- If Testcontainers can't be used and there is no suitable Docker image, fall back to WireMock (`testImplementation "org.wiremock:wiremock-jetty12"`) rather than disabling the test.
- **An `@EnabledIfEnvironmentVariable`-gated test does not run in CI unless `.github/setup-unit.sh` exports that gate variable.** A test gated on a variable the setup script never sets is silently skipped on every CI run and protects nothing. Every task and trigger must have at least one **unconditional** happy-path test (WireMock or a Testcontainers/local service the setup script actually starts) exercising its default code path. Reserve env gates for tests that genuinely require live cloud credentials, and wire the gate variable into `setup-unit.sh` if the test is meant to run in CI.
- Provide screenshots from your QA / tests locally in the PR description — use the JAR of the plugin and test it directly in the Kestra UI to ensure it integrates well.
- Capture logs in a `CopyOnWriteArrayList` instead of an `ArrayList` (never a `synchronized` list), and randomize task IDs in plugin unit tests to avoid flakiness.

---

## Clean Code Principles

Apply these principles to every change:

- **Separation of Concerns**: each class or method has one clearly bounded responsibility — mixing HTTP calls, business logic, and serialization in a single method is forbidden.
- **DRY**: extract shared behavior into an abstract base class or utility; duplicated logic across tasks/triggers must be refactored.
- **KISS**: the simplest solution that correctly solves the problem is always preferred; complexity must be justified by a concrete requirement.
- **YAGNI**: do not add abstractions, configuration options, or extensibility hooks for hypothetical future requirements.

---

## Pull Request & Commit Descriptions

Write PR descriptions and commit messages that are direct and purposeful.

- Commits and PR titles follow [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/): `type(scope): short imperative summary`, under 72 characters.
- Add a commit body only when the *why* isn't obvious from the diff (a workaround for an external bug, a deliberate trade-off, a breaking change).
- A PR description should cover: why the change exists, a tight bullet list of what changed, and a test plan describing what to run or check to verify it. A reviewer should grasp the scope in under 30 seconds.
