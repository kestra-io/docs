---
title: "Flow Dependencies in Kestra: See How Flows Connect"
h1: See How Your Flows Depend on Each Other
description: Kestra maps the links between flows from subflows, Flow triggers, and subflow() inputs. Use the dependency graph to check the impact of a change, trace a failure, and audit links between teams.
sidebarTitle: Flow Dependencies
icon: /src/contents/docs/icons/concepts.svg
editions: ["OSS", "EE", "Cloud"]
---

Kestra builds a dependency graph of your flows from their YAML, so you can see which flows a change affects before you make it.

You don't declare dependencies or keep a separate catalog up to date. Each time you save or delete a flow, Kestra reads its source, finds the flows it calls or reacts to, and updates the graph in the background.

## What creates a dependency

Kestra links two flows when one of them refers to the other in one of three ways. Each arrow points from the flow that calls or triggers the other flow to the flow that runs as a result.

| Link | Written in | Arrow |
|---|---|---|
| [Subflow](../../05.workflow-components/10.subflows/index.md) | A `Subflow` task in the parent flow, with the `namespace` and `flowId` of the child flow | Parent flow → subflow |
| [Flow trigger](../../05.workflow-components/07.triggers/02.flow-trigger/index.md) | A `Flow` trigger in the downstream flow, with the upstream flow in `dependsOn` | Upstream flow → triggered flow |
| [`subflow()` function](../../15.how-to-guides/dynamic-inputs/index.md) | The `expression` of a `SELECT` or `MULTISELECT` input that calls `subflow()` with `namespace` and `id` | Flow with the input → flow that fills the dropdown |

In the following flows, `extract_orders` triggers `load_orders`, which calls `notify` as a subflow:

```yaml
id: extract_orders
namespace: company.sales

tasks:
  - id: extract
    type: io.kestra.plugin.core.log.Log
    message: Extracting today's orders
```

```yaml
id: load_orders
namespace: company.sales

tasks:
  - id: load
    type: io.kestra.plugin.core.log.Log
    message: Loading orders into the warehouse

  - id: notify
    type: io.kestra.plugin.core.flow.Subflow
    namespace: company.shared
    flowId: notify

triggers:
  - id: after_extract
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - namespace: company.sales
        flowId: extract_orders
        states: [SUCCESS]
```

The third kind of link comes from an input. Here, `regional_report` fills its dropdown with the outputs of the `list_regions` flow, so the graph links `regional_report` to `list_regions`:

```yaml
id: regional_report
namespace: company.marketing

inputs:
  - id: region
    type: SELECT
    expression: "{{ subflow(namespace='company.finance', id='list_regions').outputs.regions }}"

tasks:
  - id: report
    type: io.kestra.plugin.core.log.Log
    message: "Building the report for {{ inputs.region }}"
```

Kestra finds each link by reading the values written in the flow. A `Subflow` task can set `namespace: "{{ flow.namespace }}"` to call a flow in its own namespace, and the link still appears. A `Subflow` task whose `namespace` or `flowId` comes from an input or any other expression has no fixed target, so it doesn't appear in the graph. The same applies to a `subflow()` call whose `namespace` or `id` is computed.

:::alert{type="info"}
In the Enterprise Edition, a link appears only when [Allowed Namespaces](../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces) permit it. If the child flow's namespace doesn't allow calls from the parent's namespace, the subflow can't run and the graph doesn't show the link.
:::

Data assets have their own lineage graph, which shows the tables and files that flows read and write. See [Explore the dependencies graph](../../07.enterprise/02.governance/01.assets/03.manage-assets/index.md#explore-the-dependencies-graph) (Enterprise Edition).

## Where to see the graph

The graph appears on the **Dependencies** tab of three pages. Each view shows the flows as nodes, with a table of the same flows next to it. You can search the table, filter it by namespace, zoom and fit the graph, and export it as an image.

| View | What it shows |
|---|---|
| **Flow** page | Every flow upstream and downstream of the flow, following the links through the whole chain |
| **Namespace** page | The links that start from a flow in the namespace or one of its child namespaces, and the namespace's flows that have no links |
| **Execution** page | The flow's dependencies, colored by the state of the executions in the same chain. The colors update while those executions run. |

On the **Dependencies** tab of `load_orders`, the graph shows the whole chain around it, across the `company.sales`, `company.finance`, `company.marketing`, and `company.shared` namespaces:

![Dependencies tab of the load_orders flow, showing the flows upstream and downstream of it across four namespaces](./flow-dependencies-flow.png)

The execution view follows the executions that share the `system.correlationId` label with the execution you opened, so it shows the executions that this execution started, such as subflows and triggered flows. See [System labels](../system-labels/index.md). Here, an execution of `extract_orders` started the whole chain, and the `forecast` flow failed:

![Dependencies tab of an extract_orders execution, with each flow colored by the state of its execution and the failed forecast flow in red](./flow-dependencies-execution.png)

## Use the graph for governance

The graph shows how work moves between flows, namespaces, and teams. Use it to:

- **Check the impact of a change.** Before you change a flow's outputs, rename it, or delete it, open its **Dependencies** tab to see every flow that calls it or is triggered by it.
- **Trace a failure.** When an execution fails, the execution view shows which executions in the same chain stopped, and which flows downstream never started.
- **Audit links between teams.** On a namespace's **Dependencies** tab, find the flows that call or react to flows owned by other teams, and check them against your [Allowed Namespaces](../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces) rules.
- **Find unused flows.** A flow with no links and no recent executions is a candidate for cleanup.

## Permissions

In the Enterprise Edition, the views follow [RBAC](../../07.enterprise/03.auth/rbac/index.md), so users only see the names of flows in namespaces they can access:

- The flow view needs the `FLOW` `VIEW` permission on the flow's namespace. Flows in other namespaces still appear, so you can see that a link exists, but without their namespace or ID.
- The execution view also needs the `EXECUTION` `VIEW` and `FOLLOW` permissions. Only the flows in namespaces where you can view executions show a state. The other flows stay as unlabeled nodes.

## Read the graph with the API or kestractl

The same graph is available from the API:

| Endpoint | Returns |
|---|---|
| `GET /api/v1/{tenant}/flows/{namespace}/{id}/dependencies` | The flow's dependencies. Set `expandAll=true` to follow the links through the whole chain, and `destinationOnly=true` to return only the links that end at the flow, which are the flows upstream of it. |
| `GET /api/v1/{tenant}/namespaces/{namespace}/dependencies` | The dependencies of the namespace and its child namespaces |

See the [API reference](../../api-reference/index.mdx) for the response format.

With [`kestractl`](../../kestra-cli/kestractl/index.md), print the same graphs from the command line:

```bash
kestractl flows dependencies company.sales load_orders --expand-all
kestractl flows namespace-dependencies company.sales
```
