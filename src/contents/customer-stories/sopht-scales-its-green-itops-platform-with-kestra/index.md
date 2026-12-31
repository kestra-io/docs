---
title: Sopht Onboards Each Customer With a Few Lines of Terraform, With Kestra Running Every Tenant in Its Own Namespace
rank: 2
description: Sopht measures the carbon footprint of its customers' IT. With DataFlooder, it built a platform where Terraform deploys each customer's pipelines into its own Kestra namespace, for more than 300 tenants.
metaTitle: "Sopht & Kestra: Customer Pipelines Deployed With Terraform"
metaDescription: Sopht measures the carbon footprint of its customers' IT. Terraform deploys each customer's pipelines into its own Kestra namespace, for more than 300 tenants.
heroImage: ./hero.png
featuredImage: ./hero.png
logo: ./logo.webp
logoIcon: ./icon.webp
tasks: 
  - io.kestra.plugin.kubernetes.PodCreate
  - io.kestra.plugin.core.trigger.Flow
  - io.kestra.plugin.core.trigger.Schedule
  - io.kestra.plugin.scripts.python.Script
kpi1: |
  A few lines of Terraform
  to onboard a customer
  flows deployed into the customer's own namespace
kpi2: |
  300+ tenants
  each in its own namespace
  with only the flows its data sources need
kpi3: |
  99.5%
  job success rate
  up from 98.12% as daily jobs grew five times
quote: Kestra's declarative model and Terraform integration gave us exactly what we needed to build customer-specific pipelines, automate deployment, and monitor everything reliably.
quotePerson: Lirav Duvshani
quotePersonTitle: CEO and Data Architect, DataFlooder
industry: Green IT
headquarter: Lyon, France
region: Europe
companySize: "1–50"
solution: A Green ITOps platform where Terraform deploys each customer's pipelines into its own Kestra namespace
tagline: French startup automating Green ITOps and decarbonization tracking
companyName: Sopht
useCase: Customer pipelines deployed with Terraform, one Kestra namespace for each tenant
useCaseShort: Business Automation
cta: "What would onboarding a customer take if their pipelines were a few lines of Terraform?"
intro: Sopht measures the carbon footprint of its customers' IT and helps them reduce it. With its partner DataFlooder, it built a platform where a few lines of Terraform deploy each customer's pipelines into its own Kestra namespace.
deployment: Self-hosted
---

## Carbon accounting for every machine and device

[Sopht](https://sopht.com/) is a French Green ITOps startup. Its platform measures the carbon footprint of a customer's IT, from each cloud machine to each employee device, and shows where the customer can cut both carbon and cost.

That takes a lot of data. For every customer, Sopht collects usage from cloud providers, device fleets and IT inventories, converts it to a common format, applies its carbon methodology and aggregates the result. Each customer has a different set of sources.

The first version ran on cron jobs. As Sopht signed more customers, it needed to keep each customer's runs apart, know that every run had finished, and deploy all of it through Terraform.

## A catalog of flows, switched on for each customer

Sopht designed and built the platform with [DataFlooder](https://www.dataflooder.com/), a specialist in data platforms. Kestra runs self-hosted on Kubernetes.

![How Sopht uses Kestra: Terraform deploys each customer's flows into its own namespace, where scheduled collection, flow triggers and Kubernetes pods compute the customer's carbon footprint](./architecture.webp)

**Two layers of flows.** A global layer holds every available source and transformation. A customer layer activates only the ones that match that customer's environment.

**One namespace for each tenant.** Each tenant's flows live in [their own Kestra namespace](/resources/infrastructure/multi-tenancy-orchestration), so one customer's executions never mix with another's. Sopht runs more than 300 tenants this way, and a single customer contract can cover hundreds of them.

**Terraform deploys everything.** A [custom `kestra_flow` module](/docs/terraform) creates a customer's namespace and flows from a few lines of configuration. Every deployment is reproducible.

**One container image, many parameters.** Each step starts a Kubernetes pod from the same image, which holds all of Sopht's scripts, and passes it different parameters.

**Flows wait for each other.** A computation starts once every source it depends on has finished, or was skipped because the tenant doesn't have that source.

> "Terraform + Kestra is our golden combo. We onboard a new customer with a few lines of config, and their entire orchestration stack is up, isolated, traceable, and observable."

## Five times the jobs, with a higher success rate

- **Daily jobs grew from 1,240 to more than 6,200** in the six months after the October 2024 launch.
- **The success rate rose from 98.12% to 99.54%** over the same period.
- **More than 300 tenants** now run in their own namespace, and Kestra runs about 21,000 executions a day.
- **A new customer is onboarded with a few lines of Terraform.**
- **The team reviews every customer's executions in one interface**, where it used to read logs and start jobs by hand.

## Kestra in the Sopht stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Kubernetes</span>
<span class="stack-pill">Terraform</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">AWS</span>
</div>
