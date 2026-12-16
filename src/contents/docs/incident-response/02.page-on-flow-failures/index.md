---
title: "Open a Case and Page On-Call When a Kestra Flow Fails"
h1: Open a Case and Page On-Call When a Flow Fails or Misses Its SLA
sidebarTitle: Page on Flow Failures
icon: /src/contents/docs/icons/admin.svg
stage: Intermediate
topics:
  - Integrations
  - DevOps
editions: ["EE", "Cloud"]
description: Fail a Kestra flow that misses its SLA, then let a responder flow open one Case per failing flow and page on-call through PagerDuty only for the first failure.
---

Fail a flow that runs too long, then open a Case for it and page on-call once, however many times it fails.

Two flows split the work. `nightly_billing` is the flow you care about: its [SLA](../../05.workflow-components/18.sla/index.md) fails the execution when it runs longer than allowed. `page_on_failure` is a responder: a [Flow trigger](../../05.workflow-components/07.triggers/02.flow-trigger/index.md) starts it whenever a flow in the namespace fails, whatever the cause. Keeping the response in its own flow means you set it up once for every flow in the namespace, instead of adding an `errors` branch to each one.

## Prerequisites

- Cases, available in the Enterprise Edition.
- A PagerDuty service with an Events API v2 integration. Store its routing key as the secret `PAGERDUTY_ROUTING_KEY`, and the events URL, `https://events.pagerduty.com/v2/enqueue`, as `PAGERDUTY_EVENTS_URL`.
- The `CreateCase` task calls the Kestra API. If `kestra.url` isn't reachable from your workers, or no SDK authentication is configured, set its `kestraUrl` and `auth` properties. See [Connection properties for API-based tasks](../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md#connection-properties-for-api-based-tasks).

## Fail the flow when it misses its SLA

A `MAX_DURATION` SLA with `behavior: FAIL` fails the execution once it has run for `duration`, and adds the `sla: missed` label so you can find these executions later. The task sleeps longer than the SLA allows, so the example always misses it:

```yaml
id: nightly_billing
namespace: company.payments

sla:
  - id: max_duration
    type: MAX_DURATION
    duration: PT5S
    behavior: FAIL
    labels:
      sla: missed

tasks:
  - id: export_invoices
    type: io.kestra.plugin.core.flow.Sleep
    duration: PT15S
```

In your own flow, set `duration` to the longest run you can accept, such as `PT2H`.

## Open a Case and page on-call

```yaml
id: page_on_failure
namespace: company.payments

triggers:
  - id: on_failure
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - states: [FAILED]
        namespace: company.payments

tasks:
  - id: open_case
    type: io.kestra.plugin.kestra.ee.cases.CreateCase
    title: "{{ trigger.flowId }} failed"
    caseDescription: "Execution {{ trigger.executionId }} of {{ trigger.namespace }}.{{ trigger.flowId }} failed."
    severity: HIGH
    executionId: "{{ trigger.executionId }}"
    linkMatchingExecutions: true
    deduplicationKey: "{{ trigger.namespace }}.{{ trigger.flowId }}"

  - id: page
    runIf: "{{ outputs.open_case.created }}"
    type: io.kestra.plugin.pagerduty.PagerDutyAlert
    url: "{{ secret('PAGERDUTY_EVENTS_URL') }}"
    payload: |
      {
        "routing_key": "{{ secret('PAGERDUTY_ROUTING_KEY') }}",
        "event_action": "trigger",
        "dedup_key": "{{ trigger.namespace }}.{{ trigger.flowId }}",
        "payload": {
          "summary": "{{ trigger.namespace }}.{{ trigger.flowId }} failed",
          "source": "kestra",
          "severity": "error",
          "custom_details": {
            "execution": "{{ trigger.executionId }}",
            "case": "{{ outputs.open_case.url }}"
          }
        }
      }
```

How it works:

- **The Flow trigger** starts `page_on_failure` each time an execution in `company.payments` ends in `FAILED`, including executions that an SLA failed.
- **`executionId: "{{ trigger.executionId }}"`** links the failed execution to the Case. Without it, `CreateCase` links the responder's own execution.
- **The deduplication key** groups failures by flow. The first failure of `nightly_billing` opens a Case, and later failures attach to it while it's open. A failure of another flow opens its own Case.
- **`runIf`** pages only when the Case was just created, so on-call gets one page per incident. The PagerDuty `dedup_key` also groups the event on the PagerDuty side, and the page links to the Case.

## Test it

Execute `nightly_billing` twice. Each execution fails after five seconds with the `sla: missed` label:

![A failed nightly_billing execution with the sla: missed label and a link to its Case](./ir-sla-missed.png)

Each failure starts `page_on_failure`:

- The first execution opens the Case `nightly_billing failed` and sends one PagerDuty event, with the failed execution and the Case link in `custom_details`.
- The second execution attaches its failed execution to the same Case and skips `page`.

Resolve the Case once the cause is fixed. The next failure opens a new Case and pages again.

## Use your own tools

**Page through another tool.** Replace the `page` task, and keep `runIf` so it still pages once per Case:

```yaml
# Opsgenie
- id: page
  runIf: "{{ outputs.open_case.created }}"
  type: io.kestra.plugin.opsgenie.OpsgenieAlert
  url: "{{ secret('OPSGENIE_REQUEST') }}"
  authorizationToken: "{{ secret('OPSGENIE_GENIEKEY') }}"
  payload: |
    {
      "message": "{{ trigger.namespace }}.{{ trigger.flowId }} failed",
      "alias": "{{ trigger.namespace }}.{{ trigger.flowId }}",
      "description": "Case: {{ outputs.open_case.url }}",
      "priority": "P1"
    }
```

[Squadcast](/plugins/plugin-squadcast), [Zenduty](/plugins/plugin-zenduty), and [Twilio](/plugins/plugin-twilio) also have alert tasks, each with its own properties. Each also has an `…Execution` task, such as `PagerDutyExecution`, that sends a summary of an execution instead of a payload you write.

**Open a ServiceNow incident and link it to the Case.** Create the incident, then record it on the Case with `SetTicket`, so each one links to the other:

```yaml
- id: open_incident
  runIf: "{{ outputs.open_case.created }}"
  type: io.kestra.plugin.servicenow.Post
  domain: acme
  username: "{{ secret('SNOW_USERNAME') }}"
  password: "{{ secret('SNOW_PASSWORD') }}"
  table: incident
  data:
    short_description: "{{ trigger.namespace }}.{{ trigger.flowId }} failed"
    description: "Tracked in Kestra: {{ outputs.open_case.url }}"

- id: link_ticket
  runIf: "{{ outputs.open_case.created }}"
  type: io.kestra.plugin.kestra.ee.cases.SetTicket
  caseId: "{{ outputs.open_case.caseId }}"
  system: ServiceNow
  key: "{{ outputs.open_incident.result.number }}"
  url: "https://acme.service-now.com/nav_to.do?uri=incident.do?sys_id={{ outputs.open_incident.result.sys_id }}"
```

For Jira, use the [Jira](/plugins/plugin-jira) `issues.Create` task in place of `Post`, and set `key` and `url` from its outputs.

**React to slow runs without failing them.** Set the SLA `behavior` to `NONE`: the execution keeps running and only gets the labels. Use `AVG_DURATION` to flag runs that take longer than usual instead of longer than a fixed limit. See [SLA](../../05.workflow-components/18.sla/index.md).

## Next steps

- [Find and contain the blast radius with Assets](../03.blast-radius-with-assets/index.md): find what the failed flow's tables feed, and stop other flows from writing to them.
- [Fail early to prevent incidents](../04.fail-early/index.md): stop a bad run before it writes anything.
- [Configure alerts](../../15.how-to-guides/alerting/index.md): send chat alerts from an `errors` branch or a Flow trigger.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092): two nightly_billing executions failed on the SLA with the sla: missed label; each started page_on_failure; the first opened the Case and sent one PagerDutyAlert (posted to an echo server standing in for PagerDuty, payload verified), the second linked to the same Case and skipped page. The test injected kestraUrl and auth for CreateCase through a test-only Policy. Opsgenie, ServiceNow Post, and SetTicket snippets follow the plugin sources and examples. -->
