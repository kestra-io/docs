---
title: Canal Insurance Goes Looking for Truck Accidents in Its Data, With Kestra Collecting Every Signal
rank: 4
description: Canal Insurance, a trucking insurer since 1939, built a first notice of loss system that accepts accident data from any source. It runs on Kestra, the first tool Canal chose for its data modernization.
metaTitle: "Canal Insurance & Kestra: First Notice of Loss From Any Data Source"
metaDescription: Canal Insurance polls about 40 endpoints for accident signals on Kestra Enterprise, with workers inside its own network, and plans to move its legacy scheduled jobs onto the same platform.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
logoIcon: ./icon.svg
tasks:
  - io.kestra.plugin.core.trigger.Schedule
  - io.kestra.plugin.scripts.shell.Commands
  - io.kestra.plugin.fs.ssh.Command
kpi1: |
  Any source
  of accident data
  plugs into the same flows
kpi2: |
  Orchestrator first
  in the data modernization
  chosen at the start of the program
kpi3: |
  One platform
  planned for every scheduled job
  from claims to billing and telematics
quote: As we modernize Canal's data platform and applications, orchestration becomes the key to turning strategy into execution.
quotePerson: Sai Thotapalli
quotePersonTitle: Head of Information Technology, Canal Insurance
industry: Insurance
headquarter: Greenville, South Carolina, United States
region: Americas
companySize: "51–500"
solution: A first notice of loss system that goes looking for accidents in any data source, on a self-hosted orchestrator with workers inside Canal's own network
tagline: Commercial trucking and specialty transportation insurance since 1939
companyName: Canal Insurance
intro: Canal Insurance has insured commercial trucking since 1939. Its data team is building a claims operation where no accident goes unnoticed, on a first notice of loss system that accepts data from any source and runs on Kestra.
deployment: Self-hosted · Kestra Enterprise
useCase: First notice of loss from any data source, and enterprise job orchestration
useCaseShort: Data Orchestration
cta: How many of your scheduled jobs can you see in one place today?
---

## An insurer since 1939 that goes looking for the accident

Canal Insurance has insured commercial trucking and specialty transportation in the United States since 1939. It is based in Greenville, South Carolina, and sells through general agents.

Insurers call the moment they learn about an accident the first notice of loss, and it usually comes when someone reports the accident.

> "There's a direct relationship between the lag time that you find out about an accident and how much you end up paying on that claim."
>
> **Data architecture team**, Canal Insurance

Canal's data team decided not to wait for the report. In the case it is building toward, a telematics device in a truck registers a hard impact and Canal is on the phone with its insured right away, managing the loss from the first minutes. No single feed reports every accident in real time, so the team collects every signal it can get, from every source that can provide one, and puts it in front of the claims teams. Its goal is to have so many channels coming in that no accident goes unnoticed.

## Canal chose its orchestrator at the start of the program

Canal's architects saw early where a data modernization gets hard. The new platform would add many jobs that depend on each other, on top of schedulers that had grown up team by team with no view across them. So they argued for choosing the orchestrator early and building the new platform on it.

They ran the proof of concept themselves, evaluated several orchestration platforms, and selected Kestra for three reasons:

- **Workers run inside Canal's network.** Flows reach internal systems, and those systems are never exposed to an outside vendor.
- **Flows are written in YAML**, so the team reviews, versions and reuses them like any other code.
- **Every run shows in one place**, with its status, history and logs.

## A system that gets stronger with every new source

![How Canal Insurance collects first notice of loss signals: Kestra polls outside data providers and reaches Canal's own systems, loads and enriches the data, and delivers loss signals to the claims teams](./architecture.webp)

Kestra polls about 40 endpoints on a schedule, starts the jobs that load and enrich what comes back, and delivers the loss signals to claims. The flows went into production in September 2026.

Canal's architects designed the system so that no single provider is required. A new source of accident data plugs into the same flows. Every source the team adds makes an accident harder to miss, and Canal plans to keep adding them.

> "We could find a new source of data from any API endpoint and just plug it into this thing and we're going to get first notice of loss quicker."
>
> **Data architecture team**, Canal Insurance

The team keeps its flows thin on purpose. Kestra schedules, sequences and monitors the work, and the business logic stays in the code the flows call. Sources that can send events do, and Kestra polls the others. Canal wants technical leads and managers to run these flows one day, not only developers.

## What Canal runs in production

- **Loss signals reach the claims teams** from every source Canal has connected, with telematics among them.
- **The team builds each new integration the same way as the first**, on a pattern it designed once.
- **Every first notice of loss run shows in one place**, with its status, history and logs.

## One orchestrator for the whole company

Canal started with new work and proved the pattern before moving anything old. Its plan for the next phase is to move its existing scheduled jobs onto Kestra, several hundred and possibly more than a thousand, in waves ordered by business criticality and dependencies. Then every process in the company shows in one place. The work covers billing, claims, telematics and a single view of each customer.

The same phase puts the next layers of Canal's data platform, which feed enterprise reporting, under Kestra. First, Canal is moving to Kestra 2.0 and setting up automatic reruns and failover.

Canal plans to measure the migration on four things: the share of jobs migrated, the production success rate, the time to detect and recover from a failure, and on-time completion of critical data processes.

## Kestra at Canal Insurance

Canal runs Kestra Enterprise, self-hosted, with workers inside its own network.

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">Self-hosted</span>
<span class="stack-pill">On-premises workers</span>
<span class="stack-pill">YAML flows</span>
</div>
