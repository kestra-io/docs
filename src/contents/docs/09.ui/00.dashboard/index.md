---
title: "Dashboards in Kestra UI: Monitor Executions"
h1: Monitor Workflows with Kestra Dashboards
description: Monitor workflows with Kestra Dashboards. Visualize execution metrics, create custom charts, and track performance indicators in the UI.
sidebarTitle: Dashboards
icon: /src/contents/docs/icons/ui.svg
editions: ["EE"]
docId: dashboards
---

The **Dashboards** page displays the default dashboard and any custom dashboards you've created. Switch between them using the hamburger menu — if you have more than 10, use the search bar. The same menu lets you edit or delete dashboards. From any dashboard you can apply and save filters, refresh data, and set an automatic refresh.

![Dashboard Main Page](./main_page.png)

## Custom dashboards

Custom dashboards let you define queries and charts to visualize execution, log, and metric data. Edit each chart individually using the pencil icon in the dashboard view.

Dashboards can be built with the **No Code editor** (no YAML required) or by **writing YAML directly**. Both produce the same schema-validated output.

### No Code editor

The No Code editor lets you design dashboards using structured forms. As you configure charts and data sources, YAML is generated in real time and the live preview stays in sync. Switch to YAML at any point for filters, dynamic queries, or advanced layout logic — both views reflect the same underlying definition.

#### Interactive demo

<div style="position: relative; padding-bottom: calc(48.9583% + 41px); height: 0px; width: 100%;"><iframe src="https://demo.arcade.software/A1Gzd3z79SqN1t2cSqGN?embed&embed_mobile=tab&embed_desktop=inline&show_copy_link=true" title="Dashboard No Code | Kestra" frameborder="0" loading="lazy" webkitallowfullscreen mozallowfullscreen allowfullscreen allow="clipboard-write; autoplay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; color-scheme: light;" ></iframe></div>

For a step-by-step walkthrough of building your first KPI chart using the No Code editor, see [Build a KPI success ratio chart](../../15.how-to-guides/dashboard-kpi-chart/index.md).

### Chart types

Dashboards support six chart types: **Bar**, **Pie**, **TimeSeries**, **Table**, **KPI**, and **Markdown**. Each data chart type is composed of `chartOptions` and `data`.

A chart's `chartOptions` property controls display names, descriptions, legends, and tooltips. The `data` property specifies the data source, which columns to display (including aggregations and sort order), and any [filters](#querying-data) to apply.

Each chart's options are listed in the [Chart Plugin Documentation](/plugins/core/chart) where you can dive further into the properties of each type.

#### Common chart properties

All chart types share the following `chartOptions` properties:

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `displayName` | Yes | — | The title displayed on the chart |
| `description` | No | — | An optional subtitle or description |
| `width` | No | `6` | Width of the chart on a 12-column grid (1–12) |

#### Bar chart

`type: io.kestra.plugin.core.dashboard.chart.Bar`

Compares categorical data across groups. Requires exactly one aggregation column.

Additional `chartOptions` properties:

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `column` | Yes | — | The data column to use as the x-axis categories |
| `colorByValues` | No | None | Label, color and order of each value, see [Colors and labels per value](#colors-and-labels-per-value) |
| `legend.enabled` | No | `true` | Show or hide the legend |
| `tooltip` | No | `ALL` | Tooltip display behavior: `NONE`, `ALL`, or `SINGLE` |

```yaml
charts:
  - id: executions_per_namespace_bars
    type: io.kestra.plugin.core.dashboard.chart.Bar
    chartOptions:
      displayName: Executions per Namespace
      description: Execution count per namespace
      column: namespace
      legend:
        enabled: true
    data:
      type: io.kestra.plugin.core.dashboard.data.Executions
      columns:
        namespace:
          field: NAMESPACE
        state:
          field: STATE
        total:
          displayName: Executions
          agg: COUNT
```

#### Pie chart

`type: io.kestra.plugin.core.dashboard.chart.Pie`

Shows proportions and distributions. Requires exactly one aggregation column.

Additional `chartOptions` properties:

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `graphStyle` | No | `DONUT` | Chart style: `PIE` or `DONUT` |
| `colorByColumn` | No | — | The column whose values determine segment colors |
| `colorByValues` | No | None | Label, color and order of each value, see [Colors and labels per value](#colors-and-labels-per-value) |
| `legend.enabled` | No | `true` | Show or hide the legend |
| `tooltip` | No | `ALL` | Tooltip display behavior: `NONE`, `ALL`, or `SINGLE` |

```yaml
charts:
  - id: executions_pie
    type: io.kestra.plugin.core.dashboard.chart.Pie
    chartOptions:
      displayName: Total Executions
      description: Total executions per state
      graphStyle: DONUT
      colorByColumn: state
      legend:
        enabled: true
    data:
      type: io.kestra.plugin.core.dashboard.data.Executions
      columns:
        state:
          field: STATE
        total:
          agg: COUNT
```

#### TimeSeries chart

`type: io.kestra.plugin.core.dashboard.chart.TimeSeries`

Tracks trends over time. Requires between one and two aggregation columns.

Additional `chartOptions` properties:

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `column` | Yes | — | The data column to use as the time (x) axis |
| `colorByColumn` | No | — | The column whose values determine series colors |
| `colorByValues` | No | None | Label, color and order of each value, see [Colors and labels per value](#colors-and-labels-per-value) |
| `legend.enabled` | No | `true` | Show or hide the legend |
| `tooltip` | No | `ALL` | Tooltip display behavior: `NONE`, `ALL`, or `SINGLE` |

The `graphStyle` property can be set per column in `data.columns` to control how each series is rendered: `LINES`, `BARS`, or `POINTS`. It defaults to `LINES` when an aggregation is set.

```yaml
charts:
  - id: executions_timeseries
    type: io.kestra.plugin.core.dashboard.chart.TimeSeries
    chartOptions:
      displayName: Executions
      description: Executions last week
      column: date
      colorByColumn: state
      legend:
        enabled: true
    data:
      type: io.kestra.plugin.core.dashboard.data.Executions
      columns:
        date:
          field: START_DATE
          displayName: Date
        state:
          field: STATE
        total:
          displayName: Executions
          agg: COUNT
          graphStyle: BARS
        duration:
          displayName: Duration
          field: DURATION
          agg: SUM
          graphStyle: LINES
```

#### Colors and labels per value

Bar, Pie and TimeSeries charts can set a label, a color and the order of each value with `colorByValues`. Each entry matches one value of the column the chart is split by.

| Property | Required | Description |
| --- | --- | --- |
| `value` | Yes | The value this entry applies to, such as `by_priority.critical` |
| `label` | No | Text shown instead of the value in the legend and tooltips |
| `color` | No | A hex color such as `#d32f2f`, or an execution state or log level name such as `failed`, `warning`, `success` or `error` |

- Listed values come first in the chart, its legend and its tooltips, in the order they are listed. The other values follow.
- A state or log level name follows the light and dark themes. A hex color stays the same in both.
- A value with no color keeps its state or log level color when it names one. Any other value gets a color from the theme's chart palette, so list a value with a color to keep that color in every chart.
- Saving fails when a color is not a hex color or an accepted name, or when a value is listed twice. In the editor, press Ctrl+Space after `color:` to see the accepted names.

```yaml
charts:
  - id: open_by_priority
    type: io.kestra.plugin.core.dashboard.chart.Pie
    chartOptions:
      displayName: Open issues by priority
      colorByColumn: name
      colorByValues:
        - value: by_priority.critical
          label: Critical
          color: failed
        - value: by_priority.high
          label: High
          color: warning
        - value: by_priority.medium
          label: Medium
          color: "#f9a825"
        - value: by_priority.low
          label: Low
          color: success
    data:
      type: io.kestra.plugin.core.dashboard.data.Metrics
      columns:
        name:
          field: NAME
        value:
          field: VALUE
          agg: MAX
```

#### KPI chart

`type: io.kestra.plugin.core.dashboard.chart.KPI`

Displays a single key performance indicator value. Requires exactly one aggregation column. Use `ExecutionsKPI`, `FlowsKPI`, `LogsKPI`, or `MetricsKPI` as the data type for KPI charts.

To display a ratio (e.g., success rate), use the `numerator` property to filter the subset of rows that count toward the numerator. All rows matching the chart's `where` clause form the denominator.

Additional `chartOptions` properties:

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `numberType` | No | `FLAT` | Display format: `FLAT` (raw count) or `PERCENTAGE` |

```yaml
charts:
  - id: kpi_success_percentage
    type: io.kestra.plugin.core.dashboard.chart.KPI
    chartOptions:
      displayName: Success Ratio
      numberType: PERCENTAGE
      width: 3
    data:
      type: io.kestra.plugin.core.dashboard.data.ExecutionsKPI
      columns:
        field: FLOW_ID
        agg: COUNT
      numerator:
        - field: STATE
          type: IN
          values:
            - SUCCESS
      where:
        - field: NAMESPACE
          type: EQUAL_TO
          value: "company.team"
```

#### Table

`type: io.kestra.plugin.core.dashboard.chart.Table`

Displays structured data in a sortable, paginated table.

Additional `chartOptions` properties:

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `header.enabled` | No | `true` | Show or hide the table header row |
| `pagination.enabled` | No | `true` | Show or hide table pagination controls |

Column-level properties unique to tables:

| Property | Required | Default | Description |
| --- | --- | --- | --- |
| `columnAlignment` | No | `LEFT` | Text alignment within the column: `LEFT`, `RIGHT`, or `CENTER` |

```yaml
charts:
  - id: table_metrics
    type: io.kestra.plugin.core.dashboard.chart.Table
    chartOptions:
      displayName: Sum of sales per namespace
    data:
      type: io.kestra.plugin.core.dashboard.data.Metrics
      columns:
        namespace:
          field: NAMESPACE
        value:
          field: VALUE
          agg: SUM
          columnAlignment: RIGHT
      where:
        - field: NAME
          type: EQUAL_TO
          value: sales_count
      orderBy:
        - column: value
          order: DESC
```

#### Markdown

`type: io.kestra.plugin.core.dashboard.chart.Markdown`

Adds explanatory text or context alongside data charts. No `data` property is required.

The content of a Markdown chart is set via the `source` property. Two source types are available:

**Text** — inline Markdown content:

```yaml
charts:
  - id: markdown_insight
    type: io.kestra.plugin.core.dashboard.chart.Markdown
    chartOptions:
      displayName: Chart Insights
      description: How to interpret this chart
    source:
      type: Text
      content: |
        ## Execution Success Rate

        This chart displays the percentage of successful executions over time.

        - A **higher success rate** indicates stable and reliable workflows.
        - Sudden **drops** may signal issues in task execution or external dependencies.
```

**FlowDescription** — pulls the description from a specific flow:

```yaml
charts:
  - id: markdown_flow_desc
    type: io.kestra.plugin.core.dashboard.chart.Markdown
    chartOptions:
      displayName: Flow Overview
    source:
      type: FlowDescription
      namespace: company.team
      flowId: my_flow
```

## Dashboard as code

The **+ Create new dashboard** button opens the editor. The YAML view accepts dashboard layout and chart definitions directly as code.

<!-- TODO(2.2): kestra#24291 and kestra-ee 7c9a13c24b were reverted on 2026-12-31 (kestra#24316, kestra-ee#13989), pending a decision on the upgrade downtime. Remove or rewrite this if the change does not ship in 2.2 (kestra#19015). The id pattern in the table below comes from this change. -->

The top-level dashboard properties are:

| Property | Description |
| --- | --- |
| `id` | Unique identifier of the dashboard. Required. Starts with a letter or a digit, and contains only letters, digits, `.`, `_`, and `-`. |
| `title` | Dashboard title |
| `description` | Optional description |
| `timeWindow.default` | Default time range, as an ISO 8601 duration (e.g., `P7D`) |
| `timeWindow.max` | Maximum selectable time range (e.g., `P365D`) |
| `charts` | List of chart definitions |

The example below defines a dashboard with a TimeSeries execution chart, a success ratio KPI, two data tables, and a Markdown panel:

:::collapse{title="Expand for an example dashboard definition"}
```yaml
id: getting_started
title: Getting Started
description: First custom dashboard
timeWindow:
  default: P7D
  max: P365D
charts:
  - id: executions_timeseries
    type: io.kestra.plugin.core.dashboard.chart.TimeSeries
    chartOptions:
      displayName: Executions
      description: Executions last week
      legend:
        enabled: true
      column: date
      colorByColumn: state
    data:
      type: io.kestra.plugin.core.dashboard.data.Executions
      columns:
        date:
          field: START_DATE
          displayName: Date
        state:
          field: STATE
        total:
          displayName: Executions
          agg: COUNT
          graphStyle: BARS
        duration:
          displayName: Duration
          field: DURATION
          agg: SUM
          graphStyle: LINES

  - id: kpi_success_percentage
    type: io.kestra.plugin.core.dashboard.chart.KPI
    chartOptions:
      displayName: Success Ratio
      numberType: PERCENTAGE
      width: 3
    data:
      type: io.kestra.plugin.core.dashboard.data.ExecutionsKPI
      columns:
        field: FLOW_ID
        agg: COUNT
      numerator:
        - field: STATE
          type: IN
          values:
            - SUCCESS
      where:
        - field: NAMESPACE
          type: EQUAL_TO
          value: "company.team"

  - id: table_metrics
    type: io.kestra.plugin.core.dashboard.chart.Table
    chartOptions:
      displayName: Sum of sales per namespace
    data:
      type: io.kestra.plugin.core.dashboard.data.Metrics
      columns:
        namespace:
          field: NAMESPACE
        value:
          field: VALUE
          agg: SUM
      where:
        - field: NAME
          type: EQUAL_TO
          value: sales_count
        - field: NAMESPACE
          type: IN
          values:
            - dev_graph
            - prod_graph
      orderBy:
        - column: value
          order: DESC

  - id: table_logs
    type: io.kestra.plugin.core.dashboard.chart.Table
    chartOptions:
      displayName: Log count by level for filtered namespace
    data:
      type: io.kestra.plugin.core.dashboard.data.Logs
      columns:
        level:
          field: LEVEL
        count:
          agg: COUNT
      where:
        - field: NAMESPACE
          type: IN
          values:
            - dev_graph
            - prod_graph

  - id: markdown
    type: io.kestra.plugin.core.dashboard.chart.Markdown
    chartOptions:
      displayName: Chart Insights
      description: How to interpret this chart
    source:
      type: Text
      content: |
        ## Execution Success Rate

        This chart displays the percentage of successful executions over time.

        - A **higher success rate** indicates stable and reliable workflows.
        - Sudden **drops** may signal issues in task execution or external dependencies.
        - Use this insight to identify trends and optimize performance.
```
:::

More dashboard examples are available in the [Enterprise Edition Examples](https://github.com/kestra-io/enterprise-edition-examples) repository.

## Exporting data

Table data can be exported as CSV via the download icon in the top-right corner of a table chart — no pagination required.

![Dashboard Table Export](./dashboard-table-export-2-0.png)

## Querying data

The `data` property of a chart defines the type of data that is queried and displayed. The `type` determines which columns are available.

### Data source types

Dashboards can query data from these source `types`:

| Type | Description |
| --- | --- |
| `io.kestra.plugin.core.dashboard.data.Executions` | Workflow execution data |
| `io.kestra.plugin.core.dashboard.data.ExecutionsKPI` | Execution data for KPI charts (supports `numerator`) |
| `io.kestra.plugin.core.dashboard.data.Flows` | Flow definition data |
| `io.kestra.plugin.core.dashboard.data.FlowsKPI` | Flow data for KPI charts (supports `numerator`) |
| `io.kestra.plugin.core.dashboard.data.Logs` | Log entries produced by your workflows |
| `io.kestra.plugin.core.dashboard.data.LogsKPI` | Log data for KPI charts (supports `numerator`) |
| `io.kestra.plugin.core.dashboard.data.Metrics` | Metrics emitted by your plugins |
| `io.kestra.plugin.core.dashboard.data.MetricsKPI` | Metrics data for KPI charts (supports `numerator`) |
| `io.kestra.plugin.core.dashboard.data.Triggers` | Trigger state and scheduling data |
| `io.kestra.plugin.ee.dashboard.data.Assets` | Asset inventory data (EE and Cloud only). Not filtered by the dashboard time range — charts always reflect the current inventory. |
| `io.kestra.plugin.ee.dashboard.data.Outputs` | Rows of an ION file that a flow returns as an output (EE and Cloud only). See [Outputs](#outputs-ee-and-cloud-only). |

### Available fields by data source

After defining the data source, specify the columns to display in the chart. Each column is defined by its `field`. The fields available depend on the data source type:

**Executions / ExecutionsKPI:**

| Field | Description |
| --- | --- |
| `ID` | Execution ID |
| `NAMESPACE` | Namespace of the flow |
| `FLOW_ID` | Flow identifier |
| `FLOW_REVISION` | Flow revision number |
| `STATE` | Execution state (e.g., `SUCCESS`, `FAILED`) |
| `DURATION` | Execution duration |
| `LABELS` | Key-value labels attached to the execution |
| `START_DATE` | Execution start timestamp |
| `END_DATE` | Execution end timestamp |
| `TRIGGER_EXECUTION_ID` | ID of the execution that triggered this one |
| `SCOPE` | Execution scope |

**Flows / FlowsKPI:**

| Field | Description |
| --- | --- |
| `ID` | Flow identifier |
| `NAMESPACE` | Namespace of the flow |
| `REVISION` | Flow revision number |

**Logs / LogsKPI:**

| Field | Description |
| --- | --- |
| `NAMESPACE` | Namespace of the flow |
| `FLOW_ID` | Flow identifier |
| `EXECUTION_ID` | Associated execution ID |
| `TASK_ID` | Task that produced the log |
| `DATE` | Log timestamp |
| `TASK_RUN_ID` | Task run identifier |
| `ATTEMPT_NUMBER` | Task attempt number |
| `TRIGGER_ID` | Trigger identifier |
| `LEVEL` | Log level (e.g., `INFO`, `WARN`, `ERROR`) |
| `MESSAGE` | Log message text (cannot be aggregated) |

**Metrics / MetricsKPI:**

| Field | Description |
| --- | --- |
| `NAMESPACE` | Namespace of the flow |
| `FLOW_ID` | Flow identifier |
| `TASK_ID` | Task that emitted the metric |
| `EXECUTION_ID` | Associated execution ID |
| `TASK_RUN_ID` | Task run identifier |
| `TYPE` | Metric type |
| `NAME` | Metric name |
| `VALUE` | Metric value |
| `DATE` | Metric timestamp |

**Triggers:**

| Field | Description |
| --- | --- |
| `ID` | Trigger identifier |
| `NAMESPACE` | Namespace of the flow |
| `FLOW_ID` | Flow identifier |
| `TRIGGER_ID` | Trigger identifier within the flow |
| `EXECUTION_ID` | Last execution ID triggered |
| `NEXT_EXECUTION_DATE` | Scheduled next execution date |
| `WORKER_ID` | Worker handling the trigger |

#### Assets (EE and Cloud only)

| Field | Description |
| --- | --- |
| `ID` | Asset identifier |
| `TYPE` | Asset type (e.g., `io.kestra.plugin.ee.assets.VM`) |
| `NAMESPACE` | Asset namespace |
| `DISPLAY_NAME` | Asset display name |
| `METADATA` | Asset metadata map. Set `key` in the column definition to group or filter by a specific metadata key. |
| `CREATED` | Asset creation timestamp |
| `UPDATED` | Asset last updated timestamp |

Asset charts are not filtered by the dashboard time range — they always reflect the current inventory. `Assets` is compatible with `Bar`, `Pie`, and `Table` chart types. Use `NAMESPACE` in a `where` clause to scope results to a specific namespace.

#### Outputs (EE and Cloud only)

:::badge{version=">=2.1" editions="EE,Cloud"}
:::

The `Outputs` data source charts an [ION](https://amazon-ion.github.io/ion-docs/) file that a flow returns as a [flow output](../../05.workflow-components/06.outputs/index.md#flow-outputs), with one object per line. It reads the file from the flow's latest successful execution, so each execution should write a full snapshot of the data. Let the flow do the heavy aggregation and write a small file already shaped for the chart, because Kestra reads the file from top to bottom each time the chart loads.

The following flow writes the rejected orders of a run to an ION file and returns it as the `rejected` output:

```yaml
id: orders
namespace: company.ingest

tasks:
  - id: write
    type: io.kestra.plugin.core.storage.Write
    extension: .ion
    content: |
      {order_id:"o1",reason:"MISSING_SKU",amount:10.5,received_at:"2026-11-15T10:00:00Z"}
      {order_id:"o2",reason:"DUPLICATE",amount:7,received_at:"2026-11-15T12:00:00Z"}

outputs:
  - id: rejected
    type: FILE
    value: "{{ outputs.write.uri }}"
```

This chart sums the amount of rejected orders per reason, leaving out duplicates:

```yaml
charts:
  - id: rejected_orders
    type: io.kestra.plugin.core.dashboard.chart.Table
    chartOptions:
      displayName: Rejected orders
    data:
      type: io.kestra.plugin.ee.dashboard.data.Outputs
      namespace: company.ingest
      flowId: orders
      output: rejected
      dateColumn: received_at
      columns:
        reason:
          key: reason
          displayName: Reason
        amount:
          key: amount
          displayName: Amount
          agg: SUM
      where:
        - field: COLUMN
          key: reason
          type: NOT_EQUAL_TO
          value: DUPLICATE
```

| Property | Description |
| --- | --- |
| `namespace` | Required. Namespace of the flow. |
| `flowId` | Required. ID of the flow. |
| `output` | Required. ID of the flow output that holds the ION file. |
| `dateColumn` | Column holding each row's date. When set, the dashboard time range filters the rows, and rows without a date are left out. Without it, no time filter applies. |

The file has a single field, `COLUMN`:

- In `columns`, `key` names the column of the file to read, and `field: COLUMN` can be omitted. Without `key`, the column name is used.
- In `where`, set `field: COLUMN` and `key` on each condition. `OR`, `IS_TRUE`, `IS_FALSE`, `PREFIX`, and `REGEX` aren't supported.
- With `agg`, the columns without one are grouped, and a `dateColumn` used as a group is bucketed like the dates of other data sources.
- Dashboard filters other than the time range don't apply, and `Outputs` can't feed a KPI chart.

Next to its title, the chart shows when the execution it reads ended, for example **Updated a minute ago**. If the file was deleted, for example by a [retention policy](../../10.administrator-guide/purge/index.md), the chart shows **Data unavailable** with the reason instead. If the flow has no successful execution, or the execution has no such output, the chart is empty. Reading the chart requires the `ACCESS_FILES` permission on `EXECUTION` in the flow's namespace.

Two settings keep charts fast and server load low. Tune them to your storage backend, since a remote backend such as S3 reads more slowly than a local disk:

```yaml
kestra:
  ee:
    dashboard:
      outputs:
        max-rows: 10000
        max-file-size: 100MB
```

- `max-rows` (default `10000`): the number of rows Kestra reads from the file, before filters. When the file holds more rows, the chart uses the first ones and shows a warning icon next to its title.
- `max-file-size` (default `100MB`): the largest file a chart reads. A larger file fails the chart, and the server log names the setting to change.

### Column properties

Each entry in `data.columns` supports the following properties:

| Property | Description |
| --- | --- |
| `field` | Required. The field from the data source to display. |
| `displayName` | Sets the label displayed in the chart |
| `agg` | Aggregation function: `AVG`, `COUNT`, `MAX`, `MIN`, or `SUM` |
| `graphStyle` | Series render style for TimeSeries charts: `LINES`, `BARS`, or `POINTS` (defaults to `LINES` when `agg` is set) |
| `columnAlignment` | Column text alignment for Table charts: `LEFT`, `RIGHT`, or `CENTER` |
| `key` | When `field` is `LABELS`, the [label](../../05.workflow-components/08.labels/index.md) key to show. When `field` is `METADATA`, the asset metadata key to show. `labelKey` is accepted as an alias. |

### Filtering data

Use the `where` property to filter the result set before it is displayed. Filters can apply to any field in the data source. Multiple conditions in `where` are combined with `AND` by default. To use `OR` logic, set `type: OR` on a condition.

Available filter types:
- `CONTAINS`
- `ENDS_WITH`
- `EQUAL_TO`
- `GREATER_THAN`
- `GREATER_THAN_OR_EQUAL_TO`
- `IN`
- `IS_FALSE`
- `IS_NOT_NULL`
- `IS_NULL`
- `IS_TRUE`
- `LESS_THAN`
- `LESS_THAN_OR_EQUAL_TO`
- `NOT_EQUAL_TO`
- `NOT_IN`
- `OR`
- `PREFIX`
- `REGEX`
- `STARTS_WITH`
