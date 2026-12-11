---
title: "Detect and Fix Infrastructure Drift with OpenTofu in Kestra Infra"
h1: Detect and Fix Drift with OpenTofu
description: Run a nightly OpenTofu plan for every database deployment in Kestra Infra, open a Case with the plan when the live resource drifted, and let the owners reconcile it from the deployment's page.
sidebarTitle: Detect and Fix Drift
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Advanced
topics:
  - Integrations
  - DevOps
---

Compare every deployment with its OpenTofu configuration each night, open a Case when someone changed a resource by hand, and fix it from the deployment's page.

Drift happens when a resource changes outside the flow that manages it, for example when someone raises a database's connection limit during an incident and doesn't change it back. Two flows handle it:

1. `detect_database_drift` runs `tofu plan` for every active database deployment. When the plan isn't empty, it opens a [Case](../../../07.enterprise/02.governance/cases/index.md) with the plan and flags the deployment.
2. `reconcile_drift` runs `tofu apply` on a flagged deployment. It's the **Reconcile drift** action from [Provision a database from the Catalog with OpenTofu](../01.provision-from-the-catalog/index.md), available only while the deployment is flagged.

## Prerequisites

- The deployments and the setup from [Provision a database from the Catalog with OpenTofu](../01.provision-from-the-catalog/index.md).
- Cases, available in the Enterprise Edition.
- The `CreateCase` task calls the Kestra API with the authentication configured for SDK tasks. If `kestra.url` isn't reachable from your workers, or no SDK authentication is configured, set its `kestraUrl` and `auth` properties. See [Connection properties for API-based tasks](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#connection-properties-for-api-based-tasks).

## Detect drift every night

````yaml
id: detect_database_drift
namespace: platform.catalog
description: Compare every active database deployment with its OpenTofu configuration, and open a Case when they differ.

tasks:
  - id: each_database
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ assets(type='io.kestra.plugin.ee.assets.Deployment', namespace='platform.catalog', metadata={'provisioner': 'opentofu', 'system.status': 'active'}) | jq('[.[].id]') | first }}"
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
          TF_VAR_name: "{{ item.value }}"
        commands:
          - cd opentofu/postgres-database
          - tofu init -input=false -no-color
          - tofu workspace select {{ item.value }}
          - tofu plan -input=false -no-color -detailed-exitcode -out=drift.tfplan && code=0 || code=$?
          - test "$code" -ne 1
          - tofu show -no-color drift.tfplan > plan.txt
          - echo "::{\"outputs\":{\"exitCode\":$code}}::"
        outputFiles:
          - opentofu/postgres-database/plan.txt

      - id: if_drifted
        type: io.kestra.plugin.core.flow.If
        condition: "{{ outputs.plan.vars.exitCode == 2 }}"
        then:
          - id: open_case
            type: io.kestra.plugin.kestra.ee.cases.CreateCase
            title: "Drift on {{ item.value }}"
            severity: MEDIUM
            deduplicationKey: "drift.{{ item.value }}"
            linkMatchingExecutions: true
            assetIds:
              - "{{ item.value }}"
            caseDescription: |
              The live database no longer matches its OpenTofu configuration.
              Review the plan, then run **Reconcile drift** from the deployment's page,
              or update the configuration to keep the change.

              ```
              {{ read(outputs.plan.outputFiles['opentofu/postgres-database/plan.txt']) }}
              ```

          - id: flag_deployment
            type: io.kestra.plugin.core.log.Log
            message: "{{ item.value }} drifted: {{ outputs.open_case.url }}"
            assets:
              outputs:
                - id: "{{ item.value }}"
                  metadata:
                    drift: detected

triggers:
  - id: nightly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 5 * * *"
````

How it works:

- **The [`assets()` function](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#assets-pebble-function)** lists the deployments in `platform.catalog` that this module provisioned and that are still `active`, so destroyed deployments are skipped. The `jq` filter keeps only their IDs, and the [`Loop`](../../../05.workflow-components/01.tasks/00.flowable-tasks/index.md#loop) task runs once per ID, available as `item.value`.
- **`-detailed-exitcode`** makes `tofu plan` exit with `0` when the database matches its configuration, `2` when it doesn't, and `1` on an error. The commands keep the code instead of failing the task, fail only on `1`, and send the code to Kestra as the `exitCode` output. `tofu show` writes the readable plan to `plan.txt`.
- **`if_drifted`** runs only when the exit code is `2`:
  - `open_case` opens a Case linked to the deployment, with the plan in its description. Its `deduplicationKey` is per deployment, so a drift that lasts several nights stays one Case, and each night's execution is linked to it.
  - `flag_deployment` sets `drift: detected` in the deployment's metadata. A declaration with only `metadata` keeps the deployment's type, status, owner, and lease. The flag enables the **Reconcile drift** action.

## Test it

Change the database outside OpenTofu, for example in `psql`:

```sql
ALTER DATABASE orders_dev CONNECTION LIMIT 500;
```

Execute `detect_database_drift`. The Case **Drift on orders_dev** opens, with the plan that would set the limit back to `50`:

![The Drift on orders_dev Case, with severity Medium, status Open, and a description that holds the OpenTofu plan changing connection_limit from 500 to 50](./infra-drift-case.png)

The deployment's `drift` metadata is now `detected`, and **Reconcile drift** is available in its **Actions**. A deployment without drift gets no Case and keeps `drift: none`.

## Fix the drift

```yaml
id: reconcile_drift
namespace: platform.catalog
description: Day-2 action. Apply the OpenTofu configuration to undo drift on a database.

tasks:
  - id: apply
    type: io.kestra.plugin.opentofu.cli.OpenTofuCLI
    containerImage: ghcr.io/opentofu/opentofu:1.10
    namespaceFiles:
      enabled: true
      include:
        - opentofu/postgres-database/**
    env:
      PG_CONN_STR: "{{ secret('TF_STATE_CONN') }}"
      TF_VAR_admin_password: "{{ secret('PG_ADMIN_PASSWORD') }}"
      TF_VAR_name: "{{ labels.system.assetId }}"
    commands:
      - cd opentofu/postgres-database
      - tofu init -input=false -no-color
      - tofu workspace select {{ labels.system.assetId }}
      - tofu apply -input=false -no-color -auto-approve
    assets:
      outputs:
        - id: "{{ labels.system.assetId }}"
          metadata:
            drift: none
```

On the deployment's page, click **Open actions**, select **Reconcile drift**, and click **Execute**. OpenTofu sets the connection limit back to `50`, and the deployment's `drift` metadata returns to `none`, which disables the action again. Resolve the Case once you've checked the result.

To keep the change instead, update the configuration so it matches the database, for example `connection_limit = 500`. The next night's plan is empty. Set `drift` back to `none` on the deployment's page, then resolve the Case.

## Use your own tools

**Check drift with Terraform or Terragrunt.** `terraform plan -detailed-exitcode` uses the same exit codes. Replace the task type and the `tofu` commands, as in [Provision a database from the Catalog with OpenTofu](../01.provision-from-the-catalog/index.md#use-your-own-tools).

**Check configuration drift on hosts.** For hosts that Ansible configures, run the playbook on a schedule and treat a task that reports a change as drift. Set `checkMode: true` and `diff: true` on `AnsibleCLI` to report the change without making it. See [Detect Ansible config drift](../../../15.how-to-guides/ansible-config-drift/index.md).

**Start from Spacelift.** If Spacelift runs your stacks, the [Spacelift](/plugins/plugin-spacelift) `stacks.Trigger` starts a flow when one of a stack's runs reaches a state you choose, so the flow can open the Case.

**Open a ticket too.** Add a [ServiceNow](/plugins/plugin-servicenow) or [Jira](/plugins/plugin-jira) task after `open_case`, and record the ticket on the Case with the `SetTicket` task.

## Next steps

- [Decommission a deployment when its lease expires](../04.decommission-on-lease-expiry/index.md): destroy the database at the end of its lease.
- [Cases](../../../07.enterprise/02.governance/cases/index.md): assign the Case and set its SLA.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092): ALTER DATABASE orders_dev CONNECTION LIMIT 500, then detect_database_drift opened one Case 'Drift on orders_dev' with the tofu show plan (500 -> 50), set drift: detected (type, status, owner, ttl kept), and enabled Reconcile drift; two more runs linked to the same open Case (3 linked executions); reports_tmp without drift got no Case. reconcile_drift (action) set the limit back to 50 and drift: none. The test added a Docker task runner with the compose network, and kestraUrl/auth on CreateCase because kestra.url was a host port. -->
