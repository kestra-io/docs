---
title: "Decommission Infrastructure When Its Lease Expires in Kestra Infra"
h1: Decommission a Deployment When Its Lease Expires
description: Remind the owners of a Kestra Infra deployment before its lease ends, then destroy its resources with OpenTofu and mark the deployment destroyed, automatically or from the deployment's page.
sidebarTitle: Decommission on Lease Expiry
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Intermediate
topics:
  - Integrations
  - DevOps
---

Remind the owners of a deployment before its lease ends, then destroy its resources and mark it destroyed when the lease runs out.

Every deployment from [Provision a database from the Catalog with OpenTofu](../01.provision-from-the-catalog/index.md) has a lease: its `ttl`. Two flows act on it with a [`TtlTrigger`](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttltrigger):

1. `lease_reminder` runs three days before the lease ends.
2. `decommission_database` runs when the lease has passed. It's also the **Decommission** action on the deployment's page, for owners who are done before the lease ends.

## Prerequisites

- The deployments and the setup from [Provision a database from the Catalog with OpenTofu](../01.provision-from-the-catalog/index.md).

## Remind the owners

```yaml
id: lease_reminder
namespace: platform.catalog
description: Remind the owner of a database deployment three days before its lease ends.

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
id: decommission_database
namespace: platform.catalog
description: Destroy a database deployment when its lease expires, or on demand from its page.

variables:
  name: "{{ trigger.asset.id ?? labels.system.assetId }}"

tasks:
  - id: destroy
    type: io.kestra.plugin.opentofu.cli.OpenTofuCLI
    containerImage: ghcr.io/opentofu/opentofu:1.10
    namespaceFiles:
      enabled: true
      include:
        - opentofu/postgres-database/**
    env:
      PG_CONN_STR: "{{ secret('TF_STATE_CONN') }}"
      TF_VAR_admin_password: "{{ secret('PG_ADMIN_PASSWORD') }}"
      TF_VAR_name: "{{ render(vars.name) }}"
    commands:
      - cd opentofu/postgres-database
      - tofu init -input=false -no-color
      - tofu workspace select {{ render(vars.name) }}
      - tofu destroy -input=false -no-color -auto-approve
      - tofu workspace select default
      - tofu workspace delete {{ render(vars.name) }}
    assets:
      outputs:
        - id: "{{ render(vars.name) }}"
          status: destroyed
        - id: "{{ render(vars.name) }}.postgres"
          status: destroyed

triggers:
  - id: lease_expired
    type: io.kestra.plugin.ee.assets.TtlTrigger
    on: EXPIRED
    namespace: platform.catalog
```

How it works:

- **The `TtlTrigger`** with `on: EXPIRED` starts the flow once, when a deployment's lease in `platform.catalog` has passed. `TtlTrigger` reacts to deployments by default.
- **`vars.name`** reads the deployment's ID from the trigger, `trigger.asset.id`, when the lease expired, or from the execution's labels, `labels.system.assetId`, when someone runs **Decommission** from the deployment's page. `render()` evaluates the variable in each property that uses it.
- **`destroy`** runs `tofu destroy` in the deployment's workspace, then deletes the workspace, so its state doesn't stay behind in the state database.
- **`assets`** sets `status: destroyed` on the deployment and on its database when `destroy` succeeds. A destroyed deployment leaves the **Deployment leases** banner, can't run the actions whose `when` condition needs `active`, and is skipped by the drift flow in [Detect and fix drift with OpenTofu](../03.detect-and-fix-drift/index.md). The deployment and its database stay in Kestra as a record. To remove them too, delete the deployment. See [Delete a deployment](../../03.deployments/index.md#delete-a-deployment).

Set the status on each resource as well as on the deployment, so a count of `active` resources, such as the one in [Limit how many resources a namespace can have](../../02.catalog-and-requests/index.md#limit-how-many-resources-a-namespace-can-have), stops counting it.

## Test it

Kestra checks leases once an hour by default. To test without waiting for a real lease to end, request a database, then set its lease to a time a few minutes away: on the deployment's page, click the pencil icon next to **Expires** in the **TTL & Lease** card, and pick a date and time.

After the next check, `decommission_database` runs for that deployment:

- `destroy` logs `Destroy complete! Resources: 5 destroyed.` and deletes the workspace.
- The deployment and its database show the status `destroyed`.

![The reports_tmp deployment page after its lease expired, with the status Destroyed, the expired lease, and its database marked destroyed in the inventory](./infra-decommissioned-deployment.png)

To decommission a deployment before its lease ends, open its page, click **Open actions**, and select **Decommission**.

## Use your own tools

**Notify the owners where they work.** Replace the `remind` task with a [Slack](/plugins/plugin-slack) or [Microsoft Teams](/plugins/plugin-microsoft365) message, or an email, and include a link to the deployment's page so the owners can extend the lease.

**Ask before destroying.** Add an [`Approval`](../../../05.workflow-components/23.approvals/index.md) task before `destroy`, assigned to the owners, with a `timeout`. The platform team or the owners can then extend the lease instead.

**Snapshot or back up first.** Before `destroy`, take a final snapshot with your provider's plugin, such as the [VMware](/plugins/plugin-ee-vmware) `vcenter.CreateVmSnapshot` task, or start a backup job with the [Veeam](/plugins/plugin-ee-veeam) `jobs.Start` task.

**Release addresses and records.** After `destroy`, release the IP address and delete the DNS records with [Infoblox](/plugins/plugin-ee-infoblox) or [phpIPAM](/plugins/plugin-phpipam), and close the configuration item in [ServiceNow](/plugins/plugin-servicenow).

## Next steps

- [Deployments, leases, and day-2 actions](../../03.deployments/index.md): extend a lease, and the **TTL & Lease** card's **On expiring** and **On expired** flows.
- [TTL flow levels](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttl-flow-levels): one lease flow for a deployment, a namespace, or the whole tenant.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092), Infrastructure tenant, plugin-opentofu with ghcr.io/opentofu/opentofu:1.10: reports_tmp's lease set to 13:45 UTC; the hourly TTL check started decommission_database through lease_expired (trigger.asset.id), which destroyed 5 resources, deleted the workspace, and set both assets to destroyed. Decommission run as an action on orders_dev (labels.system.assetId) did the same. lease_reminder (EXPIRING) wasn't fired in the test: its trigger and notification behavior come from the TtlTrigger reference. The test added a Docker task runner with the compose network so containers could reach the test PostgreSQL server. -->
