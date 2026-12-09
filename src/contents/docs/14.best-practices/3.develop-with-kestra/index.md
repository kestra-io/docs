---
title: "Develop with Kestra: Dev Instances, Tenants, and Tools"
h1: Set Up Your Development Environment for Kestra
sidebarTitle: Develop with Kestra
icon: /src/contents/docs/icons/best-practices.svg
description: Choose how to isolate development from production in Kestra, connect your coding agent, editor, or the UI to a remote dev instance or tenant, then test and promote flows.
---

Build and test flows on a remote development instance or tenant, from a coding agent, an editor, or the Kestra UI, then move them to production.

You develop on your own machine, but you connect to a Kestra instance that your team runs for development. Everyone tests against one shared set of plugins and configuration, set up like production, instead of separate local installs.

This guide helps you choose a setup. It doesn't impose one: a regulated company that keeps development and production fully apart and a small team that works close to production can both follow it.

<!-- TODO(input: Paul): have the solution engineers check the recommended setups below against real customer environments. -->

## Choose how you work

Pick the path that matches how you build flows. Each one connects to the same development environment.

| You work... | Main tools | Start with |
|---|---|---|
| With a coding agent, such as Claude Code, Cursor, or Codex | Agent Skills, the Docs MCP Server, the Kestra MCP Server, `kestractl` | [Coding agent](#with-a-coding-agent) |
| In an editor, such as VS Code or a JetBrains IDE | The Kestra extension or plugin, `kestractl` | [Editor](#in-an-editor) |
| In the Kestra UI | The flow editor, Playground, and AI Copilot | [Kestra UI](#in-the-kestra-ui) |

## Choose your isolation level

Decide how far development is kept from production. The three levels go from light to strict, and you can move to a stricter one as your use of Kestra grows.

| Level | Protects you from | Doesn't protect you from | Editions |
|---|---|---|---|
| [Namespace](#namespace) | Mixing up development and production flows | Other users seeing your flows, and flows or system flows interacting with them by mistake | All |
| [Tenant](#tenant) | Flows, secrets, and data of other tenants | An outage of the instance that the tenants share | Enterprise Edition, Cloud |
| [Development instance](#development-instance) | Any effect of development on production, or of production on development | Nothing: the two instances share nothing | All |

Tenants share the resources of their instance, so if it goes down, every tenant goes down with it. Keep production on its own instance when you can, and use tenants to separate developers or teams on the development instance.

<!-- TODO(input: Cloud squad): on Cloud, the brief suggests a dev tenant next to production. Confirm whether a dev tenant on the same Cloud instance as production is a recommended setup, given the shared-instance warning above. -->

### Namespace

Give each developer or project its own namespace, such as `company.team.dev_alex`, on the instance where you work, and move flows to the production namespace when they're ready. Small teams often start this way on their production instance.

This is the lightest setup and a good way to start. It isn't isolation: other users can see the namespace, and a flow or [system flow](../../06.concepts/system-flows/index.md) can interact with flows in it by mistake. In the Enterprise Edition, [RBAC](../../07.enterprise/03.auth/rbac/index.md) bindings and [Allowed Namespaces](../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces) limit who can see a namespace and which flows can call it.

### Tenant

Create a development tenant on the development instance, or one tenant per developer. A [tenant](../../07.enterprise/02.governance/tenants/index.md) has its own flows, namespaces, roles, secrets, and settings, and users only see the tenants they're added to. Flows in one tenant can't call flows or read secrets in another. Because each tenant has its own namespaces, a flow keeps the same namespace in development and production.

<!-- TODO(input: Platform squad): which policies do we recommend for a dev tenant? Can a FLOW policy reliably remove triggers so dev flows don't run on a schedule (open bugs kestra-ee#12739, kestra-ee#12741)? -->

<!-- TODO(input: Platform squad): confirm that Promote works between two tenants of the same instance, and its limits (flows only, at most 100 flows per bulk promote). -->

### Development instance

Run a separate Kestra instance for development. It shares no database, workers, or secrets with production. This is the strictest setup.

Deploy it on infrastructure your team can reach, such as a [Kubernetes cluster](../../02.installation/03.kubernetes/index.md), and keep it apart from production workloads.

## Self-hosted Enterprise Edition and Cloud

The setups available to you depend on how you run Kestra:

- **Self-hosted Enterprise Edition:** one development instance is included with your license at no extra cost. Use it for any of the three isolation levels.
- **Kestra Cloud:** develop on a development tenant or on an additional instance. Each Cloud instance includes one tenant, and you can add tenants in your plan. See [Billing](../../07.enterprise/06.cloud/05.billing/index.md). Additional instances are available from sales. Cloud has no local development option.

<!-- TODO(input: Cloud squad): how does a Cloud customer get a dev tenant or an extra instance (self-serve plan change or sales)? Do we show prices in the docs? -->

<!-- TODO(input: Ludo): do we still mention a local open-source instance as a development option? Flows can behave differently on Enterprise Edition, for example with policies. If yes, mention Synchronize Local Flows (../../15.how-to-guides/local-flow-sync/index.md), which only works with a local instance. -->

## Connect your tools to the development environment

Each path below connects to the development instance and tenant. Create an [API token](../../07.enterprise/03.auth/api-tokens/index.md) for each environment, or use basic authentication in the open-source edition.

### With a coding agent

A coding agent writes flows, validates them against your instance, deploys them, and runs them, often without you opening the Kestra UI.

1. Install [Agent Skills](../../develop-with-ai/03.agent-skills/index.md) in your agent. They teach it to write valid flows and to operate Kestra with `kestractl`.
2. Connect the [Docs MCP Server](../../develop-with-ai/02.kestra-mcp-resources/index.md) so the agent looks up plugin schemas and docs instead of guessing.
3. Configure [`kestractl`](../../kestra-cli/kestractl/index.md) with a context for each environment, as shown in [In an editor](#in-an-editor).
4. To let the agent read and change resources on your instance directly, connect it to the [Kestra MCP Server](../../develop-with-ai/05.kestra-mcp-server/index.md) of the development instance. An administrator enables the server in the instance configuration.

The typical loop uses one connection to development and one to production. The agent iterates on development until the flow works, then deploys it to production through your chosen [path to production](#move-to-production). Use the Kestra MCP Server `instructions` setting to tell the agent what it may do on each instance.

<!-- TODO(input: François, Thomas): which MCP server do we recommend for this loop: the Kestra MCP Server on the instance, the Python mcp-server, or both, and from which version? -->

<!-- TODO(input: François): the flow skill used to validate against the public schema, so flows using custom plugins failed. The Agent Skills page now says it uses the instance's own schema when you have one. Confirm this is fixed. -->

To expose your own flows to an agent as tools, see [MCP Flows](../../ai-orchestration/03.mcp-server/index.md). For a full walkthrough, see the [Claude Code quickstart](../../claude-code-quickstart/index.mdx).

### In an editor

The [VS Code extension](../../ide-extensions/01.vscode/index.md) and the [JetBrains plugin](../../ide-extensions/02.jetbrains/index.md) connect to a remote instance with its URL, a tenant, and basic authentication or an API token. Point them at the development instance. Completion and validation then match the plugins installed there.

Use [`kestractl`](../../kestra-cli/kestractl/index.md) from the editor's terminal to validate, deploy, and run flows. Add one context for each environment and switch between them:

```bash
kestractl config add dev https://kestra-dev.example.com dev --token DEV_TOKEN --default
kestractl config add prod https://kestra.example.com production --token PROD_TOKEN

kestractl flows validate ./flows
kestractl flows deploy ./flows --namespace company.team
kestractl config use prod
```

The `dev` context is the default, so commands run against the development instance. `config use prod` makes `prod` the default for later commands.

### In the Kestra UI

Open the development instance or tenant in your browser and build flows in the [flow editor](../../09.ui/01.flows/index.md). [AI Copilot](../../develop-with-ai/01.ai-copilot/index.md) drafts flows from a description, and [Playground](../../09.ui/10.playground/index.md) runs them task by task.

## Test and debug

Test on the development environment before anything reaches production:

- **[Playground](../../09.ui/10.playground/index.md):** run a flow up to any task, inspect its outputs, and rerun one task without rerunning the ones before it.
- **[Replay](../../15.how-to-guides/replay/index.md):** rerun a failed execution from the task that failed, after you fix the flow.
- **[Unit tests](../../07.enterprise/02.governance/unit-tests/index.md) (Enterprise Edition):** check a flow's behavior with fixtures and assertions, and run the tests in CI.

### Secrets and credentials in development

Keep development and production secrets apart. Give the development environment its own secrets, pointing to test systems, so a flow under development can't write to production systems. See [Choosing where to store sensitive and shared values](../10.credentials-vs-secrets-vs-kv-store/index.md).

Reproducing a production failure sometimes needs the production context: the same inputs, files, and access to the same systems.

<!-- TODO(input: Loïc): how should a developer get working credentials in a dev tenant without copying production secrets? What is the safe default? -->

## Move to production

Choose a path that matches your isolation level. See [Dev to Prod](../1.from-dev-to-prod/index.md) for the details of each path.

| Isolation level | Paths to production |
|---|---|
| Namespace | Copy or move the flow to the production namespace, Git and CI/CD, `kestractl` |
| Tenant | [Promote](../../07.enterprise/02.governance/promote/index.md), Git and CI/CD, `kestractl` |
| Development instance | [Promote](../../07.enterprise/02.governance/promote/index.md), [Git](../../version-control-cicd/04.git/index.md) and [CI/CD](../../version-control-cicd/cicd/index.md), `kestractl` |

## Edit in production

Kestra lets you edit a flow in production and see the result right away, without a commit or a deployment. This isn't the recommended way to work, but it can help when you debug a problem that only happens in production.

If you do it, keep the guardrails in place:

- Kestra keeps every [revision](../../06.concepts/03.revision/index.md) of a flow, so you can compare changes and restore an earlier version.
- [RBAC](../../07.enterprise/03.auth/rbac/index.md) controls who can edit flows in production, and [audit logs](../../07.enterprise/02.governance/06.audit-logs/index.md) record who changed what (Enterprise Edition).
- Flows deployed from Git or CI/CD can carry the [`system.readOnly`](../../06.concepts/system-labels/index.md#systemreadonly) label, which disables editing in the UI. Bring any fix back to Git, or the next deployment overwrites it.

<!-- TODO(input: Ludo): agree the wording for editing in production and the guardrails to mention. -->
