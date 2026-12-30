---
title: CleverConnect Builds Each HR Connector as a Flow, With Kestra Running 15 Million Executions a Month
rank: 2
description: CleverConnect's integration team wrote its own building blocks as Kestra plugins, so every HR connector is a flow assembled from the same parts. It runs about 5,000 flows and more than 15 million executions a month.
metaTitle: "CleverConnect & Kestra: Every HR Connector Built as a Flow"
metaDescription: CleverConnect's integration team wrote its own building blocks as Kestra plugins, so every HR connector is a flow assembled from the same parts. It runs about 5,000 flows and more than 15 million executions a month.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks: 
  - io.kestra.plugin.kafka.Produce
  - io.kestra.plugin.amqp.Publish
  - io.kestra.plugin.serdes.avro.IonToAvro
  - io.kestra.plugin.gcp.gcs.Upload
  - io.kestra.plugin.kubernetes.PodCreate
kpi1: |
  Connectors as flows
  built from the same blocks
  source, validate, transform, sink
kpi2: |
  10x faster
  connector development
  days, where it took weeks or months
kpi3: |
  Hundreds
  of connectors built
  about 5,000 flows in production
quote: Kestra's advanced low-code system streamlined customer integrations, reducing time and costs significantly, marking a major efficiency and scalability leap for CleverConnect.
quotePerson: Patrick Ferreira
quotePersonTitle: Product Manager, CleverConnect
industry: Human Resources
headquarter: Paris, France
region: Europe
companySize: "51–500"
solution: An HR integration platform where every connector is a Kestra flow assembled from building blocks the team wrote itself
tagline: AI-driven recruitment and talent management platform
companyName: CleverConnect
useCase: HR system integrations built as flows from reusable source, transform and sink blocks
useCaseShort: Business Automation
cta: "What would your team ship if every new integration was a flow assembled from parts you already have?"
intro: CleverConnect connects job applications and talent profiles with employers' HR systems. Its integration team wrote its own building blocks as Kestra plugins, so every connector is a flow assembled from the same parts.
deployment: Self-hosted · Kestra Enterprise
---

## Every application has to reach the employer's HR system

CleverConnect connects job applications and talent profiles with HR systems, and aims to help more than 350 million people find a fulfilling job by 2030. Its platform is built on Angular, Quarkus, MongoDB and Kubernetes.

Each customer integration is a connector, and the integration team has to create new ones regularly and keep them in line with API schemas that change. The earlier architecture was a mix of technologies. Business logic was scattered across them, and a new connector took weeks or months.

## A connector is a flow, assembled from blocks the team wrote

CleverConnect runs Kestra Enterprise, self-hosted on Google Kubernetes Engine.

![How CleverConnect uses Kestra: schedules and messages start connector flows built from source, validate, transform and sink blocks, which publish to Kafka, AMQP and Cloud Storage](./architecture.webp)

**Its own building blocks, as Kestra plugins.** The integration team wrote a small family of [custom plugins](/docs/plugin-developer-guide): a source, a validation step, a transformation and a sink. A connector is a YAML flow that assembles them, so a new integration reuses parts that already run in production.

**Source and destination are separate flows.** A source flow triggers the destination flows that depend on it. Each side is maintained on its own, and one source can feed several destinations.

**Messages in, messages out.** Flows start on schedules or on messages from Kafka and AMQP. They serialize results to Avro, publish them to Kafka and AMQP, and write files to Cloud Storage.

**Flows created through the API.** Kestra's API let the team build its own front ends and create flows automatically. Deployment runs through GitLab CI/CD and Terraform.

**Two instances, one version behind.** The team runs a development instance next to production, validates each new Kestra version there first, and keeps production one version behind the latest.

## Hundreds of connectors, built 10 times faster

- **About 5,000 flows run in production**, across 55 namespaces.
- **More than 15 million executions run each month**, up from 11 million a year earlier.
- **Connector development is 10 times faster.** A connector takes days, where it took weeks or months.
- **The team has built hundreds of connectors.**
- **The first integrations were in production in under two months.**
- **Junior developers build connectors**, including those working remotely.

## Kestra in the CleverConnect stack

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">Google Kubernetes Engine</span>
<span class="stack-pill">Kafka</span>
<span class="stack-pill">AMQP</span>
<span class="stack-pill">Avro</span>
<span class="stack-pill">Cloud Storage</span>
<span class="stack-pill">GitLab CI/CD</span>
<span class="stack-pill">Terraform</span>
</div>
