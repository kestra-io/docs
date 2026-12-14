---
title: "Infrastructure Inventory and Import in Kestra"
h1: Track and Import Your Infrastructure Inventory
description: Browse every resource in an Infrastructure tenant, and import existing infrastructure from CSV, JSON, or YAML files into Kestra's inventory.
sidebarTitle: Inventory
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
---

The Inventory lists the resources inside your deployments: VMs, databases, buckets, tables, files, and any other asset type your flows declare.

**Inventory** shows every [asset](../../07.enterprise/02.governance/01.assets/index.md) in an [Infrastructure tenant](../index.mdx) except deployments, which have their own [Deployments](../03.deployments/index.md) page. Resources usually get there because a provisioning flow declared them. To bring in infrastructure that already exists, [import it](#import-an-existing-inventory).

## Inventory page

The list opens with the newest resource first.

- **Filters**: by status.
- **Deployment** column: the deployment the resource is `partOf`. Click it to open the deployment.
- **Source** column, hidden by default: what created the resource: a `Deploy` task, such as `opentofu` or `terraform`, or an imported `csv`, `json`, or `yaml` file. Add it from the column settings.
- **Add a resource**: declare a single asset by hand.
- **Import**: import a file. See [Import an existing inventory](#import-an-existing-inventory).
- **Hide examples**: hide the [example environment](../01.setup/index.md#example-environment).

**Add a resource** and **Import** show only to people who can create assets, so a requester sees neither. The checkboxes that select several resources to delete at once show only to people who can delete assets, and only on the rows they can delete.

Click a resource to open its page, with its metadata, its day-2 actions, the executions that touched it, and its dependencies. To run an action on it, see [Run a day-2 action](../03.deployments/index.md#run-a-day-2-action).

## Import an existing inventory

Import a table or a file of records to bring existing infrastructure into Kestra. Kestra creates one asset per resource and groups the resources under a single deployment, so they appear in Deployments and Inventory next to the resources your flows provision.

You need the `ASSET` `CREATE` permission in the target namespace, and `ASSET` `UPDATE` for assets that already exist.

1. On the **Deployments** or **Inventory** page, click **Import**.
2. Drop a file in the upload area, or click it to select one:
   - Table: `.csv` or `.tsv`, one row per resource
   - Records: `.json`, `.jsonl`, `.ndjson`, `.yaml`, or `.yml`, one object per resource
3. Check the **Id column**, **Name column**, and **Resource type column**. Kestra preselects them from the column names, ignoring case and punctuation: the ID from `id`, `identifier`, `resourceId`, or `arn`, otherwise the first column; the name from `displayName`, `name`, `label`, or `title`; the type from `resourceType`, `type`, or `kind`.
4. Check the **Deployment** name, which defaults to the file name. Optionally, choose a **Namespace**.
5. Review the preview, then click **Import**.

![The Import an inventory dialog for a CSV file, with the Id, Name, and Resource type columns preselected, the deployment name, and a preview of three new resources, one with its ID rewritten to orders_db_eu](./inventory-import-preview.png)

A confirmation shows how many assets were imported and into which deployment.


Terraform and OpenTofu state files aren't imported. To bring infrastructure that a Terraform or OpenTofu project already manages under Kestra, run its `Deploy` task in the default `APPLY` mode against a state in sync with the code: it records the deployment and its resources without changing the infrastructure. See [Adopt existing infrastructure](../06.build-your-catalog/01.provision-from-the-catalog/index.md#adopt-existing-infrastructure).

### How a file maps to assets

| Asset field | Value |
|---|---|
| ID | Value of the **Id column**, made into a valid ID |
| Display name | Value of the **Name column**, or the ID |
| Type | Value of the **Resource type column** |
| Metadata | Every other column |

Kestra makes each ID valid before importing it:

- Characters other than letters, digits, `.`, `_`, `:`, `/`, and `-` become `_`, and repeated `_` are collapsed.
- `/` becomes `:`.
- Leading and trailing characters that aren't letters or digits are removed.

So `orders db (eu)` becomes `orders_db_eu`, and `arn:aws:rds:eu-west-1:1:db/orders` becomes `arn:aws:rds:eu-west-1:1:db:orders`. When this changes an ID, the original value is kept in the `externalId` metadata. An ID longer than 150 characters is shortened to a prefix and a hash, and the original ID is kept in the `system.fullId` metadata.

Types, rows, and columns:

- A type that contains a dot, such as `com.example.VirtualMachine`, is used as is. Other values are converted to PascalCase, so `virtual_machine` becomes `VirtualMachine`. An empty value becomes `io.kestra.core.models.assets.External`.
- Rows with an empty ID, an ID already used earlier in the file, or the deployment's own ID are skipped. The preview shows how many.
- The columns mapped to the ID, name, and type aren't imported as metadata, and neither are a `deployment` column or columns starting with `system.`.

Each imported resource is linked to its deployment with `partOf`, so it appears in the **Inventory** card of the deployment's page and in the **Deployment** column of Inventory. The resources and the deployment also get a `system.source` value of `csv`, `json`, or `yaml`, shown in the **Source** column.

If you leave **Namespace** empty and the deployment already exists, new resources go into the deployment's namespace.

### Preview and re-import

Before anything is written, the preview labels each resource:

| Result | Meaning |
|---|---|
| **New** | No asset with this ID exists. Kestra creates it. |
| **Will be updated** | An asset with this ID already belongs to this deployment. Kestra updates its metadata with the file's values. |
| **Outside this deployment** | An asset with this ID exists but doesn't belong to this deployment. Kestra leaves it untouched. |

**Import** stays disabled when nothing would be created or updated.

When you re-import, an asset keeps its stored display name unless the file provides one through the **Name column**. An import can't change the namespace or the type of an existing asset, except to or from `External`. Kestra validates every resource before writing, so if any resource is invalid or locked, nothing is imported.

### Import through the API

The **Import** dialog calls the bulk asset endpoint, which you can also call directly in any tenant. It takes asset definitions as YAML documents separated by `---` and applies the same preview and re-import rules as the dialog. The dialog cleans up IDs before sending them, so when you call the endpoint directly, send IDs that already follow the rules above. For example, this `assets.yaml` defines a deployment and one resource in it:

```yaml
id: web-prod
type: io.kestra.plugin.ee.assets.Deployment
namespace: company.infra
---
id: vm-web-01
type: VirtualMachine
namespace: company.infra
partOf:
  id: web-prod
metadata:
  region: eu-west-1
```

Send the file with `dryRun=true` to preview the result without writing anything:

```bash
curl -X POST "https://kestra.example.com/api/v1/<tenant>/assets/bulk?dryRun=true" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/x-yaml" \
  --data-binary @assets.yaml
```

The response lists asset IDs under `created`, `updated`, and `skipped`, which match the preview's **New**, **Will be updated**, and **Outside this deployment**. To import, set `dryRun=false` or omit it.

<!-- Terraform state import removed (kestra-ee#13067, in kestra-ee#13383 35b2c74: terraformState.ts deleted, accepted extensions, the state-file message, the format help). The removed Arcade (V1PLG7Nrqv2CK7j9afh4) showed the Terraform state import; re-record with a CSV if a demo is wanted. TODO(runtime test) on a 2.1.x image. -->
