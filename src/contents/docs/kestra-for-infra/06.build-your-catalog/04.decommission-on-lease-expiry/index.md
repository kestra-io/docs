---
title: "Decommission Infrastructure When Its Lease Expires in Kestra Infra"
h1: Decommission a Deployment When Its Lease Expires
description: Remind the owners of a Kestra Infra deployment before its lease ends, then destroy it with the OpenTofu Deploy task when the lease expires, with or without a review.
sidebarTitle: Decommission on Lease Expiry
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.2.0"
stage: Intermediate
topics:
  - Integrations
  - DevOps
---

<!-- DRAFT for Governed Provisioning, rewritten 2026-12-28 against what is merged on develop. Destroy is a flow whose Deploy task has destroy: true, offered through deployment.actions and started by a TtlTrigger; there is no Destroy operation or RunAssetOperation task (kestra-ee#13383 and plugin-kestra#248 closed unmerged). TODO(runtime test) on a develop image with the plugins. -->

Remind the owners of a deployment before its lease ends, then destroy it when the lease runs out.

Every deployment from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md) has a lease. Two flows act on it with a [`TtlTrigger`](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttltrigger):

1. `lease_reminder` runs three days before the lease ends.
2. `destroy_web_pool` runs when the lease has passed. It's also the **Destroy** action on the deployment's page.

`destroy_web_pool` runs the `Deploy` task with `destroy: true`, which plans the destruction of every resource of the deployment. Once the plan is applied, the deployment and its servers are marked `destroyed`.

## Prerequisites

- The deployments and the setup from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md). Its `Deploy` task offers a **Destroy** action that runs `destroy_web_pool`.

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
id: destroy_web_pool
namespace: platform.catalog
description: Destroy a server pool, from its page or when its lease expires.

variables:
  pool: "{{ trigger.asset.id ??? labels.system.assetId }}"

tasks:
  - id: deploy
    type: io.kestra.plugin.ee.opentofu.Deploy
    destroy: true
    directory: opentofu/web-pool
    namespaceFiles:
      enabled: true
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
      volumes:
        - /var/run/docker.sock:/var/run/docker.sock
    variables:
      name: "{{ render(vars.pool) }}"
      ssh_public_key: "{{ secret('WEB_POOL_SSH_PUBLIC_KEY') }}"
    title: "Destroy the {{ render(vars.pool) }} pool"
    assignment:
      groups:
        - platform
    timeout: P2D
    deployment:
      id: "{{ render(vars.pool) }}"

triggers:
  - id: lease_expired
    type: io.kestra.plugin.ee.assets.TtlTrigger
    on: EXPIRED
    namespace: platform.catalog
```

<!-- TODO(runtime test): the Deploy task (the deployment lookup, `{{ trigger.asset.id ??? labels.system.assetId }}`, is live-verified 2026-12-28 for both an action run and a TtlTrigger run); destroy with the default `servers` variable; whether the destroy run keeps or overwrites displayName, owner, and ttl when deployment sets only id. -->

How it works:

- **`variables.pool`** reads the deployment from the trigger when the lease expired, and from the execution's `system.assetId` label when someone runs the **Destroy** action from the deployment's page.
- **`destroy: true`** plans the removal of every resource that the deployment manages, whatever the code describes. OpenTofu still needs a value for each variable without a default, so the flow sets `name` and `ssh_public_key`. A destroy doesn't reuse the variables of the last apply.
- **`taskRunner`** mounts the Docker socket, as in the provisioning flow.
- **`title`**, **`assignment`**, and **`timeout`** describe the review. By default, the destroy waits for a review like any other plan.
- **The `TtlTrigger`** with `on: EXPIRED` starts the flow once for each deployment of `platform.catalog` whose lease has passed, including deployments that other catalog entries created. To limit it, set `assetId` for one deployment, or `metadataQuery` to match the metadata of the deployments to destroy. `TtlTrigger` targets deployments unless you set `assetType`.

You can also attach the flow from the deployment's page: in the **TTL & Lease** card, the **On expired** flow runs when the lease ends. See [Deployments, leases, and day-2 actions](../../03.deployments/index.md).

## Let an expired destroy through without a review

To destroy an expired pool without a review when nothing else depends on it, add an `autoApprove` expression to the `Deploy` task of `destroy_web_pool`:

```yaml
autoApprove: "{{ deployment.expired and plan.dependents == 0 }}"
```

- `deployment.expired` is true once the lease has passed, so a **Destroy** started from the page of a pool whose lease is still running waits for a review.
- `plan.dependents` counts the assets that other flows recorded under, or as depending on, what the plan removes. When other teams built on the pool, the destroy waits for a review.

`autoApprove` is rendered after the plan, with the plan's counts in `plan`, the recorded deployment in `deployment` (`exists`, `expired`, `ttl`, `owner`, and `status`), and the task's `variables`.

## Test it

Kestra checks leases once an hour by default. To test without waiting for a real lease to end, request a pool, then set its lease to a time a few minutes away: on the deployment's page, click the pencil icon next to **Expires** in the **TTL & Lease** card, and pick a date and time.

After the next check, `destroy_web_pool` runs:

- `Deploy` plans the destruction of every container. With the `autoApprove` expression, it applies the plan without a review.
- The deployment and its servers show the status `destroyed`.
- The execution appears on the deployment's **Executions** tab.

<!-- TODO(screenshot): a destroyed orders-web deployment page. -->

To destroy a deployment before its lease ends, open its page, click **Open actions** on the **Actions** card, and select **Destroy**. The destroy waits for a review, since the lease hasn't passed.

:::alert{type="warning"}
**Delete deployment** only removes the deployment from Kestra's inventory. It doesn't remove the infrastructure. To remove the servers, run the **Destroy** action.
:::

## At production scale

- **One flow for every namespace.** Move the lease flows to the `system` namespace and drop `namespace` from the trigger, or set it per team. See [TTL flow levels](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttl-flow-levels).
- **Ask the owners first.** Keep the review for production pools, and assign it to the owning team with `assignment`, so they can extend the lease instead.
- **Snapshot or back up first.** Add a task before `deploy` in `destroy_web_pool`, such as the [VMware](/plugins/plugin-ee-vmware) `vcenter.CreateVmSnapshot` task or a [Veeam](/plugins/plugin-ee-veeam) `jobs.Start` task.
- **Notify the owners where they work.** Replace the `remind` task with a [Slack](/plugins/plugin-slack) or [Microsoft Teams](/plugins/plugin-microsoft365) message, with a link to the deployment's page.

## Next steps

- [Deployments, leases, and day-2 actions](../../03.deployments/index.md): extend a lease, and the **TTL & Lease** card's **On expiring** and **On expired** flows.
- [TTL flow levels](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttl-flow-levels): one lease flow for a deployment, a namespace, or the whole tenant.

<!-- Drafted 2026-12-14, rewritten 2026-12-28 against merged source: plugin-ee-deploy-lib main (AbstractDeployment.destroy rendered with deployment; AbstractChangeSetPlan.autoApprove context plan/deployment/variables, example `deployment.expired and plan.dependents == 0`, no `operation` variable; resolve replays recorded parameters in DRIFT_CHECK only), plugin-ee-opentofu main (Deploy first @Example: Destroy as a deployment action), kestra-ee develop (TtlTrigger targets deployments by default, assetType; decommission_resource.yaml system.assetId label; en.json deployment.delete.infraNote; ttl.onExpired). TODO(runtime test): every block; whether the TTL card's On expired flow passes trigger.asset like TtlTrigger. -->
