---
title: Víssimo Writes the Failure Policy of Every Order Flow in YAML, With Kestra Replacing an iPaaS and AWS Lambdas
rank: 1
description: Víssimo Group, the company behind Evino and Grand Cru, moved its commerce integrations and BI pipelines onto Kestra. Retries, timeouts and concurrency limits are declared in each flow, and Black Friday 2025 ran with zero incidents.
metaTitle: "Víssimo & Kestra: Failure Policy in YAML, Zero Black Friday Incidents"
metaDescription: Víssimo moved its commerce integrations and BI pipelines from an iPaaS and AWS Lambdas onto Kestra. Integration costs fell 90%, BI costs 40%, and Black Friday 2025 ran with zero incidents.
heroImage: ./hero.png
featured: false
featuredImage: ./hero.png
logo: ./logo.webp
logoDark: ./logo-dark.webp
tasks:
  - io.kestra.plugin.core.trigger.Webhook
  - io.kestra.plugin.core.http.Request
kpi1: |
  Failure policy in YAML
  for every integration
  retries, timeouts and concurrency limits
kpi2: |
  One platform
  replaced an iPaaS and AWS Lambdas
  90% lower integration cost, 40% lower BI cost
kpi3: |
  0 incidents
  on Black Friday 2025
  about 70,000 executions a day
quote: With Kestra, orchestration stopped being a fragile point in the architecture and became a stable foundation for the business.
quotePerson: Rafael Bartalotti
quotePersonTitle: Engineering and Architecture Manager
industry: E-commerce
industry2: Retail
headquarter: São Paulo, Brazil
region: Americas
companySize: "< 100"
solution: Commerce integrations, ERP synchronization and BI pipelines for two wine brands, with retries, timeouts and concurrency limits declared in each Kestra flow
tagline: Brazil's leading premium wine e-commerce and retail group
companyName: Víssimo Group
useCase: E-commerce order, ERP and BI flows with failure policy declared in YAML, replacing an iPaaS and AWS Lambdas
useCaseShort: E-commerce Orchestration
deployment: Self-hosted · Kestra Open Source
intro: "Víssimo Group runs two wine brands in Brazil, Evino and Grand Cru. Its engineering team moved commerce integrations and BI pipelines onto Kestra and wrote the failure policy of every flow in YAML: retries, timeouts, concurrency limits and a business key for replay."
cta: "What would change if the failure policy of every order flow was written where your whole team can read it?"
---

## Two wine brands on one integration backbone

Víssimo Group is the company behind Evino, Brazil's largest online wine retailer, and Grand Cru, a premium wine retailer with physical stores. The two brands came together with two ERPs and several commerce systems, and one engineering team connects them.

Commerce integrations ran on Digibee, an iPaaS. BI pipelines ran on AWS Lambdas. Retries, timeouts and reprocessing were written by hand into each integration, and logs were spread across Datadog, CloudWatch, the ERP, the BI systems and Slack. A dropped order often showed up first as a gap on the business dashboard.

> "Many nights were spent analyzing stuck order queues or reprocessing large volumes of data due to failures."
>
> **Rafael Bartalotti**, Engineering and Architecture Manager, Víssimo Group

In 2024 a FinOps review found that both tools cost more each year than the value they added.

> "Cost optimization was the trigger. Architecture was the gain."
>
> **Rafael Bartalotti**, Engineering and Architecture Manager, Víssimo Group

## The failure policy is part of the flow

Víssimo runs open-source Kestra on Kubernetes on AWS, with a PostgreSQL backend.

![How Víssimo uses Kestra: webhooks, Kafka events and schedules start flows that carry their own concurrency limit, retries and business key, then call SAP and the BI platform](./architecture.webp)

**An order, from Magento to SAP.** An order created in Magento fires a webhook. The flow queues behind a limit of 50 concurrent executions, which protects SAP from bursts. It pushes the order to SAP over HTTP with a 30-second timeout and retries up to five times with exponential backoff.

**A business key on every execution.** Each execution carries a label such as `order_id`, `inventory_update_id` or `payment_id`. Replaying a failed batch does not create duplicate orders, so reprocessing is a routine operation.

**Workflows reviewed like code.** Every flow is a YAML file in version control. Anyone on the team can read what happens when a step fails, and a change goes through a pull request.

> "Clicking doesn't scale. Versioned YAML does. Workflow is code. Code has PR, review, rollback, blame."
>
> **Rafael Bartalotti**, Engineering and Architecture Manager, Víssimo Group

**BI first, then commerce.** The Lambda-based BI pipelines moved in the second quarter of 2025 and the commerce integrations in the third, after which Digibee was switched off.

## Black Friday 2025 with zero incidents

- **Integration costs fell by 90%** compared with the iPaaS.
- **BI and ETL costs fell by 40%** compared with the Lambda pipelines.
- **Black Friday 2025 ran with zero incidents**, the first in the company's history.
- **About 500 active flows run about 70,000 executions a day**, across both brands.
- **One trace for each execution** replaces a search across five tools.

> "With Kestra, orchestration stopped being a fragile point in the architecture and became a stable foundation for the business."
>
> **Rafael Bartalotti**, Engineering and Architecture Manager, Víssimo Group

Rafael Bartalotti now leads Víssimo's work on AI and plans to use the same pattern for AI agents. His first example is fraud detection: an agent reads recent orders, flags a customer who places five orders in a row with different credit cards, and routes the alert through a flow with an audit trail.

## Kestra in the Víssimo stack

<div class="stack-row">
<span class="stack-pill">Kestra Open Source</span>
<span class="stack-pill">Kubernetes</span>
<span class="stack-pill">AWS</span>
<span class="stack-pill">PostgreSQL</span>
<span class="stack-pill">Kafka</span>
<span class="stack-pill">Magento</span>
<span class="stack-pill">SAP</span>
<span class="stack-pill">Webhooks</span>
</div>
