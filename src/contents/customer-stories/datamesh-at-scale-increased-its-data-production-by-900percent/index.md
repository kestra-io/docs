---
title: Leroy Merlin France Lets Every Squad Ship Its Own Data Products, With Kestra as the Shared Platform
rank: 1
description: Leroy Merlin France's data platform team offers Kestra as an internal service. Product squads build their own data products on one shared pattern, across more than 7,400 flows and 500 namespaces.
metaTitle: "Leroy Merlin France & Kestra: A Data Platform Every Squad Can Build On"
metaDescription: Leroy Merlin France's data platform team offers Kestra as an internal service. Product squads build their own data products on one shared pattern, across more than 7,400 flows and 500 namespaces.
heroImage: ./hero.jpeg
featured: true
featuredImage: ./hero.jpeg
logo: ./logo.svg
logoDark: ./logo-dark.svg
tasks:
  - io.kestra.plugin.gcp.bigquery.Query
  - io.kestra.plugin.core.trigger.Flow
  - io.kestra.plugin.scripts.python.Script
  - io.kestra.plugin.jdbc.oracle.Query
  - io.kestra.plugin.gcp.gcs.Upload
  - io.kestra.plugin.powerbi.RefreshGroupDataset
kpi1: |
  +900%
  data production
  in two years, as squads build their own data products
kpi2: |
  7,400 flows
  across 500+ namespaces
  one namespace for each use case
kpi3: |
  250+ engineers
  build their own data products
  one merge ships a pipeline
quote: Kestra is the first tool that allowed us to develop without installation, use your browser and start to build a true business use case within a few hours.
quotePerson: Julien Henrion
quotePersonTitle: Head of Data, Leroy Merlin France
industry: Retail
headquarter: "Lezennes, France"
region: Europe
companySize: "5,000+"
solution: A self-service data platform where product squads build and deploy their own data products on one shared pattern
tagline: Global home improvement and gardening retailer
companyName: Leroy Merlin France
intro: Leroy Merlin France's data platform team runs Kestra as an internal service. Product squads build and deploy their own data products on it, following one pattern the platform team defines.
deployment: Self-hosted · Kestra Enterprise
useCase: A self-service data platform where product squads build and deploy their own data products
useCaseShort: Data Orchestration
cta: What could your squads ship if the data platform was a service they could build on themselves?
---

## A data platform run as an internal service

Leroy Merlin France is the French subsidiary of ADEO Group, one of the world's largest home improvement and gardening retailers, with 140 stores and more than 80,000 employees.

The data platform team runs Kestra as a service for the rest of the company. Product squads [own their data products](/resources/data/data-mesh-architecture) and build the pipelines for them. The platform team defines how a pipeline is built and keeps the service running.

## A cloud move that Airflow couldn't carry

Leroy Merlin France set itself a deadline to move fully to Google Cloud. Its schedulers and ELT tools were built for on-premises systems. The team tried [Google Cloud Composer](/vs/cloud-composer), then Airflow on Kubernetes. Tasks failed in its benchmarks, and a single badly written DAG could slow the whole cluster, so engineers could not be allowed to write DAGs without a mandatory review. That ruled out self-service.

Shipping a pipeline took days and involved four teams.

## One pattern, and a namespace for each use case

Leroy Merlin France has run Kestra since 2020, self-hosted on its own Kubernetes clusters on Google Cloud.

![How Leroy Merlin France uses Kestra: squads deploy flows from GitHub with Terraform into their own namespaces on self-hosted Kestra Enterprise, which runs ingestion and pipelines across BigQuery, Oracle, SFTP and Power BI](./architecture.webp)

**Every use case has its own namespace**, so each squad works inside its own space.

**One ingestion task does the whole job.** The team built a custom plugin, `DataPlatformIngest`. In one task it archives raw data, validates it against a schema, tracks lineage, loads it and applies quality rules. Source systems start an ingestion with an HTTPS call to the Kestra API.

**Deployed from every repository.** Flows live in GitHub and are deployed through Kestra's Terraform provider, so a merge puts a pipeline in production.

**Open to the whole company.** Role-based access and single sign-on in Kestra Enterprise let the team open the platform to every squad.

**Kestra where other systems are involved.** Pipelines that pull files from a partner's SFTP, read an Oracle database or [refresh a Power BI dataset](/resources/data/power-bi-refresh-automation) before or after a transformation run in Kestra, which handles the whole chain.

## 7,400 flows, built by the squads

- **More than 7,400 flows run across more than 500 namespaces.**
- **250+ engineers build their own data products** without waiting on a central team.
- **About 130 different task types are in use**, from BigQuery and Cloud Storage to Oracle, SFTP and Power BI.
- **A pipeline ships with a merge**, where it used to take days and four teams.
- **Squads reuse one pattern** for ingestion, defined by the platform team.

## AI in the engineers' hands

Data engineers at Leroy Merlin France work with GitHub Copilot connected to the tools they use every day. The team also asks a language model for a first set of data quality indicators, then takes them to business teams to adjust, where it used to wait for the business to supply them.

## Kestra in the Leroy Merlin France stack

Kestra Enterprise runs self-hosted on Google Kubernetes Engine, with Kafka and Elasticsearch behind it. BigQuery and Cloud Storage hold the data, Terraform and GitHub handle deployment, and custom plugins cover ingestion and data quality.

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">Kubernetes (GKE)</span>
<span class="stack-pill">BigQuery</span>
<span class="stack-pill">Google Cloud Storage</span>
<span class="stack-pill">Kafka</span>
<span class="stack-pill">Terraform</span>
<span class="stack-pill">GitHub</span>
<span class="stack-pill">Power BI</span>
</div>
