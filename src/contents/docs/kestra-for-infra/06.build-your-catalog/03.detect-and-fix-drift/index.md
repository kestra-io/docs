---
title: "Detect and Fix Infrastructure Drift in Kestra Infra"
h1: Detect and Fix Drift
description: Check a Kestra Infra deployment for changes made outside its code, on a schedule or on demand, and have the platform team revert the drift or keep it.
sidebarTitle: Detect and Fix Drift
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Advanced
topics:
  - Integrations
  - DevOps
---

<!-- DRAFT for Governed Provisioning (kestra-ee#13383, plugin-ee-deploy-lib#3). The guide now uses drift check operations on the web server pool. TODO(runtime test) on a 2.1.x image with the plugins. -->

Check a deployment for changes made outside its code, on a schedule or on demand, and let the platform team revert them or keep them.

A drift check runs the flow of the deployment's last apply again, with the same inputs, in drift check mode. `Deploy` plans against the real infrastructure:

- **In sync:** nothing to review, nothing applied.
- **Drift found:** it opens an approval Case with the plan, which lists what changed outside the code. The reviewer chooses **Revert the drift** or **Keep the drift**.

## Prerequisites

- The `orders-web` deployment from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md). Its `Deploy` task offers drift checks through `operations: [DESTROY, DRIFT_CHECK]`.

## Check a deployment now

1. Open **Deployments** and select `orders-web`.
2. On the **Drift** card, click **Check now**, then **Check now** in the dialog.

The page links to the new execution. Its trigger is **Drift check**, on the deployment's **Executions** tab. The check needs the `ASSET` `UPDATE` permission on the deployment's namespace and `FLOW` `EXECUTE` on the flow's namespace.

## Check on a schedule

Click **Schedule checks** on the **Drift** card, pick a frequency or a cron expression and a time zone, and click **Schedule**. Kestra then starts the checks itself, with the rights of the person who set the schedule. **Change** and **Stop** edit or remove it.

To keep the schedule in code instead, add `driftCheck` to the `Deploy` task:

```yaml
driftCheck:
  cron: "0 6 * * *"
  timezone: Europe/Paris
```

Each successful apply records the schedule on the deployment. A schedule set in the task wins over one set on the page, and the page shows it as **set in code**, without **Change** or **Stop**. Removing `driftCheck` from the task clears the schedule at the next run.

## Test it

Change a server outside OpenTofu. For example, stop one container:

```bash
docker stop orders-web-2
```

Then click **Check now**. The plan finds the stopped container, and the request waits for review.

<!-- TODO(runtime test): confirm a stopped docker_container shows as drift (must_run defaults to true in the Docker provider), and the exact plan and drift card text. -->

## Review the drift

Open the approval Case. Its plan lists the resources **Changed outside the code**, next to what the code describes. Choose:

- **Revert the drift:** applies the code again, which puts the changed resources back as the code describes them. Any code change not applied yet is applied with it.
- **Keep the drift:** writes the values found into the state, without changing the infrastructure. The execution ends in `WARN`. Later checks don't report the same drift again.

Kept drift stays different from the code. The next apply that would undo it lists it under **Reverts kept drift** and always waits for a review, even with `autoApprove`. To keep it for good, change the code to match, and deploy again.

Checks of the same flow share one open Case: a new check takes over the Case of the previous one, and the execution that waited on it is killed, so only the latest check can be decided.

## Read the drift card

The **Drift** card on the deployment's page shows the result of the last check for each tool:

| Status | Meaning |
|---|---|
| **In sync** | The last check found the deployment as its last apply left it. |
| **Drifted** | The last check found resources changed outside the code. Its review decides. |
| **Drift reverted** | The code was applied again. |
| **Drift kept** | The values found were written into the state. The next apply puts them back, after a review, unless the code is updated. |

Drifted resources show a **Drifted** tag in the deployment's resources list.

## Check a configuration for drift

The `Configure` task from [Configure the servers with Ansible](../02.day-2-actions-with-ansible/index.md) also checks for drift: it runs the playbook in check mode with the variables of its last run. **Revert the drift** runs the playbook again on every host. **Keep the drift** records the change as kept, without running anything, until it changes again. Add `operations: [DRIFT_CHECK]` or `driftCheck` to the `Configure` task to offer it.

## Start a drift check from a flow

To start checks from your own flow, for example after a maintenance window, use the [`RunAssetOperation`](/plugins/plugin-kestra) task:

```yaml
id: check_after_maintenance
namespace: platform.catalog

tasks:
  - id: check
    type: io.kestra.plugin.kestra.ee.assets.RunAssetOperation
    assetId: orders-web
    operation: drift-check
```

Or call the API:

```bash
curl -X POST "https://kestra.example.com/api/v1/<tenant>/assets/orders-web/operations/run" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"name": "drift-check"}'
```

The response holds the `executionId`.

## At production scale

- **Many deployments.** Set the schedule in the `Deploy` task, so every deployment of the catalog entry gets checks without anyone opening its page.
- **Stagger the checks.** Spread the cron expressions of large catalogs over the night, since each check runs a full plan against your provider's API.
- **Notify the owners.** Add an `onWait` task to `Deploy`, or a flow with a [Flow trigger](../../../05.workflow-components/07.triggers/02.flow-trigger/index.md) on drift check executions, to post to Slack or open a ticket.

## Next steps

- [Decommission a deployment when its lease expires](../04.decommission-on-lease-expiry/index.md).
- [Deployments, leases, and day-2 actions](../../03.deployments/index.md).

<!-- Drafted 2026-12-14 from PR heads: kestra-ee#13383 35b2c74 (operations endpoint, drift schedule, DeploymentDriftCard labels, case deduplication), plugin-ee-deploy-lib#3 1ad5edd (DRIFT_CHECK mode, Revert/Keep decisions, keptDriftReverts), plugin-kestra#248 d6f7977 (RunAssetOperation). TODO(runtime test): every block; the "Check now" dialog flow; the onWait suggestion. -->
