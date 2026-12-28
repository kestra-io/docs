---
title: "Flow Best Practices: Performance and Reliability"
h1: Design Kestra Flows for Optimal Performance and Reliability
sidebarTitle: Flow Best Practices
icon: /src/contents/docs/icons/best-practices.svg
description: Design Kestra flows for optimal performance and reliability by managing task count, data volume, and parallelism.
---

How to design your workflows for optimal performance.

## Understanding what an execution is in Kestra

A flow execution in Kestra is an object that contains:
- All **TaskRuns** for that flow, each with:
  - Their attempts, including:
    - Metrics
    - State history
  - Their outputs
  - Their state history

Internally:
- Each TaskRun belongs to the same execution context, which holds all task data for the entire flow.
- The Kestra Executor reads each TaskRun’s status changes (typically three per task: **CREATED**, **RUNNING**, and **SUCCESS**).
- For each state transition, the Executor must:
  - Fetch the serialized flow execution context over the network.
  - Deserialize it, determine the next task(s), then reserialize the context.
  - Send the updated serialized context back over the network.

The larger the flow execution context, the longer the serialization process takes.
Depending on the internal queue and repository implementation, there may be a hard limit on the size of this context, since it’s stored as a single row or message (often around **1 MB**). To avoid hitting this limit, do not store large amounts of data inside the flow execution context.

## Tasks in the same execution

Every task run of an execution lives in the same execution context, so the more task runs an execution has, the more work the Executor does on each state change.

:::alert{type="warning"}
Flows with **over 100 tasks** in a single execution tend to experience performance degradation and longer execution times.
:::

This guidance applies to one execution, not to the size of the workload. To run thousands of tasks, spread them across executions:

- To repeat the same tasks for many items, use the [Loop task](/plugins/core/flow/io.kestra.plugin.core.flow.loop). Each iteration runs as its own sub-execution, so the parent execution holds the `Loop` task run and its outputs, not every task of every iteration. A `Loop` over 5,000 items with five tasks each runs 25,000 tasks while the parent execution stays small. By default, every iteration starts at once, so set `concurrencyLimit` to cap how many run in parallel, and use `fetchType: STORE` to keep iteration outputs out of the execution context. See [Loop best practices](../11.loop/index.md).
- To split a long pipeline into stages, use the [Subflow task](../../05.workflow-components/10.subflows/index.md). A `Subflow` task creates a new execution, so its tasks are isolated and don't affect the parent flow's performance.

Nested loops multiply: a `Loop` over 20 items inside another `Loop` over 20 items creates 400 sub-executions. Each one stays small, but they all add to your instance's execution load, so set `concurrencyLimit` on both.

## Managing output data volume

Some tasks allow you to fetch outputs from previous tasks and reuse them in subsequent ones.
While powerful, this feature **should not be used to transfer large amounts of data**.

For example, the [Query](/plugins/plugin-gcp/google-cloud-bigquery/io.kestra.plugin.gcp.bigquery.query) task in BigQuery has a `fetch` property that retrieves query results as an output attribute. If the query returns a large dataset, the result will be stored in the execution context — meaning it will be serialized and deserialized on each task state change, severely impacting performance.

This feature is best suited for small datasets, such as querying a few rows to feed into a [Switch](/plugins/core/flow/io.kestra.plugin.core.flow.switch) or [Loop](/plugins/core/flow/io.kestra.plugin.core.flow.loop) task.

:::alert{type="info"}
For large data volumes, use the `stores` property instead. Stored outputs are written to Kestra’s internal storage, and only the file URL is referenced in the execution context.
:::

Some plugins have outputs that include both a `value` and a `uri`. The `store` property for these plugins is set to `false` by default and should typically only be used with small data volumes. This property should be adjusted for larger data volumes to make file URIs available. 

When `store` is set to `false` or the default value, the output will include a `value`, which is accessible through a Pebble expression like `"{{ outputs.task.value }}"`. When `store` is set to `true`, `value` is not accessible but instead the file URI is accessible through a Pebble expression like `"{{ outputs.task.uri }}"`. `value` and `uri` are not available outputs at the same time. Trying to access `value` when `store: true` will cause an execution error.

## Parallel tasks

The [Parallel](/plugins/core/flow/io.kestra.plugin.core.flow.parallel) task helps reduce overall flow duration by running multiple branches simultaneously.
By default, **all parallel tasks start at the same time**, unless you set the `concurrent` property. The only limit is the number of worker threads configured in your environment.

Be mindful of external system limits such as API rate restrictions or connection quotas — running too many parallel tasks may overload those systems.

## Task duration

By default, Kestra **does not limit task duration** unless explicitly stated in a task’s documentation. Long-running or infinite processes will continue indefinitely.

You can control task runtime for [Runnable Tasks](../../05.workflow-components/01.tasks/01.runnable-tasks/index.md) using the `timeout` property, which accepts [ISO 8601](https://en.wikipedia.org/wiki/ISO_8601) durations (e.g., `PT5M` for five minutes).
This helps prevent stalled executions and ensures resource efficiency.

## Flow trigger on state change

Kestra can automatically start a flow as soon as another flow completes. This makes it easy to create dependencies between flows, even when they are owned by different teams. Use `dependsOn` to declare the upstream flow and the required states:

```yaml
triggers:
  - id: release
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - namespace: company.release
        flowId: parent
        states: [SUCCESS]
```

`states` defaults to all terminal states and `PAUSED` when omitted. Declare it explicitly when you need a narrower set.
