---
title: "Workflow Outputs in Kestra: Share Data Between Tasks"
h1: Capture and Reuse Execution Results Across Tasks and Flows
description: Leverage Outputs in Kestra to share data between tasks and flows. Learn to capture, store, and reuse execution results and artifacts in your workflows.
icon: /src/contents/docs/icons/flow.svg
sidebarTitle: Outputs
---

Outputs let you pass data between tasks and flows.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/j6Iyn5rCeRI?si=2al6ZgqzfNqAJ0Wf" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

Outputs are stored in the flow's execution context and accessible by all downstream tasks and flows. Each task defines its own output attributes; see the task's plugin documentation for details, or inspect them in the **Input/Output** tab of the **Execution** page.

:::alert{type="warning"}
Do not use outputs to fetch sensitive data such as passwords, secrets, or API tokens. All data fetched via outputs is stored in clear text in the backend database, internal storage, logs, and API responses. Use [Secrets](../../06.concepts/04.secret/index.md) instead. Enterprise Edition and Kestra Cloud offer native integrations with [external secrets managers](../../07.enterprise/02.governance/secrets-manager/index.md).
:::

## Output reference syntax

Task outputs are referenced with `{{ outputs.<task_id>.<attribute> }}` in any dynamic property:

```yaml
id: task_outputs_example
namespace: company.team

tasks:
  - id: produce_output
    type: io.kestra.plugin.core.output.OutputValues
    values:
      result: my output {{ execution.id }}

  - id: use_output
    type: io.kestra.plugin.core.log.Log
    message: "The previous task output is {{ outputs.produce_output.values.result }}"
```

Use [OutputValues](/plugins/core/output/io.kestra.plugin.core.output.outputvalues) to emit named values for downstream tasks. Access each entry with `outputs.<task_id>.values.<key>`.

File outputs are previewable and downloadable from the execution's **Input/Output** tab; any output can be inspected and debugged using the built-in expression evaluator on the same tab. See [Outputs](../../03.tutorial/03.outputs/index.md) in the tutorial.

For loop iteration outputs, sibling task outputs, and the `loopOutputs()` function, see [Flowable tasks](../01.tasks/00.flowable-tasks/index.md#loop) and [Loop best practices](../../14.best-practices/11.loop/index.md).

## Internal storage

Tasks that produce large results write them to Kestra's internal storage and return a URI. Downstream tasks reference the URI directly. For a full explanation of how internal storage works, including `fetchType` and file lifetime, see [Data Storage](../../06.concepts/11.storage/index.md).

```yaml
id: output_sample
namespace: company.team

tasks:
  - id: output_from_query
    type: io.kestra.plugin.gcp.bigquery.Query
    sql: |
      SELECT * FROM `bigquery-public-data.wikipedia.pageviews_2023`
      WHERE DATE(datehour) = current_date()
      ORDER BY datehour desc, views desc
      LIMIT 10
    store: true

  - id: write_to_csv
    type: io.kestra.plugin.serdes.csv.IonToCsv
    from: "{{ outputs.output_from_query.uri }}"
```

## Flow outputs

Flows can declare strongly typed outputs that are surfaced in the **Overview** tab and accessible to parent flows via the [Subflow](/plugins/core/flow/io.kestra.plugin.core.flow.subflow) task:

```yaml
id: flow_outputs
namespace: company.team

tasks:
  - id: mytask
    type: io.kestra.plugin.core.output.OutputValues
    values:
      result: this is a task output used as a final flow output

outputs:
  - id: final
    type: STRING
    value: "{{ outputs.mytask.values.result }}"
```

Supported output types: `ARRAY`, `BOOL`, `DATE`, `DATETIME`, `DURATION`, `EMAIL`, `FILE`, `FLOAT`, `INT`, `JSON`, `MULTISELECT`, `SECRET`, `SELECT`, `STRING`, `TIME`, `URI`, `YAML`.

### Child flow output access

A child flow's declared outputs are accessible in the parent via `{{ outputs.<subflow_task_id>.outputs.<output_id> }}`:

```yaml
id: parent_flow
namespace: company.team

tasks:
  - id: subflow
    type: io.kestra.plugin.core.flow.Subflow
    flowId: flow_outputs
    namespace: company.team
    wait: true

  - id: log_subflow_output
    type: io.kestra.plugin.core.log.Log
    message: "{{ outputs.subflow.outputs.final }}"
```

The double `outputs` is intentional: the first accesses the Subflow task's outputs, the second accesses the child flow's declared output `final`.

### Conditional output values

A ternary expression selects between output values based on task state:

```yaml
id: conditionally_return_output
namespace: company.team

inputs:
  - id: run_task
    type: BOOL
    defaults: true

tasks:
  - id: main
    type: io.kestra.plugin.core.output.OutputValues
    values:
      result: Hello World!
    runIf: "{{ inputs.run_task }}"

  - id: fallback
    type: io.kestra.plugin.core.output.OutputValues
    values:
      result: fallback output

outputs:
  - id: flow_output
    type: STRING
    value: "{{ tasks.main.state != 'SKIPPED' ? outputs.main.values.result : outputs.fallback.values.result }}"
```

## Encrypted outputs

:::badge{version=">=0.23" editions="EE,Cloud"}
:::

Script tasks can emit encrypted outputs that are masked in the UI using the `encryptedOutputs` syntax:

```yaml
id: encrypted_output
namespace: company.team

tasks:
  - id: hello
    type: io.kestra.plugin.scripts.shell.Script
    script: |
      echo '::{"outputs":{"plaintext":"plaintext_value"}}::'
      echo '::{"encryptedOutputs":{"encrypted":"my secret value"}}::'

  - id: print
    type: io.kestra.plugin.core.log.Log
    message: "{{ outputs.hello['vars']['encrypted'] }}"
```

:::alert{type="warning"}
The script prints the value to standard output in plain text, and Kestra encrypts it only after reading the line. Kestra's own logs never show the value, but the container's output contains it, so it reaches `docker logs`, Kubernetes pod logs, node log collectors, and the cloud logging services that remote task runners write to. Restrict access to those logs, or run the task with the [Process task runner](../../task-runners/04.types/01.process-task-runner/index.md), whose output goes only to Kestra.
:::

The `encrypted` output is stored and displayed encoded. See [Script outputs and metrics](../../16.scripts/06.outputs-metrics/index.md) for full details.
