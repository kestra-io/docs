---
title: Flows in the Kestra UI – Browse, Edit, Execute
h1: Manage and Edit Flows from the Kestra UI
description: Manage flows in the Kestra UI. Browse, edit, and execute workflows using the code editor, topology view, and version history tools.
sidebarTitle: Flows
docId: flowEditor
icon: /src/contents/docs/icons/ui.svg
---

The **Flows** page lists all flows in the instance. Click a flow ID to open it, or create a new flow from the top-right corner.

![Kestra User Interface Flows Page](./04-Flows.png)

A **Flow** page has tabs for Overview, Executions, Edit, Revisions, Triggers, Logs, Metrics, Dependencies, and more.

![Kestra User Interface Flow Page](./05-Flows-Flow.png)

## Filters

From the main Flows page, filter flows by namespace, scope, labels, or free text. Filters are key-based: comma-separated values are OR conditions, and space-separated values are AND conditions.

<div style="position: relative; padding-bottom: calc(54.828% + 41px); height: 0px; width: 100%;"><iframe src="https://demo.arcade.software/azAPQSNOo4z4I3CZcF9c?embed&embed_mobile=tab&embed_desktop=inline&show_copy_link=true" title="Flows Filters | Kestra" frameborder="0" loading="lazy" webkitallowfullscreen mozallowfullscreen allowfullscreen allow="clipboard-write; autoplay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; color-scheme: light;" ></iframe></div>

## Source search

**Source search** finds a value across your flows and replaces it in bulk, for example to find every flow that uses a plugin, a property, or a secret name, and rename it everywhere. Open it in one of these ways:

- On the Flows page, type in the search bar, then select **Search "<query>" in flow source** below it. If the list is filtered to a namespace, the search starts in that namespace.
- In **Jump to** (`Ctrl`+`K` or `Cmd`+`K`), type a value and select **Search "<query>" in flow source**.
- Select **Source search** in the actions menu (**⋮**) next to **Create** at the top of the Flows page, or go to `/ui/<tenant>/flows/search`.

Pick what to search under **Search in**:

- **Flows**: searches the flow source. Narrow it with a namespace and a **Flow section** (**All source**, **Tasks**, **Triggers**, or **Inputs**), and use the **Aa**, **ab**, and **.\*** toggles next to the search box to match case, match whole words, or use a regular expression.
- **Namespace files**: matches file paths only, not file content.
- **KV keys** and **Secret keys**: match key names only. Values are never searched or shown.

Results are grouped by flow, with a preview of each match. Select the **Show replace** button left of the search box to enter a replacement, then use **Replace** on a match, **Replace all in flow**, or **Replace all** for every selected match. Kestra shows a diff of the change and the number of matches and flows it will update, and applies it only when you confirm with **Replace all**. Replace applies to flows only; the other result types are search-only.

![Source search with a replacement entered, the selected matches in two flows, and the diff preview with its confirmation bar](./source-search-replace.png)

Some flows are excluded from a replace and are marked **Read-only**: flows synced from Git (with the `system.readOnly` label) and, in the Enterprise Edition, flows in namespaces where you don't have the `UPDATE` permission on `FLOW`. A flow is also skipped if the replacement would make it invalid. Kestra reports how many flows were updated and why any were skipped.

When a search returns more matches than it can show, **Replace all** applies only to the matches shown, so narrow the query first.

<!-- kestra#17438 live-verified 2026-11-19 on EE develop 3d69e8a: search, Show replace, diff preview, Replace all, and the "2 flows updated" result. Read-only flows and invalid replacements are from source only. -->

## Edit

The **Edit** tab is the main authoring environment. Open panels from the tab bar and arrange them side by side:

- **Flow Code**: YAML editor with autocomplete
- **No Code**: visual flow builder with task cards and a structured outline
- **Topology**: visual DAG of the flow
- **Docs**: plugin documentation, updates as you move the cursor
- **Files**: namespace files editor
- **Blueprints**: ready-to-use flow examples
- **Context**: searchable tree of flow inputs, variables, KV pairs, and secrets across the namespace hierarchy (Enterprise)

From the top-right of the editor, you can access **Revisions**, **Dependencies**, and any validation **Errors**. Use **Export flow** to download the flow as a YAML file.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/SGlzRmJqFBI?si=ZIGsOoyp1KlXus72" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

### Flow Code view

The **Flow Code** view is a YAML editor with autocomplete. Tasks added here appear immediately in the No Code and Topology views.

![Flow Code](./flow-editor.png)

### No Code view

The **No Code** view is a canvas-based flow editor. The canvas displays each flow section (Triggers, Tasks, Errors, Finally, and After Execution) as a group of visual blocks. Selecting a block opens its configuration form in a third panel alongside the canvas.

![No Code canvas showing a schedule trigger selected with its configuration form open](./no-code-canvas.png)

Click any block to open its form. The form has two tabs: **Form** (guided fields with inline documentation) and **Source** (raw YAML for that block). You can switch to **Source** to write or paste YAML directly; the flow YAML editor on the left stays in sync.

![Errors block with two tasks, notify_failure selected and its YAML open in the Source tab](./no-code-errors.png)

Blocks are added via **+ Add task** or **+ Add trigger** in the relevant section, or by pressing `/` anywhere on the canvas to search and insert at the cursor position. The keyboard shortcuts shown in the bottom bar support navigation (`↑ ↓`), opening a selected block (`⇧`), and insertion after the current selection.

**Configure** at the top of the canvas opens flow-level properties: namespace, description, inputs, outputs, variables, and more.

#### Focused view

Opening a block expands it into a focused modal by default. The modal has two panels:

- **Left — Inputs**: lists every value you can reference in this task's properties. **Upstream Outputs** shows the output keys of all tasks that run before this one; **Execution Context** lists all built-in variables available at runtime (`flow.id`, `execution.id`, `taskrun.id`, `trigger.date`, and so on). Use these as a reference when writing Pebble expressions in the form fields.
- **Right — Form / Source**: the task configuration form. Switch to **Source** to edit raw YAML for the block. An **Output** panel on the right edge shows the task's output schema.

![Focused modal for a Python Script task, showing upstream outputs and execution context on the left and the task form on the right](./no-code-task-modal.png)

Tasks open as a modal by default; this can be changed to tabs in **Settings**.

You can open multiple panels simultaneously; for example, keep **Docs** open alongside the canvas to reference plugin documentation while configuring a task. Use the **Actions** menu to export or copy the flow at any time.

:::alert{type="info"}
Flow Code, No Code, and [AI Copilot](../../develop-with-ai/01.ai-copilot/index.md) all stay in sync. Write YAML, describe your flow to the Copilot, or build visually on the canvas and switch freely at any point. Every change is reflected across all three views instantly.
:::

### Topology view

The **Topology** view shows a visual DAG of the flow, useful for complex flows with multiple branches. Zoom controls and a `.png` export are in the bottom-left corner.

![Topology](./topology-editor.png)

### Documentation view

The **Documentation** view displays plugin docs directly inside the editor. The panel updates as you move your cursor to reflect the task type at the current position. It opens next to the code by default. To start new flows with the editor only, turn off **Open Docs Tab** in [Settings](../06.settings/index.md#preferences).

:::alert{type="warning"}
If you use the [Brave browser](https://brave.com/), you may need to disable Brave Shields to make the editor work as expected. To view task documentation, set the **Block cookies** option to **Disabled** in Shields settings at `brave://settings/shields`.
:::

### Files view

The **Files** view lets you create, edit, and delete [Namespace Files](../../06.concepts/02.namespace-files/index.md). Open multiple files side by side using the multi-panel layout.

### Blueprints view

The **Blueprints** view gives you example flows to copy directly into the editor, useful when working with a new plugin.

### Context panel (Enterprise)

The **Context** panel shows everything available to the current flow in a single searchable tree.

![Context panel showing the expression renderer, filter chips, a Context / this flow section with Inputs and Variables, and the company › team namespace chain with nested variable groups, a KV entry, and a masked secret](./context-panel.png)

At the top of the panel, an expression input and **Render** button let you evaluate any Pebble expression against the current namespace context inline.

The tree has two sections:

- **Context** (tagged **this flow**): the flow's own inputs and variables, parsed from the live YAML, grouped under **Inputs** and **Variables** sub-nodes. This section is omitted when the flow defines neither.
- **Namespace chain**: ancestor namespaces as nested nodes (for example, `company` › `team`). The flow's own namespace is tagged **flow's namespace**. Variables, KV entries, and secrets at each level appear under their namespace node; variable groups can themselves be nested when they contain sub-keys.

Values are shown inline on the right of each row. Secrets are never fetched; the value column shows `......`.

**Clicking any element copies its Pebble expression to the clipboard.** Hovering reveals a copy button and, when the expression can be evaluated, a render button that fills the expression input at the top of the panel.

Where the same key is defined at multiple namespace levels, the deeper definition wins. The overriding value is marked with what it overrides; the shadowed value renders struck through with an **overridden** tag.

## Revisions

The **Revisions** tab shows the history of flow code changes. For more details, see [Revisions](../../06.concepts/03.revision/index.md).

## Dependencies

The **Dependencies** tab shows every flow upstream and downstream of this flow, through subflows, Flow triggers, and `subflow()` inputs, and lets you navigate between them. The **Dependencies** view on the **Namespaces** page shows the links of all flows in the namespace. See [Flow dependencies](../../06.concepts/flow-dependencies/index.md).

