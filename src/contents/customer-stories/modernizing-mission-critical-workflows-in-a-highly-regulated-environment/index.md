---
title: Apotek Hjärtat Rebuilds Supplier Ordering for 400 Pharmacies, With Kestra Running Each Order as a Flow
rank: 1
description: Apotek Hjärtat is moving its supplier ordering off a 30-year-old integration platform without stopping it. Each order runs as its own Kestra flow, on-premises, and support staff rerun a single order themselves.
metaTitle: "Apotek Hjärtat & Kestra: Supplier Ordering Rebuilt, One Flow per Order"
metaDescription: Apotek Hjärtat is moving its supplier ordering off a 30-year-old integration platform without stopping it. Each order runs as its own Kestra flow, on-premises.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
logoDark: ./logo-dark.webp
logoIcon: ./icon.svg
tasks: 
  - io.kestra.plugin.fs.sftp.Trigger
  - io.kestra.plugin.scripts.python.Script
  - io.kestra.plugin.jdbc.mysql.Batch
  - io.kestra.plugin.core.flow.Subflow
  - io.kestra.plugin.git.SyncFlows
kpi1: |
  400 pharmacies
  supplied through Kestra
  one flow per order, so a single order can be rerun
kpi2: |
  30+ years
  old platform replaced
  supplier order files are now converted in-house
kpi3: |
  1.3 million
  executions a month
  up from 40,000 in February 2026
quote: We're driving the car and changing all the parts at the same time. The car never stops.
quotePerson: Solution Architect
quotePersonTitle: IT Foundation, Apotek Hjärtat
industry: Healthcare
headquarter: Sweden
region: Europe
companySize: "501–5,000"
solution: Supplier ordering moved off a legacy integration platform onto on-premises Kestra, with one flow per order
tagline: Swedish pharmacy chain with 400 pharmacies
companyName: Apotek Hjärtat
useCase: Supplier order and file integrations, on-premises, with one flow per order
useCaseShort: IT Automation
cta: "What would your support team fix themselves if every order was its own flow?"
intro: Apotek Hjärtat runs 400 pharmacies in Sweden. It is moving its supplier ordering off a 30-year-old integration platform while the orders keep flowing, and each order now runs as its own Kestra flow.
deployment: Self-hosted · Kestra Enterprise
---

## Supplier orders for 400 pharmacies, on a platform built decades ago

Apotek Hjärtat runs 400 pharmacies in Sweden. Its integration layer carries the orders it sends to suppliers and the responses that come back. Pharmacy is a regulated market, and most of these integrations have to run on-premises.

A locally built platform had handled all of it for decades, and the team could not stop it to replace it.

> "It's custom made 30, 40 years ago, and it is starting to show its age."
>
> **Solution Architect**, IT Foundation, Apotek Hjärtat

## A small orchestrator, chosen over a large integration suite

The team could have taken a large integration suite, the kind of project that takes years. It chose a smaller tool it could put into production one flow at a time.

Kestra runs on-premises, and it runs the Python the team already had. The legacy scripts moved over almost as they were. New flows use Kestra plugins first and Python only where no plugin fits.

## Each order is its own flow

Apotek Hjärtat runs Kestra Enterprise on-premises, on Kubernetes.

![How Apotek Hjärtat uses Kestra: supplier files arrive over SFTP, Python converts them, each order runs as its own subflow, and support staff rerun a single order](./architecture.webp)

**Supplier ordering.** An SFTP trigger picks up a supplier's files. Python converts them from [EDIFACT](/resources/business/edi-integration) to XML and JSON, and back to each supplier's format on the way out. Orders go to the supplier and the responses come back through the same flows. Six to seven suppliers run this way, with three flows for each.

**One parent flow for the batch, one subflow for each order.** When one order fails, the team reruns that order and leaves the rest of the batch alone.

**Support reruns orders without a developer.** Second-line support has permission to restart a failed execution, so a resend no longer waits for someone to read the old platform's code.

**Tested on real files.** A script is written in the editor, tried on the test instance, pushed to GitHub and synced to production. Tests run on production files with small changes, not on mocks.

**Monitored where everything else is.** The company's existing monitoring tool reads Kestra's Prometheus metrics, so alerts arrive in the place the operations team already watches.

## What runs on Kestra today

- **Supplier ordering for six to seven suppliers** runs through Kestra.
- **More than a million executions run each month**, up from 40,000 in February 2026.
- **A single order is rerun on its own**, without touching the batch it came in.
- **Second-line support restarts failed runs** without a developer.
- **The legacy platform keeps running** for the flows that have not moved yet. The largest order flows and the accounting and sales files are next.

## Kestra in the Apotek Hjärtat stack

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">Kubernetes</span>
<span class="stack-pill">SFTP</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">MySQL</span>
<span class="stack-pill">GitHub</span>
<span class="stack-pill">Prometheus</span>
</div>
