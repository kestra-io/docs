---
title: "Top 7 Platform Engineering Tools to Build an IDP in 2026"
description: "Compare the leading platform engineering tools for internal developer platforms: workflow orchestration, developer portals, Kubernetes, IaC, and GitOps delivery."
metaTitle: "7 Best Platform Engineering Tools for IDPs in 2026"
metaDescription: "Compare the top platform engineering tools for internal developer platforms: Kestra, Backstage, Port, Kubernetes, Crossplane, OpenTofu, and Argo CD."
tag: "infrastructure"
date: 2026-12-01
lastUpdated: 2026-12-17
slug: "platform-engineering-tools"
faq:
  - question: "What is the difference between DevOps tools and platform engineering tools?"
    answer: "DevOps tools help teams build, test, and ship application code through pipelines. Platform engineering tools build an internal developer platform: standardized, self-service ways to get environments, infrastructure, and workflows, so application developers do not have to master every underlying system."
  - question: "Is Backstage required to build an internal developer platform?"
    answer: "No. Backstage provides a software catalog and portal framework, but a platform can start with a managed portal such as Port, or with the self-service forms that an orchestrator like Kestra generates from flow inputs. The portal is the front end; the platform also needs something that executes the requests."
  - question: "How does orchestration fit into a platform engineering architecture?"
    answer: "The orchestrator runs what a developer requests. When someone asks for an environment in a portal, it validates the inputs, waits for approval if needed, runs the provisioning tools, registers the result in DNS and monitoring, and tells the requester, with a log of every step."
  - question: "Can Terraform alone serve as a platform engineering tool?"
    answer: "Terraform and OpenTofu provision infrastructure and track its state. A platform also needs self-service triggers, approvals, access control, and the day-2 steps that come after provisioning, so IaC is one layer of the platform, not the whole of it."
  - question: "What makes declarative YAML valuable for internal developer platforms?"
    answer: "Declarative YAML describes workflows as reviewable files. Platform changes go through pull requests, are linted automatically, and can be rolled back with Git, instead of living as settings in a user interface."
---

> **TL;DR** — An internal developer platform combines several tools: a workflow orchestrator (Kestra) that runs self-service requests, a portal (Backstage or Port), Kubernetes as the runtime, Crossplane or OpenTofu/Terraform for infrastructure, and Argo CD for GitOps delivery. Start with the orchestration layer and the one request developers wait longest for.

Many internal developer platforms end up as a portal in front of a pile of Bash scripts and ticket queues. Platform engineering promises self-service and less cognitive load for developers, but the wrong tool mix creates one more layer that engineers route around.

This guide compares seven tools that cover the layers of a platform: Kestra, Backstage, Port, Kubernetes, Crossplane, OpenTofu or Terraform, and Argo CD. For each, it covers the role in the platform, the trade-offs, and who it fits.

## Core layers of a modern platform engineering stack

An internal developer platform (IDP) is not a single product. It is a set of tools that together provide golden paths for delivering software, provisioning environments, and running day-2 operations. Most platforms separate three layers:

1. **Interface:** the portal and software catalog where developers find services, read documentation, and request resources.
2. **Orchestration:** the layer that runs each request across systems: approvals, provisioning, DNS, secrets, health checks. This is where [infrastructure orchestration](/resources/infrastructure/infrastructure-orchestration) ties the tools together.
3. **Resources and runtime:** cloud providers, Kubernetes, Infrastructure as Code, and GitOps controllers that do the actual work.

Keeping orchestration separate from the portal keeps the automation reusable: the same workflow can be started from a portal button, a Git push, or a monitoring alert. A portal whose buttons open a ticket in a queue is not self-service.

## What to look for in platform engineering tools

### Self-service without leaking complexity

The goal of a golden path is to make the secure, supported way to deploy also the easiest one. Tools need APIs, webhooks, or declarative configuration that platform engineers can wrap in simple inputs. If a developer has to know subnet masks or IAM instance profiles to get an environment, the abstraction leaks. Good [self-service infrastructure](/resources/infrastructure/self-service-infrastructure) asks for a few high-level parameters and applies the standards behind the scenes.

### Governance and audit

Self-service without governance leads to cloud sprawl. The platform needs role-based access control (RBAC), separation between teams, SSO, and an audit trail of who started each run, with which inputs, and what changed.

### Everything as code

Platform components should be stored as code (YAML, HCL, Kubernetes manifests) rather than as settings clicked into a UI, so changes are reviewed in pull requests, tested, and rolled back with Git.

## 1. Kestra

Kestra is an open-source, declarative orchestration platform for infrastructure, data, and AI workflows. In a platform, it sits between the portal and the infrastructure: it receives the request and runs every step needed to fulfill it.

The flow below receives a request from a portal webhook, waits up to 24 hours for an approval, provisions the environment with OpenTofu, and notifies the requester. The OpenTofu code is stored as [namespace files](/docs/concepts/namespace-files) next to the flow.

```yaml
id: self-service-environment-provisioning
namespace: platform.infra

inputs:
  - id: environment_name
    type: STRING
    defaults: dev-preview
  - id: requester_email
    type: EMAIL
  - id: ttl_hours
    type: INT
    defaults: 8

tasks:
  - id: log_request
    type: io.kestra.plugin.core.log.Log
    message: "Environment {{ inputs.environment_name }} requested by {{ inputs.requester_email }}"

  - id: approval_gate
    type: io.kestra.plugin.core.flow.Approval
    timeout: PT24H
    denyBehavior: FAIL
    expireBehavior: FAIL

  - id: provision
    type: io.kestra.plugin.opentofu.cli.OpenTofuCLI
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: ghcr.io/opentofu/opentofu:1.10
    namespaceFiles:
      enabled: true
    env:
      TF_VAR_environment_name: "{{ inputs.environment_name }}"
      TF_VAR_ttl_hours: "{{ inputs.ttl_hours }}"
    beforeCommands:
      - tofu init -input=false
    commands:
      - tofu apply -auto-approve -input=false -no-color

  - id: notify_requester
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('PLATFORM_SLACK_WEBHOOK') }}"
    payload: |
      {"text": "Environment {{ inputs.environment_name }} is ready for {{ inputs.requester_email }}."}

errors:
  - id: notify_failure
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('PLATFORM_SLACK_WEBHOOK') }}"
    payload: |
      {"text": "Provisioning of {{ inputs.environment_name }} failed or was not approved (execution {{ execution.id }})."}

triggers:
  - id: portal_webhook
    type: io.kestra.plugin.core.trigger.Webhook
    key: "{{ secret('PORTAL_WEBHOOK_KEY') }}"
    inputs:
      environment_name: "{{ trigger.body.environment_name }}"
      requester_email: "{{ trigger.body.requester_email }}"
```

What the flow shows: nothing is provisioned without an approval, an unapproved or failed request alerts the team instead of failing silently, and every run keeps its inputs, logs, and outcome in the Kestra UI. The same inputs also render as a form in Kestra, so a team can start without a separate portal.

### Strengths

- **Workflows as code:** YAML flows are reviewed in Git like any other change.
- **Any tool, any language:** tasks run OpenTofu, Terraform, Ansible, Python, shell, or any container image.
- **Event-driven:** flows start from portal webhooks (Port, Backstage), schedules, message queues, or the UI.
- **Human approvals:** the [`Approval` task](/docs/workflow-components/approvals) stops a run until someone approves or denies it, before production or costly changes.
- **Enterprise controls:** SSO, RBAC, audit logs, and worker groups for isolated networks in Kestra Enterprise.

Kestra is already used for this kind of work. The Foundation team at [Amdocs](/stories/amdocs) delivers integration environments as a service with Kestra: end-to-end environment provisioning, deployment, and automated validation at scale. [Dataport](/stories/dataport), Germany's public-sector IT services provider, standardized API-driven cloud orchestration on its private cloud with Kestra as a government-grade orchestration control plane.

### Trade-offs

Kestra is not a software catalog or API documentation portal. Teams that need a full catalog pair it with Backstage or Port, which then call Kestra to run the requests.

**Kestra is best for** platform teams that need one workflow layer for provisioning, environment lifecycles, and day-2 operations behind self-service, with or without a separate portal. See [infrastructure automation with Kestra](/infra-automation).

## 2. Backstage

[Backstage](https://backstage.io/docs/overview/what-is-backstage) is an open-source framework for building developer portals, created at Spotify and now a CNCF project.

### Strengths

Its Software Catalog centralizes service ownership, metadata, and API specifications, and TechDocs renders Markdown documentation stored next to the code. Software Templates let developers start new projects from a standard skeleton.

### Trade-offs

Backstage is a framework, not a finished product. Running it means a team fluent in TypeScript and React to maintain plugins, authentication, and upgrades. Templates scaffold code, but provisioning and day-2 actions usually call an external orchestrator or CI system.

**Backstage is best for** large organizations with dedicated platform engineers who want a highly customized, code-driven portal and catalog.

## 3. Port

[Port](https://docs.port.io/) is a commercial internal developer portal delivered as SaaS.

### Strengths

Port gives teams a configurable portal without building one. Platform engineers model their own entities (services, environments, cloud resources) as blueprints, and expose self-service actions as forms. When a developer submits an action, Port validates the inputs and sends the payload to a backend such as a webhook, a CI pipeline, or an orchestrator.

### Trade-offs

Port is a commercial product. It provides the catalog, the forms, and workflows with approvals, but the technical steps still run in another system, such as Kestra, GitHub Actions, or a Kubernetes operator.

**Port is best for** teams that want a ready-to-use portal with catalogs and self-service forms, without maintaining TypeScript plugins.

## 4. Kubernetes

Kubernetes is the open-source container orchestrator maintained by the CNCF and the common runtime for cloud-native platforms.

### Strengths

Kubernetes gives platform teams one deployment target across clouds: standard packaging, networking, autoscaling, and declarative reconciliation. Monitoring, security, and delivery tools all talk to the same API, which simplifies the rest of the stack. Teams that run batch and platform jobs on clusters often add [Kubernetes workflow orchestration](/resources/infrastructure/kubernetes-workflow-orchestration) on top.

### Trade-offs

Exposing raw Kubernetes objects (Deployments, Services, Ingresses, NetworkPolicies) to product developers defeats the purpose of a platform. Teams wrap them in Helm charts, Crossplane compositions, or automated pipelines.

**Kubernetes is best for** the compute and networking layer underneath the platform.

## 5. Crossplane

[Crossplane](https://docs.crossplane.io/latest/) is an open-source CNCF project that turns a Kubernetes cluster into a control plane for cloud resources.

### Strengths

Crossplane extends the Kubernetes API to external services such as managed databases, storage buckets, or networks. Platform teams define composite resources that bundle several cloud resources behind one simple object. A developer requests a `PostgresInstance` in a Kubernetes manifest; Crossplane provisions it and keeps reconciling it, reverting manual changes made in the cloud console.

### Trade-offs

Crossplane requires solid Kubernetes skills: custom resources, controllers, and compositions. Debugging a failed reconciliation in nested compositions is harder than reading a linear IaC log. It reconciles resource state, but it is not built for multi-step procedures, migrations, or human approvals.

**Crossplane is best for** Kubernetes-native teams that want to manage cloud infrastructure as Kubernetes resources with continuous drift correction.

## 6. OpenTofu / Terraform

HashiCorp Terraform and [OpenTofu](https://opentofu.org/docs/), its open-source fork hosted by the Linux Foundation, are declarative Infrastructure as Code tools for cloud and on-premises resources.

### Strengths

OpenTofu (MPL 2.0) and Terraform (BSL 1.1) provide the provisioning layer of most platforms. Their providers cover public clouds, SaaS products, and hypervisors, so platform teams can publish reviewed modules for standard VPCs, Kubernetes clusters, or IAM baselines, which self-service requests then call. Teams choosing where to run these modules can compare [Spacelift alternatives](/resources/infrastructure/spacelift-alternatives).

### Trade-offs

Running `tofu apply` is not a self-service experience. Teams still need input validation, access control, locking, and the steps that come after provisioning, such as seeding data or triggering scans.

**OpenTofu and Terraform are best for** defining reusable, versioned infrastructure modules with tracked state.

## 7. Argo CD

[Argo CD](https://argo-cd.readthedocs.io/en/stable/) is an open-source GitOps continuous delivery tool for Kubernetes, maintained by the CNCF.

### Strengths

Argo CD runs in the cluster, watches Git repositories, and keeps the live state of applications in sync with the manifests. Developers change an image tag in Git and [Argo CD](/resources/infrastructure/argocd) rolls it out, with a dashboard showing health and drift.

### Trade-offs

Argo CD is scoped to Kubernetes workloads. It does not manage resources outside the cluster or coordinate steps that involve SaaS systems, database migrations, or infrastructure provisioning.

**Argo CD is best for** continuous delivery of containerized applications on Kubernetes.

## Comparing platform engineering tools across layers

| Tool | Layer | License | Deployment | Best for | Role next to Kestra |
|---|---|---|---|---|---|
| **Kestra** | Orchestration | Apache 2.0 (Core) | Self-hosted, cloud, hybrid | Self-service provisioning, environment lifecycles, day-2 operations | The workflow layer that runs requests across the stack |
| **Backstage** | Portal and catalog | Apache 2.0 | Self-hosted | Custom catalogs and documentation in large organizations | Front end; Kestra runs the actions |
| **Port** | Portal and catalog | Commercial | SaaS | Ready-made portal with self-service forms | Captures requests; Kestra runs them |
| **Kubernetes** | Runtime | Apache 2.0 | Managed or self-hosted clusters | Container compute and networking | Runs workloads; Kestra coordinates jobs on it |
| **Crossplane** | Cloud control plane | Apache 2.0 | On Kubernetes | Cloud resources as Kubernetes objects | Reconciles resources; Kestra runs the wider procedures |
| **OpenTofu / Terraform** | Infrastructure as Code | MPL 2.0 / BSL 1.1 | CLI, runners | Reusable infrastructure modules | Kestra wraps runs in inputs, approvals, and follow-up steps |
| **Argo CD** | GitOps delivery | Apache 2.0 | On Kubernetes | Application delivery to clusters | Delivers apps; Kestra handles cross-system steps |

## Backstage, Port, or an orchestrator: which one first?

Start with the orchestrator if people know what to ask for and wait days to get it. Start with Backstage or Port if they cannot find the service, its owner, or its documentation. The two work together, so the choice is about order.

| What you see today | Start with | Reason |
|---|---|---|
| Requests are well known but sit in a ticket queue | Kestra and its input forms | The delay is in the work behind the request, which a portal does not shorten |
| Nobody can say who owns a service | Backstage or Port, with Kestra behind the first action | A catalog fixes this, and one working action gives people a reason to open it |
| A portal exists, but its buttons open tickets | Kestra behind the existing portal | Developers keep the page they know, and the button starts a flow |
| No one on the team writes TypeScript | Kestra's forms, or Port if you also need a catalog | Backstage needs people to build and maintain it |

Port overlaps with an orchestrator more than Backstage does. Its workflows chain approvals and conditions, then [hand each technical step](https://docs.port.io/workflows/overview/) to the system that already does it. Put each approval in one place: in Port when it depends on catalog data such as the service owner, in Kestra when it depends on what the run finds, such as a name already in use or a size above the limit.

The [self-service Kubernetes namespace blueprint](/blueprints/kubernetes-namespace-self-service-provisioning) shows the split. A portal posts the request to a webhook. Kestra approves small requests by policy, asks a person about the others, creates the namespace with its quota and access rules, and flags it for deletion once it expires.

## How to design your platform engineering architecture

Start from the bottleneck developers feel most, not from the full tool list. In each of the patterns below, Kestra is the layer that runs the requests.

### Standardizing infrastructure

When the pain is slow tickets for cloud accounts or inconsistent environments:

- **Interface:** Kestra's input forms, or Port actions.
- **Orchestration:** Kestra for inputs, policy checks, approvals, and day-2 operations.
- **Provisioning:** OpenTofu or Terraform modules for accounts, IAM, and networking.

Platform engineers publish approved templates; developers start them on their own; Kestra keeps the approvals and the audit trail.

### Self-service data pipelines

Data platform teams manage warehouse access, compute, dbt models, and data quality checks:

- **Interface:** Git repositories and Kestra triggers.
- **Orchestration:** Kestra for dependencies, ingestion, and transformations.
- **Compute and transformation:** Snowflake, BigQuery, Databricks, or DuckDB, with dbt.

Analytics engineers describe schedules, retries, and alerts in YAML instead of maintaining scheduler infrastructure. See [data orchestration with Kestra](/data).

### Scaling service catalogs in large organizations

When hundreds of developers need to find services, owners, and APIs:

- **Interface:** Backstage or Port as the single entry point.
- **Orchestration:** Kestra receiving catalog webhooks to onboard services, provision resources, and shut environments down.
- **Runtime and delivery:** Kubernetes clusters, with Argo CD syncing deployments from Git.

## Automating self-service developer workflows with Kestra

A common failure is a portal with nothing behind its buttons, or buttons wired straight to CI. CI systems are built for short builds, not for long-running infrastructure workflows that pause for approval and span several systems.

With Kestra behind the portal, a request such as "create a preview environment" follows one path: the webhook trigger receives the payload, the flow validates it, provisions with OpenTofu, creates the Kubernetes namespace and credentials, commits the Argo CD application manifest to Git, and sends the access URL to the developer. Approvals stop the run where needed, and every execution keeps its logs and inputs for audit. Practical patterns are collected in [platform engineering with Kestra](/use-cases/platform-engineers).

## Accelerating platform adoption without tool sprawl

Platforms succeed on adoption, not on the number of tools installed. It's common to see a team spend a year building a custom portal before automating a single production request.

Start with the request developers wait longest for, such as preview environments, database credentials, or cloud sandboxes. Automate it end to end, then add a catalog, GitOps delivery, and more golden paths once developers trust the first one.
