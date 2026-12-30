---
title: "AI Copilot in Kestra: Build, Debug, and Plan Flows"
h1: Build, Debug, and Plan with AI Copilot in the Kestra UI
description: Use Kestra AI Copilot to build and edit flows, diagnose failed executions, and run approved multi-step plans from a chat sidebar in the Kestra UI.
sidebarTitle: AI Copilot
icon: /src/contents/docs/icons/ai.svg
version: ">= 2.0.0"
docId: ai-copilot
---

Build and edit flows, diagnose failed executions, and run multi-step plans from a chat sidebar in the Kestra UI.

This page is for anyone who works in the Kestra UI. Administrators who need to enable Copilot or choose its model can go straight to [Configure an LLM provider](#configure-an-llm-provider). If you write flows in Claude Code, Cursor, or another coding agent instead, see the [Docs MCP Server](../02.kestra-mcp-resources/index.md) and [Agent Skills](../03.agent-skills/index.md).

Open Copilot with the **AI** button in the top toolbar. Click **New chat +** to start a conversation, or use **Recents** to return to a previous one. Conversations last for the browser session. Type a prompt, or click the microphone button to dictate it.

## Modes

Choose a mode from the dropdown at the bottom left of the chat panel:

| Mode | What it does |
|---|---|
| **Ask** | Answers questions about Kestra from the documentation, and diagnoses failed executions from their logs. Ask mode doesn't change anything. |
| **Edit** | Generates and edits YAML for flows, apps, unit tests, and dashboards. Copilot proposes each change and applies it only after you approve. |
| **Plan** | Proposes a numbered plan for a multi-step task. Nothing runs until you approve the plan, and each step that changes a resource asks for confirmation again. |

You can switch modes at any point; Copilot keeps the conversation history.

In the Enterprise Edition, Edit mode only drafts what you could save yourself: a flow needs `CREATE` or `UPDATE` on `FLOW`, and the same applies to apps (`APP`), dashboards (`DASHBOARD`), and unit tests (`TESTSUITE`, plus `VIEW` on the flow). See the [Kestra MCP Server tools](../05.kestra-mcp-server/index.md#tools), which apply the same rule.

| If you want to… | Use |
|---|---|
| Build, modify, or refactor a flow | Edit |
| Diagnose a failed execution | Ask |
| Ask about Kestra features, plugins, or configuration | Ask |
| Complete a multi-step task with approval at each step | Plan |

## Context

When you open the panel, Copilot attaches the resource you are viewing as context. Attached resources appear as pills above the input. Remove a pill to narrow Copilot's focus; the transcript records each addition and removal.

You can attach these resources as context:

- Flow
- Namespace
- Execution
- Dashboard
- App
- Test suite
- Blueprint
- Plugin

Copilot also reads namespace metadata, such as Policies, Variables, Secrets, and key-value pairs. A prompt like "Create a task that integrates with MongoDB" can then reuse the credentials and variables configured in that namespace.

## Confirmation

In Edit and Plan modes, any action that changes a resource, such as creating or updating a flow or restarting an execution, waits for your confirmation. The confirmation prompt has an optional field to steer the next step.

- In Edit mode, rejecting an action returns you to the conversation.
- In Plan mode, rejecting the plan, or any action after you approved it, stops the plan.

## Build flows with Edit mode

Open the Copilot sidebar, select **Edit** mode, and describe what you want to build. Copilot searches for the right plugins, generates YAML, and validates it before proposing the change, so the flow is marked **Valid** when you see the proposal. After you accept a change, keep iterating: add triggers, adjust tasks, or refactor a section. Copilot changes only the part you ask about.

**Step 1: Build the initial flow**

```txt
Create a flow that downloads a CSV from S3 and loads it into Postgres
```

![AI Copilot Edit mode showing the Copilot searching plugins and proposing a validated S3-to-Postgres flow](./edit-step-1-build.png)

The Copilot searches for the S3 and Postgres plugins, authors the flow with secrets referenced via `{{ secret('...') }}`, and presents the proposal as a draft card. Select **Apply** to save it, or **Open in editor** to edit it first. To see what the draft changes before you apply it, use the [Graph tab](#review-a-flow-change).

**Step 2: Add error handling**

```txt
Add error handling that sends a Slack alert if any task fails
```

![AI Copilot Edit mode showing the Copilot adding an errors block with a Slack webhook task without touching the existing tasks](./edit-step-2-errors.png)

The Copilot adds an `errors` block and leaves the existing `download_from_s3` and `load_to_postgres` tasks unchanged. The Copilot explains what it changed before presenting the proposal.

**Step 3: Parameterize hardcoded values**

```txt
Parameterize the S3 bucket name and Postgres table as flow inputs
```

![AI Copilot Edit mode showing the Copilot adding an inputs block and wiring the values through the flow, with Flow and Namespace context pills attached](./edit-step-3-inputs.png)

The Copilot reads the current flow (note the `read-flow` step in the sidebar), adds an `inputs` block with `s3_bucket`, `s3_key`, and `postgres_table`, and rewires the hardcoded values to `{{ inputs.* }}` references throughout the flow. The flow and namespace context pills are attached automatically while working inside the editor.

### Review a flow change

<!-- TODO(runtime test + screenshot): kestra-ee#12605 documented from source (kestra#22893, merged 2026-11-19). Check the Graph tab and the apply dialog on a develop image with a working LLM provider, and add a screenshot of the Graph tab with added, changed, and removed tasks. -->

A valid flow draft card has a **YAML** tab and a **Graph** tab. The **Graph** tab shows the flow topology with each task and trigger marked by what the draft does to it. The draft is compared with the flow open in the editor, or with the saved flow when you're on another page. For a new flow, every task is added.

| Mark | Meaning |
|---|---|
| Added | The task or trigger is new. |
| Changed | Same ID and position, with different properties. |
| Renamed | Same task under a new ID, with the same properties and child tasks. A task whose ID and properties both change shows as removed and added. |
| Moved | Same task in another block, such as from `tasks` to `errors`, or into a different flowable task. |
| Removed | The task or trigger is no longer in the flow. |

Above the graph, a summary counts each kind of change and the unchanged tasks. If the graph can't be drawn, use the **YAML** tab instead.

Selecting **Apply** opens a confirmation with the same summary and a text diff of the YAML. Applying saves the draft as a [draft revision](../../06.concepts/03.revision/index.md#draft-revisions): triggers and subflows ignore it until you publish it.

Each applied change is saved as a revision. You can track the full edit history from the **Revisions** tab, or use [Git sync](../../version-control-cicd/04.git/index.md) to push revisions to your repository.

## Ask mode

Use Ask mode to ask natural-language questions about Kestra without generating any code. Ask mode grounds its answers in the Kestra documentation and can analyze execution failures by reading the execution logs directly.

**Diagnosing a failed execution**

When you open the Copilot from a failed execution view, the execution is automatically attached as context. Ask "Why did this execution fail?" and the Copilot reads the execution metadata and logs, then gives a structured answer: which task failed, the root-cause error, and what to fix.

![AI Copilot Ask mode showing the Copilot diagnosing a failed execution by reading logs and identifying missing secrets, with the execution and namespace context pills attached](./ask-mode-diagnose.png)

In the example above, the Copilot ran `read-execution` and `read-execution-logs`, identified that the `download_from_s3` task failed due to `SecretNotFoundException`, and listed the secrets to create before running the flow again.

Other example questions:

- "What is the difference between a Worker Group and a Task Runner?"
- "How do I configure namespace-level Policies?"
- "What secrets and variables are available in this namespace?" (with a namespace attached as context)

Start in Ask mode to understand your options, then switch to Edit or Plan to act on the answer.

## Plan mode

Use Plan mode for tasks with several ordered steps that you want to review before anything runs. Copilot presents the whole plan as a numbered list and waits. Select **Approve & execute** to run it, or **Reply to revise** to send feedback and get a revised plan.

![AI Copilot Plan mode showing a proposed ELT pipeline plan with four numbered steps and an Approve & execute button](./plan-mode.png)

In the example above, the prompt "Build an ELT pipeline: extract from Salesforce, transform with dbt on DuckDB, load into Snowflake, and send a Slack summary on completion or failure" produced a four-step plan. The `company.team` namespace pill is attached, so Copilot can use the plugins and credentials available in that namespace.

After you approve the plan, Copilot carries it out one step at a time. Each step that changes a resource asks for confirmation. Rejecting one stops the plan.

Use Plan mode for tasks like:

- Building a multi-stage pipeline where you want to review the structure before any YAML is generated
- Migrating flows from one pattern to another, for example from `ForEach` to the Loop task
- Setting up namespaces, variables, and RBAC in sequence for a new team

## Fix with AI

From the **Logs** and **Gantt** views of an execution, open the three-dot menu on a failed task and select **Fix with AI**. The flow editor opens with Copilot in Edit mode, loaded with the error context and ready to propose a fix.

## Generate a unit test

On a flow page, open the three-dot menu and select **Generate a unit test**. Copilot opens a new chat and sends a prompt for that flow. It reads the flow's source and drafts a [unit test](../../07.enterprise/02.governance/unit-tests/index.md) that mocks tasks calling external systems and asserts the outputs of the tasks that do the work. The draft appears as a card in the chat. Nothing is saved until you apply it.

- Select **Open in editor** to review and edit the draft in the test editor before you save it.
- Select **Apply** to create the test and open it. If a test with the same namespace and ID already exists, Apply overwrites it after you confirm.

To change the draft, reply in the chat, for example "Add a test case where the API returns an empty list."

The menu entry appears if you have the `TESTSUITE` `CREATE` permission on the flow's namespace. Overwriting an existing test also requires `TESTSUITE` `UPDATE`. Unit tests are available in Enterprise Edition and Kestra Cloud.

## Starter prompts

:::collapse{title="Edit mode prompts"}
```markdown
- Create a flow that runs a dbt build command on DuckDB
- Create a flow cloning https://github.com/kestra-io/dbt-example Git repository from a main branch, then add a dbt CLI task using DuckDB backend that will run dbt build command for that cloned repository using my_dbt_project profile and dev target. The dbt project is located in the root directory so no dbt project needs to be configured.
- Create a flow that sends a POST request to https://dummyjson.com/products/add
- Send a POST request to https://dummyjson.com/products/add
- Write a Python script that sends a POST request to https://dummyjson.com/products/add
- Write a Node.js script that sends a POST request to https://dummyjson.com/products/add
- Create a flow with a Python script that fetches weather data for New York City
- Make a REST API call to https://kestra.io/api/mock and allow failure
- Create a flow that logs "Hello from AI" to the console
- Create a flow that returns Hello as output
- Create a flow that outputs Hello as value
- Run a flow every 10 minutes
- Run a flow every day at 9 AM
- Run a shell command echo 'Hello Docker' in a Docker container
- Run a command python main.py in a Docker container
- Run a script main.py stored as namespace file
- Build a Docker image from an inline Dockerfile and push it to a GitHub Container Registry
- Build a Docker image from an inline Dockerfile and push it to a DockerHub Container Registry
- Create a flow that adds a string KV pair called MYKEY with value myvalue to namespace company
- Fetch value for KV pair called MYKEY from namespace company
- Create a flow that downloads a file mydata.csv from S3 bucket named mybucket
- Create a flow that downloads all files from the folder kestra/plugins/ from S3 bucket mybucket in us-east-1
- Send a Slack notification that approval is needed and Pause the flow for manual approval
- Send a Slack alert whenever any execution from namespace company fails
- Fetch value for string kv pair called mykey from Redis
- Fetch value for mykey from Redis
- Set value for mykey in Redis to myvalue
- Sync all flows and scripts for selected namespaces from Git to Kestra
- Create a flow that clones a Git repository and runs a Python script
- Export a Postgres table called mytable to a CSV file
- Query a Postgres table called mytable
- Find documents in a MongoDB collection called mycollection
- Load documents into a MongoDB mycollection using a file from input mydata
- Trigger an Airbyte connection sync and retry it up to 3 times
- Run an Airflow DAG called mydag
- Orchestrate an Ansible playbook stored in Namespace Files
- Run a DuckDB query that reads a CSV file
- Fetch AWS ECR authorization token to push Docker images to Amazon ECR
- Run a flow whenever 5 records are available in Kafka topic mytopic
- Submit a run for a Databricks job
```
:::

:::collapse{title="Ask mode prompts"}
```markdown
- Why did this execution fail? (attach the execution as context)
- What secrets and variables are available in this namespace? (attach the namespace as context)
- What is the difference between a Worker Group and a Task Runner?
- What plugins are available for working with Kafka?
- How do I configure RBAC so developers can run flows but not edit them?
- What is the best way to handle retries for a flaky HTTP API?
- How do I pass outputs from one task to the next?
- What does the errors block do and when should I use it?
- How do I schedule a flow to run only on weekdays?
- What is the difference between Namespace Variables and the KV Store?
```
:::

:::collapse{title="Plan mode prompts"}
```markdown
- Build an ELT pipeline: extract from Salesforce, transform with dbt on DuckDB, load into Snowflake, and send a Slack summary on completion or failure
- Migrate all ForEach tasks in this flow to use the Loop task
- Add retry logic, error notifications, and a timeout to every task in this flow
- Set up namespaces for dev, staging, and prod with RBAC roles for the engineering team
- Create a flow that ingests data from five different S3 paths in parallel, merges the results, and loads them into BigQuery
```
:::

## Configure an LLM provider

Copilot needs an LLM provider. Add providers under `kestra.ai.providers` in your Kestra configuration. An open-source instance with no provider uses the [free tier](#free-tier) until you add one. Without a provider or the free tier, the Copilot panel opens with a notice that no provider is configured, and its prompt box, mode selector, and suggestions stay disabled.

Copilot supports Amazon Bedrock, Anthropic, Azure OpenAI, DeepSeek, Google Gemini, Google Vertex AI, Mistral, OpenAI, OpenRouter, and open-source models served by Ollama, in both the open-source and Enterprise editions. This example registers Gemini:

```yaml
kestra:
  ai:
    providers:
      - id: gemini
        display-name: Gemini
        type: gemini
        configuration:
          api-key: YOUR_GEMINI_API_KEY
          model-name: gemini-3.5-flash-lite
```

If you need another provider, [contact us](https://kestra.io/demo).

For every configuration property, including generation parameters, extended reasoning, request timeouts, mTLS, and custom headers, see the [AI Copilot configuration reference](../../configuration/06.enterprise-and-advanced/index.md#ai-copilot).

:::alert{type="info"}
Legacy single-provider configurations (`kestra.ai.type` plus a provider block) still work. Use the `providers` array to register several providers and choose a default.
:::

### Free tier

When an open-source instance has no provider configured, Copilot uses a free tier hosted by Kestra. It appears as **Kestra (free tier)** in the Copilot panel, which shows how much of the free allowance is left.

On the free tier, Copilot sends your prompts, the flow YAML you're editing, and tool results to `api.kestra.io`. Tool results can include flow source and execution logs. To keep this data on your instance, configure your own provider, or turn the free tier off:

```yaml
kestra:
  ai:
    free-tier:
      enabled: false
```

Kestra uses the free tier only when no provider is declared. If a declared provider can't start, for example because of an invalid API key, Copilot is unavailable instead of falling back to the free tier.

:::alert{type="info"}
In Enterprise Edition, the free tier is off by default. Set `kestra.ai.free-tier.enabled: true` to use it.
:::

### Register multiple providers

Register several providers and mark one with `is-default: true`. Users can switch between them from the model dropdown in the Copilot panel.

```yaml
kestra:
  ai:
    providers:
      - id: gemini
        display-name: Gemini - Private
        type: gemini
        configuration:
          model-name: gemini-3.5-flash-lite
          api-key: YOUR_GEMINI_API_KEY
      - id: gpt
        display-name: OpenAI
        type: openai
        is-default: true
        configuration:
          model-name: gpt-5-mini
          api-key: YOUR_OPENAI_API_KEY
```

### Provider examples

Each example below shows the minimum configuration for one provider.

#### Amazon Bedrock

```yaml
kestra:
  ai:
    providers:
      - id: bedrock
        display-name: Amazon Bedrock
        type: bedrock
        configuration:
          model-name: amazon.nova-lite-v1:0
          access-key-id: BEDROCK_ACCESS_KEY_ID
          secret-access-key: BEDROCK_SECRET_ACCESS_KEY
```

#### Anthropic

Anthropic does not accept an `api-key` configuration field. Set the `ANTHROPIC_API_KEY` environment variable on the Kestra server instead.

```yaml
kestra:
  ai:
    providers:
      - id: anthropic
        display-name: Anthropic
        type: anthropic
        configuration:
          model-name: claude-opus-4-5
```

#### Azure OpenAI

```yaml
kestra:
  ai:
    providers:
      - id: azure-openai
        display-name: Azure OpenAI
        type: azure-openai
        configuration:
          model-name: gpt-4o-2024-11-20
          api-key: AZURE_OPENAI_API_KEY
          tenant-id: AZURE_TENANT_ID
          client-id: AZURE_CLIENT_ID
          client-secret: AZURE_CLIENT_SECRET
          endpoint: "https://your-resource.openai.azure.com/"
```

#### DeepSeek

```yaml
kestra:
  ai:
    providers:
      - id: deepseek
        display-name: DeepSeek
        type: deepseek
        configuration:
          model-name: deepseek-chat
          api-key: DEEPSEEK_API_KEY
          base-url: "https://api.deepseek.com/v1"
```

#### Google Gemini

```yaml
kestra:
  ai:
    providers:
      - id: gemini
        display-name: Google Gemini
        type: gemini
        configuration:
          model-name: gemini-3.5-flash-lite
          api-key: YOUR_GEMINI_API_KEY
```

#### Google Vertex AI

Vertex AI authenticates with Application Default Credentials, so there is no `api-key` field. Configure ADC on the Kestra server, for example with the `GOOGLE_APPLICATION_CREDENTIALS` environment variable or Workload Identity.

```yaml
kestra:
  ai:
    providers:
      - id: vertex
        display-name: Google Vertex AI
        type: googlevertexai
        configuration:
          model-name: gemini-3.5-flash-lite
          project: GOOGLE_PROJECT_ID
          location: us-central1
```

#### Mistral

```yaml
kestra:
  ai:
    providers:
      - id: mistral
        display-name: Mistral
        type: mistralai
        configuration:
          model-name: mistral-small-latest
          api-key: MISTRALAI_API_KEY
          base-url: "https://api.mistral.ai/v1"
```

#### Ollama

```yaml
kestra:
  ai:
    providers:
      - id: ollama
        display-name: Ollama
        type: ollama
        configuration:
          model-name: llama3
          base-url: http://localhost:11434
```

If Kestra runs in a container and Ollama runs on the host, `localhost` points to the container. Set the base URL to `http://host.docker.internal:11434` instead.

:::alert{type="warning"}
Some Ollama model tags resolve to thinking models; for example, `qwen3:30b-a3b` points to a thinking variant. Thinking models that can't disable thinking produce incorrect YAML. Choose a model with a non-thinking mode, or set `thinking-enabled: false` where the provider supports it.
:::

#### OpenAI

```yaml
kestra:
  ai:
    providers:
      - id: openai
        display-name: OpenAI
        type: openai
        configuration:
          model-name: gpt-5-nano
          api-key: OPENAI_API_KEY
          base-url: https://api.openai.com/v1
```

#### OpenRouter

```yaml
kestra:
  ai:
    providers:
      - id: openrouter
        display-name: OpenRouter
        type: open-router
        configuration:
          api-key: OPENROUTER_API_KEY
          model-name: "anthropic/claude-sonnet-4"
```

### Set usage limits

Kestra records the tokens of every Copilot call. To cap what a provider spends, add a `usage-limit` block to its `configuration`. Copilot then shows the share of the allowance left, warns users as it runs low, and refuses new prompts once it's reached, until the period ends.

```yaml
kestra:
  ai:
    providers:
      - id: gemini
        display-name: Gemini
        type: gemini
        configuration:
          api-key: YOUR_GEMINI_API_KEY
          usage-limit:
            max-weight: 50000000
            user-max-weight: 5000000
            window: MONTHLY
```

Limits count weighted tokens, so that cached input and generated output count at their relative cost. One uncached input token weighs `1`.

| Property | Default | Description |
|---|---|---|
| `max-weight` | `0` | Limit for the whole instance, across all users and tenants. `0` sets no limit. |
| `user-max-weight` | `0` | Limit for each user, across all the tenants they use. `0` sets no limit. |
| `window` | `MONTHLY` | Period a limit counts over: `DAILY`, `WEEKLY` (starting Monday), or `MONTHLY` (starting on the 1st). Periods start at midnight UTC. |
| `warning-threshold-percent` | `10` | Copilot warns users when this share of the allowance or less is left. With `0`, users see no warning before the limit is reached. |
| `enabled` | `true` | Set to `false` to stop showing and enforcing the limits. Kestra still records usage. |
| `cold-input-weight` | `1.0` | Weight of an uncached input token. |
| `cached-input-weight` | `0.1` | Weight of an input token served from the provider's cache. If a provider doesn't report its cached share, the whole prompt counts as uncached input. |
| `output-weight` | `6.0` | Weight of a generated token, reasoning tokens included. |

A provider without `usage-limit` shows and enforces nothing. When a limit is reached, Copilot tells users whether they reached their own limit or the instance did, and when the period resets.

To read the current usage, call `GET /api/v1/{tenant}/ai/usage`. It reports on the default provider, or on the provider set in the `providerId` query parameter.

<!-- TODO(runtime test): free tier and usage limits written from source (kestra#18193, kestra-ee#9960, merged 2026-11-17). Live test on OSS develop fec96bba (2026-11-18): with no provider, Copilot registers "Kestra (free tier)" as the default provider and /ai/usage answers for kestra-free-tier, but every chat fails with `LLM streaming call failed: {"message":"Unauthorized"}` from the relay, and the relay's /limits answers 401, so no "% left" tag shows (AiFreeTierLimitProvider sends no identity headers). Ask engineering whether the relay (api.kestra.io#482) is live. Still to test: a working free-tier answer, the "% left" tag and refusal message with a small max-weight on your own provider. Screenshot of the usage tag pending. -->

### Disable AI Copilot

Set `kestra.ai.enabled` to `false`. The property defaults to `true`.

```yaml
kestra:
  ai:
    enabled: false
```

With Copilot disabled, Kestra doesn't serve the Copilot API endpoints, and the [free tier](#free-tier) is off. The UI hides the Copilot entry in the left menu, the **AI** button in the top toolbar, the Copilot tab in the flow editor's context panel, and the **Fix with AI** actions. Opening `/ai` redirects to the home dashboard.

### Control access with RBAC

In Enterprise Edition, an [RBAC permission](../../07.enterprise/03.auth/rbac/index.md) lets administrators allow or deny Copilot usage per role, at tenant or namespace scope.
