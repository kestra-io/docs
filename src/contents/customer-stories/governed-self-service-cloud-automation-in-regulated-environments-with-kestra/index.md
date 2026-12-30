---
title: A Software Provider Lets Product Teams Upgrade Their Own Databases, With Kestra Apps Scoped to Each Customer Namespace
rank: 2
description: A software provider for banks and insurers turned cloud patching, database upgrades and cluster migrations into audited self-service. Its platform team deploys one Kestra App per customer namespace from a single Terraform file.
metaTitle: "Self-Service Cloud Operations in Regulated Zones With Kestra Apps"
metaDescription: A software provider for banks and insurers turned cloud patching, database upgrades and cluster migrations into audited self-service with Kestra Apps.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.webp
logoIcon: ./icon.webp
tasks:
  - io.kestra.plugin.terraform.cli.TerraformCLI
  - io.kestra.plugin.scripts.shell.Script
  - io.kestra.plugin.scripts.python.Script
kpi1: |
  One app per namespace
  deployed from one Terraform file
  inputs pre-filled from namespace metadata
kpi2: |
  Database upgrades
  run by the product teams
  the platform team no longer does them
kpi3: |
  3 access zones
  test, production, regulated production
  each one isolated
quote: We do our entire cloud patching now with Kestra, and it has been a real joy because the error rate went down a lot.
quotePerson: Platform Engineer
quotePersonTitle: Cloud platform team
industry: Cloud Provider
headquarter: Switzerland
region: Europe
companySize: "501–5,000"
solution: Self-service cloud operations for product teams, with access scoped by namespace and every run audited
tagline: Cloud platform provider for regulated banking and insurance industries
companyName: Software Provider
useCase: Cloud patching, database upgrades and cluster migrations as audited self-service across three isolated access zones
useCaseShort: Infrastructure Orchestration
cta: "What would your product teams run themselves if every operation was an app scoped to their own namespace?"
intro: This company builds and operates software for banks and insurers. Its cloud platform team turned operations it used to run by hand into Kestra Apps that product teams start themselves, each one scoped to a single customer namespace.
deployment: Self-hosted · Kestra Enterprise
---

_Customer requested anonymity. Details have been generalized to protect confidentiality._

## Cloud systems that ordinary pipeline tools cannot reach

This company builds and operates software for banks and insurers. Its cloud platform team runs the customer environments, and those sit in zones the company's CI pipelines cannot access. Operations there were run by hand with scripts, Terraform and tools the team had written itself, some of them every week.

Two requirements came before anything else. Every run had to be audited, and access had to be separated by role, so that staff in one country cannot run a task that touches banking customers in another. The team also wanted one tool to maintain in place of several.

## Every operation is an app in the namespace it belongs to

The company runs Kestra Enterprise, self-hosted on Kubernetes, in three access zones: test, production, and production for regulated customers.

![How the software provider uses Kestra: product teams start Kestra Apps scoped to their namespace, deployed by Terraform, for database upgrades, cloud patching and cluster splits across three access zones](./architecture.webp)

**One Terraform file, one app in each namespace.** The platform team keeps each flow in a single file. Terraform deploys it into exactly the namespaces whose users should have it and links it to a Kestra App. Access follows the namespace, on platforms that hold from a couple of hundred to nearly a thousand namespaces.

**Inputs filled in from namespace metadata.** Each customer namespace carries metadata, and the app uses it to pre-fill about 80% of its inputs. The person running a database upgrade never picks a customer from a list, so they cannot start it for the wrong one.

**Database upgrades by the product teams.** PostgreSQL upgrades run as [an app](/docs/enterprise/scalability/apps). Product teams start them for their own environments, and the platform team no longer runs them. Platform admins see who started each app and which execution is running.

**Cloud patching in flows.** The operations the team used to do by hand during [patching](/resources/infrastructure/patch-management-automation) now run as Kestra flows.

**Cluster splits.** To keep its Kubernetes clusters maintainable, the team extracts a whole customer setup from one cluster and migrates it to another, with the tooling driven by Kestra.

**Identity synced in the background.** Kestra authenticates natively against the company's cloud providers, and scheduled flows sync access packages from the identity service.

> "It's always for the complicated stuff we're using it for."
>
> **Platform Engineer**, Cloud platform team

## Fewer errors in patching, and upgrades the platform team no longer runs

- **All cloud patching runs on Kestra**, and the error rate during patching went down a lot.
- **Product teams upgrade their own databases** without a platform engineer.
- **A couple of thousand executions run each day**, and the number is still growing as more apps go live.
- **Every run is tied to the person who started it.**

## Terraform drift detection and one-button patching

The team is moving its Terraform automation onto Kestra, starting with [drift detection](/resources/infrastructure/terraform-drift-detection), so that people who share infrastructure code stop blocking each other. For patching, the goal is one app that patches a whole platform and reports only when something goes wrong. The company is also looking at Kestra for DevOps and internal IT.

## Kestra in the platform team's stack

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">Kestra Apps</span>
<span class="stack-pill">Kubernetes</span>
<span class="stack-pill">Terraform</span>
<span class="stack-pill">PostgreSQL</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">Go</span>
</div>
