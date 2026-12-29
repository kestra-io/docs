---
title: "Asset Tasks, Triggers, and Functions Reference"
h1: Asset Triggers, Tasks, Functions, and Exporters
description: Reference for Kestra asset triggers (EventTrigger, FreshnessTrigger, TtlTrigger), asset tasks (Set, List, Delete, PurgeAssets, Acquire, Release), the assets() Pebble function, and AssetShipper exporters.
sidebarTitle: Tasks and Triggers
icon: /src/contents/docs/icons/admin.svg
editions: ["EE", "Cloud"]
version: ">= 1.2.0"
---

This reference lists the triggers, tasks, Pebble function, and exporters that read or act on [assets](../index.md).

For how to attach assets to a task, see the [asset declaration reference](../01.declare-assets/index.md). For the full property schemas, follow the plugin links in each section.

## Summary

| Name | Kind | Type | Use it to |
| --- | --- | --- | --- |
| [`EventTrigger`](#eventtrigger) | Trigger | `io.kestra.plugin.ee.assets.EventTrigger` | Start a flow when an asset is created, updated, deleted, or used |
| [`FreshnessTrigger`](#freshnesstrigger) | Trigger | `io.kestra.plugin.kestra.ee.assets.FreshnessTrigger` | Start a flow when assets haven't been updated for too long |
| [`TtlTrigger`](#ttltrigger) | Trigger | `io.kestra.plugin.ee.assets.TtlTrigger` | Start a flow once when an asset's TTL is about to pass or has passed |
| [`Set`](#set) | Task | `io.kestra.plugin.kestra.ee.assets.Set` | Create an asset as its own step |
| [`List`](#list) | Task | `io.kestra.plugin.kestra.ee.assets.List` | Query assets during an execution |
| [`Delete`](#delete) | Task | `io.kestra.plugin.kestra.ee.assets.Delete` | Delete an asset |
| [`PurgeAssets`](#purgeassets) | Task | `io.kestra.plugin.kestra.ee.assets.PurgeAssets` | Hard-delete old assets and asset usage records |
| [`Acquire`](#acquire-and-release) | Task | `io.kestra.plugin.kestra.ee.locks.Acquire` | Lock an asset against writes from other executions |
| [`Release`](#acquire-and-release) | Task | `io.kestra.plugin.kestra.ee.locks.Release` | Release a lock this execution holds |
| [`asset()`](#asset-pebble-function) | Pebble function | — | Read one asset by ID, such as the asset picked in an `ASSET` input |
| [`assets()`](#assets-pebble-function) | Pebble function | — | Look up assets inside any expression, including dynamic inputs |
| [`AssetShipper`](#assetshipper) | Task | `io.kestra.plugin.ee.assets.AssetShipper` | Export lineage events to OpenLineage or a file |

`EventTrigger`, `TtlTrigger`, and `AssetShipper` run inside Kestra. The tasks and the `FreshnessTrigger` from the `io.kestra.plugin.kestra.ee` package call the Kestra API, so they accept the [connection properties](#connection-properties-for-api-based-tasks) described at the end of this page.

## Metadata queries

`EventTrigger`, `FreshnessTrigger`, `TtlTrigger`, `List`, and `PurgeAssets` accept a `metadataQuery` list. Each entry compares one top-level metadata key with a value:

| Property | Description |
| --- | --- |
| `field` | Metadata key to compare, for example `environment`. Nested keys aren't supported. |
| `type` | `EQUAL_TO` or `NOT_EQUAL_TO`. No other operators exist. |
| `value` | Value to compare, as a string. |

An asset matches only when it satisfies every entry. Use each `field` only once per operator in the same list.

```yaml
metadataQuery:
  - field: environment
    type: EQUAL_TO
    value: prod
  - field: model_layer
    type: NOT_EQUAL_TO
    value: staging
```

## Asset type filters

Filters such as `assetType` and `types` compare the full type string exactly. To match a built-in type, use its full class name, for example `io.kestra.plugin.ee.assets.Table`. A shortened value such as `TABLE` matches only assets whose type is literally `TABLE`.

## EventTrigger

[`io.kestra.plugin.ee.assets.EventTrigger`](/plugins/core/asset-ee/io.kestra.plugin.ee.assets.eventtrigger) starts an execution each time a matching asset event occurs.

| Property | Required | Description |
| --- | --- | --- |
| `events` | Yes in practice | List of events to react to: `CREATED`, `UPDATED`, `DELETED`, `USED`. A trigger without `events` never fires. |
| `assetId` | No | Only react to this asset ID. |
| `namespace` | No | Only react to assets in this exact namespace. Child namespaces and Global assets don't match. |
| `assetType` | No | Only react to assets of this exact type. |
| `metadataQuery` | No | Only react to assets whose metadata matches. See [Metadata queries](#metadata-queries). |
| `onlyOnChange` | No | Only react when `metadataQuery` is matched after a write and wasn't before it. Defaults to `false`. See [Start a flow only on a change](#start-a-flow-only-on-a-change). |

Kestra emits each event in these situations:

| Event | Emitted when |
| --- | --- |
| `CREATED` | An asset is created by a task's `assets.outputs`, by an auto-emitting plugin, by the `Set` task, by the UI or API, or as an `External` placeholder for an unknown input. If a task reads an asset before any task writes it, the placeholder emits `CREATED` and the first write emits `UPDATED`. |
| `UPDATED` | An existing asset is written again. Each successful run of a task that declares the asset as an output emits `UPDATED`, even when no field changed. Retyping an asset through a typed input also emits `UPDATED`. |
| `DELETED` | An asset is deleted or purged. |
| `USED` | A task declares the asset as an input or an output. Kestra emits `USED` for every such task run, including failed ones. |

An `UPDATED` event includes the asset as it's stored after the write, with its namespace and every metadata key, even when the task declared only some of them. An asset declared as a task output is written twice: when its task run starts, with the status `pending` or `updating`, and when it ends. Kestra emits an event both times, so without `onlyOnChange`, a flow can be started twice by one task run.

The execution exposes the asset that matched as `trigger.asset`:

| Variable | Description |
| --- | --- |
| `trigger.asset.id` | Asset ID |
| `trigger.asset.namespace` | Asset namespace, empty for a Global asset |
| `trigger.asset.type` | Asset type |
| `trigger.asset.displayName` | Display name |
| `trigger.asset.description` | Description |
| `trigger.asset.metadata` | Metadata map, for example `trigger.asset.metadata.environment` |
| `trigger.asset.created` | When the asset was first created |
| `trigger.asset.updated` | When the asset was last written |
| `trigger.asset.event` | Event that started the execution |
| `trigger.asset.eventTime` | When the event occurred |
| `trigger.asset.previous` | The asset before the write, with the same fields. Only set with `onlyOnChange`, and empty on `CREATED` |

This flow starts whenever a staging `Table` asset in `company.data` is created or updated:

```yaml
id: refresh_marts_on_staging_change
namespace: company.data

tasks:
  - id: log_change
    type: io.kestra.plugin.core.log.Log
    message: "{{ trigger.asset.id }} was {{ trigger.asset.event }} at {{ trigger.asset.eventTime }}"

triggers:
  - id: staging_table_changed
    type: io.kestra.plugin.ee.assets.EventTrigger
    namespace: company.data
    assetType: io.kestra.plugin.ee.assets.Table
    events:
      - CREATED
      - UPDATED
    metadataQuery:
      - field: model_layer
        type: EQUAL_TO
        value: staging
```

To filter on an asset's [`status`, `ttl`, or `owner`](../01.declare-assets/index.md#lifecycle-fields), use the `system.` keys: `system.status`, `system.ttl`, and `system.owner`. `metadataQuery` reads keys exactly as written, so `status` alone matches nothing. For example, `system.status` with `EQUAL_TO` and `active` ignores archived assets and assets a task run is still writing. It doesn't match an asset that was never given a status, even though the UI counts it as `active`.

For complete walkthroughs, see [Run a flow when a table changes](../../../../15.how-to-guides/asset-event-triggers/index.md) and [Trigger flows on each phase of a VM's lifecycle](../../../../15.how-to-guides/asset-vm-lifecycle-phases/index.md).

### Start a flow only on a change

:::badge{version=">=2.2" editions="EE,Cloud"}
:::

With `onlyOnChange: true`, the flow is started when `metadataQuery` is matched after a write and wasn't before it. Kestra doesn't start it again on later writes with the same matching values, such as an owner change or a TTL extension.

- A task that declares the asset as an output is compared once, when its task run ends, with the asset from before the task run. Kestra doesn't start the flow on the write at the start of the task run, after a failed task run that restored the asset, or after a failed creation.
- A write outside a task run, such as an update through the API, is compared with the asset before that write.
- Two updates of the same asset at the same moment outside a task run, such as two API updates, are each compared with the same asset from before, so the flow can be started twice.

It applies to `CREATED` and `UPDATED`. With `UPDATED` in `events`, `metadataQuery` is required. The asset from before the write is available as `trigger.asset.previous`. In [Trigger Flows on Each Phase of a VM's Lifecycle](../../../../15.how-to-guides/asset-vm-lifecycle-phases/index.md), a flow is started this way for each lifecycle phase.

```yaml
id: post_provisioning
namespace: company.infra

tasks:
  - id: log_transition
    type: io.kestra.plugin.core.log.Log
    message: "{{ trigger.asset.id }}: {{ trigger.asset.previous.metadata.phase }} → {{ trigger.asset.metadata.phase }}"

triggers:
  - id: phase_changed
    type: io.kestra.plugin.ee.assets.EventTrigger
    assetType: io.kestra.plugin.ee.assets.VM
    events:
      - UPDATED
    metadataQuery:
      - field: phase
        type: EQUAL_TO
        value: post-provisioning
    onlyOnChange: true
```

## FreshnessTrigger

[`io.kestra.plugin.kestra.ee.assets.FreshnessTrigger`](/plugins/plugin-kestra/kestra-assets/io.kestra.plugin.kestra.ee.assets.freshnesstrigger) polls for assets whose last update is older than a threshold.

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `maxStaleness` | Yes | — | ISO 8601 duration. An asset is stale when its last update is older than `now - maxStaleness`. |
| `interval` | No | `PT1H` | How often the trigger checks. |
| `assetId` | No | — | Only check this asset ID. |
| `namespace` | No | — | Only check assets in this exact namespace. |
| `assetType` | No | — | Only check assets of this exact type. |
| `metadataQuery` | No | — | Only check assets whose metadata matches. |

Staleness is based on the asset's `updated` timestamp. Any write refreshes it: a task that declares the asset as an output, the API, or the UI. Lineage and usage records don't count.

When at least one asset is stale, the trigger starts one execution for all stale assets found in that check. It starts a new execution at every interval for as long as the assets stay stale.

The execution exposes the stale assets as the list `trigger.assets`. Each item contains:

| Field | Description |
| --- | --- |
| `id`, `namespace`, `type`, `displayName`, `description`, `metadata` | Asset attributes |
| `created` | When the asset was first created |
| `lastUpdated` | When the asset was last written |
| `staleDuration` | Seconds since the asset was last written, as a decimal number |
| `checkTime` | When the check ran |

This flow checks every 30 minutes for production mart tables that haven't been written in 6 hours and logs each one:

```yaml
id: stale_marts_monitor
namespace: company.monitoring

tasks:
  - id: for_each_stale_asset
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ trigger.assets }}"
    tasks:
      - id: log_stale
        type: io.kestra.plugin.core.log.Log
        message: "{{ fromJson(item.value).id }} last updated {{ fromJson(item.value).lastUpdated }} ({{ fromJson(item.value).staleDuration }} seconds ago)"

triggers:
  - id: stale_marts
    type: io.kestra.plugin.kestra.ee.assets.FreshnessTrigger
    assetType: io.kestra.plugin.ee.assets.Table
    maxStaleness: PT6H
    interval: PT30M
    metadataQuery:
      - field: environment
        type: EQUAL_TO
        value: prod
      - field: model_layer
        type: EQUAL_TO
        value: mart
```

`Loop` passes each stale asset to its child tasks as a JSON string, so read its fields with `fromJson(item.value)`.

:::alert{type="info"}
`FreshnessTrigger` and the freshness states shown in the [dependencies graph](../03.manage-assets/index.md#freshness-states) use different rules. The trigger compares the asset's last update with `maxStaleness`. The graph compares the last producing execution with the producing flow's `Schedule` cadence.
:::

For a complete walkthrough, see [Detect and refresh stale data](../../../../15.how-to-guides/asset-freshness/index.md).

## TtlTrigger

`io.kestra.plugin.ee.assets.TtlTrigger` starts a flow when an asset's [`ttl`](../01.declare-assets/index.md#lifecycle-fields) enters a warning window or has passed. It starts the flow at most once per window. Repeated checks don't restart it, and changing the TTL resets the windows.

In an Infrastructure tenant, you can create these flows from a deployment's **TTL & Lease** card. See [Act when a lease expires](../../../../kestra-for-infra/03.deployments/index.md#act-when-a-lease-expires).

| Property | Required | Description |
| --- | --- | --- |
| `on` | Yes | `EXPIRING` fires once when the TTL enters the warning window. `EXPIRED` fires once when the TTL has passed. |
| `expiresWithin` | With `EXPIRING` | The warning window as an ISO 8601 duration, for example `P3D`. Required with `EXPIRING`, not allowed with `EXPIRED`. |
| `assetId` | No | Only react to this asset ID. |
| `namespace` | No | Only react to assets in this exact namespace. |
| `assetType` | No | Only react to assets of this exact type. Defaults to deployments. |
| `metadataQuery` | No | Only react to assets whose metadata matches. See [Metadata queries](#metadata-queries). |

The execution exposes:

| Variable | Description |
| --- | --- |
| `trigger.asset` | The asset whose TTL is expiring or has expired |
| `trigger.asset.id` | The asset ID |
| `trigger.asset.ttl` | The TTL as an ISO 8601 UTC timestamp with milliseconds, for example `2026-12-01T00:00:00.000Z` |
| `trigger.asset.owner` | The asset's owner, for example `user:alice` or `group:ops` |
| `trigger.asset.status` | The asset's lifecycle status, for example `active` |
| `trigger.on` | `EXPIRING` or `EXPIRED` |

`TtlTrigger` has no `interval` property. A single instance-wide checker evaluates every `TtlTrigger`, once an hour by default. To change the interval, see [Asset TTL checks](../../../../configuration/06.enterprise-and-advanced/index.md#asset-ttl-checks-kestraassetsttl-check).

This flow warns 7 days and 1 day before any deployment expires:

```yaml
id: ttl_warning
namespace: company.infra

tasks:
  - id: log
    type: io.kestra.plugin.core.log.Log
    message: "{{ trigger.asset.id }} expires on {{ trigger.asset.ttl }}"

triggers:
  - id: warn_7_days
    type: io.kestra.plugin.ee.assets.TtlTrigger
    on: EXPIRING
    expiresWithin: P7D
  - id: warn_1_day
    type: io.kestra.plugin.ee.assets.TtlTrigger
    on: EXPIRING
    expiresWithin: P1D
```

This flow acts the moment a specific deployment expires:

```yaml
id: retire_staging_cluster
namespace: company.infra

tasks:
  - id: log
    type: io.kestra.plugin.core.log.Log
    message: "{{ trigger.asset.id }} has expired"

triggers:
  - id: expired
    type: io.kestra.plugin.ee.assets.TtlTrigger
    on: EXPIRED
    namespace: company.infra
    assetId: staging-cluster-eu
```

### Owner notifications

The TTL check also notifies the asset's `owner` in the app, once per window:

- **Expiring**: sent only when an `EXPIRING` trigger starts a flow for the asset.
- **Expired**: sent when the TTL has passed, even if no flow reacts. This applies to every asset type, not only deployments.

Clicking the notification opens the asset. In an [Infrastructure tenant](../../../../kestra-for-infra/index.mdx), a deployment opens on its Deployments page and any other asset opens in Inventory.

Kestra resolves `owner` to the users to notify:

| `owner` value | Resolved as |
| --- | --- |
| `user:<name>` | A user, matched by username, then by ID |
| `group:<name>` | A group in the tenant, matched by name, then by ID. Every member is notified. |
| `<name>` | A user first, then a group if no user matches |

If `owner` matches no user or group, such as free text, no one is notified.

### TTL flow levels

On a deployment's **TTL & Lease** card, **On expiring** and **On expired** open a TTL flow at one of three levels. TTL flows live in the [system namespace](../../../../06.concepts/system-flows/index.md), and Kestra identifies each level by its flow ID:

| Level | Menu entry | `EXPIRING` flow ID | Prefilled filter |
| --- | --- | --- | --- |
| One deployment | **Edit for this deployment** | `ttl_expiring_asset_<assetId>` | `assetId` |
| One namespace | **Edit for namespace `<namespace>`** | `ttl_expiring_namespace_<namespace>` | `namespace` |
| All deployments | **Edit for all deployments** | `ttl_expiring` | None |

`EXPIRED` flows follow the same pattern with `ttl_expired` in place of `ttl_expiring`. If an asset ID or namespace contains characters that aren't allowed in a flow ID, or the ID would exceed 100 characters, Kestra sanitizes it and appends a hash. Create those flows from the menu rather than by hand. A deployment without a namespace has no namespace level.

For each asset, Kestra starts only the most specific level that exists. For example, if both `ttl_expiring_namespace_company.infra` and `ttl_expiring` exist, deployments in `company.infra` start only the namespace-level flow. A level flow must contain a `TtlTrigger`, and that trigger's filters apply on top of the level. `TtlTrigger` flows with other IDs, or outside the system namespace, aren't part of this hierarchy and start whenever their trigger matches.

When a level has no flow yet, the menu opens the editor with a flow copied from the level in effect, or with a starter flow if no level exists. The flow is created only when you save it. Attaching a flow requires permission to create flows in the system namespace.

Deleting an asset also deletes its asset-level TTL flows, `ttl_expiring_asset_<assetId>` and `ttl_expired_asset_<assetId>`.

## Set

[`io.kestra.plugin.kestra.ee.assets.Set`](/plugins/plugin-kestra/kestra-assets/io.kestra.plugin.kestra.ee.assets.set) creates an asset, or updates it when it already exists.

| Property | Required | Description |
| --- | --- | --- |
| `assetId` | Yes | Asset ID |
| `assetType` | Yes | Asset type, either a built-in type class or any custom string |
| `namespace` | No | Asset namespace. If you omit it, the asset is created as a Global asset. |
| `displayName` | No | Human-readable name |
| `assetDescription` | No | Markdown description |
| `metadata` | No | Map of metadata key-value pairs |
| `failIfExists` | No | Defaults to `true`: the task fails when an asset with the same ID already exists. Set it to `false` to update the existing asset instead. |

With `failIfExists: false`, `Set` creates the asset when it's missing and updates it otherwise, so the flow can run more than once. On an update, the fields you set replace the stored ones, the fields you omit keep their stored values, and metadata is merged key by key. A warning lists the metadata keys whose stored value changed. A [locked](../03.manage-assets/index.md#lock-an-asset) asset can't be updated, and the task fails until the lock is released.

To create or update an asset as part of the work that produces it, declare it in the producing task's [`assets.outputs`](../01.declare-assets/index.md#declare-inputs-and-outputs) instead. That path also records lineage, which `Set` doesn't.

```yaml
id: register_customers_table
namespace: company.data

tasks:
  - id: register
    type: io.kestra.plugin.kestra.ee.assets.Set
    failIfExists: false
    namespace: company.data
    assetId: analytics.customers_by_country
    assetType: io.kestra.plugin.ee.assets.Table
    displayName: Customers by country
    assetDescription: Customer counts aggregated by country.
    metadata:
      owner: data-team
      environment: prod
```

## List

[`io.kestra.plugin.kestra.ee.assets.List`](/plugins/plugin-kestra/kestra-assets/io.kestra.plugin.kestra.ee.assets.list) queries assets.

| Property | Default | Description |
| --- | --- | --- |
| `namespace` | — | Only return assets in this exact namespace. |
| `types` | — | Only return assets whose type is in this list. |
| `metadataQuery` | — | Only return assets whose metadata matches. |
| `fetchType` | `STORE` | `FETCH` returns `outputs.<task_id>.assets`. `FETCH_ONE` returns the first match as `outputs.<task_id>.asset`. `STORE` writes the results to an internal storage file at `outputs.<task_id>.uri`. `NONE` returns only the count. |
| `size` | `100` | Page size. |
| `page` | — | Page to return. When omitted, the task fetches every page. |

Every fetch type also returns the number of results as `outputs.<task_id>.size`.

```yaml
id: list_data_team_tables
namespace: company.data

tasks:
  - id: list_tables
    type: io.kestra.plugin.kestra.ee.assets.List
    namespace: company.data
    types:
      - io.kestra.plugin.ee.assets.Table
    metadataQuery:
      - field: owner
        type: EQUAL_TO
        value: data-team
    fetchType: FETCH

  - id: log_ids
    type: io.kestra.plugin.core.log.Log
    message: "{{ outputs.list_tables.assets | jq('.[].id') }}"
```

## Delete

[`io.kestra.plugin.kestra.ee.assets.Delete`](/plugins/plugin-kestra/kestra-assets/io.kestra.plugin.kestra.ee.assets.delete) deletes one asset by its required `assetId`. Deleting an asset emits a `DELETED` event and removes the asset from the dependencies graph.

By default, `Delete` fails when the asset doesn't exist. Set `failIfNotExists: false` to accept a missing asset: the task logs a warning and succeeds. Use it in cleanup flows that can run more than once.

```yaml
- id: delete_asset
  type: io.kestra.plugin.kestra.ee.assets.Delete
  assetId: analytics.customers_by_country
  failIfNotExists: false
```

## PurgeAssets

[`io.kestra.plugin.kestra.ee.assets.PurgeAssets`](/plugins/plugin-kestra/kestra-assets/io.kestra.plugin.kestra.ee.assets.purgeassets) hard-deletes assets and asset usage records older than a cutoff date. Locked assets are skipped.

The [purge reference](../../../../10.administrator-guide/purge/index.md#purge-assets-and-lineage-retention) lists every property and the filter combinations each record type supports. For retention strategy, see [Purging data](../../../../14.best-practices/11.purging-data/index.md#when-to-purge-assets-and-lineage).

## Acquire and Release

[`io.kestra.plugin.kestra.ee.locks.Acquire`](/plugins/plugin-kestra/kestra-asset-locks/io.kestra.plugin.kestra.ee.locks.acquire) locks an asset for the current execution. While the lock is held, writes from other executions fail. The execution that holds the lock can still write to the asset, and each write extends the lock.

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `assetId` | Yes | — | Asset to lock |
| `ttl` | No | `PT5M` | How long the lock lasts before it expires |

| Output | Description |
| --- | --- |
| `lockedUntil` | When the lock expires |
| `ownerType` | Always `EXECUTION` for a lock taken by a task |
| `executionId` | ID of the execution that holds the lock |

If another owner already holds the lock, `Acquire` fails with HTTP 423. Add a [`retry`](../../../../05.workflow-components/12.retries/index.md) to wait for the lock.

[`io.kestra.plugin.kestra.ee.locks.Release`](/plugins/plugin-kestra/kestra-asset-locks/io.kestra.plugin.kestra.ee.locks.release) releases the lock on its required `assetId` if the current execution holds it. If the lock has expired or belongs to another owner, `Release` does nothing, so it's safe to call unconditionally.

`Acquire` needs the `LOCK` permission on the `ASSET` resource, and `Release` needs `UNLOCK`.

For locking from the UI and how locks affect each write path, see [Lock an asset](../03.manage-assets/index.md#lock-an-asset). For a complete walkthrough, see [Prevent concurrent changes to a resource](../../../../15.how-to-guides/asset-locks/index.md).

## asset() Pebble function

The `asset()` function returns one asset by ID, with its current metadata. Use it to read the asset picked in an [`ASSET` input](../../../../05.workflow-components/05.inputs/index.md#asset-inputs) or returned by an `ASSET` output:

```yaml
message: "{{ asset(inputs.vm).metadata.region }}"
```

The function fails with `The asset '<id>' does not exist or is not allowed from the namespace '<namespace>'.` when the asset doesn't exist, or when the [allowed namespaces](../../07.namespace-management/index.md#allowed-namespaces) of the asset's namespace exclude the flow's namespace. Both cases return the same error, so the function doesn't reveal assets of other namespaces. An asset with no namespace can always be read.

## assets() Pebble function

The `assets()` function returns the assets that match its arguments. Use it anywhere an expression is allowed, for example to fill a `SELECT` or `MULTISELECT` input with live asset IDs.

```plaintext
assets(id=null, type=null, namespace=null, metadata=null)
```

| Argument | Description |
| --- | --- |
| `id` | Only return the asset with this ID. IDs are unique per tenant, so this returns at most one asset. Pass a list of IDs, such as the value of an `ASSET` input with `multiple: true`, to return those assets in the same order. A list can't be combined with the other arguments, and the function fails on the first ID that is missing or out of reach, with the same error as `asset()`. |
| `type` | Only return assets of this exact type. |
| `namespace` | Only return assets in this namespace or its child namespaces: `company.infra` matches `company.infra.eu` but not `company.infrastructure`. When omitted, the function doesn't filter by namespace. |
| `metadata` | Only return assets whose metadata contains every key-value pair in this map, for example `{"environment": "prod"}`. |

The function only returns assets that the flow's namespace can reach, following the same rule as `asset()`.

When you pass `namespace`, Kestra also checks [allowed namespaces](../../07.namespace-management/index.md#allowed-namespaces): if any namespace in the tenant restricts its allowed namespaces without listing the namespace you pass, the function fails with `All namespaces are not allowed`. Namespaces allow all others by default, so this only matters once you restrict them. To avoid the check, filter by `type` or `metadata` instead.

The function returns a list. Each item has `id`, `namespace`, `type`, `displayName`, `description`, `metadata`, `tenantId`, `created`, `updated`, and `deleted`. Use the [`jq` filter](../../../../expressions/03.filters/01.json/index.mdx#jq) to extract fields.

This flow lets the user pick from the production `Table` assets in `company.data`:

```yaml
id: pick_tables
namespace: company.data

inputs:
  - id: tables
    type: MULTISELECT
    expression: '{{ assets(type="io.kestra.plugin.ee.assets.Table", namespace="company.data", metadata={"environment": "prod"}) | jq(".[].id") }}'

tasks:
  - id: for_each_table
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ inputs.tables }}"
    tasks:
      - id: log_table
        type: io.kestra.plugin.core.log.Log
        message: "Selected {{ item.value }}"
```

This expression reads one metadata value from a known asset:

```yaml
message: "{{ assets(id='reports.weekly_csv') | jq('.[0].metadata.path') | first }}"
```

## AssetShipper

[`io.kestra.plugin.ee.assets.AssetShipper`](/plugins/core/asset-ee/io.kestra.plugin.ee.assets.assetshipper) exports asset lineage to one or more destinations. Kestra rebuilds one lineage event per task run from the history it records when tasks read and write assets. Each event describes the flow and task, the execution, the run state, and the input and output assets.

The task runs incrementally. On its first run, it exports events from the last `lookbackPeriod`. It then stores the timestamp of the last exported event in the KV Store and continues from there on the next run. Schedule it with a [`Schedule` trigger](../../../../05.workflow-components/07.triggers/01.schedule-trigger/index.md).

| Property | Default | Description |
| --- | --- | --- |
| `assetExporters` | — | Required list of exporters. Each needs an `id` and a `type`. |
| `lookbackPeriod` | `P1D` | How far back the first run looks when no offset is stored. |
| `offsetKey` | — | Prefix of the KV Store key that stores the offset. Set it when several `AssetShipper` tasks must keep separate offsets. |
| `flowNamespace`, `flowId`, `taskId` | — | Only export events from this namespace, flow, or task. |
| `assetNamespace`, `assetTypes` | — | Only export history for assets in this exact namespace or of these types. Assets that don't match are left out of each event. |
| `delete` | `false` | Delete the exported history after export. Usage records are kept. |

Outputs: `size` (number of events exported), `endFetchedDate`, and `outputs` (one entry per exporter).

### FileAssetExporter

`io.kestra.plugin.ee.assets.FileAssetExporter` writes events to files in internal storage. Use it when no exporter targets your destination, then send the files on with another task.

| Property | Default | Description |
| --- | --- | --- |
| `format` | `ION` | `ION` or `JSON` |
| `maxLinesPerFile` | `100000` | Events per file |
| `logFilePrefix` | `kestra-log-file` | File name prefix |

```yaml
id: export_lineage_to_file
namespace: company.data

tasks:
  - id: export
    type: io.kestra.plugin.ee.assets.AssetShipper
    assetExporters:
      - id: file
        type: io.kestra.plugin.ee.assets.FileAssetExporter
        format: JSON

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
```

### OpenLineageAssetExporter

`io.kestra.plugin.ee.openlineage.OpenLineageAssetExporter` sends each event as an OpenLineage run event over HTTP. The Kestra flow and task become the OpenLineage job, and input and output assets become datasets.

| Property | Required | Description |
| --- | --- | --- |
| `uri` | Yes | OpenLineage HTTP endpoint. Without a path, `/api/v1/lineage` is appended; with a path, the path is used as is. |
| `headers` | No | HTTP headers sent with every event, such as `Authorization: "Bearer {{ secret('OPENLINEAGE_TOKEN') }}"`. Header values are never logged. |
| `datasetNames` | No | Per asset type, the dataset `namespace` and `name`, rendered for each asset with the `asset` variable (for example `{{ asset.id }}`). By default, the dataset namespace is the asset namespace and the dataset name is the asset ID. |
| `proxy` | No | HTTP proxy used to reach the endpoint, with optional Basic authentication. |
| `mappings` | No | Deprecated, use `datasetNames`. Per asset type, the metadata keys to use as the dataset `namespace` and `name`. |

For a complete walkthrough, see [Send asset lineage to OpenLineage](../../../../15.how-to-guides/asset-openlineage/index.md).

## Dashboards

The `io.kestra.plugin.ee.dashboard.data.Assets` data source charts your current asset inventory in a custom dashboard. See [Assets data source](../../../../09.ui/00.dashboard/index.md#assets-ee-and-cloud-only) for fields and examples.

## Connection properties for API-based tasks

`Set`, `List`, `Delete`, `PurgeAssets`, `Acquire`, `Release`, and `FreshnessTrigger` call the Kestra API. By default, they connect to the current instance with the authentication configured for SDK tasks, and they act on the current tenant. Override these defaults when needed:

| Property | Description |
| --- | --- |
| `kestraUrl` | Kestra API URL. Defaults to the configured SDK URL, then to `kestra.url`. |
| `auth` | `apiToken`, or `username` and `password`. `auto: true` (the default) uses the configured SDK authentication. |
| `tenantId` | Tenant to act on. Defaults to the current tenant. |

If `kestra.url` is an address that only works from outside the worker, such as a host port mapped to a Docker container, set `kestraUrl` to an address the worker can reach. Otherwise the task fails with a connection error.

The credentials need the matching `ASSET` permissions. See the [ASSET permissions reference](../../../03.auth/rbac/permissions-reference/index.md).
