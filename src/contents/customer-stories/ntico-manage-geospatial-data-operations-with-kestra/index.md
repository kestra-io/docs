---
title: Ntico Turns Satellite Images and Public Data Into 250 Housing Datasets, With Kestra Running the Ingestion
rank: 3
lastUpdated: 2026-12-30
description: Ntico built Locxia, a housing data platform with more than 250 datasets drawn from satellite images and public data. Kestra runs the ingestion into Amazon S3 and rotates the platform's user tokens.
metaTitle: "Ntico & Kestra: 250 Housing Datasets From Satellite and Public Data"
metaDescription: Ntico built Locxia, a housing data platform with more than 250 datasets drawn from satellite images and public data. Kestra runs the ingestion and rotates user tokens.
heroImage: ./hero.webp
featuredImage: ./hero.webp
logo: ./logo.webp
logoIcon: ./icon.webp
tasks: 
  - io.kestra.plugin.aws.s3.Upload
  - io.kestra.plugin.core.http.Request
  - io.kestra.plugin.docker.Run
kpi1: |
  250+ datasets
  on one housing data platform
  from satellite images and public data
kpi2: |
  Terabytes
  of geospatial data
  ingested into Amazon S3
kpi3: |
  One orchestrator
  for ingestion and custom code
  Ntico's own Docker images run as flows
quote: Ntico is one of the first fans of Kestra! We use Kestra in our data projects and are not surprised by the community's interest. It's a must-try!
quotePerson: Stephane Delos
quotePersonTitle: ""
industry: Consulting
headquarter: Villeneuve d'Ascq, France
region: Europe
companySize: "51–500"
solution: A housing data platform fed from satellite images, open data and APIs, with ingestion and token rotation run by Kestra
tagline: Geospatial data consulting and system integration
companyName: Ntico
useCase: Geospatial data ingestion from satellite images, open data and APIs for a housing data platform
useCaseShort: Data Orchestration
cta: "What would you build on top of your data if the ingestion ran itself?"
intro: Ntico is a French data consultancy. It built Locxia, a housing data platform with more than 250 datasets drawn from satellite images and public data, and it runs the ingestion on Kestra.
deployment: Self-hosted
---

## Locxia, a data platform about housing

Ntico is a data consulting and integration firm based near Lille. One of its products is Locxia, a platform that helps businesses and local authorities understand their customers and territories through housing data. It offers more than 250 datasets built from satellite images and public data.

> "Locxia allows large retail companies and local authorities to supplement their customer databases with reliable data, improving their customer knowledge and enabling more effective public policy construction and communication."

The sources are varied and large: APIs, open-data platforms and raw satellite images, adding up to terabytes of geospatial data.

## Ingestion, tokens and Ntico's own code in one orchestrator

Ntico chose Kestra as Locxia's orchestrator.

![How Ntico uses Kestra: flows collect satellite images, open data and API sources, process them with Ntico's own code in Docker and store them in Amazon S3, while another flow rotates user tokens](./architecture.webp)

**Ingestion from every source.** Flows collect data from APIs, open-data platforms and raw satellite images, and push it into an Amazon S3 bucket that serves as Locxia's central repository.

**Its own logic, in containers.** Ntico's developers package their business logic in Docker and run it from Kestra, and build new pipelines quickly.

**Token rotation for the application.** When a user registers and connects to Locxia, a Kestra flow generates and rotates their token. The team uses the same tool for an application job as for its data pipelines.

**Deployed through GitHub Actions.** Flows go through continuous integration, and developers use the topology view to follow dependencies between tasks before they change a workflow.

> "Kestra is an efficient solution for processing all types of data streams. Efficient in development with a clear UI, a comprehensive DevOps process, and an impressive number of plugins that allow it to adapt to all of our clients' technical contexts."

## What Ntico delivered

- **More than 250 datasets** are available on Locxia.
- **Terabytes of geospatial data** are ingested into Amazon S3.
- **Processing cost fell by 50%.**
- **User tokens are generated and rotated by a flow.**
- **Kestra is part of Ntico's other data projects too**, where its plugins fit each client's technical context.

## Kestra in the Ntico stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Amazon S3</span>
<span class="stack-pill">Docker</span>
<span class="stack-pill">GitHub Actions</span>
</div>
