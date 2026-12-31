---
title: NetworkLessons Runs a One-Person Business on Automated Flows, With Kestra Replacing Its AWS Lambda Functions
rank: 3
lastUpdated: 2026-12-30
description: NetworkLessons is a one-person business teaching Cisco networking since 2010. Its founder moved payments, support triage and content preparation from AWS Lambda functions into Kestra flows, with ChatGPT reading every support ticket.
metaTitle: "NetworkLessons & Kestra: A One-Person Business Run on Flows"
metaDescription: NetworkLessons is a one-person business teaching Cisco networking since 2010. Its founder moved payments, support triage and content preparation from AWS Lambda functions into Kestra flows, with ChatGPT reading every support ticket.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
tasks: 
  - io.kestra.plugin.core.trigger.Webhook
  - io.kestra.plugin.core.http.Request
  - io.kestra.plugin.scripts.python.Script
  - io.kestra.plugin.openai.ChatCompletion
  - io.kestra.plugin.aws.lambda.Invoke
kpi1: |
  One person
  runs the whole business
  payments, support and content are automated
kpi2: |
  AI triage
  on every support ticket
  ChatGPT rates urgency and drafts the reply
kpi3: |
  Lambda functions
  moved into flows
  and extended with new automations
quote: Being used to Python orchestration frameworks, using Kestra has been
  refreshing! Integration with my APIs, ChatGPT, and migrating my AWS Lambda
  functions is effortless with Kestra. It works so well. I'm sticking to Kestra!
quotePerson: Rene Molenaar
quotePersonTitle: Founder, NetworkLessons
industry: Education Management
headquarter: Netherlands
region: Europe
companySize: "1–50"
solution: Payments, support and content automation for a one-person training business, moved from AWS Lambda into flows
tagline: Online learning platform for Cisco network certifications
companyName: NetworkLessons
useCase: Payments, AI support triage and content preparation automated for a one-person Cisco training business
useCaseShort: Business Automation
cta: "What would you automate if every script you run today was a flow you could rerun?"
intro: NetworkLessons has taught Cisco networking since 2010 and is run by one person. Its founder moved payments, support triage and content preparation from AWS Lambda functions into Kestra flows.
---

## A training business run by one person, on a growing set of Lambda functions

NetworkLessons has offered network lessons on Cisco technologies since 2010. It is a one-person business based in the Netherlands, founded and run by Rene Molenaar.

He automated the business early. AWS Lambda functions handled customer payments, email automation, and customer support through Zendesk and the forums. As the business grew, maintaining those functions took more and more of his time. He tried a Python orchestration framework first, and found it added more complexity than a one-person business needed.

## Payments, support and content as flows

![How NetworkLessons uses Kestra: Stripe webhooks, Zendesk tickets, forum posts and source documents start flows that sync payments to email, triage support with ChatGPT and prepare lesson content](./architecture.webp)

**Payments.** Stripe webhooks start a flow that updates getdrip.com, so customer payments and the emails that follow them need no manual step.

**Support triage with ChatGPT.** A flow sends each Zendesk ticket to ChatGPT, which rates how urgent it is and drafts a reply. Critical issues are forwarded to the founder.

**Forum care.** Flows check forum posts for spelling errors, format the code in them, and rate how urgent a reply is.

**Content preparation.** Flows analyse PDFs and blog posts to extract information, build lesson outlines and create Cisco configuration files.

**Lambda functions moved over as they were.** Kestra calls his APIs and runs his Python scripts, so the existing functions migrated without a rewrite. Flows are declarative, which reads like the CI/CD files engineers already know from tools such as GitHub Actions.

> "Rerunning tasks in Kestra works so smoothly. I'm sticking to Kestra."
>
> **Rene Molenaar**, Founder, NetworkLessons

## More automation, less maintenance

- **Maintenance time is down**, with the Lambda functions consolidated in one platform.
- **The response rate to customers went up**, with each ticket rated and a reply drafted.
- **New automations are added as flows**, where each one used to be another function to maintain.
- **Tasks are rerun in Kestra** when one needs another pass.

## Kestra in the NetworkLessons stack

<div class="stack-row">
<span class="stack-pill">Kestra</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">ChatGPT</span>
<span class="stack-pill">Stripe</span>
<span class="stack-pill">Zendesk</span>
<span class="stack-pill">getdrip.com</span>
<span class="stack-pill">AWS Lambda</span>
</div>
