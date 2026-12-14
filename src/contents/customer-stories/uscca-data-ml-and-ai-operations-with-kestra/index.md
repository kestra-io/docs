---
title: USCCA's Data Team Ships to Production Through AI, With Kestra Holding the Gates
rank: 3
description: USCCA's data team builds its own AI agents, ships pipelines and models through Claude and Snowflake Cortex Code, and uses Kestra to gate every release and keep AI agents in check.
metaTitle: "USCCA & Kestra: Shipping to Production Through AI, With Kestra Holding the Gates"
metaDescription: USCCA's data team ships pipelines and models to production through Claude, Snowflake Cortex Code and kestractl, with Kestra Cloud gating every release and acting as the layer AI agents work through.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
tasks:
  - io.kestra.plugin.dbt.cli.DbtCLI
  - io.kestra.plugin.jdbc.snowflake.Query
  - io.kestra.plugin.fivetran.connectors.Sync
  - io.kestra.plugin.core.trigger.Webhook
kpi1: |
  AI-built
  data pipelines
  with Claude and Snowflake Cortex Code
kpi2: |
  1 hour
  to ship a model
  down from weeks
kpi3: |
  Self-serve
  model releases
  run by data scientists
quote: Kestra is effectively a gate to prevent runaway AI agents.
quotePerson: Thomas Adams
quotePersonTitle: Data Engineering Operations Manager, USCCA
industry: Insurance
industry2: Membership organization
headquarter: West Bend, Wisconsin, United States
region: Americas
solution: AI-assisted engineering, gated machine learning releases and event-driven data pipelines, with Kestra as the layer AI agents work through
tagline: Self-defense education, training and liability insurance in the United States
companyName: USCCA
intro: USCCA's data team builds its own AI agents and ships pipelines and models to production through Claude and Snowflake Cortex Code. Kestra gates every release and is becoming the layer the team's AI agents work through.
deployment: Cloud · Kestra Cloud
useCase: AI-assisted engineering, gated machine learning releases and event-driven data pipelines
useCaseShort: Data & AI Operations
cta: What could your team ship if AI did the building and every release still passed its checks?
---

## An AI-first data team in a risk-averse business

USCCA provides self-defense education, training and liability insurance to its members across the United States. Its data team runs data engineering, machine learning operations and AI operations. The team's reports reach executives every morning, and its churn and persona models shape how USCCA speaks to its members.

The engineers build their own AI agents and do most of their work in Claude and Snowflake Cortex Code. USCCA's customer base is risk averse, so the team checks every release before it reaches production.

## From fixed schedules to events

Data used to move on fixed schedules, through scripts on a single EC2 server, Fivetran syncs and dbt models. Failures landed around 2 a.m., took about four hours to trace across systems, and left executives with stale reports. Airflow, tried first, needed Python engineers the team didn't have.

> "If we had a bump in the night, it took a very long time to diagnose what that problem was to start everything back up. And it just wasn't sustainable long term."
>
> **Thomas Adams**, Data Engineering Operations Manager, USCCA

## AI builds it, Kestra checks it

USCCA chose Kestra and runs it on Kestra Cloud.

![How USCCA builds with AI and releases through Kestra: Claude and Cortex Code deploy flows with kestractl, Kestra Cloud runs the data pipelines and gated machine learning releases, and results reach Snowflake, executive reports and models in production](./architecture.webp)

**Building through AI.** The team works in Claude and Snowflake Cortex Code, with kestractl, Kestra's command-line tool, connected to Snowflake, Kestra and its Git repositories. Most of the typing and scripting is gone. When a run fails, data scientists pass Kestra's logs to an AI assistant to find the cause, where it used to take days or weeks.

**A gate for AI agents.** The next step is a proof of concept that uses Kestra as a service for AI. Agents act through Kestra flows, and Kestra decides what runs, so a runaway agent can't reach production on its own.

> "We can leverage AI agents to basically control what's happening within Kestra. And Kestra is effectively a gate to prevent runaway AI agents."
>
> **Thomas Adams**, Data Engineering Operations Manager, USCCA

**Machine learning releases with gates.** Each model, including the persona and churn models, runs as about four Kestra workflows that prepare data, test, train, promote and score. A model can't reach production if the UAT run fails or it misses its thresholds. When a data scientist hits Execute, a form lets them choose what to run and how, without touching production code.

**Pipelines the whole team can build.** Kestra workflows are written in YAML, which everyone knew from dbt. Pipelines now start when data lands, and ingestion, dbt and the steps after them run as one workflow. Its graph database work and data quality scans run in Kestra too. During the proof of concept, a junior engineer with no programming experience picked Kestra up and enjoyed working in it.

## What the team ships now

- **AI writes the pipelines, and they reach production.** The team took a graph network it had built over four months and promoted it through Claude and kestractl, opening Kestra once.
- **A model ships to production in an hour**, down from weeks, and only after it passes UAT and its thresholds.
- **Data scientists release their own models.**
- **Engineers with no programming background build pipelines.**
- **Pipelines run end to end in under two hours**, down from four to six.

## Next: every team and every agent on Kestra

USCCA plans to make Kestra the orchestration tool for the whole organization. A second team already builds in Kestra, and marketing technology joins next, so that every team works from the same data and member data stays safe.

The team's AI operations will run through Kestra too, with its agents acting through Kestra flows.

## Kestra in the USCCA data stack

USCCA runs Kestra Cloud. Fivetran and ingestion flows load data into Snowflake, dbt transforms it, and webhook triggers start pipelines when events happen upstream. Machine learning releases run as gated workflows. Engineers build and release through Claude, Snowflake Cortex Code and kestractl, connected to Kestra and their Git repositories.

<div class="stack-row">
<span class="stack-pill">Kestra Cloud</span>
<span class="stack-pill">Snowflake</span>
<span class="stack-pill">dbt</span>
<span class="stack-pill">Fivetran</span>
<span class="stack-pill">Git</span>
<span class="stack-pill">Claude</span>
<span class="stack-pill">Snowflake Cortex Code</span>
<span class="stack-pill">kestractl</span>
</div>
