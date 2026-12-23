---
title: "Develop with Kestra: Dev Instances, Tenants, and Tools"
h1: Set Up Your Development Environment for Kestra
sidebarTitle: Develop with Kestra
icon: /src/contents/docs/icons/best-practices.svg
description: Choose how to isolate development from production in Kestra, connect your coding agent, editor, or the UI to a remote dev instance or tenant, then test and promote flows.
---

Develop flows in an environment that is separate from production, then move them to production through Git or Promote. Connect a coding agent, an editor, or the Kestra UI to that environment.

## Choose a development environment

Develop on a separate instance when you can. If you can't run a second instance, use a development tenant. Develop in namespaces on the production instance only as a last resort for a small team.

```mermaid
flowchart TD
    q1{Can you run a second Kestra instance?}
    q1 -- Yes --> instance[<b>Development instance</b><br/>Recommended<br/>Shares nothing with production]
    q1 -- No --> q2{Enterprise Edition or Cloud?}
    q2 -- Yes --> tenant[<b>Development tenant</b><br/>Isolated, but shares the instance]
    q2 -- No --> namespaces[<b>Namespaces on one instance</b><br/>Last resort<br/>You develop on production]
    classDef recommended stroke:#8405FF,stroke-width:3px
    class instance recommended
```

| Option | Isolation from production | Editions |
|---|---|---|
| [Development instance](#recommended-a-development-instance) (recommended) | Strict. Shares no database, workers, or secrets with production. | All. A self-hosted Enterprise Edition license includes one development instance at no extra cost. |
| [Development tenant](#second-option-a-development-tenant) | Strict between tenants, but an outage of the instance stops both. | Enterprise Edition and Cloud |
| [Namespaces on one instance](#last-resort-namespaces-on-one-instance) | Light. Developers work on the production instance, and namespaces are open to each other by default. | All. Namespace permissions need the Enterprise Edition. |

### Recommended: a development instance

A separate Kestra instance shares no database, workers, or secrets with production, so nothing you do in development can reach production. Use it to try a Kestra upgrade, a plugin version, or a configuration change before production gets it.

Deploy it on infrastructure your team can reach, such as a [Kubernetes cluster](../../02.installation/03.kubernetes/index.md), and keep its Kestra version, plugins, and configuration in step with production. Self-hosted Enterprise Edition customers get one development instance with their license at no extra cost. On Kestra Cloud, additional instances are available from sales.

Inside the development instance, give each developer a personal namespace, such as `dev.alex`, and keep it outside the team namespaces. In the Enterprise Edition, a child namespace inherits the [secrets](../../06.concepts/04.secret/index.md#namespace-inheritance), [variables](../../07.enterprise/02.governance/07.namespace-management/index.md), and [Policies](../../07.enterprise/02.governance/policies/index.md) of its parents, so a flow in `company.payments.alex` would read the secrets of `company.payments`.

### Second option: a development tenant

Use a development [tenant](../../07.enterprise/02.governance/tenants/index.md) when a second instance isn't possible (Enterprise Edition, Cloud). A tenant is strict isolation: it has its own flows, namespaces, roles, secrets, and settings, and flows in one tenant can't call flows or read secrets in another. Only an Instance Owner can change a tenant's storage, secrets, and workers. Because each tenant has its own namespaces, a flow keeps the same namespace in development and production. For how tenants and namespaces compare, see [Business unit separation](../8.business-unit-separation/index.md).

Tenants share their instance, so an outage of the instance stops the development and production tenants together. Each Cloud instance includes one tenant, and you can add tenants in your plan. See [Billing](../../07.enterprise/06.cloud/05.billing/index.md).

### Last resort: namespaces on one instance

A small team can develop in namespaces on the production instance. Each developer works in a personal namespace, such as `dev.alex`, and finished flows move to a team namespace, such as `company.payments`. Know the limits before you choose it:

- **You develop on production.** A flow under development runs on the production instance, with its workers and storage.
- **The namespace is part of the flow's identity.** Moving a flow from `dev.alex` to `company.payments` creates a new flow, without the revisions and executions of the old one.
- **Namespaces are open to each other by default.** A flow can read another namespace's secrets, KV pairs, and files unless that namespace restricts it with [Allowed Namespaces](../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces). [RBAC](../../07.enterprise/03.auth/rbac/index.md) controls what users can do, not what flows can read.
- **In the open-source edition, secrets are shared.** Secrets are [environment variables](../../06.concepts/04.secret/index.md#secrets-in-open-source) of the whole instance, so personal namespaces don't isolate them.

Keep personal namespaces outside the team namespaces, because a child namespace inherits the secrets, variables, and Policies of its parents. In the Enterprise Edition, bind each group to its namespaces with the Launcher role or a custom role that only holds namespace-level permissions. See [Namespace bindings](../../07.enterprise/03.auth/rbac/index.md#namespace-bindings).

To change a flow that's already in production, click **Save draft** in the flow editor. A draft revision isn't live: triggers, other flows, and the **Execute** button keep running the published revision while you test the draft in the [Playground](../../09.ui/10.playground/index.md). Click **Publish** when the change is ready. While the latest revision is a draft, [Flow triggers](../../05.workflow-components/07.triggers/02.flow-trigger/index.md) don't start the flow, so publish soon after you test. Kestra keeps every [revision](../../06.concepts/03.revision/index.md), so you can compare a change and restore an earlier version.

### Triggers in development

:::alert{type="warning"}
A development tenant or instance that runs copies of production flows also runs their triggers. Schedules start executions in development as they do in production. Disable the triggers you don't need from **Tenant → Triggers**, which doesn't change the flow code, and point development at test systems, as described in [Keep environment values out of flows](#keep-environment-values-out-of-flows).
:::

## Keep flows in Git

Git keeps the history of every change outside Kestra and gives you a review step. It works with every development environment. Choose where people edit:

- **In the UI.** A [system flow](../../06.concepts/system-flows/index.md) with the [`PushFlows`](../../version-control-cicd/04.git/index.md#git-pushflows-and-pushnamespacefiles) task commits the changes of a namespace to a branch on a schedule. Every change gets a reviewable history, but it's already live when the pull request opens.
- **In Git.** Git is the source of truth, and a pull request is the review before a change goes live. People edit in an editor or with a coding agent and open a pull request. When it merges, CI deploys the flows with `kestractl flows deploy`, or a flow with the [`SyncFlows`](../../version-control-cicd/04.git/index.md#git-syncflows-and-syncnamespacefiles) task applies them from Git. Run `kestractl flows validate` on each pull request. The [GitHub Actions](../../version-control-cicd/cicd/01.github-action/index.md) for Kestra run `kestractl` for you, and the [CI/CD](../../version-control-cicd/cicd/index.md) pages cover GitLab, Azure DevOps, Bitbucket, and Terraform.

To sync namespace files, such as scripts, use `SyncNamespaceFiles` and `PushNamespaceFiles`. To sync flows and namespace files together, use [`NamespaceSync`](../../version-control-cicd/04.git/index.md#git-tenantsync-and-namespacesync). To sync a whole tenant, use `TenantSync`.

When Git is the source of truth, deploy flows with the [`system.readOnly`](../../06.concepts/system-labels/index.md#systemreadonly) label. Nobody can then edit them in the UI and lose the change at the next deployment.

## Lock down production

With a development instance or tenant, production changes only through your path to production:

- In the Enterprise Edition, give people the Viewer role on the production tenant, so they can follow executions but not change flows, and let CI deploy with an [API token](../../07.enterprise/03.auth/api-tokens/index.md) of a [service account](../../07.enterprise/03.auth/service-accounts/index.md).
- In the open-source edition, restrict access to the production instance to administrators and your CI system.
- Don't run a `PushFlows` system flow in production. Changes come from Git.

## Choose how you work

Each way of working fits every development environment. Connect it to the namespace, tenant, or instance you develop on, with an [API token](../../07.enterprise/03.auth/api-tokens/index.md) for each environment, or basic authentication in the open-source edition.

| You work... | Main tools | Start with |
|---|---|---|
| With a coding agent, such as Claude Code, Cursor, or Codex | Agent Skills, the Docs MCP Server, the Kestra MCP Server, `kestractl` | [Coding agent](#with-a-coding-agent) |
| In an editor, such as VS Code or a JetBrains IDE | The Kestra extension or plugin, `kestractl` | [Editor](#in-an-editor) |
| In the Kestra UI | The flow editor, Playground, and AI Copilot | [Kestra UI](#in-the-kestra-ui) |

### With a coding agent

A coding agent writes flows, validates them against your instance, deploys them, and runs them, often without you opening the Kestra UI.

1. Install [Agent Skills](../../develop-with-ai/03.agent-skills/index.md) in your agent. They teach it to write valid flows and to operate Kestra with `kestractl`.
2. Connect the [Docs MCP Server](../../develop-with-ai/02.kestra-mcp-resources/index.md) so the agent looks up plugin schemas and docs instead of guessing.
3. Configure [`kestractl`](../../kestra-cli/kestractl/index.md) with a context for each environment, as shown in [In an editor](#in-an-editor).
4. To let the agent read and change resources on your instance directly, connect it to the [Kestra MCP Server](../../develop-with-ai/05.kestra-mcp-server/index.md) of the instance you develop on. An administrator enables the server in the instance configuration.

The agent iterates in your development namespace, tenant, or instance until the flow works, then the flow reaches production through your [path to production](#move-to-production). When that path is a pull request, the agent can open it instead of deploying. Use the Kestra MCP Server `instructions` setting to tell the agent what it may do on each instance.

To expose your own flows to an agent as tools, see [MCP Flows](../../ai-orchestration/03.mcp-server/index.md). For a full walkthrough, see the [Claude Code quickstart](../../claude-code-quickstart/index.mdx).

### In an editor

The [VS Code extension](../../ide-extensions/01.vscode/index.md) and the [JetBrains plugin](../../ide-extensions/02.jetbrains/index.md) connect to a remote instance with its URL, a tenant, and basic authentication or an API token. Point them at your development environment. Completion and validation then match the plugins installed there.

Use [`kestractl`](../../kestra-cli/kestractl/index.md) from the editor's terminal to validate, deploy, and run flows. Add one context for each environment and switch between them:

```bash
kestractl config add dev https://kestra-dev.example.com dev --token DEV_TOKEN --default
kestractl config add prod https://kestra.example.com production --token PROD_TOKEN

kestractl flows validate ./flows
kestractl flows deploy ./flows --namespace company.team
kestractl config use prod
```

The `dev` context is the default, so commands run against development. `config use prod` makes `prod` the default for later commands.

### In the Kestra UI

Open the instance or tenant you develop on and build flows in the [flow editor](../../09.ui/01.flows/index.md). [AI Copilot](../../develop-with-ai/01.ai-copilot/index.md) drafts flows from a description, and [Playground](../../09.ui/10.playground/index.md) runs them task by task.

## Test and debug

Test before anything reaches production:

- **[Playground](../../09.ui/10.playground/index.md):** run a flow up to any task, inspect its outputs, and rerun one task without rerunning the ones before it.
- **[Replay](../../15.how-to-guides/replay/index.md):** rerun a failed execution from the task that failed, after you fix the flow.
- **[Unit tests](../../07.enterprise/02.governance/unit-tests/index.md) (Enterprise Edition):** check a flow's behavior with fixtures and assertions, and run the tests in CI.

### Keep environment values out of flows

A flow should run unchanged in development and production. Read the values that differ between environments with [`secret()`](../../06.concepts/04.secret/index.md), the [KV Store](../../06.concepts/05.kv-store/index.md), or [namespace variables](../../07.enterprise/02.governance/07.namespace-management/index.md) in the Enterprise Edition, and give each environment its own values, pointing to test systems in development. A flow under development then can't write to production systems. See [Choosing where to store sensitive and shared values](../10.credentials-vs-secrets-vs-kv-store/index.md).

## Move to production

| Development environment | Paths to production |
|---|---|
| Development instance or tenant | A pull request into a protected `prod` branch, then CI deploys with `kestractl`; [`TenantSync`](../../version-control-cicd/04.git/index.md#git-tenantsync-and-namespacesync); or [Promote](../../07.enterprise/02.governance/promote/index.md) from the development instance (Enterprise Edition) |
| Namespaces on one instance | Publish the draft, or a pull request, then CI deploys with `kestractl` or `SyncFlows` applies it |

With a pull request between branches, development deploys from `main` and production from a protected `prod` branch with required reviews. Merging `main` into `prod` promotes the change.

Promote copies only the flow's YAML. It doesn't copy KV pairs, secrets, variables, or namespace files, and a bulk promote takes at most 100 flows. See [Dev to Prod](../1.from-dev-to-prod/index.md) for the details of each path.

## Edit in production

Kestra lets you edit a flow in production and see the result right away, without a commit or a deployment. This isn't the recommended way to work, but it can help when you debug a problem that only happens in production.

If you do it, keep the guardrails in place:

- Kestra keeps every [revision](../../06.concepts/03.revision/index.md) of a flow, so you can compare changes and restore an earlier version.
- [RBAC](../../07.enterprise/03.auth/rbac/index.md) controls who can edit flows in production, and [audit logs](../../07.enterprise/02.governance/06.audit-logs/index.md) record who changed what (Enterprise Edition).
- Flows deployed from Git or CI/CD can carry the [`system.readOnly`](../../06.concepts/system-labels/index.md#systemreadonly) label, which disables editing in the UI. Bring any fix back to Git, or the next deployment overwrites it.

