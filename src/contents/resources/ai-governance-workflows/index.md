---
title: "AI Governance Workflows: How to Govern AI Workflow Automation"
description: "What AI workflow governance involves, how governed and ungoverned AI workflows differ, and the controls that keep models and agents accountable in production."
metaTitle: "AI Workflow Governance: Controls for Governed AI Automation"
metaDescription: "AI workflow governance in practice: the five pillars, governed vs ungoverned AI workflows, approval gates, and which Kestra controls each edition provides."
tag: "ai"
date: 2026-05-27
lastUpdated: 2026-12-14
slug: "ai-governance-workflows"
faq:
  - question: "What are AI governance workflows?"
    answer: "AI governance workflows are the automated processes that apply an organization's AI policies: data checks before training, approval gates before an agent acts, version control for prompts and models, and an audit trail of every run. They turn a policy document into steps that run the same way every time."
  - question: "What is workflow governance?"
    answer: "Workflow governance covers who owns each automated workflow, who may change or run it, how a change reaches production, which rules are checked automatically, and where every run is recorded. AI governance workflows reuse those controls and add checks specific to models and agents."
  - question: "What does workflow governance involve in a large organization?"
    answer: "Responsibilities are split: a platform team runs the orchestration layer, domain teams own their workflows, and security owns the policies. Definitions are reviewed in Git, production runs with narrower permissions than development, and high-impact actions need an approval."
  - question: "What are the risks of ungoverned AI workflows?"
    answer: "An ungoverned AI workflow can act on a wrong or biased output with nobody reviewing it, run with broader permissions than the task needs, call a paid API in a loop, or change production without a trace of who approved it. When something breaks, there is no record of which prompt, model, or version produced the result."
  - question: "What is governed AI orchestration?"
    answer: "It means running models and agents under the orchestration platform's controls instead of beside them, so a model step is versioned, permissioned and logged like any other task in the workflow."
  - question: "How should AI orchestration balance autonomy with human oversight?"
    answer: "By risk: reversible, low-impact actions run on their own, and actions above a threshold that the owning team sets wait for a person. In Kestra, the Approval task can approve by itself when its condition is true and wait for a reviewer otherwise."
  - question: "How do you make AI outputs reliable and auditable in regulated workflows?"
    answer: "Run the model inside a workflow that checks its inputs, records its output and the decision taken on it, and sends high-impact results to a reviewer. Keep the workflow definition in version control, so the revision shows the exact prompt and model that ran."
  - question: "How do you keep AI-generated workflow code governed and auditable?"
    answer: "Treat it like any other change: the generated definition goes through a pull request and review, each save creates a revision you can compare and roll back, policies on Enterprise and Cloud block non-compliant flows when they are saved, and the audit log records who deployed it."
  - question: "How does Kestra support AI governance workflows?"
    answer: "Kestra defines workflows in declarative YAML with revisions and Git sync, runs AI agents and LLM tasks as workflow steps, and provides the Approval task in every edition. Enterprise and Cloud add RBAC, audit logs, policies, tenants, and assigned reviewers."
---

AI workflow governance is the set of controls that decide what an AI model or agent may do inside an automated workflow, who approves its consequential actions, and how every run is recorded. It builds on the five pillars of workflow governance and adds what models change: outputs that vary from one run to the next, agents that pick their own tools, and workflows that an AI wrote in the first place.

## Workflow governance: the foundation for AI governance

Workflow governance is the set of rules, roles and controls that decide how automated workflows are created, changed, run and audited across an organization. AI governance workflows inherit these controls. If the workflows underneath are ungoverned, no model card or bias check makes the AI layer trustworthy.

### The five pillars of workflow governance

| Pillar | Question it answers | Typical control |
|---|---|---|
| Ownership | Who is accountable for this workflow? | Owning team recorded in a namespace, label, or code owners file |
| Access control | Who can view, edit, run, or approve it? | Role-based permissions scoped per team and environment |
| Auditability | What changed, who ran it, and with which inputs? | Version history plus an audit log of user actions |
| Change management | How does a change reach production safely? | Pull-request review, staged promotion, rollback |
| Policy enforcement | Which rules apply without a human checking? | Automated checks that block non-compliant workflows at save or run time |

"Only the platform team can deploy to production" is a policy; a role that lacks execute permission on production namespaces is the control that enforces it.

### What workflow governance involves in a large organization

Governance breaks down when every team runs its own scheduler with its own conventions. In large organizations, a platform team usually owns the orchestration layer and its guardrails, domain teams own their workflows inside separate namespaces or tenants, and security owns the policies and reads the audit trail.

On top of that split, a few practices do most of the work:

- Workflow definitions live in Git and are reviewed like application code.
- Development and production run in separate environments or tenants, and promotion between them is explicit.
- High-impact actions, such as infrastructure changes or payments, pass through an approval gate.
- Credentials live in a secrets manager, never in workflow files.
- Reusable templates make new workflows follow the rules from the first commit instead of being fixed in review.

A useful test: can an auditor answer "who changed this workflow, who approved it, and what ran" from the platform, without interviewing three teams?

## Governed vs ungoverned AI workflows

AI enters workflows in three ways, and each one moves the control point:

| Kind of AI workflow | What the AI does | What governance has to cover |
|---|---|---|
| Pipelines with a model step | Classifies, summarizes or scores data inside a fixed sequence of tasks, as in a [machine learning pipeline](/resources/ai/what-is-a-machine-learning-pipeline) | Data quality and lineage, model versions, review of outputs that feed decisions |
| [Agentic workflows](/resources/ai/agentic-workflows) | An [AI agent](/resources/ai/ai-agent) chooses which tools to call and in what order | The tools and permissions the agent gets, limits on cost and retries, approval before irreversible actions |
| AI-written workflows | A coding agent or copilot writes the workflow definition itself | Review of every generated change, a sandbox before production, tests and promotion rules, covered in [enterprise vibe coding](/resources/ai/enterprise-vibe-coding) |

An ungoverned AI workflow is one where any of these runs without the matching control. Typical failures: a refund email sent with an amount the model made up, an agent that keeps calling a paid API after an error, a generated SQL query that deletes rows in the wrong table, or a remediation script applied to production with nobody's sign-off. OWASP lists the agent side of this as [Excessive Agency](https://genai.owasp.org/llmrisk/llm062025-excessive-agency/) in its Top 10 for LLM Applications: too much functionality, too many permissions or too much autonomy.

Governed AI automation keeps the same task running and adds the controls: its definition is versioned and reviewed, it runs with the narrowest permissions the task needs, a person approves the steps that are costly to undo, and every prompt, output and decision is logged. These controls belong to the [orchestration layer](/resources/ai/ai-orchestration), which sees every run, rather than to each model call.

## AI governance best practices: six steps to put them into workflows

Published frameworks such as NIST's [AI Risk Management Framework](https://www.nist.gov/itl/ai-risk-management-framework), a voluntary set of guidelines published in 2023, describe what to manage. The steps below turn that kind of guidance into running workflows.

### Step 1: Anchor policy to business risk

Start from the decisions AI is allowed to influence: credit limits, customer messages, infrastructure changes, reports sent to leadership. Rank them by impact and reversibility. That ranking decides where approval gates go and which workflows need the strictest controls.

### Step 2: Translate principles into concrete controls

"Fairness" or "transparency" only count once they become checks a workflow can run. A fairness principle becomes a bias test on training data and model outputs; a transparency principle becomes a model card generated by the deployment workflow, listing performance, limitations and intended use.

### Step 3: Define roles and an AI governance intake and prioritization workflow

Name who writes policies, who implements controls, who reviews model performance and who responds to incidents. Then route every new AI project through intake: a short form on purpose, data used and impact, scored automatically, so high-risk projects get review from the start and low-risk ones aren't slowed down.

### Step 4: Put the checks inside existing pipelines

Add the checks to the CI/CD pipelines, data jobs and deployment workflows teams already use, following [workflow best practices](/docs/best-practices), so a failed check stops the run instead of producing a ticket.

### Step 5: Automate enforcement as code

Declarative workflows make the controls themselves versioned and reviewable. This Kestra flow refuses to train a model when the input data has missing identifiers:

```yaml
id: governed_model_training
namespace: company.ai

inputs:
  - id: data_uri
    type: STRING
    description: Local path or HTTPS URL of the Parquet training file

tasks:
  - id: data_quality_check
    type: io.kestra.plugin.jdbc.duckdb.Query
    sql: |
      SELECT count(*) AS missing_ids
      FROM read_parquet('{{ inputs.data_uri }}')
      WHERE user_id IS NULL;
    fetchType: FETCH_ONE

  - id: stop_on_bad_data
    type: io.kestra.plugin.core.execution.Fail
    condition: "{{ outputs.data_quality_check.row.missing_ids > 0 }}"
    errorMessage: "Training stopped: {{ outputs.data_quality_check.row.missing_ids }} rows have no user_id."

  - id: train_model
    type: io.kestra.plugin.scripts.python.Script
    script: |
      print("Data quality check passed. Starting model training...")
```

The rule sits in the workflow, so changing it means a reviewed change to the flow, with a revision to show for it.

### Step 6: Monitor and adapt

Models drift and the data they see changes over time. Track model performance, cost and the share of outputs reviewers reject, with [data observability](/resources/data/data-observability) and [data lineage](/resources/data/data-lineage) on the inputs. When reviewers keep rejecting the same kind of output, tighten the threshold or the prompt; when they approve everything, the gate may be in the wrong place.

## Human oversight: from full approval to approval by exception

Most teams set the level of review by risk:

- Full approval: every output waits for a person, which suits content published under the company's name or changes to production.
- Conditional approval: a review happens only above a threshold, such as an amount, a confidence score or a set of sensitive keywords.
- Approval by exception: the workflow proceeds unless a check flags the output as unusual, and only flagged runs reach a reviewer.

In Kestra, the [Approval task](/docs/workflow-components/approvals) covers all three. It pauses the execution until a reviewer approves or denies, runs a different branch for each answer, and approves by itself when its `autoApprove` condition is true. In this flow, an agent drafts the reply to a refund request but never sets the amount, which comes from the input. Refunds under 100 USD go out on their own; larger ones wait up to four hours for a reviewer:

```yaml
id: ai_refund_reply
namespace: company.support

inputs:
  - id: customer_message
    type: STRING
  - id: refund_amount
    type: INT

tasks:
  - id: draft_reply
    type: io.kestra.plugin.ai.agent.AIAgent
    provider:
      type: io.kestra.plugin.ai.provider.OpenAI
      modelName: gpt-5-mini
      apiKey: "{{ secret('OPENAI_API_KEY') }}"
    systemMessage: |
      You draft replies to refund requests. Do not mention any amount:
      the workflow adds the refund amount to the reply.
    prompt: |
      Customer message: {{ inputs.customer_message }}
      Draft a short reply confirming the refund.

  - id: review
    type: io.kestra.plugin.core.flow.Approval
    autoApprove: "{{ inputs.refund_amount < 100 }}"
    timeout: PT4H
    commentRequired: ON_DENY
    onWait:
      - id: notify_reviewer
        type: io.kestra.plugin.core.log.Log
        message: "Refund of {{ inputs.refund_amount }} USD waiting for review: {{ outputs.review.url }}"
    onApprove:
      - id: send_reply
        type: io.kestra.plugin.core.log.Log
        message: "Refund of {{ inputs.refund_amount }} USD. {{ outputs.draft_reply.textOutput }}"
    onDeny:
      - id: escalate
        type: io.kestra.plugin.core.log.Log
        message: "Reply rejected by {{ outputs.review.by }}: {{ outputs.review.comment }}"
```

The threshold is set in the flow by the team that owns it, not by the model. The execution keeps the inputs, the draft, who decided and their comment, and the flow revision shows the exact prompt. The `Log` tasks stand in for the email or ticketing step you would use. Without assigned reviewers, any user who can review executions in the namespace can decide; on Enterprise and Cloud, the task's `assignment` property limits the decision to named users or groups, and the [Approvals page](/docs/enterprise/governance/approvals) tracks every request. More patterns are in [human-in-the-loop orchestration](/resources/ai/human-in-the-loop-orchestration).

## Mapping the governance pillars to Kestra controls

| Pillar | Kestra control | Edition |
|---|---|---|
| Ownership | [Namespaces](/docs/workflow-components/namespace) and labels group flows by owning team; asset owners name who is accountable for the tables and resources a flow touches | Namespaces and labels: all editions. Asset owners: Enterprise, Cloud |
| Access control | [RBAC](/docs/enterprise/auth/rbac) with a resource-and-action model (for example `FLOW: EXECUTE`), each binding scoped to namespaces; [tenants](/docs/enterprise/governance/tenants) to separate business units, with isolated secrets and stored data | Enterprise, Cloud |
| Auditability | Flow [revisions](/docs/concepts/revision) you can compare and roll back; [audit logs](/docs/enterprise/governance/audit-logs) of every user action and resource change | Revisions: all editions. Audit logs: Enterprise, Cloud |
| Change management | [Git sync](/docs/version-control-cicd/git) and CI/CD; [Promote](/docs/enterprise/governance/promote) copies a flow between environments after a diff review | Git sync: all editions. Promote: Enterprise, Cloud |
| Policy enforcement | [Policies](/docs/enterprise/governance/policies) that inject, validate or block flow and plugin configuration at save and run time; [allowed plugins](/docs/enterprise/governance/allowed-plugins); [custom blueprints](/docs/enterprise/governance/custom-blueprints) as governed templates | Enterprise, Cloud |
| Human oversight | `Approval` task; assigned reviewers on the Approvals page | Approval task: all editions. Assigned reviewers: Enterprise, Cloud |

A policy can, for example, require a `team` label on every flow or cap concurrency in production, and it applies whether the flow was written by an engineer, generated by a copilot or calls an agent. Because the same guardrails cover a nightly ETL job, a Terraform change and an AI agent, there is one audit trail to read instead of one per tool. Deeper coverage is in [audit logs for orchestration](/resources/infrastructure/audit-logs-orchestration) and [RBAC for workflow orchestration](/resources/infrastructure/rbac-workflow-orchestration).

## Where governed AI workflows pay off

- Content generation: drafts reach a reviewer before publication, so tone and facts are checked without slowing every piece down.
- Infrastructure changes: an AI suggests a resource change from live metrics and an engineer approves the `terraform apply` step.
- Security remediation: an agent identifies a threat and proposes a fix, and an analyst confirms it before it touches production systems.
- Financial reporting: AI summarizes results and flags anomalies, and a reviewer signs off before the figures go into a report.

For multi-agent systems, the same controls apply across agents, systems and people through [agentic orchestration](/resources/ai/agentic-orchestration).
