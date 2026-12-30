---
title: Copines de Voyage Moves From PHP Cron Jobs to dbt and BigQuery, With Kestra Orchestrating the New Stack
rank: 3
description: Copines de Voyage, a travel agency for women, replaced PHP scripts and cron jobs with BigQuery, dbt and Kestra, working with its partner Data Hanalytics. The team reports twice the efficiency.
metaTitle: "Copines de Voyage & Kestra: From PHP Cron Jobs to dbt and BigQuery"
metaDescription: Copines de Voyage replaced PHP scripts and cron jobs with BigQuery, dbt and Kestra, working with its partner Data Hanalytics. The team reports twice the efficiency.
heroImage: ./hero.webp
featuredImage: ./hero.webp
logo: ./logo.svg
logoIcon: ./icon.svg
tasks:
  - io.kestra.plugin.dbt.cloud.TriggerRun
  - io.kestra.plugin.jdbc.mysql.Query
  - io.kestra.plugin.gcp.bigquery.Load
  - io.kestra.plugin.aws.cli.AwsCLI
kpi1: |
  PHP and cron
  replaced
  by BigQuery, dbt and Kestra
kpi2: |
  x2
  team efficiency
  less manual work on ingestion and processing
kpi3: |
  Terabytes
  of data parsed from APIs
  loaded into BigQuery and modelled with dbt
quote: The experience with Kestra is just awesome.
quotePerson: Thomas Tourlourat
quotePersonTitle: Copines de Voyage
industry: Travel Industry
headquarter: Annecy, France
region: Europe
companySize: "1–50"
solution: A data stack rebuilt on BigQuery, dbt and Kestra in place of PHP scripts and cron jobs
tagline: Exclusive travel agency for women
companyName: Copines de Voyage
useCase: API ingestion into BigQuery and dbt modelling, replacing PHP scripts and cron jobs
useCaseShort: Data Orchestration
cta: "What would your team build if its cron jobs became flows it could see?"
intro: Copines de Voyage organises trips for women. Its growing IT team replaced PHP scripts and cron jobs with BigQuery, dbt and Kestra, working with its partner Data Hanalytics.
---

## A travel agency that outgrew its cron jobs

Copines de Voyage is a travel agency that organises trips exclusively for women. Its data ran on PHP scripts scheduled with [cron jobs](/resources/infrastructure/migrate-from-cron), a setup with no central place to see or manage a workflow.

The IT team was growing and wanted one platform for workflows that were getting more complex. "We were growing fast and needed more structure," the team said.

## A new stack, built with Data Hanalytics

Copines de Voyage rebuilt its data stack with its partner Data Hanalytics, on BigQuery, dbt and Kestra. Data Hanalytics recommended Kestra because the team could use it straight away.

> "Kestra is easy and offers great accessibility; we can see things quite quickly."
>
> **Team member**, Copines de Voyage

![How Copines de Voyage uses Kestra: data from APIs and the application database is loaded into BigQuery and modelled with dbt, in place of PHP scripts and cron jobs](./architecture.webp)

**Ingestion into BigQuery.** Flows parse data from APIs and load it into BigQuery.

**Modelling with dbt.** Kestra triggers the dbt runs that model the data once it has landed.

**YAML flows the whole team can read.** New team members get started quickly, and the team builds new pipelines in the same format.

**Workflows the team can watch.** Each run now shows in Kestra.

## Twice the efficiency for the team

- **PHP scripts and cron jobs are replaced** by BigQuery, dbt and Kestra.
- **The team reports twice the efficiency.**
- **Terabytes of data are parsed from APIs.**
- **Ingestion and processing need far less manual work**, which frees the team for other projects.

> "The experience with Kestra support is just awesome. I already convinced a friend to use Kestra for his data processes."
>
> **Team member**, Copines de Voyage

Copines de Voyage plans to add ingestion sources and refine its data models.

## Kestra in the Copines de Voyage stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">BigQuery</span>
<span class="stack-pill">dbt</span>
<span class="stack-pill">MySQL</span>
<span class="stack-pill">YAML flows</span>
</div>
