---
title: "Respond to a Prometheus Alert with a Kestra Case and Runbook"
h1: Respond to a Prometheus Alert with a Case and a Runbook
sidebarTitle: Respond to Prometheus Alerts
icon: /src/contents/docs/icons/admin.svg
stage: Intermediate
topics:
  - Integrations
  - DevOps
editions: ["EE", "Cloud"]
description: Start a Kestra flow when a Prometheus query finds a service down, open one Case for the whole outage instead of one per alert, and run the runbook only once.
---

Start a flow when Prometheus finds a service down, open one Case for the whole outage, and run the runbook once.

The flow in this guide watches the `orders-api` service. While Prometheus reports it down, the trigger starts an execution at every check. The first execution opens a Case and calls the runbook. The executions after it attach to the same Case, so the team sees one incident with its full history instead of a new alert every 30 seconds.

## Prerequisites

- Cases, available in the Enterprise Edition.
- A Prometheus server that your workers can reach and that scrapes the service. The example uses `http://prometheus:9090` and a scrape job named `orders-api`.
- The `CreateCase` task calls the Kestra API. It connects with the authentication configured for SDK tasks by default. If `kestra.url` isn't reachable from your workers, or no SDK authentication is configured, set the task's `kestraUrl` and `auth` properties, as described in [Connection properties for API-based tasks](../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#connection-properties-for-api-based-tasks).
- A runbook endpoint to call. The example posts to `http://runbooks:8080/orders-api/restart`. Replace it with your own automation, or with one of the tasks in [Use your own tools](#use-your-own-tools).

## Create the responder flow

```yaml
id: respond_service_down
namespace: company.ops

concurrency:
  limit: 1

triggers:
  - id: service_down
    type: io.kestra.plugin.prometheus.Trigger
    url: http://prometheus:9090
    query: up{job="orders-api"} == 0
    interval: PT30S
    fetchType: FETCH

tasks:
  - id: open_case
    type: io.kestra.plugin.kestra.ee.cases.CreateCase
    title: "orders-api is down"
    severity: HIGH
    caseDescription: "Prometheus reports `up == 0` for the orders-api instances {{ trigger.metrics | jq('[.[].labels.instance]') | first | join(', ') }}."
    linkMatchingExecutions: true
    deduplicationKey: "service-down.orders-api"

  - id: run_runbook
    runIf: "{{ outputs.open_case.created }}"
    type: io.kestra.plugin.core.http.Request
    method: POST
    uri: http://runbooks:8080/orders-api/restart
    contentType: application/json
    body: "{{ {'instances': trigger.metrics | jq('[.[].labels.instance]') | first, 'case': outputs.open_case.url} | toJson }}"

  - id: log
    type: io.kestra.plugin.core.log.Log
    message: "{{ outputs.open_case.created ? 'Opened' : 'Linked this alert to' }} case {{ outputs.open_case.url }}"
```

How it works:

- **The trigger** runs the PromQL query every 30 seconds and starts an execution whenever the query returns data. `up` is `0` for a target that Prometheus can't scrape, so the query returns one series per instance that is down. With `fetchType: FETCH`, the series are available as `trigger.metrics`, each with its `labels`.
- **`CreateCase`** with `linkMatchingExecutions: true` looks for an open Case with the same `deduplicationKey`. The first execution creates it, and later executions attach to it. Its `created` output tells the two apart.
- **`runIf`** runs the runbook only when the Case was just created, so a long outage doesn't restart the service every 30 seconds. The request sends the instances that are down and the link to the Case.
- **`concurrency`** runs one execution at a time, so two checks close together can't both create a Case.

## Test it

Stop the service, or one instance of it. Within a minute:

- The first execution logs `Opened case …` and calls the runbook endpoint with a body such as `{"instances":["orders-api-1:9090"],"case":"…/cases/…"}`.
- Each later execution logs `Linked this alert to case …` and skips `run_runbook`.

The Case shows every execution of the outage under **Linked executions**:

![The orders-api is down Case, with severity High, the instance that is down in the description, and three linked executions of respond_service_down](./ir-service-down-case.png)

When the service is back, `up` returns to `1`, the query returns no data, and the trigger stops starting executions. Resolve the Case once you've confirmed the fix. A later outage opens a new Case, because `CreateCase` only attaches to Cases that aren't resolved or cancelled.

## Use your own tools

The responder doesn't depend on Prometheus. Swap the trigger and the runbook step for the tools you use, and keep `CreateCase` with its deduplication key.

**Start the flow from another monitoring tool.** Each of these triggers starts an execution and passes the alerting items in its trigger outputs:

```yaml
# Datadog: monitors that change to an alerting state
- id: datadog_alert
  type: io.kestra.plugin.datadog.monitors.StateChange
  apiKey: "{{ secret('DATADOG_API_KEY') }}"
  appKey: "{{ secret('DATADOG_APP_KEY') }}"
  monitorTags:
    - "service:orders-api"
  states:
    - ALERT
  interval: PT1M

# Zabbix (EE): new problems on a host group
- id: zabbix_problem
  type: io.kestra.plugin.ee.zabbix.problem.Trigger
  url: https://zabbix.example.com
  apiToken: "{{ secret('ZABBIX_API_TOKEN') }}"
  hostGroups:
    - Orders API
  interval: PT1M

# Grafana Loki: new log lines that match a query
- id: loki_errors
  type: io.kestra.plugin.grafana.loki.Trigger
  url: http://loki:3100
  query: '{app="orders-api"} |= "connection refused"'
  interval: PT1M
```

With Prometheus Alertmanager, you can also route alerts to a [Webhook trigger](../../05.workflow-components/07.triggers/03.webhook-trigger/index.md) instead of polling. See [Trigger a flow on a Prometheus alert](../../15.how-to-guides/prometheus-alert-trigger/index.md).

**Run the runbook where your service lives.** Replace the HTTP request with the task that restarts or scales the service, for example a Kubernetes, Ansible, or SSH task, or a [subflow](../../05.workflow-components/10.subflows/index.md) that holds your runbook. Add an [`Approval`](../../05.workflow-components/23.approvals/index.md) task before it when a person should confirm a disruptive step.

**Open a ticket and page on-call.** Add a [ServiceNow](/plugins/plugin-servicenow) or [Jira](/plugins/plugin-jira) task with the same `runIf`, and record the ticket on the Case with `SetTicket`. To page on-call, see [Open a Case and page on-call when a flow fails](../02.page-on-flow-failures/index.md), which uses the same deduplication pattern and shows `SetTicket`.

## Next steps

- [Find and contain the blast radius with Assets](../03.blast-radius-with-assets/index.md): find which tables and flows the outage affects.
- [Cases](../../07.enterprise/02.governance/cases/index.md): assign the Case, set its SLA, and link the ticket.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092) with plugin-prometheus 1.4.4 and prom/prometheus:latest scraping a stand-in target: stopping the target produced one execution every 30 s; the first opened the Case and called the runbook (body verified on an echo server), the next ones linked to the same Case and skipped run_runbook; restarting the target stopped the executions. The test injected kestraUrl and auth for CreateCase through a test-only Policy because the instance's kestra.url was a host port. The screenshot's instance name is masked. Datadog, Zabbix, and Loki trigger snippets are from the plugin sources and examples. -->
