---
title: Foundation Data Rewrites Its Dealership Data Extraction in Go, With Kestra Running Every Language in One Pipeline
rank: 1
description: Foundation Data runs marketing analytics for about 2,800 car dealerships. Its engineer moved extraction to Go, declared the whole platform in Terraform and gave analysts an app to run the hardest workflows themselves, all on Kestra Cloud.
metaTitle: "Foundation Data & Kestra: Go Extraction, Terraform and Apps for Analysts"
metaDescription: Foundation Data replaced SuperMetrics, Prefect and dbt Cloud with Kestra Cloud. Extraction runs in Go, everything is declared in Terraform, and analysts run tag updates across dealership sites from an app.
heroImage: ./hero.png
featured: false
featuredImage: ./hero.png
logo: ./logo.png
logoDark: ./logo-dark.webp
logoIcon: ./icon.svg
tasks: 
  - io.kestra.plugin.scripts.go.Script
  - io.kestra.plugin.dbt.cli.DbtCLI
  - io.kestra.plugin.gcp.bigquery.Query
  - io.kestra.plugin.core.flow.Subflow
  - io.kestra.plugin.git.Clone
kpi1: |
  Go extraction
  50 to 60 concurrent requests
  three were possible in Python
kpi2: |
  >90%
  lower toolchain cost
  three tools replaced by one
kpi3: |
  One app
  for the measurement team
  one change synced to hundreds of dealership sites
quote: Kestra completely transformed our operational workflows. We now deploy new pipelines rapidly, easily manage our integrations, and have vastly improved our productivity and cost efficiency.
quotePerson: Jack Perry
quotePersonTitle: Founding Engineer
industry: Advertising
headquarter: Leesburg, VA
region: Americas
companySize: "< 100"
solution: Marketing analytics for car dealerships, with extraction in Go, transformations in dbt Core and self-service apps for analysts, all on Kestra Cloud
tagline: Data and analytics partner for automotive dealerships
companyName: Foundation Data
useCase: Dealership data pipelines in Go and dbt Core, declared in Terraform, with an app that lets analysts run tag updates across dealership sites
useCaseShort: Data Orchestration
deployment: Kestra Cloud
intro: "Foundation Data runs marketing analytics for about 2,800 car dealerships in the United States. Its engineer moved extraction to Go, declared the whole platform in Terraform and gave analysts an app to run the hardest workflows themselves, with Kestra Cloud running all of it."
cta: "What would your pipelines look like if each step ran in the language that suits it?"
---

## Analytics for about 2,800 dealerships

Foundation Data provides marketing analytics and benchmarking to car dealerships across the United States. It pulls data from manufacturer and dealership systems, transforms it with dbt, and serves it from BigQuery. The number of dealerships grew from about 2,000 to about 2,800, and one data engineer runs the whole stack.

The previous stack was SuperMetrics for extraction, dbt Cloud for transformations and Prefect for orchestration. It was Python only, changes were made by hand in a user interface, and refreshing one dealership in SuperMetrics meant refreshing all of them.

## Extraction in Go, where Python allowed three requests at a time

The dealership APIs are rate-limited, and the extraction jobs took five to seven hours. On the same machine, Python ran three requests at once. Go runs 50 to 60. Foundation Data rewrote the extraction in Go and needed an orchestrator that would run it next to Python, Bash and SQL.

Kestra's task runners run each step in its own container, in any language. The Go jobs now finish in under an hour, on smaller machines.

> "Kestra completely transformed our operational workflows. We now deploy new pipelines rapidly, easily manage our integrations, and have vastly improved our productivity and cost efficiency."
>
> **Jack Perry**, Founding Engineer, Foundation Data

## One platform, declared in Terraform

Foundation Data runs Kestra Cloud on a dedicated instance.

![How Foundation Data uses Kestra: schedules and an analyst app start flows that extract dealership data in Go, transform it with dbt Core and load BigQuery, with the whole setup declared in Terraform](./architecture.webp)

**Go, dbt Core and BigQuery in one flow.** A flow extracts with Go containers, runs dbt Core and loads BigQuery. dbt Core replaced dbt Cloud with the same transformation logic, and SuperMetrics is gone.

**Everything in Terraform.** Namespaces, secrets, users, flows and apps are declared in Terraform and deployed from Git. A change is a pull request, and it applies on merge.

**An app for the measurement team.** Four analysts keep Google Analytics tagging correct across the dealership websites. When a website provider changes how its events fire, they fix one master template in Google Tag Manager, open a Kestra App and run it for every site or for a list of dealers. The app shows 30 to 40 conditional inputs and starts six or seven jobs behind one form.

**Queuing declared in the flow.** The Google Tag Manager API allows 200 requests a minute, and the flow is tuned to use exactly that. A concurrency limit queues a second run when two people start one at the same moment.

**Approvals in Slack.** Some flows pause for a person. A Slack app built by the team posts a button, and a click resumes the flow.

## What changed for Foundation Data

- **Toolchain cost fell by more than 90%**, with SuperMetrics, Prefect and dbt Cloud replaced by one platform.
- **Extraction finishes in under an hour**, where it took five to seven.
- **The business grew about 40% in dealerships**, and the cloud bill rose about 10%.
- **Pipelines are built 10 times faster**, and 99% of runs succeed.
- **One data engineer runs more than 50 production workflows**, where the company once relied on three outsourced data engineers.
- **Analysts push a tagging change to hundreds of sites in one run**, without a request to engineering.

> "I don't think they realized how much Jack has made our systems efficient."
>
> **Mike Heidner**, SVP of Analytics, Foundation Data

## Kestra in the Foundation Data stack

<div class="stack-row">
<span class="stack-pill">Kestra Cloud</span>
<span class="stack-pill">Go</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">dbt Core</span>
<span class="stack-pill">BigQuery</span>
<span class="stack-pill">Terraform</span>
<span class="stack-pill">Google Tag Manager</span>
<span class="stack-pill">Slack</span>
</div>
