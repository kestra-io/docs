---
title: Dataport's Security Team Builds Its Own Replacement for Palo Alto XSOAR, With Kestra Behind Every Analyst Action
rank: 1
description: Dataport's security operations center replaced Palo Alto XSOAR with a platform it built itself, where every analyst action runs as a Kestra flow on its own self-hosted Kestra. The cloud platform team builds private-cloud provisioning on the same orchestrator.
metaTitle: "Dataport Replaces Palo Alto XSOAR With Self-Hosted Kestra"
metaDescription: Dataport's security operations center replaced Palo Alto XSOAR with its own platform, where every analyst action runs as a Kestra flow on self-hosted Kestra Enterprise. The cloud platform team builds private-cloud provisioning on the same orchestrator.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks:
  - io.kestra.plugin.kafka.Produce
  - io.kestra.plugin.core.http.Request
  - io.kestra.plugin.scripts.shell.Commands
  - io.kestra.plugin.core.trigger.Schedule
  - io.kestra.plugin.git.SyncFlows
kpi1: |
  Every analyst action
  runs as a Kestra flow
  the analyst tool only displays the data
kpi2: |
  Palo Alto XSOAR replaced
  by a platform the team built
  its own analyst tool on self-hosted Kestra
kpi3: |
  200 flows
  built by the security team
  about 72,000 executions on a typical day
quote: It doesn't make sense to have two different automation engines in the same company.
quotePerson: Security operations development team
quotePersonTitle: Dataport
industry: Public Sector
headquarter: Altenholz - Germany
region: Europe
companySize: "501–5,000"
solution: A self-built replacement for Palo Alto XSOAR where every analyst action is a flow, and private-cloud provisioning, each on its own self-hosted Kestra
tagline: Government-owned IT service provider for German public administration
companyName: Dataport
intro: "Dataport runs IT for public administration in northern Germany, and its security data has to stay in its own data centers. Its security operations center replaced Palo Alto XSOAR with a platform it built itself: its own analyst tool on top of Kestra flows, on its own Kestra. The cloud platform team builds its infrastructure provisioning on the same orchestrator."
deployment: Self-hosted · Kestra Enterprise
useCase: Replacing Palo Alto XSOAR in the security operations center, and private-cloud provisioning, on self-hosted Kestra
useCaseShort: Infrastructure Orchestration
cta: What could your teams automate if the orchestrator ran entirely inside your own data center?
logoScale: 1.3
---

## Public-sector IT that stays on its own infrastructure

Dataport designs and operates shared digital platforms for federal states and government institutions across northern Germany. Its systems hold sensitive public data, so every tool it adopts has to run on Dataport's own infrastructure and leave an audit trail.

> "We need to have our security solutions on prem and it will be impossible for the next at least 10 years or so to put any of our data into cloud systems because it's quite sensitive data."
>
> **Security operations development team**, Dataport

## Two teams had outgrown their tools

The cloud platform team was building a private cloud service portal that exposes infrastructure through APIs. Scripts and CI pipelines could start a provisioning job, but they could not show who triggered it, what ran, or how far it had got.

The [security operations center](/resources/infrastructure/soc-automation) ran Palo Alto XSOAR, which combines a ticketing system and an automation engine. Most new features arrived in the vendor's cloud service first and reached the on-premises version six to nine months later, and the vendor was pushing its customers toward the cloud. Dataport's security data cannot go there, so the team was stuck on an old version.

It wanted a solution it could customise to its own needs, and decided to build one. The team reviewed dedicated security suites and general workflow engines paired with a front end of its own. Kestra was on its shortlist when it learned the cloud platform team already ran it.

## One orchestrator, a separate Kestra for each team

Both teams run Kestra Enterprise in Dataport's own data centers. The security team hosts its own Kestra on its own servers, separate from the cloud platform team's, so it stays independent from the rest of the company in case of an incident.

![How Dataport uses Kestra: the cloud platform team and the security operations center each run their own self-hosted Kestra Enterprise, one for private-cloud provisioning and one for security alert handling](./architecture.webp)

**Private-cloud provisioning.** The first use case is provisioning virtual machines. An external system creates and tracks each request. Kestra runs the long-running provisioning workflow, publishes events to Kafka and reports state and results back. Flows are versioned in Git.

**Security alert handling.** Flows collect alerts in batches every few minutes, extract the fields that matter, enrich them with threat intelligence, validate them against a schema and store them for analysts. From there, flows start the response.

**The analyst tool is a screen on top of flows.** Where XSOAR held tickets and automation in one product, the team built the pieces itself: an Elasticsearch back end with its own data model, its own analyst front end, and Kestra for the automation. Every action an analyst takes in the front end runs as a Kestra flow.

> "The complete logic is implemented in Kestra. Our solution is basically just a display of the data and tunnels everything through to Kestra."
>
> **DevOps lead, security operations**, Dataport (translated from German)

**Evaluated on open source first.** The security team tested on the open-source edition for about a year, then moved to Enterprise for production. The team says it likes how fast Kestra develops and its built-in error handling, and it monitors Kestra with Prometheus.

## 200 security flows in production

- **Palo Alto XSOAR is replaced** by a platform the security team built and runs itself.
- **The security operations center has built 200 flows** and has been in production since May.
- **About 72,000 executions ran in a day** the team called fairly average, with a peak of 7,500 in one hour.
- **Every analyst action runs as a flow.**
- **Private-cloud provisioning is built on the same orchestrator**, and other Dataport teams already use some of its flows.
- **Two teams use one orchestrator** and keep their data apart on separate installations.

## More security work, and Kestra 2

The security team expects its data volume to grow by about half as new task areas move from test to production. It plans to connect its threat intelligence platform and to move to Kestra 2.

The team expects AI to come later, and only on infrastructure Dataport operates itself.

## Kestra in the Dataport stack

Dataport runs Kestra Enterprise, self-hosted. The cloud platform team runs it on OpenShift with Kafka for events, PostgreSQL as the backend, S3-compatible object storage and OIDC for identity. The security operations center runs its own instance on PostgreSQL, with flows on schedules and webhooks and monitoring in Prometheus.

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">OpenShift</span>
<span class="stack-pill">Kafka</span>
<span class="stack-pill">Elasticsearch</span>
<span class="stack-pill">PostgreSQL</span>
<span class="stack-pill">Git</span>
<span class="stack-pill">Prometheus</span>
<span class="stack-pill">OIDC</span>
</div>
