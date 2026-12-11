---
title: "Run Day-2 Actions with Ansible in Kestra Infra"
h1: Run a Day-2 Action with Ansible
description: Attach an Ansible playbook to a Kestra Infra deployment as a day-2 action, so its owners can grant a user access to their database from the deployment's page.
sidebarTitle: Day-2 Actions with Ansible
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Intermediate
topics:
  - Integrations
  - DevOps
---

Let the owners of a deployment run an Ansible playbook against it from the deployment's page, without access to the flow or to Ansible.

The **Grant access** action from [Provision a database from the Catalog with OpenTofu](../01.provision-from-the-catalog/index.md) runs the flow in this guide. It adds an existing PostgreSQL user to the database's read-only or owner role with the [`community.postgresql`](https://docs.ansible.com/ansible/latest/collections/community/postgresql/) collection.

## Prerequisites

- The `orders_dev` deployment and the setup from [Provision a database from the Catalog with OpenTofu](../01.provision-from-the-catalog/index.md).
- A PostgreSQL user to grant access to. The example uses `alice`.
- Workers that can run Docker containers. `AnsibleCLI` runs the `cytopia/ansible:latest-tools` image with the [Docker task runner](../../../task-runners/04.types/02.docker-task-runner/index.md) by default.

## Create the action flow

The flow's ID and namespace must match the `assetActions` entry on the deployment, here `platform.catalog` and `grant_database_access`:

```yaml
id: grant_database_access
namespace: platform.catalog
description: Day-2 action. Give an existing PostgreSQL user read-only or owner access to a database.

inputs:
  - id: username
    type: STRING
    displayName: PostgreSQL user
  - id: access
    type: SELECT
    displayName: Access
    values:
      - readonly
      - owner
    defaults: readonly

tasks:
  - id: grant
    type: io.kestra.plugin.ansible.cli.AnsibleCLI
    pythonDependencies:
      - psycopg2-binary
    galaxyDependencies:
      - community.postgresql
    env:
      PGHOST: pg.platform.internal
      PGUSER: kestra_admin
      PGPASSWORD: "{{ secret('PG_ADMIN_PASSWORD') }}"
      PGDATABASE: postgres
    inputFiles:
      playbook.yml: |
        - hosts: localhost
          connection: local
          gather_facts: false
          tasks:
            - name: Add {{ inputs.username }} to {{ labels.system.assetId }}_{{ inputs.access }}
              community.postgresql.postgresql_membership:
                groups:
                  - "{{ labels.system.assetId }}_{{ inputs.access }}"
                target_roles:
                  - "{{ inputs.username }}"
                state: present
    commands:
      - ansible-playbook playbook.yml
```

How it works:

- **The inputs** become the action's form. The flow doesn't take the database as an input: Kestra labels the execution with the asset it runs on, and the playbook reads it as `labels.system.assetId`.
- **`pythonDependencies`** and **`galaxyDependencies`** install the PostgreSQL driver and the `community.postgresql` collection before the playbook runs. `AnsibleCLI` caches them, so later runs don't download them again.
- **The `PG*` variables** in `env` tell the PostgreSQL driver where and how to connect, so the playbook doesn't hold any connection details.
- **The playbook** runs inside the task's container, with `connection: local`, because the target is a database server, not a host to log in to. Kestra renders `{{ }}` expressions before Ansible reads the file, so the playbook receives the final role and user names.

Each task of the playbook becomes a task run in the execution, with its result: for example `localhost | Add alice to orders_dev_readonly`.

## Run the action

1. Open **Deployments** and select `orders_dev`.
2. On the **Actions** card, click **Open actions**. **Reconcile drift** is disabled, and the dialog shows why: its `when` condition needs `metadata.drift` to be `detected`.

   ![The Actions dialog of the orders_dev deployment, with Grant access and Decommission available and Reconcile drift disabled because metadata.drift must equal detected](./infra-actions-dialog.png)

3. Select **Grant access**, enter `alice` as the PostgreSQL user, keep `readonly`, and click **Execute**.

The execution succeeds, and `alice` is now a member of `orders_dev_readonly`. The execution appears on the deployment's **Executions** tab, labeled `system.from: asset` and `system.assetId: orders_dev`. It doesn't appear in **Requests**, which lists only catalog requests.

To run the same action from a script, call the asset actions API with the flow and its inputs:

```bash
curl -X POST "https://kestra.example.com/api/v1/<tenant>/assets/orders_dev/actions/run" \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"namespace": "platform.catalog", "flowId": "grant_database_access", "inputs": {"username": "alice", "access": "readonly"}}'
```

The response holds the `executionId`. To run an action, you need the `ASSET` `UPDATE` permission on the deployment's namespace and the `FLOW` `EXECUTE` permission on the flow's namespace. See [Run a day-2 action](../../03.deployments/index.md#run-a-day-2-action).

## Use your own tools

**Configure hosts over SSH.** For a VM, add an inventory file with the VM's address to `inputFiles` instead of using `connection: local`. Read the address from the asset with the [`asset()` function](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#asset-pebble-function). Store the SSH key as a secret, write it to a file in `inputFiles`, and pass it with `--private-key`.

**Run playbooks you keep in Git.** Clone the repository with the [Git `Clone`](/plugins/plugin-git) task in a [`WorkingDirectory`](/plugins/core/flow/io.kestra.plugin.core.flow.workingdirectory), or store the playbooks as [namespace files](../../../06.concepts/02.namespace-files/index.md), and run `ansible-playbook` on the file. See [Ansible](../../../15.how-to-guides/ansible/index.md) for more examples.

**Act through a provider's API instead.** Other day-2 actions map to plugin tasks, for example resize a VM with the [VMware](/plugins/plugin-ee-vmware) `vcenter.UpdateVm` task, take a snapshot with the [Proxmox](/plugins/plugin-proxmox) `snapshot.Create` task, or grow a volume with the [NetApp ONTAP](/plugins/plugin-ee-netapp) `ontap.volumes.Resize` task.

**Ask before a disruptive action.** Add an [`Approval`](../../../05.workflow-components/23.approvals/index.md) task before the playbook, so the platform team confirms a change such as a restart.

## Next steps

- [Detect and fix drift with OpenTofu](../03.detect-and-fix-drift/index.md): the **Reconcile drift** action.
- [Asset actions](../../../07.enterprise/02.governance/01.assets/01.declare-assets/index.md#asset-actions): every operator for `when` conditions.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092), plugin-ansible with cytopia/ansible:latest-tools: Grant access run through POST /assets/orders_dev/actions/run returned {executionId, assetId}; task run 'localhost | Add alice to orders_dev_readonly' succeeded and alice became a member of orders_dev_readonly; dependency cache saved. labels['system.assetId'] fails: labels are a nested map. The Actions dialog screenshot shows Reconcile drift disabled with its condition. The test added a Docker task runner with the compose network. -->
