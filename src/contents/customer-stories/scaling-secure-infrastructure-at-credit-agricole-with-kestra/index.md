---
title: Crédit Agricole's Data Team Turns Its Infrastructure Scripts Into One Shared Platform, With Kestra Running It for Seven Teams
rank: 1
featured: true
description: CAGIP, the IT production arm of Crédit Agricole, rebuilt the automation behind more than 100 clusters as reusable Kestra flows, with Vault, Git and alerting wired in before any team was onboarded.
metaTitle: "Crédit Agricole & Kestra: One Automation Platform for Seven Data Teams"
metaDescription: CAGIP, the IT production arm of Crédit Agricole, rebuilt the automation behind more than 100 clusters as reusable Kestra flows, with Vault, Git and alerting wired in first.
heroImage: ./hero.jpeg
featuredImage: ./hero.jpeg
logo: ./logo.svg
logoDark: ./logo-dark.svg
tasks: 
  - io.kestra.plugin.git.SyncFlows
  - io.kestra.plugin.core.flow.Subflow
  - io.kestra.plugin.scripts.python.Script
  - io.kestra.plugin.core.http.Request
  - io.kestra.plugin.mongodb.Find
kpi1: |
  One platform
  for seven data teams
  reusable subflows and templates
kpi2: |
  100+ clusters
  managed with Kestra flows
  backups, tests, billing and security checks
kpi3: |
  Security first
  set up before onboarding
  Vault, Git and access rules
quote: We're not just automating tasks anymore. We're building a platform that any of our teams can use to operate independently and with confidence.
quotePerson: Julien Legrand
quotePersonTitle: Data Product Owner
industry: Banking
headquarter: Paris, France
region: Europe
companySize: "5,000+"
solution: Infrastructure automation for the Crédit Agricole group's data services, rebuilt as reusable Kestra flows shared by seven teams
tagline: Infrastructure arm of France's largest retail banking group
companyName: Crédit Agricole
useCase: Infrastructure automation across 100+ clusters, built as reusable flows for seven data teams
useCaseShort: Infrastructure Orchestration
cta: "What would your teams automate themselves if the secure path was already built?"
intro: CAGIP runs IT production for the Crédit Agricole group. Its data team rebuilt its Jenkins and Ansible automation as reusable Kestra flows, and set up secrets, Git and access rules before opening the platform to seven teams.
deployment: Self-hosted · private cloud
---

## More than 50 MongoDB clusters, on Jenkins and Ansible

CAGIP is the central IT production provider for Crédit Agricole, one of Europe's largest banking groups. Its data team serves the group's entities with managed services, under the bank's standards for security, availability and compliance.

The team's automation was built on [Jenkins](/orchestration/jenkins) and [Ansible](/orchestration/ansible). It had worked for years, but the team now managed more than 50 MongoDB clusters, next to services for MLOps, streaming and analytics. Infrastructure tasks had become slower to coordinate, harder to monitor and harder to secure.

> "We had to scale horizontally, but our tools weren't designed for that kind of elasticity. They were showing their limits."
>
> **Julien Legrand**, Data Product Owner, CAGIP

## Security and access rules before the first team

Kestra started as an experiment, on a small test deployment. YAML flows made the orchestration readable, and the API let the team enforce its CI/CD and secret management practices from the first day.

The team then took the slow route on purpose. Before onboarding anyone, it defined access rules, built reusable subflows, and connected Kestra to HashiCorp Vault, Git and its internal alerting.

> "It took us time to set things up properly. But we wanted to be confident that what we put in place was scalable and secure enough to be used across all seven data teams."
>
> **Julien Legrand**, Data Product Owner, CAGIP

## One flow library for every cluster

CAGIP runs Kestra self-hosted on its private cloud.

![How CAGIP uses Kestra: flows are designed in isolated namespaces, committed to Git and synced, then run backups, configuration tests, billing jobs and security checks across the team's clusters](./architecture.webp)

**From a test namespace to Git.** A flow is designed and tested in an isolated namespace. Once validated, it is committed to Git and synced automatically.

**Templates in place of scripts.** What was scripted in Ansible and chained by hand in Jenkins is now a set of modular flows. Teams use templates to deploy, update, test and monitor infrastructure, and a new cluster picks up the same workflows as the others.

**Secrets from Vault, alerts on failure.** Vault handles secret rotation. When a flow fails, an alerting flow tells the team.

**Billing moved off Kubernetes cron jobs.** One of the first replacements was the [cron jobs](/resources/infrastructure/kubernetes-job-orchestration) that calculated billing. Kestra flows now run the Python scripts, HTTP calls and MongoDB queries behind it, and every run is traceable.

## What the data team runs on Kestra

- **Backups, configuration tests, billing jobs and security checks** run as declarative pipelines triggered through the API.
- **Hundreds of workflows run in parallel** across clusters, services and tenants.
- **Seven data teams share one platform**, with the same access rules and the same subflows.
- **Certificate management, event-driven deployments and integration testing** are the next workloads the team plans to move.

> "We used to spend too much time on orchestration itself. Now we focus on delivering features and keeping the platform stable. That's where we create value."
>
> **Julien Legrand**, Data Product Owner, CAGIP

## Kestra in the CAGIP stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Private cloud</span>
<span class="stack-pill">HashiCorp Vault</span>
<span class="stack-pill">Git</span>
<span class="stack-pill">MongoDB</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">Kubernetes</span>
</div>
