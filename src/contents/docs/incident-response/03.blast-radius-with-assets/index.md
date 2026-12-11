---
title: "Find and Contain an Incident's Blast Radius with Kestra Assets"
h1: Find and Contain the Blast Radius of an Incident with Assets
sidebarTitle: Blast Radius with Assets
icon: /src/contents/docs/icons/admin.svg
stage: Advanced
topics:
  - Kestra Concepts
  - DevOps
editions: ["EE", "Cloud"]
description: From the asset at the center of an incident, walk asset lineage to every downstream table, lock them so no flow writes bad data, and open a Case that lists their owners and the flows that read them.
---

From the asset at the center of an incident, find everything downstream of it, stop other flows from writing to those assets, and open a Case that lists who to tell.

When a source table receives bad data, or the database behind it is restored from a backup, the damage spreads to every table built from it and every flow that reads those tables. Kestra records this lineage as [asset relations](../../07.enterprise/02.governance/01.assets/03.manage-assets/index.md#relations) each time a task reads and writes assets. The flow in this guide uses that lineage to:

1. Walk downstream from the affected asset and collect the downstream assets, their owners, and the flows that read them.
2. [Lock](../../07.enterprise/02.governance/01.assets/03.manage-assets/index.md#lock-an-asset) each downstream asset for two hours, so the tasks that write it stop while you investigate.
3. Open a [Case](../../07.enterprise/02.governance/cases/index.md) with every affected asset linked, the owners to notify, and the flows to check.

## Prerequisites

- Assets and Cases, available in the Enterprise Edition.
- Flows that declare the assets they read and write, so Kestra has lineage to follow. See [Declare assets](../../07.enterprise/02.governance/01.assets/01.declare-assets/index.md). Lineage comes from executions: a flow appears once it has run.
- A [service account](../../07.enterprise/03.auth/service-accounts/index.md) with `VIEW` on `ASSET`, and an API token for it stored as the secret `KESTRA_API_TOKEN`. The script reads asset relations through the [Assets API](../../07.enterprise/02.governance/01.assets/03.manage-assets/index.md#automate-with-the-api).
- Workers that can run Docker containers for the Python script, and reach `kestra.url` from inside them.
- The `Acquire` and `CreateCase` tasks call the Kestra API with the authentication configured for SDK tasks. If that isn't set up, set their `kestraUrl` and `auth` properties. They need `LOCK` on `ASSET` and the rights to create Cases. See [Connection properties for API-based tasks](../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#connection-properties-for-api-based-tasks).

## The example lineage

In this guide, `orders_pipeline` loads the `orders_db.public.orders` source table into `warehouse.raw.orders`, owned by `group:data-platform`, then builds `warehouse.mart.revenue`, owned by `group:finance`. `refresh_revenue_dashboard` reads the mart. Each task declares its assets:

```yaml
- id: load_raw
  type: io.kestra.plugin.jdbc.postgresql.Query
  # ...
  assets:
    assetFailureBehavior: FAIL
    inputs:
      - id: orders_db.public.orders
    outputs:
      - id: warehouse.raw.orders
        type: io.kestra.plugin.ee.assets.Table
        owner: group:data-platform
```

After one run of each flow, `orders_db.public.orders` is upstream of `warehouse.raw.orders`, which is upstream of `warehouse.mart.revenue`.

## Create the blast radius flow

```yaml
id: assess_blast_radius
namespace: company.ops

inputs:
  - id: asset
    type: ASSET
    displayName: Affected asset

tasks:
  - id: map_impact
    type: io.kestra.plugin.scripts.python.Script
    dependencies:
      - kestra
    env:
      KESTRA_API: "{{ kestra.url }}/api/v1/{{ flow.tenantId }}"
      KESTRA_AUTH: "Bearer {{ secret('KESTRA_API_TOKEN') }}"
      ASSET_ID: "{{ inputs.asset }}"
    script: |
      import json, os, urllib.parse, urllib.request
      from collections import deque
      from kestra import Kestra

      api, auth = os.environ["KESTRA_API"], os.environ["KESTRA_AUTH"]

      def get(path):
          request = urllib.request.Request(api + path, headers={"Authorization": auth})
          with urllib.request.urlopen(request) as response:
              return json.load(response)

      def targets(asset_id, kind):
          found, after = [], None
          while True:
              query = {"kind": kind, "direction": "OUTBOUND", "size": 100}
              if after:
                  query["after"] = after
              page = get(f"/assets/{urllib.parse.quote(asset_id)}/relations?{urllib.parse.urlencode(query)}")
              found += [result["relation"]["target"] for result in page["results"]]
              after = page.get("nextCursor")
              if not after:
                  return found

      start = os.environ["ASSET_ID"]
      seen, queue = {start}, deque([start])
      downstream, owners, flows = [], set(), set()
      while queue:
          current = queue.popleft()
          for flow in targets(current, "CONSUMED_BY"):
              flows.add(f"{flow['namespace']}.{flow['id']}")
          for target in targets(current, "UPSTREAM_OF"):
              if target["id"] not in seen:
                  seen.add(target["id"])
                  queue.append(target["id"])
                  downstream.append(target["id"])
                  owner = get(f"/assets/{urllib.parse.quote(target['id'])}").get("owner")
                  if owner:
                      owners.add(owner)

      Kestra.outputs({"downstream": downstream, "owners": sorted(owners), "flows": sorted(flows)})

  - id: lock_downstream
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ outputs.map_impact.vars.downstream }}"
    tasks:
      - id: lock
        type: io.kestra.plugin.kestra.ee.locks.Acquire
        assetId: "{{ item.value }}"
        ttl: PT2H

  - id: open_case
    type: io.kestra.plugin.kestra.ee.cases.CreateCase
    title: "Incident on {{ inputs.asset }}"
    severity: HIGH
    assetIds: "{{ [inputs.asset] | merge(outputs.map_impact.vars.downstream) }}"
    caseDescription: |
      **Downstream assets, locked for 2 hours:** {{ outputs.map_impact.vars.downstream | join(', ') }}

      **Owners to notify:** {{ outputs.map_impact.vars.owners | join(', ') }}

      **Flows that read these assets:** {{ outputs.map_impact.vars.flows | join(', ') }}

outputs:
  - id: case
    type: STRING
    value: "{{ outputs.open_case.url }}"
  - id: locked_assets
    type: STRING
    value: "{{ outputs.map_impact.vars.downstream | join(', ') }}"
  - id: owners
    type: STRING
    value: "{{ outputs.map_impact.vars.owners | join(', ') }}"
  - id: reading_flows
    type: STRING
    value: "{{ outputs.map_impact.vars.flows | join(', ') }}"
```

How it works:

- **The `asset` input** is an [`ASSET` input](../../05.workflow-components/05.inputs/index.md#asset-inputs), so the Execute dialog offers a searchable list of the assets you can view.
- **`map_impact`** follows the asset's outbound `UPSTREAM_OF` relations, one level at a time, until it has every downstream asset. For each asset it reaches, it also collects the flows that read it, from its `CONSUMED_BY` relations, and reads the asset's `owner`. The Assets API returns one level of relations per call, which is why the walk runs in a script.
- **`lock_downstream`** locks each downstream asset with [`Acquire`](../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#acquire-and-release) for two hours. The affected asset itself isn't locked, so you can still repair it.
- **`open_case`** links every affected asset to the Case and writes the owners and flows in its description.
- **The flow `outputs`** keep the Case link, the locked assets, the owners, and the reading flows on the execution, for the App in [Start containment from an App](#start-containment-from-an-app).

## Run it

Execute the flow and pick `orders_db.public.orders`. The script finds `warehouse.raw.orders` and `warehouse.mart.revenue`, the owners `group:data-platform` and `group:finance`, and the flows `orders_pipeline` and `refresh_revenue_dashboard`. The Case lists them and links the three assets:

![The Incident on orders_db.public.orders Case, with the locked downstream assets, owners, and reading flows in its description, and three linked assets](./ir-blast-radius-case.png)

A lock protects Kestra's record of the asset. What it does to a task that writes the asset depends on the task's `assetFailureBehavior`:

- With `FAIL`, as in the example lineage, the task doesn't run while another owner holds the lock, so it can't change the table. Run `orders_pipeline` again: `load_raw` fails with `The task was not run because another owner locked the assets it writes`. Set `FAIL` on every task that writes an asset you want to protect during an incident, as in [Fail early to prevent incidents](../04.fail-early/index.md).
- With the default `WARN`, the task still runs, so its query can change the table. Only the asset record isn't updated, and the task ends in `WARNING` with a log line saying the asset is already locked for writing.

Once the source is repaired, release the locks so the pipelines can write again: unlock the assets from their detail page or with `DELETE /api/v1/{tenant}/assets/{id}/lock`, or let the two hours run out.

## Start containment from an App

During an incident, the person who has to contain it, such as an incident commander or an on-call engineer, may not use Kestra every day. An [App](../../07.enterprise/04.scalability/apps/index.md) gives them a single form: pick the asset and click **Contain**. Create this App in `company.ops`:

```yaml
id: contain-incident
namespace: company.ops
type: io.kestra.plugin.ee.apps.Execution
flowId: assess_blast_radius
displayName: Contain an incident
description: Pick the asset at the center of an incident. Kestra locks everything downstream of it and opens a Case with the owners to notify.
access:
  type: PRIVATE

layout:
  - on: OPEN
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: "## Contain an incident\nPick the asset that received bad data or is being restored. Everything downstream of it is locked for two hours."
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionForm
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionButton
        text: Contain

  - on: CREATED
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Loading
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: RUNNING
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: Finding the downstream assets and locking them.
      - type: io.kestra.plugin.ee.apps.core.blocks.Loading
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: SUCCESS
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: SUCCESS
        content: The downstream assets are locked for two hours, and a Case is open. Notify the owners below.
      - type: io.kestra.plugin.ee.apps.execution.blocks.Outputs

  - on: FAILURE
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: ERROR
        content: Containment failed. Check the errors below, or contact the platform team.
      - type: io.kestra.plugin.ee.apps.execution.blocks.Logs
        filter:
          logLevel: ERROR
```

Each layout matches a stage of the execution:

- **`OPEN`** shows the `asset` input, so the form offers the same searchable list of assets as the **Execute** dialog.
- **`CREATED` and `RUNNING`** show progress while the flow walks the lineage and takes the locks. `AutoRefresh` switches the page when the stage changes.
- **`SUCCESS`** shows the flow's outputs. The Case link appears as an **Open** button, next to the owners to notify and the assets that are now locked.
- **`FAILURE`** shows only the error logs, so the responder sees what went wrong without the debug output.

Open the App from **Apps**, pick `orders_db.public.orders`, and click **Contain**. Once the flow ends, the App shows the result:

![The Contain an incident App after a run: a success message, the owners group:data-platform and group:finance, the reading flows, an Open button for the Case, and the locked assets warehouse.raw.orders and warehouse.mart.revenue](./ir-contain-incident-app.png)

The `Assets` App block lists only the assets an execution declares in `assets.outputs`. This flow locks and links assets instead of declaring them, so the App shows them from the flow outputs.

## Use your own tools

**Notify the owners.** Map each `owner` to the channel or on-call schedule of that team. For example, loop over `outputs.map_impact.vars.owners` and send a [Slack](/plugins/plugin-slack) message or a page per owner, as in [Open a Case and page on-call when a flow fails](../02.page-on-flow-failures/index.md).

**Start from an alert instead of the Execute dialog.** Call this flow as a [subflow](../../05.workflow-components/10.subflows/index.md) from a responder flow, such as the one in [Respond to a Prometheus alert](../01.respond-to-prometheus-alerts/index.md), and pass the affected asset's ID. A data quality tool that reports a failing table can start it the same way, through a [Webhook trigger](../../05.workflow-components/07.triggers/03.webhook-trigger/index.md).

**Pause the flows that read the data.** The script returns the reading flows in `outputs.map_impact.vars.flows`. In the Enterprise Edition, a [Kill Switch](../../07.enterprise/05.instance/kill-switch/index.md) scoped to those flows kills or cancels their executions until you disable it.

## Next steps

- [Relations](../../07.enterprise/02.governance/01.assets/03.manage-assets/index.md#relations): how Kestra records lineage between assets and flows.
- [Prevent concurrent changes to a resource](../../15.how-to-guides/asset-locks/index.md): use locks during maintenance.
- [Detect and refresh stale data](../../15.how-to-guides/asset-freshness/index.md): alert when an asset stops being updated.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092): orders_pipeline (Log tasks with the assets block above) and refresh_revenue_dashboard created the lineage; assess_blast_radius on orders_db.public.orders returned downstream [warehouse.raw.orders, warehouse.mart.revenue], owners [group:data-platform, group:finance], flows [orders_pipeline, refresh_revenue_dashboard]; both downstream assets got EXECUTION locks for PT2H; the Case linked 3 assets. A rerun of orders_pipeline (default WARN, Log tasks) ended in WARNING with "asset is already locked until … for writing"; with assetFailureBehavior FAIL the task doesn't run (verified in the fail-early test). WARN still runs the task body, so the lock alone does not stop a real query. DELETE /assets/{id}/lock unlocked them. The test used an internal API URL, basic auth, and a Docker networkMode so the script container could reach Kestra, and a test-only Policy for kestraUrl/auth on Acquire and CreateCase. /relations and /dependencies both return one level per call. App re-verified 2026-12-11: the contain-incident App picked orders_db.public.orders from the ASSET input, the run succeeded, and the SUCCESS layout showed the four flow outputs, with the Case URL rendered as an Open button. The FAILURE layout wasn't exercised. Task outputs aren't available in App block content, hence the flow outputs. -->
