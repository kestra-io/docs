---
title: Acxiom Gives Every Enterprise Client Its Own Isolated Pipelines, With Kestra as the Base of Its Cloud Platform
rank: 2
description: Acxiom embedded Kestra as the orchestration layer under its Axiom Cloud platform. Each enterprise client runs as an isolated tenant, and one metadata-driven flow template adapts to every client.
metaTitle: "Acxiom & Kestra: An Isolated Tenant for Every Enterprise Client"
metaDescription: Acxiom runs each enterprise client as an isolated Kestra tenant on AWS and Databricks, with one metadata-driven flow template and Terraform-managed deployment.
heroImage: ./hero.png
featured: true
featuredImage: ./featured.jpg
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks:
  - io.kestra.plugin.databricks.job.CreateJob
  - io.kestra.plugin.kubernetes.PodCreate
  - io.kestra.plugin.terraform.cli.TerraformCLI
  - io.kestra.plugin.scripts.python.Script
kpi1: |
  One tenant per client
  with its own workers and secrets
  onboarded by the same Terraform run
kpi2: |
  120+ engineers
  define and deploy their own workflows
  in YAML, over existing Scala and Python
kpi3: |
  50+ enterprise clients
  each in an isolated environment
  on one deployment model
quote: Kestra was the only tool that combined true multi-tenant isolation, metadata-driven orchestration, and easy integration with our existing AWS and Databricks environments. It provided the foundation we needed to scale confidently.
quotePerson: Director of Engineering
quotePersonTitle: ""
industry: Customer Intelligence
industry2: Marketing
headquarter: "Conway, Arkansas, USA"
region: Americas
companySize: "5,000+"
solution: Acxiom is a data technology company that provides customer data management, data integration and marketing intelligence to global enterprise brands. Through its Axiom Cloud platform, Acxiom helps clients ingest, validate, cleanse and enrich data at scale, with each client running as an isolated tenant.
tagline: Global leader in customer intelligence and AI-driven marketing
companyName: Acxiom
useCase: Running 50+ enterprise clients in isolated multi-tenant pipelines on the Axiom Cloud platform
useCaseShort: Data Orchestration
deployment: Self-hosted (Kubernetes)
intro: Acxiom embedded Kestra as the orchestration layer under its Axiom Cloud product suite. Every enterprise client runs as an isolated tenant with dedicated workers and secrets. What began with one data ingestion product now spans several products on one deployment model, serving more than 50 enterprise clients.
cta: "What would your data operations look like if every enterprise client ran on its own isolated pipeline environment?"
---

## Client data that must stay separated at every layer

<div class="problem-list">
<div class="problem-item">
<span class="problem-number">01</span>
<div class="problem-title">In-house orchestration couldn't meet enterprise-grade isolation requirements</div>
<div class="problem-desc">Acxiom's enterprise clients handle sensitive customer data and require strict separation of storage, compute, secrets and access controls. The internal orchestration system the team had built couldn't isolate each client without custom engineering for every new customer, and that stopped working as the client base grew.</div>
</div>
<div class="problem-item">
<span class="problem-number">02</span>
<div class="problem-title">Existing Scala and Python pipelines needed to run without being rewritten</div>
<div class="problem-desc">Acxiom's data engineers had built pipelines in Scala and Python over years. Any new orchestration layer had to wrap that code and run it as it was. Tools that required a proprietary runtime or a rewrite in a new framework were ruled out before the evaluation began.</div>
</div>
<div class="problem-item">
<span class="problem-number">03</span>
<div class="problem-title">Metadata-driven workflows at scale had no clean implementation path</div>
<div class="problem-desc">Axiom Cloud is a multi-product platform. Different clients receive different data products, each with its own schemas, schedules and business rules. The existing tooling could only hardcode that logic client by client. Acxiom needed parameterized workflows that read each client's configuration from metadata.</div>
</div>
</div>

<div class="problem-close">
<div class="problem-close-prefix">// The requirement</div>
An orchestration layer that could serve as the <strong class="problem-close-key">foundation for a commercial multi-tenant platform.</strong>
</div>

## A tenant for every client, from one playbook

![How Acxiom uses Kestra: a central Kestra instance orchestrates workflows that run in per-client environments on AWS, with Databricks, AWS Glue and AWS Batch doing the heavy compute](./architecture.webp)

<div class="fix-list">
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">Per-client tenant isolation without rebuilding the platform for each customer</div>
<div class="fix-desc">Kestra's multi-tenancy model gave Acxiom a way to run each enterprise client in a dedicated environment with its own EKS workers and secrets, provisioned through one Terraform process. Onboarding a new client means running the same deployment playbook.</div>
</div>
</div>
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">YAML-first orchestration that wraps existing code without rewriting it</div>
<div class="fix-desc">Kestra's declarative workflow definitions let Acxiom's engineers express pipeline logic in YAML while running the underlying Scala and Python code unchanged. <em class="inline-quote">"We no longer manage workflows manually, we define them clearly in YAML, deploy, and trust Kestra to run them smoothly. This dramatically improved our productivity and scalability."</em> The orchestration layer sits on top of the existing code.</div>
</div>
</div>
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">Metadata-driven parameterization across the full client base</div>
<div class="fix-desc">Acxiom uses Kestra's dynamic expression language to parameterize workflows from a central metadata store. A single flow template adapts to each client's schema, schedule, and business rules at runtime, so there is no codebase per client. <em class="inline-quote">"Kestra's YAML-based approach is intuitive for our engineers and powerful enough to dynamically handle metadata-driven automation at scale. It changed the way we operate."</em></div>
</div>
</div>
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">Terraform-managed deployment across every environment</div>
<div class="fix-desc">Kestra's Terraform provider lets Acxiom declare, version, and deploy flows across all client environments in code. A change to a shared workflow propagates to every tenant through the same CI/CD pipeline, and infrastructure and orchestration are managed as one stack.</div>
</div>
</div>
</div>

## What the Axiom Cloud platform runs on

<div class="results-list">
<div class="result-item">
<div class="result-metric">120+ engineers self-serving</div>
<div class="result-desc">Engineers across Acxiom's data teams define and deploy workflows without waiting on a central platform team. Kestra's RBAC keeps each team scoped to their own namespace.</div>
</div>
<div class="result-item">
<div class="result-metric">50+ enterprise clients, fully isolated</div>
<div class="result-desc">Each of Acxiom's enterprise clients runs in its own provisioned environment, with dedicated secrets and compute. Onboarding goes through the same Terraform deployment process every time.</div>
</div>
<div class="result-item">
<div class="result-metric">Kestra as the foundation of Axiom Cloud</div>
<div class="result-desc">What started as orchestration for one data ingestion product now spans the full Axiom Cloud platform. Kestra orchestrates pipelines across several products on the same multi-tenant model. <em class="inline-quote">"Kestra gives us a scalable foundation for innovation. We're now positioned to handle today's complexity and future advancements in AI-driven analytics and real-time orchestration."</em></div>
</div>
</div>

## Kestra at Acxiom

Acxiom designed a hub-and-spoke architecture on AWS. A central Kestra instance is the hub, and workflows execute in per-client spoke environments. Each spoke is a dedicated EKS cluster with its own worker group and secrets, [isolated from every other client](/resources/infrastructure/multi-tenancy-orchestration).

Heavy computing runs outside the Kestra workers, on [Databricks](/orchestration/databricks), AWS Glue and AWS Batch. Kestra creates and sequences the jobs and handles the logic around them: parameters from metadata, dependencies, error handling and retries. Acxiom also maintains its own plugins, including an AWS Glue connector.

The Terraform provider covers the deployment lifecycle. Flow definitions, namespace configuration and variables are declared in code, versioned in Git and deployed to every environment. Adding a client tenant and updating a shared workflow follow the same path, which is a pull request, a review and a Terraform apply.

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">Kubernetes (EKS)</span>
<span class="stack-pill">AWS</span>
<span class="stack-pill">S3</span>
<span class="stack-pill">Databricks</span>
<span class="stack-pill">AWS Glue</span>
<span class="stack-pill">AWS Batch</span>
<span class="stack-pill">Terraform</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">Scala</span>
</div>
