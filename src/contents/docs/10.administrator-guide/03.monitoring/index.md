---
title: "Kestra Monitoring: Prometheus, Alerts, and Health Checks"
h1: Set up alerts and monitor your Kestra instance in production
description: Monitor and alert on Kestra health. Best practices for setting up Prometheus metrics, health checks, and failure notifications for your instance.
sidebarTitle: Alerting & Monitoring
icon: /src/contents/docs/icons/admin.svg
---

Set up failure alerting and Prometheus-based monitoring for your Kestra instance.

Failure alerts are essential. When a production workflow fails, you should be notified immediately. To implement failure alerting, you can use Kestra’s built-in notification tasks, such as:

- [Slack](/plugins/plugin-slack)
- [Microsoft Teams](/plugins/plugin-microsoft365)
- [Email](/plugins/plugin-email)


Technically, you can add custom failure alerts to each flow separately using the `errors` tasks:

```yaml
id: onFailureAlert
namespace: company.team

tasks:
  - id: fail
    type: io.kestra.plugin.core.execution.Fail

errors:
  - id: slack
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK') }}"
    messageText: "Failure alert for flow `{{ flow.namespace }}.{{ flow.id }}` with ID `{{ execution.id }}`. Here is a bit more context about why the execution failed: `{{ errorLogs() }}`"
```

However, this can lead to boilerplate code when this `errors` configuration is duplicated across multiple flows.

For centralized namespace-level alerting, create a dedicated monitoring workflow with a notification task and a Flow trigger. Below is an example workflow that automatically sends a Slack alert as soon as any flow in a namespace `company.analytics` fails or finishes with warnings.

```yaml
id: failureAlertToSlack
namespace: company.monitoring

tasks:
  - id: send
    type: io.kestra.plugin.slack.notifications.SlackExecution
    url: "{{ secret('SLACK_WEBHOOK') }}"
    channel: "#general"
    executionId: "{{trigger.executionId}}"

triggers:
  - id: listen
    type: io.kestra.plugin.core.trigger.Flow
    dependsOn:
      - states: [FAILED, WARNING]
        when: "{{ flow.namespace | startsWith('company.analytics') }}"
```

Adding this single flow will ensure that you receive a Slack alert on any flow failure in the `company.analytics` namespace. Here is an example alert notification:

![alert notification](../../03.tutorial/06.errors/alert-notification.png)

:::alert{type="info"}
To alert on failures across multiple namespaces or specific flows, use `mode: ANY` with multiple `dependsOn` entries. The trigger fires when any entry is satisfied:
```yaml
id: alert
namespace: company.system

tasks:
  - id: send
    type: io.kestra.plugin.slack.notifications.SlackExecution
    url: "{{ secret('SLACK_WEBHOOK') }}"
    channel: "#general"
    executionId: "{{trigger.executionId}}"

triggers:
  - id: listen
    type: io.kestra.plugin.core.trigger.Flow
    mode: ANY
    dependsOn:
      - states: [FAILED, WARNING]
        when: "{{ flow.namespace | startsWith('company.product') }}"
      - flowId: cleanup
        namespace: company.system
        states: [FAILED, WARNING]
```
:::

The example above fires when either any `company.product` flow fails or the specific `cleanup` flow in `company.system` fails. `mode: ANY` means the trigger fires as soon as one entry is satisfied — you do not need to combine everything into a single expression.

## Monitoring

Kestra exposes a monitoring endpoint on port 8081 by default. You can change this port using the `endpoints.all.port` property in the [Observability and Networking configuration](../../configuration/03.observability-and-networking/index.md).

This monitoring endpoint provides invaluable information for troubleshooting and monitoring, including Prometheus metrics and several Kestra's internal routes. For instance, the `/health` endpoint exposed by default on port 8081 (e.g., http://localhost:8081/health) generates a similar response as shown below as long as your Kestra instance is healthy:

```json
{
  "name": "kestra",
  "status": "UP",
  "details": {
    "jdbc": {
      "name": "kestra",
      "status": "UP",
      "details": {
        "jdbc:postgresql://postgres:5432/kestra": {
          "name": "kestra",
          "status": "UP",
          "details": {
            "database": "PostgreSQL",
            "version": "15.3 (Debian 15.3-1.pgdg110+1)"
          }
        }
      }
    },
    "compositeDiscoveryClient()": {
      "name": "kestra",
      "status": "UP",
      "details": {
        "services": {

        }
      }
    },
    "service": {
      "name": "kestra",
      "status": "UP"
    },
    "diskSpace": {
      "name": "kestra",
      "status": "UP",
      "details": {
        "total": 204403494912,
        "free": 13187035136,
        "threshold": 10485760
      }
    }
  }
}
```

## Prometheus

Kestra exposes [Prometheus](https://prometheus.io/) metrics on the endpoint `/prometheus`. This endpoint is compatible with Prometheus and can be scraped by any Prometheus-based monitoring system.

For more details about Prometheus setup, refer to the [Monitoring with Grafana & Prometheus](../../15.how-to-guides/monitoring/index.md) article.

:::alert{type="info"}
For a complete list of available metrics, refer to the [Prometheus metrics page](../prometheus-metrics/index.md).
:::

### Kestra's metrics

Use Kestra's internal metrics to configure custom alerts. Each metric exposes time-series data tagged by at least `namespace` and `flow_id`, with additional tags depending on the task type.

Kestra metrics use the prefix `kestra`. This prefix can be changed using the `kestra.metrics.prefix` property in the [Observability and Networking configuration](../../configuration/03.observability-and-networking/index.md).

Each task type can expose custom metrics that will be also exposed on Prometheus.

#### Worker

All Worker metrics except `worker.killed.count` are tagged with `worker_group`. Task run metrics are also tagged with `attempt_count`, the number of the attempt being run, starting at `1`, so you can tell the first attempt of a task from its retries. These are `worker.tasks.running.count`, `worker.queued.duration`, `worker.started.count`, `worker.task.duration`, `worker.ended.count`, `worker.ended.duration`, and `worker.timeout.count`.

|Metrics|Type|Description|
|-|-|-|
|worker.job.thread|`GAUGE`|Number of Worker threads|
|worker.max.concurrency|`GAUGE`|Maximum number of jobs the Worker can hold: running threads plus jobs waiting in its buffer|
|worker.running.count|`GAUGE`|Number of tasks currently running in the Worker|
|worker.tasks.running.count|`GAUGE`|Number of tasks currently running, also tagged with `task_type`, `namespace_id`, `flow_id`, and `tenant_id`|
|worker.pending.count|`GAUGE`|Number of tasks waiting for a free Worker thread|
|worker.abandoned.count|`GAUGE`|Number of jobs past their deadline that still hold a Worker thread|
|worker.queued.duration|`TIMER`|Time a task waited inside the Worker before running|
|worker.started.count|`COUNTER`|Count of tasks started|
|worker.ended.count|`COUNTER`|Count of tasks completed|
|worker.task.duration|`TIMER`|Time the Worker spent processing a task attempt, from the moment it picked the task up, without the time the task waited in a queue. For a `WorkingDirectory` task, it includes the tasks inside it.|
|worker.ended.duration|`TIMER`|Duration of completed task runs, computed from their state history: it starts when the task run is created, so it includes queue time and earlier attempts|
|worker.timeout.count|`COUNTER`|Count of tasks and polling trigger evaluations that timed out|
|worker.killed.count|`COUNTER`|Count of execution kill events received|
|worker.trigger.started.count|`COUNTER`|Count of trigger evaluations started|
|worker.trigger.ended.count|`COUNTER`|Count of trigger evaluations completed|
|worker.trigger.error.count|`COUNTER`|Count of trigger evaluations that failed|
|worker.stream.reconnect.count|`COUNTER`|Count of new job streams opened to the Worker Controller after the previous one was lost, also tagged with `reason` (`stream_error`, `stream_completed`, or `sync_unacknowledged`)|
|worker.trigger.execution.count|`COUNTER`|Count of triggers evaluated|
|worker.trigger.duration|`TIMER`|Duration of trigger evaluations|
|worker.trigger.running.count|`GAUGE`|Number of triggers currently evaluating|
|worker.queue.size|`GAUGE`|Number of items in an internal Worker buffer, tagged by buffer `name` (for example `workerjob`)|
|worker.queue.remaining.capacity|`GAUGE`|Remaining capacity of an internal Worker buffer, tagged by buffer `name`|
|worker.queue.enqueued|`COUNTER`|Count of items added to an internal Worker buffer|
|worker.queue.dequeued|`COUNTER`|Count of items taken from an internal Worker buffer|

Before 2.0.10, Kestra didn't export the per-flow count of running tasks. In 1.x, it was part of `worker.running.count`. If a dashboard or alert filters `worker.running.count` by flow, namespace, or task type, query `worker.tasks.running.count` instead.

:::alert{type="info"}
The `worker.job.thread`, `worker.max.concurrency`, `worker.running.count`, and `worker.pending.count` metrics are intended for autoscaling [worker servers](../../08.architecture/02.server-components/index.md#worker).
:::

#### Executor

|Metrics|Type|Description|
|-|-|-|
|executor.execution.started.count|`COUNTER`|Count of executions started|
|executor.execution.end.count|`COUNTER`|Count of executions completed|
|executor.execution.duration|`TIMER`|Duration of executions completed|
|executor.execution.message.process|`TIMER`|Duration of processing a single execution message|
|executor.execution.queued.count|`COUNTER`|Count of executions queued by a [concurrency limit](../../05.workflow-components/14.concurrency/index.md)|
|executor.execution.popped.count|`COUNTER`|Count of queued executions released from the queue|
|executor.execution.delay.created.count|`COUNTER`|Count of delays created for retries, pauses, and `LoopUntil` waits|
|executor.execution.delay.ended.count|`COUNTER`|Count of delays that ended and resumed an execution|
|executor.taskrun.created.count|`COUNTER`|Count of task runs created|
|executor.taskrun.ended.count|`COUNTER`|Count of task runs completed|
|executor.taskrun.ended.duration|`TIMER`|Duration of task runs completed|
|executor.flowable.execution.count|`COUNTER`|Count of flowable tasks executed|
|executor.killed.count|`COUNTER`|Count of kill requests received, tagged by `execution_killed_type`|
|executor.sla.expired.count|`COUNTER`|Count of `MAX_DURATION` [SLAs](../../05.workflow-components/18.sla/index.md) that expired|
|executor.sla.violation.count|`COUNTER`|Count of SLA violations of any type|
|executor.quota.exceeded.total|`COUNTER`|Count of exceeded [quotas](../../05.workflow-components/21.quotas/index.md) (Enterprise Edition)|
|executor.worker.job.resubmit.count|`COUNTER`|Count of worker jobs resubmitted after a worker stopped responding|
|executor.worker.job.orphan.count|`COUNTER`|Count of running worker jobs reclaimed from a worker that left the cluster|
|executor.processing.flow.trigger.duration|`TIMER`|Duration of evaluating [Flow triggers](../../05.workflow-components/07.triggers/02.flow-trigger/index.md)|
|executor.loop.delay.duration|`TIMER`|Duration of one pass of the delay loop that resumes retries and pauses|
|executor.loop.sla.duration|`TIMER`|Duration of one pass of the SLA monitoring loop|
|executor.thread.count|`GAUGE`|Number of executor threads|

#### Indexer

Indexer metrics are tagged with `type`, the class name of the indexed record. They are emitted by every server that runs an indexer, including the webserver and standalone servers, which embed one by default.

|Metrics|Type|Description|
|-|-|-|
|indexer.request.count|`COUNTER`|Count of non-empty batches of records received|
|indexer.request.duration|`TIMER`|Duration of writing a batch of records to the repository|
|indexer.message.in.count|`COUNTER`|Count of records received|
|indexer.message.out.count|`COUNTER`|Count of records stored|

#### Scheduler

|Metrics|Type|Description|
|-|-|-|
|scheduler.loop.count|`COUNTER`|Count of evaluation loops|
|scheduler.evaluate.count|`COUNTER`|Count of triggers evaluated|
|scheduler.evaluation.loop.duration|`TIMER`|Duration of one trigger evaluation loop|
|scheduler.trigger.count|`COUNTER`|Count of executions started by the Scheduler|
|scheduler.trigger.delay.duration|`TIMER`|Delay between a trigger's scheduled date and its evaluation. Backfills are excluded.|
|scheduler.trigger.evaluation.duration|`TIMER`|Duration of evaluating a schedulable trigger, tagged by `trigger_type`|
|scheduler.execution.lock.duration|`TIMER`|Time a trigger stays locked waiting for its execution to end|
|scheduler.execution.missing.duration|`TIMER`|Time a locked trigger waits for an execution that the Executor has not started|
|scheduler.eventloop.thread.max|`GAUGE`|Maximum number of event-loop threads|
|scheduler.assigned.vnodes.count|`GAUGE`|Number of virtual nodes assigned to the Scheduler|
|scheduler.eventloop.tick.duration|`TIMER`|Duration of one event-loop tick, tagged by `thread-id`|
|scheduler.eventloop.event.received.total|`COUNTER`|Count of events received by the event loop, tagged by `thread-id`|
|scheduler.eventloop.event.process.duration|`TIMER`|Duration of processing one event in the event loop, tagged by `thread-id`|

#### Queue

These metrics apply to every queue backend. Unless noted, they are tagged with `queue_name`.

|Metrics|Type|Description|
|-|-|-|
|queue.message.emitted.total|`COUNTER`|Count of messages emitted|
|queue.message.big.total|`COUNTER`|Count of messages over the message protection limit, tagged by `class_name`|
|queue.consume.duration|`TIMER`|Duration of consuming a single message|
|queue.consume.batch.duration|`TIMER`|Duration of consuming a batch of messages|
|queue.subscribers.active|`GAUGE`|Number of active queue subscribers|
|queue.subscribers.paused.total|`COUNTER`|Count of queue subscriber pauses|
|queue.subscribers.resumed.total|`COUNTER`|Count of queue subscriber resumes|
|queue.message.lag|`GAUGE`|Number of worker jobs not yet consumed, tagged by `worker_queue`. Reported by the webserver or standalone server only when `kestra.metric.queue.lag.enabled` is `true`.|

### Other metrics

Kestra also exposes all internal metrics from the following sources:

- [Micronaut](https://micronaut-projects.github.io/micronaut-micrometer/latest/guide/)
- [Kafka](https://kafka.apache.org/documentation/#remote_jmx)
- Thread pools of the application
- JVM

See the [Micronaut documentation](https://micronaut-projects.github.io/micronaut-micrometer/latest/guide/) for more information.

## Grafana and Kibana

You can create a Grafana dashboard backed by Prometheus metrics to monitor the health of your Kestra instance. If you use the Elasticsearch backend (Enterprise Edition), Kibana is another option.

Share your dashboard with [the community](/slack). Below is an example Grafana dashboard you can use as a starting point:

![grafana](./grafana.png)

:::collapse{title="Grafana Dashboard JSON"}
```json
{
  "annotations": {
    "list": [
      {
        "builtIn": 1,
        "datasource": {
          "type": "grafana",
          "uid": "-- Grafana --"
        },
        "enable": true,
        "hide": true,
        "iconColor": "rgba(0, 211, 255, 1)",
        "name": "Annotations & Alerts",
        "type": "dashboard"
      }
    ]
  },
  "editable": true,
  "fiscalYearStartMonth": 0,
  "graphTooltip": 0,
  "id": 1862,
  "links": [],
  "panels": [
    {
      "collapsed": false,
      "gridPos": {
        "h": 1,
        "w": 24,
        "x": 0,
        "y": 0
      },
      "id": 3,
      "panels": [],
      "repeat": "namespace",
      "title": "INSTANCE: $namespace",
      "type": "row"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-blue"
              }
            ]
          },
          "unit": "core"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 3,
        "w": 4,
        "x": 0,
        "y": 1
      },
      "id": 6,
      "options": {
        "colorMode": "background_solid",
        "graphMode": "area",
        "justifyMode": "center",
        "orientation": "auto",
        "percentChangeColorMode": "standard",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showPercentChange": false,
        "textMode": "auto",
        "wideLayout": true
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "sum(kube_pod_container_resource_requests{namespace=\"$namespace\", resource=\"cpu\"})",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "cpu requests",
      "type": "stat"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-blue"
              }
            ]
          },
          "unit": "decbytes"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 3,
        "w": 4,
        "x": 4,
        "y": 1
      },
      "id": 5,
      "options": {
        "colorMode": "background_solid",
        "graphMode": "area",
        "justifyMode": "auto",
        "orientation": "auto",
        "percentChangeColorMode": "standard",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showPercentChange": false,
        "textMode": "auto",
        "wideLayout": true
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "sum(kube_pod_container_resource_requests{namespace=\"$namespace\", resource=\"memory\"})",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "memory requests",
      "type": "stat"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "decimals": 2,
          "mappings": [],
          "max": 1,
          "min": 0,
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-green"
              },
              {
                "color": "light-orange",
                "value": 0.25
              },
              {
                "color": "light-red",
                "value": 0.75
              }
            ]
          },
          "unit": "percentunit"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 8,
        "y": 1
      },
      "id": 4,
      "options": {
        "displayMode": "lcd",
        "legend": {
          "calcs": [],
          "displayMode": "list",
          "placement": "bottom",
          "showLegend": false
        },
        "maxVizHeight": 20,
        "minVizHeight": 20,
        "minVizWidth": 8,
        "namePlacement": "auto",
        "orientation": "horizontal",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showUnfilled": true,
        "sizing": "manual",
        "text": {
          "titleSize": 12,
          "valueSize": 16
        },
        "valueMode": "color"
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "avg(rate(container_cpu_usage_seconds_total{namespace=\"$namespace\", container!=\"\"}[2m])) by (container) / avg(kube_pod_container_resource_requests{namespace=\"$namespace\", resource=\"cpu\"}) by (container)",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "cpu consumptions / usages vs requests",
      "type": "bargauge"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "decimals": 2,
          "mappings": [],
          "max": 1,
          "min": 0,
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-green"
              },
              {
                "color": "light-orange",
                "value": 0.25
              },
              {
                "color": "light-red",
                "value": 0.75
              }
            ]
          },
          "unit": "percentunit"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 16,
        "y": 1
      },
      "id": 12,
      "options": {
        "displayMode": "lcd",
        "legend": {
          "calcs": [],
          "displayMode": "list",
          "placement": "bottom",
          "showLegend": false
        },
        "maxVizHeight": 20,
        "minVizHeight": 20,
        "minVizWidth": 8,
        "namePlacement": "auto",
        "orientation": "horizontal",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showUnfilled": true,
        "sizing": "manual",
        "text": {
          "titleSize": 12,
          "valueSize": 16
        },
        "valueMode": "color"
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "avg(rate(container_cpu_usage_seconds_total{namespace=\"$namespace\", container!=\"\"}[2m])) by (container) / avg(kube_pod_container_resource_limits{namespace=\"$namespace\", resource=\"cpu\"}) by (container)",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "cpu overloads / usages vs limits",
      "type": "bargauge"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-blue"
              }
            ]
          },
          "unit": "currencyEUR"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 3,
        "w": 4,
        "x": 0,
        "y": 4
      },
      "id": 16,
      "options": {
        "colorMode": "background_solid",
        "graphMode": "area",
        "justifyMode": "center",
        "orientation": "auto",
        "percentChangeColorMode": "standard",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showPercentChange": false,
        "textMode": "auto",
        "wideLayout": true
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "monthly_namespace_cost{exported_namespace=\"$namespace\"}",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "monthly cost",
      "type": "stat"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-blue"
              }
            ]
          },
          "unit": "currencyEUR"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 3,
        "w": 4,
        "x": 4,
        "y": 4
      },
      "id": 17,
      "options": {
        "colorMode": "background_solid",
        "graphMode": "area",
        "justifyMode": "center",
        "orientation": "auto",
        "percentChangeColorMode": "standard",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showPercentChange": false,
        "textMode": "auto",
        "wideLayout": true
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "monthly_namespace_slack{exported_namespace=\"$namespace\"}",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "monthly slack",
      "type": "stat"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "custom": {
            "axisPlacement": "auto",
            "fillOpacity": 50,
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineWidth": 0,
            "spanNulls": false
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              },
              {
                "color": "red",
                "value": 1
              }
            ]
          }
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 0,
        "y": 7
      },
      "id": 8,
      "options": {
        "alignValue": "left",
        "legend": {
          "displayMode": "list",
          "placement": "bottom",
          "showLegend": false
        },
        "mergeValues": true,
        "rowHeight": 0.8,
        "showValue": "never",
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "count(kube_pod_container_status_last_terminated_reason{reason=\"OOMKilled\", namespace=\"$namespace\"}) or vector(0)",
          "legendFormat": "OOM Killed",
          "range": true,
          "refId": "OOMKilled"
        },
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "count(ALERTS{alertstate=\"pending\", namespace=\"$namespace\"}) or vector(0)",
          "hide": false,
          "instant": false,
          "legendFormat": "Alerts Pending",
          "range": true,
          "refId": "Alerts Pending"
        },
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "count(ALERTS{alertstate=\"firing\", namespace=\"$namespace\"}) or vector(0)",
          "hide": false,
          "instant": false,
          "legendFormat": "Alerts Firing",
          "range": true,
          "refId": "Alerts Firing"
        },
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "count(avg(container_memory_usage_bytes{namespace=\"$namespace\", container!=\"\"}) by (container) / avg(kube_pod_container_resource_limits{namespace=\"$namespace\", resource=\"memory\"}) by (container) > 0.8) or vector(0)",
          "hide": false,
          "instant": false,
          "legendFormat": "Memory Limits 80%",
          "range": true,
          "refId": "Memory Limits"
        },
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "count(ALERTS{alertname=\"ProbesStatusError\", alertstate=\"firing\", job=\"blackbox-$namespace\"} == 1) or vector(0)",
          "hide": false,
          "instant": false,
          "legendFormat": "Blackbox",
          "range": true,
          "refId": "Blackbox"
        }
      ],
      "title": "sanity checks",
      "type": "state-timeline"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "decimals": 2,
          "mappings": [],
          "max": 1,
          "min": 0,
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              },
              {
                "color": "light-orange",
                "value": 0.25
              },
              {
                "color": "light-red",
                "value": 0.75
              }
            ]
          },
          "unit": "percentunit"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 8,
        "y": 7
      },
      "id": 7,
      "options": {
        "displayMode": "lcd",
        "legend": {
          "calcs": [],
          "displayMode": "list",
          "placement": "bottom",
          "showLegend": false
        },
        "maxVizHeight": 20,
        "minVizHeight": 20,
        "minVizWidth": 8,
        "namePlacement": "auto",
        "orientation": "horizontal",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showUnfilled": true,
        "sizing": "manual",
        "text": {
          "titleSize": 12,
          "valueSize": 16
        },
        "valueMode": "color"
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "avg(container_memory_usage_bytes{namespace=\"$namespace\", container!=\"\"}) by (container) / avg(kube_pod_container_resource_requests{namespace=\"$namespace\", resource=\"memory\"}) by (container)",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "memory consumptions / usages vs requests",
      "type": "bargauge"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "decimals": 2,
          "mappings": [],
          "max": 1,
          "min": 0,
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              },
              {
                "color": "light-orange",
                "value": 0.25
              },
              {
                "color": "light-red",
                "value": 0.75
              }
            ]
          },
          "unit": "percentunit"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 16,
        "y": 7
      },
      "id": 10,
      "options": {
        "displayMode": "lcd",
        "legend": {
          "calcs": [],
          "displayMode": "list",
          "placement": "bottom",
          "showLegend": false
        },
        "maxVizHeight": 20,
        "minVizHeight": 20,
        "minVizWidth": 8,
        "namePlacement": "auto",
        "orientation": "horizontal",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showUnfilled": true,
        "sizing": "manual",
        "text": {
          "titleSize": 12,
          "valueSize": 16
        },
        "valueMode": "color"
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "exemplar": false,
          "expr": "avg(container_memory_usage_bytes{namespace=\"$namespace\", container!=\"\"}) by (container) / avg(kube_pod_container_resource_limits{namespace=\"$namespace\", resource=\"memory\"}) by (container)",
          "instant": true,
          "legendFormat": "{{container}}",
          "range": false,
          "refId": "A"
        }
      ],
      "title": "memory overloads / usages vs limits",
      "type": "bargauge"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisBorderShow": false,
            "axisCenteredZero": false,
            "axisColorMode": "text",
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "barWidthFactor": 0.6,
            "drawStyle": "line",
            "fillOpacity": 10,
            "gradientMode": "none",
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineInterpolation": "smooth",
            "lineWidth": 2,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "auto",
            "spanNulls": false,
            "stacking": {
              "group": "A",
              "mode": "none"
            },
            "thresholdsStyle": {
              "mode": "off"
            }
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              }
            ]
          },
          "unit": "core"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 0,
        "y": 13
      },
      "id": 2,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "table",
          "placement": "right",
          "showLegend": true,
          "width": 200
        },
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "avg(rate(container_cpu_usage_seconds_total{namespace=\"$namespace\", container!=\"\", pod!~\"^app-bootstrap.*\"}[2m])) by (container)",
          "legendFormat": "{{container}}",
          "range": true,
          "refId": "A"
        }
      ],
      "title": "cpu usages",
      "type": "timeseries"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisBorderShow": false,
            "axisCenteredZero": false,
            "axisColorMode": "text",
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "barWidthFactor": 0.6,
            "drawStyle": "line",
            "fillOpacity": 10,
            "gradientMode": "none",
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineInterpolation": "smooth",
            "lineWidth": 2,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "auto",
            "spanNulls": false,
            "stacking": {
              "group": "A",
              "mode": "none"
            },
            "thresholdsStyle": {
              "mode": "off"
            }
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              },
              {
                "color": "red",
                "value": 80
              }
            ]
          },
          "unit": "decbytes"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 8,
        "y": 13
      },
      "id": 1,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "table",
          "placement": "right",
          "showLegend": true,
          "width": 200
        },
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "avg(container_memory_usage_bytes{namespace=\"$namespace\", container!=\"\", container!=\"certresolver\", pod!~\"^app-bootstrap.*\"}) by (namespace, container)",
          "legendFormat": "{{container}}",
          "range": true,
          "refId": "A"
        }
      ],
      "title": "memory usages",
      "type": "timeseries"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisBorderShow": false,
            "axisCenteredZero": false,
            "axisColorMode": "text",
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "barWidthFactor": 0.6,
            "drawStyle": "line",
            "fillOpacity": 10,
            "gradientMode": "none",
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineInterpolation": "smooth",
            "lineWidth": 2,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "auto",
            "spanNulls": false,
            "stacking": {
              "group": "A",
              "mode": "none"
            },
            "thresholdsStyle": {
              "mode": "off"
            }
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              }
            ]
          },
          "unit": "binBps"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 6,
        "w": 8,
        "x": 16,
        "y": 13
      },
      "id": 13,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "table",
          "placement": "right",
          "showLegend": true,
          "width": 200
        },
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "avg by (namespace) (\n    rate(container_network_receive_bytes_total{namespace=\"$namespace\"}[2m])\n  * on (namespace,pod) group_left ()\n    topk by (namespace,pod) (\n      1,\n      max by (namespace,pod) (kube_pod_info{host_network=\"false\"})\n    )\n)",
          "legendFormat": "receive_bytes",
          "range": true,
          "refId": "receive_bytes"
        },
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "avg by (namespace) (\n    rate(container_network_transmit_bytes_total{namespace=\"$namespace\"}[2m])\n  * on (namespace,pod) group_left ()\n    topk by (namespace,pod) (\n      1,\n      max by (namespace,pod) (kube_pod_info{host_network=\"false\"})\n    )\n)",
          "hide": false,
          "instant": false,
          "legendFormat": "transmit_bytes",
          "range": true,
          "refId": "transmit_bytes"
        }
      ],
      "title": "network",
      "type": "timeseries"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisBorderShow": false,
            "axisCenteredZero": false,
            "axisColorMode": "text",
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "barWidthFactor": 0.6,
            "drawStyle": "line",
            "fillOpacity": 10,
            "gradientMode": "none",
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineInterpolation": "linear",
            "lineStyle": {
              "fill": "solid"
            },
            "lineWidth": 2,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "auto",
            "spanNulls": false,
            "stacking": {
              "group": "A",
              "mode": "none"
            },
            "thresholdsStyle": {
              "mode": "off"
            }
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-green"
              }
            ]
          },
          "unit": "none"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 8,
        "w": 12,
        "x": 0,
        "y": 19
      },
      "id": 14,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "table",
          "placement": "right",
          "showLegend": true
        },
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "avg(increase(kestra_worker_ended_duration_seconds_count{namespace=\"$namespace\"}[5m])) by (flow_id) > 0",
          "legendFormat": "{{ flow_id }}",
          "range": true,
          "refId": "indexer_message_in_count"
        }
      ],
      "title": "flows activities",
      "type": "timeseries"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisBorderShow": false,
            "axisCenteredZero": false,
            "axisColorMode": "text",
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "barWidthFactor": 0.6,
            "drawStyle": "line",
            "fillOpacity": 10,
            "gradientMode": "none",
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineInterpolation": "smooth",
            "lineWidth": 2,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "auto",
            "spanNulls": false,
            "stacking": {
              "group": "A",
              "mode": "none"
            },
            "thresholdsStyle": {
              "mode": "off"
            }
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "light-green"
              }
            ]
          },
          "unit": "none"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 8,
        "w": 12,
        "x": 12,
        "y": 19
      },
      "id": 20,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "list",
          "placement": "bottom",
          "showLegend": false
        },
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "sum(kestra_worker_job_running{namespace=\"$namespace\"})",
          "legendFormat": "{{ flow_id }}",
          "range": true,
          "refId": "indexer_message_in_count"
        }
      ],
      "title": "worker jobs running",
      "type": "timeseries"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              }
            ]
          },
          "unit": "decbytes"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 5,
        "w": 4,
        "x": 0,
        "y": 27
      },
      "id": 19,
      "options": {
        "colorMode": "background_solid",
        "graphMode": "area",
        "justifyMode": "center",
        "orientation": "auto",
        "percentChangeColorMode": "standard",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showPercentChange": false,
        "textMode": "auto",
        "wideLayout": true
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "sum(jvm_memory_used_bytes{namespace=\"$namespace\"})",
          "hide": false,
          "instant": false,
          "legendFormat": "__auto",
          "range": true,
          "refId": "A"
        }
      ],
      "title": "jvm memory",
      "type": "stat"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "thresholds"
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              }
            ]
          },
          "unit": "decbytes"
        },
        "overrides": []
      },
      "gridPos": {
        "h": 5,
        "w": 20,
        "x": 4,
        "y": 27
      },
      "id": 18,
      "options": {
        "colorMode": "value",
        "graphMode": "area",
        "justifyMode": "auto",
        "orientation": "auto",
        "percentChangeColorMode": "standard",
        "reduceOptions": {
          "calcs": [
            "lastNotNull"
          ],
          "fields": "",
          "values": false
        },
        "showPercentChange": false,
        "textMode": "auto",
        "wideLayout": true
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "datasource": {
            "type": "prometheus",
            "uid": "${datasource}"
          },
          "editorMode": "code",
          "expr": "avg(jvm_memory_used_bytes{namespace=\"$namespace\"}) by (id)",
          "hide": false,
          "instant": false,
          "legendFormat": "__auto",
          "range": true,
          "refId": "A"
        }
      ],
      "title": "jvm memory used",
      "type": "stat"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisBorderShow": false,
            "axisCenteredZero": false,
            "axisColorMode": "text",
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "barWidthFactor": 0.6,
            "drawStyle": "line",
            "fillOpacity": 0,
            "gradientMode": "none",
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineInterpolation": "linear",
            "lineWidth": 1,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "auto",
            "spanNulls": false,
            "stacking": {
              "group": "A",
              "mode": "none"
            },
            "thresholdsStyle": {
              "mode": "off"
            }
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              },
              {
                "color": "red",
                "value": 80
              }
            ]
          }
        },
        "overrides": []
      },
      "gridPos": {
        "h": 9,
        "w": 12,
        "x": 0,
        "y": 32
      },
      "id": 21,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "table",
          "placement": "right",
          "showLegend": true
        },
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "editorMode": "code",
          "expr": "avg(rate(http_server_requests_seconds_count{namespace=\"$namespace\", uri!~\"(UNMATCHED_URI|REDIRECTION|/health|/prometheus|/health/{selector})\"}[2m])) by (uri)",
          "legendFormat": "__auto",
          "range": true,
          "refId": "A"
        }
      ],
      "title": "http_server_requests_seconds_count",
      "type": "timeseries"
    },
    {
      "datasource": {
        "type": "prometheus",
        "uid": "${datasource}"
      },
      "fieldConfig": {
        "defaults": {
          "color": {
            "mode": "palette-classic"
          },
          "custom": {
            "axisBorderShow": false,
            "axisCenteredZero": false,
            "axisColorMode": "text",
            "axisLabel": "",
            "axisPlacement": "auto",
            "barAlignment": 0,
            "barWidthFactor": 0.6,
            "drawStyle": "line",
            "fillOpacity": 0,
            "gradientMode": "none",
            "hideFrom": {
              "legend": false,
              "tooltip": false,
              "viz": false
            },
            "insertNulls": false,
            "lineInterpolation": "linear",
            "lineWidth": 1,
            "pointSize": 5,
            "scaleDistribution": {
              "type": "linear"
            },
            "showPoints": "auto",
            "spanNulls": false,
            "stacking": {
              "group": "A",
              "mode": "none"
            },
            "thresholdsStyle": {
              "mode": "off"
            }
          },
          "mappings": [],
          "thresholds": {
            "mode": "absolute",
            "steps": [
              {
                "color": "green"
              },
              {
                "color": "red",
                "value": 80
              }
            ]
          }
        },
        "overrides": []
      },
      "gridPos": {
        "h": 9,
        "w": 12,
        "x": 12,
        "y": 32
      },
      "id": 22,
      "options": {
        "legend": {
          "calcs": [],
          "displayMode": "table",
          "placement": "right",
          "showLegend": true
        },
        "tooltip": {
          "hideZeros": false,
          "mode": "single",
          "sort": "none"
        }
      },
      "pluginVersion": "12.0.1",
      "targets": [
        {
          "editorMode": "code",
          "expr": "avg(rate(http_server_requests_seconds_count{namespace=\"$namespace\", uri=~\"(REDIRECTION|UNMATCHED_URI)\"}[2m])) by (uri)",
          "legendFormat": "__auto",
          "range": true,
          "refId": "A"
        }
      ],
      "title": "http_server_requests_seconds_count",
      "type": "timeseries"
    }
  ],
  "preload": false,
  "refresh": "10s",
  "schemaVersion": 41,
  "tags": [],
  "templating": {
    "list": [
      {
        "current": {
          "text": "Prometheus Sample",
          "value": "Prometheus Sample"
        },
        "label": "Datasource",
        "name": "datasource",
        "options": [
          {
            "selected": false,
            "text": "Prometheus Sample 1",
            "value": "Prometheus Sample 1"
          },
          {
            "selected": false,
            "text": "Prometheus Sample 2",
            "value": "Prometheus Sample 2"
          },
          {
            "selected": true,
            "text": "Prometheus Sample",
            "value": "Prometheus Sample"
          }
        ],
        "query": "Prometheus Sample 1,Prometheus Sample 2,Prometheus Sample",
        "type": "custom"
      },
      {
        "current": {
          "text": "kestra",
          "value": "kestra"
        },
        "datasource": {
          "type": "prometheus",
          "uid": "${datasource}"
        },
        "definition": "label_values(kestra_jdbc_query_duration_seconds_count,kestra_instance)",
        "includeAll": false,
        "label": "KestraServer",
        "name": "KestraServer",
        "options": [],
        "query": {
          "qryType": 1,
          "query": "label_values(kestra_jdbc_query_duration_seconds_count,kestra_instance)",
          "refId": "PrometheusVariableQueryEditor-VariableQuery"
        },
        "refresh": 1,
        "regex": "",
        "type": "query"
      },
      {
        "current": {
          "text": "All",
          "value": [
            "$__all"
          ]
        },
        "datasource": {
          "type": "prometheus",
          "uid": "${datasource}"
        },
        "definition": "label_values(kestra_jdbc_query_duration_seconds_count{kestra_instance=\"$KestraServer\"},kestra_cloud_instance_name)",
        "includeAll": true,
        "label": "Instance",
        "multi": true,
        "name": "instance",
        "options": [],
        "query": {
          "qryType": 1,
          "query": "label_values(kestra_jdbc_query_duration_seconds_count{kestra_instance=\"$KestraServer\"},kestra_cloud_instance_name)",
          "refId": "PrometheusVariableQueryEditor-VariableQuery"
        },
        "refresh": 1,
        "regex": "",
        "type": "query"
      },
      {
        "current": {
          "text": "All",
          "value": "$__all"
        },
        "datasource": {
          "type": "prometheus",
          "uid": "${datasource}"
        },
        "definition": "label_values(kestra_jdbc_query_duration_seconds_count{kestra_instance=~\"$KestraServer\", kestra_cloud_instance_name=~\"$instance\"},namespace)",
        "hide": 2,
        "includeAll": true,
        "label": "Namespace",
        "multi": true,
        "name": "namespace",
        "options": [],
        "query": {
          "qryType": 1,
          "query": "label_values(kestra_jdbc_query_duration_seconds_count{kestra_instance=~\"$KestraServer\", kestra_cloud_instance_name=~\"$instance\"},namespace)",
          "refId": "PrometheusVariableQueryEditor-VariableQuery"
        },
        "refresh": 1,
        "regex": "",
        "type": "query"
      }
    ]
  },
  "time": {
    "from": "now-1h",
    "to": "now"
  },
  "timepicker": {},
  "timezone": "UTC",
  "title": "Sample Kestra Dashboard",
  "uid": "sample_dashboard_uid",
  "version": 1
}
```
:::

## Kestra endpoints

Kestra exposes internal endpoints on the management port (8081 by default) to provide status corresponding to the [server type](../../08.architecture/02.server-components/index.md):

* `/worker`: exposes the tasks and triggers currently running on this worker. Available on worker and standalone servers. This endpoint is sensitive by default.
* `/scheduler`: exposes the triggers this scheduler can evaluate now, with their next evaluation date. Available on scheduler and standalone servers. This endpoint is sensitive by default.
* `/version`: returns the Kestra version, revision, build date, and server type.

To open `/worker` or `/scheduler` without authentication, see [Management Endpoint Hardening](../../11.migration-guide/v2.0.0/management-endpoint-hardening/index.md).

## Other Micronaut default endpoints

Since Kestra is based on [Micronaut](https://micronaut.io), the [default Micronaut endpoints](https://docs.micronaut.io/latest/guide/index.html#providedEndpoints) are enabled by default on port 8081:

* `/info` [Info Endpoint](https://docs.micronaut.io/snapshot/guide/index.html#infoEndpoint) with git status information.
* `/health` [Health Endpoint](https://docs.micronaut.io/snapshot/guide/index.html#healthEndpoint) usable as an external heathcheck for the application.
* `/loggers` [Loggers Endpoint](https://docs.micronaut.io/snapshot/guide/index.html#loggersEndpoint) allows changing logger level at runtime.
* `/metrics` [Metrics Endpoint](https://docs.micronaut.io/snapshot/guide/index.html#metricsEndpoint) metrics in JSON format.
* `/env` [Environment Endpoint](https://docs.micronaut.io/snapshot/guide/index.html#environmentEndpoint) to debug configuration files.

You can disable some endpoints following the above Micronaut configuration.

:::alert{type="warning"}
The management port is unauthenticated by default. Do not expose port `8081` outside your internal network. See [Management endpoint access](../../security-hardening/index.md#management-endpoint-access) for hardening guidance.
:::

## Debugging techniques

Here are several debugging techniques administrators can use to investigate issues:

## Enable verbose log
Kestra has some [management endpoints](../03.monitoring/index.md#other-micronaut-default-endpoints) including one that allows changing logging verbosity at run time.

Inside the container (or locally if standalone jar is used), send this command to enable very verbose logging:

```shell
curl -i -X POST -H "Content-Type: application/json" \
  -d '{ "configuredLevel": "TRACE" }' \
  http://localhost:8081/loggers/io.kestra
```

Alternatively, you can change logging levels on configuration files:

```yaml
logger:
  levels:
    io.kestra.core.runners: TRACE
```

## Capture some java dump

Kestra runs on a JRE rather than a JDK, so JVM monitoring tools are not included. Install [Jattach](https://github.com/jattach/jattach#installation) first:

:::alert{type="info"}
Jattach is included in the Kestra image, so there is no need to install it separately. If you're running an older version, continue to follow the steps below.
:::

```shell
curl -L -o jattach https://github.com/jattach/jattach/releases/download/v2.2/jattach
chmod +x jattach
```
- You need to find the pid of the Kestra process, it's usually `1` on docker installation.
- You can get JVM information with `jattach <pid> jcmd VM.info > vminfo`
- You can get a heap history via `jattach <pid> inspectheap > inspectheap`
- You can get a heap dump via `jattach <pid> dumpheap > dumpheap`
- You can get a thread dump via `jattach <pid> threaddump > threaddump`

Alternatively, you can request a thread dump via the `/threaddump` endpoint available on the management port (8081 if not configured otherwise).
