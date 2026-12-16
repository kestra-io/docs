---
title: Functions No Longer Available in Debug Expression
h1: Functions That Act as the Flow No Longer Run in Debug Expression
sidebarTitle: Debug Expression Functions
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.2.0
editions: ["OSS", "EE", "Cloud"]
description: In 2.2.0, Debug Expression and the execution eval API no longer run http() and subflow(), nor credential() and oidcToken() in Enterprise Edition. Flows still run them.
---

From Kestra 2.2.0, [Debug Expression](../../../09.ui/02.executions/index.md#inputoutput) and the execution eval API (`POST /api/v1/{tenant}/executions/{executionId}/actions/eval` and `.../actions/eval/{taskRunId}`) no longer run these functions:

- `http()`
- `subflow()`
- `credential()` (Enterprise Edition)
- `oidcToken()` (Enterprise Edition)

Debug Expression evaluates an expression on the server with the identity of the flow, for any user who can execute the flow and view the execution. These four functions send requests, start flows, or return tokens as the flow, so they let that user act beyond their own permissions. Flows, tasks, triggers, and inputs still run them as before.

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

`secret()` and `kv()` still return `******`. Outputs, `read()` of execution files, filters, and the other functions are unchanged.

## What to do

Nothing changes for your flows. To test an expression that calls one of these functions, run it in a flow, for example with a [Log](/plugins/core/log/io.kestra.plugin.core.log.log) task, and check the task's output or logs.

<!-- Verified 2026-12-04 on kestra develop 61fba4983b + kestra#23514 and kestra-ee develop 93ae2728e + kestra-ee#13259 (H2, OIDC issuer enabled, OAuth2 client-credentials credential), as a user with only the managed Launcher role on the namespace: all four functions return the error above on both eval routes; execution.id, masked secret() and read('script.py') still evaluate. Hold until both PRs are merged. -->
