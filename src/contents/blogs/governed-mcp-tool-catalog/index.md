---
title: "A Governed Tool Catalog for AI Agents: From OpenAPI Spec to Approved MCP Tool"
description: "Discover new internal APIs and new API operations from OpenAPI specs, run each one as a tool in dev, get a human approval, and expose only approved tools to agents over MCP, with every tool recorded as an asset in Kestra Enterprise."
date: 2026-12-10T00:00:00
category: Solutions
author:
  name: Martin-Pierre Roset
  linkedin: https://www.linkedin.com/in/martin-pierre-roset/
  image: "mproset"
image: ./main.webp
---

An engineer at TotalEnergies who runs Kestra Enterprise asked me a question this week: can new internal APIs reach their agents without someone writing an MCP tool for each endpoint, and only after a person approves them?

Teams that give agents access to internal APIs usually start by writing MCP tools by hand, one per endpoint. That holds up for five endpoints. The API teams keep shipping though, and after a few releases nobody can say which operations agents can call, who agreed to it, or whether each tool still matches the API.

New APIs and new operations should show up as candidates without anyone writing them. Each candidate runs in dev before a person looks at it, and an agent can call it only after that person approves, with the decision kept on record. This post builds that loop.

It uses [MCP Flows](/docs/ai-orchestration/mcp-server), [MCP tool triggers](/docs/workflow-components/triggers/mcp-tool-trigger), [Approvals](/docs/enterprise/governance/approvals), and [Assets](/docs/enterprise/governance/assets) in Kestra Enterprise. The API is an internal Platform API with a service catalog, deployments, incidents, on-call rotations, and certificates. The agent is Claude, connected over MCP. The rules are the ones a platform team would write down:

- a new API in the company's API registry joins the catalog only after a reviewer approves it
- a new operation, or one whose contract changed, becomes a candidate tool within the hour
- a candidate is deployed to a dev namespace and run against the dev API before review
- an operation that writes runs on a throwaway record the dev API creates and removes, and its review is marked high severity
- a reviewer approves or rejects with the dev run in front of them
- an approved tool is deployed unchanged to production and recorded as an asset
- agents connect to an MCP server that only holds approved tools, with a token that can run them and read its own executions

![The Approvals list in Kestra with four pending requests to expose API operations to agents: decommission_service and rollback_deployment at high severity, list_incidents and get_team_cost at low](./approvals-list.webp)

## Flows and namespaces

Two flows in the `platform.tools` namespace run the loop, and the tools they produce live in two child namespaces:

| Piece | Where | What it does |
|---|---|---|
| `discover_api_sources` | `platform.tools` | Daily. Compares the company's API registry with the APIs already in the catalog. |
| `register_api_source` | `platform.tools` | One execution per new API: reads its spec, checks dev, asks for approval, adds it to the catalog. |
| `discover_api_tools` | `platform.tools` | Hourly. Compares each OpenAPI spec with the approved assets. |
| `onboard_api_tool` | `platform.tools` | One execution per candidate: describe, deploy to dev, run, review, promote. Python reads the spec and writes the YAML. Deploying, running, and recording are tasks. |
| Candidate tools | `platform.tools.dev`, on the `tools-dev` MCP server | Call the dev API. Platform engineers only. |
| Approved tools | `platform.tools.prod`, on the `agent-tools` MCP server | Call the production API. This is the server agents connect to. |

## Each tool is a flow

In Kestra, an MCP tool is a flow with an `McpToolTrigger`. The flow inputs are the tool arguments, the flow outputs are the tool result, and every call is an execution with logs, an owner, and a place in the audit log. This is the tool for certificates that are about to expire, as the onboarding flow generated it (the query string is shortened here, the generated one loops over the inputs):

```yaml
id: platform_api_list_expiring_certificates
namespace: platform.tools.prod

labels:
  tool.source: platform-api
  tool.operation: list_expiring_certificates
  tool.fingerprint: "b047ac0d5c58c11e"
  tool.spec_version: "1.5.0"

inputs:
  - id: days
    type: INT
    required: true
    defaults: 30
    description: "Expiry window in days"

tasks:
  - id: call
    type: io.kestra.plugin.core.http.Request
    uri: "{{ kv('PLATFORM_API_URL') }}/v1/certificates/expiring?days={{ inputs.days }}"
    method: GET
    headers:
      X-API-Key: "{{ secret('PLATFORM_API_KEY') }}"

outputs:
  - id: status
    type: INT
    value: "{{ outputs.call.code }}"
  - id: result
    type: ARRAY
    value: "{{ outputs.call.body }}"

triggers:
  - id: mcp
    type: io.kestra.plugin.core.trigger.McpToolTrigger
    mcpServer: agent-tools
    toolName: list_expiring_certificates
    title: "List expiring TLS certificates"
    toolDescription: "Returns TLS certificates that will expire within the given number of days, as a list. Call this to find certificates that need renewal soon or to audit upcoming expirations; it only reads data and changes nothing. The `days` input is the expiry window in days (default 30), so a larger value looks further ahead."
    annotations:
      readOnly: true
      destructive: false
      idempotent: true
      openWorld: false
```

The base URL comes from the KV store and the API key from a secret, both scoped to the namespace. The same YAML in `platform.tools.dev` calls the dev API with the dev key, and in `platform.tools.prod` it calls production. Promotion deploys the same file to another namespace, and the namespace and the MCP server are the only two lines that change.

## Finding new APIs

Most companies already keep a list of their internal APIs somewhere: an API gateway, a developer portal, a service catalog. In the lab it's a registry endpoint that returns each API with its owner, lifecycle, spec URL, and dev and production base URLs.

The `discover_api_sources` flow reads that list every morning and compares it with the `API_SOURCES` KV entry, the APIs already in the catalog. A production API that isn't there yet starts `register_api_source`. Experimental APIs are skipped and logged.

```yaml
tasks:
  - id: registry
    type: io.kestra.plugin.core.http.Request
    uri: "{{ kv('API_REGISTRY_URL') }}/apis"

  - id: sources
    type: io.kestra.plugin.core.kv.Get
    key: API_SOURCES

  - id: diff
    type: io.kestra.plugin.scripts.python.Commands
    env:
      REGISTRY: "{{ outputs.registry.body }}"
      API_SOURCES: "{{ outputs.sources.value | toJson }}"
    commands:
      - python3 find_sources.py

  - id: register_each
    type: io.kestra.plugin.core.flow.Loop
    parseValues: true
    runIf: "{{ outputs.diff.vars.candidates | length > 0 }}"
    values: "{{ outputs.diff.vars.candidates }}"
    tasks:
      - id: register
        type: io.kestra.plugin.core.flow.Subflow
        namespace: platform.tools
        flowId: register_api_source
        wait: false
        inputs:
          api: "{{ item.value }}"
```

`register_api_source` fetches the spec, lists the operations, and calls one read operation on the dev API with the dev key, to check that the key the API team provisioned works. Then it opens an approval:

![An approval request in Kestra titled Add Billing API to the tool catalog, with the owner group, spec URL, three read operations, and a dev check that returned HTTP 200](./approval-source.webp)

Approving it gives agents nothing yet. The flow appends the API to `API_SOURCES`, stores its dev and production base URLs in the KV store of each namespace, records it as an `API_SOURCE` asset with the approver, and starts `discover_api_tools` right away. In the lab, the registry listed a Billing API owned by finance. Once it was approved, discovery picked up its three operations, ran each one in dev, and opened three more reviews, one per tool.

The API key itself stays with the API team. They create the secret in the dev and production namespaces, and the dev check fails if they haven't.

## Finding new and changed operations

The `discover_api_tools` flow runs every hour. It reads the APIs in the catalog from the KV store, fetches each OpenAPI spec, and lists the approved tools with the `assets.List` task. A Python task then compares the two.

Each operation gets a fingerprint, a hash of its method, path, parameters, request body, and response type. The comparison has three outcomes:

- new, when the operation has no approved asset
- changed, when the asset exists with another fingerprint
- retired, when an approved asset has no operation left in the spec

```yaml
triggers:
  - id: hourly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 * * * *"

tasks:
  - id: sources
    type: io.kestra.plugin.core.kv.Get
    key: API_SOURCES

  - id: catalog
    type: io.kestra.plugin.kestra.ee.assets.List
    namespace: platform.tools.prod
    types:
      - API_TOOL
    fetchType: FETCH

  - id: diff
    type: io.kestra.plugin.scripts.python.Commands
    env:
      API_SOURCES: "{{ outputs.sources.value | toJson }}"
      APPROVED_ASSETS: "{{ outputs.catalog.assets | toJson }}"
    commands:
      - python3 discover.py

  - id: onboard_each
    type: io.kestra.plugin.core.flow.Loop
    parseValues: true
    runIf: "{{ outputs.diff.vars.candidates | length > 0 }}"
    values: "{{ outputs.diff.vars.candidates }}"
    tasks:
      - id: onboard
        type: io.kestra.plugin.core.flow.Subflow
        namespace: platform.tools
        flowId: onboard_api_tool
        wait: false
        inputs:
          source: "{{ item.value.source }}"
          operation: "{{ item.value.operation }}"
          reason: "{{ item.value.reason }}"
          tool_name: "{{ item.value.toolName }}"
```

The snippet leaves out the connection settings of the `assets.List` task and the task runner of the script. New and changed operations each start `onboard_api_tool` as a subflow, without waiting for it, because a review can stay open for days. For a changed operation, discovery also passes the name of the approved tool, so agents keep calling it by the same name. A candidate that is already in review or was rejected is skipped until its fingerprint changes, so a rejected operation doesn't come back every hour.

On the first run against version 1.4.0 of the API, discovery found six operations. When the API team shipped 1.5.0 with certificates and team costs, the next run logged `2 candidate(s), 0 retired, 5 unchanged` and opened two reviews.

## Writing the tool description

An OpenAPI summary is written for developers. A tool description is read by a model that has to decide when to call the tool and how to fill its inputs. The `describe` task is a `ChatCompletion` from the AI plugin. It sends the operation to Claude and gets back a title and a description as JSON, checked against a schema:

```yaml
- id: describe
  type: io.kestra.plugin.ai.completion.ChatCompletion
  provider:
    type: io.kestra.plugin.ai.provider.Anthropic
    apiKey: "{{ secret('ANTHROPIC_API_KEY') }}"
    modelName: claude-sonnet-5-5
  configuration:
    temperature: 0.2
    responseFormat:
      type: JSON
      jsonSchema:
        type: object
        required: [title, description]
        properties:
          title:
            type: string
          description:
            type: string
  messages:
    - type: SYSTEM
      content: |
        You write tool definitions for AI agents from OpenAPI operations. The description
        says what the tool returns or changes, when to call it, and what each input means.
        Do not mention HTTP, REST or URLs.
    - type: USER
      content: |
        API: {{ outputs.prepare.vars.api_title }}
        Operation: {{ outputs.prepare.vars.operation | toJson }}
```

A new tool is named after its `operationId`, and a changed one keeps the name it was approved under. In an early test the model picked names too, and on a changed operation it renamed `list_incidents` to `incident_list_tool`, which would have taken the tool away from every agent that calls it by name.

`readOnly`, `destructive`, and `idempotent` come from the HTTP method, so a `GET` is read only and a `DELETE` is destructive whatever the description says. Annotations are hints for MCP clients, and Kestra doesn't enforce them, so the review is still the only thing between a write operation and an agent.

## Testing the tool in dev

A Python task writes the tool flow twice, once for dev and once for prod, and the two files differ in namespace and MCP server only. Everything after that is a regular task. `deploy_dev` posts the dev file to the Kestra API, which creates or updates the flow in `platform.tools.dev` on a `tools-dev` MCP server that only platform engineers can reach. `trial` runs it and waits for the result:

```yaml
- id: deploy_dev
  type: io.kestra.plugin.core.http.Request
  uri: "{{ vars.kestra_url }}/api/v1/{{ flow.tenantId }}/flows/platform.tools.dev?delete=false"
  method: POST
  contentType: application/x-yaml
  headers:
    Authorization: "Bearer {{ secret('KESTRA_API_TOKEN') }}"
  body: "{{ read(outputs.render.outputFiles['dev.yml']) }}"

- id: trial
  type: io.kestra.plugin.core.http.Request
  runIf: "{{ outputs.prepare.vars.run_trial }}"
  uri: "{{ vars.kestra_url }}/api/v1/{{ flow.tenantId }}/executions/platform.tools.dev/{{ outputs.render.vars.flow_id }}?wait=true"
  method: POST
  contentType: multipart/form-data
  headers:
    Authorization: "Bearer {{ secret('KESTRA_API_TOKEN') }}"
  formData: "{{ outputs.prepare.vars.trial == 'FIXTURE' ? fromJson(outputs.fixture.body).inputs : outputs.prepare.vars.sample }}"
```

A read operation runs with sample inputs taken from the examples and defaults in the spec.

A write operation needs something to act on that nobody will miss. The Platform API marks each write operation with an `x-trial-fixture` extension in its spec, pointing to a dev-only endpoint that creates a throwaway record and returns the inputs to use and a path to check it. Before the trial, the `fixture` task calls that endpoint. After it, `verify` asks the dev API whether the record changed the way the operation says it should, and `cleanup` deletes it. For `rollback_deployment`, the fixture is a deployment of `checkout` to staging, and the check confirms its status became `rolled_back`. A write operation without a fixture is still deployed to dev but not run, and its review says so.

The last task before the review is a `Fail` task. When the dev run didn't succeed, or the fixture check came back negative, the onboarding execution fails there, no review opens, and the candidate is released so the next discovery run retries it. That happened during the first run, when two operations returned a 500 from the dev API and never reached a reviewer. Once the API was fixed, the next run picked them up and they passed.

Up to the review, an onboarding execution takes about two and a half seconds. The rest of its duration is the wait for a person.

![The onboarding execution for rollback_deployment: sources, prepare, describe, render, deploy_dev, fixture, trial, verify, cleanup and trial_passed all succeeded within the first two and a half seconds, and the execution is paused waiting for a review](./onboarding-gantt.webp)

## Reviewing the tool

The `Approval` task pauses the execution and opens a request with the description, the operation, its owner, and the dev run:

```yaml
- id: review
  type: io.kestra.plugin.core.flow.Approval
  title: "Expose {{ outputs.render.vars.toolName }} to agents ({{ inputs.reason | lower }} operation in {{ outputs.prepare.vars.api_title }} {{ outputs.prepare.vars.spec_version }})"
  case:
    severity: "{{ outputs.prepare.vars.operation.write ? 'HIGH' : 'LOW' }}"
    description: |
      **{{ outputs.render.vars.title }}** (`{{ outputs.render.vars.toolName }}`)

      {{ outputs.render.vars.description }}
      ...
  decisions:
    approve: Expose to agents
    deny: Reject
```

![The approval request for get_team_cost: the description written for agents, the API version, the GET operation, read only, the owning group, the dev flow, the dev run with HTTP 200 and its execution ID, the sample inputs, and the response](./approval-read.webp)

The request for `rollback_deployment` is high severity and the kind is "Write: changes data". Its dev run acted on the fixture, and the request says what the dev API reported afterwards.

![The approval request for rollback_deployment: high severity, a POST operation marked as a write, a successful dev run with HTTP 200, a fixture row saying deployment 21 is rolled_back and the record was removed, the inputs, and the response](./approval-write.webp)

A rejection deletes the dev flow and records the decision, so the tool stays out until the operation changes.

## Recording approved tools as assets

On approval, a `promote` task posts the prod file, written before the review, to `platform.tools.prod`, where it registers on the `agent-tools` server. Then the flow writes an asset of type `API_TOOL` (metadata trimmed):

```yaml
- id: register
  type: io.kestra.plugin.kestra.ee.assets.Set
  namespace: platform.tools.prod
  assetId: "{{ outputs.prepare.vars.tool }}"
  assetType: API_TOOL
  displayName: "{{ outputs.render.vars.title }}"
  metadata:
    status: approved
    spec_version: "{{ outputs.prepare.vars.spec_version }}"
    method: "{{ outputs.prepare.vars.operation.method }}"
    path: "{{ outputs.prepare.vars.operation.path }}"
    fingerprint: "{{ outputs.prepare.vars.operation.fingerprint }}"
    owner: "{{ outputs.prepare.vars.source.owner }}"
    approved_by: "{{ outputs.review.by }}"
    approved_at: "{{ outputs.review.on }}"
    approval_case: "{{ outputs.review.caseId }}"
    dev_run: "{{ fromJson(outputs.trial.body).id }}"
    dev_run_kind: "{{ outputs.prepare.vars.trial }}"
```

The asset list is the answer to "what can agents call". Each entry names the operation, the API version it was approved against, who approved it and when, the approval request, and the dev execution that was shown to the reviewer.

![The list_expiring_certificates asset in Kestra: active, type API_TOOL in platform.tools.prod, the description written for agents, and custom metadata starting with the approval case, the approval time and the approver](./asset-tool.webp)

## Calling the tools from Claude

Claude Code connects to the production server with one command:

```bash
claude mcp add kestra-agent-tools https://kestra.example.com/api/v1/main/mcp/agent-tools --transport http --header "Authorization: Bearer $KESTRA_AGENT_TOKEN"
```

Asked which tier 1 services have an open incident and who is on call for them, Claude called `list_catalog_services`, `list_incidents`, and `get_oncall_for_team` twice, and answered with the two incidents and the engineers on call for the payments and data-platform teams. Before the 1.5.0 review it had no tool for certificates. Once that review was approved, Claude listed the two certificates expiring within 14 days and looked up the owning team of each with `get_service`.

Each of those calls is an execution in `platform.tools.prod`, started by the agent's service account, with its inputs and outputs. Kestra labels it with `system.from: mcp`, the MCP server ID, and the client session ID, so one filter in the Executions view returns everything an agent session did.

`rollback_deployment` and `decommission_service` are not in the tool list. They exist in dev and wait for a reviewer.

## Handling API changes

Version 1.6.0 of the API added a `severity` filter to the incidents endpoint. The fingerprint changed, so discovery opened a review titled "Expose list_incidents to agents (changed operation in Platform API 1.6.0)". The new version of the tool ran in dev with the new input, and agents kept the approved version until the review. Once it was approved, the next `tools/list` from Claude showed `list_incidents` under the same name with a `severity` input, and the following discovery run logged `0 candidate(s), 0 retired, 6 unchanged`.

When an operation leaves the spec, discovery disables its tool flow in both namespaces and marks the asset as retired. The asset and its history stay.

## Permissions

Two service accounts do the work, each with its own role.

`svc-tool-catalog` runs the onboarding flows. Its role is bound to the `platform.tools` namespace and its children, where it can deploy flows, write assets, open cases, and read and write the KV store. Its token is a secret in `platform.tools`, next to the Anthropic API key and the dev API key that the fixture calls use.

`svc-agent-claude` is the agent. Its role is bound to `platform.tools.prod` and allows viewing and executing flows and reading its executions. It has no access to `platform.tools.dev`, and the `tools-dev` server answers 403 to the agent token. It can't edit a flow, read a secret, or approve a request.

Reading the MCP server definition is a tenant-level permission, so both accounts have a second, read-only role for it. The API keys are namespace secrets, one for dev and one for production, and the agent never sees either.

Reviewers approve under their own name, and need the review permission on executions in `platform.tools`.

## Before you run it in production

- Give each API team the review. The approval can be assigned to the group that owns the API, so the people who know what an operation does decide whether an agent gets it.
- Ask API teams for fixtures. A write operation without an `x-trial-fixture` reaches the reviewer with no dev run, and that should be rare. A fixture endpoint has to exist in dev only.
- Group tools per agent. One MCP server per audience (support, finance, on-call) keeps each agent's tool list short, and the server becomes one more field on the asset. A flow registers on one server, so a tool that two audiences need is deployed once per server.
- Connect people as themselves. A service account token fits an unattended agent. For Claude on someone's laptop, set the server's `authType` to `OAUTH` so each call runs under that person's Kestra account and permissions.
- Decide what the [Kestra MCP Server](/docs/develop-with-ai/kestra-mcp-server) accepts. It is a separate, instance-wide endpoint for operating Kestra, off by default. When it's enabled, the agent token works there too and lists the tools its role allows. In this setup that was 22, `read_flow` and `execute_flow` among them. Leave it disabled, or restrict its `auth-methods` to `OAUTH` so API tokens get a 403.
- Review descriptions over time. If agents call a tool with the wrong inputs, the description is the first thing to fix, and a changed description should go through the same review.

## Showing the catalog to everyone else

The people who ask for agent tools are rarely the ones who open Kestra. Two [Apps](/docs/enterprise/scalability/apps) on the same instance give them a page each, with no access to flows or namespaces.

**Agent tools** lists every approved tool with what it does, whether it changes data, and who approved it. A small flow reads the `API_TOOL` assets every 15 minutes and redraws the list, so it matches the catalog agents see.

![The Agent tools app listing seven approved tools, each with its system, a Read only badge, and the approver and date, with List Invoices from the Billing API at the top](./app-agent-tools.webp)

**Request an agent tool** is a form: what the agent should be able to do, which system has the data, the team, and what it's for. Sending it opens an approval for the platform team, and the requester sees the decision on the same page.

![The Request an agent tool app with a request from Finance operations to list overdue invoices from the Billing API](./app-request-tool.webp)

In the lab, finance asked for overdue invoices from the Billing API. The platform team accepted the request, approved the `list_invoices` tool, whose dev run had returned the two overdue invoices, and the Agent tools page went from six tools to seven.

## Try it

The first half works in open-source Kestra. A flow with an `McpToolTrigger` is a tool on the `default` MCP server that every instance has, with basic authentication:

- Start Kestra with the [quickstart](/docs/quickstart) and add an `McpToolTrigger` to a flow that calls one of your APIs. The tool flow above works once `mcpServer` is set to `default` and the base URL and API key exist as a KV entry and a secret on your instance.
- Connect Claude Code with the command from the server's **Connect** tab, described in [MCP Flows](/docs/ai-orchestration/mcp-server), and ask a question that needs the tool.
- Open the execution the call created to see its inputs, outputs, and the `system.from: mcp` label.

The governed half needs Kestra Enterprise: [Approvals](/docs/enterprise/governance/approvals), [Assets](/docs/enterprise/governance/assets), API tokens and OAuth on MCP servers, and the namespace-scoped roles that separate the agent from the catalog. To see the full loop on your own APIs, [book a demo](/demo).
