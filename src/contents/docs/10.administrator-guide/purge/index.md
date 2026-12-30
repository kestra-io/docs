---
title: Purge Executions, Logs, and Files in Kestra
h1: Delete old executions, logs, and files to reclaim storage
description: Reclaim storage by purging old executions, logs, KV entries, and orphaned execution files in Kestra. Configure scheduled purge jobs to keep your database lean in production.
sidebarTitle: Purge
icon: /src/contents/docs/icons/admin.svg
---

Purge tasks remove old executions, logs, metrics, and key-value pairs to reduce storage usage.

The available purge tasks are [`PurgeExecutions`](/plugins/core/execution/io.kestra.plugin.core.execution.purgeexecutions), [`PurgeLogs`](/plugins/core/log/io.kestra.plugin.core.log.purgelogs), [`PurgeMetrics`](/plugins/core/metric/io.kestra.plugin.core.metric.purgemetrics), [`PurgeKV`](/plugins/core/kv/io.kestra.plugin.core.kv.purgekv), and [`PurgeStorage`](/plugins/core/storage/io.kestra.plugin.core.storage.purgestorage).

- `PurgeExecutions`: deletes execution records from the database and their associated storage files
- `PurgeLogs`: removes execution logs and non-execution logs (e.g. trigger logs) in bulk; use `purgeExecutionLogs` and `purgeNonExecutionLogs` to target each type independently. If you have configured an [external log data store](../log-data-store/index.md) that does not support purge, `PurgeLogs` is a no-op for logs; manage retention directly in that backend.
- `PurgeMetrics`: removes execution metrics in bulk by date range, namespace, flow, or execution
- `PurgeKV`: deletes expired keys globally for a specific namespace
- `PurgeStorage`: removes orphaned execution files from internal storage (files that exist on disk but whose execution records are no longer in the database)

`PurgeExecutions`, `PurgeLogs`, and `PurgeKV` replace the legacy `io.kestra.plugin.core.storage.Purge` task. `PurgeStorage` is a new addition that handles orphaned files the other tasks cannot reach.

:::alert{type="info"}
The [Enterprise Edition](../../07.enterprise/index.mdx) also includes [`PurgeAuditLogs`](../../07.enterprise/02.governance/06.audit-logs/index.md#purging-audit-logs).
:::

## Default retention flow

In the Enterprise Edition, Kestra can generate the purge flow for you. The [setup wizard](../../07.enterprise/01.overview/02.setup/index.md#step-3-choose-a-retention-policy) and the [tenant creation wizard](../../07.enterprise/02.governance/tenants/index.md#creating-a-tenant-from-the-ui) ask for a retention policy, and Kestra turns it into a `retention` flow in the tenant's [system flows](../../06.concepts/system-flows/index.md) namespace. The flow is the policy: there is no separate retention setting, so edit the flow in the flow editor or through Git to change it.

With the default 90 days for both executions and logs, the generated flow looks like this:

```yaml
id: retention
namespace: system
description: Purges the executions and logs older than the retention policy of this tenant.

tasks:
  - id: purge_executions
    type: io.kestra.plugin.core.execution.PurgeExecutions
    endDate: "{{ now() | dateAdd(-90, 'DAYS') }}"
    states: [SUCCESS, WARNING, FAILED, KILLED, CANCELLED, RETRIED, SKIPPED, RESUBMITTED]
    purgeLog: false

  - id: purge_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-90, 'DAYS') }}"
    purgeExecutionLogs: true

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 2 * * *"
```

- `purge_executions` deletes finished executions older than the executions window, with their metrics and output files. It lists every finished state, so executions that haven't finished, such as running or paused ones, are never purged.
- `purge_logs` deletes execution logs and trigger logs older than the logs window.
- A window set to **Keep forever** has no task.
- The flow runs every day at 02:00. Each new tenant gets a different minute in that hour, so tenants don't all purge at the same time.

When **Keep failed executions forever** is on, `FAILED` is left out of the states, and the flow purges logs before executions:

```yaml
tasks:
  - id: purge_execution_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-90, 'DAYS') }}"
    logLevels: [WARN, INFO, DEBUG, TRACE]
    purgeNonExecutionLogs: false

  - id: purge_trigger_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-90, 'DAYS') }}"
    purgeExecutionLogs: false

  - id: purge_executions
    type: io.kestra.plugin.core.execution.PurgeExecutions
    endDate: "{{ now() | dateAdd(-90, 'DAYS') }}"
    states: [SUCCESS, WARNING, KILLED, CANCELLED, RETRIED, SKIPPED, RESUBMITTED]
    purgeLog: true
```

- `purge_execution_logs` deletes execution logs below `ERROR` that are older than the logs window, for every execution, including running and paused ones.
- `purge_trigger_logs` deletes trigger logs older than the logs window, at every level.
- `purge_executions` deletes the other finished executions older than the executions window, together with their remaining `ERROR` logs. `FAILED` executions keep their `ERROR` logs.

With the logs window set to **Keep forever**, only `purge_executions` remains, with `purgeLog: false`, so every log is kept. With the executions window set to **Keep forever**, there is no `purge_executions` task, so the `ERROR` logs of every execution are kept.

Kestra doesn't generate the flow when the tenant already has a `retention` flow in its system flows namespace, or when both windows are set to **Keep forever**. If generating the flow fails, Kestra logs a warning and still creates the tenant.

## Purge executions and logs

The following flow applies a multi-step log purge with progressively shorter retention windows by log level. Verbose logs accumulate far faster than errors or warnings, so keeping them longer than necessary inflates storage without adding much value:

- All logs: purge anything older than **1 month**
- DEBUG logs: purge anything older than **1 week** (error stacktraces are often logged at DEBUG level, so this also removes them; extend the window if you need those for post-incident debugging)
- TRACE logs: purge anything older than **1 day**

```yaml
id: purge
namespace: system
description: |
  Multi-step purge: removes all logs older than one month, DEBUG logs older
  than one week, and TRACE logs older than one day. Run daily to prevent
  storage issues.

tasks:
  - id: purge_executions
    type: io.kestra.plugin.core.execution.PurgeExecutions
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
    purgeLog: false

  - id: purge_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"

  # DEBUG logs often include error stacktraces; this shorter window keeps
  # storage lean while still retaining recent failures for debugging.
  - id: purge_debug_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-1, 'WEEKS') }}"
    logLevels:
      - DEBUG

  - id: purge_trace_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-1, 'DAYS') }}"
    logLevels:
      - TRACE

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

### Selectively purge execution or trigger logs

Both `purgeExecutionLogs` and `purgeNonExecutionLogs` default to `true`. Set either to `false` to exclude that log type; for example, to retain execution logs for debugging while still clearing trigger logs.

Purge only trigger (non-execution) logs:

```yaml
id: purge-trigger-logs
namespace: company.myteam

tasks:
  - id: purge_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
    purgeExecutionLogs: false

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

Purge only execution logs:

```yaml
id: purge-execution-logs
namespace: company.myteam

tasks:
  - id: purge_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
    purgeNonExecutionLogs: false

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

The task outputs `executionLogsCount` and `nonExecutionLogsCount` alongside the existing `count` (total), so you can log or alert on how many of each type were removed.

### Control deletion batch size

By default, `PurgeLogs` deletes all matching rows in a single transaction. Use `batchSize` to split the deletion into smaller batches, which is useful when purging a large volume of logs to limit transaction size:

```yaml
id: purge-logs-batched
namespace: company.myteam

tasks:
  - id: purge_logs
    type: io.kestra.plugin.core.log.PurgeLogs
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
    batchSize: 1000

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

## Purge metrics

:::badge{version=">=2.1" editions="OSS,EE,Cloud"}
:::

`PurgeMetrics` removes execution metrics from the metrics table in bulk. Use it instead of `PurgeExecutions` when your goal is metric cleanup: `PurgeExecutions` issues a separate `DELETE FROM metrics` query for every batch of executions it processes, even when those executions have no metrics. `PurgeMetrics` deletes all matching rows in a single query filtered by date range.

```yaml
id: purge_metrics
namespace: system

tasks:
  - id: purge
    type: io.kestra.plugin.core.metric.PurgeMetrics
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

`endDate` is required. `startDate` is optional; when set, only metrics with a timestamp at or after `startDate` are included. Omit `startDate` to purge all metrics before `endDate` with no lower bound.

Use `namespace` to scope deletion by namespace prefix. Without `flowId`, `namespace` is a prefix: `company` also matches `company.team` and `company.team.prod`. When `flowId` is set, `namespace` is an exact match and both properties are required together:

```yaml
tasks:
  - id: purge
    type: io.kestra.plugin.core.metric.PurgeMetrics
    namespace: company.team
    flowId: my_flow
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
```

Use `executionId` to purge the metrics of a single execution.

On MySQL, use `batchSize` to split the deletion into smaller transactions and stay within `group_replication_transaction_size_limit`. `batchSize` has no effect on Elasticsearch deployments, where metrics are always deleted in a single request.

The output `count` reports the total number of metric rows deleted.

## Purge orphaned execution files

`PurgeStorage` removes execution files from internal storage whose last-modified timestamp falls within a date window. Unlike `PurgeExecutions`, which is database-driven (it looks up execution records and deletes their files), `PurgeStorage` is storage-driven: it walks the storage tree directly and deletes files regardless of whether a matching execution record exists. This makes it the right tool for reclaiming storage that `PurgeExecutions` cannot reach.

:::alert{type="warning"}
`PurgeStorage` permanently deletes files. Always run with `dryRun: true` first and review the output counts before switching to `dryRun: false`. The `dryRun` property defaults to `true`.
:::

### Isolated worker groups and orphaned files

The most common use case is deployments with remote worker groups using dedicated internal storage that the primary Kestra cluster cannot access. When `PurgeExecutions` runs on the primary cluster, it deletes execution records from the database. Any subsequent `PurgeExecutions` run targeted at the remote worker group finds no execution records to match and never touches the isolated storage, leaving orphaned files behind.

There are two strategies depending on whether orphaned files already exist:

**Prevention: order your purge tasks correctly.** Run a worker-group-scoped `PurgeExecutions` with `purgeExecution: false` before the primary purge. This deletes files from the remote storage while the execution records still exist:

```yaml
id: purge_isolated_storage
namespace: system

tasks:
  - id: purge_remote_files_first
    type: io.kestra.plugin.core.execution.PurgeExecutions
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
    purgeExecution: false
    purgeStorage: true
    workerSelector:
      tags:
        - my-worker-group

  - id: purge_executions
    type: io.kestra.plugin.core.execution.PurgeExecutions
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

**Remediation: clean up existing orphans with `PurgeStorage`.** If orphaned files already exist (execution records deleted but files remain), use `PurgeStorage` targeted at the remote worker group:

```yaml
id: purge_orphan_storage
namespace: system

tasks:
  - id: dry_run
    type: io.kestra.plugin.core.storage.PurgeStorage
    namespace: company.team
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
    dryRun: true
    workerSelector:
      tags:
        - my-worker-group

  - id: real_run
    type: io.kestra.plugin.core.storage.PurgeStorage
    namespace: company.team
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
    dryRun: false
    workerSelector:
      tags:
        - my-worker-group

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

Both tasks run sequentially in the same execution. Check the `dry_run` task output in the execution logs; when the counts look correct, set `dryRun: false` on the `real_run` task (or remove `dry_run` entirely for scheduled runs). Outputs are:

| Output | Description |
|---|---|
| `scannedCount` | Total execution storage directories found |
| `purgedCount` | Execution directories matched within the date window (preview when `dryRun: true`) |
| `deletedFilesCount` | Files actually deleted (`0` when `dryRun: true`) |

### Namespace scoping

`namespace` matching is recursive: `namespace: company` also reaches `company.team` and `company.team.prod`. Omitting `namespace` purges across every namespace under the tenant. Any flow can do this, unless a namespace's [Allowed Namespaces](../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces) excludes the flow's namespace, in which case the task fails. See [Business unit separation](../../14.best-practices/8.business-unit-separation/index.md). Narrowing with `flowId` is also supported but requires `namespace` to be set.

:::alert{type="info"}
In the Enterprise Edition, sub-namespaces configured with their own dedicated storage are **not** reached by recursive namespace scoping; they must be targeted explicitly by setting `namespace` to that sub-namespace. This applies directly to the isolated worker group pattern above.
:::

## Purge key-value pairs

The example below purges expired key-value pairs from the `company` namespace. It's set up as a flow in the [`system`](../../06.concepts/system-flows/index.md) namespace.

```yaml
id: purge_kv_store
namespace: system

tasks:
  - id: purge_kv
    type: io.kestra.plugin.core.kv.PurgeKV
    expiredOnly: true
    namespaces:
      - company
    includeChildNamespaces: true
```

:::alert{type="warning"}
Purge tasks permanently delete data. Always test in non-production environments first.
:::

## Auto-delete expired key-value pairs

Rather than scheduling a flow to purge key-value pairs, you can configure Kestra to delete expired entries automatically:

```yaml
kestra:
  kv:
    purge-expired:
      enabled: true # default true
      initial-delay: PT5S # default PT6H 
      fixed-delay: PT5S # default PT6H
      batch-size: 10 # default 1000
```

## Purge namespace files

The example below purges old versions of namespace files for a namespace tree (parent and child namespaces). Use `filePattern` and `behavior` to keep the last N versions or delete versions older than a given date:

```yaml
id: purge_namespace_files
namespace: system

tasks:
  - id: purge_files
    type: io.kestra.plugin.core.namespace.PurgeFiles
    namespaces:
      - company
    includeChildNamespaces: true
    filePattern: "**/*.sql"
    behavior:
      type: version
      before: "2025-01-01T00:00:00Z"
```

Refer to the [PurgeFiles documentation](/plugins/core/namespace/io.kestra.plugin.core.namespace.purgefiles) for more details.

## Purge assets and lineage (retention)

Use the [io.kestra.plugin.kestra.ee.assets.PurgeAssets](/plugins/plugin-kestra/kestra-assets/io.kestra.plugin.kestra.ee.assets.purgeassets) task to enforce asset retention without touching executions or logs. By default, this task hard-deletes two kinds of records that match the filters: [assets](../../07.enterprise/02.governance/01.assets/index.md) and asset usage records (shown on each asset's **Executions** tab). You can turn off either one. The lineage and history of a purged asset are deleted with it. Purging a parent asset, such as a deployment, detaches its parts instead of deleting them.

**Filters:**

| Property | Description |
| --- | --- |
| `endDate` | **(required)** Purge assets last updated before this date, and usage records created before this date (ISO 8601). |
| `namespace` | Filter by namespace. Supports prefix matching (e.g., `company.data` matches `company.data.staging`). |
| `assetId` | Filter by a specific asset ID. |
| `assetType` | Filter by a list of full asset types (e.g., `io.kestra.plugin.ee.assets.Table`). |
| `metadataQuery` | Filter by metadata. Each entry has a `field`, a `type` (`EQUAL_TO` or `NOT_EQUAL_TO`), and a `value`. |

**Purge scope:**

| Property | Default | Description |
| --- | --- | --- |
| `purgeAssets` | `true` | Whether to purge the asset records themselves. |
| `purgeAssetUsages` | `true` | Whether to purge asset usage records. |

Not every filter applies to every record type. Turn off the record types that don't support the filters you set, or the task fails:

| Filter | Assets | Usages |
| --- | --- | --- |
| `endDate`, `namespace`, `assetId` | Yes | Yes |
| `assetType`, `metadataQuery` | Yes | No |

Locked assets are skipped. The task purges the rest and leaves the locked assets for a later run.

**Outputs:** `purgedAssetsCount`, `purgedAssetUsagesCount`.

Example: purge VM assets that haven't been updated in 180 days, on a monthly schedule. Because the task filters by `assetType`, it only purges the asset records:

```yaml
id: asset_retention_policy
namespace: company.infra

triggers:
  - id: monthly_cleanup
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 0 1 * *"

tasks:
  - id: purge_old_vms
    type: io.kestra.plugin.kestra.ee.assets.PurgeAssets
    assetType:
      - io.kestra.plugin.ee.assets.VM
    endDate: "{{ now() | dateAdd(-180, 'DAYS') }}"
    purgeAssetUsages: false
```

To purge old assets and usage records for a whole namespace, filter by `namespace` and keep the defaults.

## Purge tasks vs. UI deletion

Purge tasks perform **hard deletion**, permanently removing records and reclaiming storage. In contrast, deleting items in the UI is a **soft deletion**: the data is hidden but retained (e.g., revision history and past executions can reappear if a flow with the same ID is recreated).

This distinction matters for compliance and troubleshooting: purge flows are best for cleaning up space, while UI deletions preserve history for auditability.

:::alert{type="warning"}
Purge tasks do not affect Kestra’s [internal queues](../../08.architecture/01.main-components/index.md#queue). Queue retention is managed separately via the [Runtime and Storage configuration](../../configuration/02.runtime-and-storage/index.md) for JDBC or the [Enterprise and Advanced configuration](../../configuration/06.enterprise-and-advanced/index.md) for Kafka.
:::

