---
title: "Develop with Kestra: Dev Instances, Tenants, and Tools"
h1: Set Up Your Development Environment for Kestra
sidebarTitle: Develop with Kestra
icon: /src/contents/docs/icons/best-practices.svg
description: Choose how to isolate development from production in Kestra, connect your coding agent, editor, or the UI to a remote dev instance or tenant, then test and promote flows.
---

Build and test flows on a remote development instance or tenant, from a coding agent, an editor, or the Kestra UI, then move them to production.

You develop on your own machine, but you connect to a Kestra instance that your team shares instead of a local install, so everyone tests against the same plugins and configuration.

This guide helps you choose a setup. It doesn't impose one: a regulated company that keeps development and production fully apart and a small team that works close to production can both follow it.

## Choose how you work

Pick the path that matches how you build flows. Each one connects to the same development environment.

| You work... | Main tools | Start with |
|---|---|---|
| With a coding agent, such as Claude Code, Cursor, or Codex | Agent Skills, the Docs MCP Server, the Kestra MCP Server, `kestractl` | [Coding agent](#with-a-coding-agent) |
| In an editor, such as VS Code or a JetBrains IDE | The Kestra extension or plugin, `kestractl` | [Editor](#in-an-editor) |
| In the Kestra UI | The flow editor, Playground, and AI Copilot | [Kestra UI](#in-the-kestra-ui) |

## Choose a stage

Set up development in stages. Each stage adds one capability to the one before. Move to the next stage when the **Move on when** criteria of your current stage apply to you, and stop at the one that covers your needs.

| Stage | What you add | Git | Separate development environment | Editions |
|---|---|---|---|---|
| [1. One instance, separate namespaces](#stage-1-one-instance-separate-namespaces) | Development namespaces next to production, with draft and published revisions | No | No | All |
| [2. Git and CI/CD](#stage-2-git-and-cicd) | Flows in Git, deployed by CI, and read-only in production | Yes | No | All |
| [3. Development tenant](#stage-3-development-tenant) | Separate flows, secrets, and roles for development | Optional | A tenant | Enterprise Edition, Cloud |
| [4. Development instance](#stage-4-development-instance) | Nothing shared between development and production | Optional | An instance | All |

A team can skip a stage. For example, a team that keeps strict separation for compliance can start at stage 4, and a team with one developer can stay at stage 1.

### Stage 1: One instance, separate namespaces

Give each developer or project its own namespace, such as `company.team.dev_alex`, on the instance where you work, and move flows to the production namespace when they're ready. Small teams often start this way on their production instance.

This is the lightest setup. It isn't isolation: other users can see the namespace, and a flow or [system flow](../../06.concepts/system-flows/index.md) can interact with flows in it by mistake. Kestra keeps every [revision](../../06.concepts/03.revision/index.md) of a flow, so you can compare a change and restore an earlier version.

To change a flow that's already in production, click **Save draft** in the flow editor. A draft revision isn't live: triggers, other flows, and the **Execute** button keep running the published revision while you test the draft in the [Playground](../../09.ui/10.playground/index.md). Click **Publish** when the change is ready. While the latest revision is a draft, [Flow triggers](../../05.workflow-components/07.triggers/02.flow-trigger/index.md) don't start the flow, so publish soon after you test. In the Enterprise Edition, [RBAC](../../07.enterprise/03.auth/rbac/index.md) bindings and [Allowed Namespaces](../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces) limit who can see a namespace and which flows can call it.

**Move on when:**

- Someone changed a production flow by mistake, or you want a review before a change reaches production.
- You want the history of your flows outside Kestra, for audit or backup.
- You want to edit flows in an editor or with a coding agent, and keep them in a repository.

### Stage 2: Git and CI/CD

Keep flows in a Git repository, and let your CI system deploy them. A pull request becomes the review step, and once production is read-only, the CI pipeline is the only way to change it.

- **Validate and deploy from CI.** On each pull request, run `kestractl flows validate`. When it merges, run `kestractl flows deploy`. The [GitHub Actions](../../version-control-cicd/cicd/01.github-action/index.md) for Kestra run `kestractl` for you, and the [CI/CD](../../version-control-cicd/cicd/index.md) pages cover GitLab, Azure DevOps, Bitbucket, and Terraform.
- **Keep production read-only.** Deploy flows with the [`system.readOnly`](../../06.concepts/system-labels/index.md#systemreadonly) label to disable editing in the UI. In the Enterprise Edition, give developers a role that can't edit the production namespaces, and let a [service account](../../07.enterprise/03.auth/service-accounts/index.md) used by CI deploy to them.
- **Author in the UI if you prefer.** Developers can keep building in the UI, and a flow with the [`PushFlows` or `NamespaceSync`](../../version-control-cicd/04.git/index.md) task commits their changes to Git, where the pull request starts.

At this stage, development and production can still share one instance, with development in its own namespaces.

**Move on when:**

- Flows under development must not reach production secrets, data, or systems.
- Developers or teams need their own roles and settings.
- You want a flow to keep the same namespace in development and production.

### Stage 3: Development tenant

Create a development tenant, or one tenant per developer. A [tenant](../../07.enterprise/02.governance/tenants/index.md) has its own flows, namespaces, roles, secrets, and settings, and users only see the tenants they're added to. Flows in one tenant can't call flows or read secrets in another. Because each tenant has its own namespaces, a flow keeps the same namespace in development and production.

Tenants share the resources of their instance, so if it goes down, every tenant goes down with it. Keep production on its own instance when you can, and use tenants to separate developers or teams on the development instance.

To move flows to production, keep the Git and CI/CD setup from stage 2 with one deployment per tenant, or use [Promote](../../07.enterprise/02.governance/promote/index.md) to move flows with a diff review and a confirmation.

**Move on when:**

- An outage of, or load on, the development environment must never affect production.
- Your security or compliance rules require separate infrastructure for production.
- You want to test a Kestra upgrade, a plugin version, or a configuration change before production gets it.

### Stage 4: Development instance

Run a separate Kestra instance for development. It shares no database, workers, or secrets with production. This is the strictest setup. Deploy it on infrastructure your team can reach, such as a [Kubernetes cluster](../../02.installation/03.kubernetes/index.md), and keep it apart from production workloads. Inside it, you can still give developers their own namespaces, or their own tenants in the Enterprise Edition.

A second instance is more to run: keep its Kestra version, plugins, and configuration in step with production, so a flow that works in development works in production.

To move flows to production:

- **One branch per environment.** CI deploys the `dev` branch to the development instance and the `main` branch to production, so merging into `main` is the promotion step.
- **[`TenantSync`](../../version-control-cicd/04.git/index.md#git-tenantsync-and-namespacesync).** Back up a whole tenant to Git, and promote environments through pull requests.
- **[Promote](../../07.enterprise/02.governance/promote/index.md)** (Enterprise Edition). Move flows to the production instance from the UI, with a diff review and a confirmation.

## Self-hosted Enterprise Edition and Cloud

The setups available to you depend on how you run Kestra:

- **Self-hosted Enterprise Edition:** one development instance is included with your license at no extra cost. Use it for stage 3 or 4: as a separate development instance, or to host development tenants.
- **Kestra Cloud:** develop on a development tenant or on an additional instance. Each Cloud instance includes one tenant, and you can add tenants in your plan. See [Billing](../../07.enterprise/06.cloud/05.billing/index.md). Additional instances are available from sales. Cloud has no local development option.

## Connect your tools to the development environment

Each path below connects to the development environment of your stage. Create an [API token](../../07.enterprise/03.auth/api-tokens/index.md) for each environment, or use basic authentication in the open-source edition.

### With a coding agent

A coding agent writes flows, validates them against your instance, deploys them, and runs them, often without you opening the Kestra UI.

1. Install [Agent Skills](../../develop-with-ai/03.agent-skills/index.md) in your agent. They teach it to write valid flows and to operate Kestra with `kestractl`.
2. Connect the [Docs MCP Server](../../develop-with-ai/02.kestra-mcp-resources/index.md) so the agent looks up plugin schemas and docs instead of guessing.
3. Configure [`kestractl`](../../kestra-cli/kestractl/index.md) with a context for each environment, as shown in [In an editor](#in-an-editor).
4. To let the agent read and change resources on your instance directly, connect it to the [Kestra MCP Server](../../develop-with-ai/05.kestra-mcp-server/index.md) of the development instance. An administrator enables the server in the instance configuration.

The typical loop uses one connection to development and one to production. The agent iterates on development until the flow works, then deploys it to production through the [path to production](#move-to-production) of your stage. Use the Kestra MCP Server `instructions` setting to tell the agent what it may do on each instance.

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

## Move to production

Each stage moves flows to production its own way. See [Dev to Prod](../1.from-dev-to-prod/index.md) for the details of each path.

| Stage | Paths to production |
|---|---|
| 1. One instance, separate namespaces | Copy or move the flow to the production namespace, or deploy it with `kestractl` |
| 2. Git and CI/CD | A pull request, then CI deploys with `kestractl` |
| 3. Development tenant | Git and CI/CD, one deployment per tenant, or [Promote](../../07.enterprise/02.governance/promote/index.md) |
| 4. Development instance | One branch per environment, [`TenantSync`](../../version-control-cicd/04.git/index.md#git-tenantsync-and-namespacesync), or [Promote](../../07.enterprise/02.governance/promote/index.md) |

## Edit in production

Kestra lets you edit a flow in production and see the result right away, without a commit or a deployment. This isn't the recommended way to work, but it can help when you debug a problem that only happens in production.

If you do it, keep the guardrails in place:

- Kestra keeps every [revision](../../06.concepts/03.revision/index.md) of a flow, so you can compare changes and restore an earlier version.
- [RBAC](../../07.enterprise/03.auth/rbac/index.md) controls who can edit flows in production, and [audit logs](../../07.enterprise/02.governance/06.audit-logs/index.md) record who changed what (Enterprise Edition).
- Flows deployed from Git or CI/CD can carry the [`system.readOnly`](../../06.concepts/system-labels/index.md#systemreadonly) label, which disables editing in the UI. Bring any fix back to Git, or the next deployment overwrites it.

