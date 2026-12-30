---
title: Bouygues Immobilier's Valorissimo Sends Its Warehouse Data Back to Its Sales Tools, With Kestra Running the Whole Chain
rank: 2
description: Valorissimo, Bouygues Immobilier's real estate investment platform, built a modern data stack with Hanalytics. Kestra runs it end to end, from Airbyte ingestion to Hightouch syncs into HubSpot.
metaTitle: "Bouygues Immobilier & Kestra: One Pipeline From Ingestion to the CRM"
metaDescription: Valorissimo, Bouygues Immobilier's real estate investment platform, built a modern data stack with Hanalytics. Kestra runs it end to end, from Airbyte to Hightouch.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.webp
tasks: 
  - io.kestra.plugin.airbyte.connections.Sync
  - io.kestra.plugin.gcp.bigquery.Load
  - io.kestra.plugin.dbt.cli.DbtCLI
  - io.kestra.plugin.hightouch.Sync
  - io.kestra.plugin.notifications.slack.SlackIncomingWebhook
kpi1: |
  Warehouse to CRM
  data sent back to sales tools
  Hightouch syncs into HubSpot
kpi2: |
  2x
  conversion rates
  with personalized campaigns
kpi3: |
  One pipeline
  from ingestion to activation
  Airbyte, BigQuery, dbt and Hightouch
quote: When we discovered Kestra, it was instant love at first sight! It's the
  perfect solution to streamline all our projects, and it's now become our go-to
  orchestration platform
quotePerson: Hamis Badarou
quotePersonTitle: ""
industry: Investment
industry2: Banking
headquarter: Paris, France
region: Europe
companySize: "51–500"
solution: A marketing data stack run end to end by Kestra, from ingestion to syncs back into the CRM
tagline: Leading French real estate developer and property investor
companyName: Bouygues Immobilier
useCase: A marketing data pipeline from Airbyte and BigQuery to dbt and Hightouch, which doubled conversion rates
useCaseShort: Data Orchestration
cta: "What would your marketing team do if warehouse data reached its tools on its own?"
intro: Valorissimo is Bouygues Immobilier's platform for real estate investment. With its partner Hanalytics, it built a data stack that sends warehouse data back into its marketing and sales tools, and Kestra runs the whole chain.
deployment: Built with Hanalytics
---

## A real estate platform that sells through other professionals

Valorissimo is Bouygues Immobilier's platform for real estate investment. For more than twenty years it has helped real estate professionals sell development programs, and its digital platform connects developers with investors.

To make its marketing faster and its sales more efficient, Valorissimo worked with the data consultancy Hanalytics on a modern data stack. The goal was personalized marketing campaigns fed by the company's own data.

## Each tool does one job

Valorissimo chose a specialized tool for each stage:

| Stage | Tool |
|---|---|
| Ingestion from Azure and Google Analytics | Airbyte |
| Warehouse | BigQuery |
| Transformation | dbt Core |
| Data quality | Elementary |
| Sync back to business tools | Hightouch |
| Alerts | Slack |

That left one problem: each step has to start only when the one before it has succeeded.

## One flow from ingestion to the CRM

![How Valorissimo uses Kestra: Airbyte loads Azure and Google Analytics data into BigQuery, dbt transforms it, Elementary checks it, and Hightouch syncs it into HubSpot and Looker Studio](./architecture.webp)

**Ingestion.** Kestra starts the [Airbyte syncs](/orchestration/airbyte) that bring data from Azure and Google Analytics into BigQuery.

**Transformation and quality.** When the load succeeds, Kestra triggers dbt Core. Elementary runs in the same flow and checks data quality.

**Back to the business.** Hightouch then [pushes the modeled data into HubSpot](/resources/data/reverse-etl), where it feeds automated marketing campaigns, and into Looker Studio for reporting.

**Alerts.** Slack messages tell the team where each run stands.

> "We love Kestra -> full pipeline Airbyte, to BigQuery, then dbt, Elementary Data (obs), GCS... all created together with Kestra"

## What the pipeline changed

- **Conversion rates doubled.**
- **Marketing campaigns are personalized and automated**, fed by warehouse data in HubSpot.
- **Each step runs only after the previous one succeeds**, so a failed load never reaches the CRM.
- **The team gets Slack alerts** on every run.

## Kestra in the Valorissimo stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Airbyte</span>
<span class="stack-pill">BigQuery</span>
<span class="stack-pill">dbt Core</span>
<span class="stack-pill">Elementary</span>
<span class="stack-pill">Hightouch</span>
<span class="stack-pill">HubSpot</span>
<span class="stack-pill">Looker Studio</span>
<span class="stack-pill">Slack</span>
</div>
