---
title: Functions No Longer Available in Debug Expression
h1: Functions That Act as the Flow No Longer Run in Debug Expression
sidebarTitle: Debug Expression Functions
icon: /src/contents/docs/icons/migration-guide.svg
release: 1.3.0
description: From Kestra 1.3.52, Debug Expression and the execution eval API no longer run http() and subflow(), nor credential() in Enterprise Edition. Flows still run them.
---

From Kestra 1.3.52, [Debug Expression](../../../09.ui/02.executions/index.md#outputs) and the execution eval API (`POST /api/v1/{tenant}/executions/{executionId}/eval` and `.../eval/{taskRunId}`) no longer run these functions:

- `http()`
- `subflow()`
- `credential()` (Enterprise Edition)

Debug Expression evaluates an expression on the server with the identity of the flow, for any user who can execute the flow and view the execution. These three functions send requests, start flows, or return tokens as the flow, so they let that user act beyond their own permissions. Flows, tasks, triggers, and inputs still run them as before.

## Who is affected

Users and API clients that evaluate one of these functions against an execution, for example:

```twig
{{ http(uri='https://api.example.com/status') }}
{{ credential('my-oauth-app') }}
```

The evaluation now returns this error instead of a result:

```text
Function or Macro [http] does not exist.
```

The same error appears when the function is called through `render()`, for example on a flow variable that contains it.

`secret()` still returns `******`. Outputs, `read()` of execution files, filters, and the other functions are unchanged.

## What to do

Nothing changes for your flows. To test an expression that calls one of these functions, run it in a flow, for example with a [Log](/plugins/core/log/io.kestra.plugin.core.log.log) task, and check the task's output or logs.

<!-- TODO(runtime test): verified from source only (kestra releases/v1.3.x backport + kestra-ee backport, both in v1.3.52); run http(), subflow() and credential() on Debug Expression against a v1.3.52 image, then remove this marker. -->
