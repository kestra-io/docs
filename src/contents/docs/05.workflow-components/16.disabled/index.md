---
title: "Disabled Flag in Kestra: Skip Flows and Triggers"
h1: Temporarily Disable Flows, Tasks, or Triggers
description: Disable flows or tasks in Kestra without deleting them. Use the disabled property to pause individual tasks or entire flows for maintenance.
sidebarTitle: Disabled flag
icon: /src/contents/docs/icons/flow.svg
---

The `disabled` property is a boolean that skips a flow, task, or trigger without removing it, useful for debugging without deleting YAML.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/FcDsU1YIToI?si=xc5fuRlIDaWNUjWn" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## Disabled flow

A disabled flow will not execute and its triggers are automatically ignored; you do not need to disable each trigger separately.

When you disable a flow from the UI, Kestra writes `disabled: true` into the flow source and saves a new revision. This means a redeploy or git sync that does not include `disabled: true` will re-enable the flow. If you manage flows as code, add `disabled: true` to the YAML in your repository rather than using the UI toggle, so the disabled state survives future deploys.

```yaml
id: disabled_flow
namespace: company.team
disabled: true

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: Kestra team wishes you a great day! 👋

triggers:
  - id: fail_every_minute
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/1 * * * *"
```

The Execute dialog warns that the flow is disabled and no executions are created:

![Execute dialog showing a warning that the flow is disabled and cannot be executed](./disabled-flow-execute-modal.png)

When executing a disabled flow from a subflow:

```yaml
id: parent_runs_disabled_flow
namespace: company.team
tasks:
  - id: disabled_subflow
    type: io.kestra.plugin.core.flow.Subflow
    flowId: disabled_flow
    namespace: company.team
```

The parent flow immediately fails with the error: `Cannot execute a flow which is disabled`.

![Gantt view of a failed execution showing the error Cannot execute a flow which is disabled](./disabled-subflow-error.png)

The same error occurs when triggering via API: the execution is created then immediately marked as failed:

```bash
curl -X POST http://localhost:8080/api/v1/main/executions/company.team/parent_runs_disabled_flow
```

## Disabled trigger

To disable a trigger without disabling the entire flow, set `disabled: true` on the trigger:

```yaml
id: myflow
namespace: company.team

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: hello from a scheduled flow

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 9 * * *"
    disabled: true
```

No scheduled executions are created while the trigger is disabled. To re-enable it, set `disabled: false` or remove the property entirely.

<!-- TODO(runtime test): verified against kestra#23667 (backports #23668, #23669) source only; check on an image with the fix. -->

When you re-enable a Schedule trigger in the flow source, or re-enable its flow, Kestra handles the schedules missed in the meantime according to the trigger's [`recoverMissedSchedules`](../07.triggers/01.schedule-trigger/index.md#recover-missed-schedules) setting: `ALL` runs each missed schedule, `LAST` runs only the most recent one, and `NONE` skips them.

When you re-enable a Schedule trigger from the **Triggers** tab, a dialog asks how to handle the schedules missed while it was disabled: **Do not recover missed schedules**, or follow the trigger's [`recoverMissedSchedules`](../07.triggers/01.schedule-trigger/index.md#recover-missed-schedules) setting. The `PUT /api/v1/{tenant}/triggers/set-disabled` API skips missed schedules unless the request sets `recoverMissedSchedules: true`. Disabling a realtime trigger also stops its running instance. Webhook, MCP Tool, Flow, and asset event triggers can't be toggled from the **Triggers** tab, because the Scheduler doesn't evaluate them: set `disabled: true` in the flow source instead.

## Disabled task

You can disable a single task to skip it without deleting it, useful when isolating a failure during debugging:

```yaml
id: myflow
namespace: company.team

tasks:
  - id: enabled
    type: io.kestra.plugin.core.log.Log
    message: this task will run

  - id: disabled
    type: io.kestra.plugin.core.log.Log
    message: "this task will be skipped"
    disabled: true
```

Disabled tasks appear with a strikethrough on the task name in the Topology view:

![Topology view showing an enabled task and a disabled task with a strikethrough on its name](./disabled-task-topology.png)
