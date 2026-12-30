---
title: Fila Generates Its ERP Integrations From the Database Schema, With Kestra Running Them
rank: 1
description: Fila runs the integrations between its product lifecycle system, its online shops and its ERP on self-hosted Kestra Enterprise, with flows generated from the database schema and more than 7 million executions a month.
metaTitle: "Fila & Kestra: Online Shops and ERP in Sync, With Flows Built From the Schema"
metaDescription: Fila runs the integrations between its product lifecycle system, online shops and ERP on self-hosted Kestra Enterprise, with flows generated from the database schema and more than 7 million executions a month.
heroImage: ./hero.jpeg
featured: true
featuredImage: ./hero.jpeg
logo: ./logo.svg
logoDark: ./logo-dark.svg
tasks:
  - io.kestra.plugin.jdbc.sqlserver.Query
  - io.kestra.plugin.core.flow.Loop
  - io.kestra.plugin.aws.sqs.Trigger
  - io.kestra.plugin.fs.sftp.Upload
  - io.kestra.plugin.fs.ssh.Command
  - io.kestra.plugin.scripts.python.Script
kpi1: |
  Auto-generated
  integration flows
  built from the database schema
kpi2: |
  A flag on each row
  works as the queue
  a row is never marked done before it is written
kpi3: |
  4 environments
  on one platform
  each ERP environment has its own tenant
quote: If we don't have Kestra running properly, our online shops aren't integrating with our ERP system at all.
quotePerson: John Kim
quotePersonTitle: IT Lead, Fila
industry: Retail
industry2: Manufacturing
headquarter: Seoul, South Korea
region: Asia Pacific
companySize: "5,000+"
solution: Event-driven integration between product lifecycle management, online shops and the ERP, with flows generated from the database schema
tagline: Global sportswear brand with a century-long legacy
companyName: Fila
intro: Fila is replacing its ERP region by region. Kestra carries the data between its product lifecycle system, its online shops and the ERP, and most of those integration flows are generated from the database schema.
deployment: Self-hosted · Kestra Enterprise
useCase: Event-driven integration between product lifecycle management, online shops and the ERP
useCaseShort: Business Automation
cta: What would your ERP rollout look like if every integration flow was generated for you and every execution could be replayed?
---

## A sportswear brand replacing its ERP region by region

Fila was founded in Italy in 1911 and is now headquartered in Seoul. It sells apparel, footwear and accessories in more than 70 countries, with about 300 stores in Korea alone.

The company is moving its product lifecycle management and ERP systems onto a new platform, starting in Korea and continuing through Asia and North America. None of that data can be lost on the way to the ERP.

## Integrations that outgrew batch scripts

Batch scripts and point-to-point integrations could not keep up with frequent schema changes, and each new region meant building the same integrations again. In an ERP, one bad row causes failures further down the chain, so the team needed to see every run and replay it after a fix.

Fila compared [Airflow](/vs/airflow) and [NiFi](/vs/apache-nifi), and chose Kestra for how it scales and for the plugins that connect to its systems.

## Flows built from the schema, started by events

Fila runs Kestra Enterprise, self-hosted.

![How Fila uses Kestra: product data and online shop data reach the ERP through self-hosted Kestra Enterprise, with flows generated from the database schema and one tenant per ERP environment](./architecture.webp)

**Flows generated from the database schema.** Most integrations follow one shape: read rows flagged for transfer, write them to the ERP, mark them done. Fila generates those flows from the database schema, so a new table or a new region doesn't mean writing a new flow by hand.

**A queue inside the table.** Each row carries a flag that says whether it has been transferred. A trigger picks up the rows still to transfer, and the flow writes them to the ERP and then sets the flag, so a row is never marked done before it is written.

**Online shops into the ERP.** Data from Fila's Shopify stores lands on an AWS SQS queue. Kestra consumes it and writes it to the ERP. This runs for Korea and Hong Kong today.

**ERP batch jobs.** Fila moved its batch scheduling to Kestra, which starts the jobs on the batch servers over SSH and checks whether they succeed.

**One tenant per ERP environment.** Development, QA, staging and production each have their own Kestra tenant, matching the ERP's four environments.

**Every run can be replayed.** Logs for every integration sit in one place, and a failed execution is replayed after the data is fixed.

## Seven million executions a month

- **More than 7 million executions run each month**, up from 2.5 million.
- **Integration flows are generated from the schema.**
- **Online shops in Korea and Hong Kong feed the ERP through Kestra.**
- **Four ERP environments run on one platform**, each in its own tenant.
- **A failed execution is replayed once the data is fixed.**

## Kubernetes, the United States and AI

Fila is moving its infrastructure to Kubernetes, and Kestra is one of the first services to go.

The Shopify integration for the United States comes next, along with a move to Kestra 2. Fila also wants more people on the platform, and plans to use Kestra's AI Copilot so that people without a development background can build flows.

## Kestra in the Fila stack

Fila runs Kestra Enterprise on its own infrastructure. SQL Server and MariaDB triggers pick up rows to transfer, AWS SQS carries data from the online shops, and SFTP and SSH tasks move files and run jobs on other servers.

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">SQL Server</span>
<span class="stack-pill">MariaDB</span>
<span class="stack-pill">AWS SQS</span>
<span class="stack-pill">Shopify</span>
<span class="stack-pill">SFTP</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">Docker</span>
</div>
