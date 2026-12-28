---
title: "Deployments, Leases, and Day-2 Actions in Kestra"
h1: Manage Deployments, Leases, and Day-2 Actions
description: Track the environments teams requested as deployments, manage their leases, check them for drift, destroy them, and run day-2 actions from the deployment's page.
sidebarTitle: Deployments
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
---

A deployment is one environment a team received, such as an application's VM and database, with a lease on it.

Deployments are [assets](../../07.enterprise/02.governance/01.assets/index.md) of type `io.kestra.plugin.ee.assets.Deployment`. The resources inside a deployment are other assets that point to it with `partOf`, and they're listed in [Inventory](../04.inventory/index.md). The **Deployments** page of an [Infrastructure tenant](../index.mdx) lists only deployments.

## Record a deployment with a Deploy task

The OpenTofu and Terraform `Deploy` tasks record the deployment and its resources themselves, after the plan is reviewed and applied. They also record the outputs of the code, who requested and approved each change, and the flows listed in the task's `deployment.actions`, which the deployment's page offers as actions, such as a destroy flow. See [Provision a server pool from the Catalog](../06.build-your-catalog/01.provision-from-the-catalog/index.md).

## Declare a deployment from a flow

With any other task, a provisioning flow declares the deployment and its resources as [asset outputs](../../07.enterprise/02.governance/01.assets/01.declare-assets/index.md). This task records a deployment with a 30-day lease and a **Decommission** action, and a VM that belongs to it. The VM offers **Resize** only while its status is `active`:

```yaml
tasks:
  - id: provision
    type: io.kestra.plugin.core.log.Log
    message: "Provisioning {{ inputs.name }}"
    assets:
      outputs:
        - id: "{{ inputs.name }}"
          type: io.kestra.plugin.ee.assets.Deployment
          displayName: "{{ inputs.name }}"
          owner: platform-team
          ttl: "{{ now() | dateAdd(amount=30, unit='DAYS', format='iso_milli', timeZone='UTC') }}"
          assetActions:
            - namespace: platform.catalog
              flowId: decommission_resource
              label: Decommission
        - id: "{{ inputs.name }}-vm-1"
          type: io.kestra.plugin.ee.assets.VM
          owner: platform-team
          assetActions:
            - namespace: platform.catalog
              flowId: resize_vm
              label: Resize
              when:
                - field: status
                  operator: EQUAL_TO
                  value: active
          partOf:
            id: "{{ inputs.name }}"
          metadata:
            region: "{{ inputs.region }}"
```

The lease is the deployment's `ttl`, a UTC instant in the format `yyyy-MM-dd'T'HH:mm:ss.SSS'Z'`. Like `status` and `owner`, it's a top-level field of the asset, not a `metadata` entry. See [Lifecycle fields](../../07.enterprise/02.governance/01.assets/01.declare-assets/index.md#lifecycle-fields) for the formats and the keys to use in queries.

## Deployments page

The page shows only the buttons you can use:

- **New from catalog** opens the [Catalog](../02.catalog-and-requests/index.md), for anyone who can open it.
- **Import** brings existing infrastructure in as a deployment, for people who can create assets. See [Import an existing inventory](../04.inventory/index.md#import-an-existing-inventory).
- The delete icon on each row shows only to people who can delete that deployment.
- The checkboxes that select several deployments to delete at once show only to people who can delete assets, and only on the rows they can delete.

While the list is empty, the buttons move from the header to the empty state, as **New from catalog** and **Import existing**.

The list opens with the newest deployment first, so the one you just requested is at the top.

- **Filters**: **Status**, and **Expiry**, which offers **Expires ≤ 7 days**, **Expires ≤ 30 days**, **Expired**, and **No expiry**.
- **Deployment leases** banner: counts the deployments that expire within 7 days and those already expired. Destroyed deployments aren't counted. If you dismiss the banner, it comes back when the counts change.
- **Row expansion**: expand a deployment to see the resources linked to it.
- **Hide examples**: hide the [example environment](../01.setup/index.md#example-environment).

![The Deployments page with the Deployment leases banner reporting one expired deployment, and the list of deployments with their status, namespace, and metadata](./deployments-list-lease-banner.png)

The **Source** column, hidden by default, shows what created a deployment: a `Deploy` task, such as `opentofu` or `terraform`, or an imported `csv`, `json`, or `yaml` file. Add it from the column settings.

## Deployment page

A deployment's page shows its details and metadata, and these cards:

- **TTL & Lease**: when the lease expires, and the flows that run before and after it expires.
- **Drift**: the result of the last drift check for each tool. See [Check for drift](#check-for-drift).
- **Actions**: the day-2 actions you can run, including the flows a `Deploy` task lists in `deployment.actions`.
- **Outputs**: the outputs that the last apply of a `Deploy` task recorded. A sensitive output shows as **Hidden: marked sensitive, never stored**. Shown only when the deployment has recorded outputs.
- **Inventory**: the resources that are `partOf` the deployment. A resource that the last drift check found changed shows a **Drifted** tag.
- **Used by**: the assets that depend on the deployment, or that other tools recorded under it.

The details list the deployment's **Tools**, such as **OpenTofu**. A `Deploy` task adds its tool when it applies a change, not when it only plans one, so a denied plan leaves no tool behind. Each resource of the deployment lists its platform and the tool, for example **AWS** and **OpenTofu**. The list is read-only, and a tool stays listed once added: a deployment moved from Terraform to OpenTofu lists both.

<!-- Tools (kestra-ee#13264, PRs #13583 + kestra#23625): read-only AssetTools in AssetInfoCards and AssetsTable on develop; system.tools written by plugin-ee-deploy-lib (Tool.name on the deployment at apply, [platform, tool] on resources) and only grows on the server (docs/adding-a-deploy-tool.md, assetTools.ts). The issue's + and x controls were dropped (issue comments). TODO(runtime test): not checked on a live deployment. -->

<!-- TODO(screenshot): replace deployment-page-cards.png with a deployment recorded by Deploy, showing the Drift and Outputs cards. TODO(runtime test): the Outputs card (other cards and the Drift empty state live-verified 2026-12-28). -->

![A deployment's page showing its custom metadata, the TTL & Lease card with the expiry date and the On expiring and On expired buttons, the Actions card, and the Inventory card listing a table and a VM](./deployment-page-cards.png)

The **Executions** tab lists the executions linked to the deployment, including its day-2 actions. Its **Trigger** column shows what started each one. The **Dependencies** tab shows its relations to other assets.

## Destroy a deployment

To tear down the infrastructure of a deployment that a `Deploy` task recorded, run a flow whose `Deploy` task sets `destroy: true` with the same state. `Deploy` plans the destruction of every resource, and the plan waits for a review unless the task's `autoApprove` allows it. Once applied, the deployment and its resources are marked `destroyed`.

To offer that flow on the deployment's page, list it in the provisioning task's `deployment.actions`. It then shows on the **Actions** card like any [day-2 action](#run-a-day-2-action). To destroy a deployment when its lease expires, run the same flow from an **On expired** flow. See [Decommission a deployment when its lease expires](../06.build-your-catalog/04.decommission-on-lease-expiry/index.md).

## Check for drift

A drift check runs a `Deploy` or `Configure` task with `mode: DRIFT_CHECK`, usually from a flow with a `Schedule` trigger. The task compares the real infrastructure with the code and, when it finds changes made outside the code, asks a reviewer to revert or keep them. A drift check changes nothing unless the reviewer reverts the drift.

The **Drift** card shows the result of the last check for each tool: **In sync**, **Drifted**, **Drift reverted**, or **Drift kept**, with the resources or hosts changed outside the code, when the check ran or was decided, and who decided. **View drift check** and **View execution that decided** open the executions. Until a check runs, the card says how to start one. See [Detect and fix drift](../06.build-your-catalog/03.detect-and-fix-drift/index.md) for the flow and the review.

## Extend or change a lease

If you can update assets in the deployment's namespace, and the deployment isn't destroyed, change its lease from the **TTL & Lease** card:

1. Click the pencil icon next to **Expires**.
2. Choose **Keep current**, **No expiry**, 7, 30, 60, or 90 days from now, or **Pick a date and time**. A picked time uses the time zone from your [UI settings](../../09.ui/06.settings/index.md), and defaults to 23:59:59 if you only pick a day. Past dates and times are disabled.
3. Click **Save**.

Changing the lease updates only the deployment's `ttl`. It doesn't change the infrastructure behind it.

## Act when a lease expires

To act on a deployment when its lease is about to expire or has expired, attach a flow from the **TTL & Lease** card with **On expiring** or **On expired**. Kestra opens the flow editor with a [`TtlTrigger`](../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#ttltrigger) already set, scoped to this deployment, to its namespace, or to every asset with a lease in the tenant. You need the `FLOW` `CREATE` permission.

For example, an **On expiring** flow can notify the owner a few days before expiry, and an **On expired** flow can decommission the resources. For a reminder flow, and a flow that destroys the deployment, see [Decommission a deployment when its lease expires](../06.build-your-catalog/04.decommission-on-lease-expiry/index.md).

## Run a day-2 action

Day-2 actions are flows attached to an asset, which users with the right permissions run from the asset's page, for example **Resize** on a VM or **Decommission** on a deployment.

1. On the deployment's or the resource's page, click **Open actions** on the **Actions** card.
2. Select an action.
3. Fill in its inputs and click **Execute**.

<div style="position: relative; padding-bottom: calc(56.4617% + 41px); height: 0px; width: 100%;"><iframe src="https://demo.arcade.software/CXQzSthSroYruAfZJmgK?embed&embed_mobile=tab&embed_desktop=inline&show_copy_link=true" title="Change VM Size in an Existing Deployment" frameborder="0" loading="lazy" webkitallowfullscreen mozallowfullscreen allowfullscreen allow="clipboard-write; autoplay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; color-scheme: light;" ></iframe></div>

To run an action, you need the `ASSET` `UPDATE` permission on the asset's namespace and the `FLOW` `EXECUTE` permission on the action flow's namespace. An action whose `when` conditions aren't met can't run.

The execution is labeled `system.from: asset` and `system.assetId` with the asset's ID, and appears on the asset's **Executions** tab. It doesn't appear in [Requests](../02.catalog-and-requests/index.md#follow-requests).

Attach actions with `assetActions` on the asset declaration, as in the example above. Each action names a flow by namespace and ID, and gives the button a label. To limit when an action can run, or to run one through the API, see [Asset actions](../../07.enterprise/02.governance/01.assets/01.declare-assets/index.md#asset-actions). For a complete action that runs an Ansible playbook after a reviewed check, see [Configure the servers with Ansible](../06.build-your-catalog/02.day-2-actions-with-ansible/index.md).

## Delete a deployment

Deleting a deployment removes its record from Kestra. It doesn't deprovision anything. To tear down the infrastructure first, [destroy the deployment](#destroy-a-deployment) or run a decommission action.

When you delete a deployment from the list or its page, **Also delete the N assets under it from the Inventory** is selected by default. The count includes every level of assets under the deployment, also those in namespaces you can't see. If some are, you need the permission to delete assets there, otherwise nothing is deleted. Clear the option to keep the assets in Inventory, detached from the deployment.

Through the API, call `DELETE /api/v1/<tenant>/assets/<id>` with `children=DELETE` to delete the linked resources, or `children=DETACH`, the default, to keep them.

<!-- Row selection (kestra-ee#13208, PR #13211, merged 2026-12-10) verified in source and the PR's tests only: the local develop image (2026-12-08) predates it. TODO(runtime test): as a Requester, no row checkboxes on Deployments or Inventory; as a Platform engineer, checkboxes only on rows in namespaces where they can delete. -->

<!-- Governed Provisioning sections (Record a deployment with a Deploy task, page cards, Destroy, Check for drift, operations API, runIf guard, Trigger column, delete dialog) drafted 2026-12-14 from kestra-ee#13383, then rewritten 2026-12-28 against kestra-ee develop after #13383 was split and the deployment operations (Destroy and Check now buttons, drift schedule, operations API) were dropped: DeploymentOverview.vue, DeploymentDriftCard.vue, deploymentOutputs.ts, DeploymentResources.vue, DeploymentDeleteDialog.vue, infrastructure en.json (deployment.*), AssetsController (children); plugin-ee-deploy-lib DeploymentSpec (actions, emitResources). TODO(runtime test) on an image with the plugins. -->
