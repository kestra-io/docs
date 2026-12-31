---
title: Gravitee Turns Live API Traffic Into Documentation, With Kestra Running the AI Pipeline Behind One Click
rank: 2
lastUpdated: 2026-12-30
description: Gravitee built SpecGen, which watches API traffic and writes OpenAPI specifications with machine learning and generative AI. Two engineers built it on Kestra.
metaTitle: "Gravitee & Kestra: API Documentation Generated From Live Traffic"
metaDescription: Gravitee built SpecGen, which watches API traffic and writes OpenAPI specifications with machine learning and generative AI. Two engineers built it on Kestra.
heroImage: ./hero.webp
featuredImage: ./hero.webp
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks:
  - io.kestra.plugin.jdbc.postgresql.Query
  - io.kestra.plugin.docker.Run
  - io.kestra.plugin.notifications.slack.SlackIncomingWebhook
  - io.kestra.plugin.core.http.Request
kpi1: |
  One click
  to document an API
  no customer training needed
kpi2: |
  2 engineers
  built the product
  in six months
kpi3: |
  50% less time
  on pipeline maintenance
  failed tasks are fixed and replayed
quote: Our goal is for Kestra to become the go-to solution across the
  organization whenever data wrangling and complex pipeline orchestration are
  needed.
quotePerson: Rémi Sultan
quotePersonTitle: AI/ML Lead
industry: API Management
headquarter: Denver, Colorado, USA
region: Americas
companySize: "51–500"
solution: An AI pipeline that turns live API traffic into OpenAPI documentation, with challenger models tested on production traffic
tagline: Open-source API management platform for modern DevOps teams
companyName: Gravitee
useCase: AI-generated OpenAPI specifications and champion/challenger model testing, started by one click in the product
useCaseShort: API Management
cta: "What would your team build if a failed AI pipeline could be fixed and replayed from the step that broke?"
intro: Gravitee is an API management platform used by brands such as Michelin, Roche and Blue Yonder. Its SpecGen system watches real API traffic and writes OpenAPI specifications, and Kestra runs every step behind it.
deployment: Self-hosted
---

## Documentation written from the traffic itself

[Gravitee](https://www.gravitee.io/) is an API management platform founded in 2015 and used by brands such as Michelin, Roche and Blue Yonder. Its team built SpecGen, a system that watches real API traffic and combines machine learning with generative AI to write OpenAPI specifications.

The goal for the customer is one button.

> "We wanted our users to generate docs with one click. That's it. Just press a button, and get something usable, readable, and correct."
>
> **Rémi Sultan**, AI/ML Lead, Gravitee

Behind the button, a pipeline detects changes, validates data, transforms formats, queries models, formats the responses and flags errors. Gravitee's CI/CD pipelines were not built for long, resource-heavy jobs like these, and they showed little when a run broke.

## One flow from API traffic to a finished specification

![How Gravitee uses Kestra: a click in Gravitee or a new database row starts a flow that preprocesses traffic in Docker, runs machine learning models and asks an LLM to write the descriptions](./architecture.webp)

**SpecGen as a Kestra flow.** The team defines the workflow in YAML. Python preprocessing runs in Docker containers, a SQL database triggers flows automatically, and calls to LLM APIs write the natural-language summaries. The flow is started from the product, by code.

**Champion and challenger models.** SpecGen improves by testing new machine learning models against production traffic. Flows ingest the traffic, run challenger models in parallel and measure accuracy and latency, and the winner is promoted.

**Fix a task and replay it.** When a step fails, the team inspects the output, changes the logic and resumes from the step that failed.

> "You can literally debug a flow live, fix a task, and replay it without restarting. It's like time travel for pipelines—and a huge productivity boost."

## Built by two engineers in six months

- **Two engineers built the system** in six months.
- **Customers need no training.** They click a button and get a specification.
- **Pipeline maintenance takes half the time it did.**
- **New models are tested on production traffic** before they replace the current one.
- **The documentation system runs with little supervision.**

## Kestra in the Gravitee stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">Docker</span>
<span class="stack-pill">SQL triggers</span>
<span class="stack-pill">LLM APIs</span>
<span class="stack-pill">OpenAPI</span>
</div>
