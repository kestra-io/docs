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
3. Click **Request** on its card. The request form opens in a new tab.
4. Fill in the form and submit it.

The form shows the app's progress while the flow runs. When the flow finishes, the form shows the result, for example the resources that were provisioned. To follow the request later, open **Requests**, right below the Catalog in the sidebar.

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

To manage published entries, click **Manage apps** on the Catalog. It opens **Apps**, the first entry of the **Automation** group.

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

![The Catalog of an Infrastructure tenant for a platform engineer, with Manage apps in the header, the examples banner, the tag filters, Hide examples, Group by namespace, and example entries with tags and Request buttons](./infra-catalog.png)

| Control | What it does |
|---|---|
| Tags | Show only the entries with a tag. |
| Search | Filter entries by name. |
| **Hide examples** | Hide the [example environment](../01.setup/index.md#example-environment). Your browser remembers the setting. |
| **Group by namespace** | Group the entries under their namespace. |
| **Gallery** / **List** | Switch between cards and a table. |
| **Manage apps** | Open **Apps**, the list of apps in the tenant. Shown only to people who can create, update, or delete apps. |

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
| **Id** | The execution ID |
| **State** | The execution state |
| **Flow** | The flow the app ran |
| **Start date** | When the request was submitted |
| **Item** | The catalog entry that was requested |
| **Inputs** | The values entered in the form |
| **Asset** | The resources the request created or updated |
| **By** | Who submitted the request |

Filter the list by state and start date. Click a request to open its details:

- Its status, requester, start date, duration, and the flow it ran.
- The error, if the request failed.
- A **Resume** button, if the request is paused, for example waiting for approval.
- The form values, as a form or as a tree. Secret values are masked.
- The resources it provisioned.
- **Open execution**, to see its logs, outputs, and Gantt chart.

![The Request detail drawer for a successful VM request, showing the requester, duration, form inputs grouped by section, the provisioned deployment and VM, and Open execution](./request-detail-drawer.png)

You need the `EXECUTION` `LIST` permission to open Requests, and you see only the requests in namespaces where you hold it. The **Asset** column needs the `ASSET` `LIST` permission.

### Find requests through the API

Requests are executions labeled `system.from: app`. Search for them with the executions API:

```bash
curl -g "https://kestra.example.com/api/v1/<tenant>/executions/search?filters[labels][EQUALS][system.from]=app&filters[childFilter][EQUALS]=MAIN" \
  -H "Authorization: Bearer <token>"
```

Each request also carries `system.app`, the ID of the app, and `system.username`, the requester. See [System labels](../../06.concepts/system-labels/index.md).

<!-- Verified 2026-12-14 for kestra-ee#12842 (PR #13066) on EE develop (:8092, tenant docs-infra), as an Instance Owner and as a user with the managed Requester role: no Request history in the tenant Catalog, kept on /apps/catalog; Manage apps for the platform engineer only; Requests has Browse the catalog; Deployments shows Import and New from catalog to the admin and only New from catalog to the requester; Inventory shows Import and Add a resource to the admin and nothing to the requester; a flow ⋮ menu offers Create a catalog item. Create a new flow in the app wizard and the empty states are verified in source (AppSetupWizard.createFlow.spec.ts, ee_translations/en.json, infrastructure en.json). -->

<!-- Requests empty states (kestra-ee#13289, PR #13305) verified in source: AppRequests.vue, AppRequests.browseCatalog.spec.ts, ee_translations/en.json (emptyCatalogTitle, createCatalogItem, noMatch). Not checked live: the test tenant's Catalog isn't empty. -->
