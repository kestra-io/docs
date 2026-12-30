---
title: "OpenTelemetry for Kestra: Traces, Metrics, and Logs"
h1: Collect traces, metrics, and logs with OpenTelemetry
sidebarTitle: OpenTelemetry
icon: /src/contents/docs/icons/admin.svg
editions: ["OSS", "EE"]
description: Implement observability in Kestra with OpenTelemetry to export traces, metrics, and logs to your preferred monitoring tools.
---

**Observability** refers to understanding a system's internal state by analyzing its outputs. In software, this means examining telemetry data (traces, metrics, and logs) to gain insights into system behavior.

**OpenTelemetry** is a vendor-neutral, tool-agnostic framework and toolkit for creating and managing telemetry data.

OpenTelemetry defines three different kinds of telemetry data:
- **Traces** provide a high-level view of what happens when a request is made to an application. A trace can contain multiple [spans](https://opentelemetry.io/docs/concepts/signals/traces/#spans).
- **Metrics** are measurements of a service captured at runtime.
- **Logs** are timestamped text records, either structured (recommended) or unstructured, with optional metadata.

Kestra supports all three kinds of telemetry data via OpenTelemetry-compatible exporters. For more details, see the [OpenTelemetry official documentation](https://opentelemetry.io/docs/).

## Traces

Distributed traces are enabled in the [Observability and Networking configuration](../../configuration/03.observability-and-networking/index.md) file:

```yaml
micronaut:
  otel:
    enabled: true
kestra:
  traces:
    root: DEFAULT  # Enable traces inside Kestra flow executions
otel:
  traces:
    exporter: otlp # Only otlp is supported for now
  exporter:
    otlp:
      endpoint: http://localhost:4317 # Replace with the address of your own collector
```

When enabled, Kestra instruments:
- All calls to its API
- All flow executions (one span per task execution, plus one span for each execution message processed by the Executor)
- External HTTP calls made by the HTTP tasks (including tasks that use the Kestra HTTP client)

### Trace correlation
Kestra propagates the trace context so that traces are correlated:
- The API call trace correlates with the execution it creates.
- Flow execution traces correlate with parent flows when the `Subflow` or `Loop` task is used.
- External HTTP calls include the standard propagation header for downstream correlation.

### Propagate trace context to scripts

Scripts run in isolated containers, so OTel spans they generate start a new root trace by default. Pass `{{ trace.parent }}` as the `TRACEPARENT` environment variable to parent those spans under the Kestra task span.

`{{ trace.parent }}` holds the W3C [traceparent](https://www.w3.org/TR/trace-context/) header; it is empty when tracing is disabled.

```yaml
id: traced_script
namespace: company.team

tasks:
  - id: run_python
    type: io.kestra.plugin.scripts.python.Script
    env:
      TRACEPARENT: "{{ trace.parent }}"
    script: |
      from opentelemetry.propagate import extract
      from opentelemetry.sdk.trace import TracerProvider
      import os

      ctx = extract({"traceparent": os.environ.get("TRACEPARENT", "")})
      tracer = TracerProvider().get_tracer(__name__)

      with tracer.start_as_current_span("my-span", context=ctx):
          pass  # spans here appear as children of the Kestra task span
```

`TRACEPARENT` is recognized by all major OTel SDKs and works the same way for Node.js, Bash, and any other script type. The variable is also usable in HTTP task headers and any other [expression-capable property](../../expressions/01.context/index.mdx#default-execution-context-variables).

### Spans from monitored task runners

When a task runner runs its command under [kotlp](https://github.com/kestra-io/kotlp), with `monitoring.enabled: true`, Kestra gives kotlp the trace context of the Worker task span in `TRACEPARENT`, and exports the spans kotlp reports along with its own spans:

- kotlp's own span for the command.
- The spans the command exports to kotlp's embedded OTLP receiver.

Each forwarded span keeps its name, kind, timestamps, attributes, events, links, and status, and becomes a child of the Worker task span, or of its own parent when kotlp reported that parent. A span whose parent is unknown is attached to the Worker task span, and the task logs a warning. Kestra sets `kestra.namespace`, `kestra.flowId`, `kestra.executionId`, `kestra.tenantId`, and `kestra.taskId` on each span last, so the command can't change them. Nothing is forwarded when OpenTelemetry is disabled with `micronaut.otel.enabled: false`.

These task runners support monitoring: [Kubernetes](../../task-runners/04.types/03.kubernetes-task-runner/index.md), [AWS Batch](../../task-runners/04.types/04.aws-batch-task-runner/index.md), [AWS EC2](../../task-runners/04.types/05.aws-ec2-task-runner/index.md), [AWS Lambda MicroVM](../../task-runners/04.types/06.aws-lambdamicrovm-task-runner/index.md), [Azure Batch](../../task-runners/04.types/07.azure-batch-task-runner/index.md), [Azure Virtual Machine](../../task-runners/04.types/08.azure-virtualmachine-task-runner/index.md), [Google Batch](../../task-runners/04.types/09.google-batch-task-runner/index.md), [Google Cloud Run](../../task-runners/04.types/11.google-cloudrun-task-runner/index.md), and [Huawei CCI](../../task-runners/04.types/12.huawei-cci-task-runner/index.md).

<!-- TODO(runtime test): kotlp span forwarding (kestra#18107, PR kestra#23377, develop only) from source: SpanForwarder, CommandsWrapper TRACEPARENT, AbstractWorkerJobProcessor. Check in Jaeger with a Kubernetes or AWS Batch runner and monitoring.enabled on a develop image. -->

### Example: Jaeger with Docker Compose

Enable [Jaeger](https://www.jaegertracing.io), an OpenTelemetry-compatible tracing platform, with Kestra in a Docker Compose configuration file:

```yaml
services:
  # Postgres is included here as a dependency for Kestra during local testing
  postgres:
    image: postgres:14.13
    environment:
      POSTGRES_DB: kestra_unit
      POSTGRES_USER: kestra
      POSTGRES_PASSWORD: k3str4
    ports:
      - 5432:5432
    restart: on-failure

  jaeger-all-in-one:
    image: jaegertracing/all-in-one:latest
    ports:
      - "16686:16686"  # Jaeger UI
      - "14268:14268"  # OpenTracing (optional)
      - "4317:4317"    # OTLP gRPC receiver
      - "4318:4318"    # OTLP HTTP receiver
      - "14250:14250"  # External otel-collector (optional)
    environment:
      - COLLECTOR_OTLP_ENABLED=true
    restart: on-failure
```

The following screenshot shows three correlated traces:

- One created from the API call that creates the execution
- One created from an execution of a flow named `opentelemetry_parent` which has spans for tasks including a `Subflow`
- One created from the `opentelemetry_basic` flow execution

![Example of correlated traces in Jaeger](./opentelemetry_traces.png)

### Disabling traces

To disable traces for flows while keeping API traces:

```yaml
kestra:
  traces:
    root: DISABLED
```

You can also disable traces per component (experimental). For example, to disable only Executor spans:

```yaml
kestra:
  traces:
    root: DEFAULT
    categories:
      io.kestra.executor.DefaultExecutor: DISABLED
```

#### Supported categories

| Category                               | Description                                       |
|----------------------------------------|---------------------------------------------------|
| `io.kestra.executor.DefaultExecutor`   | Spans for each message in the execution queue     |
| `io.kestra.core.runners.Worker`        | Spans for each runnable task execution            |
| `io.kestra.plugin.core.flow.Subflow`   | Spans for each `Subflow` task execution           |
| `io.kestra.plugin.core.flow.Loop` | Spans for each `Loop` sub-execution     |

### Span attributes

<!-- TODO(runtime test): HTTP request span attributes verified from kestra develop RouteSpanAttributesExtractor (kestra#23378); check a traced API request on a develop image built after 2026-12-17, then remove this marker. -->
Kestra attaches `kestra.*` attributes to spans. The attributes available depend on the span type.

| Attribute | Worker task spans | Executor spans | Subflow / Loop spans | HTTP request spans |
|---|---|---|---|---|
| `kestra.source` | ✓ | ✓ | ✓ | — |
| `kestra.namespace` | ✓ | ✓ | ✓ | From the path |
| `kestra.flowId` | ✓ | ✓ | ✓ | From the path |
| `kestra.executionId` | ✓ | ✓ | ✓ | From the path |
| `kestra.tenantId` | When set | When set | When set | From the path |
| `kestra.taskId` | ✓ | — | — | — |
| `kestra.uid` | ✓ | — | — | — |
| `kestra.state` | ✓ | ✓ | — | — |
| `kestra.taskRunId` | — | — | — | From the path |
| `kestra.id` | — | — | — | From the path |

- **Worker task spans** are emitted by `io.kestra.core.runners.Worker` for each runnable task execution. `kestra.taskId` is the task's YAML-defined `id` (for example, `send-alert` or `transform-data`), making spans from multiple tasks of the same type distinguishable without additional API lookups. `kestra.uid` is the task run UID. `kestra.state` is the final state of the task run, such as `SUCCESS` or `FAILED`.
- **Executor spans** are emitted by `io.kestra.executor.DefaultExecutor` for execution-level orchestration messages. No single task is in scope at this level, so `kestra.taskId` and `kestra.uid` are not set. `kestra.state` is the execution state when the Executor received the message, not the state the message produced. The first Executor span of an execution carries `CREATED`, and the terminal state, such as `SUCCESS` or `FAILED`, appears on the last Executor spans.
- **Subflow / Loop spans** are emitted by `io.kestra.plugin.core.flow.Subflow` and `io.kestra.plugin.core.flow.Loop` for child execution boundaries. These spans carry execution-level attributes only; `kestra.taskId`, `kestra.uid`, and `kestra.state` are not set.
- **HTTP request spans** are the spans of requests to the Kestra API. Kestra adds the attributes whose values appear in the request path: the tenant, namespace, flow ID, execution ID, task run ID, and the path's `id`. `kestra.flowId` is set only on routes with a `flowId` path variable. On flow routes, such as `/api/v1/{tenant}/flows/{namespace}/{id}`, the flow ID is in `kestra.id`; on other routes, `kestra.id` holds the ID of that route's resource. Kestra adds them only when the request completes without an error and isn't rejected with a 401, 403, or 404 status, so a request can't tag its span with a tenant or execution it can't access.

An execution can have more than one Executor span with its terminal state, and a restarted execution reaches a terminal state again under the same `kestra.executionId`. Sampling, exporter queues, and disabled trace categories can also drop spans. Use `kestra.state` to filter and inspect traces, not to count executions.

## Metrics

To send metrics to an OpenTelemetry-compatible collector, add the following parameters to your [Observability and Networking configuration](../../configuration/03.observability-and-networking/index.md) file:

```yaml
micronaut:
  metrics:
    export:
      otlp:
        enabled: true
        url: http://localhost:4318/v1/metrics # Replace with your collector URL
```

For example, an OpenTelemetry Collector can be configured to forward metrics to Prometheus:

```yaml
receivers:
  otlp:
    protocols:
      http:
        endpoint: 0.0.0.0:4318

exporters:
  prometheus:
    endpoint: "0.0.0.0:9464"
```

## Logs

To send logs to an OpenTelemetry-compatible collector, use the [LogShipper](../../07.enterprise/02.governance/logshipper/index.md) with the built-in OpenTelemetry log exporter.

:::alert{type="warning"}
LogShipper is only available in the Kestra **Enterprise Edition**.
:::

The following flow sends logs from all flows to a collector daily:

```yaml
id: log_shipper
namespace: company.team

triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"

tasks:
  - id: log_export
    type: io.kestra.plugin.ee.core.log.LogShipper
    logExporters:
      - id: OTLPLogExporter
        type: io.kestra.plugin.ee.opentelemetry.LogExporter
        otlpEndpoint: http://localhost:4318/v1/logs # Replace with your collector URL
```
