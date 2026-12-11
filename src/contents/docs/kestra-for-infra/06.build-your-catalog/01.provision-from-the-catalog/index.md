---
title: "Provision Infrastructure from the Kestra Infra Catalog with OpenTofu"
h1: Provision a Database from the Catalog with OpenTofu
description: Publish a catalog entry that plans a PostgreSQL database with OpenTofu, waits for the platform team's approval, applies the plan, and records a deployment with a lease and day-2 actions.
sidebarTitle: Provision from the Catalog
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Intermediate
topics:
  - Integrations
  - DevOps
---

Publish a catalog entry that provisions a PostgreSQL database with OpenTofu after the platform team approves the plan, and records the result as a deployment with a lease.

When a team requests a database from the Catalog, the flow in this guide:

1. Runs `tofu plan` for the new database.
2. Pauses on an [`Approval`](../../../05.workflow-components/23.approvals/index.md) task until the platform team reviews the plan.
3. Runs `tofu apply` on the approved plan file, so it applies exactly what the reviewer saw.
4. Declares a [deployment](../../03.deployments/index.md) with a lease and three day-2 actions, and the database as a resource that belongs to it.

The later guides in [Build your catalog](../index.mdx) add the day-2 actions, drift detection, and decommissioning.

## Prerequisites

- An [Infrastructure tenant](../../index.mdx), with the `platform.catalog` namespace.
- A PostgreSQL server that your workers can reach, and an administrator login on it. The examples use the host `pg.platform.internal` and the user `kestra_admin`.
- A PostgreSQL database for the OpenTofu state. The examples use a `tfstate` database on the same server, with the [`pg` backend](https://opentofu.org/docs/language/settings/backends/pg/). Any [remote backend](https://opentofu.org/docs/language/settings/backends/configuration/) works: declare it in the configuration, pass its credentials in `env`, and make sure every run of the flow can reach it.
- Workers that can run Docker containers. `OpenTofuCLI` runs the `ghcr.io/opentofu/opentofu` image with the [Docker task runner](../../../task-runners/04.types/02.docker-task-runner/index.md) by default.
- Two [secrets](../../../06.concepts/04.secret/index.md) in `platform.catalog`:
  - `PG_ADMIN_PASSWORD`: the administrator's password.
  - `TF_STATE_CONN`: the connection string of the state database, for example `postgres://kestra_admin:<password>@pg.platform.internal:5432/tfstate?sslmode=disable`.

## Store the OpenTofu configuration as a namespace file

Every flow in these guides uses the same configuration, so store it once as a [namespace file](../../../06.concepts/02.namespace-files/index.md) at `opentofu/postgres-database/main.tf` in `platform.catalog`. In the UI, open **Namespaces**, select `platform.catalog`, open **Files**, and create the file:

```hcl
terraform {
  backend "pg" {}

  required_providers {
    postgresql = {
      source  = "cyrilgdn/postgresql"
      version = "~> 1.25"
    }
  }
}

variable "name" {
  type = string
}

variable "admin_password" {
  type      = string
  sensitive = true
}

provider "postgresql" {
  host     = "pg.platform.internal"
  port     = 5432
  username = "kestra_admin"
  password = var.admin_password
  sslmode  = "disable"
}

resource "postgresql_role" "owner" {
  name  = "${var.name}_owner"
  login = false
}

resource "postgresql_role" "readonly" {
  name  = "${var.name}_readonly"
  login = false
}

resource "postgresql_database" "db" {
  name             = var.name
  owner            = postgresql_role.owner.name
  connection_limit = 50
}

resource "postgresql_grant" "readonly_connect" {
  database    = postgresql_database.db.name
  role        = postgresql_role.readonly.name
  object_type = "database"
  privileges  = ["CONNECT"]
}

resource "postgresql_default_privileges" "readonly_tables" {
  database    = postgresql_database.db.name
  role        = postgresql_role.readonly.name
  owner       = postgresql_role.owner.name
  schema      = "public"
  object_type = "table"
  privileges  = ["SELECT"]
}

output "owner_role" {
  value = postgresql_role.owner.name
}

output "readonly_role" {
  value = postgresql_role.readonly.name
}
```

Each database gets an owner role and a read-only role. Neither can log in: users get access by joining one of them, as in [Run a day-2 action with Ansible](../02.day-2-actions-with-ansible/index.md). The default privileges give the read-only role `SELECT` on every table the owner role creates.

The configuration takes the database name as a variable. The flows run it in an OpenTofu [workspace](https://opentofu.org/docs/language/state/workspaces/) named after the database, so each database has its own state.

## Create the provisioning flow

```yaml
id: provision_database
namespace: platform.catalog
description: Create a PostgreSQL database with an owner role and a read-only role, after approval.

inputs:
  - id: name
    type: STRING
    displayName: Database name
    description: Lowercase letters, digits, and underscores.
    validator: ^[a-z][a-z0-9_]{2,30}$
  - id: team
    type: SELECT
    displayName: Owning team
    values:
      - payments
      - analytics
      - platform
  - id: lease_days
    type: SELECT
    displayName: Lease (days)
    values:
      - "7"
      - "30"
      - "90"
    defaults: "30"

tasks:
  - id: plan
    type: io.kestra.plugin.opentofu.cli.OpenTofuCLI
    containerImage: ghcr.io/opentofu/opentofu:1.10
    namespaceFiles:
      enabled: true
      include:
        - opentofu/postgres-database/**
    env:
      PG_CONN_STR: "{{ secret('TF_STATE_CONN') }}"
      TF_VAR_admin_password: "{{ secret('PG_ADMIN_PASSWORD') }}"
      TF_VAR_name: "{{ inputs.name }}"
    commands:
      - cd opentofu/postgres-database
      - tofu init -input=false -no-color
      - tofu workspace select -or-create=true {{ inputs.name }}
      - tofu plan -input=false -no-color -out=tfplan
    outputFiles:
      - opentofu/postgres-database/tfplan

  - id: review
    type: io.kestra.plugin.core.flow.Approval
    title: "Create the {{ inputs.name }} database for {{ inputs.team }}"
    onDeny:
      - id: delete_workspace
        type: io.kestra.plugin.opentofu.cli.OpenTofuCLI
        containerImage: ghcr.io/opentofu/opentofu:1.10
        namespaceFiles:
          enabled: true
          include:
            - opentofu/postgres-database/**
        env:
          PG_CONN_STR: "{{ secret('TF_STATE_CONN') }}"
        commands:
          - cd opentofu/postgres-database
          - tofu init -input=false -no-color
          - tofu workspace delete {{ inputs.name }}
    onApprove:
      - id: apply
        type: io.kestra.plugin.opentofu.cli.OpenTofuCLI
        containerImage: ghcr.io/opentofu/opentofu:1.10
        namespaceFiles:
          enabled: true
          include:
            - opentofu/postgres-database/**
        inputFiles:
          opentofu/postgres-database/tfplan: "{{ outputs.plan.outputFiles['opentofu/postgres-database/tfplan'] }}"
        env:
          PG_CONN_STR: "{{ secret('TF_STATE_CONN') }}"
          TF_VAR_admin_password: "{{ secret('PG_ADMIN_PASSWORD') }}"
          TF_VAR_name: "{{ inputs.name }}"
        commands:
          - cd opentofu/postgres-database
          - tofu init -input=false -no-color
          - tofu workspace select {{ inputs.name }}
          - tofu apply -input=false -no-color tfplan
        assets:
          outputs:
            - id: "{{ inputs.name }}"
              type: io.kestra.plugin.ee.assets.Deployment
              namespace: platform.catalog
              displayName: "{{ inputs.name }} database"
              owner: "group:{{ inputs.team }}"
              ttl: "{{ now() | dateAdd(amount=(inputs.lease_days | number), unit='DAYS', format='iso_milli', timeZone='UTC') }}"
              metadata:
                provisioner: opentofu
                module: opentofu/postgres-database
                drift: none
              assetActions:
                - namespace: platform.catalog
                  flowId: grant_database_access
                  label: Grant access
                  when:
                    - field: status
                      operator: EQUAL_TO
                      value: active
                - namespace: platform.catalog
                  flowId: reconcile_drift
                  label: Reconcile drift
                  when:
                    - field: metadata.drift
                      operator: EQUAL_TO
                      value: detected
                - namespace: platform.catalog
                  flowId: decommission_database
                  label: Decommission
                  when:
                    - field: status
                      operator: EQUAL_TO
                      value: active
            - id: "{{ inputs.name }}.postgres"
              type: company.infra.PostgresDatabase
              namespace: platform.catalog
              displayName: "{{ inputs.name }}"
              owner: "group:{{ inputs.team }}"
              partOf:
                id: "{{ inputs.name }}"
              metadata:
                host: pg.platform.internal
                ownerRole: "{{ inputs.name }}_owner"
                readonlyRole: "{{ inputs.name }}_readonly"
```

How it works:

- **The inputs** become the request form. The `validator` keeps the name to characters that PostgreSQL and OpenTofu accept. The team becomes the deployment's `owner`, and the lease sets its `ttl`.
- **`namespaceFiles`** copies the configuration into the task's working directory. The `env` block passes the secrets to OpenTofu: `PG_CONN_STR` configures the `pg` backend, and each `TF_VAR_` variable sets a variable of the configuration.
- **`plan`** creates or selects the workspace and saves the plan to `tfplan`. `outputFiles` keeps the plan file after the container ends.
- **`review`** pauses the execution until someone approves or denies the request. Its `title` appears on the [Approvals](../../../07.enterprise/02.governance/approvals/index.md) page. Reviewers read the plan in the logs of the `plan` task. To restrict who can approve, add an `assignment`. If the request is denied, `onDeny` deletes the workspace that `plan` created, so it doesn't stay behind in the state database.
- **`apply`** runs only once the request is approved. `inputFiles` puts the saved plan back in place, and `tofu apply tfplan` applies exactly that plan. If another run changed the workspace's state since the plan, OpenTofu refuses the stale plan instead of applying something else.
- **`assets`** records the result when `apply` succeeds:
  - The deployment has the database's name, the team as its `owner`, and a `ttl` 7, 30, or 90 days from now. The metadata records how it was provisioned, which the drift flow uses later.
  - `assetActions` adds **Grant access**, **Reconcile drift**, and **Decommission** to the deployment's page. Each `when` condition limits when the action can run: **Reconcile drift** only while `metadata.drift` is `detected`. The flows behind them come in the next guides.
  - The database is a resource of the custom type `company.infra.PostgresDatabase`, `partOf` the deployment, so it appears in [Inventory](../../04.inventory/index.md) and on the deployment's **Inventory** card.

## Publish it to the Catalog

Create this app in `platform.catalog`:

```yaml
id: postgres-database
namespace: platform.catalog
type: io.kestra.plugin.ee.apps.Execution
flowId: provision_database
displayName: PostgreSQL database
description: A database with an owner role and a read-only role. The platform team approves each request.
tags:
  - database
access:
  type: PRIVATE
  catalog: true
layout:
  - on: OPEN
    blocks:
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionForm
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionButton
        text: Request
  - on: PAUSE
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: Your request is waiting for the platform team's approval.
  - on: RUNNING
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Loading
  - on: SUCCESS
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: Your database is ready.
      - type: io.kestra.plugin.ee.apps.execution.blocks.Assets
  - on: DENIED
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: The platform team denied the request. Nothing was created.
  - on: FAILURE
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: The request failed. Contact the platform team.
```

`access.catalog: true` lists the app in the Catalog, under the `database` tag. The requester sees the `PAUSE` layout while the request waits for review, the `DENIED` layout if the platform team denies it, and the provisioned assets once it succeeds. See [Publish an entry to the Catalog](../../02.catalog-and-requests/index.md#publish-an-entry-to-the-catalog).

## Request a database

1. Open **Catalog**, find **PostgreSQL database**, and click **Request**.
2. Enter `orders_dev` as the name, select `payments` as the team, keep the 30-day lease, and click **Request**.
3. As a member of the platform team, open the request from **Approvals**, check the plan in the logs of the `plan` task, and click **Review**, then **Approve**.

The `apply` task creates five resources and logs:

```
Apply complete! Resources: 5 added, 0 changed, 0 destroyed.
```

The request in **Requests** shows `SUCCESS`, and `orders_dev` appears in **Deployments**, owned by `payments`, with its lease and its three actions. The database is on its **Inventory** card:

![The orders_dev deployment page, with the owner payments, the drift, module, and provisioner metadata, a lease that expires in 30 days, three actions configured, and the orders_dev database in its inventory](./infra-provisioned-deployment.png)

A denied request ends in `CANCELLED`. `apply` doesn't run, so nothing is created and no deployment is recorded, and `delete_workspace` removes the empty workspace.

## Use your own tools

**Provision something else.** Replace the configuration and the asset types. For a VM, use your cloud or hypervisor provider in `main.tf` and declare the VM as `io.kestra.plugin.ee.assets.VM`. The plan, approval, and apply steps stay the same.

**Use Terraform or Terragrunt.** Replace `io.kestra.plugin.opentofu.cli.OpenTofuCLI` with `io.kestra.plugin.terraform.cli.TerraformCLI` and `tofu` with `terraform` in the commands, or use [Terragrunt](/plugins/plugin-terragrunt). With Terraform, set the `pg` backend's connection string the same way, through `PG_CONN_STR`.

**Call a provider's API directly.** Without an infrastructure-as-code tool, provision with a plugin task, such as the [VMware](/plugins/plugin-ee-vmware) `vcenter.CloneTemplate` or [Proxmox](/plugins/plugin-proxmox) `vm.Clone` tasks, and declare the resulting VM in that task's `assets`.

**Reserve an IP address first.** Before `plan`, allocate the next free IP address with [Infoblox](/plugins/plugin-ee-infoblox) or [phpIPAM](/plugins/plugin-phpipam), and pass it to the configuration as a `TF_VAR_` variable.

**Record the change in ServiceNow.** Add a [ServiceNow](/plugins/plugin-servicenow) `Post` task in `onApprove` to create a change request, or to update the configuration item.

## Next steps

- [Run a day-2 action with Ansible](../02.day-2-actions-with-ansible/index.md): the **Grant access** action.
- [Limit how many resources a namespace can have](../../02.catalog-and-requests/index.md#limit-how-many-resources-a-namespace-can-have): cap the requests with a check.
- [App templates](../../05.app-templates/index.md): publish more entries like this one from a template.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092), Infrastructure tenant, ghcr.io/opentofu/opentofu:1.10, cyrilgdn/postgresql 1.27.0, pg backend: orders_dev plan, approval (review API), apply created 5 resources and the deployment (owner, ttl, 3 actions) plus the partOf database asset. The app showed the PAUSE layout after Request and the DENIED layout after a denial; the denied execution ended CANCELLED, created no asset or database, and onDeny deleted the workspace. The stale-plan refusal is OpenTofu's documented behavior, not exercised. The test added a Docker task runner with the compose network. -->
