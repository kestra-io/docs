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

## AI

## IDE and ecosystem

## Security and governance

## Infrastructure

## Plugins

### New plugins

### Plugin improvements

## Behavior changes

Smaller changes to existing behavior that don't need a migration guide.

- **AI authoring tools need save permissions (EE)**: the Kestra MCP Server's `author_*` tools and Copilot's Edit mode only draft a flow, app, dashboard, or test suite for users with `CREATE` or `UPDATE` on that resource. View-only users no longer see them. [Docs](../../../develop-with-ai/05.kestra-mcp-server/index.md#tools)
- **Interrupting a task run needs `KILL` (EE)**: interrupting a running task run now requires `EXECUTION: KILL` instead of `EXECUTION: UPDATE`. This only affects custom roles that have `UPDATE` without `KILL`, which can no longer call `POST /api/v1/{tenant}/executions/{executionId}/actions/interrupt`. The UI already showed **Interrupt** only to users with `KILL`, and every managed role with `UPDATE` also has `KILL`. [Docs](../../../07.enterprise/03.auth/rbac/permissions-reference/index.md)

<!-- TODO(runtime test): kestra-ee#13166 verified against source only (kestra-ee develop ExecutionController.interruptTaskRun checks Action.KILL; kestra develop Interrupt.vue gates the button on KILL; ManagedRole: Admin, Editor, Developer and Platform Engineer hold both UPDATE and KILL). Not run live: the local develop image predates the merge. -->

## Breaking changes

Each breaking change has a dedicated migration guide. See the [2.2 migration guide](../../../11.migration-guide/v2.2.0/index.mdx) for the full overview.

| Change | Guide |
|---|---|
| Kestra-provided variables can't be redefined in expressions | [Guide](../../../11.migration-guide/v2.2.0/protected-expression-variables/index.md) |
