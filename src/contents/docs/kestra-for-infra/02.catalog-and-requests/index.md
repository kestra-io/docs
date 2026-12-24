---
title: "Catalog and Requests in a Kestra Infrastructure Tenant"
h1: Request Infrastructure from the Catalog
description: Publish request forms to the Catalog of an Infrastructure tenant, control who sees each entry, and follow every request from the Requests page.
sidebarTitle: Catalog and Requests
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
---

The Catalog is where teams request infrastructure, and Requests is where everyone follows what was asked for.

Each catalog entry is an [app](../../07.enterprise/04.scalability/apps/index.md) that runs a flow. A request is the execution that app starts. Requesters land on the Catalog when they open an [Infrastructure tenant](../index.mdx). For them, the Catalog also shows their requests in progress and their leases that end soon. See [Home](../02.home/index.md#what-a-requester-sees-on-the-catalog).

## Request a resource

1. Open **Catalog**.
2. Find the entry. Filter by tag, search by name, or turn on **Group by namespace**.
3. Click **Request** on its card. The form opens in a dialog over the Catalog. Expand the dialog to fill the window if the form is long. If you close it by mistake, it keeps what you typed.
4. Fill in the form and send it.

The dialog closes onto the request's panel, which follows the request until it ends. See [Follow requests](#follow-requests). If the catalog item has no screen after its form, such as a `RUNNING` or `PAUSE` layout, Kestra opens **Requests** instead.

<div style="position: relative; padding-bottom: calc(56.4617% + 41px); height: 0px; width: 100%;"><iframe src="https://demo.arcade.software/3DXLsMaDFuodZH72jPAC?embed&embed_mobile=tab&embed_desktop=inline&show_copy_link=true" title="Provision a Virtual Machine Using the Self-Service Catalog" frameborder="0" loading="lazy" webkitallowfullscreen mozallowfullscreen allowfullscreen allow="clipboard-write; autoplay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; color-scheme: light;" ></iframe></div>

An entry with a **Needs approval** badge pauses until someone approves it. The request stays in Requests while it waits. See [Approvals](../../07.enterprise/02.governance/approvals/index.md) for how reviewers act on it.

## Publish an entry to the Catalog

An app appears in the Catalog when all of these are true:

- It's enabled and hasn't [expired](../../07.enterprise/04.scalability/apps/index.md#app-expiration).
- Its `access.catalog` is `true`.
- For a `PRIVATE` app, you have the `APP` `EXECUTE` permission on its namespace. If the app sets `access.groups`, you must also be in one of those groups.

```yaml
id: request-vm
namespace: platform.catalog
type: io.kestra.plugin.ee.apps.Execution
flowId: provision_vm
displayName: Provision a virtual machine
description: Request a VM with a time-boxed lease.
tags:
  - compute
access:
  type: PRIVATE
  catalog: true
  groups:
    - engineering
layout:
  - on: OPEN
    blocks:
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionForm
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionButton
        text: Provision
  - on: SUCCESS
    blocks:
      - type: io.kestra.plugin.ee.apps.execution.blocks.Assets
```

The `tags` become filters on the Catalog. The `Assets` block shows the resources the request provisioned once the flow succeeds. See [Assets emitted by an execution](../../07.enterprise/04.scalability/apps/index.md#assets-emitted-by-an-execution).

For a complete entry that provisions with OpenTofu after an approval, see [Provision a database from the Catalog with OpenTofu](../06.build-your-catalog/01.provision-from-the-catalog/index.md).

Other ways to create an entry:

- **From a template:** an [app template](../05.app-templates/index.md) creates the entry and the flow behind it in one step.
- **From a flow:** open the flow's ⋮ menu and select **Create a catalog item**.
- **Without a flow yet:** in the app wizard, select **Create a new flow**. The flow editor opens in a new tab, and the wizard picks the flow you save there when you come back.

To manage published entries, click **Manage catalog items** on the Catalog. It opens **Catalog items**, the first entry of the **Build** group.

## Limit how many resources a namespace can have

To keep costs under control, cap how many resources of one type a namespace can have, for example 10 VMs in `infra`. Add a [check](../../05.workflow-components/07.checks/index.md) to the flow behind the catalog entry. The check counts the active resources with the [`assets()` function](../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#assets-pebble-function) and adds the number the form asks for:

```yaml
id: provision_vm
namespace: infra

inputs:
  - id: vm_count
    type: INT
    defaults: 1

checks:
  - when: "{{ (assets(type='io.kestra.plugin.ee.assets.VM', namespace='infra', metadata={'system.status': 'active'}) | length) + inputs.vm_count <= 10 }}"
    message: The infra namespace is limited to 10 VMs.
    style: ERROR
    behavior: BLOCK_EXECUTION

tasks:
  # the tasks that provision the VMs and declare them as assets
```

The request form evaluates the check as the requester fills it in. When the total goes over the limit, the message appears above the form and the request button is disabled. A request that reaches Kestra another way, for example through the API, is refused. If the expression can't be evaluated, for example because of a typo, every request is refused.

The count has these limits:

- `namespace='infra'` also counts the resources in its child namespaces, such as `infra.dev`.
- Only resources whose status is `active` count. Kestra sets this status when the task that declares the resource succeeds, unless the task sets a status itself. Resources with no status, such as records imported without one, don't count.
- When you decommission a resource, set the `status` of its asset, for example to `destroyed`. Otherwise it still counts. Set it on each resource, not only on the deployment that contains them.
- Two requests sent at almost the same time can both pass, because the resources of a request still in progress aren't `active` yet.

<!-- TODO(runtime test): verified against kestra-ee releases/v2.1.x source (AssetsFunction, DefaultAssetMetaStore.find: NAMESPACE PREFIX = equals or starts with "<ns>.", METADATA exact match in AbstractJdbcAssetRepository.metadataCondition; AssetService.keepSnapshot/endTaskRunLock: pending/updating while writing, active on success, failed or restored on failure; CreateExecutionForm and ValidateInputs evaluate checks; CreateExecution blocks; AppView.vue disables submit on BLOCK_EXECUTION; Check.when fails safe) and live on EE develop ce4f93f, tenant docs-infra: API run with total 7 created, total 8 refused 422 with the message; app form showed the check at vm_count=2 and 3, none at 1. Not tested: the Elasticsearch asset repository. -->

## Catalog page

![The Catalog of an Infrastructure tenant for a platform engineer, with Manage catalog items in the header, the examples banner, the tag filters, Hide examples, Group by namespace, and example entries with tags and Request buttons](./infra-catalog.png)

| Control | What it does |
|---|---|
| Tags | Show only the entries with a tag. |
| Search | Filter entries by name. |
| **Hide examples** | Hide the [example environment](../01.setup/index.md#example-environment). Your browser remembers the setting. |
| **Group by namespace** | Group the entries under their namespace. |
| **Gallery** / **List** | Switch between cards and a table. |
| **Manage catalog items** | Open **Catalog items**, the list of apps in the tenant. Shown only to people who can create, update, or delete apps. |

A card shortens a long description. Hover over it to read all of it.

The menu in the page header also has **Copy catalog URL** and **Open standalone page**. The standalone page shows the Catalog without the Kestra sidebar, for teams that only request resources. Because it has no sidebar to reach Requests, it keeps a **Request history** button: it shows the 10 most recent requests, yours (**Mine**) or everyone's (**Everyone**).

### Brand the standalone Catalog

The Instance Owner can set the title, colors, and logo of the standalone Catalog page. Select **Customize display** in the Catalog's header menu, or open **Instance Owner**, select the tenant, and open **Apps Catalog**. See [Customize the Apps Catalog](../../07.enterprise/04.scalability/apps/index.md#customize-the-apps-catalog) for the settings.

The branding applies only to the standalone page. The Catalog inside the tenant keeps the Kestra look.

## Follow requests

**Requests** lists the executions started from a catalog app. Day-2 actions run from a deployment's page don't appear here. Find them on the deployment's **Executions** tab.

**Browse the catalog** opens the Catalog. While nothing has been requested yet, the page shows an empty state with that button. When the Catalog has no item either, the empty state says **Requests start from the Catalog** instead, with **Create your first catalog item** for people who can create apps. When requests exist but your filters match none, the page says **No requests match your filters**.

| Column | Shows |
|---|---|
| **Request** | The catalog item, with the values entered in the form |
| **State** | Where the request is, such as **Waiting for approval**, **Ready**, or **Denied** |
| **Start date** | When the request was sent |
| **Result** | The resources the request created or updated, the deployment first |

Filter the list by state and start date. **Mine** shows your own requests and **Everyone** shows all the requests you can see. The list opens on **Everyone** for people with the `EXECUTION` `REVIEW` and `CASE` `LIST` permissions, such as approvers, and on **Mine** for everyone else.

Click a request to open its panel. The panel follows the request while it runs, so it moves to the next step without a reload. It shows:

- The steps of the request: **Sent**, **Waiting for approval**, **Being provisioned**, and **Ready**. A flow without an [`Approval`](../../05.workflow-components/23.approvals/index.md) task skips the approval step.
- While the request waits for approval, who decides it and the approval's title. Someone who can review it gets **Approve** and **Deny** in the panel, with a comment.
- Once decided, the outcome, the comment, and who decided and when. A denied or expired request shows **Denied** or **Expired**, with **Change and send again** for people who can send it. That button reopens the catalog item with the values the request was sent with. Inputs whose value the form computes, such as an estimate, are computed again.
- **Open deployment**, once the request has created a deployment.
- The error, if the request failed.
- A **Resume** button, if the request is paused by a task other than `Approval`, such as `Pause`.
- The form values, as a form or as a tree. Secret values are masked.
- The resources it provisioned.
- The execution ID, flow, duration, and **Open execution**, only for people who can see **Executions**.

The open request is in the URL, so you can reload the page or share the link.

![The Request detail panel for a request that is Ready: the approval decision, the four steps completed, Open deployment, the form inputs, and the provisioned deployment](./request-detail-drawer.png)

You need the `EXECUTION` `LIST` permission to open Requests, and you see only the requests in namespaces where you hold it. The **Result** column needs the `ASSET` `LIST` permission.

### Find requests through the API

Requests are executions labeled `system.from: app`. Search for them with the executions API:

```bash
curl -g "https://kestra.example.com/api/v1/<tenant>/executions/search?filters[labels][EQUALS][system.from]=app&filters[childFilter][EQUALS]=MAIN" \
  -H "Authorization: Bearer <token>"
```

Each request also carries `system.app`, the ID of the app, and `system.username`, the requester. See [System labels](../../06.concepts/system-labels/index.md).

<!-- Verified 2026-12-14 for kestra-ee#12842 (PR #13066) on EE develop (:8092, tenant docs-infra), as an Instance Owner and as a user with the managed Requester role: no Request history in the tenant Catalog, kept on /apps/catalog; Manage apps for the platform engineer only; Requests has Browse the catalog; Deployments shows Import and New from catalog to the admin and only New from catalog to the requester; Inventory shows Import and Add a resource to the admin and nothing to the requester; a flow ⋮ menu offers Create a catalog item. Create a new flow in the app wizard and the empty states are verified in source (AppSetupWizard.createFlow.spec.ts, ee_translations/en.json, infrastructure en.json). -->

<!-- Request dialog, panel, list columns, Mine/Everyone, approve and deny in the panel, live follow to Ready, Change and send again, Manage catalog items: verified 2026-12-24 on EE develop 11002478b5 (:8092, tenant docs-infra) with a managed Requester and Approver and a test catalog item with an Approval task (kestra-ee#12783, PRs #13365, #13797). An item without a RUNNING or PAUSE layout fell back to Requests. Expired and the recomputed values on Change and send again are verified in source only (useRequestStatus.ts, AppRequestDetail.vue, commit 667515ff2c). -->

<!-- Requests empty states (kestra-ee#13289, PR #13305) verified in source: AppRequests.vue, AppRequests.browseCatalog.spec.ts, ee_translations/en.json (emptyCatalogTitle, createCatalogItem, noMatch). Not checked live: the test tenant's Catalog isn't empty. -->
