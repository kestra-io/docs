---
title: Riverside Runs dbt Cloud, Snowflake and Hightouch as One Pipeline, With Kestra Starting Each Step When the Last One Finishes
rank: 2
description: Riverside's analytics engineering team replaced separate timers with one dependency-aware pipeline across dbt Cloud, Snowflake and Hightouch. No existing script was rewritten, and new flows are written with an AI coding agent.
metaTitle: "Riverside & Kestra: dbt Cloud, Snowflake and Hightouch as One Pipeline"
metaDescription: Riverside's analytics engineering team replaced separate timers with one dependency-aware pipeline across dbt Cloud, Snowflake and Hightouch, on Kestra Cloud.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logoIcon: ./icon.svg
tasks: 
  - io.kestra.plugin.dbt.cloud.TriggerRun
  - io.kestra.plugin.jdbc.snowflake.Query
  - io.kestra.plugin.hightouch.Sync
  - io.kestra.plugin.scripts.python.Commands
  - io.kestra.plugin.core.http.Request
kpi1: |
  One pipeline
  from ingestion to reverse ETL
  each step starts when the last one finishes
kpi2: |
  0 rewrites
  existing scripts and tools stay in place
  Kestra calls them from their own repository
kpi3: |
  AI-written flows
  reviewed as pull requests
  across ingestion, orchestration and dbt
quote: Simply powerful yet simple enough.
quotePerson: Hernán Estrin
quotePersonTitle: Analytics Engineering Lead, Riverside
industry: Media Tech
industry2: SaaS
headquarter: Tel Aviv, Israel
region: Americas
companySize: "51–500"
solution: One dependency-aware pipeline across ELT ingestion, sequential dbt Cloud jobs and Hightouch reverse ETL on a Snowflake-based analytics stack
tagline: Remote recording platform for podcasts and video interviews
companyName: Riverside
intro: Riverside is a podcast recording and editing platform used by creators and media teams worldwide. Its analytics engineering team runs ELT ingestion into Snowflake, sequential dbt Cloud jobs and Hightouch reverse ETL. These tools depend on each other, and each used to run on its own timer. The team connected them on Kestra Cloud without rewriting a pipeline.
deployment: Cloud · Kestra Cloud · GCP
useCase: Connecting dbt Cloud, Snowflake and Hightouch into one dependency-aware pipeline without rewriting an existing script
useCaseShort: Data Orchestration
cta: "What would your analytics team build if every tool in the stack waited for the one before it?"
---

## Tools that depend on each other, each on its own timer

<div class="problem-list">
<div class="problem-item">
<span class="problem-number">01</span>
<div class="problem-title">Every tool assumed the previous one had finished</div>
<div class="problem-desc">Ingestion, dbt Cloud and reverse ETL each ran on a schedule. If ingestion was still running when dbt's slot came up, the transformation ran on incomplete data and no alert fired. In one case every tool ran on time and the CEO still flagged a number that looked off. <em class="inline-quote">"It undermines credibility."</em></div>
</div>
<div class="problem-item">
<span class="problem-number">02</span>
<div class="problem-title">A team that writes SQL and YAML</div>
<div class="problem-desc">The analytics engineers write SQL, YAML and transformation logic. An orchestrator built around Python decorators and framework abstractions would have meant learning a new programming model before connecting a single tool.</div>
</div>
<div class="problem-item">
<span class="problem-number">03</span>
<div class="problem-title">Control over the flow, without a framework to learn</div>
<div class="problem-desc">Tools that hide the flow definition entirely left too little control over sequencing, and no room for custom API calls to services without a connector. Kestra's YAML sat between the two. After the trial: <em class="inline-quote">"Simply powerful yet simple enough."</em></div>
</div>
</div>

<div class="problem-close">
<div class="problem-close-prefix">// The requirement</div>
A layer that connects the tools the team already has and <strong class="problem-close-key">lets them run in sync.</strong>
</div>

## One flow from ingestion to reverse ETL

![How Riverside uses Kestra: Fivetran and custom Python scripts load Snowflake, then one Kestra Cloud flow checks the load, runs dbt Cloud jobs in order and starts Hightouch](./architecture.webp)

<div class="fix-list">
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">A declarative layer over tools that stay as they are</div>
<div class="fix-desc">Nothing was rewritten. Custom Python scripts stay in their own repository and Kestra calls them. dbt Cloud jobs run as ordered steps, each starting when the one before it finishes, and a Hightouch sync runs when dbt is done. <em class="inline-quote">"You give flexibility, but you abstract that with a declarative approach in which you say, okay, I want this to happen and it will happen."</em></div>
</div>
</div>
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">A Snowflake check before dbt starts</div>
<div class="fix-desc">Some of Riverside's ELT tools run continuously and emit no completion event. A flow queries a Snowflake table for the latest run status and starts the dbt pipeline only once it confirms success.</div>
</div>
</div>
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">Data quality tests inside the flow</div>
<div class="fix-desc">The team is adding Metaplane tests between dbt stages. There is no Metaplane plugin, so a flow calls the API, triggers a test, waits for the result and parses it. A failed test halts the pipeline and sends stakeholders a Slack message saying the data is delayed.</div>
</div>
</div>
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">Flows written with an AI coding agent</div>
<div class="fix-desc">The team develops flows in Cursor and deploys them from Git on merge. One recent change touched three repositories: the ingestion script, the Kestra flow that passes it variables, and a new dbt model. The agent opened the three pull requests.</div>
</div>
</div>
<div class="fix-item">
<div class="fix-check">✓</div>
<div>
<div class="fix-title">Managed cloud, no infrastructure to run</div>
<div class="fix-desc"><em class="inline-quote">"We don't have the technical knowledge nor the help from our teams to set up the infra. We just need something available to use right from the get-go."</em> Kestra Cloud gave the team a production instance without a DevOps project.</div>
</div>
</div>
</div>

## What the analytics team runs today

<div class="results-list">
<div class="result-item">
<div class="result-metric">One pipeline, in order</div>
<div class="result-desc">ELT ingestion, sequential dbt Cloud jobs and Hightouch reverse ETL run as a dependency-aware sequence.</div>
</div>
<div class="result-item">
<div class="result-metric">20,000+ executions a month</div>
<div class="result-desc">About 160 flows run on Riverside's Kestra Cloud instance.</div>
</div>
<div class="result-item">
<div class="result-metric">Two engineers maintain every production flow</div>
<div class="result-desc">Analysts who don't know Kestra in depth can read a flow and add a dbt job to a sequence. <em class="inline-quote">"They don't need to know a lot to read an extra flow."</em></div>
</div>
</div>

## Kestra in the Riverside analytics stack

Riverside runs [Kestra Cloud](/cloud) on GCP. Fivetran connectors and custom Python scripts handle ELT ingestion. Kestra triggers [dbt Cloud jobs](/orchestration/dbt-cloud) in order, calls Metaplane over HTTP, and starts [Hightouch](/orchestration/hightouch) when dbt completes. Pipeline failures and data quality alerts go to Slack, and a tag mutes alerts while a flow is in development.

<div class="stack-row">
<span class="stack-pill">Kestra Cloud</span>
<span class="stack-pill">dbt Cloud</span>
<span class="stack-pill">Snowflake</span>
<span class="stack-pill">Fivetran</span>
<span class="stack-pill">Metaplane</span>
<span class="stack-pill">Hightouch</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">Slack</span>
<span class="stack-pill">GCP</span>
</div>
