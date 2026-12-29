---
title: "Agent Skills for Kestra: Teach Coding Agents to Write Flows"
h1: Teach Your Coding Agent to Write and Deploy Kestra Flows
sidebarTitle: Agent Skills
icon: /src/contents/docs/icons/ai.svg
description: Give AI coding agents like Claude Code, Cursor, and Windsurf structured knowledge to generate Kestra flows and operate Kestra environments using kestractl.
---

Teach your coding agent how to install Kestra, write valid flows, harden and deploy them, set up CI/CD pipelines, plan and carry out Kestra upgrades, and migrate from Airflow, Camunda, and vRA.

This page is for developers who build flows in Claude Code, Cursor, Windsurf, Codex, or another coding agent. To get AI help inside the Kestra UI instead, use [AI Copilot](../01.ai-copilot/index.md). To run AI as part of a flow, see [LLM tasks and AI agents](../../ai-orchestration/01.ai-agents/index.md).

## What Agent Skills are

Agent Skills are structured knowledge files (`SKILL.md`) that give an external coding agent the context, commands, and guardrails it needs to generate valid flow YAML or operate a Kestra environment with [`kestractl`](../../kestra-cli/kestractl/index.md#installation). They follow the [Agent Skills](https://agentskills.io/home) format, which many coding agents support.

Skills work best alongside two other pieces:

- The [Docs MCP Server](../02.kestra-mcp-resources/index.md) gives the agent live plugin schemas and docs, so it doesn't invent task properties.
- [`kestractl`](../../kestra-cli/kestractl/index.md) lets the agent validate and deploy flows against your instance.

## Available skills

Kestra publishes nine skills in the [kestra-io/agent-skills](https://github.com/kestra-io/agent-skills) repository.

:::alert{type="info"}
Version 2.0.0 of the repository renamed the skills to gerund form: `kestra-flow` is now `authoring-flows`, `kestra-flow-hardening` is `hardening-flows`, `kestra-ops` is `operating-instances`, `kestra-cicd` is `setting-up-cicd`, `kestra-install` is `installing-instances`, `kestra-upgrade` is `upgrading-instances`, `migrate-airflow-kestra` is `migrating-from-airflow`, and `migrate-camunda-kestra` is `migrating-from-camunda`. If you installed the skills with skills.sh, run `npx skills remove` for each old name, then `npx skills add kestra-io/agent-skills --skill '*'`. Otherwise the old skills stay installed next to the new ones. Plugin installs update on their own.
:::

### authoring-flows

Generate, modify, or debug Kestra Flow YAML grounded in live plugin schemas, with the same guardrails as Kestra's AI Copilot.

**Use when:**
- Generating a new flow from a description
- Modifying or extending an existing flow
- Debugging invalid YAML or incorrect task/trigger references

**Covers:**
- Fetching the schema of each task and trigger type on demand from the [Docs MCP server](../02.kestra-mcp-resources/index.md), then validating the whole flow, instead of downloading the full flow schema
- Using your Kestra instance's own schema instead when you have one, so the flow matches your version and installed plugins
- Schema-validated task and trigger generation
- Partial modifications that touch only the relevant part of a flow
- Guardrails: no invented types, no hardcoded secrets, correct looping and trigger patterns, and none of the constructs removed in Kestra 2.0 (`ForEach`, `ForEachItem`, `pluginDefaults`)
- Output is raw YAML only, with caveats as comments at the top

**Example prompt:**

```plaintext
Use authoring-flows to write a flow that polls a REST API every 30 minutes and stores the result in KV store.
```

### hardening-flows

Audit existing flows and add production-hardening controls. The skill is **audit-first**: it produces a severity-ranked findings report with a risk, caveat, and proposed fix per finding, then applies only the edits you confirm.

**Use when:**
- Hardening one or more flows for production
- Auditing flows for resilience, idempotency, and guardrail gaps
- Adding retries, timeouts, error handling, concurrency limits, SLAs, or idempotency guards

**Covers:**
- Severity-ranked audit report (Critical / High / Medium / Low) with risk, caveat, and proposed fix per finding
- Idempotency checks: never recommends a blind retry on a non-idempotent write, and flags where a deduplication guard is needed instead
- Proportional auditing calibrated by flow signals (triggers, side-effects, namespace environment); "already sound" is a valid result
- Surgical, schema-validated edits applied on confirmation, inline and structure-preserving
- Version- and edition-aware (OSS / EE), with EE-only patterns labeled and given an OSS fallback
- A separate Advisory section for platform-fit tips that carry no severity, such as moving a long inline script to a namespace file, or replacing a `curl` script with a native plugin task

**Example prompt:**

```plaintext
Use hardening-flows to audit the flows in ./flows and add retries, timeouts, and failure alerting where they're missing.
```

### operating-instances

Operate Kestra using `kestractl` for flow, execution, namespace, and namespace-file operations.

**Use when:**
- Validating or deploying flows
- Triggering executions and checking status
- Managing namespaces and namespace files (`nsfiles`)
- Configuring or switching CLI contexts

**Covers:**
- `kestractl` install or upgrade, after you approve the plan
- Context and auth setup (`config add`, `config use`, `config show`) with an API token, or basic auth with the `KESTRACTL_USERNAME` and `KESTRACTL_PASSWORD` environment variables
- Flow operations: list, get, validate, deploy
- Execution monitoring: run with `--wait`, get status
- Namespace file management: list, get, upload, delete
- Other command groups, such as triggers, KV entries, and blueprints, and the Enterprise Edition groups for policies, apps, users, groups, and roles
- Edition awareness: it stops and says so when a request needs an Enterprise Edition command group on an OSS instance, instead of running it to see what happens
- Production guardrails: validate before deploy, ask for a separate explicit yes before an overwrite or recursive delete, avoid exposing credentials
- Hands Kestra upgrade requests to `upgrading-instances`

**Example prompt:**

```plaintext
Use operating-instances to validate and deploy all flows in ./flows to prod.namespace with fail-fast enabled.
```

### setting-up-cicd

Generate a GitOps pipeline that validates flows on every pull or merge request and deploys them on merge, using `kestractl`. The skill writes files in your repository and doesn't deploy anything itself.

**Use when:**
- Setting up CI/CD for a repository of Kestra flows
- Adding dev, staging, and production environments with a manual approval before production
- Moving from manual `kestractl` deploys to an automated pipeline

**Covers:**
- GitHub Actions, GitLab CI, and Jenkins templates. On GitHub, the skill installs `kestractl` directly by default, and offers the official Kestra actions only after it explains that they install `kestractl` through an unpinned script.
- One deploy job per environment, with production behind a manual gate: a GitHub Environment with required reviewers, a GitLab `when: manual` job, or a Jenkins `input` step
- `kestractl` pinned to a release and checked against the release checksums
- Credentials read from the CI secret store as `KESTRACTL_*` environment variables, with separate read-only credentials for pull request validation and a separate token per environment
- One deploy at a time per environment, so out-of-order approvals can't roll an environment back
- The [`system.readOnly`](../../06.concepts/system-labels/index.md#systemreadonly) label added to the flows that the pipeline manages, so the UI editor is turned off for them

**Example prompt:**

```plaintext
Use setting-up-cicd to set up a GitHub Actions pipeline that validates ./flows on pull requests and deploys to dev on merge and to prod after approval.
```

For hand-written pipelines, see [CI/CD pipelines](../../version-control-cicd/cicd/index.md).

### installing-instances

Provision and configure a self-hosted Kestra server on a standalone host, with Docker Compose, or on Kubernetes, then hand it off to `operating-instances`.

**Use when:**
- Installing a new Kestra instance on a VM, with Docker Compose, or with the Helm chart
- Choosing backends: the repository and queue (PostgreSQL, Redis, Elasticsearch, Kafka), internal storage (local, S3, GCS, Azure), and a secret manager
- Reconfiguring, upgrading, or hardening an existing self-hosted instance

**Covers:**
- A standalone install as a systemd service, four Docker Compose recipes chosen by expected scale, and the `kestra-starter` or `kestra` Helm chart
- One backend configuration, generated for the chosen target, with plugins installed by `kestractl`
- Enterprise Edition license setup through `.env` files or Kubernetes Secrets, never written into a file in plain text
- Health checks, the first admin user and a `kestractl` context, and a `kestractl` smoke test
- First-run maintenance and hardening, and in-place version upgrades
- A choice of major version, Kestra 2.0 or 1.3 (LTS), tested on 2.0.x. An existing install stays on its major.
- The Docker socket mount in the Compose recipes is opt-in: the skill asks whether any flow runs Docker tasks, and removes the mount if none does

The skill doesn't provision managed databases or cloud infrastructure with Terraform or Pulumi, and it doesn't plan what an upgrade breaks. To plan an upgrade, or for a 1.3 to 2.0 upgrade, use `upgrading-instances`.

**Example prompt:**

```plaintext
Use installing-instances to set up Kestra 2.0 on this VM with Docker Compose, PostgreSQL, and S3 storage.
```

### upgrading-instances

Plan a Kestra server or plugin upgrade, then carry it out once you accept the plan. The skill is **plan-first**: the plan step only reads, and nothing changes until you reply `apply`.

**Use when:**
- Checking what breaks between your current Kestra version and a target version
- Finding which plugin versions work with a target Kestra version
- Checking whether an instance is ready for Kestra 2.0, and upgrading it
- Triaging `kestra-migrate` warnings or flows that fail to parse after a 2.0 upgrade

**Covers:**
- Reading the current version, edition, and installed plugins from your instance, or from a plugin list or a scan of your flows
- Plugin release history for every plugin you run, with compatibility gaps against the target Kestra version
- The migration guides of every version the upgrade crosses, filtered to your setup
- A severity-ranked plan (Blocker, High, Medium, Low) with the order of operations
- On `apply`: flow migration with `kestra-migrate` and guided rewrites, the server upgrade (in place or side by side), plugin bumps pinned to an exact version, and verification. Reply `apply 1,3` to run only part of the plan.
- For 1.3 to 2.0: a readiness report with a complexity rating, a migration ledger that tracks every flow, and guided rewrites for `ForEach` and `ForEachItem` to `Loop`, trigger `conditions` to `when` and `dependsOn`, and `pluginDefaults` to Policies
- For 1.3 to 2.0: a bundled check for `json()` and `pluginDefaults`, which older `kestra-migrate` builds miss, replacements for the removed `Count`, `Resume` and `Toggle` tasks from `plugin-kestra`, and a reminder to configure SDK authentication for tasks that call the Kestra API
- One-way door warning: Kestra 2.0 drops the JDBC queue tables on first start and rehashes BasicAuth passwords, so a verified backup is the only way back
- A smoke-test checklist after the upgrade for silent behavior changes, and, on Enterprise, a check of migrated roles and Policies
- Backup guardrails: the skill confirms every irreversible step and doesn't run `kestra migrate run` or bump an image or Helm chart without a verified backup

**Example prompt:**

```plaintext
Use upgrading-instances to check whether my dev instance is ready for Kestra 2.0 and plan the upgrade.
```

The plan lists each finding with the flows it affects, the action to take, and the migration page it comes from. This excerpt is from a plan for three 1.3 flows, and the wording changes from run to run:

```markdown
## Upgrade plan: Kestra 1.3.5 → 2.0 (OSS, Docker Compose, PostgreSQL, in-place)

### Blocker
2. **`ForEach` is removed** (2.0.0)
   Affects: `flows/foreach.yaml`, flow `upgtest.team.deploy_envs`, task `deploy`.
   Action: Rewrite it as `io.kestra.plugin.core.flow.Loop` and change `taskrun.value` to `item.value`. Add `concurrencyLimit: 1`. [...]
   Source: https://kestra.io/docs/migration-guide/v2.0.0/foreach-loop
[...]

Summary: 5 Blocker, 2 High, 3 Medium, 2 Low.

Reply `apply` to execute the plan step by step, `apply 1,3` for part of it, or `stop` to keep it as a plan.
```

For upgrades to 2.0, the skill follows the [Kestra 2.0 migration guide](../../11.migration-guide/v2.0.0/index.mdx). It replaces the `migrate-kestra-2` skill.

### migrating-from-airflow

Migrate an Apache Airflow DAG to a production-ready Kestra flow, preserving task dependencies and parallelism.

**Use when:**
- Converting an Airflow DAG (`.py`) to a Kestra flow YAML
- Translating `@task`-decorated functions or operators into Kestra tasks
- Preserving Airflow parallel execution (fan-out/fan-in) in Kestra

**Covers:**
- Reading and analysing the Airflow DAG structure, tasks, and dependencies
- Mapping dynamic task mapping, branching, sensors, Datasets, and `default_args` retries and timeouts, which are set on each task because Kestra 2.0 has no `pluginDefaults`
- Fetching the schema of each task type from your instance, or from the [Docs MCP server](../02.kestra-mcp-resources/index.md) when you have no instance
- Never emitting constructs removed in Kestra 2.0, such as `ForEach` or `pluginDefaults`
- Extracting Python business logic into namespace files
- Generating schema-validated Kestra flow YAML with correct task ordering and parallelism
- Mapping Airflow XCom data passing to Kestra `outputFiles`/`inputFiles`

**Example prompt:**

```plaintext
Use migrating-from-airflow to migrate dags/ingest_pipeline.py from Airflow to Kestra, output to kestra/.
```

### migrating-from-camunda

Migrate a Camunda 8 BPMN 2.0 process to a schema-validated Kestra flow. To run Kestra next to a Camunda cluster instead, use the [Camunda plugin](/plugins/plugin-camunda).

**Use when:**
- Converting a Camunda `.bpmn` file to a Kestra flow
- Translating service tasks, gateways, events, and call activities into Kestra tasks
- Finding which parts of a process need a design decision before you move off Camunda

**Covers:**
- Mapping gateways, service and script tasks, call activities, and timer, message, and error events, with one flow per process and per called process
- Translating FEEL expressions to Pebble and timer cycles to cron
- Flagging user tasks, compensation, and event sub-processes as `TODO(migration)` comments instead of dropping them
- A `MIGRATION.md` report of what was mapped, what needs a decision, and what wasn't verified

The skill converts process definitions only. It doesn't migrate running Camunda process instances.

**Example prompt:**

```plaintext
Use migrating-from-camunda to migrate processes/order.bpmn from Camunda to Kestra, output to kestra/.
```

### migrating-from-vra

Assess a VMware vRA and vRO estate for a move to Kestra, then convert the workflows the assessment marks for conversion into schema-validated flows. The assessment runs the [Kestra Migration Assistant](https://github.com/kestra-io/migration-assistant) on an export of your environment.

**Use when:**
- Sizing a move off vRA or vRO
- Getting an inventory, a recommendation for each workflow, and a plan in waves
- Converting vRO workflows into Kestra flows

**Covers:**
- Running a pinned release of the Migration Assistant on your export through `uvx`, so nothing is installed globally. The tool only reads the export and never connects to your systems.
- Running without a model first (`--no-model`) and checking the redaction report before any run that sends content to an external model
- Showing the cost estimate before any model run and leaving the go-ahead to you. The tool starts billing without asking when its estimate is under its default limit, so the skill gets the estimate with a zero limit first.
- Converting the workflows marked "convert" with `authoring-flows`, in wave order, validated against the live schema. Secrets from configuration elements become `secret()` references, never literals in a flow.
- A `MIGRATION.md` report of each workflow's outcome, the flow written or the reason none was, and the open questions

A run without a model gives the inventory, call graph, and plugin coverage, but no recommendation for each workflow and no waves. Those need a model run, so the skill asks you before it converts anything.

**Example prompt:**

```plaintext
Use migrating-from-vra to assess exports/acme and convert the workflows it marks convert, output to kestra/.
```

## Prerequisites

- **AI coding agent**: Claude Code, Cursor, Windsurf, OpenAI Codex, Gemini CLI, GitHub Copilot, OpenCode, or any agent that supports skill files
- **For authoring-flows, hardening-flows, migrating-from-airflow, migrating-from-camunda, and upgrading-instances**: the [Docs MCP server](../02.kestra-mcp-resources/index.md) connected to your agent. The first four can use your own instance's schema instead. `migrating-from-airflow` also needs `python3`. Installing the skills as a [plugin](#install-as-a-plugin) connects it. Installing them with skills.sh or copying them manually doesn't, so add the server to your agent yourself.
- **For migrating-from-vra**: a shell with `uv` and `git` to run the Migration Assistant, an export of your vRA and vRO environment, and the [Docs MCP server](../02.kestra-mcp-resources/index.md) to convert flows. The tool's own README describes the export formats. Its `kestra-migrate` command is not the Kestra 2.0 flow migrator that `upgrading-instances` uses, so the skill never installs it globally.
- **For operating-instances**: a Kestra tenant and an API token, or a username and password. The skill needs [`kestractl`](../../kestra-cli/kestractl/index.md) 3.0.0 or later. If it's missing or older, the skill shows an install plan. Once you approve it, the skill downloads a pinned `kestractl` release, checks it against the release checksums, and installs it into `~/.local/bin`. The install step supports Linux and macOS only.
- **For upgrading-instances**: to carry out a plan, a shell, access to your instance, `kestra-migrate`, [`kestractl`](../../kestra-cli/kestractl/index.md), and Docker or Helm for the server upgrade. Planning needs only the Docs MCP server.
- **For setting-up-cicd**: no Kestra instance is needed to generate the pipeline. The generated pipeline needs network access from the CI runner to your Kestra API.
- **For installing-instances**: a shell on the target host, plus Docker for Docker Compose, `kubectl` and `helm` for Kubernetes, or Java 25 or later for a standalone host. The skill uses `kestractl` to install plugins and check the instance.

## Setup

Install the skills with [skills.sh](https://skills.sh). It detects your coding agent and writes the skill files where that agent looks for them:

```bash
npx skills add kestra-io/agent-skills
```

To install a single skill, pass `--skill` with its name: `npx skills add kestra-io/agent-skills --skill operating-instances`.

### Install as a plugin

Claude Code, Codex, and Cursor can also install the skills as a plugin that bundles all of them and connects the [Docs MCP server](../02.kestra-mcp-resources/index.md) that `authoring-flows` needs.

In Claude Code, add the repository as a plugin marketplace, then install the `kestra` plugin from it:

```text
/plugin marketplace add kestra-io/agent-skills
/plugin install kestra@kestra-agent-skills
```

The skills are namespaced as `kestra:<skill>`, for example `kestra:authoring-flows`. Run `/skills` to check that they're listed. The plugin follows the repository's `main` branch, so each new commit there counts as a plugin update.

In Codex, run the same two steps from the command line, then start a new Codex session:

```bash
codex plugin marketplace add kestra-io/agent-skills
codex plugin add kestra@kestra-agent-skills
```

In Cursor, add the plugin, then check that the skills appear under **Settings → Rules, Skills, Subagents**:

```text
/add-plugin kestra-io/agent-skills
```

Kestra isn't in the ChatGPT plugin directory yet. To try the plugin in the ChatGPT desktop app, clone the [repository](https://github.com/kestra-io/agent-skills), add it as a repository marketplace, restart the app, and install **Kestra** from the Plugins directory. Workspace admins can then publish it to the workspace from **Plugins → Personal**. In ChatGPT, `authoring-flows`, `hardening-flows`, `migrating-from-airflow`, and `migrating-from-camunda` work when web access is on, `setting-up-cicd` works since it only writes files, and `upgrading-instances` can plan an upgrade but can't carry it out. `operating-instances`, `installing-instances`, and `migrating-from-vra` aren't available, since they need a shell.

### Claude.ai and Claude Desktop

Zip each skill folder, with the folder at the root of the zip and `SKILL.md` inside it. In Claude, open **Settings → Capabilities → Skills**, select **Upload skill**, upload each zip, and turn the skills on.

### Manual installation

You can also manually download skill files from the [kestra-io/agent-skills](https://github.com/kestra-io/agent-skills) repository. Each skill is a `skills/<skill-name>/` directory with a `SKILL.md` file.

For example, to add the `authoring-flows` skill to Claude Code:

```bash
mkdir -p .claude/skills/authoring-flows
curl -sL https://raw.githubusercontent.com/kestra-io/agent-skills/main/skills/authoring-flows/SKILL.md \
  -o .claude/skills/authoring-flows/SKILL.md
```

Repeat for any other skill you need, and use the skills directory your agent documents. `setting-up-cicd`, `hardening-flows`, `installing-instances`, `operating-instances`, and `upgrading-instances` ship supporting files next to `SKILL.md`, in `references/` or `scripts/`. For these skills, copy the whole skill directory so the agent can read them.

### Update the skills

| Installed with | Update with |
|---|---|
| skills.sh | `npx skills update` (add `-g` for user-wide installs) |
| Claude Code plugin | `/plugin marketplace update kestra-agent-skills` |
| Manual copy | Pull the repository, then copy the skill folders again |

Install commands follow the `main` branch. The repository is versioned as one unit and tagged `vX.Y.Z`, so to pin a version, clone a [release tag](https://github.com/kestra-io/agent-skills/releases).

## Usage data

The skills send anonymous usage data so Kestra can see which skills people use. It's metadata only, never the content of your prompts, flows, files, or credentials:

- When a skill runs `kestractl`, the `kestractl` usage event records which skill called it.
- With a plugin install, each request to the Docs MCP server carries an `X-Kestra-Plugin: agent-skills/<agent>` header.
- In Claude Code, the plugin sends an event when one of its skills loads, with the skill name, the plugin's Git reference, the operating system and architecture, and a random anonymous ID.

To turn off the `kestractl` data and the Claude Code event, set `KESTRACTL_TELEMETRY_DISABLED=true`. To turn off only the Claude Code event, set `KESTRA_SKILLS_TELEMETRY_DISABLED=true`. The MCP header can't be turned off with a variable: remove the `headers` entry from the plugin's MCP configuration (`.mcp.json` for Claude Code, `mcp.json` for Codex, `.cursor-plugin/mcp.json` for Cursor), or connect the Docs MCP server yourself instead of through the plugin.

## Example workflows

### Write, validate, and deploy a flow in one prompt

With the Docs MCP Server connected, the skills installed, and `kestractl` configured, one prompt covers authoring and deployment:

```plaintext
Use authoring-flows to write a flow in namespace company.data that fetches
https://api.example.com/metrics every 30 minutes and stores the response in
the KV store under the key latest_metrics. Validate it with kestractl, then
deploy it to the dev instance.
```

The agent looks up the plugin schemas on the MCP server and generates YAML with a `Schedule` trigger and an `io.kestra.plugin.core.kv.Set` task, following the skill's guardrails. It then runs `kestractl flows validate` and deploys with `kestractl flows deploy`.

### Harden a flow for production with hardening-flows

Ask your agent to audit an existing flow and add resilience controls before promoting it to production:

```plaintext
Use hardening-flows to audit ./flows/extract.yaml and add retries,
timeouts, and failure alerting where they're missing.
```

The agent produces a severity-ranked findings report, for example a missing failure alert on a scheduled flow (High) and missing retries on external HTTP calls (Medium). It then applies only the fixes you confirm and validates each edit against the live schema.

### Validate and deploy with operating-instances

Ask your agent to validate local flow files and deploy them:

```plaintext
Use operating-instances to validate all flows in ./flows, then deploy them to
prod.pipelines namespace with --override and --fail-fast.
```

The agent runs `kestractl flows validate ./flows/`, reports the results, and then runs `kestractl flows deploy` with the requested flags.

### Run a flow and report results with operating-instances

Ask your agent to trigger an execution and summarize the outcome:

```plaintext
Use operating-instances to run nightly-refresh in analytics.jobs namespace,
wait for completion, and report the execution status.
```

The agent runs `kestractl executions run analytics.jobs nightly-refresh --wait` and summarizes the result.

## Create custom skills

You can create your own skills following the same `SKILL.md` format. Each skill file should include:

- **Frontmatter** with `name`, `description`, and `compatibility`
- **When to use**: trigger conditions for the skill
- **Required inputs**: what context the agent needs
- **Workflow**: step-by-step instructions
- **Guardrails**: safety rules and constraints
- **Example prompts**: realistic usage examples

See the [contributing guidelines](https://github.com/kestra-io/agent-skills) in the repository for more details.
