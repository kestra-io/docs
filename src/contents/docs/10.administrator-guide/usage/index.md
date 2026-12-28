---
title: "Anonymous Usage Reporting in Kestra: Enable or Disable"
h1: Enable or disable anonymous usage data collection
sidebarTitle: Usage
icon: /src/contents/docs/icons/admin.svg
description: Learn about anonymous usage reporting in Kestra and how to configure or disable data collection.
---

The `kestra.anonymous-usage-report` options control whether Kestra shares anonymous usage data and how frequently.

The `kestra.anonymous-usage-report.enabled` option controls the server-side report — whether to share anonymous data to help improve Kestra.

- `kestra.anonymous-usage-report.enabled`: (default true)
- `kestra.anonymous-usage-report.initial-delay`: (default 5m) how long a server waits before it first checks whether a report is due. A Worker counts it from when it connects to the Worker Controller.
- `kestra.anonymous-usage-report.fixed-delay`: (default 1h) how often Workers check whether a report is due. Workers use the value set on the Worker Controller. The other servers always check every 5 minutes.

Each report has its own schedule, hourly or daily. `initial-delay` and `fixed-delay` only set when Kestra checks whether a report is due.

<!-- TODO(runtime test): verified against kestra releases/v2.1.x source only (cli application.yml sets initial-delay 5m and fixed-delay 1h, ReportableScheduler @Scheduled fixedDelay 5m, WorkerReportableScheduler.init from the controller's DefaultWorkerConfigsProvider, Schedules.hourly/daily on each report). -->

Kestra collects anonymous usage through **two independent streams**, each controlled by its own option:

- `kestra.anonymous-usage-report.enabled`: the **server-side** report (host, plugins, flow, and execution data listed below).
- `kestra.ui-anonymous-usage-report.enabled`: (default true) the **UI (frontend)** usage report, sent separately from the browser to help us understand user experience in the interface.

Both options must be set to `false` to disable all anonymous usage reporting:

```yaml
kestra:
  anonymous-usage-report:
    enabled: false
  ui-anonymous-usage-report:
    enabled: false
```

Setting only `kestra.anonymous-usage-report.enabled` to `false` stops the server-side report but leaves UI reporting enabled (and vice versa).

The collected data can be found [here](https://github.com/kestra-io/kestra/tree/develop/core/src/main/java/io/kestra/core/models/collectors). We collect only **anonymous data** that allows us to understand how you use Kestra. The data collected includes:

- **host data:** CPU, RAM, OS, JVM, and a machine fingerprint.
- **configuration data:** the repository, queue, storage, secret manager, and log store types, whether Java security is enabled (Enterprise Edition), whether OpenTelemetry is enabled, and the trace level (`kestra.traces.root`).
- **plugins data:** plugins installed and their current versions.
- **flow data:** namespace count, flow count, the task type and the trigger type used.
- **execution data:** execution and task run counts for the last two days, with counts and durations grouped by status.
- **UI interaction:** data to help us understand user experience in the interface.
- **common data:** server type, version, time zone, environment, start time, and URL.

<!-- TODO(runtime test): configuration data verified against source only (kestra releases/v2.1.x ConfigurationUsage.of, sent in SystemInformationReport); the OpenTelemetry fields come from kestra#23443 (8892f98796). Not checked in a live report. -->
