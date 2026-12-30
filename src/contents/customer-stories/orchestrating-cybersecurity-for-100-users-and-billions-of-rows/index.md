---
title: JPMorgan Chase Analysts Build Their Own Threat Intelligence Pipelines, With Kestra Handling Billions of Rows
rank: 1
description: JPMorgan Chase's cybersecurity division put 100+ users on Kestra in under three months, with thousands of API pulls a week and billions of rows processed through Trino, dbt and AWS.
metaTitle: "JPMorgan Chase & Kestra: Cybersecurity Workflows for 100+ Users and Billions of Rows"
metaDescription: JPMorgan Chase's cybersecurity division put 100+ users on Kestra in under three months, with thousands of API pulls a week and billions of rows processed through Trino, dbt and AWS.
heroImage: ./hero.jpeg
featuredImage: ./hero.jpeg
logo: ./logo.svg
logoDark: ./logo-dark.svg
tasks:
  - io.kestra.plugin.aws.s3.Trigger
  - io.kestra.plugin.jdbc.trino.Query
  - io.kestra.plugin.aws.cli.AwsCLI
  - io.kestra.plugin.dbt.cli.Build
kpi1: |
  Analyst-built
  threat intelligence pipelines
  100+ users define workflows without Python
kpi2: |
  Five stages
  in one workflow
  ingest, enrich, analyze, store, distribute
kpi3: |
  Under 3 months
  to deliver
  for the whole cybersecurity data lifecycle
quote: For the first time, with Kestra, our analysts weren't waiting for engineering to catch up. They could define the workflows themselves. That changed everything.
quotePerson: Product Owner
quotePersonTitle: Cybersecurity, JPMorgan Chase
industry: Banking
industry2: Investment
headquarter: New York City, USA
region: Americas
companySize: "5,000+"
solution: Threat intelligence and fraud detection data ingested, enriched, analyzed and distributed through one orchestration layer
tagline: Global financial services and investment banking leader
companyName: JPMorgan Chase
useCase: Threat intelligence and fraud detection data for 100+ analysts, product owners and engineers
useCaseShort: Security Automation
cta: "What would your analysts build if they did not have to wait for engineering?"
logoScale: 1.3
intro: JPMorgan Chase's cybersecurity division collects threat intelligence and fraud detection data for the whole bank. Its analysts and product owners now define those workflows themselves on Kestra.
---

## Threat intelligence for one of the world's largest banks

JPMorgan Chase's cybersecurity and technology division was asked to rethink how threat intelligence and fraud detection data is collected, enriched, analyzed and distributed across the bank. The environment had to serve hundreds of users, dozens of outside data sources and several business-critical products, under strict compliance rules.

The division had more than 100 active users: product owners, analysts and engineers. Many were technical, and not all of them wrote Python. The bank set one rule for the orchestration layer: it should not depend on Python.

## Dozens of feeds, billions of rows, no Python

The data came from two directions. Dozens of vendor feeds delivered millions of records a day on malicious domains, leaked credentials and dark web intelligence, some pulled every hour, some every six hours, some daily. Internal datasets held billions of rows of logs on suspicious transactions and user activity.

The division already ran Trino for queries, dbt for transformations and AWS for infrastructure, with S3 for storage. It needed something to run them together, with [role-based access](/docs/enterprise/auth/rbac) for more than 100 users, credentials kept in AWS Secrets Manager, and an audit record of every execution. The bank also required a design that could move to its private cloud or another public cloud, with one hot environment running at all times and warm environments ready for failover.

> "If one pipeline breaks, the risk is measured in millions. Reliability wasn't optional, it was the entire point."
>
> **Engineering Lead**, JPMorgan Chase

The teams had tried open-source orchestrators before. Some forced every workflow into Python. Others only covered specific automation tasks. Kestra's flows are declarative YAML that engineers can still extend.

## Five stages in one workflow

![How JPMorgan Chase's cybersecurity division uses Kestra: vendor feeds and internal logs are ingested, enriched with dbt, analyzed with Trino, stored in S3 and sent to products, dashboards and business units](./architecture.webp)

The first alpha covered the full sequence:

- **Ingestion.** Hourly API pulls, declared in a flow where they used to be scripted.
- **Enrichment.** dbt transformations add geolocation, categories and context to the raw feeds.
- **Analysis.** Trino queries match suspicious activity against the logs.
- **Storage.** Raw and curated datasets are pushed to S3.
- **Dissemination.** Results go to dashboards, applications and outside partners.

## Delivered in under three months

- **100+ users define and run workflows** without relying on Python.
- **Thousands of API pulls run every week**, with retries and monitoring.
- **dbt models run every six hours** and enrich new data as it arrives.
- **Pipeline turnaround dropped from minutes to seconds.**

Product owners now try new data sources without waiting weeks for an engineer, and engineers write plugins where they used to maintain scripts.

## Every cyber automation on one platform

The division plans to bring more teams, more feeds and more use cases onto Kestra.

> "Pretty much all of our cyber automations and analytics jobs should eventually run through this platform. It's not just a tool, it's becoming part of how we work."
>
> **Cybersecurity team**, JPMorgan Chase

## Kestra in the JPMorgan Chase cybersecurity stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Trino</span>
<span class="stack-pill">dbt</span>
<span class="stack-pill">AWS</span>
<span class="stack-pill">Amazon S3</span>
<span class="stack-pill">AWS Secrets Manager</span>
</div>
