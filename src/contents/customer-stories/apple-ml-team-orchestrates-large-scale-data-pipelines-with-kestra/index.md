---
title: Apple's ML Team Chose Kestra Over Airflow to Keep 200 Engineers Coding on ML
rank: 1
description: Apple's 200-engineer ML team ran Airflow for years, then chose Kestra for the pipelines that feed its ML platform.
metaTitle: "Apple & Kestra: Why a 200-Engineer ML Team Replaced Airflow"
metaDescription: Apple's 200-engineer ML team ran Airflow for years, then chose Kestra for the pipelines that feed its ML platform.
heroImage: ./hero.jpeg
featuredImage: ./hero.jpeg
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks:
  - io.kestra.plugin.scripts.python.Commands
  - io.kestra.plugin.aws.s3.Upload
  - io.kestra.plugin.jdbc.postgresql.Query
  - io.kestra.plugin.core.flow.Parallel
kpi1: |
  Airflow replaced
  for 200 ML engineers
  after years of running it
kpi2: |
  One ML platform
  fed by Kestra
  from the App Store, Apple Music and devices
kpi3: |
  No Python
  to define a pipeline
  flows are declarative YAML
quote: I want to highlight their robustness, which is crucial at our scale. Few companies operate at this level, especially in AI/ML.
quotePerson: Senior Engineering Manager
quotePersonTitle: Apple ML Team
industry: Technology Services
headquarter: Cupertino, USA
region: Americas
companySize: "5,000+"
solution: Airflow replaced by declarative YAML pipelines between the data warehouse and the ML platform, for a 200-engineer ML team
tagline: Global technology company behind iPhone, Mac, and the world's largest app marketplace
companyName: Apple
useCase: Replacing Airflow for the ETL pipelines that feed the ML platform
useCaseShort: Data Orchestration
cta: "What would your engineers build if defining a pipeline took no orchestration code?"
intro: Apple's ML team has 200 engineers and some of the largest data volumes in the world. After years on Airflow it chose Kestra, so its engineers write code for ML and none for pipelines.
---

## Data from the App Store, Apple Music and devices

Apple's ML team has 200 engineers. Data reaches them from the App Store, Apple Music, device debugging logs and user interactions. All of it has to be ingested, cleaned and delivered to a central ML platform, where the team builds and analyzes its models.

## Years on Airflow

Apache Airflow ran these pipelines for years. It came with Python DAG definitions, a complex scheduler, dependency management, and specialist knowledge to tune, debug and scale it. For 200 engineers whose job is ML, that was time spent on the orchestrator.

> "Apache Airflow is complex and has been challenging to manage, with significant operational overhead."
>
> **Apple ML Team**

## Code for ML, none for pipelines

The team looked at the alternatives and chose Kestra on four factors: scalability, YAML-based configuration, pricing and error handling.

Apple's engineers write code all day, so YAML was never about avoiding code. They wanted their code to go into ML work, and a pipeline definition to take none.

> "Coding is not a problem for us, but the problem here is that we want to be coding for solving our problems."
>
> **Apple ML Team**

| | With Airflow | With Kestra |
|---|---|---|
| Defining a pipeline | Python DAGs | Declarative YAML, in any language |
| Fault tolerance | Hard to configure | Retries and error handling in each flow |
| Running the orchestrator | Ongoing work to tune, debug and scale | Runs at Apple's scale without constant attention |
| Who can write a pipeline | Engineers with Airflow expertise | Any engineer on the team |

The [Airflow migration guide](/resources/migration/airflow) covers how to move DAGs, and [Kestra vs Airflow](/vs/airflow) compares the two in detail.

## The pipelines that feed the ML platform

![How Apple's ML team uses Kestra: data from the App Store, Apple Music, device logs and user interactions is ingested, transformed and delivered to the ML platform](./architecture.webp)

Kestra runs the pipelines that move data between Apple's data warehouse and its ML platform. They are multi-step ETL workflows over sources with different schemas, latencies and failure modes. Kestra orchestrates ingestion, transformation and delivery into the platform where models are trained and served.

The 200 engineers define flows, monitor runs, handle exceptions and change pipeline logic in Kestra every day.
