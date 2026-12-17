---
title: "Enterprise Vibe Coding: Let Teams Build Workflows with AI Without Losing Control"
description: "What enterprise vibe coding means for automations, why AI-written workflows break in production, and a 6-point checklist of the controls to put in place."
metaTitle: "Enterprise Vibe Coding: How to Govern AI-Built Workflows"
metaDescription: "Enterprise vibe coding lets teams build automations with AI. A 6-point checklist for review, sandboxing, approvals and audit before anything reaches production."
tag: "ai"
date: 2026-12-14
slug: "enterprise-vibe-coding"
faq:
  - question: "What is enterprise vibe coding?"
    answer: "It's the company version of vibe coding: anyone can prompt an AI model to write a workflow or an internal tool, but what reaches production goes through the same review, permissions and logs as hand-written code. Andrej Karpathy coined the term vibe coding in early 2025."
  - question: "Is vibe coding safe for production workflows?"
    answer: "Not by default. Generated workflows can carry security flaws, broad permissions and untested edge cases. They're fit for production once every change is reviewed as a diff, tested, approved where it matters, and the agent that makes it has no more rights than the person behind it."
  - question: "How do you govern AI agents that change workflows?"
    answer: "Limit where they can act and route production changes through a gate. In Kestra Enterprise, the MCP Server can be restricted to a dev tenant and each call runs with the caller's role. Production changes then go through a promotion flow with an Approval task instead of direct agent writes."
  - question: "Can non-developers vibe code automations?"
    answer: "Yes, with an engineer in the loop. A data analyst can describe a pipeline to Kestra's AI Copilot or to a coding agent and get a working draft in YAML. An engineer reviews the change before the flow is promoted."
  - question: "What is the difference between vibe coding and enterprise vibe coding?"
    answer: "Vibe coding is personal: one person prompts, accepts the result and runs it on their own machine. Enterprise vibe coding produces code that runs against shared systems, so it needs controls a personal project can skip. The checklist on this page lists them."
---

Enterprise vibe coding is the practice of letting people across a company build software and automations by describing what they want to an AI model, while the organization keeps control of what reaches production: code review, access limits, approvals, tests and an audit trail. The AI can write the workflow, but it shouldn't decide on its own what that workflow is allowed to touch.

Andrej Karpathy coined "vibe coding" in early 2025 for a way of programming where you lean on an AI model, go with the flow and stop paying close attention to the code itself. Collins made it its [Word of the Year for 2025](https://blog.collinsdictionary.com/language-lovers/collins-word-of-the-year-2025-ai-meets-authenticity-as-society-shifts/). It's now common to see companies enable AI coding tools such as Claude Code, Cursor, OpenAI Codex or GitHub Copilot for their engineers, so the open question is what their output may run against in production.

## What enterprise vibe coding looks like in practice

Two groups of people are doing it:

- Engineers who use a coding agent as the main author of their code and spend their time writing requirements and reviewing diffs.
- Business users outside software development, such as data analysts and operations staff, who describe a pipeline in natural language, get a working draft and hand it to an engineer for review.

The second group is why governance can't rely on everyone reading every line of AI-generated code. In personal vibe coding, the person who prompts is also the only user, so a mistake stays local. In a company, the same prompt can produce an automation that runs every night against the billing system with a service account. Left to unapproved tools, those automations become shadow AI: jobs that touch sensitive data and that IT doesn't know exist.

## Why vibe-coded automations break in production

A prototype proves the happy path; AI-built automations tend to fail in four places:

1. No review: generated changes go from the agent to a running system, and nobody compares them with what was there before.
2. Too much access: the automation runs with broader permissions than the task needs. For the agent itself, OWASP lists this as [Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) in its Top 10 for LLM applications: too much functionality, too many permissions or too much autonomy.
3. No owner and no trail: when the job fails three months later, nobody knows who asked for it, who approved it or which version is running.
4. Untested edge cases: generated code handles the example in the prompt and fails on the empty file, the duplicate record or the API timeout.

Security flaws come on top. In [Veracode's study](https://www.veracode.com/press-release/ai-generated-code-poses-major-security-risks-in-nearly-half-of-all-development-tasks-veracode-research-reveals/) of more than 100 models on 80 coding tasks, the generated code contained an OWASP Top 10 vulnerability in 45% of the tasks. It's a vendor benchmark on curated tasks, not a measure of all AI-written code, but it's reason enough not to ship unreviewed output.

## Workflows vs apps: write with AI, run under rules

Most writing on enterprise vibe coding covers apps: where an AI-built app is hosted and who can open it. Automations raise a different problem: a workflow often runs with nobody watching, on a schedule or an event, and it holds credentials to systems of record: the data warehouse, the ERP, the ticketing system, the cloud account. A bad change writes wrong data or deletes something at 3 a.m., with no broken page to warn anyone.

The workflow definition is text an AI can write well, especially when it's declarative. Execution belongs to the orchestration platform: which environment a change lands in, which secrets it can read, who has to approve a step and what gets logged. In Kestra, flows are YAML files an agent can draft, and those guardrails sit in the platform rather than in each prompt. The same split applies when the AI generates code inside a pipeline, covered in [AI code generation workflows](/resources/ai/ai-code-generation-workflow).

## A 6-point checklist for enterprise vibe coding

Ask these six questions of your own setup. The table gives the control that answers each one and where Kestra provides it.

| Question | What to enforce | How Kestra does it | Edition |
|---|---|---|---|
| 1. Is every AI-written change a reviewable diff? | Changes go through version control and validation before they run | YAML flows, revisions, Git sync and pull requests, `kestractl flows validate` in CI | All editions |
| 2. Can the agent only reach a sandbox? | Agents and new flows start in an isolated development environment | Tenants isolate environments; the Kestra MCP Server can be limited to chosen tenants | Tenants: Enterprise, Cloud. MCP Server: open source, Enterprise |
| 3. Does a human approve what matters? | Production changes wait for a decision from the right people | `Approval` task with automatic approval below a threshold; assigned reviewers | Approval task: all editions. Assigned reviewers and Approvals page: Enterprise, Cloud |
| 4. Is the change tested? | Test cases cover the flow before it's promoted | Unit tests with fixtures and assertions; Copilot can draft one | Enterprise, Cloud |
| 5. Does the agent act with the user's identity and rights? | No agent gets more access than the person behind it | RBAC with namespace-scoped bindings; MCP calls run as the caller | RBAC: Enterprise, Cloud. MCP identity: Enterprise |
| 6. Can you see who changed what, and who owns it? | Every change is attributable and every resource has an owner | Audit logs, including agent actions; asset owners and expiry | Enterprise, Cloud. Agent actions in the audit log: Enterprise |

### 1. Every AI-written change is a reviewable diff

Kestra flows are declarative YAML, so what an agent produces is a file a reviewer can read, not a series of clicks. Each save creates a [revision](/docs/concepts/revision) you can compare with the previous one and roll back. With [Git sync](/docs/version-control-cicd/git), the agent commits to a branch, a pull request carries the code review, and CI runs [`kestractl flows validate`](/docs/kestra-cli/kestractl) against your instance before anything merges.

The same holds in the UI. When the built-in [AI Copilot](/docs/develop-with-ai/ai-copilot) edits a flow, it shows the YAML diff and saves a draft revision, which triggers ignore until someone publishes it.

### 2. The agent works in a sandbox first

Give agents a place where mistakes are cheap. In Kestra, [tenants](/docs/enterprise/governance/tenants) separate flows, executions, logs and secrets, so a `dev` tenant is a real boundary. Namespaces group flows and, with RBAC, scope who can reach them, but only tenants fully isolate one environment from another.

Agents can also operate Kestra directly: list flows, read logs, run or restart executions. They do it through the [Kestra MCP Server](/docs/develop-with-ai/kestra-mcp-server), which speaks the Model Context Protocol, and on the Enterprise Edition you can restrict the server to the tenants it may act on:

```yaml
kestra:
  mcp:
    platform-server:
      enabled: true
      tenants: [dev]
      instructions: "Only restart executions in the dev tenant."
```

`tenants` is the control. `instructions` is text sent to the MCP client as guidance and doesn't block anything by itself. More on how the server fits with agents in [MCP server](/resources/ai/mcp-server).

### 3. A human approves what matters

The [Approval task](/docs/workflow-components/approvals) pauses a flow until a reviewer approves or denies, runs a different branch for each answer, and can approve by itself when a condition is met.

The flow below runs after the pull request with the agent's change is merged. The dry run checks the flow against the target namespace, `dev` gets it right away, and `prod` waits up to a day for a second sign-off, with a Slack message that links the pull request and the request:

```yaml
id: promote_ai_written_flow
namespace: company.platform

inputs:
  - id: flow_path
    type: STRING
    description: Flow file from the merged pull request, e.g. flows/billing/sync_invoices.yaml
  - id: pull_request
    type: STRING
    description: Link to the reviewed pull request
  - id: environment
    type: SELECT
    values: [dev, prod]
    defaults: dev

tasks:
  - id: dry_run
    type: io.kestra.plugin.git.SyncFlow
    url: https://github.com/my-org/kestra-flows
    branch: main
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    flowPath: "{{ inputs.flow_path }}"
    targetNamespace: "company.{{ inputs.environment }}"
    dryRun: true
    auth:
      username: "{{ secret('KESTRA_USERNAME') }}"
      password: "{{ secret('KESTRA_PASSWORD') }}"

  - id: review
    type: io.kestra.plugin.core.flow.Approval
    autoApprove: "{{ inputs.environment == 'dev' }}"
    timeout: P1D
    commentRequired: ON_DENY
    onWait:
      - id: ask_for_review
        type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
        url: "{{ secret('SLACK_WEBHOOK') }}"
        messageText: "{{ inputs.flow_path }} ({{ inputs.pull_request }}) is waiting for a production sign-off: {{ outputs.review.url }}"
    onApprove:
      - id: sync
        type: io.kestra.plugin.git.SyncFlow
        url: https://github.com/my-org/kestra-flows
        branch: main
        password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
        flowPath: "{{ inputs.flow_path }}"
        targetNamespace: "company.{{ inputs.environment }}"
        auth:
          username: "{{ secret('KESTRA_USERNAME') }}"
          password: "{{ secret('KESTRA_PASSWORD') }}"
    onDeny:
      - id: report_denial
        type: io.kestra.plugin.core.log.Log
        message: "Rejected by {{ outputs.review.by }}: {{ outputs.review.comment }}"
```

The example uses namespaces as environments, which works in every edition; on Enterprise, keep `dev` and `prod` in separate tenants. The import runs as the account in `auth`, and the execution keeps who approved it in `outputs.review.by`. With `timeout`, an unanswered request expires instead of waiting forever, and `expireBehavior` decides how the execution ends.

Without `assignment`, any user who can review executions in the namespace can decide the request. On Enterprise and Cloud, the [Approvals page](/docs/enterprise/governance/approvals) assigns reviewers by user or group and can chain several sign-offs, so production sign-offs go to the people who own the system. For other patterns, see [human-in-the-loop orchestration](/resources/ai/human-in-the-loop-orchestration).

### 4. Changes are tested before they're promoted

Review checks what the change is meant to do; testing catches the edge cases generated code tends to miss. Kestra [unit tests](/docs/enterprise/governance/unit-tests) are made of fixtures and assertions, and each test case runs in a transient execution, so the tasks that call external systems can be replaced by fixtures. Copilot can draft a test for an existing flow, mocking those tasks, and nothing is saved until you apply it.

### 5. The agent acts with the user's identity and rights

With [role-based access control (RBAC)](/docs/enterprise/auth/rbac), roles are bound to users, groups or service accounts and can be scoped to namespaces, so the analyst who builds a finance pipeline doesn't get access to HR flows. On the Enterprise Edition, every call through the MCP Server runs as the caller. A user with a read-only role can investigate a failed execution but gets no tool to restart, kill or delete anything. Each tool is labeled read-only, write or destructive, and MCP clients can use those labels to ask before acting: Kestra doesn't ask for confirmation over MCP.

The deployed flow is a separate question: it runs with the secrets it references, not with its author's role. Generated flows should reference credentials by name with `secret()` rather than hold them. In open source, every flow on an instance can read every secret; on Enterprise and Cloud, secrets can come from an external manager such as HashiCorp Vault or AWS Secrets Manager.

### 6. Every change has an owner and a trail

[Audit logs](/docs/enterprise/governance/audit-logs) record every action by users and service accounts, including changes an agent makes through the MCP Server (Enterprise).

For what the automations produce, [assets](/docs/enterprise/governance/assets) carry an owner and an expiry (`ttl`). A flow can react when the `ttl` is about to end, warn the owner or clean up, so a table built for one quarter-end report doesn't turn into technical debt nobody owns.

## Give the agent the right context

An agent without context guesses task types and property names. The result fails validation or, worse, passes it and does the wrong thing. Kestra gives agents three sources of context:

- [Agent Skills](/docs/develop-with-ai/agent-skills): public skill files that teach coding agents such as Claude Code, Cursor, Codex, Gemini CLI or GitHub Copilot to write, harden and deploy flows, with rules against invented task types and hardcoded secrets. They install as a plugin in Claude Code, Codex and Cursor.
- The [Docs MCP Server](/docs/develop-with-ai/kestra-mcp-resources): a public, read-only server that gives the agent live plugin schemas, blueprints and docs search. It doesn't connect to your instance.
- [AI Copilot](/docs/develop-with-ai/ai-copilot) in the Kestra UI, for people who'd rather not use a coding agent. In Edit and Plan modes it asks for confirmation before it changes anything. Without a configured model provider, an open-source instance sends prompts and flow YAML to a Kestra-hosted free tier, so bring your own provider or turn it off with `kestra.ai.free-tier.enabled: false`.

## Related concepts

- [Governing AI-generated workflows](/resources/ai/governing-ai-generated-workflows)
- [AI governance workflows](/resources/ai/ai-governance-workflows)
- [Claude Code agents in production](/resources/ai/claude-code-agents)
- [AI code generation pipelines](/resources/ai/ai-code-generation-pipelines)
- [Kestra release with the Approval task and the MCP Server](/blogs/release-2-1)
- [Develop with AI in Kestra](/docs/develop-with-ai)
