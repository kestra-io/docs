---
title: Flow Trigger in Kestra – Chain Flow Executions
h1: Automate Workflow Dependencies by Chaining Flows
description: Chain workflows in Kestra using the Flow Trigger. Automate dependencies by triggering flows upon the completion, success, or failure of other flows.
sidebarTitle: Flow Trigger
icon: /src/contents/docs/icons/flow.svg
---

Trigger one flow based on the execution of another flow.

```yaml
type: io.kestra.plugin.core.trigger.Flow
```

A Flow trigger runs a flow after another flow completes, enabling event-driven dependencies across teams and namespaces.

Check the [Flow trigger](/plugins/core/trigger/io.kestra.plugin.core.trigger.flow) documentation for the list of all properties.

In the Enterprise Edition, a Flow trigger does not receive the executions of a namespace that does not list the namespace of its flow in its [Allowed Namespaces](../../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces). A warning is logged on the flow that owns the trigger.

## Upstream flow dependencies

The `dependsOn` property is a list of upstream flow entries that must all complete in matching states before the trigger fires.

### Basic single upstream flow

The example below triggers `flow_b` when `flow_a` from the `company.team` namespace completes successfully:

```yaml
id: flow_b
namespace: company.team

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: "Hello World!"

triggers:
  - id: after_extract
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: extract
        namespace: company.team
        states: [SUCCESS]
```

### Multiple upstream flows

List multiple entries under `dependsOn`. All entries must be satisfied before the trigger fires:

```yaml
triggers:
  - id: after_staging
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: stg_sales
        namespace: company.team
      - flowId: stg_marketing
        namespace: company.team
```

### Entry properties

| Property    | Type                  | Description                                                                                                          |
|-------------|-----------------------|----------------------------------------------------------------------------------------------------------------------|
| `flowId`    | `String`              | The ID of the upstream flow to match. Omit to match any flow (combine with `when` to narrow the scope).             |
| `namespace` | `String`              | The namespace of the upstream flow. Exact match only; use `when` for prefix or pattern matching.                    |
| `states`    | `List<State>`         | States that satisfy this entry. Defaults to all terminal states and `PAUSED` when omitted.                           |
| `labels`    | `Map<String, String>` | Key-value pairs that must all be present on the upstream execution's labels.                                         |
| `when`      | `String`              | A Pebble expression evaluated against the upstream execution. Available variables: `flow.namespace`, `flow.id`, `labels`, `execution.outputs`, `execution.state`. The entry is satisfied only when this evaluates to true.|

### Satisfaction mode

The `mode` property controls how `dependsOn` entries are combined before the trigger fires:

| Value | Behavior | Extra property |
|---|---|---|
| `ALL` (default) | All entries must be satisfied | — |
| `ANY` | Fires as soon as any one entry is satisfied | — |
| `AT_LEAST` | Fires when at least N entries are satisfied | `minSatisfied` (integer ≥ 1) |

Use `mode: ANY` to replace multiple separate Flow triggers with one:

```yaml
triggers:
  - id: react_to_any_source
    type: io.kestra.plugin.core.trigger.Flow
    mode: ANY
    dependsOn:
      - flowId: ingest_salesforce
        namespace: company.sources
        states: [SUCCESS]
      - flowId: ingest_hubspot
        namespace: company.sources
        states: [SUCCESS]
```

Use `mode: AT_LEAST` with `minSatisfied` for N-of-M logic: fire when 2 out of 3 upstream flows succeed:

```yaml
triggers:
  - id: partial_success
    type: io.kestra.plugin.core.trigger.Flow
    mode: AT_LEAST
    minSatisfied: 2
    dependsOn:
      - flowId: ingest_salesforce
        namespace: company.sources
        states: [SUCCESS]
      - flowId: ingest_hubspot
        namespace: company.sources
        states: [SUCCESS]
      - flowId: ingest_zendesk
        namespace: company.sources
        states: [SUCCESS]
    window:
      deadline: "09:00:00"
```

### Prefix and pattern matching

When `namespace` is set, Kestra matches it exactly. To match a range of namespaces or flows, omit `namespace` and use `when` with a Pebble expression. In `when`, `flow.namespace` and `flow.id` refer to the upstream flow (the one that just completed):

```yaml
triggers:
  - id: alert_on_failure
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - states: [FAILED, WARNING]
        when: "{{ flow.namespace | startsWith('company') }}"
```

## Conditional guard with `when`

Like all triggers, the Flow trigger supports a top-level `when` Pebble expression. It is evaluated before `dependsOn`: if it returns a falsy value, the trigger does not fire regardless of upstream state:

```yaml
triggers:
  - id: after_extract
    type: io.kestra.plugin.core.trigger.Flow
    when: "{{ labels.env == 'production' }}"
    dependsOn:
      - flowId: extract
        namespace: company.team
```

An execution without an `env` label doesn't fire this trigger, and Kestra logs nothing. See [how `when` treats missing keys](#filtering-with-when-expressions).

## Time window

The `window` property controls how long Kestra accumulates upstream executions before evaluating whether all `dependsOn` entries are satisfied.

### Deadline

All upstream flows must complete before a fixed time each day. The deadline is a `java.time.LocalTime` value in `HH:mm:ss` format. It is resolved in the server timezone unless a `timezone` is set:

```yaml
triggers:
  - id: after_staging
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: stg_sales
        namespace: company.team
      - flowId: stg_marketing
        namespace: company.team
    window:
      deadline: "09:00:00"
```

### Daily time range

Only executions that completed within a specific time range each day are counted:

```yaml
triggers:
  - id: after_staging
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: stg_sales
        namespace: company.team
      - flowId: stg_marketing
        namespace: company.team
    window:
      from: "06:00:00"
      to: "12:00:00"
```

### Fixed interval

`every` defines the window size and `offset` shifts its start relative to midnight:

```yaml
triggers:
  - id: after_staging
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: stg_sales
        namespace: company.team
    window:
      every: PT1H
      offset: PT30M
```

### Lookback

Count executions that completed within the past duration, relative to the current evaluation time:

```yaml
triggers:
  - id: after_staging
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: stg_sales
        namespace: company.team
    window:
      lookback: PT1H
```

### Timezone

`deadline`, `from`, `to`, `every` and `offset` are anchored on daily or midnight boundaries, which are resolved in the server timezone by default. A flow therefore behaves differently depending on where it is deployed. Set `timezone` to a time-zone ID so the window follows the intended zone, including across daylight-saving transitions:

```yaml
triggers:
  - id: after_staging
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: stg_sales
        namespace: company.team
    window:
      deadline: "09:00:00"
      timezone: Europe/Paris
```

`lookback` is relative to the evaluation time rather than to a daily boundary, so it is not affected by `timezone`.

### Firing more than once in a window

Once every `dependsOn` entry has been satisfied and an execution has been created, the stored results are reset. The trigger can fire again in the same window, though every dependency has to be satisfied again first. To create an execution as soon as any single upstream flow succeeds, use `mode: ANY` instead.

## Trigger outputs

When a Flow trigger fires, `trigger.outputs.<key>` gives access to the upstream execution's outputs:

```yaml
triggers:
  - id: after_extract
    type: io.kestra.plugin.core.trigger.Flow
    inputs:
      date: "{{ trigger.outputs.date }}"
    dependsOn:
      - flowId: extract
        namespace: company.team
```

:::alert{type="info"}
`trigger.outputs.<key>` holds the outputs of the last upstream execution. For single-flow triggers, this is always the correct execution. For multi-flow triggers (`mode: ALL` or `mode: ANY` with multiple `dependsOn` entries), only the last-completed upstream flow's outputs are available; per-flow output access is not yet supported.
:::

## Label-based filtering

Use the `labels` map on a `dependsOn` entry to restrict which upstream executions are counted. All specified labels must be present on the upstream execution:

```yaml
triggers:
  - id: after_prod
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - namespace: company.team
        labels:
          env: production
        states: [SUCCESS]
```

## Filtering with `when` expressions

Use `when` on a `dependsOn` entry to apply Pebble conditions against the upstream execution. The available variables are `flow.namespace`, `flow.id`, `labels`, `execution.outputs`, `execution.state` and `execution.attemptNumber` — where `flow` is the upstream flow and `execution` its execution. The bare `namespace`, `flowId`, `state` and `hasRetryAttempt` variables, as well as `execution.namespace` and `execution.flowId`, are not available; use the `states` list on the `dependsOn` entry for declarative state filtering, or `execution.state` for expression-based checks such as `when: "{{ execution.state != 'SUCCESS' }}"`.

Filter on a flow-level output value using `execution.outputs.<key>`:

```yaml
triggers:
  - id: after_extract
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: extract
        namespace: company.team
        when: "{{ execution.outputs.row_count > 0 }}"
```

:::alert{type="warning"}
`execution.outputs.<key>` accesses the upstream flow's declared **flow-level outputs**. `outputs` is also available in `when` but holds **task outputs** — use `execution.outputs` to filter on flow outputs.
:::

Filter on an upstream execution that was restarted or replayed, using `execution.attemptNumber`, which starts at `1` and is incremented on each restart or replay. Retries of individual tasks are not exposed in the `when` context:

```yaml
triggers:
  - id: after_restart
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: flaky_pipeline
        namespace: company.team
        states: [SUCCESS]
        when: "{{ execution.attemptNumber > 1 }}"
```

A `when` expression that reads a key the execution doesn't have, such as a missing label (`labels.env`) or an output the upstream flow didn't produce (`execution.outputs.row_count`), counts as false. The trigger doesn't fire, and Kestra logs nothing. This applies to the top-level `when` and to the `when` of each `dependsOn` entry. A misspelled key, such as `labels.evn`, is treated the same way, so check key names when a trigger never fires.

A `when` expression that can't be rendered for another reason, such as a variable that doesn't exist (`{{ nmespace }}`) or a syntax error, doesn't fire the trigger either. The error is logged as a `WARN` on the upstream execution and as an `ERROR` on the flow that owns the trigger.

<!-- TODO(runtime test): missing-key `when` behavior verified against kestra develop source (kestra#22118: ConditionService.isMissingNestedAttribute, ConditionServiceTest, FlowTriggerInvalidWhenCycleTest), not live-tested. Confirm on a develop image built after 2026-12-29. -->

## SLA deadline window

```yaml
id: silver_layer
namespace: company.team

tasks:
  - id: transform_data
    type: io.kestra.plugin.core.log.Log
    message: deduplication, cleaning, and minor aggregations

triggers:
  - id: flow_trigger
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: bronze_layer
        namespace: company.team
        states: [SUCCESS]
    window:
      deadline: "09:00:00"
```

## Failure alerting pattern

```yaml
id: alert
namespace: system

tasks:
  - id: send_alert
    type: io.kestra.plugin.slack.notifications.SlackExecution
    url: "{{secret('SLACK_WEBHOOK')}}"
    channel: "#general"
    executionId: "{{trigger.executionId}}"

triggers:
  - id: alert_on_failure
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - states: [FAILED, WARNING]
        when: "{{ flow.namespace | startsWith('company') }}"
```

## Suppressing intermediate failure alerts during retries

:::badge{version=">=2.1" editions="OSS,EE,Cloud"}
:::

When an upstream flow uses a flow-level `retry`, the execution passes through a `FAILED` state before each retry attempt. A Flow trigger listening for `FAILED` fires on that intermediate state — even if the execution ultimately succeeds — producing a false alarm.

Set `waitForAllRetries: true` on the trigger to skip evaluation on intermediate `FAILED` states. The trigger fires only when the upstream execution exhausts all retries and ends in `FAILED`.

```yaml
triggers:
  - id: on_failure
    type: io.kestra.plugin.core.trigger.Flow
    waitForAllRetries: true
    dependsOn:
      - namespace: company.team
        flowId: flaky
        states:
          - FAILED
```

`waitForAllRetries` defaults to `false` to preserve existing behavior. It works for both simple `states` triggers and `dependsOn` triggers.

:::alert{type="info"}
`waitForAllRetries` covers **flow-level retries** only. Task-level retries are not affected. The `RETRIED` terminal state produced by `behavior: CREATE_NEW_EXECUTION` is also not suppressed — only the intermediate `FAILED` states that precede a scheduled retry are skipped.
:::

## Multiple triggers on the same flow

```yaml
triggers:
  - id: on_completion
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: flow_a
        namespace: company.team
        states: [SUCCESS]
  - id: on_failure
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - flowId: flow_a
        namespace: company.team
        states: [FAILED]
```

## Passing upstream outputs to a child flow

Reference upstream outputs using `trigger.outputs.<key>`:

```yaml
id: flow_b
namespace: company.team

inputs:
  - id: value_from_a
    type: STRING

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: "{{ inputs.value_from_a }}"

triggers:
  - id: upstream_dep
    type: io.kestra.plugin.core.trigger.Flow
    inputs:
      value_from_a: "{{ trigger.outputs.return_value }}"
    dependsOn:
      - flowId: flow_a
        namespace: company.team
        states: [SUCCESS]
```

:::alert{type="info"}
`dependsOn` condition IDs are derived from a stable hash of each entry's `namespace`, `flowId`, `when`, `states`, and `labels`. Reordering entries in the list does not reset accumulated window state.
:::

## Input rendering failures create FAILED executions

If an `inputs` expression on a Flow trigger fails to render (for example, because an upstream output key does not exist), Kestra creates a `FAILED` execution instead of silently dropping the event. This makes failures visible in the UI and actionable via alerting.

## Removed: `preconditions` and `conditions`

The `preconditions` and `conditions` properties are removed in Kestra 2.0. Flows that still use them will fail to parse after upgrading. Migrate to `dependsOn`.

See the [trigger conditions migration guide](../../../11.migration-guide/v2.0.0/trigger-conditions-redesign/index.md) for a complete before/after reference.
