---
title: Apple's ML Team Feeds Its Models at App Store Scale, With Kestra Running the Pipelines
rank: 1
description: Apple's 200-engineer ML team replaced Airflow with Kestra to run the ETL pipelines that feed its ML platform from the App Store, Apple Music and device data.
metaTitle: "Apple & Kestra: 200 ML Engineers on Declarative Data Pipelines"
metaDescription: Apple's 200-engineer ML team replaced Airflow with Kestra to run the ETL pipelines that feed its ML platform from the App Store, Apple Music and device data.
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
  200
  ML engineers
  building pipelines on Kestra
kpi2: |
  Declarative
  pipelines in YAML
  no Python needed to define one
kpi3: |
  One ML platform
  fed by Kestra
  from the App Store, Apple Music and devices
quote: I want to highlight their robustness, which is crucial at our scale. Few companies operate at this level, especially in AI/ML.
quotePerson: Senior Engineering Manager
quotePersonTitle: Apple ML Team
industry: Technology Services
headquarter: Cupertino, USA
region: Americas
companySize: "5,000+"
solution: ETL pipelines between the data warehouse and the ML platform, defined in declarative YAML by a 200-engineer ML team
tagline: Global technology company behind iPhone, Mac, and the world's largest app marketplace
companyName: Apple
useCase: ETL pipelines that feed the ML platform from the App Store, Apple Music and device data
useCaseShort: Data Orchestration
cta: "What would your engineers build if defining a pipeline took no orchestration code?"
intro: Apple's ML team has 200 engineers and some of the largest data volumes in the world. It replaced Airflow with Kestra to run the pipelines that feed its ML platform.
---

## Data from the App Store, Apple Music and devices

Apple's ML team has 200 engineers. Data reaches them from the App Store, Apple Music, device debugging logs and user interactions. All of it has to be ingested, cleaned and delivered to a central ML platform, where the team builds and analyzes its models.

Apache Airflow ran these pipelines for years.

> "Apache Airflow is complex and has been challenging to manage, with significant operational overhead."
>
> **Apple ML Team**

## Engineers who want to code on their own problems

The team evaluated Prefect, Dagster and Kestra. Four factors decided it: scalability, YAML-based configuration, pricing and error handling.

Apple's engineers write code all day, so YAML was never about avoiding code. They wanted their code to go into ML work, and a pipeline definition to take none.

> "Coding is not a problem for us, but the problem here is that we want to be coding for solving our problems."
>
> **Apple ML Team**

Kestra's flows are declarative and language-agnostic. An engineer describes what a pipeline does, and Kestra runs it. At Apple's volumes failures are expected, so the team also needed an orchestrator that reports errors clearly and recovers from them predictably.

## The pipelines that feed the ML platform

![How Apple's ML team uses Kestra: data from the App Store, Apple Music, device logs and user interactions is ingested, transformed and delivered to the ML platform](./architecture.webp)

Kestra runs the pipelines that move data between Apple's data warehouse and its ML platform. They are multi-step ETL workflows over sources with different schemas, latencies and failure modes. Kestra orchestrates ingestion, transformation and delivery into the platform where models are trained and served.

The 200 engineers define flows, monitor runs, handle exceptions and change pipeline logic in Kestra every day.

## What changed for the team

- **Any engineer on the team can read and write a pipeline**, because flows are declarative YAML.
- **Error handling and retries are part of each flow**, where the team used to configure fault tolerance by hand.
- **Engineers spend their time on ML**, where Airflow needed ongoing platform work to tune, debug and scale.
