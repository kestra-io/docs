---
title: Clever Cloud Archives Billions of Monitoring Data Points Every Month, With Kestra Orchestrating the Offload
rank: 2
description: Clever Cloud, a European platform-as-a-service provider, collects 20TB of monitoring data a week. One monthly Kestra workflow fans out into archive workflows that offload it, and a failure workflow alerts the team on Slack.
metaTitle: "Clever Cloud & Kestra: Billions of Data Points Archived Every Month"
metaDescription: Clever Cloud collects 20TB of monitoring data a week. One monthly Kestra workflow fans out into archive workflows that offload it, and a failure workflow alerts the team on Slack.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
logoDark: ./logo-dark.svg
logoIcon: ./icon.svg
tasks:
  - io.kestra.plugin.core.http.Request
  - io.kestra.plugin.core.flow.Subflow
  - io.kestra.plugin.core.flow.Loop
kpi1: |
  One workflow
  runs the monthly archive
  it launches the archive sub-workflows in parallel
kpi2: |
  20TB a week
  of monitoring data
  billions of data points offloaded each month
kpi3: |
  80% less
  manual offloading work
  and data processing is 50% faster
quote: Kestra’s automation capabilities significantly improved our data
  management processes. By automating key tasks, we optimized our workflow
  execution and made complex data processing more manageable.
quotePerson: Alexandre Burgoni
quotePersonTitle: Engineering Lead, Clever Cloud
industry: Cloud Provider
headquarter: Nantes, France
region: Europe
companySize: "51–500"
solution: Monthly offload of monitoring data, built as one parent workflow that launches parameterised archive workflows in parallel
tagline: European cloud provider and IT automation platform
companyName: Clever Cloud
useCase: Monthly archiving of 20TB a week of monitoring data, with parallel sub-workflows and failure alerts
useCaseShort: Infrastructure Orchestration
cta: "What would your team stop doing by hand if one workflow ran the whole archive?"
intro: Clever Cloud runs a platform as a service for teams across Europe. Its engineers built the monthly offload of their monitoring data as one Kestra workflow that launches parameterised archive workflows in parallel.
---

## A cloud provider with 20TB of monitoring data a week

Clever Cloud has run a platform as a service since 2011. Development teams deploy applications on it and Clever Cloud keeps them up through traffic peaks, security updates, attacks and hardware failures.

Keeping that promise takes monitoring, and the monitoring data reaches 20TB a week. Clever Cloud had to [move older data out of its live systems](/resources/data/data-retention-automation) without hurting performance or filling its storage.

## One monthly workflow that launches the archive

Clever Cloud compresses the data with Warp10 HFiles and manages it with FoundationDB. Kestra orchestrates the offload.

![How Clever Cloud uses Kestra: a monthly trigger starts a main workflow that launches parameterised archive workflows in parallel, with a failure workflow that alerts the team on Slack](./architecture.webp)

**A main workflow on a monthly trigger.** It calls the other workflows in sequence, each built for one need, such as infrastructure metrics or client metrics.

**One archive workflow, launched many times.** Variables and parameters set the context of each run, so the same "archive" workflow runs in parallel for different data sets.

**HTTP requests do the work.** Flows send HTTP requests to start the transfers, in parallel or in sequence according to what each step depends on.

**Failures have their own workflow.** When an archive run fails, an "archive_failure" workflow starts and notifies the team on Slack.

> "The flexibility of Kestra's workflows allowed us to manage different data sets and offloading tasks efficiently, in case of a failure, the system automatically triggered an 'archive_failure' workflow, which notified our team on Slack, ensuring prompt response to any issues."
>
> **Alexandre Burgoni**, Engineering Lead, Clever Cloud

## Billions of data points offloaded each month

- **Billions of data points are offloaded each month** by the automated workflows.
- **Manual offloading work dropped by 80%.**
- **Data processing is 50% faster.**
- **The team hears about a failed archive on Slack**, from the failure workflow.

The result led Clever Cloud to look at other parts of its infrastructure it could automate with Kestra.

## Kestra in the Clever Cloud stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Warp10 HFiles</span>
<span class="stack-pill">FoundationDB</span>
<span class="stack-pill">HTTP requests</span>
<span class="stack-pill">Subflows</span>
<span class="stack-pill">Slack</span>
</div>
