---
title: "Performance Upgrades in Kestra 2.1"
description: "TODO"
date: 2026-12-29T13:00:00
category: Solutions
author:
  name: Loïc Mathieu
  linkedin: https://www.linkedin.com/in/lo%C3%AFc-mathieu-475b144/
  image: lmathieu
  role: Lead Developer
image: TODO
---

Kestra 2.0 rebuilds the execution engine and brings [impressive performance enhancements](/blogs/performance-improvements-2-0) with sustained throughput to 4000 executions per minute on the same Postgres, with lower latency and a flat p99. But we didn't stop there and continue improving the engine in 2.1.

## The Executor now use a shared thread pool

Before 2.1, the Executor uses two thread pool:
1. For the execution update event message: it was used each time an executing is updated.
2. For the worker task result message: it was used each time the Worker send back a task execution result to the Executor.

There was a lot of situations where one of the pool was full whereas the other still have capacity so the Executor still have available resources waiting for other kind of messages to process. To maximize utilization, we now use a single thread pool, shared by both message consumers.

This change allow Kestra to now sustain up to 5000 executions/min - 10000 tasks/min with the Postgres backend whereas 2.0 only sustain 4000 executions/min - 8000 task/min.

Average and p99 latency also see a small gain around 10% or reduction.

More information in the pull request [#20568](https://github.com/kestra-io/kestra/pull/20568).

## Loop task improvement

The new `Loop` task which replaces the old `ForEach` task with a new execution model has seen a nice performance improvement by two small changes:
1. It was reading task outputs without a primary key in the request defeating the index leading to a full table scan
2. The deserialization of the loop values was improved for numeric types

Both allow to a nice latency improvements of 25% (at low throughput) to 40% (at high throughput).

For example, processing 100 iterations decreased from 2.3s to 1.7s of latency (-24%), 1000 iterations from 14.8s to 11.3s (24%) and 10000 iterations from 3mn51s to 2mn3s (-47%).

More information in the pull request [#20639](https://github.com/kestra-io/kestra/pull/20639).

## Flowable task improvement

Flowable tasks are core Kestra tasks responsible to the orchestration part of your workload (loop, if, sequential, switch, ...) they are the backbone of your workflow and are executed by the Executor itself.

In 2.1, we process flowable tasks before sending worker tasks to the Worker so if a flowable task creates a Worker Task it didn't wait for the next executor cycle to send it to the Worker.

In our reference benchmark (a workflow with 5 flowable tasks) it shows an average latency reduction ranging from 20% (low throughput) to 60% (high throughut) and increase our supported throughput from 1000 executions/min - 5000 tasks/min up to 1200 executions/min - 6000 tasks/mn.

More information in the pull request [#19411](https://github.com/kestra-io/kestra/pull/19411).

## TODO RBAC cache + frontend improvement

https://github.com/kestra-io/kestra-ee/pull/11628

## Small performance and memory optimization

Overall performance is made of a lot of small improvements that, one on top of the other, adds up and allow us to achieve such impressive results. In 2.1 a lot of small improvements in various areas has been made, some saving a few CPU cycles, some a few memory allocations:
- Improvement to flow trigger processing when no flow trigger listens to the execution state (see [#22677](https://github.com/kestra-io/kestra/pull/22677)).
- Read executions as bytes in Postgres/MySQL/H2, saving both CPU cycles and memory allocations (see [#22627](https://github.com/kestra-io/kestra/pull/22627)).
- Avoid copying messages payload twice between the Controller and the Worker (see [#22483](https://github.com/kestra-io/kestra/pull/22483)).
- Replace the library we use to generates our identifier by a handroll version 3x more performance and with 6x to 18x less allocation contributed by [Moamen Hesham](https://github.com/moamenhesham0) (see [#17785](https://github.com/kestra-io/kestra/pull/17785)).
- And many other small improvements like PRs [#22459](https://github.com/kestra-io/kestra/pull/22459) for our serialization layer and [#22484](https://github.com/kestra-io/kestra/pull/22484) for multiple small savings.

Those changes would improve areas we don't necessary benchmark, lower the memory allocation and improve overall resource utilziation of Kestra.

## Conclusion

TODO

:::alert{type="info"}
If you have any questions, reach out via [Slack](/slack) or open a [GitHub issue](https://github.com/kestra-io/kestra).

If you like the project, give us a [GitHub star](https://github.com/kestra-io/kestra) and join [the community](/slack).
:::
