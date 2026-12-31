---
title: Airpaz Brings 10 Data Sources Into One Set of Pipelines, With Kestra Orchestrating Its Python and ClickHouse Stack
rank: 3
lastUpdated: 2026-12-30
description: Airpaz, a flight and hotel booking platform, automated the data pipelines that feed ClickHouse from its CRM, product databases and Google Ads. Kestra runs the team's own Python and cut manual data processing by 70%.
metaTitle: "Airpaz & Kestra: 10 Data Sources, One Set of Pipelines"
metaDescription: Airpaz automated the data pipelines that feed ClickHouse from its CRM, product databases and Google Ads. Kestra runs the team's own Python and cut manual data processing by 70%.
heroImage: ./hero.webp
featuredImage: ./hero.webp
logo: ./logo.svg
tasks:
  - io.kestra.plugin.scripts.python.Commands
  - io.kestra.plugin.jdbc.clickhouse.Query
kpi1: |
  10 sources
  in one set of pipelines
  CRM, product databases and Google Ads among them
kpi2: |
  Its own Python
  kept as it was
  Kestra runs the scripts the team already had
kpi3: |
  70% less
  manual data processing
  pipelines that were run by hand are automated
quote: Thank you for your hard work in creating this good software. It is
  beginner-friendly and easy to customize.
quotePerson: Daniel Theodorus
quotePersonTitle: Airpaz
industry: Travel Industry
headquarter: Jakarta, Indonesia
region: Asia Pacific
companySize: "51–500"
solution: Data pipelines from 10 sources into ClickHouse, built on the team's own Python and orchestrated by Kestra
tagline: Online travel platform for flight and hotel bookings
companyName: Airpaz
useCase: Data pipelines from CRM, product databases and ad platforms into ClickHouse
useCaseShort: Data Orchestration
cta: "What would your data team automate if its own scripts ran as flows?"
intro: Airpaz sells flights and hotel stays across Southeast Asia and beyond. Its data engineering team kept its own Python and ClickHouse stack and put Kestra on top to run pipelines from 10 sources.
---

## A booking platform with data in many places

Airpaz started in 2011 selling flight tickets and now covers international flights and accommodation. More than 3 million people have travelled through the platform. Its main market is Southeast Asia, and it also serves Australia, China and Japan.

The data team works with ClickHouse as its database and custom Python scripts for ingestion. As Airpaz added services, the sources multiplied: CRM systems, product databases and external sources such as Google Ads. Running those pipelines by hand took more and more of the team's time.

> "The challenge was orchestrating data pipelines across varied inputs efficiently without overwhelming our development team."
>
> **Data Engineering team**, Airpaz

## Keeping the stack, adding an orchestrator

The team did not want to replace ClickHouse or rewrite its Python. It looked for an orchestrator that fit around both.

> "We needed a tool that integrated seamlessly with our tech stack while accommodating the custom logic essential for our diverse data operations."
>
> **Data Engineering team**, Airpaz

![How Airpaz uses Kestra: CRM systems, product databases and Google Ads feed flows that run the team's Python scripts and load ClickHouse](./architecture.webp)

**The team's Python runs inside flows.** Kestra runs the ingestion scripts Airpaz already had, so the custom logic for each source stays in code the team owns.

**ClickHouse stays the destination.** Flows load the data into ClickHouse.

**Flows are written in YAML and read in the interface.** Developers and data engineers design a flow, test it and deploy it from the same place.

> "Kestra's visual interface and YAML configurations significantly reduced the learning curve and operational complexity, we could easily design, test, and deploy workflows without extensive scripting."
>
> **Data Engineering team**, Airpaz

## What changed for the data team

- **10 sources are connected** through the same pipelines.
- **Manual data processing dropped by 70%.**
- **Pipelines that were run by hand are automated**, and the team reports better pipeline reliability.
- **The existing Python and ClickHouse stack stayed in place.**

## Kestra in the Airpaz stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">ClickHouse</span>
<span class="stack-pill">Google Ads</span>
<span class="stack-pill">YAML flows</span>
</div>
