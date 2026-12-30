---
title: Displayce Moves Its Ad Data Pipelines Off Command-Line Scripts, With Kestra Orchestrating dbt, ClickHouse and S3
rank: 3
description: Displayce's data team moved its pipelines off command-line scripts and two legacy schedulers. Open-source Kestra now orchestrates S3, Athena, ClickHouse, PostgreSQL and dbt in about 250 flows.
metaTitle: "Displayce & Kestra: Ad Data Pipelines Across dbt, ClickHouse and S3"
metaDescription: Displayce's data team moved its pipelines off command-line scripts and two legacy schedulers. Open-source Kestra now orchestrates S3, Athena, ClickHouse, PostgreSQL and dbt in about 250 flows.
heroImage: ./hero.webp
featuredImage: ./hero.webp
logo: ./logo.svg
logoDark: ./logo-dark.webp
logoIcon: ./icon.svg
tasks: 
  - io.kestra.plugin.scripts.shell.Commands
  - io.kestra.plugin.core.flow.Subflow
  - io.kestra.plugin.jdbc.postgresql.Query
  - io.kestra.plugin.aws.s3.Trigger
  - io.kestra.plugin.core.trigger.Schedule
kpi1: |
  One orchestrator
  for the whole data stack
  S3, Athena, ClickHouse, PostgreSQL and dbt
kpi2: |
  40%
  less processing time
  with a 50% gain in workflow efficiency
kpi3: |
  250 flows
  on open-source Kestra
  more than 125,000 executions a month
quote: Kestra has enabled us to achieve scalability and establish a centralized
  platform for nuanced monitoring and orchestration
quotePerson: Engineer at Displayce
quotePersonTitle: ""
industry: Advertising
headquarter: Bordeaux, France
region: Europe
companySize: "51–500"
solution: One orchestrator for an ad data stack built on S3, Athena, ClickHouse, PostgreSQL and dbt
tagline: Digital out-of-home advertising platform across 1 million+ screens worldwide
companyName: Displayce
useCase: Orchestrating dbt, ClickHouse, PostgreSQL and S3 pipelines for a digital out-of-home ad platform covering more than 1 million screens
useCaseShort: Data Orchestration
cta: "What would your data team build if every pipeline ran and reported in one place?"
intro: Displayce buys digital out-of-home campaigns on more than 1 million screens worldwide. Its data team moved its pipelines off command-line scripts and legacy schedulers, and runs the whole data stack from Kestra.
deployment: Self-hosted · Kestra Open Source
---

## Ad data for more than a million screens, ingested from the command line

Displayce is a subsidiary of JCDecaux. It sits between JCDecaux, agencies and advertisers, and optimises the purchase, impact and quality of digital out-of-home campaigns on more than 1 million screens worldwide.

Its data ingestion ran on command-line tools, scheduled through Digdag and Nomad. As data volumes grew, the team had no single place to orchestrate or monitor those jobs.

## A data stack where every tool has one job

The data team gave each part of its stack a single role and put Kestra between them.

![How Displayce uses Kestra: schedules, file arrivals and webhooks start flows on open-source Kestra, which run ingestion, dbt transformations and loads across S3, Athena, PostgreSQL and ClickHouse](./architecture.webp)

**S3 is the data lake.** Raw and processed data are stored there, and Athena queries it directly for ad hoc analysis.

**dbt transforms, ClickHouse serves.** dbt cleans and enriches the data, then feeds ClickHouse, the columnar database behind analytics. PostgreSQL holds transactional and relational data for the applications.

**Kestra runs the flows between them.** It handles scheduling, dependencies between workflows and error handling. Flows run their commands in containers, call each other as subflows, and start on schedules, on files arriving in S3 or on webhooks.

**YAML flows the team maintains itself.** The team chose Kestra for its plugins, which connected to dbt and ClickHouse without custom integration work, and for flows defined in YAML.

> "Kestra's comprehensive plugin ecosystem allowed us to effortlessly integrate our existing tools, simplifying data flows significantly."
>
> **Engineer**, Displayce

## About 250 flows, monitored in one place

- **Processing time fell by 40%.**
- **Workflow efficiency rose by 50%**, and data quality and accuracy improved by 30%.
- **About 250 flows run on open-source Kestra**, with more than 125,000 executions a month.
- **Ingestion left Digdag and Nomad** for one platform that orchestrates and monitors every pipeline.

## Kestra in the Displayce stack

<div class="stack-row">
<span class="stack-pill">Kestra Open Source</span>
<span class="stack-pill">Amazon S3</span>
<span class="stack-pill">Amazon Athena</span>
<span class="stack-pill">ClickHouse</span>
<span class="stack-pill">PostgreSQL</span>
<span class="stack-pill">dbt</span>
<span class="stack-pill">Docker</span>
</div>
