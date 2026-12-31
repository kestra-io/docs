---
title: Kestra 2.2.0 Changelog
h1: Kestra 2.2.0 Changelog
sidebarTitle: 2.2.0
icon: /src/contents/docs/icons/admin.svg
description: Notable changes in Kestra 2.2.0, including new features, behavior changes, and breaking changes.
---

<!-- TODO(2.2): replace with a one-sentence summary of the release highlights. Remove empty sections before GA. -->

## Assets

- **Edit object and list metadata (EE)**: the **Custom metadata** card shows objects and lists as a tree and edits them one value or one row at a time. `PATCH /assets/{id}` takes `replaceLists` to replace stored lists, and `updated` to refuse a change when the asset was modified since you read it. [Docs](../../../07.enterprise/02.governance/01.assets/03.manage-assets/index.md#automate-with-the-api)

- **Search for an asset type by name (EE)**: wherever you pick an asset type, search the types of the installed plugins and those your assets already use, or enter one that isn't listed, such as `AWS::EC2::VPC`. [Docs](../../../07.enterprise/02.governance/01.assets/03.manage-assets/index.md#assets-list)

## Workflow components

## UI

- **Playground as an editor tab**: run the flow up to any task from the **Play** button in the editor gutter, or run it all from **Run whole flow**. The Playground switch is gone, and **Execute** always starts a normal execution. [Docs](../../../09.ui/10.playground/index.md#run-tasks-in-the-playground)
- **Flows a Playground run would start**: after a Playground run, see which flows a normal execution would start through a Flow trigger, with the inputs they would receive, without starting any of them. [Docs](../../../09.ui/10.playground/index.md#see-which-flows-a-run-would-start)
- **Replay with overrides**: replay from a task run with the outputs of earlier tasks replaced, for example to fix a wrong value without running the task that produced it again. The original execution keeps its values, and each replaced task run logs a warning. [Docs](../../../15.how-to-guides/replay/index.md#replay-with-overrides)

## AI

## IDE and ecosystem

## Security and governance

## Infrastructure

- **Traces from monitored task runners**: with `monitoring.enabled` and tracing enabled, Kestra exports the spans of kotlp and of the command it wraps, under the task span. [Docs](../../../10.administrator-guide/open-telemetry/index.md#spans-from-monitored-task-runners)

## Plugins

### New plugins

### Plugin improvements

## Behavior changes

Smaller changes to existing behavior that don't need a migration guide.

- **AI authoring tools need save permissions (EE)**: the Kestra MCP Server's `author_*` tools and Copilot's Edit mode only draft a flow, app, dashboard, or test suite for users with `CREATE` or `UPDATE` on that resource. View-only users no longer see them. [Docs](../../../develop-with-ai/05.kestra-mcp-server/index.md#tools)
- **MCP OAuth sign-in creates users (EE)**: a user connecting to an `OAUTH` MCP server without a Kestra account is created on their first connection if one of their groups exists in Kestra, a tenant has a default role, or they have a pending invitation. Their groups sync from the token, as with an SSO login. Before, they were rejected. [Docs](../../../ai-orchestration/03.mcp-server/index.md#configuring-oauth-authentication)
- **Debug Expression blocks functions that act as the flow**: `http()`, `subflow()`, and, in the Enterprise Edition, `credential()` and `oidcToken()` are no longer available in **Debug Expression**, which runs with the execution's access. Flows still use them. [Docs](../../../09.ui/02.executions/index.md#inputoutput)
- **Trigger `when` with a missing key no longer logs errors**: in Flow and Webhook triggers, a `when` that reads a key the execution or request doesn't have, such as a missing label, counts as false and logs nothing. Before, each one logged an `ERROR` on the flow that owns the trigger. A variable that doesn't exist still logs one. [Docs](../../../05.workflow-components/07.triggers/02.flow-trigger/index.md#filtering-with-when-expressions)

- **Asset type `CONTAINS` filter ignores case (EE)**: on H2, PostgreSQL, and Elasticsearch, `filters[type][CONTAINS]` now ignores case, as it already did on MySQL, and matches `*`, `?`, `%`, and `_` as typed. `DELETE /assets/by-query` uses the same filter, so the same query can now delete more assets.
<!-- TODO(2.2): kestra#24291 and kestra-ee 7c9a13c24b were reverted on 2026-12-31 (kestra#24316, kestra-ee#13989), pending a decision on the upgrade downtime. Remove or rewrite this if the change does not ship in 2.2 (kestra#19015). -->
- **Satisfied Flow trigger windows are always deleted**: a `dependsOn` window whose conditions are met is deleted even when it holds results of a dependency edited after the window opened. Before, in `ALL` mode it was kept, and the trigger could fire again before the window ended.


## Breaking changes

Each breaking change has a dedicated migration guide. See the [2.2 migration guide](../../../11.migration-guide/v2.2.0/index.mdx) for the full overview.

<!-- TODO(2.2): kestra#24291 and kestra-ee 7c9a13c24b were reverted on 2026-12-31 (kestra#24316, kestra-ee#13989), pending a decision on the upgrade downtime. Remove or rewrite this if the change does not ship in 2.2 (kestra#19015). -->

| Change | Guide |
|---|---|
| Stored identity keys use `\|` as a separator: stop every service before upgrading, as a rolling upgrade isn't possible. Dashboard IDs must match the flow ID pattern. | [Identity keys](../../../11.migration-guide/v2.2.0/identity-keys/index.md) |
