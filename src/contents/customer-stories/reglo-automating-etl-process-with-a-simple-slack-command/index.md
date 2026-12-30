---
title: Reglo Refreshes Its Data With One Slack Command, With Kestra Running Airbyte and dbt in Order
rank: 3
description: Reglo's team had to visit three tools to refresh its data after a change in a Google Sheet. It built a Slack command that starts a Kestra flow, which runs Airbyte and then dbt.
metaTitle: "Reglo & Kestra: A Data Refresh From One Slack Command"
metaDescription: Reglo's team had to visit three tools to refresh its data after a change in a Google Sheet. It built a Slack command that starts a Kestra flow, which runs Airbyte and then dbt.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.webp
tasks: 
  - io.kestra.plugin.airbyte.cloud.jobs.Sync
  - io.kestra.plugin.dbt.cloud.TriggerRun
  - io.kestra.plugin.googleworkspace.sheets.Read
kpi1: |
  One Slack command
  refreshes the data
  where it took three tools
kpi2: |
  Airbyte, then dbt
  in one flow
  dbt starts once ingestion has finished
kpi3: |
  1 day
  of manual work saved each month
  on data refreshes
quote: Initially, we had to manually refresh data across three tools. Now, a single Slack command triggers a Kestra flow that automates Airbyte and dbt.
quotePerson: Engineer at Reglo
quotePersonTitle: ""
industry: Retail
headquarter: Paris, France
region: Europe
companySize: "51–500"
solution: A Slack command that starts a Kestra flow running Airbyte ingestion and dbt transformations in order
tagline: Premium pet nutrition brand
companyName: Reglo
useCase: A data refresh started from Slack, with Airbyte and dbt run in order by one flow
useCaseShort: Business Automation
cta: "What would your team refresh themselves if it took one Slack command?"
logoScale: 1.19
intro: Reglo sells natural pet food online. Its team built a Slack command that starts a Kestra flow, which runs Airbyte and then dbt, so anyone who updates a spreadsheet can refresh the data themselves.
deployment: Self-hosted
---

## A spreadsheet change meant a visit to three tools

Reglo is a French brand that makes hypoallergenic, grain-free kibble with insect proteins for dogs and cats, and sells it online.

Its data ran on Airbyte and dbt jobs at fixed intervals. The team also keeps some of its data in Google Sheets. When someone updated a sheet and wanted to see the result, they had to go through three tools by hand to refresh it. That took time, and a step done in the wrong order left the data inconsistent.

## One command, and the flow does the rest

Reglo wrote a custom Slack command. It starts a Kestra flow that runs the Airbyte ingestion and then the dbt transformations.

![How Reglo uses Kestra: a Slack command starts one flow that runs Airbyte ingestion and then dbt transformations](./architecture.webp)

> "Initially, I just had Airbyte and dbt jobs at regular intervals, but that posed a problem especially when someone from the team was updating data in a GSheet and had to go to 3 tools to refresh the data. Now, a Slack command triggers a Kestra flow that triggers Airbyte and then dbt."
>
> **Engineer**, Reglo

**The person who changes the data refreshes it.** Nobody has to open Airbyte or dbt.

**The order is in the flow.** The flow runs Airbyte first and dbt after it, every time.

**One place to look.** The team edits flows and follows executions in Kestra, where it used to check each tool separately.

## What changed for the team

- **A refresh is one Slack command**, where it was a manual pass through three tools.
- **About a day of manual work is saved each month.**
- **Airbyte and dbt run from one flow**, in the right order.
- **Flows are versioned as code**, and orchestration is kept apart from business logic.

## Kestra in the Reglo stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Slack</span>
<span class="stack-pill">Airbyte</span>
<span class="stack-pill">dbt</span>
<span class="stack-pill">Google Sheets</span>
</div>
