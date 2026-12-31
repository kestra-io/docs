---
title: Checks in Kestra – Pre-Execution Validations
h1: Validate Inputs Before Any Task Runs with Checks
description: Use checks to enforce conditions on inputs before any task runs, blocking or failing executions that don't meet your criteria.
sidebarTitle: Checks
icon: /src/contents/docs/icons/flow.svg
version: ">= 1.2.0"
---

Checks are flow-level assertions evaluated against inputs before an execution is created. Each check defines a boolean `passIf` expression and a `message` to display when the expression evaluates to false.

For checks combined with assertions and asset failure behavior to stop bad runs, see [Fail early to prevent incidents](../../incident-response/04.fail-early/index.md).

## Properties

| Property | Required | Default | Description |
|---|---|---|---|
| `passIf` | Yes | — | Pebble expression that must evaluate to a boolean. Can reference inputs, KV pairs, and other [expression](../../expressions/index.mdx) variables. |
| `message` | Yes | — | Text displayed in the Execute modal when the condition is false. |
| `style` | No | `INFO` | Visual style for the message: `ERROR`, `SUCCESS`, `WARNING`, or `INFO`. |
| `behavior` | No | `BLOCK_EXECUTION` | How the flow reacts when the condition is false: `BLOCK_EXECUTION` (do not create), `FAIL_EXECUTION` (create in failed state), or `CREATE_EXECUTION` (create anyway). |

:::alert{type="info"}
`passIf` was previously named `when`, and before Kestra 2.0 `condition`. Both `when` and `condition` remain supported as deprecated aliases so existing flows keep working, but new flows should use `passIf`. A check must set only one of the three.
:::

When you click **Execute**, the modal displays the `message` as soon as an input fails a check:

![Failed Check](./checks-fail.png)

## Multiple checks

If several checks fail, the most restrictive behavior wins in this priority order: `BLOCK_EXECUTION` → `FAIL_EXECUTION` → `CREATE_EXECUTION`. This lets you mix hard stops with softer warnings in the same flow.

## Evaluation behavior

The following rules govern `passIf` expression evaluation:

- **The condition must evaluate to a boolean `true`.** Only a real boolean passes; not the string `"true"`, `"yes"`, a number, or any other truthy value. Use comparisons and boolean operators (e.g. `{{ inputs.age >= 18 }}`) rather than returning a string.
- **An unevaluatable condition always blocks.** If the condition cannot be evaluated (for example, an undefined variable or a syntax error), the check fails safe: the execution is hard-blocked with `BLOCK_EXECUTION` and an `ERROR` style, regardless of the `behavior` and `style` you declared. Fix the expression and reference only variables that exist at validation time to restore your declared behavior.

## Where checks apply

<!-- TODO(runtime test): Apps that create executions are verified against kestra-ee releases/v2.1.x source only (CreateExecution calls FlowService.getFailedChecks). Webhook, MCP tool, restart, and replay behavior was live-verified on the 2.1.x QA image kestra-ee-pr:13318 on 2026-12-15. -->

Kestra evaluates checks each time it creates an execution from inputs it receives, and when it runs an execution again:

- **Execute** in the UI, and the API endpoint that creates executions.
- [Webhook triggers](../07.triggers/03.webhook-trigger/index.md). A blocking check rejects the call with a `422` and creates no execution, not even a failed one. With `FAIL_EXECUTION`, the execution is created in the `FAILED` state.
- [MCP tool triggers](../07.triggers/06.mcp-tool-trigger/index.md). A blocking check returns its error to the calling agent as the tool result.
- Apps that create executions (Enterprise).
- Restart and replay, against the inputs of the execution.

Schedule, Flow, and polling triggers don't evaluate checks.

A blocked execution fails with an error that lists the messages of the failed checks:

```
Flow execution blocked: one or more condition checks evaluated to false. Failed checks: Sorry, this flow can only be executed with 'Kestra'.
```

For webhook and MCP tool calls, a condition that can't be evaluated reports `Failed to evaluate check condition.` without the cause, so the response doesn't reveal what the expression read.

## Examples

### Simple guard

This flow blocks execution unless the `name` input is `Kestra`.

```yaml
id: simple_check
namespace: company.team

inputs:
  - id: name
    type: STRING

checks:
  - message: "Sorry, this flow can only be executed with 'Kestra'"
    passIf: "{{ (inputs.name | upper) == 'KESTRA' }}"
    style: ERROR
    behavior: BLOCK_EXECUTION

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: Hello World! 🚀
```

### Advanced guarded ingest

This flow pulls sample data from DummyJSON, blocks prod runs outside a time window, and warns (but allows) when using a non-approved source URL.

```yaml
id: guarded_ingest
namespace: company.team

inputs:
  - id: environment
    type: SELECT
    values: [dev, prod]
    defaults: dev
  - id: run_date
    type: DATETIME
    defaults: "{{ now() }}"
  - id: payload_url
    type: URI
    defaults: https://dummyjson.com/products?limit=5

checks:
  # Block risky prod runs outside the allowed window
  - message: "Prod runs are only allowed between 06:00 and 22:00 UTC"
    passIf: "{{ inputs.environment != 'prod' or (inputs.run_date | date('HH') | number >= 6 and inputs.run_date | date('HH') | number < 22) }}"
    style: ERROR
    behavior: BLOCK_EXECUTION

  # Warn if the payload is not the approved source
  - message: "Non-approved source detected. Use https://dummyjson.com when possible."
    passIf: "{{ inputs.payload_url | startsWith('https://dummyjson.com') }}"
    style: WARNING
    behavior: CREATE_EXECUTION

tasks:
  - id: fetch
    type: io.kestra.plugin.core.http.Download
    uri: "{{ inputs.payload_url }}"

  - id: log_run
    type: io.kestra.plugin.core.log.Log
    message: "Run {{ execution.id }} in {{ inputs.environment }} with file {{ outputs.fetch.uri }}"
```

