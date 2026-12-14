---
title: "Set Up an Infrastructure Tenant in Kestra Enterprise"
h1: Set Up an Infrastructure Tenant
description: Create an Infrastructure tenant or switch an existing tenant to it, explore the example environment it ships with, and remove the examples when you're done.
sidebarTitle: Set Up an Infrastructure Tenant
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
---

Create an Infrastructure tenant, or switch an existing tenant to the `INFRASTRUCTURE` type, to give its members the [self-service layout](../index.mdx).

## Prerequisites

- An Enterprise Edition license that includes Infrastructure tenants. Without it, the UI doesn't offer the **Infrastructure** type, and the API refuses it with a `403` error. A tenant that is already of this type keeps it, and you can still switch it back to **Default**.

  The same license feature enables the governed provisioning tasks: the OpenTofu and Terraform `Deploy` and `ManagedState` tasks and the Ansible `Configure` task. Without it, Kestra doesn't load them, so their types don't exist in flows, and the server logs at startup how many installed plugins the license disables. Drift checks and deployment operations also run only in Infrastructure tenants.
- The Instance Owner role. Only an Instance Owner can create a tenant or change its type.

## Create an Infrastructure tenant

1. Go to **Instance Owner** → **Tenants** and click **Create**.
2. On **Tenant identity**, enter a **Name** and an **ID**, then click **Continue**.
3. On **Tenant type**, select **Infrastructure** and click **Continue**.
4. Complete **Worker & namespace**, **Internal storage**, **Secrets manager**, and **Retention policy**. The storage and secrets steps appear only when your license includes dedicated storage and secrets.
5. On **Review**, check the settings and click **Create**.

Switch to the new tenant with the tenant switcher. Its [Home](../02.home/index.md) page opens.

To create the tenant through the API, add `"type": "INFRASTRUCTURE"` to the body of `POST /api/v1/tenants`:

```bash
curl -X POST "https://kestra.example.com/api/v1/tenants" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"id": "platform", "name": "Platform", "type": "INFRASTRUCTURE"}'
```

With [kestractl](../../kestra-cli/kestractl/index.md#tenant-management-enterprise-edition), pass `--type INFRASTRUCTURE`:

```bash
kestractl tenants create platform --name "Platform" --type INFRASTRUCTURE
```

See [Tenants](../../07.enterprise/02.governance/tenants/index.md) for the other tenant settings.

## Switch an existing tenant

Open **Instance Owner** → **Tenants**, open the tenant's **Settings** page, and change its type to **Infrastructure**. The change applies to every member of the tenant on their next page load. Flows, apps, assets, and settings are kept. Only the home page and the sidebar change.

With kestractl, run `kestractl tenants update <tenant_id> --type INFRASTRUCTURE`.

Switching the type seeds the [example environment](#example-environment) only if the tenant never received it. See [When examples are seeded](#when-examples-are-seeded).

## Licenses that allow only Infrastructure tenants

A license can allow Infrastructure tenants without Default tenants, for example for a Kestra Infra trial. Every other license allows Default tenants. With an Infrastructure-only license:

- Every new tenant is an Infrastructure tenant, whether you create it on the **Tenants** page, the first-run setup page, through the API, with [`kestra tenants create`](../../kestra-cli/kestra-server/index.md#kestra-tenants-create), or from the configuration.
- A tenant created without a type, or with a type Kestra doesn't know, such as the `STANDARD` type that the Terraform provider sends, becomes an Infrastructure tenant.
- Creating a Default tenant, or switching a tenant back to **Default**, is refused with a `403` error. The UI offers only the **Infrastructure** type.
- Existing Default tenants keep their type, stay editable, and can switch to **Infrastructure**.
- The first tenant created on the setup page gets the [example environment](#example-environment).

## Example environment

A new Infrastructure tenant starts with a working example in the `infrastructure.examples` namespace, so the Catalog, Deployments, and Inventory aren't empty. Nothing is provisioned in a real cloud: the example flows only declare assets.

The example environment includes:

- Four catalog apps: **Provision a virtual machine**, **Request object storage**, **Request a database**, and **Request an environment**.
- The flows behind them, plus flows that price a request against a budget, list the regions allowed for a provider, register resources, and run the **Resize** and **Decommission** day-2 actions. A lease watchdog flow is included with its daily schedule disabled.
- An **Infrastructure overview** dashboard that charts deployments by environment, inventory by resource type, and resources by owner.
- An app template, **New application environment**. See [App templates](../05.app-templates/index.md).
- A `setup_demo_environment` flow that runs once to fill Deployments and Inventory with example deployments, some of them close to expiry or already expired.

The example bundle ships with Kestra, and nothing is fetched from the network. Seeding runs in the background and never blocks tenant creation.

The example request forms run small flows while you fill them in. The region list and the cost estimate on **Provision a virtual machine** come from the `allowed_regions` and `provisioning_policy` flows, so each form you open adds executions of those flows.

### Product tour

When the examples are present, the Catalog offers a guided tour of them. It walks through requesting a resource, following the request in its Gantt chart and on the Requests page, the flow behind the app, the Deployments list, the deployment's lease and inventory, its decommission action, and the dashboard. If you skip or leave the tour, select the tour entry at the bottom of the sidebar, such as **Resume tour**, to continue it.

### When examples are seeded

Kestra seeds the example environment when a tenant is created as, or switched to, `INFRASTRUCTURE` and never received the examples. After that, a type switch never seeds the tenant again, whatever the version of the example bundle, and removed examples stay removed.

To add the examples on purpose, open the tenant's **Settings** page and click **Add examples** next to **Example resources**. It seeds the current version of the example bundle on a tenant that doesn't have the examples. The settings page is the Instance Owner's. Members who can create flows, apps, dashboards, assets, and namespaces and execute flows in `infrastructure.examples`, and who can create blueprints on the tenant, add them by starting the product tour, or through the API with `POST /api/v1/tenants/{id}/examples`.

To get a newer version of the example bundle on a tenant that has the examples, [remove them](#remove-the-example-environment), then add them again. Any change you made to the example flows is lost.

Kestra doesn't seed the examples when:

- Your license doesn't include both Apps and Assets. The tenant is created empty, and the server logs a warning.
- Seeding is turned off in the configuration.

A tenant skipped for one of these reasons never received the examples. Once the cause is fixed, **Add examples** or a later switch to `INFRASTRUCTURE` seeds it.

To turn off seeding for every tenant, set `kestra.ee.tenant-examples.enabled` to `false`:

```yaml
kestra:
  ee:
    tenant-examples:
      enabled: false
```

## Remove the example environment

A banner on the Catalog, Deployments, and Inventory pages counts the example resources. Click **Remove examples** in the banner, or **Remove** next to **Example resources** on the tenant's settings page, and confirm.

Removing the examples deletes:

- Every app, flow, and asset in the `infrastructure.examples` namespace, including any you created there yourself.
- The example dashboard and the example app template.
- The `setup_demo_environment` execution and the examples' asset usage records.
- The `infrastructure.examples` namespace.

:::alert{type="warning"}
Removal also deletes anything you created in `infrastructure.examples`, and it can't be undone.
:::

Removal is available once the `setup_demo_environment` execution ends and its assets are written. While it is queued or running, Kestra refuses it and says the example setup run is still running, with the run's id once it exists so you can kill it, and for up to two minutes after it ends with "The examples are still being set up. Try again in a moment." A second removal is refused with "The examples were already removed from this tenant.", so it never deletes what you created in `infrastructure.examples` since.

The banner and the action are available to the Instance Owner, and to members who can delete flows, apps, dashboards, assets, namespaces, and executions in `infrastructure.examples`, and who can delete blueprints on the tenant. Through the API, call `DELETE /api/v1/tenants/{id}/examples`.

Removed examples stay removed: switching the tenant's type doesn't seed them again. To bring them back, click **Add examples** on the tenant's settings page, or start the product tour: it needs the examples, so it asks to add them back first. Members who can't add them can't start it: the tour entries show disabled, with a tooltip saying who can, or are hidden for members who can't see the examples.

To hide the examples without deleting them, turn on **Hide examples** on the Catalog, Deployments, or Inventory page. Your browser remembers the setting.

<!-- Infrastructure-only licenses (kestra-ee#12855, PR #13216, develop b78f8de396) verified in source only: RBACService newTenantType/updatedTenantType, TenantController, TenantIdSelectorEEService, IamStartupService, TenantCreate.vue and their tests (TenantInfrastructureOnlyControllerTest and others). TODO(runtime test): needs a license with defaultTenants: false, which the Console doesn't issue yet. The prerequisite (type hidden without the license, 403) is kestra-ee#13303, backported to releases/v2.1.x. -->

<!-- Governed tasks licence gate: @RequiresLicenseFeature("infrastructureTenants") on the deploy-lib bases (plugin-ee-deploy-lib#3 1ad5edd) and EEPluginRegistry handling plus startup warning (kestra-ee#13383 35b2c74). TODO(runtime test): the warning text on a license without the feature. -->
