---
title: "Detect and Fix Infrastructure Drift in Kestra Infra"
h1: Detect and Fix Drift
description: Check a Kestra Infra deployment for changes made outside its code with a scheduled drift check flow, and have the platform team revert the drift or keep it.
sidebarTitle: Detect and Fix Drift
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
stage: Advanced
topics:
  - Integrations
  - DevOps
---

<!-- DRAFT for Governed Provisioning, rewritten 2026-12-28 against what is merged on develop. A drift check is a flow whose Deploy task has mode: DRIFT_CHECK; there is no Check now button, drift schedule, or operations API (kestra-ee#13383 and plugin-kestra#248 closed unmerged). TODO(runtime test) on a develop image with the plugins. -->

Check a deployment for changes made outside its code, on a schedule or from its page, and let the platform team revert them or keep them.

A drift check is a flow that runs the same `Deploy` task as the provisioning flow, with `mode: DRIFT_CHECK`. `Deploy` plans with the variables that the deployment's last apply recorded, against the real infrastructure:

- **In sync:** nothing to review, nothing applied.
- **Drift found:** it opens an approval Case with the plan, which lists what changed outside the code. The reviewer chooses **Revert the drift** or **Keep the drift**.

## Prerequisites

- The `orders-web` deployment from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md). Its `Deploy` task offers a **Check for drift** action that runs the flow in this guide.

## Create the drift check flow

```yaml
id: check_web_pool_drift
namespace: platform.catalog
description: Check a server pool for changes made outside its code.

inputs:
  - id: pool
    type: STRING
    displayName: Pool
    required: false
    description: The pool to check, when the flow doesn't run from a deployment's page.

variables:
  pool: "{{ labels.system.assetId ??? inputs.pool }}"

tasks:
  - id: deploy
    type: io.kestra.plugin.ee.opentofu.Deploy
    mode: DRIFT_CHECK
    directory: opentofu/web-pool
    namespaceFiles:
      enabled: true
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
      volumes:
        - /var/run/docker.sock:/var/run/docker.sock
    variables:
      ssh_public_key: "{{ secret('WEB_POOL_SSH_PUBLIC_KEY') }}"
    title: "Drift found on {{ render(vars.pool) }}"
    assignment:
      groups:
        - platform
    timeout: P7D
    deployment:
      id: "{{ render(vars.pool) }}"

triggers:
  - id: nightly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 6 * * *"
    timezone: Europe/Paris
    inputs:
      pool: orders-web
```

<!-- TODO(runtime test): the whole flow; `???` falling through to inputs.pool when no system.assetId label is set; whether the drift check needs resourceMappings to keep the host metadata; Schedule inputs. -->

How it works:

- **`mode: DRIFT_CHECK`** plans against what the last apply recorded, instead of applying a change of the code. A drift check of a deployment that was never applied fails.
- **`variables`** sets only `ssh_public_key`. `Deploy` reuses the `name` and `servers` that the last apply recorded. It doesn't reuse a variable recorded from a secret, since the deployment stores it masked, so set those on the task again.
- **`taskRunner`** mounts the Docker socket, as in the provisioning flow.
- **`deployment.id`** names the deployment to check. Run from the deployment's page, the execution carries the deployment in its `system.assetId` label. Run by the schedule, it takes the `pool` input.
- **`title`**, **`assignment`**, and **`timeout`** describe the review, as in the provisioning flow.
- **The `Schedule` trigger** checks `orders-web` every morning at 6:00, Paris time.

If another run holds the deployment's lock, for example an apply waiting for its review, the drift check is cancelled instead of waiting.

## Check a deployment now

1. Open **Deployments** and select `orders-web`.
2. On the **Actions** card, click **Open actions**, select **Check for drift**, and click **Execute**.

The execution appears on the deployment's **Executions** tab.

## Test it

Change a server outside OpenTofu. For example, stop one container:

```bash
docker stop orders-web-2
```

Then run **Check for drift**. The plan finds the stopped container, and the request waits for review.

<!-- TODO(runtime test): confirm a stopped docker_container shows as drift (must_run defaults to true in the Docker provider), and the exact plan and drift card text. -->

## Review the drift

Open the approval Case. Its plan lists the resources **Changed outside the code**, next to what the code describes. Choose:

- **Revert the drift:** applies the code again, which puts the changed resources back as the code describes them. Any code change not applied yet is applied with it.
- **Keep the drift:** writes the values found into the state with a refresh-only plan, without changing the infrastructure. Later checks don't report the same drift again.

Kept drift stays different from the code. The next apply that would undo it lists it under **Reverts kept drift** and always waits for a review, even with `autoApprove`. To keep it for good, change the code to match, and deploy again.

Checks of the same flow share one open Case: a new check takes over the Case of the previous one, and the execution that waited on it is killed, so only the latest check can be decided.

<!-- TODO(runtime test): the execution state after Keep the drift (the earlier draft said WARN; not found in merged source). -->

## Read the drift card

The **Drift** card on the deployment's page shows the result of the last check for each tool. It's read-only: to check again, run the drift check flow.

| Status | Meaning |
|---|---|
| **In sync** | The last check found the deployment as its last apply left it. |
| **Drifted** | The last check found resources changed outside the code. Its review decides whether to revert the drift or to keep it. |
| **Drift reverted** | The code was applied again, which put the changed resources back as it describes. |
| **Drift kept** | Nothing changed in the infrastructure. The next deployment undoes the change unless you add it to the code. |

The card also lists the resources **Changed outside the code**, when the check ran or was decided and by whom, and links to the drift check execution and to the execution that decided. Before any check, it tells you to set the task's mode to `DRIFT_CHECK` and run it.

<!-- TODO(screenshot): the Drift card of orders-web after a check. -->

## Check a configuration for drift

The `Configure` task from [Configure the servers with Ansible](../02.day-2-actions-with-ansible/index.md) also takes `mode: DRIFT_CHECK`. It runs the playbook in check mode against what its last run applied. **Revert the drift** runs the playbook again on the hosts. **Keep the drift** changes nothing on the hosts and records the drift as kept, so later checks report it as kept, without a review, until the hosts change again or the playbook describes them. The **Drift** card lists the **Hosts not in sync**.

## At production scale

- **Many deployments.** Loop over the deployments of the catalog entry, for example with the [`assets()` function](../../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#assets-pebble-function) and a `ForEach` that starts the drift check flow as a subflow for each one.
- **Stagger the checks.** Spread the cron expressions over the night, since each check runs a full plan against your provider's API.
- **Notify the owners.** Add an `onWait` task to `Deploy`, or a flow with a [Flow trigger](../../../05.workflow-components/07.triggers/02.flow-trigger/index.md) on drift check executions, to post to Slack or open a ticket.

## Next steps

- [Decommission a deployment when its lease expires](../04.decommission-on-lease-expiry/index.md).
- [Deployments, leases, and day-2 actions](../../03.deployments/index.md).

<!-- Drafted 2026-12-14, rewritten 2026-12-28 against merged source: plugin-ee-opentofu main (Deploy second @Example, DRIFT_CHECK with a Schedule trigger), plugin-ee-deploy-lib main (AbstractChangeSetPlan.resolve: recorded parameters replayed in DRIFT_CHECK only, masked secrets skipped with a warning; drift check without a recorded deployment fails; AbstractDeploymentLock: DRIFT_CHECK cancelled instead of waiting; AbstractConfigure mode; AbstractReviewedTask REVERT_DRIFT/KEEP_DRIFT decisions; AutoApproval kept drift), kestra-ee develop (DeploymentDriftCard.vue, en.json deployment.drift.*, ApprovalCaseDeduplication same flow, decommission_resource.yaml system.assetId label on action runs). TODO(runtime test): every block; the assets() + ForEach suggestion; the onWait suggestion. -->
