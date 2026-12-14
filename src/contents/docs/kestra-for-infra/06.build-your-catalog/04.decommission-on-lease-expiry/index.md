---
title: "Decommission Infrastructure When Its Lease Expires in Kestra Infra"
h1: Decommission a Deployment When Its Lease Expires
description: Remind the owners of a Kestra Infra deployment before its lease ends, then start its Destroy operation when the lease expires, with or without a review.
sidebarTitle: Decommission on Lease Expiry
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Intermediate
topics:
  - Integrations
  - DevOps
---

<!-- DRAFT for Governed Provisioning (kestra-ee#13383, plugin-kestra#248). The guide now destroys the web server pool with the Destroy operation. TODO(runtime test) on a 2.1.x image with the plugins. -->

Remind the owners of a deployment before its lease ends, then destroy it when the lease runs out.

Every deployment from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md) has a lease. Two flows act on it with a [`TtlTrigger`](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttltrigger):

1. `lease_reminder` runs three days before the lease ends.
2. `lease_expired` runs when the lease has passed. It starts the deployment's **Destroy** operation, the same one as the **Destroy** button on its page.

**Destroy** runs the flow of the deployment's last apply again, with its inputs, and `Deploy` plans the destruction of every resource. Once applied, the deployment and its servers are marked `destroyed`, and its lease and drift schedule are cleared.

## Prerequisites

- The deployments and the setup from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md). The `Deploy` task offers **Destroy** through `operations: [DESTROY, DRIFT_CHECK]`.
- An [API token](../../../07.enterprise/03.auth/api-tokens/index.md) stored as the secret `KESTRA_API_TOKEN` in `platform.catalog`, for a service account with the `ASSET` `UPDATE`, `ASSET` `DELETE`, and `FLOW` `EXECUTE` permissions on `platform.catalog`, where both the deployments and the provisioning flow live.

## Remind the owners

```yaml
id: lease_reminder
namespace: platform.catalog
description: Remind the owner of a server pool three days before its lease ends.

tasks:
  - id: remind
    type: io.kestra.plugin.core.log.Log
    message: "{{ trigger.asset.id }} ({{ trigger.asset.owner }}) expires on {{ trigger.asset.ttl }}. Extend the lease from the deployment's page to keep it."

triggers:
  - id: three_days_before
    type: io.kestra.plugin.ee.assets.TtlTrigger
    on: EXPIRING
    expiresWithin: P3D
    namespace: platform.catalog
```

`on: EXPIRING` with `expiresWithin: P3D` starts the flow once, when a deployment in `platform.catalog` enters the last three days of its lease. Extending the lease resets the window, so a deployment whose lease is extended gets a new reminder before its new end date.

When the trigger starts this flow, Kestra also sends an in-app notification to the deployment's `owner`, for example every member of the `payments` group. See [Owner notifications](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#owner-notifications).

## Destroy the deployment when its lease expires

```yaml
id: lease_expired
namespace: platform.catalog
description: Destroy a deployment when its lease expires.

tasks:
  - id: destroy
    type: io.kestra.plugin.kestra.ee.assets.RunAssetOperation
    kestraUrl: http://localhost:8080
    auth:
      apiToken: "{{ secret('KESTRA_API_TOKEN') }}"
    assetId: "{{ trigger.asset.id }}"
    operation: destroy

triggers:
  - id: expired
    type: io.kestra.plugin.ee.assets.TtlTrigger
    on: EXPIRED
    namespace: platform.catalog
```

`RunAssetOperation` calls the Kestra API to start the **Destroy** operation of the expired deployment. Set `kestraUrl` to the URL at which your workers reach the Kestra API.

## Let an expired destroy through without a review

By default, the destroy waits for a review like any other plan: the platform team sees what it removes and approves it. To destroy an expired pool without a review when nothing else depends on it, add an `autoApprove` expression to the `Deploy` task of the provisioning flow:

```yaml
autoApprove: "{{ operation == 'DESTROY' and deployment.expired and plan.dependents == 0 }}"
```

- `operation` is `DESTROY` when a **Destroy** operation started the run. `Deploy` lets a **Destroy** operation through without a review only when the expression checks `operation` explicitly.
- `deployment.expired` is true once the lease has passed, so a **Destroy** clicked on a pool whose lease is still running waits for a review.
- `plan.dependents` counts the assets that other flows recorded under, or as depending on, what the plan removes. When other teams built on the pool, the plan warns the reviewer, and the destroy waits.

If you already use an `autoApprove` expression for safe changes, combine both with `or`.

## Test it

Kestra checks leases once an hour by default. To test without waiting for a real lease to end, request a pool, then set its lease to a time a few minutes away: on the deployment's page, click the pencil icon next to **Expires** in the **TTL & Lease** card, and pick a date and time.

After the next check, `lease_expired` runs and starts the **Destroy** operation:

- The provisioning flow runs again, with the trigger **Destroy** on the deployment's **Executions** tab.
- `Deploy` plans the destruction of every container. With the `autoApprove` expression, it applies the plan without a review.
- The deployment and its servers show the status `destroyed`.

<!-- TODO(screenshot): a destroyed orders-web deployment page. -->

To destroy a deployment before its lease ends, open its page and click **Destroy** on the **Actions** card. You need the `ASSET` `DELETE` permission. The destroy waits for a review, since the lease hasn't passed.

## At production scale

- **One flow for every namespace.** Move `lease_expired` to the `system` namespace and drop `namespace` from the trigger, or set it per team. See [TTL flow levels](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttl-flow-levels).
- **Ask the owners first.** Keep the review for production pools, and assign it to the owning team with `assignment`, so they can extend the lease instead.
- **Snapshot or back up first.** Add a task before `destroy` in `lease_expired`, such as the [VMware](/plugins/plugin-ee-vmware) `vcenter.CreateVmSnapshot` task or a [Veeam](/plugins/plugin-ee-veeam) `jobs.Start` task.
- **Notify the owners where they work.** Replace the `remind` task with a [Slack](/plugins/plugin-slack) or [Microsoft Teams](/plugins/plugin-microsoft365) message, with a link to the deployment's page.

## Next steps

- [Deployments, leases, and day-2 actions](../../03.deployments/index.md): extend a lease, and the **TTL & Lease** card's **On expiring** and **On expired** flows.
- [TTL flow levels](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttl-flow-levels): one lease flow for a deployment, a namespace, or the whole tenant.

<!-- Drafted 2026-12-14 from PR heads: plugin-kestra#248 d6f7977 (RunAssetOperation, TtlTrigger EXPIRED example), plugin-ee-deploy-lib#3 1ad5edd (autoApprove context: operation, deployment.expired, plan.dependents; destroy behavior), kestra-ee#13383 35b2c74 (Destroy operation, permissions). TODO(runtime test): every block; RunAssetOperation auth block shape (auth.apiToken); whether a lease renewed by each apply affects this; API token docs link path. -->
