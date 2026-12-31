---
title: Stop Every Kestra Service Before Upgrading to Kestra 2.2
h1: Stop every service before you upgrade to 2.2
description: Kestra 2.2 rewrites stored identity keys at upgrade, so a rolling upgrade isn't possible. Stop every service first, and check your dashboard IDs.
sidebarTitle: Identity Keys
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.2.0
---

<!-- TODO(2.2): kestra#24291 and kestra-ee 7c9a13c24b were reverted on 2026-12-31 (kestra#24316, kestra-ee#13989), pending a decision on the upgrade downtime. Remove or rewrite this if the change does not ship in 2.2 (kestra#19015). -->
Kestra 2.2 changes the format of the keys that identify stored objects, so every Kestra service must be stopped before you upgrade. A rolling upgrade isn't possible.

## What changed

Kestra builds the key of a flow, trigger, KV pair, namespace file, dashboard, and other objects from their tenant, namespace, and ID. In 2.2, the parts of that key are joined with `|` instead of `_`. For example, the key of flow `orders` in namespace `company.team` on tenant `main` changes from `main_company.team_orders` to `main|company.team|orders`.

Database migrations rewrite the keys stored by earlier versions when you upgrade:

- `2.2.03-uid-separator` rewrites the keys in the open-source tables on H2, MySQL, and PostgreSQL, and the flow keys stored in flow dependencies.
- `2.2.05-ee-uid-separator` (Enterprise Edition) rewrites the keys in the Enterprise tables, and the document IDs on Elasticsearch. It also rebuilds asset relations, whose keys come from the keys of the assets they link.

Both migrations also update the windows of [Flow triggers](../../../05.workflow-components/07.triggers/02.flow-trigger/index.md) with `dependsOn`, so a dependency already satisfied in an open window stays satisfied.

Queue messages keep their keys, so you don't need to drain the queue before upgrading. On Elasticsearch, the indices of task outputs, execution outputs, and searchable values keep their document IDs and aren't reindexed.

## Stop every service before you upgrade

A service of an earlier version keeps writing keys in the old format, so the migration doesn't run while one is still running. Before it rewrites any key, it checks the registered services. If a service of another version sent a heartbeat within `kestra.server.liveness.timeout` (1 minute by default) and didn't shut down, the migration fails with an error that lists those services, and Kestra doesn't start.

To upgrade:

1. Back up the repository database, and Elasticsearch if you use it. The migration rewrites keys in place, and Kestra 2.1 can't read the migrated data, so a backup is the only way to roll back.
2. Stop every Kestra service: webservers, executors, schedulers, workers, indexers, and any standalone server. On Kubernetes, scale every Kestra Deployment and StatefulSet to zero replicas.
3. Upgrade and start Kestra 2.2. In the open-source edition, migrations run when Kestra starts. In the Enterprise Edition, run `kestra migrate run` first, as described in [Database migrations](../../v2.0.0/database-migrations/index.md).
4. Check that your flows, triggers, and KV pairs are listed as before.

A service that stopped without a clean shutdown, such as a killed container, stops counting as running once its last heartbeat is older than the liveness timeout. If the migration fails, wait for that timeout and start again.

If you're sure no service of another version is still running, and the migration still fails, set `kestra.migration.skip-version-check: true` to run it anyway. The migration then logs a warning instead of failing. Remove the setting after the upgrade.

:::alert{type="warning"}
Don't set `kestra.migration.skip-version-check` while a service of an earlier version is running. That service keeps writing keys in the old format, and the objects it writes can't be found by Kestra 2.2.
:::

<!-- TODO(runtime test): guard error with a 2.1 service running, Kubernetes scale-to-zero upgrade, EE `kestra migrate run` (kestra#24291, kestra-ee 7c9a13c24b) from source only. -->

## Dashboard IDs follow the flow ID pattern

In the Enterprise Edition, a custom dashboard ID must start with a letter or a digit, and contain only letters, digits, `.`, `_`, and `-`, like a flow ID. Creating or saving a dashboard with any other ID fails with a validation error.

An existing dashboard whose ID doesn't match still opens, but you can't save changes to it, and you can't change the ID of an existing dashboard. Create a copy under a valid ID, then delete the old dashboard.

## Other changes

- **Flow trigger windows**: a satisfied `dependsOn` window is deleted even when it holds results of a dependency that was edited after the window opened. Before, in `ALL` mode such a window was kept, and the trigger could fire again before the window ended.
- **Trace span names**: names that include a flow use the new key format, for example `EXECUTOR - main|company.team|orders`. Update any trace query or alert that matches the old format.
- **Plugin developers**: `IdUtils.fromParts` returns keys joined with `|`. If your plugin parses or stores its result, update it.
