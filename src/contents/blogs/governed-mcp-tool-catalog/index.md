---
title: "A Governed Tool Catalog for AI Agents: From OpenAPI Spec to Approved MCP Tool"
description: "Discover new API operations from OpenAPI specs, run each one as a tool in dev, get a human approval, and expose only approved tools to agents over MCP, with every tool recorded as an asset in Kestra Enterprise."
date: 2026-12-10T00:00:00
category: Solutions
author:
  name: Martin-Pierre Roset
  linkedin: https://www.linkedin.com/in/martin-pierre-roset/
  image: "mproset"
image: ./main.webp
---

Teams that give agents access to internal APIs usually start by writing MCP tools by hand, one per endpoint. That holds up for five endpoints. The API teams keep shipping though, and after a few releases nobody can say which operations agents can call, who agreed to it, or whether each tool still matches the API.

New API operations should show up as candidate tools without anyone writing them. Each candidate runs in dev before a person looks at it, and an agent can call it only after that person approves, with the decision kept on record.

This post builds that loop with [MCP Flows](/docs/ai-orchestration/mcp-server), [MCP tool triggers](/docs/workflow-components/triggers/mcp-tool-trigger), [Approvals](/docs/enterprise/governance/approvals), and [Assets](/docs/enterprise/governance/assets) in Kestra Enterprise. The API is an internal Platform API with a service catalog, deployments, incidents, on-call rotations, and certificates. The agent is Claude, connected over MCP. The rules are the ones a platform team would write down:

- every API registers once, with the URL of its OpenAPI spec
- a new operation, or one whose contract changed, becomes a candidate tool within the hour
- a candidate is deployed to a dev namespace and run against the dev API before review
- operations that write are never run automatically, and their review is marked high severity
- a reviewer approves or rejects with the dev run in front of them
- an approved tool is deployed unchanged to production and recorded as an asset
- agents connect to an MCP server that only holds approved tools, with a token that can run them and read its own executions

![The Approvals list in Kestra with four pending requests to expose API operations to agents: decommission_service and rollback_deployment at high severity, list_incidents and get_team_cost at low](./approvals-list.webp)

## The pieces

Two flows in the `platform.tools` namespace run the loop, and the tools they produce live in two child namespaces:

| Piece | Where | What it does |
|---|---|---|
| `discover_api_tools` | `platform.tools` | Hourly. Compares each OpenAPI spec with the approved assets. |
| `onboard_api_tool` | `platform.tools` | One execution per candidate: describe, deploy to dev, run, review, promote. |
| Candidate tools | `platform.tools.dev`, on the `tools-dev` MCP server | Call the dev API. Platform engineers only. |
| Approved tools | `platform.tools.prod`, on the `agent-tools` MCP server | Call the production API. This is the server agents connect to. |

## One flow per tool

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

The base URL comes from the KV store and the API key from a secret, both scoped to the namespace. The same YAML in `platform.tools.dev` calls the dev API with the dev key, and in `platform.tools.prod` it calls production. Promotion is a deploy of the same file to another namespace, and the only line that changes is the MCP server it registers on.

## Discovery is a diff against the catalog

The `discover_api_tools` flow runs every hour. It reads the list of registered APIs from the KV store, fetches each OpenAPI spec, and lists the approved tools with the `assets.List` task. A Python task then compares the two.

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
```

The snippet leaves out the connection settings of the `assets.List` task and the task runner of the script. New and changed operations each start `onboard_api_tool` as a subflow, without waiting for it, because a review can stay open for days. A candidate that is already in review or was rejected is skipped until its fingerprint changes, so a rejected operation doesn't come back every hour.

On the first run against version 1.4.0 of the API, discovery found six operations. When the API team shipped 1.5.0 with certificates and team costs, the next run logged `2 candidate(s), 0 retired, 5 unchanged` and opened two reviews.

## Claude writes the description, the method decides the risk

An OpenAPI summary is written for developers. A tool description is read by a model that has to decide when to call the tool and how to fill its inputs. The `describe` task sends the operation to Claude and asks for three lines: a name, a title, and a description that says what the tool returns, when to call it, and what each input means.

The safety annotations don't come from the model. `readOnly`, `destructive`, and `idempotent` are derived from the HTTP method, so a `GET` is read only and a `DELETE` is destructive whatever the description says. Annotations are hints for MCP clients and Kestra doesn't enforce them. What keeps a write operation away from agents is the review.

## The dev run comes before the reviewer

The `build_dev` task generates the tool flow and deploys it to `platform.tools.dev`, registered on a `tools-dev` MCP server that only platform engineers can reach. The `trial` task then runs it with sample inputs taken from the examples and defaults in the spec:

```yaml
- id: trial
  type: io.kestra.plugin.scripts.python.Commands
  description: Runs the tool in dev with the sample inputs. Write operations are never run automatically.
  runIf: "{{ outputs.prepare.vars.trial == 'RUN' }}"
```

A read operation with usable examples is executed, and its state, HTTP status, duration, and the start of the response go into the review. A write operation is deployed to dev but not executed. The review says so and tells the reviewer to try it from the dev MCP server first.

Up to the review, an onboarding execution takes a few seconds. The rest of its duration is the wait for a person.

![The onboarding execution for list_expiring_certificates: sources, prepare, describe, build_dev and trial done in under seven seconds, then the review task waiting 55 seconds for the approval](./onboarding-gantt.webp)

If the dev run fails, the onboarding execution fails, no review opens, and the candidate is released so the next discovery run retries it. That happened during the first run, when two operations returned a 500 from the dev API and never reached a reviewer. Once the API was fixed, the next run picked them up and they passed.

## The review

The `Approval` task pauses the execution and opens a request with everything a reviewer needs:

```yaml
- id: review
  type: io.kestra.plugin.core.flow.Approval
  title: "Expose {{ outputs.describe.vars.toolName }} to agents ({{ inputs.reason | lower }} operation in {{ outputs.prepare.vars.api_title }} {{ outputs.prepare.vars.spec_version }})"
  case:
    severity: "{{ outputs.prepare.vars.operation.write ? 'HIGH' : 'LOW' }}"
    description: |
      **{{ outputs.describe.vars.title }}** (`{{ outputs.describe.vars.toolName }}`)

      {{ outputs.describe.vars.description }}
      ...
  decisions:
    approve: Expose to agents
    deny: Reject
```

![The approval request for get_team_cost: the description Claude wrote, the API version, the GET operation, read only, the owning group, the dev flow, the dev run with HTTP 200 in 0.15 s, and the sample inputs](./approval-read.webp)

The request for `rollback_deployment` looks different. It is high severity, the kind is "Write: changes data", and there is no dev run.

![The approval request for rollback_deployment: high severity, a POST operation marked as a write, and a note that write operations are not executed automatically](./approval-write.webp)

A rejection deletes the dev flow and records the decision, so the tool stays out until the operation changes.

## Approved tools are assets

On approval, the flow deploys the reviewed YAML to `platform.tools.prod` on the `agent-tools` server and writes an asset of type `API_TOOL` (metadata trimmed):

```yaml
- id: register
  type: io.kestra.plugin.kestra.ee.assets.Set
  namespace: platform.tools.prod
  assetId: "{{ outputs.prepare.vars.tool }}"
  assetType: API_TOOL
  displayName: "{{ outputs.describe.vars.title }}"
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
    dev_run: "{{ outputs.trial.vars.execution_id }}"
```

The asset list is the answer to "what can agents call". Each entry names the operation, the API version it was approved against, who approved it and when, the approval request, and the dev execution that was shown to the reviewer.

![The list_expiring_certificates asset in Kestra: active, type API_TOOL in platform.tools.prod, the description written for agents, and custom metadata starting with the approval case, the approval time and the approver](./asset-tool.webp)

## What the agent sees

Claude Code connects to the production server with one command:

```bash
claude mcp add kestra-agent-tools https://kestra.example.com/api/v1/main/mcp/agent-tools --transport http --header "Authorization: Bearer $KESTRA_AGENT_TOKEN"
```

Asked which tier 1 services have an open incident and who is on call for them, Claude called `list_catalog_services`, `list_incidents`, and `get_oncall_for_team` twice, and answered with the two incidents and the engineers on call for the payments and data-platform teams. Before the 1.5.0 review it had no tool for certificates. Once that review was approved, Claude listed the two certificates expiring within 14 days and looked up the owning team of each with `get_service`.

Each of those calls is an execution in `platform.tools.prod`, started by the agent's service account, with its inputs and outputs. Kestra labels it with `system.from: mcp`, the MCP server ID, and the client session ID, so one filter in the Executions view returns everything an agent session did.

`rollback_deployment` and `decommission_service` are not in the tool list. They exist in dev and wait for a reviewer.

## When the API changes

Version 1.6.0 of the API added a `severity` filter to the incidents endpoint. The fingerprint changed, so discovery opened a review titled "Expose list_incidents to agents (changed operation in Platform API 1.6.0)". The new version of the tool runs in dev with the new input. Agents keep the approved version until someone approves the new one.

When an operation leaves the spec, discovery disables its tool flow in both namespaces and marks the asset as retired. The asset and its history stay.

## Permissions

Two service accounts do the work, each with its own role.

`svc-tool-catalog` runs the onboarding flows. Its role is bound to the `platform.tools` namespace and its children, where it can deploy flows, write assets, open cases, and read and write the KV store.

`svc-agent-claude` is the agent. Its role is bound to `platform.tools.prod` and allows viewing and executing flows and reading its executions. It has no access to `platform.tools.dev`, and the `tools-dev` server answers 403 to the agent token. It can't edit a flow, read a secret, or approve a request.

Reading the MCP server definition is a tenant-level permission, so both accounts have a second, read-only role for it. The API keys are namespace secrets, one for dev and one for production, and the agent never sees either.

Reviewers approve under their own name, and need the review permission on executions in `platform.tools`.

## Before you run it in production

- Give each API team the review. The approval can be assigned to the group that owns the API, so the people who know what an operation does decide whether an agent gets it.
- Test write operations on purpose. A dev run with a fixture, followed by a cleanup call, would give reviewers the same evidence for a `POST` as they get for a `GET`.
- Group tools per agent. One MCP server per audience (support, finance, on-call) keeps each agent's tool list short, and the server becomes one more field on the asset. A flow registers on one server, so a tool that two audiences need is deployed once per server.
- Connect people as themselves. A service account token fits an unattended agent. For Claude on someone's laptop, set the server's `authType` to `OAUTH` so each call runs under that person's Kestra account and permissions.
- Decide what the [Kestra MCP Server](/docs/develop-with-ai/kestra-mcp-server) accepts. It is a separate, instance-wide endpoint for operating Kestra, off by default. When it's enabled, the agent token works there too and lists the tools its role allows. In this setup that was 22, `read_flow` and `execute_flow` among them. Leave it disabled, or restrict its `auth-methods` to `OAUTH` so API tokens get a 403.
- Review descriptions over time. If agents call a tool with the wrong inputs, the description is the first thing to fix, and a changed description should go through the same review.

## Try it

- Read the [MCP tool trigger](/docs/workflow-components/triggers/mcp-tool-trigger), [Approvals](/docs/enterprise/governance/approvals), and [Assets](/docs/enterprise/governance/assets) documentation.
- See how [MCP Flows](/docs/ai-orchestration/mcp-server) groups tool flows on MCP servers and authenticates clients.

Everything in this post runs on Kestra Enterprise. To see this loop on your own APIs, [book a demo](/demo).
