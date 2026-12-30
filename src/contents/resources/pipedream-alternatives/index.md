---
title: "Pipedream Alternatives: Your Options After the Workflows Shutdown"
description: "Pipedream Workflows shut down in December 2026 and its data is deleted on April 30, 2027. How Zapier, Make, n8n, Temporal, Windmill and Kestra compare as Pipedream alternatives, and which fits the workflows you built."
metaTitle: "Pipedream Alternatives in 2026: Your Options After the Shutdown"
metaDescription: "Pipedream Workflows stopped on December 4, 2026 and exports close April 30, 2027. Compare Zapier, Make, n8n, Temporal, Windmill and Kestra to replace it."
tag: "infrastructure"
date: 2026-10-20
lastUpdated: 2026-12-28
related:
  - zapier-alternatives
  - n8n-alternatives
  - windmill-alternatives
faq:
  - question: "Is Pipedream shutting down?"
    answer: "Pipedream Workflows and String have already shut down. Workflows went offline on December 4, 2026 after a security incident, and Pipedream deprecated both on December 17 instead of waiting for March 31, 2027. You can export workflows until April 30, 2027, when all Workflows data, including connected-account credentials and OAuth tokens, is permanently deleted. Pipedream Connect, which covers the Connect API, MCP servers and the API proxy, continues."
  - question: "What is the best alternative to Pipedream Workflows?"
    answer: "It depends on what your workflows do. For simple SaaS-to-SaaS automations built by business users, Zapier or Make are the closest fit. For teams that want a self-hosted visual builder, n8n. When the logic belongs inside an application your developers own, Temporal. For developers who want scripts, flows and internal apps in one product, Windmill. When workflows loop over records, call slow APIs, run code in several languages and need Git, environments, retries and observability, Kestra. For teams leaving a hosted product like Pipedream, Kestra Cloud is the closest fit because it is fully managed; Kestra Open Source and Enterprise cover teams that prefer to self-host."
  - question: "Is there an open-source alternative to Pipedream?"
    answer: "Yes. Kestra Open Source is licensed under Apache 2.0 and runs the same YAML flows as Kestra Cloud on Docker Compose, Kubernetes or a VM, so code steps, triggers and branches from Pipedream move across without a managed service. Among the other options, Windmill has an AGPLv3 core, Temporal is MIT-licensed but runs workflows inside your application code, and n8n is self-hostable under a fair-code license rather than an open-source one."
  - question: "Is Kestra a good alternative to Pipedream?"
    answer: "Yes, for engineering teams whose Pipedream workflows ran code steps, looped over records or called slow APIs. Kestra runs Node.js, Python, Go and Bash steps as script tasks, makes loops, retries, timeouts and approvals native tasks, and keeps every flow as YAML in Git. Kestra Cloud is fully managed like Pipedream was; Kestra Open Source and Enterprise run the same flows on your own infrastructure. For simple SaaS-to-SaaS automations owned by business users, a no-code tool such as Zapier or Make is a closer fit."
resourceCtaOverride:
  href: /resources/migration/pipedream
  label: Read the migration guide
  tagline: "Rebuilding your Pipedream workflows?"
  taglineEnd: "Export, map, convert, cut over: the full Pipedream migration guide."
---

Pipedream Workflows, the serverless product for connecting APIs with triggers, code steps and pre-built actions, has shut down. It went offline on **December 4, 2026** after a security incident, and on December 17 Pipedream, now part of Workday, deprecated it instead of waiting for the March 31, 2027 date it had announced. You can still export your workflows until **April 30, 2027**, when all Workflows data is permanently deleted, including the credentials and OAuth tokens of every connected account.

That changes the usual search for a Pipedream alternative: the question is no longer whether to move, but where to. This page compares the options against the workflows teams actually built on Pipedream: code steps in several languages, webhooks, loops over records and calls to slow APIs.

> **TL;DR:** Zapier and Make fit simple no-code automations, n8n a self-hosted visual builder, Temporal logic that lives inside your own application, and Windmill scripts plus internal apps. Kestra fits engineering teams whose Pipedream workflows ran code, looped over records and called slow APIs: it runs the same triggers and code steps as declarative YAML and adds native loops, retries, Git and observability, hosted on Kestra Cloud or self-hosted.

## The shutdown timeline

| Date | What happens |
|---|---|
| December 4, 2026 | Workflows goes offline after a security incident. Workflows stop running, and events sent to `*.m.pipedream.net` endpoints no longer start them. |
| December 10, 2026 | Pipedream Connect, its API, MCP servers and API proxy, comes back and continues. Client secrets have to be rotated. |
| December 17, 2026 | Workflows and String are deprecated. Refunds cover December 4 to the end of the billing period, with nothing to request. |
| April 30, 2027 | The export tool closes and all Workflows data is permanently deleted, including credentials and OAuth tokens. |

The dates come from Pipedream's own [shutdown notice](https://pipedream.com/docs/workflows). The [export page](https://pipedream.com/docs/workflows/export-workflows) explains how to download one ZIP per project.

::resource-cta

## Four tests for any Pipedream alternative

Most tools that come up in a Pipedream replacement search are strong in one slice of what Pipedream did. Ask four questions of each.

1. **Does it run your code as code?** Pipedream steps are Node.js, Python, Go and Bash. An alternative that only offers a visual builder means rewriting that logic.
2. **Can the control flow grow?** Loops, branches, waits, approvals and calls to other workflows should be native, not workarounds.
3. **How hard is it to leave?** Where do definitions live, can you read them without the product, and could you run it yourself if the vendor changed course? Could you rebuild your business logic from a backup if you had to? This is the test Pipedream just failed.
4. **Can more than one team use it?** Integrations rarely stay integrations; the same platform ends up running data loads, finance processes and infrastructure tasks.

| Dimension | Zapier / Make | n8n | Temporal | Windmill | Kestra |
|---|---|---|---|---|---|
| Primary job | No-code SaaS automation | Visual workflow automation | Durable execution in application code | Scripts, workflows and internal apps | Workflow orchestration across systems |
| Definition format | Visual builder | Visual builder, JSON export | Code (Go, Java, Python, TypeScript and others) | Scripts plus flow definitions | Declarative YAML, plus a no-code editor |
| Runs Pipedream code steps as code | Limited code steps | JavaScript and Python nodes | Only inside your application | Yes, many languages | Yes: Node.js, Python, Go, Bash and more |
| Native loops and approvals | Iterators; limited approvals | Loop node; wait nodes | In code | Yes | `Loop`, `Switch`, `Parallel`, [`Approval`](/docs/workflow-components/approvals) |
| Git and environments | No | Source control on paid plans | Your application's repository | Git sync | Git sync, CI/CD, Terraform provider |
| Managed cloud | Yes, only option | n8n Cloud | Temporal Cloud | Windmill Cloud | Kestra Cloud |
| Self-hosted | No | Yes, fair-code license | Yes, MIT | Yes, AGPLv3 core | Yes, Open Source (Apache 2.0) or Enterprise |
| Data, infrastructure and AI workflows | No | Partly | Through code you write | Partly | Yes, {totalPlugins}+ plugins |
| Free to start | Yes: a free plan on each, with monthly task or credit limits | Yes: self-hosted Community Edition, or a 14-day n8n Cloud trial | Yes: self-hosted open source, and free credits on Temporal Cloud | Yes: self-hosted, and a free Cloud plan (1,000 executions a month) | Yes: open source; Kestra Cloud on request |

Choose Zapier or Make when business users own simple automations and no code needs to move. Choose [n8n](/vs/n8n) for a self-hosted visual builder, and [Temporal](/vs/temporal) when the workflow belongs inside an application your developers ship. Choose Windmill when your developers want scripts, flows and internal apps in a single product and an AGPLv3 core is acceptable. Choose Kestra when you need the layer Pipedream was for engineering teams, triggers plus code plus API calls, with the control flow, Git, observability and portability it never had. The [Kestra vs. Pipedream comparison](/vs/pipedream) goes feature by feature.

## Where Kestra goes further than Pipedream

Six workarounds come up in nearly every Pipedream estate. In Kestra each one is a native feature.

**Loops.** Pipedream has no loop step, so iterating over records means a loop inside one code step, where one bad record fails the whole run, or a workflow that calls itself. In Kestra a `Loop` is a task: each item runs the same tasks with its own logs, retries and status, and a failed item can be replayed alone.

**Memory and credits.** In Pipedream, each step's return value is kept and exposed to the steps after it, and a credit covers up to 30 seconds of compute, with more credits used when you raise a workflow's memory. Long workflows that pass a large payload from step to step end up with memory set far above what the data needs. In Kestra, large outputs are written once to internal storage and later tasks receive a reference, so a 40-step flow does not carry 40 copies of the same file.

**Slow APIs and long jobs.** ERP and finance APIs can take minutes to answer. Kestra sets a `timeout` and a `retry` policy per task, and heavy or long-running steps can run on a [task runner](/docs/task-runners) in your own AWS, GCP or Azure account, where they use your compute rather than a shared time limit.

**Errors and environments.** Pipedream teams often build their own error router to send failures to the right people. In Kestra the `errors` block, a flow trigger on failed executions, and log exporters to tools such as Datadog do that as configuration. Flows live in Git, promote from dev to prod, and can be tested before they run for real.

**Access and audit.** Finance, HR and payroll workflows are often the ones Pipedream ran, and they need tighter control than a shared workspace gives. In Kestra each team's flows live in a namespace, and Kestra Cloud and Enterprise add SSO, role-based access per namespace, and audit logs of who changed or ran what.

**People who are not developers.** Pipedream let analysts make small changes and watch runs. In Kestra, business users can work in the no-code editor, follow executions and usage on dashboards, or launch a process from a form built with [Apps](/docs/enterprise/scalability/apps) without touching the flow itself.

## What a Pipedream workflow looks like in Kestra

A common Pipedream pattern: a file lands in shared storage, a code step parses it, a loop inside the next step posts each record to an ERP API, and a final step notifies the team. In Kestra it is one flow.

```yaml
id: post_journal_entries
namespace: finance.integrations
description: Replaces a Pipedream workflow triggered by new files in a shared folder.

triggers:
  - id: new_file
    type: io.kestra.plugin.aws.s3.Trigger
    bucket: finance-drop
    prefix: journal/
    interval: PT1M
    action: MOVE
    moveTo:
      key: journal/processed/

concurrency:
  limit: 2
  behavior: QUEUE

tasks:
  - id: parse
    type: io.kestra.plugin.scripts.python.Script
    containerImage: python:3.12-slim
    inputFiles:
      entries.csv: "{{ trigger.objects[0].uri }}"
    outputFiles:
      - entries.json
    script: |
      import csv, json
      rows = list(csv.DictReader(open("entries.csv")))
      json.dump(rows, open("entries.json", "w"))

  - id: each_entry
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ fromJson(read(outputs.parse.outputFiles['entries.json'])) }}"
    tasks:
      - id: post_entry
        type: io.kestra.plugin.core.http.Request
        uri: "{{ secret('ERP_URL') }}/journal-entries"
        method: POST
        contentType: application/json
        body: "{{ item.value }}"
        headers:
          Authorization: "Bearer {{ secret('ERP_TOKEN') }}"
        timeout: PT10M
        retry:
          type: exponential
          interval: PT30S
          maxInterval: PT5M
          maxAttempts: 5

  - id: notify
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK') }}"
    messageText: "Posted {{ fromJson(read(outputs.parse.outputFiles['entries.json'])) | length }} journal entries"

errors:
  - id: route_failure
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('FINANCE_ONCALL_WEBHOOK') }}"
    messageText: "Journal posting failed, execution {{ execution.id }}"
```

The parsing code is the code from the Pipedream step, reading its input from the trigger instead of the `steps` object. The loop is a task, so one rejected entry retries on its own instead of failing the batch, and the ten-minute timeout covers an ERP that is slow to answer. Concurrency is capped in the definition, failures go to the team that owns them, and the whole thing is a file you review in a pull request. The [Blueprints library](/blueprints) has ready-made flows for many of the same integrations.

## Kestra Cloud, Open Source or Enterprise

Pipedream teams are used to a platform someone else runs, and an outage is a bad time to start operating new infrastructure. That is why we recommend Kestra Cloud for most Pipedream migrations; the self-hosted editions are there for teams that want them.

| Option | Who runs it | Best for |
|---|---|---|
| [Kestra Cloud](/cloud) (recommended) | Kestra: provisioning, scaling, upgrades and security | Teams coming from Pipedream's hosted model who want to spend the migration on workflows, not servers |
| [Kestra Open Source](/docs/installation/docker-compose) | You, on Docker, Kubernetes or a VM, under Apache 2.0 | Teams that want full control and already run their own infrastructure |
| [Kestra Enterprise](/enterprise) | You, on your infrastructure, with Kestra support | Organizations that need SSO, RBAC, tenants, audit logs, unit tests or air-gapped deployment |

The flows are the same YAML in all three, so starting on Kestra Cloud does not lock you in: the same Git repository can move to a self-hosted edition later.

## A team that consolidated its integrations on Kestra

[Víssimo Group](/stories/vissimo-group), the company behind Brazil's Evino and Grand Cru wine brands, ran its commerce integrations on an iPaaS and its BI pipelines on AWS Lambdas, with retries, timeouts and reprocessing hand-coded into each integration. It evaluated n8n, Temporal, Prefect, Airflow and Kestra, and consolidated both layers onto Kestra Open Source. Integration costs dropped by 90% and BI costs by 40%, it runs around 600 workflows in production, and Black Friday 2025 was its first without a major incident. Retries, timeouts and concurrency limits now live in the flow definitions instead of in each engineer's code.

## Where to start

1. Export every project before April 30, 2027, and note [what Pipedream's export leaves out](/resources/infrastructure/pipedream-shutdown).
2. [Request Kestra Cloud access](/cloud) for a managed setup like the one you had on Pipedream, or start Kestra Open Source with [Docker Compose](/docs/installation/docker-compose) if you prefer to self-host. The free courses on [Kestra Academy](https://academy.kestra.io/) cover the basics.
3. Rebuild two or three real workflows first: one webhook-triggered, one scheduled, and the most complex one you have. That shows quickly whether the platform fits your estate.
4. When you are ready to move everything, the [Pipedream migration guide](/resources/migration/pipedream) covers the export, the concept mapping and the cutover. [Talk to us](/demo) if you want help with the conversion.
