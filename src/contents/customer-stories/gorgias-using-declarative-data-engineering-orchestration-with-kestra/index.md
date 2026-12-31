---
title: "Gorgias Declares Its Whole Data Stack as Code, With Kestra Running Ingestion, dbt, Reverse ETL and CI/CD"
rank: 2
description: "The Gorgias data team declares its flows in Terraform and runs Airbyte, dbt and Hightouch from one Kestra instance. Kestra also applies the team's own infrastructure changes."
metaTitle: "Gorgias & Kestra: A Data Stack Declared as Code"
metaDescription: "The Gorgias data team declares its flows in Terraform and runs Airbyte, dbt and Hightouch from one Kestra instance. Kestra also applies the team's own infrastructure changes."
heroImage: ./hero.png
featured: true
featuredImage: ./hero.png
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks: 
  - io.kestra.plugin.airbyte.connections.Sync
  - io.kestra.plugin.dbt.cloud.TriggerRun
  - io.kestra.plugin.hightouch.Sync
  - io.kestra.plugin.kubernetes.PodCreate
  - io.kestra.plugin.core.flow.Subflow
kpi1: |
  Terraform modules
  for writing a flow
  no Kestra syntax or credentials to learn
kpi2: |
  20,000+
  executions a month
  across more than 70 workflows
kpi3: |
  Kestra as CI/CD
  for its own infrastructure
  a GitHub change starts a Terraform apply
quote: Declarative Data Engineering is rising as Data teams embrace software
  practices and Kestra got this point right allowing data practitioners to
  collaborate around a common tool.
quotePerson: Antoine Balliet
quotePersonTitle: Senior Data Engineer
industry: SaaS
headquarter: Paris, France
region: Europe
companySize: "51–500"
solution: A data stack declared as code, with ingestion, transformation, reverse ETL and CI/CD run from one orchestrator
tagline: Leading AI customer experience platform for ecommerce brands
companyName: Gorgias
useCase: Airbyte ingestion, dbt transformations and Hightouch reverse ETL declared in Terraform and run from one orchestrator
useCaseShort: Data Orchestration
cta: "What would your data team stop maintaining if one orchestrator ran the pipelines and the deployments?"
intro: Gorgias builds an AI customer experience platform used by more than 15,000 ecommerce merchants. Its data team declares every flow in Terraform and runs ingestion, transformation, reverse ETL and its own deployments from Kestra.
deployment: Self-hosted
---

## A data stack managed as infrastructure as code

Gorgias builds an AI customer experience platform used by more than 15,000 ecommerce merchants. Its data team manages its stack as infrastructure as code: Airbyte for ingestion, dbt on BigQuery for transformation, and Hightouch for reverse ETL.

The tools it used before had basic scheduling and thin logs. Retries, event triggers and dependencies between jobs needed manual work.

## Flows that data practitioners write without learning the orchestrator

Gorgias runs open-source Kestra, self-hosted on Kubernetes.

![How Gorgias uses Kestra: flows declared in Terraform run Airbyte, dbt and Hightouch, and a GitHub change starts a Kestra flow that applies Terraform](./architecture.webp)

**Terraform modules in front of Kestra.** The team wraps flows in Terraform modules. A regular user writes a flow through a module and never touches Kestra syntax, authentication or connection details.

**Subflows for the generic tasks.** Each generic task is a subflow in plain YAML with declared inputs and outputs, and other flows call it.

**One pipeline from ingestion to reverse ETL.** A flow starts an Airbyte sync, runs the dbt transformations, then schedules the [Hightouch sync](/orchestration/hightouch) so business tools get current data. Retry policies on the dbt jobs became important when the team moved to BigQuery capacity pricing. Python extraction scripts run in the same flows.

**Kestra as the CI/CD engine.** A change in GitHub starts a Kestra flow, and the flow runs Terraform on the team's Kubernetes cluster. The [Kestra Terraform provider](/docs/terraform) applies the change to the local Kestra service, so the instance deploys its own configuration.

> "Kestra has been a keystone to design complex execution flows while enhancing our Infrastructure as Code best practices. It now empowers our ingestion with Airbyte, transformation with dbt, and our HighTouch reverse-ETL jobs seamlessly!"

## One control plane for the data team

- **More than 70 workflows run in production.**
- **More than 20,000 executions run each month.**
- **Ingestion, transformation and reverse ETL run from one place**, with their logs.
- **Retries and scheduling are automatic**, where they took manual work.
- **Infrastructure changes deploy through Kestra**, so the team maintains no separate CI/CD system for them.

## Kestra in the Gorgias stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Kubernetes</span>
<span class="stack-pill">Terraform</span>
<span class="stack-pill">Airbyte</span>
<span class="stack-pill">dbt</span>
<span class="stack-pill">BigQuery</span>
<span class="stack-pill">Hightouch</span>
<span class="stack-pill">GitHub</span>
</div>
