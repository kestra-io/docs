---
title: Amdocs Hands Developers Integration Environments That Are Already Tested, With Kestra Running Every Step Behind Its Own Portal
rank: 1
description: Amdocs' Foundation delivery team built an internal service that provisions, installs and tests a full integration environment on request. Kestra runs the whole chain through the team's own APIs.
metaTitle: "Amdocs & Kestra: Tested Integration Environments on Request"
metaDescription: Amdocs' Foundation delivery team built an internal service that provisions, installs and tests a full integration environment on request. Kestra runs the whole chain.
heroImage: ./hero.jpeg
featuredImage: ./hero.jpeg
logo: ./logo.svg
tasks: 
  - io.kestra.plugin.core.http.Request
  - io.kestra.plugin.core.flow.Subflow
  - io.kestra.plugin.core.flow.Parallel
  - io.kestra.plugin.core.flow.Pause
  - io.kestra.plugin.scripts.shell.Commands
kpi1: |
  Tested on delivery
  integration environments
  provisioned, installed and validated
kpi2: |
  Days to hours
  to deliver an environment
  one request, no manual assembly
kpi3: |
  2 months
  from evaluation to production
  one flow manager for several products
quote: From a technical point of view, Kestra sits at the first place.
quotePerson: Alex Lernerman
quotePersonTitle: DevOps Engineer, Amdocs
industry: Telecom
industry2: Technology Services
headquarter: Chesterfield, Missouri, United States
region: Americas
companySize: "5,000+"
solution: An internal service that delivers provisioned, installed and tested integration environments on request
tagline: Global provider of software and services for communications and media companies
companyName: Amdocs
useCase: Integration environments provisioned, installed and tested on request, in hours where it took days
useCaseShort: IT Automation
cta: "What would your developers do with the days they spend assembling environments by hand?"
intro: Amdocs' Foundation delivery team built an internal service that hands developers and testers a full integration environment, already installed and tested. Kestra runs every step behind the team's own portal.
deployment: Self-hosted on AWS
---

## An environment used to take days to assemble

Amdocs builds software for communications and media companies. Its developers and testers work in integration environments: one or more virtual machines, third-party software, Amdocs applications, databases and the interfaces between them. Assembling one by hand took days, and a failed step meant searching through scattered logs.

The Foundation delivery team set out to offer those environments as [an internal service](/resources/infrastructure/self-service-infrastructure).

> "The users should get environments that are already created, deployed, updated, and all automation tests already verified, so they can concentrate on tests or small changes."
>
> **Alex Lernerman**, DevOps Engineer, Amdocs

The team had two months to choose an orchestrator and put it into production, and it compared several side by side.

## A flow manager hidden behind Amdocs' own portal

Amdocs runs open-source Kestra on AWS.

![How Amdocs uses Kestra: a request from the team's portal starts flows that provision virtual machines, install and update applications and run tests, then release the environment to the user](./architecture.webp)

**The team's APIs do the work, and Kestra orders them.** The team wrote an API for each operation: provision a machine, install a component, apply an update, run a test suite. Kestra calls them in sequence and tracks every step.

**Users never open Kestra.** Developers and testers request an environment from Amdocs' own interface. The team built its own access-control layer on top, and that layer starts and controls flows through the Kestra API.

**One flow for one machine or many.** A request may need a single virtual machine or several. The flow reads the input parameters and adds subflows to match, so the team keeps one definition for every topology.

**A person can step in mid-flow.** Some end-to-end processes stop for a manual confirmation, then resume where they paused.

**Tests run before hand-off.** A full regression runs once a week and recreates the whole environment across all products. A smaller test run goes every day.

## What Amdocs developers get

- **An environment arrives provisioned, installed, updated and tested.**
- **Delivery takes hours**, where it took days.
- **The service reached production in two months.**
- **One flow manager serves several products**, with the same flows reused across them.

Build, deploy and install pipelines are the next processes the team plans to run on Kestra.

## Kestra in the Amdocs stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">AWS</span>
<span class="stack-pill">Kestra API</span>
<span class="stack-pill">Virtual machines</span>
<span class="stack-pill">Kubernetes</span>
<span class="stack-pill">Automated tests</span>
</div>
