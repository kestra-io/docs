---
title: "Fail Early in Kestra: Stop Bad Runs Before They Become Incidents"
h1: Fail Early to Stop Bad Runs Before They Become Incidents
sidebarTitle: Fail Early
icon: /src/contents/docs/icons/admin.svg
stage: Intermediate
topics:
  - Kestra Workflow Components
  - Best Practices
description: Block an execution whose inputs are wrong, stop a run that extracted nothing before it writes, and fail a load that can't write its table, so a bad run never becomes an incident.
---

Stop a bad run at the first point it can be detected, before it writes anything that other flows or people depend on.

Most data incidents start with a run that should have stopped: a backfill with the wrong date, an extract that returned nothing, or a load that wrote to a table another process was repairing. The flow in this guide stops at each of these points:

1. A [check](../../05.workflow-components/07.checks/index.md) blocks the execution before it's created when its inputs are wrong.
2. A `timeout` fails a task that hangs instead of letting it hold a worker.
3. An [`Assert`](/plugins/core/execution/io.kestra.plugin.core.execution.assert) task stops the run when the extracted data fails a rule, before the load.
4. In the Enterprise Edition, `assetFailureBehavior: FAIL` stops the load before it runs when another owner has locked its table, for example a [blast radius lock](../03.blast-radius-with-assets/index.md).

## Prerequisites

- The check, timeout, and assertion work in every edition. The asset failure behavior needs [Assets](../../07.enterprise/02.governance/01.assets/index.md), available in the Enterprise Edition. Without it, remove the `assets` block from the `load` task.

## Create the flow

The `extract` task stands in for your real extract. It returns the number of rows given by the `row_count` input, so you can test an empty extract:

```yaml
id: load_daily_orders
namespace: company.data

inputs:
  - id: run_date
    type: DATE
  - id: row_count
    type: INT
    defaults: 1200

checks:
  - message: "run_date can't be in the future"
    when: "{{ (inputs.run_date | date('yyyyMMdd') | number) <= (now() | date('yyyyMMdd') | number) }}"
    style: ERROR
    behavior: BLOCK_EXECUTION

tasks:
  - id: extract
    type: io.kestra.plugin.core.output.OutputValues
    timeout: PT30M
    values:
      rows: "{{ inputs.row_count }}"

  - id: validate
    type: io.kestra.plugin.core.execution.Assert
    errorMessage: "The extract for {{ inputs.run_date }} returned no rows"
    conditions:
      - "{{ outputs.extract.values.rows | number > 0 }}"

  - id: load
    type: io.kestra.plugin.core.log.Log
    message: "Loading {{ outputs.extract.values.rows }} rows into warehouse.raw.orders"
    assets:
      assetFailureBehavior: FAIL
      outputs:
        - id: warehouse.raw.orders
          namespace: company.data
          type: io.kestra.plugin.ee.assets.Table
          owner: group:data-platform
```

How each stop works:

- **The check** compares `run_date` with today as `yyyyMMdd` numbers. When it's false, `BLOCK_EXECUTION` refuses to create the execution. The Execute dialog shows the message and disables **Execute**, and the API returns `422` with the message.
- **`timeout: PT30M`** fails `extract` if it runs longer than 30 minutes. Give every task that calls an external system a timeout, shorter than the time it would take you to notice a hung run.
- **`validate`** fails the execution when the extract returned no rows, so `load` never runs. Add a condition for each rule the data must meet, such as a minimum row count or no null IDs.
- **`assetFailureBehavior: FAIL`** applies when Kestra can't write the `load` task's output asset. Kestra locks a task's declared outputs when the task starts, so when another owner holds the lock, the task doesn't run at all and fails.

## Test each stop

**Wrong input.** Execute the flow with `run_date` set to a date in the future. The check blocks it before an execution is created:

![The Execute dialog of load_daily_orders with run_date set in the future, showing the check message run_date can't be in the future and a disabled Execute button](./ir-check-blocked.png)

**Empty extract.** Execute it with `row_count` set to `0`. `validate` fails with `The extract for … returned no rows`, and `load` doesn't run.

**Locked table.** Run [Find and contain the blast radius with Assets](../03.blast-radius-with-assets/index.md) on an asset upstream of `warehouse.raw.orders`, then execute this flow. `load` fails without running, and its log shows `The task was not run because another owner locked the assets it writes`. With the default `WARN`, the task would still run, and end in `WARNING` without updating the asset record.

**Normal run.** With a past or current `run_date` and the lock released, all three tasks succeed and `load` writes `warehouse.raw.orders`.

## Apply the same stops everywhere

- **Checks for shared rules.** Put a check on every flow that takes a date or an environment as input. A check that can't be evaluated also blocks, so a typo in the condition doesn't let runs through.
- **Asset failure behavior for every flow.** In the Enterprise Edition, set `assetFailureBehavior: FAIL` across a namespace with a [Policy](../../07.enterprise/02.governance/policies/index.md) `Add` rule with `values: {assets: {assetFailureBehavior: FAIL}}`, instead of in each flow.
- **SLAs for slow runs.** A [`MAX_DURATION` SLA](../../05.workflow-components/18.sla/index.md) fails a whole execution that runs too long, where a `timeout` applies to one task. See [Open a Case and page on-call when a flow fails](../02.page-on-flow-failures/index.md).

## Use your own tools

**Validate data with a data quality tool.** Replace `validate` with tests run by the tool you use, for example [Soda](/plugins/plugin-soda) checks or [dbt](/plugins/plugin-dbt) tests, and let the task fail when a test fails.

**Gate deployments on security findings.** The same pattern stops a release when a scan finds critical vulnerabilities, for example with the [Trivy plugin](/plugins/plugin-trivy).

**Catch data that stops arriving.** A run that never starts can't fail. To alert when an asset hasn't been updated for too long, use a `FreshnessTrigger`, as in [Detect and refresh stale data](../../15.how-to-guides/asset-freshness/index.md).

## Next steps

- [Checks](../../05.workflow-components/07.checks/index.md): check styles and behaviors, and how several checks combine.
- [Failure behavior](../../07.enterprise/02.governance/01.assets/01.declare-assets/index.md#failure-behavior): `WARN`, `FAIL`, and `IGNORE` for asset writes.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092): run_date 2027-01-15 returned 422 "Flow execution blocked … Failed checks: run_date can't be in the future" and the Execute dialog showed the message with Execute disabled; row_count 0 failed validate and skipped load; with warehouse.raw.orders locked by the blast radius flow, load failed with "The task was not run because another owner locked the assets it writes"; after unlocking, the run succeeded. The timeout was not exercised. -->
