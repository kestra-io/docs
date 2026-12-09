---
title: "Playground in Kestra UI: Build Flows Task by Task"
h1: Experiment and Debug Workflows with Kestra Playground
description: Experiment in the Kestra Playground. Build and test tasks iteratively in the UI to debug and refine workflows without full execution.
sidebarTitle: Playground
icon: /src/contents/docs/icons/ui.svg
editions: ["OSS", "EE"]
---

Playground lets you build a flow one task at a time: run the flow up to any task, inspect the result, change the task, and run it again without rerunning the tasks before it.

This is useful when you build a flow that processes data, where you usually need to see what the first task extracts before you know how to transform it. If you've used a [Jupyter](https://jupyter.org/) notebook, the pattern is the same: run the cell that extracts the data once, then rerun the cell that transforms it as often as you need.

Playground runs are separate from normal executions. They don't appear in the **Executions** list, they don't start other flows through a [Flow trigger](../../05.workflow-components/07.triggers/02.flow-trigger/index.md), and they don't count toward [SLAs](../../05.workflow-components/18.sla/index.md).

## Run tasks in the Playground

Playground is a tab of the flow editor. Start a run in one of these ways:

- Click the green **Play** button next to a task in the **Flow Code** gutter to run the flow up to and including that task. Shift+click it to also run every task after it.
- Click the **Play** icon on a task in the **No Code** or **Topology** view.
- Click **Run whole flow** in the Playground toolbar to run every task from the start.

Any run opens the **Playground** tab, where the **Logs**, **Gantt**, **Outputs**, and **Metrics** tabs show the result. If the flow has a required input without a default and no earlier run gave it a value, Playground asks for it first.

Before each run, Playground saves your changes as a draft, so a run always uses the flow as it is in the editor. The **Execute** button in the header doesn't use the Playground: it starts a normal execution of the latest published revision. A flow that only has a draft has no **Execute** button.

The history icon in the Playground toolbar lists the runs you started since you opened the flow in the editor, so you can go back to the outputs of an earlier run. The list is cleared when you leave the editor, and **Clear history** empties it.

Playground is available when you can edit the flow. To turn it off, open **Settings** and switch off **Playground**. See [Settings](../06.settings/index.md).

### When reused results are reset

When you run the flow up to a task, Playground reuses the outputs of the tasks before it from your previous run, as long as nothing that affects them has changed. It starts a fresh run when you change:

- a task before the one you run
- the flow `inputs`
- the flow `labels`
- the flow `variables`

Playground only tracks the flow definition. Reused results can still be out of date after a change to namespace files, KV store entries, [secrets](../../06.concepts/04.secret/index.md), or an external system a task reads from. Click **Run whole flow** to start a fresh run when you change any of these.

## See which flows a run would start

A Playground run never starts the flows that listen to it with a Flow trigger. Those flows have real effects, such as writing to a database, calling an external system, or sending an alert, and they would otherwise run every time you try a task. Instead, Playground lists the flows that a normal execution with the same result would start, and starts none of them.

The list appears below the run's results when the run ends by itself: in `SUCCESS`, `WARNING`, or `FAILED`, or when it stops on a `Pause` task. Kestra checks each Flow trigger as it would for a normal execution: the `states` it listens to, its `when` condition, and the conditions in `dependsOn`. Flows that listen to this flow but wouldn't start, because they wait for another state or their condition doesn't match, aren't listed. The bottom of the list gives their number.

![Playground after a successful run of order_pipeline: the list shows that ship_order would start with order_id ORD-4471 from the trigger and carrier ups from its default, and that nightly_report and notify_if_enabled may start](./playground-flow-triggers.png)

Each listed flow shows the trigger it listens through, and its inputs with their values and where each value comes from: an expression in the trigger's `inputs`, the flow's `defaults`, or neither. A flow can also show one of these tags:

| Tag | Meaning |
|---|---|
| None | A normal execution would start the flow. |
| **May start** | The preview can't tell. The trigger also waits for other flows, which a single run can't satisfy, or it only starts inside a daily time window, or its condition calls a function the preview doesn't run. |
| **Would fail to start** | An input can't be resolved, so a normal execution would start the flow as `FAILED`. |

The preview runs no expression that reads data or has side effects. A condition or input that calls a function such as `kv()`, `http()`, `read()`, or `now()` isn't evaluated: the input shows its expression without a value, and a condition makes the flow **May start**. A `secret()` call shows as a placeholder, and the value of a `SECRET` input is hidden.

When you run the flow only up to a task, the run stops before the end, so no Flow trigger applies yet. Playground then shows how many flows listen to this flow and a **Run whole flow** button. A run that you kill shows nothing.

In the Enterprise Edition, the list only includes the flows you can view. The preview is also available from the API at `GET /api/v1/{tenant}/executions/{executionId}/flow-triggers`, for Playground executions only. To see every flow linked to this one, open its [**Dependencies** tab](../01.flows/index.md#dependencies).

## Example

Paste this flow in the editor, click the **Play** button next to `fetch_products`, and look at its output. Then run `extract_titles` and `count_pending`: Playground reuses the response of `fetch_products` instead of calling the API again.

```yaml
id: playground_data_pipeline
namespace: company.team
description: |
  A step-by-step data pipeline designed for the Playground feature.
  Run each task individually to inspect outputs before proceeding to the next stage.
labels:
  team: engineering
  type: demo

tasks:
  - id: fetch_products
    type: io.kestra.plugin.core.http.Request
    uri: https://jsonplaceholder.typicode.com/todos?_limit=10
    method: GET

  - id: extract_titles
    type: io.kestra.plugin.core.output.OutputValues
    values:
      titles: "{{ outputs.fetch_products.body | jq('map(select(.completed == false)) | map(.title)') | first }}"

  - id: count_pending
    type: io.kestra.plugin.core.output.OutputValues
    values:
      count: "{{ outputs.fetch_products.body | jq('[.[] | select(.completed == false)] | length') | first }}"

  - id: build_report
    type: io.kestra.plugin.core.log.Log
    message: "Pending tasks: {{ outputs.count_pending.values.count }} | First item: {{ outputs.extract_titles.values.titles | jq('.[0]') | first }}"
```
