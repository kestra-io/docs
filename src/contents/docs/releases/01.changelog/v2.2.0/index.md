---
title: Kestra 2.2.0 Changelog
h1: Kestra 2.2.0 Changelog
sidebarTitle: 2.2.0
icon: /src/contents/docs/icons/admin.svg
description: Notable changes in Kestra 2.2.0, including new features, behavior changes, and breaking changes.
---

<!-- TODO(2.2): replace with a one-sentence summary of the release highlights. Remove empty sections before GA. -->

## Assets

## Workflow components

## UI

- **Playground as an editor tab**: run the flow up to any task from the **Play** button in the editor gutter, or run it all from **Run whole flow**. The Playground switch is gone, and **Execute** always starts a normal execution. [Docs](../../../09.ui/10.playground/index.md#run-tasks-in-the-playground)
- **Flows a Playground run would start**: after a Playground run, see which flows a normal execution would start through a Flow trigger, with the inputs they would receive, without starting any of them. [Docs](../../../09.ui/10.playground/index.md#see-which-flows-a-run-would-start)
- **Replay with overrides**: replay from a task run with the outputs of earlier tasks replaced, for example to fix a wrong value without running the task that produced it again. The original execution keeps its values, and each replaced task run logs a warning. [Docs](../../../15.how-to-guides/replay/index.md#replay-with-overrides)

## AI

## IDE and ecosystem

## Security and governance

## Infrastructure

- **Kestra Infra (EE)**: an Infrastructure tenant type with a self-service catalog, requests, deployments, inventory, and approvals. [Docs](../../../kestra-for-infra/index.mdx)
- **App templates (EE)**: one template creates a flow and the app that runs it, with guardrails set by the platform team. [Docs](../../../kestra-for-infra/05.app-templates/index.md)
- **Governed provisioning (EE, beta)**: the OpenTofu and Terraform `Deploy` tasks and the Ansible `Configure` task plan each change, have it reviewed, apply exactly the reviewed plan, and record the deployment, its resources, and its drift. [Docs](../../../kestra-for-infra/06.build-your-catalog/index.mdx)
- **Inventory import (EE)**: import CSV, JSON, or YAML into the asset inventory. [Docs](../../../kestra-for-infra/04.inventory/index.md#import-an-existing-inventory)

## Plugins

### New plugins

### Plugin improvements

## Behavior changes

Smaller changes to existing behavior that don't need a migration guide.

- **Assets emitted by plugins are recorded by default (EE)**: `assets.enableAuto` now defaults to `true`, so Kestra records the assets that plugins and script log lines emit without any setting. Set `assets.enableAuto: false` on a task to discard them. [Docs](../../../07.enterprise/02.governance/01.assets/01.declare-assets/index.md#automatic-emission)
- **AI authoring tools need save permissions (EE)**: the Kestra MCP Server's `author_*` tools and Copilot's Edit mode only draft a flow, app, dashboard, or test suite for users with `CREATE` or `UPDATE` on that resource. View-only users no longer see them. [Docs](../../../develop-with-ai/05.kestra-mcp-server/index.md#tools)
- **MCP OAuth sign-in creates users (EE)**: a user connecting to an `OAUTH` MCP server without a Kestra account is created on their first connection if one of their groups exists in Kestra, a tenant has a default role, or they have a pending invitation. Their groups sync from the token, as with an SSO login. Before, they were rejected. [Docs](../../../ai-orchestration/03.mcp-server/index.md#configuring-oauth-authentication)
- **Debug Expression blocks functions that act as the flow**: `http()`, `subflow()`, and, in the Enterprise Edition, `credential()` and `oidcToken()` are no longer available in **Debug Expression**, which runs with the execution's access. Flows still use them. [Docs](../../../09.ui/02.executions/index.md#inputoutput)

## Breaking changes

Each breaking change has a dedicated migration guide. See the [2.2 migration guide](../../../11.migration-guide/v2.2.0/index.mdx) for the full overview.

| Change | Guide |
|---|---|
