---
title: "Durable Execution: How Kestra's Workflow Engine Survives Failures"
description: "What durable execution means for a workflow engine, and how Kestra's Executor, queue and Workers resume an execution after a crash without redoing the steps already done."
date: 2026-12-28T10:00:00
category: Engineering
author:
  name: Loïc Mathieu
  linkedin: https://www.linkedin.com/in/lo%C3%AFc-mathieu-475b144/
  role: Lead Software Engineer
  image: lmathieu
image: ./main.webp
---

There is a lot of hype around durable execution lately, so let's look at what it is and how it applies to a workflow engine.

The hype has a reason. A year or two ago, durable execution was painful to set up: an orchestration server to operate, workers in every microservice, workflow code that had to be deterministic, and versioning rules so that a new release didn't break the replay of running workflows. Today it comes as a library on top of Postgres, as a single binary, or built into AWS Lambda.

A durable execution is an execution that always terminates, even if something fails, without reprocessing the steps it already processed. Whenever a step is done, its result is kept, and after a failure the work restarts from the step that follows.

This is a **property of the execution engine**. It fits a workflow engine well, because a workflow is a set of tasks run one after another, and each task is a natural place to save progress.

## What a workflow engine needs to be durable

Four properties, which the rest of this post refers to by name:

- **Automatic resumption.** When the engine itself fails, it resumes each workflow after the last state it persisted. This also covers long-running workflows: one that waits days or weeks for a human approval has to survive a restart of the engine.
- **Durable state.** The state of an execution is stored durably between each step.
- **Determinism.** An execution in state A always resolves to the same state B. Without it, a workflow can't be resumed correctly.
- **Idempotency.** Automatic resumption makes processing at-least-once, so the same step can be delivered twice. This is the least obvious of the four and always the trickiest, so we come back to it below.

So how does Kestra behave with respect to each of them?

## How the Executor processes an execution

Kestra's workflow engine is called the **Executor**. It parses the flow YAML into an in-memory DAG, then processes it by deciding which step to execute next.

In Kestra, every component communicates with the others through asynchronous messages on an internal queue. The Executor processes two main messages (others exist for extended functionalities):

- `ExecutionEvent`, emitted each time an execution is updated, including when it is created.
- `WorkerTaskResult`, emitted each time a Worker has run a `WorkerTask`, the unit that executes your workload. It tells the Executor to move the workflow one step further.

In both cases, the Executor locks and loads the execution, processes the message, then updates the execution in the same transaction. That transaction is what gives **durable state**. We implemented a specific distributed lock algorithm in Elasticsearch to support this in all our backends.

![The Executor consumes ExecutionEvent and WorkerTaskResult messages from the internal queue. For each message, one transaction locks the execution, loads it, processes the message and updates the execution. The message is acknowledged after the commit. The Executor emits WorkerTask and ExecutionEvent messages.](./executor-transaction.webp)

Processing these messages is:

- **Deterministic**: the same message on the same execution always leads to the same result.
- **Idempotent**: if a `WorkerTaskResult` has already been joined into the execution, for example, it is ignored.

## When the Executor dies

If the Executor dies while processing an execution, the message it was working on is not acknowledged. It goes back to the internal queue and a new Executor instance processes it again. That is **automatic resumption**, and it is why **idempotency** matters.

![The persisted execution holds task_1 as SUCCESS and task_2 as RUNNING. The Executor dies while processing the WorkerTaskResult of task_2, so the message is not acknowledged. Another Executor receives the redelivered message, locks and loads the execution, marks task_2 as SUCCESS and emits the WorkerTask for task_3. task_1 is not run again.](./resume-after-failure.webp)

Some work may have been partly done before the crash, such as a message sent to a Worker, without being stored in the database. The Worker processes that message. Then the new Executor instance sends the same message to the same destination a second time. Every message can arrive twice, so every message has to be safe to process twice.

## When a Worker dies

A Worker is a different problem. The task it is running lives in its memory, so there is no unacknowledged message to redeliver. Kestra has a built-in liveness check that detects dead Workers and resubmits their running tasks to another Worker.

It works in two steps:

1. When an Executor sends a task to a Worker, it stores a small record called `WorkerTaskRunning` in the database, in the same transaction.
2. When an Executor receives the `WorkerTaskResult`, it removes the `WorkerTaskRunning` record, in the same transaction.

![Worker failure in four stages. The Executor inserts WorkerTaskRunning and emits the WorkerTask in one transaction. The Worker sends no heartbeat within kestra.server.liveness.timeout. The liveness coordinator in the Executor marks it DISCONNECTED, resubmits its WorkerTaskRunning according to kestra.server.worker-task-restart-strategy, then marks it NOT_RUNNING. When the WorkerTaskResult arrives, the Executor updates the execution and deletes WorkerTaskRunning in one transaction.](./worker-liveness.webp)

When any service fails, Kestra detects it and runs a compensation process. Resubmitting the `WorkerTaskRunning` records of a dead Worker to the queue is one of them.

When Kestra runs as a standalone process, this happens at restart. For high availability and automatic resubmission, deploy each component separately and run several instances of each.

In the worst case, a task is processed twice: it finishes, but the Worker dies before it can send the result back. If that matters for a task, make the task idempotent. Three usual ways:

- Pass an idempotency key to the API you call, so a repeated call is recognized.
- Write to databases with an upsert or a `MERGE` instead of an `INSERT`.
- Write files under a temporary name, then rename them.

## Workflows that wait

Kestra can suspend a workflow with a `Pause` or an `Approval` task and resume it later, automatically or manually. It can also schedule a workflow at a specific date, or trigger one workflow after another. A waiting execution is state in the database, so it survives restarts and redeploys like any other.

## Retries cover task failures

So far this was about failures of Kestra itself. By configuring [retries](/docs/workflow-components/retries), you also make a workflow tolerant of task failures: the engine tries the task again, several times if needed, with a policy set at the flow or the task level.

Each task attempt is itself durable. It is immutable, and it is persisted before the result is sent to the queue, so the history of attempts survives an engine failure too.

## Where durability stops

Kestra is durable between tasks. It is not durable inside a task: if a task fails, it restarts from the beginning. This includes the `WorkingDirectory` task, whose sub-tasks are executed as a single step inside the Worker. The same goes for an `AIAgent` task: it runs as one task, so it is durable between tasks, not between the tool calls it makes.

Kestra 2.1 starts to close that gap for scripts. With [checkpoints](/docs/scripts/checkpoints), in beta, a script task with `durable: true` saves its progress as it runs, and a retry or a restart picks up where it stopped.

## Compared with Temporal and Restate

Tools like Temporal or Restate resume a workflow by replaying it: they run the workflow code again from the start and feed it the results they recorded. For the replay to land in the same place, the developer has to guarantee **determinism** in their own code: no wall-clock time, no randomness, replay-safe versioning, manual checkpoints.

Kestra replays nothing. The Executor loads the persisted state of the execution and decides the next task. The flow is declarative YAML, so the engine guarantees the deterministic execution of the workflow, and nobody can break it with their code.

| | Replay (Temporal, Restate) | Kestra |
|---|---|---|
| What is stored | Event history or journal: one entry per completed step | The execution, with the state and outputs of each task run |
| Resume | Re-run the workflow code from the start, return recorded results for completed steps | Load the execution, compute the next task from the flow |
| User code re-run | Yes, the whole workflow function | No |
| Constraint | Workflow code must be deterministic: no wall-clock time, no randomness, replay-safe versioning | None on the flow: YAML, resolved by the Executor |
| Granularity | Each recorded step | Each task. Inside a task: script checkpoints |

Kestra also has a UI and an API to restart an execution, or replay it from any task with the persisted state of the steps before it. Code-first tools usually don't offer this.

Kestra is a **durable workflow execution engine**: it persists the state of an execution between each step, and it resumes the execution by itself after an internal failure.

## Go further

- The [Executor](/docs/architecture/server-components/executor) and [Worker](/docs/architecture/server-components/worker) pages describe each component in detail.
- [Server lifecycle](/docs/administrator-guide/server-lifecycle) covers heartbeats, server states, and the restart strategies for the tasks of a lost Worker.
- [High availability](/docs/administrator-guide/high-availability) explains how many instances of each component to run.
- [Script checkpoints](/docs/scripts/checkpoints) make a long script durable inside a single task.

Questions about the engine are welcome on [GitHub](https://github.com/kestra-io/kestra) or in the [Kestra community on Slack](/slack).
