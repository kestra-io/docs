---
title: "Flowable Tasks in Kestra: Control Flow Logic"
h1: Control Execution Flow with Sequential, Parallel, and Loop Tasks
description: Deep dive into Kestra Flowable Tasks. Learn to control execution flow with sequential, parallel, switch, if/else, loops, and error handling constructs.
sidebarTitle: Flowable Tasks
icon: /src/contents/docs/icons/flow.svg
---

Flowable tasks control orchestration logic: branching, looping, and parallelizing work, without performing heavy computation.

Flowable tasks use [expressions](../../../expressions/index.mdx) from the execution context to determine which tasks run next.

### Sequential

`Sequential` runs child tasks one after another, with optional `errors` and `finally` hooks.

Tasks inside a `Sequential` block can reference sibling task outputs using `{{ outputs.sibling_id.value }}`.

```yaml
id: sequential
namespace: company.team

tasks:
  - id: sequential
    type: io.kestra.plugin.core.flow.Sequential
    tasks:
      - id: first_task
        type: io.kestra.plugin.core.output.OutputValues
        values:
          result: "{{ task.id }} > {{ taskrun.startDate }}"

      - id: second_task
        type: io.kestra.plugin.core.log.Log
        message: "{{ task.id }} > {{ outputs.first_task.values.result }}"

  - id: last
    type: io.kestra.plugin.core.log.Log
    message: "{{ task.id }} > {{ taskrun.startDate }}"
```

For more details, see the [Sequential Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.sequential).

### Parallel

`Parallel` starts all child tasks concurrently, reducing total elapsed time when tasks are independent. Because branches run simultaneously, you cannot access the output of a sibling task from within the same `Parallel` block; outputs are only available to tasks that run after the `Parallel` task completes.

The `concurrent` property caps how many branches run at once (`0` = no limit, the default).

```yaml
id: parallel
namespace: company.team

tasks:
  - id: parallel
    type: io.kestra.plugin.core.flow.Parallel
    concurrent: 2
    tasks:
      - id: branch_1
        type: io.kestra.plugin.core.log.Log
        message: "{{ task.id }} > {{ taskrun.startDate }}"

      - id: branch_2
        type: io.kestra.plugin.core.log.Log
        message: "{{ task.id }} > {{ taskrun.id }}"

  - id: last
    type: io.kestra.plugin.core.log.Log
    message: "{{ task.id }} > {{ taskrun.startDate }}"
```

`Sequential` nested inside `Parallel` branches runs multi-step sequences concurrently:

```yaml
  - id: parallel
    type: io.kestra.plugin.core.flow.Parallel
    tasks:
      - id: sequence1
        type: io.kestra.plugin.core.flow.Sequential
        tasks:
          - id: task1
            type: io.kestra.plugin.core.log.Log
            message: "step 1a"
          - id: task2
            type: io.kestra.plugin.core.log.Log
            message: "step 1b"
      - id: sequence2
        type: io.kestra.plugin.core.flow.Sequential
        tasks:
          - id: task3
            type: io.kestra.plugin.core.log.Log
            message: "step 2a"
          - id: task4
            type: io.kestra.plugin.core.log.Log
            message: "step 2b"
```

When a branch fails with no retry left, `Parallel` interrupts the other branches that are still running and sets them to `FAILED`. The `onChildFailure` property controls this behavior:

- `FAIL` (default): interrupt the running branches and set them to `FAILED`.
- `CANCEL`: interrupt the running branches and set them to `CANCELLED`.
- `CONTINUE`: let the running branches finish.

With any value, the `Parallel` task ends in `FAILED` and its `errors` and `finally` tasks run. In the following example, `long_running` finishes its full minute even though `fails_fast` fails:

```yaml
  - id: parallel
    type: io.kestra.plugin.core.flow.Parallel
    onChildFailure: CONTINUE
    tasks:
      - id: fails_fast
        type: io.kestra.plugin.core.execution.Fail

      - id: long_running
        type: io.kestra.plugin.core.flow.Sleep
        duration: PT1M
```

For more details, refer to the [Parallel Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.parallel).

### Switch

`Switch` routes execution to a matching case based on the value of an expression. In the following example, an input determines which branch runs.

```yaml
id: switch
namespace: company.team

inputs:
  - id: param
    type: BOOL

tasks:
  - id: decision
    type: io.kestra.plugin.core.flow.Switch
    value: "{{ inputs.param }}"
    cases:
      true:
        - id: is_true
          type: io.kestra.plugin.core.log.Log
          message: "This is true"
      false:
        - id: is_false
          type: io.kestra.plugin.core.log.Log
          message: "This is false"
```

For more plugin details, refer to the [Switch Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.switch).

### If

`If` runs one branch of tasks when a condition is true and an optional `else` branch when it is false. The condition must evaluate to a boolean: `0`, `-0`, `null`, and `''` evaluate to `false`; all other values evaluate to `true`.

```yaml
id: if_condition
namespace: company.team

inputs:
  - id: param
    type: BOOL

tasks:
  - id: if
    type: io.kestra.plugin.core.flow.If
    condition: "{{ inputs.param }}"
    then:
      - id: when_true
        type: io.kestra.plugin.core.log.Log
        message: "This is true"
    else:
      - id: when_false
        type: io.kestra.plugin.core.log.Log
        message: "This is false"
```

For more details, check out the [If Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.if).

### Loop

The `Loop` task iterates over a set of values and runs child tasks for each item in an isolated sub-execution with its own context.

`values` accepts a list, a JSON array string, a map, or an ION file URI. When `values` is a URI, Kestra performs one iteration per line of the file. When `values` is a list or a JSON array string, Kestra drops duplicate elements, so `["a", "b", "a"]` runs two iterations.

```yaml
id: loop-basic
namespace: company.team

tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.Loop
    values: ["value 1", "value 2", "value 3"]
    tasks:
      - id: log
        type: io.kestra.plugin.core.log.Log
        message: "index={{ item.index }} value={{ item.value }}"
```

Inside each iteration, use the `item` variable to access the iteration context:

| Expression | Description |
|---|---|
| `{{ item.index }}` | Zero-based iteration index |
| `{{ item.value }}` | Current iteration value; a string, or a map when the Loop sets `parseValues: true` |
| `{{ item.key }}` | Current map key when `values` is a map; not set for list or URI values |
| `{{ item.parent.index }}` | Index of the nearest enclosing loop (nested loops only) |
| `{{ item.parent.value }}` | Value of the nearest enclosing loop (nested loops only) |
| `{{ item.parents[n].value }}` | Value of the nth enclosing loop, counting from the outermost (`[0]` = outermost loop) |

For more details on `item`, see [loop iteration context](../../../expressions/01.context/index.mdx#loop-iteration-context) in the expressions reference.

#### Iterating over objects

When `values` contains a list of objects, each `item.value` is a JSON string by default. Use `fromJson(item.value).field` to read fields, or set [`parseValues: true`](#read-object-fields-with-parsevalues) to read them as `item.value.field`.

```yaml
id: parallel_tasks_example
namespace: company.team

tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.Loop
    values:
      - { id: 101, email: "a@example.com" }
      - { id: 102, email: "b@example.com" }
    fetchType: AUTO
    outputs:
      - id: user_id
        type: INT
        value: "{{ fromJson(item.value).id }}"
      - id: email
        type: STRING
        value: "{{ fromJson(item.value).email }}"
    tasks:
      - id: log_user
        type: io.kestra.plugin.core.log.Log
        message: "User {{ fromJson(item.value).id }} -> {{ fromJson(item.value).email }}"
```

#### Read object fields with `parseValues`

:::badge{version=">=2.1" editions="OSS,EE,Cloud"}
:::

Set `parseValues: true` to parse each value as a JSON object before the iteration starts. `item.value` is then a map, so `item.value.field` works in every task inside the loop, in the Loop `outputs` block, and in `breakWhen`.

```yaml
id: loop-parse-values
namespace: company.team

tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.Loop
    values:
      - { id: 101, email: "a@example.com" }
      - { id: 102, email: "b@example.com" }
    parseValues: true
    outputs:
      - id: user_id
        type: INT
        value: "{{ item.value.id }}"
    tasks:
      - id: log_user
        type: io.kestra.plugin.core.log.Log
        message: "User {{ item.value.id }} -> {{ item.value.email }}"
```

Keep the following in mind when you set `parseValues: true`:

- Only JSON objects become maps. If a value is a JSON array, a number, a plain string, or invalid JSON, `item.value` stays a string and Kestra logs a warning. The iteration still runs.
- Remove `fromJson(item.value)` from the loop. `fromJson()` expects a string, so it fails when `item.value` is a map.
- In nested loops, `item.parent.value` and `item.parents[n].value` follow the `parseValues` setting of the loop they come from.
- Kestra still stores each value as a string. The `item.value` recorded in the Loop's `outputs` stays a string.

#### Concurrent execution

By default (`concurrencyLimit: 0`), all iterations run in parallel and workers regulate actual throughput. Set `concurrencyLimit` to a positive integer to cap how many iterations run at once. Any value set on the task or via a [policy](../../../07.enterprise/02.governance/policies/index.md) takes precedence over the default.

```yaml
tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.Loop
    values: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    concurrencyLimit: 0
    tasks:
      - id: parallel
        type: io.kestra.plugin.core.flow.Parallel
        tasks:
          - id: log
            type: io.kestra.plugin.core.log.Log
            message: "Processing {{ item.value }}"
          - id: shell
            type: io.kestra.plugin.scripts.shell.Commands
            commands:
              - "echo done {{ item.value }}"
```

When several iterations pause at once, for example on a [`Pause`](#pause) task, the execution that runs the Loop stays `PAUSED` until every paused iteration is resumed. It then continues with the next task.

#### Failure propagation

By default (`transmitFailed: true`), a failed iteration causes the Loop task itself to fail. Set `transmitFailed: false` to let the loop continue even when individual iterations fail.

```yaml
tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.Loop
    values: ["ok", "fail", "ok"]
    transmitFailed: false
    tasks:
      - id: maybe_fail
        type: io.kestra.plugin.core.flow.If
        condition: '{{ item.value == "fail" }}'
        then:
          - id: do_fail
            type: io.kestra.plugin.core.execution.Fail
        else:
          - id: success
            type: io.kestra.plugin.core.log.Log
            message: "OK: {{ item.value }}"
```

#### Error handling per iteration

Use `errors:` to run tasks when an iteration fails, and `finally:` to run a block once after all iterations complete regardless of outcome. `errors:` runs within the failing iteration regardless of `transmitFailed`: with `transmitFailed: true` (default), the loop stops after the failing iteration completes; with `transmitFailed: false`, the loop continues to subsequent iterations. `finally:` always runs regardless.

```yaml
tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.Loop
    values:
      - ok
      - boom
      - ok
    transmitFailed: false
    tasks:
      - id: maybe_fail
        type: io.kestra.plugin.scripts.shell.Commands
        commands:
          - |
            if [ "{{ item.value }}" = "boom" ]; then
              echo "failing on {{ item.value }}" >&2
              exit 1
            fi
            echo "ok {{ item.value }}"
    errors:
      - id: handle_error
        type: io.kestra.plugin.core.log.Log
        message: "Iteration {{ item.index }} ({{ item.value }}) failed"
    finally:
      - id: cleanup
        type: io.kestra.plugin.core.log.Log
        message: "Loop completed (with or without failures)"
```

#### Stop early with `breakWhen`

Set `breakWhen` to a Pebble expression that Kestra evaluates after each iteration finishes. When the expression is truthy (`true`, a non-empty string, or a non-zero number), the loop starts no new iterations and counts the remaining ones as `SKIPPED` in `terminatedIterations`.

In addition to `item`, the expression can read the iteration that just finished:

| Variable | Description |
|---|---|
| `iteration.executionId` | Execution ID of the iteration |
| `iteration.state` | Final state of the iteration, such as `SUCCESS` or `FAILED` |
| `iteration.outputs` | Values declared in the Loop `outputs` block for that iteration |

The following example fetches pages one at a time and stops after the first page that reports no more data:

```yaml
id: loop-break-when
namespace: company.team

tasks:
  - id: fetch_pages
    type: io.kestra.plugin.core.flow.Loop
    values: [1, 2, 3, 4, 5]
    concurrencyLimit: 1
    breakWhen: "{{ iteration.outputs.has_more == false }}"
    outputs:
      - id: has_more
        type: BOOL
        value: "{{ outputs.fetch.values.page | number < 3 }}"
    tasks:
      - id: fetch
        type: io.kestra.plugin.core.output.OutputValues
        values:
          page: "{{ item.value }}"
```

Kestra checks `breakWhen` only while some iterations have not started yet. With the default `concurrencyLimit: 0`, every iteration starts at once, so `breakWhen` has no effect. Set `concurrencyLimit: 1` to check the condition before each new iteration starts.

To stop on a failed iteration, set `transmitFailed: false` and check `iteration.state`. With the default `transmitFailed: true`, the first failed iteration fails the loop before Kestra evaluates `breakWhen`.

#### Nested loops

Loops can be nested to any depth. Because `item` is bound to the loop execution rather than individual task runs, flowable tasks nested inside a loop can access `item` directly without a `parent.` prefix.

`item.parents` lists the enclosing loops from the outermost inward. `item.parents[0]` is the outermost loop, and the last element is the immediate parent, the same as `item.parent`.

```yaml
tasks:
  - id: outer
    type: io.kestra.plugin.core.flow.Loop
    values: ["bucket1", "bucket2"]
    tasks:
      - id: middle
        type: io.kestra.plugin.core.flow.Loop
        values: [2025, 2026]
        tasks:
          - id: inner
            type: io.kestra.plugin.core.flow.Loop
            values: ["Jan", "Feb", "Mar"]
            tasks:
              - id: log
                type: io.kestra.plugin.core.log.Log
                message: "bucket={{ item.parents[0].value }} year={{ item.parent.value }} month={{ item.value }}"
```

#### Loop outputs

By default, task outputs produced inside a loop are not accessible to tasks that run after the loop. Use the `outputs` property on the Loop task to explicitly declare which values to expose.

```yaml
id: loop-outputs
namespace: company.team

tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.Loop
    values: ["a", "b", "c"]
    fetchType: AUTO
    outputs:
      - id: result
        type: STRING
        value: "{{ outputs.process.values.result }}"
    tasks:
      - id: process
        type: io.kestra.plugin.core.output.OutputValues
        values:
          result: "processed {{ item.value }}"

  - id: summary
    type: io.kestra.plugin.core.log.Log
    message: "Loop ran {{ outputs.loop.iterationCount }} iterations"
```

The loop also exposes monitoring outputs regardless of whether `outputs` is declared:

| Output | Description |
|---|---|
| `iterationCount` | Total number of iterations |
| `runningIterations` | Iterations still in progress |
| `terminatedIterations` | Count of finished iterations per final state, for example `{"SUCCESS": 2, "SKIPPED": 2}` |

The `fetchType` property controls how iteration outputs are collected:

- `FETCH` keeps each iteration's declared outputs inline in the execution context. Use it for small iteration counts.
- `STORE` writes each iteration's declared outputs to an ION file in internal storage. Each entry in `outputs.<loop_id>.outputs` then holds only a `uri` to that file, so `loopOutputs()` returns `null` for your declared output IDs. Use it for large iteration counts.
- `AUTO` (the default) uses `STORE` when `values` is a URI and `FETCH` otherwise.

When no iteration produces the declared outputs, for example because `values` is empty or every iteration failed with `transmitFailed: false`, `outputs.<loop_id>.outputs` is an empty list and `loopOutputs()` returns `[]`.

#### Processing large files

When `values` is a list of URIs from a [`Split`](/plugins/core/storage/io.kestra.plugin.core.storage.split) task, each iteration receives one chunk URI as `item.value`. The following example splits a large file into chunks, processes each in parallel, and merges the results:

Passing `values: "{{ outputs.split.uris }}"` where `outputs.split.uris` is a **list** is different from passing a single file URI. When `values` is a list, each `item.value` is one element of that list. When `values` is a single URI string, Kestra iterates line-by-line through the file.

```yaml
id: map-reduce
namespace: company.team

tasks:
  - id: download
    type: io.kestra.plugin.core.http.Download
    uri: https://huggingface.co/datasets/kestra/datasets/raw/main/csv/orders.csv

  - id: to_ion
    type: io.kestra.plugin.serdes.csv.CsvToIon
    from: "{{ outputs.download.uri }}"

  - id: split
    type: io.kestra.plugin.core.storage.Split
    from: "{{ outputs.to_ion.uri }}"
    rows: 25

  - id: per_chunk
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ outputs.split.uris }}"
    concurrencyLimit: 4
    fetchType: FETCH
    outputs:
      - id: data
        type: STRING
        value: "{{ outputs.aggregate.uri }}"
    tasks:
      - id: aggregate
        type: io.kestra.plugin.transform.Aggregate
        from: "{{ item.value }}"
        outputType: STORE
        groupBy: [customer_email]
        aggregates:
          orders:
            expr: count()
            type: INT
          revenue:
            expr: sum(todecimal(total))
            type: DECIMAL

  - id: concat
    type: io.kestra.plugin.core.storage.Concat
    files: "{{ loopOutputs(outputs.per_chunk.outputs, 'data') }}"
    extension: .ion

  - id: reduce
    type: io.kestra.plugin.transform.Aggregate
    from: "{{ outputs.concat.uri }}"
    outputType: STORE
    groupBy: [customer_email]
    aggregates:
      orders:
        expr: sum(orders)
        type: INT
      revenue:
        expr: sum(revenue)
        type: DECIMAL
```

`fetchType: FETCH` collects per-iteration output URIs inline; pass them to `Concat` via `loopOutputs(outputs.per_chunk.outputs, 'data')`.

#### Accessing loop outputs in a script task

The following example runs a Python task inside a loop to compute a value, then reads the collected results in a subsequent Python task using the monitoring output and the Kestra Python SDK.

```yaml
id: loop-python-outputs
namespace: company.team

tasks:
  - id: process_items
    type: io.kestra.plugin.core.flow.Loop
    values: [1, 2, 3, 4, 5]
    outputs:
      - id: squared
        type: INT
        value: "{{ outputs.compute.vars.result }}"
    tasks:
      - id: compute
        type: io.kestra.plugin.scripts.python.Script
        dependencies:
          - kestra
        script: |
          from kestra import Kestra
          n = {{ item.value }}
          Kestra.outputs({"result": n * n})

  - id: analyze
    type: io.kestra.plugin.scripts.python.Script
    dependencies:
      - kestra
    script: |
      from kestra import Kestra

      iteration_count = {{ outputs.process_items.iterationCount }}

      # outputs.process_items.outputs is a list of iteration results:
      # [{"item": {"value": "1", "iteration": 0}, "outputs": {"squared": 1}}, ...]
      all_outputs = {{ outputs.process_items.outputs | toJson }}

      squared_values = [iteration["outputs"]["squared"] for iteration in all_outputs]

      print(f"Processed {iteration_count} items")
      print(f"Squared values: {squared_values}")
      print(f"Sum of squares: {sum(squared_values)}")

      Kestra.outputs({"total": sum(squared_values)})
```

`outputs.process_items.iterationCount` is always available after the loop finishes. With an empty `values` list, the loop ends in `SUCCESS` with an `iterationCount` of `0`. `outputs.process_items.outputs` is a list of iteration results: each entry contains an `item` object (`value`, the zero-based `iteration`, and `key` when `values` is a map) and an `outputs` map of the declared output values. The list follows the order in which iterations finished, so `outputs.process_items.outputs[0]` isn't necessarily the first iteration. To read a specific iteration, filter on `item.iteration`: `{{ outputs.process_items.outputs | jq('.[] | select(.item.iteration == 0) | .outputs.squared') | first }}`. To extract one output across all iterations as a list, use the `loopOutputs()` function: `{{ loopOutputs(outputs.process_items.outputs, 'squared') }}`. That list is also in completion order and holds the output values only, so to pair each result with its input, read `item.iteration` from the same entry of `outputs.process_items.outputs`. Use the iteration index rather than `item.value`, because `values` can contain duplicates.

For more details, see the [Loop task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.loop).


### LoopUntil

`LoopUntil` runs a group of tasks repeatedly until a boolean condition evaluates to `true`. After each iteration, the task evaluates the `condition` expression; if it evaluates to `false`, the block is executed again after the configured interval.


Key properties:

- `condition`: expression evaluated after each iteration; has access to the child task outputs from the most recent run (e.g. `{{ outputs.checkStatus.code }}`).
- `tasks`: the list of child tasks to run before re-evaluating the condition.
- `checkFrequency`: optional guardrails that define `interval`, `maxIterations`, and/or `maxDuration` between repeats. (See the [LoopUntil migration note](../../../11.migration-guide/v0.23.0/loop-until-defaults/index.md) for default values.)
- `failOnMaxReached`: if `true`, the task fails when `maxIterations` or `maxDuration` is reached without the condition becoming true. Default: `false` (the task succeeds when limits are reached).

After the loop completes, `outputs.<task_id>.iterationCount` holds the total number of iterations (1-based).

Example: poll an API until it returns HTTP 200, checking every 30 seconds and stopping after 50 attempts if it never succeeds.

```yaml
id: loop_until
namespace: company.team

tasks:
  - id: loop
    type: io.kestra.plugin.core.flow.LoopUntil
    condition: "{{ outputs.ping.code == 200 }}"
    checkFrequency:
      interval: PT30S
      maxIterations: 50
    tasks:
      - id: ping
        type: io.kestra.plugin.core.http.Request
        method: GET
        uri: https://kestra.io/api/mock
```

For more details, refer to the [LoopUntil Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.loopuntil).

### AllowFailure

`AllowFailure` lets child tasks fail without failing the overall execution. If any child task fails:
- The `AllowFailure` task is marked with status `WARNING`.
- All child tasks inside `AllowFailure` stop immediately.
- The execution continues for all other tasks.
- At the end, the execution as a whole is marked as status `WARNING`.

In the following example:
- `allow_failure` will be labelled as `WARNING`.
- `ko` will be labelled as `FAILED`.
- `next` will not be run.
- `end` will be run and labelled `SUCCESS`.

```yaml
id: each
namespace: company.team

tasks:
  - id: allow_failure
    type: io.kestra.plugin.core.flow.AllowFailure
    tasks:
      - id: ko
        type: io.kestra.plugin.core.execution.Fail
      - id: next
        type: io.kestra.plugin.core.log.Log
        message: "{{ task.id }} > {{ taskrun.startDate }}"

  - id: end
    type: io.kestra.plugin.core.log.Log
    message: "{{ task.id }} > {{ taskrun.startDate }}"
```

For more details, refer to the [AllowFailure Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.allowfailure).

### Fail

`Fail` explicitly fails the execution, optionally guarded by a `condition` expression. Without a `condition`, `Fail` always fails unconditionally.

```yaml
id: fail_on_switch
namespace: company.team

inputs:
  - id: param
    type: STRING
    required: true

tasks:
  - id: switch
    type: io.kestra.plugin.core.flow.Switch
    value: "{{ inputs.param }}"
    cases:
      case1:
        - id: case1
          type: io.kestra.plugin.core.log.Log
          message: Case 1
      case2:
        - id: case2
          type: io.kestra.plugin.core.log.Log
          message: Case 2
      notexist:
        - id: fail
          type: io.kestra.plugin.core.execution.Fail
      default:
        - id: default
          type: io.kestra.plugin.core.log.Log
          message: default
```

With a condition, it can validate inputs before any work begins.

```yaml
id: fail_on_condition
namespace: company.team

inputs:
  - id: param
    type: STRING
    required: true

tasks:
  - id: before
    type: io.kestra.plugin.core.log.Log
    message: "I'm before the fail on condition"
  - id: fail
    type: io.kestra.plugin.core.execution.Fail
    condition: "{{ inputs.param == 'fail' }}"
  - id: after
    type: io.kestra.plugin.core.log.Log
    message: "I'm after the fail on condition"
```

For more information, refer to the [Fail Task documentation](/plugins/core/execution/io.kestra.plugin.core.execution.fail).

### Subflow

`Subflow` starts a child execution of another flow, letting you decompose complex workflows, share reusable logic across namespaces, and monitor each execution independently.

Required properties are `namespace` and `flowId`. Pass values to the subflow via `inputs`; those inputs must be declared in the subflow's definition.

By default (`wait: true`), the parent execution waits for the subflow to finish before continuing. Set `wait: false` to fire-and-forget; the parent moves on immediately without tracking the child's result.

When `wait: true`, the parent captures the subflow's final state and outputs:

- `{{ outputs.subflow_task.executionId }}`: the child execution ID
- `{{ outputs.subflow_task.state }}`: the child's final state (`SUCCESS`, `FAILED`, etc.)
- `{{ outputs.subflow_task.outputs.some_key }}`: a value from the subflow's declared outputs

`transmitFailed: true` (the default when `wait: true`) causes the parent to fail if the subflow fails. Set it to `false` to continue the parent regardless of the child's outcome.

```yaml
id: parent_flow
namespace: company.team

tasks:
  - id: call_subflow
    type: io.kestra.plugin.core.flow.Subflow
    namespace: company.team
    flowId: my_subflow
    inputs:
      user: "{{ inputs.username }}"
    wait: true
    transmitFailed: true

  - id: use_output
    type: io.kestra.plugin.core.log.Log
    message: "Subflow returned: {{ outputs.call_subflow.outputs.result }}"
```

`revision` pins the subflow to a specific version. `inheritLabels: true` forwards the parent's execution labels to the child. `scheduleDate` defers the child execution to a future time.

For more details, refer to the [Subflow Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.subflow).

### WorkingDirectory

`WorkingDirectory` runs its tasks in order, like `Sequential`, in one directory on one worker, so downstream tasks can read files written by earlier ones. It can hold flowable tasks such as `Parallel`, `If`, and `Switch`, and the tasks inside them run in the same directory on the same worker.

`Loop` iterations and `Subflow` executions are separate executions, so they don't run in the directory. Pass files to and from them with inputs and outputs instead.

The following flow writes two files in parallel, then reads both of them:

```yaml
id: working_dir_parallel
namespace: company.team

tasks:
  - id: working_dir
    type: io.kestra.plugin.core.flow.WorkingDirectory
    tasks:
      - id: fetch
        type: io.kestra.plugin.core.flow.Parallel
        tasks:
          - id: fetch_orders
            type: io.kestra.plugin.scripts.shell.Commands
            taskRunner:
              type: io.kestra.plugin.core.runner.Process
            commands:
              - echo "orders" > orders.txt

          - id: fetch_customers
            type: io.kestra.plugin.scripts.shell.Commands
            taskRunner:
              type: io.kestra.plugin.core.runner.Process
            commands:
              - echo "customers" > customers.txt

      - id: combine
        type: io.kestra.plugin.scripts.shell.Commands
        taskRunner:
          type: io.kestra.plugin.core.runner.Process
        commands:
          - cat orders.txt customers.txt
```

The following flow passes a file between two tasks:

```yaml
id: working_dir_flow
namespace: company.team

tasks:
  - id: working_dir
    type: io.kestra.plugin.core.flow.WorkingDirectory
    tasks:
      - id: first
        type: io.kestra.plugin.scripts.shell.Commands
        taskRunner:
          type: io.kestra.plugin.core.runner.Process
        commands:
          - 'echo "{{ taskrun.id }}" > {{ workingDir }}/stay.txt'

      - id: second
        type: io.kestra.plugin.scripts.shell.Commands
        taskRunner:
          type: io.kestra.plugin.core.runner.Process
        commands:
          - |
            echo '::{"outputs": {"stay":"'$(cat {{ workingDir }}/stay.txt)'"}}::'
```

Use `cache` to keep files from the directory between executions, such as the `node_modules` of a Node.js `Script` task:

```yaml
id: node_with_cache
namespace: company.team

tasks:
  - id: working_dir
    type: io.kestra.plugin.core.flow.WorkingDirectory
    cache:
      patterns:
        - node_modules/**
      ttl: PT1H
    tasks:
      - id: script
        type: io.kestra.plugin.scripts.node.Script
        beforeCommands:
          - npm install colors
        script: |
          const colors = require("colors");
          console.log(colors.red("Hello"));
```

Use `namespaceFiles` to copy [namespace files](../../../06.concepts/02.namespace-files/index.md) into the directory for every task:

```yaml
id: working_dir_namespace_files
namespace: company.team

tasks:
  - id: working_dir
    type: io.kestra.plugin.core.flow.WorkingDirectory
    namespaceFiles:
      enabled: true
      include:
        - dir1/*.*
      exclude:
        - dir2/*.*
    tasks:
      - id: shell
        type: io.kestra.plugin.scripts.shell.Commands
        commands:
          - cat dir1/file1.txt
```

#### Open and close task runs

Each `WorkingDirectory` adds two task runs to the execution:

- `<id>_open` runs first. It creates the directory on a worker and adds the namespace files, input files, and cached files. Every other task in the `WorkingDirectory` runs on that worker.
- `<id>_close` runs last, after the `finally` tasks, even when a task failed. It saves the output files and the cache, then deletes the directory. If it fails, the `WorkingDirectory` fails.

A task inside the `WorkingDirectory` can't use the ID `<id>_open` or `<id>_close`. Saving such a flow fails with a duplicate task ID error.

#### Retries and reruns

A task's own `retry` reruns it in the same directory, so it still sees the files written by earlier tasks.

The whole `WorkingDirectory` reruns from `<id>_open`, because its directory is deleted when it ends, in these cases:

- A `retry` set on the `WorkingDirectory`, on a task that contains it, or on the flow.
- A restart or replay of the execution.
- The loss of the worker during the run.

After a rerun, the `outputFiles` output holds only the files the rerun matched. If the rerun matches none, the `WorkingDirectory` has no `outputFiles` output, even if an earlier run produced some.

See the [WorkingDirectory task reference](/plugins/core/flow/io.kestra.plugin.core.flow.workingdirectory) for all properties.

### Pause

`Pause` halts the execution until it is manually resumed or a timeout expires. Tasks declared after the `Pause` in the flow run once the execution resumes.

A paused execution can be resumed manually from the **Gantt** tab on the execution page, or via the API at `POST /api/v1/executions/{executionId}/resume`.

```yaml
id: pause_for_approval
namespace: company.team

tasks:
  - id: before
    type: io.kestra.plugin.core.log.Log
    message: "Waiting for manual approval"

  - id: approval
    type: io.kestra.plugin.core.flow.Pause

  - id: after
    type: io.kestra.plugin.core.log.Log
    message: "Approved — continuing execution"
```

`pauseDuration` resumes the execution automatically after a fixed interval (ISO 8601 duration format). The `behavior` property controls what happens when that duration expires without a manual resume: `RESUME` continues (the default), `WARN` continues with a warning, `CANCEL` cancels the execution, or `FAIL` fails the task.

```yaml
tasks:
  - id: wait
    type: io.kestra.plugin.core.flow.Pause
    pauseDuration: PT5M
    behavior: WARN
```

`inputs` accepts structured input from the person approving the pause. Downstream tasks access those values via `{{ outputs.<pause_task_id>.inputs.<input_id> }}`.

```yaml
tasks:
  - id: wait_for_approval
    type: io.kestra.plugin.core.flow.Pause
    inputs:
      - id: approved
        description: Approve or reject
        type: BOOL
        defaults: true
      - id: reason
        description: Reason for decision
        type: STRING

  - id: log_decision
    type: io.kestra.plugin.core.log.Log
    message: "Decision: {{ outputs.wait_for_approval.inputs.approved }} — {{ outputs.wait_for_approval.inputs.reason }}"
```

For more details, refer to the [Pause Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.pause).

### DAG

`DAG` lets you declare tasks and their `dependsOn` links; Kestra derives execution order and runs tasks in parallel as their dependencies are satisfied.

Tasks with no `dependsOn` start immediately. The `concurrent` property caps how many tasks run at once (`0` = no limit, the default).

Note: UI no-code forms are not available for DAG tasks; configure them in YAML or the code editor.

```yaml
id: dag_flow
namespace: company.team

tasks:
  - id: dag
    type: io.kestra.plugin.core.flow.Dag
    tasks:
      - task:
          id: task1
          type: io.kestra.plugin.core.log.Log
          message: task 1
      - task:
          id: task2
          type: io.kestra.plugin.core.log.Log
          message: task 2 (depends on task1)
        dependsOn:
          - task1
      - task:
          id: task3
          type: io.kestra.plugin.core.log.Log
          message: task 3 (depends on task1)
        dependsOn:
          - task1
      - task:
          id: task4
          type: io.kestra.plugin.core.log.Log
          message: task 4 (depends on task2 and task3)
        dependsOn:
          - task2
          - task3
```

In this example, `task2` and `task3` run in parallel after `task1` completes, and `task4` starts once both finish.

`DAG` handles a failed task the same way as [`Parallel`](#parallel). By default, it interrupts the other tasks that are still running and sets them to `FAILED`. Set `onChildFailure` to `CANCEL` to set them to `CANCELLED` instead, or to `CONTINUE` to let them finish.

For more details, refer to the [DAG Task documentation](/plugins/core/flow/io.kestra.plugin.core.flow.dag).
