---
title: "Provision Servers from the Kestra Infra Catalog with OpenTofu"
h1: Provision a Server Pool from the Catalog
description: Publish a catalog entry that plans a pool of web servers with the OpenTofu Deploy task, has the platform team review the plan, and records a deployment with a lease.
sidebarTitle: Provision from the Catalog
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Intermediate
topics:
  - Integrations
  - DevOps
---

<!-- DRAFT for Governed Provisioning (plugin-ee-opentofu, plugin-ee-deploy-lib, kestra-ee#13521 and #13582-#13587, all merged on develop). Every YAML block is written from source and needs a runtime test (TODO(runtime test)) on a develop image with the plugins. -->

Publish a catalog entry that provisions a pool of web servers with OpenTofu, has the platform team review the plan, and records the result as a deployment with a lease.

When a team requests a server pool from the Catalog, one [`Deploy`](/plugins/plugin-ee-opentofu) task:

1. Runs `tofu plan` for the pool.
2. Opens an approval [Case](../../../07.enterprise/02.governance/cases/index.md) that shows the plan, assigned to the platform team.
3. Applies exactly the plan the reviewer approved.
4. Records a [deployment](../../03.deployments/index.md) with a lease, one asset per server, and the outputs of the configuration.

It also holds a lock on the deployment from the plan to the apply, so only one run at a time changes the pool. Another run waits for the lock.

:::alert{type="info"}
The `Deploy` task is in beta.
:::

The later guides in [Build your catalog](../index.mdx) configure the servers with Ansible, check them for drift, and destroy them when the lease ends.

## Prerequisites

- An [Infrastructure tenant](../../index.mdx), with the `platform.catalog` namespace. The `Deploy` task loads only with a license that includes Infrastructure tenants.
- An [encryption key](../../../configuration/05.security-and-secrets/index.md#encryption) (`kestra.encryption.secret-key`). Kestra keeps the OpenTofu state and the saved plan encrypted with it.
- Workers that can run Docker containers. `Deploy` runs the `ghcr.io/opentofu/opentofu` image with the [Docker task runner](../../../task-runners/04.types/02.docker-task-runner/index.md) by default.
- For the local example only: Docker task runner volumes enabled, so the flows in these guides can mount the Docker socket into the OpenTofu container and the [Docker provider](https://search.opentofu.org/provider/kreuzwerker/docker/latest) can create containers that stand in for servers. Set `volume-enabled: true` in the plugin configuration of `io.kestra.plugin.scripts.runner.docker.Docker`. See [Bind mount](../../../16.scripts/bind-mount/index.md).
- A [secret](../../../06.concepts/04.secret/index.md) `WEB_POOL_SSH_PUBLIC_KEY` in `platform.catalog`, with the public key that Ansible uses in the next guide.

## Store the OpenTofu configuration as a namespace file

Store the configuration as a [namespace file](../../../06.concepts/02.namespace-files/index.md) at `opentofu/web-pool/main.tf` in `platform.catalog`. In the UI, open **Namespaces**, select `platform.catalog`, open **Files**, and create the file:

```hcl
terraform {
  required_providers {
    docker = {
      source  = "kreuzwerker/docker"
      version = "~> 3.6"
    }
  }
}

variable "name" {
  type = string
}

variable "servers" {
  type    = number
  default = 2
}

variable "ssh_public_key" {
  type = string
}

resource "docker_image" "server" {
  name = "lscr.io/linuxserver/openssh-server:latest"
}

resource "docker_container" "server" {
  count = var.servers
  name  = "${var.name}-${count.index + 1}"
  image = docker_image.server.image_id

  env = [
    "PUBLIC_KEY=${var.ssh_public_key}",
    "USER_NAME=kestra",
    "SUDO_ACCESS=true",
  ]
}

output "servers" {
  value = [for s in docker_container.server : s.name]
}
```

The configuration has no `backend` block. Without one, Kestra keeps the state itself, encrypted in the namespace's internal storage, one state per deployment.

`servers` has a default, so the destroy flow of the last guide doesn't need to set it.

Each container runs an SSH server and stands in for a virtual machine. In production, replace the Docker provider with your cloud or hypervisor provider. See [At production scale](#at-production-scale).

## Create the provisioning flow

```yaml
id: provision_web_pool
namespace: platform.catalog
description: Create a pool of web servers after the platform team reviews the plan.

inputs:
  - id: name
    type: STRING
    displayName: Pool name
    description: Lowercase letters, digits, and dashes.
    validator: ^[a-z][a-z0-9-]{2,30}$
  - id: team
    type: SELECT
    displayName: Owning team
    values:
      - payments
      - analytics
      - platform
  - id: servers
    type: SELECT
    displayName: Servers
    values:
      - "2"
      - "4"
      - "8"
    defaults: "2"
  - id: lease_days
    type: SELECT
    displayName: Lease (days)
    values:
      - "7"
      - "30"
      - "90"
    defaults: "30"

tasks:
  - id: deploy
    type: io.kestra.plugin.ee.opentofu.Deploy
    directory: opentofu/web-pool
    namespaceFiles:
      enabled: true
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
      volumes:
        - /var/run/docker.sock:/var/run/docker.sock
    variables:
      name: "{{ inputs.name }}"
      servers: "{{ inputs.servers | number }}"
      ssh_public_key: "{{ secret('WEB_POOL_SSH_PUBLIC_KEY') }}"
    title: "Create the {{ inputs.name }} pool for {{ inputs.team }}"
    assignment:
      groups:
        - platform
    case:
      description: "{{ inputs.servers }} servers requested by {{ labels.system.username }} for {{ inputs.team }}."
    timeout: P2D
    deployment:
      id: "{{ inputs.name }}"
      displayName: "{{ inputs.name }} web pool"
      owner: "group:{{ inputs.team }}"
      ttl: "P{{ inputs.lease_days }}D"
      actions:
        - namespace: platform.catalog
          flowId: configure_web_pool
          label: Update configuration
        - namespace: platform.catalog
          flowId: check_web_pool_drift
          label: Check for drift
        - namespace: platform.catalog
          flowId: destroy_web_pool
          label: Destroy
    resourceMappings:
      docker_container:
        metadata:
          host: "{{ attributes.network_data[0].ip_address }}"
```

How it works:

- **The inputs** become the request form. The `validator` keeps the name to characters that Docker and Kestra asset IDs accept.
- **`directory`** and **`namespaceFiles`** point `Deploy` at the configuration. **`taskRunner`** keeps the default Docker task runner and mounts the Docker socket, for the local example only. **`variables`** sets its variables, written to a variables file instead of the command line.
- **`title`**, **`assignment`**, **`case`**, and **`timeout`** describe the review. `Deploy` is an [`Approval`](../../../05.workflow-components/23.approvals/index.md) task with a plan built in, so it takes the same properties: only members of the `platform` group can approve, and the request expires after two days.
- **`deployment`** names the deployment and sets its owner and its lease. Its `actions` list the flows that the deployment's page offers: **Update configuration**, **Check for drift**, and **Destroy**. `deployment` also takes a `description`, and `emitResources: false` records only the deployment, without an asset for each resource.
- **`resourceMappings`** gives each container a `host`, its address on the Docker network, so an Ansible `Configure` task can reach it. For the virtual machines of most clouds and hypervisors, `Deploy` records the `host` without a mapping.

## Publish it to the Catalog

Create this app in `platform.catalog`:

```yaml
id: web-pool
namespace: platform.catalog
type: io.kestra.plugin.ee.apps.Execution
flowId: provision_web_pool
displayName: Web server pool
description: A pool of web servers with a lease. The platform team reviews each plan.
tags:
  - compute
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
        content: Your request is waiting for the platform team's review.
  - on: RUNNING
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Loading
  - on: SUCCESS
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: Your servers are ready.
      - type: io.kestra.plugin.ee.apps.execution.blocks.Assets
  - on: FAILURE
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: The request failed. Contact the platform team.
```

`access.catalog: true` lists the app in the Catalog, under the `compute` tag. See [Publish an entry to the Catalog](../../02.catalog-and-requests/index.md#publish-an-entry-to-the-catalog).

<!-- TODO(runtime test): which app layout a denied Deploy request shows (the old guide's Approval showed DENIED; Deploy's denyBehavior defaults to CANCEL). -->

## Request a server pool

1. Open **Catalog**, find **Web server pool**, and click **Request**.
2. Enter `orders-web` as the name, select `payments` as the team, keep two servers and the 30-day lease, and click **Request**.

The flow plans the pool, then waits for the review.

## Review the plan

As a member of the `platform` group, open the request from **Approvals** or from the approval Case. The Case shows the plan next to its description:

- The number of changes, and the resources to create, change, replace, or destroy.
- The variables, the outputs, and the raw `tofu plan` output.
- The owner and the lease end date the deployment will have.

Click **Review**, then **Apply**.

`Deploy` applies the reviewed plan and records the result. The apply runs only the plan that was reviewed: if the state changed since the plan, the apply refuses the stale plan instead of applying something else.

A denied or expired request applies nothing. The assets the plan announced go back to their previous status: a new deployment is marked `not_created`, and its lease is cleared. The same happens if the execution is killed while it waits for the review.

<!-- TODO(screenshot): the approval Case with the plan view. -->

## What gets recorded

`orders-web` appears in **Deployments**, owned by `payments`, with its lease. On its page:

- The **Outputs** card shows `servers`, the names of the containers.
- The **Actions** card offers **Update configuration**, **Check for drift**, and **Destroy**. The later guides create their flows.
- The **Drift** card says that no drift check has run yet.
- The inventory lists one `docker_container` asset per server, `partOf` the deployment, each with its `host`.

<!-- TODO(screenshot): the orders-web deployment page. -->

Each asset lists **OpenTofu** under **Tools**. Kestra records who requested and who approved the change, and the execution that made it.

## Skip the review for safe changes

To let changes through without a review when they create or update resources but remove nothing, add an `autoApprove` expression to the `Deploy` task:

```yaml
autoApprove: "{{ plan.destroy == 0 and plan.replace == 0 }}"
```

`Deploy` renders the expression after the plan, with the plan's counts in `plan` and the recorded deployment in `deployment`. A plan with no changes never waits for a review.

## Adopt existing infrastructure

To bring infrastructure that already exists under a `Deploy` task, run the task in the default `APPLY` mode against a state that matches the code. With nothing to change, it records the deployment and its resources without changing the infrastructure.

## At production scale

The flow doesn't change at scale. What changes is the configuration and how much you review:

- **Real servers.** Replace the Docker provider with your cloud or hypervisor provider, such as `aws_instance`, `google_compute_instance`, `azurerm_linux_virtual_machine`, `vsphere_virtual_machine`, or a Proxmox or OpenStack VM. `Deploy` records the `host` of these types without `resourceMappings`.
- **Your own state backend.** Declare a backend in the code, and pass its `key` and settings in `state`, so that tools outside Kestra can read the state.
- **Credentials.** Pass provider credentials in `env`, from secrets.
- **Terraform instead of OpenTofu.** Use `io.kestra.plugin.ee.terraform.Deploy`. It takes the same properties.
- **Several environments.** Add an environment input, use it in the deployment `id` and in `case.severity`, and require a review only for production with `autoApprove`.
- **Large deployments.** Set `emitResources: false` when a deployment has too many resources to list one by one. Kestra then records only the deployment.

## Next steps

- [Configure the servers with Ansible](../02.day-2-actions-with-ansible/index.md): the **Update configuration** action.
- [Limit how many resources a namespace can have](../../02.catalog-and-requests/index.md#limit-how-many-resources-a-namespace-can-have): cap the requests with a check.
- [App templates](../../05.app-templates/index.md): publish more entries like this one from a template.

<!-- Drafted 2026-12-14, rewritten 2026-12-28 against merged source: plugin-ee-opentofu main (Deploy examples: deployment.actions with a Destroy flow), plugin-ee-deploy-lib main (DeploymentSpec: id, displayName, description, ttl, owner, actions, emitResources; no operations property; AbstractChangeSetApply stale-plan refusal), kestra-ee develop (#13585 apply fenced to its plan; 238cc6f8a4 status restored for a plan killed during review; en.json deployment.drift.empty), kestra core FlowAction (namespace, flowId, label, when). kestra-ee#13383 (operations) was closed unmerged. TODO(runtime test): every YAML block; an action whose flow doesn't exist yet (shown or hidden?); the docker_container network_data host mapping; ttl as an ISO duration string from a SELECT input; the stale-plan refusal; the killed-plan status restore; the Case plan view contents. -->
