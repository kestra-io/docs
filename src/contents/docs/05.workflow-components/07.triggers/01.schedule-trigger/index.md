---
title: Schedule Trigger in Kestra – Cron-Based Scheduling
h1: Run Flows on a Cron Schedule with Backfills and Conditions
description: Schedule Kestra workflows with the Schedule Trigger. Learn to use cron expressions, backfills, and conditions to run flows at precise times.
sidebarTitle: Schedule Trigger
icon: /src/contents/docs/icons/flow.svg
---

Schedule flows using cron expressions.

The Schedule trigger generates new executions on a regular cadence based on a Cron expression or custom scheduling conditions.

```yaml
type: io.kestra.plugin.core.trigger.Schedule
```

Kestra can trigger flows on a defined schedule. If you need to wait for another system to be ready and no event mechanism is available, you can configure one or more time-based schedules for your flow.

Kestra can automatically handle [backfills](../../../06.concepts/08.backfill/index.md) to recover missed executions.

Check the [Schedule task](/plugins/core/trigger/io.kestra.plugin.core.trigger.schedule) documentation for the list of the task properties and outputs.

:::alert{type="warning"}
To avoid unexpected differences, keep your Kestra server and database timezones aligned. If this isn’t possible, account for timezone implications such as Daylight Saving Time or regional variations.
:::

## Cron extension

Kestra supports the following cron extensions instead of writing a cron expression:
- `@yearly` and `@annually` - runs yearly on 1st January at `00:00`
- `@monthly` - runs monthly on the 1st at `00:00`
- `@weekly` - runs weekly on Sunday at `00:00`
- `@daily` and `@midnight` - runs at `00:00` every day
- `@midnight` - runs at `00:00` every day
- `@hourly` - runs every hour, on the hour

## Examples

Schedule that runs every 15 minutes:

```yaml
triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/15 * * * *"
```

Schedule that runs only on the first monday of every month at 11 AM:

```yaml
triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 11 * * 1"
    conditions:
      - type: io.kestra.plugin.core.condition.DayWeekInMonth
        date: "{{ trigger.date }}"
        dayOfWeek: "MONDAY"
        dayInMonth: "FIRST"
```

A schedule that runs daily at midnight US Eastern time:

```yaml
triggers:
  - id: daily
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@daily"
    timezone: America/New_York
```

Schedule that runs on the last day of month:

The Schedule trigger also supports `L` in the day-of-month field to represent the last day of the month.

For example:

```yaml
triggers:
  - id: month_end
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 12 L * *"
```

This runs at `12:00` on the last day of every month, including shorter months like February.

:::alert{type="warning"}
Schedules cannot **overlap**, meaning concurrent schedule executions are not allowed. If the previous schedule is not ended when the next one must start, the scheduler will wait until the end of the previous one. The same applies during backfills.
:::

:::alert{type="info"}
By default, schedule executions depend on `trigger.date`. For example, this may be used when querying files or databases by date. However, this prevents manual execution since trigger.date is only available for scheduled runs.

You can use this expression to make your **manual execution work**: `{{ trigger.date ?? execution.startDate | date("yyyy-MM-dd") }}`. It will use the current date if there is no schedule date making it possible to start the flow manually.
:::


## Schedule conditions

When a `cron` expression alone is not sufficient (e.g., only first Monday of the month, only weekends), you can refine schedules using `conditions`.

You **must** use the `{{ trigger.date }}` expression on the property `date` of the current schedule.

This condition will be evaluated and `{{ trigger.previous }}` and `{{ trigger.next }}` will reflect the date **with** the conditions applied.

The list of core conditions that can be used are:

 - [DateTimeBetween](/plugins/core/condition/io.kestra.plugin.core.condition.datetimebetween)
 - [DayWeek](/plugins/core/condition/io.kestra.plugin.core.condition.dayweek)
 - [DayWeekInMonth](/plugins/core/condition/io.kestra.plugin.core.condition.dayweekinmonth)
 - [Not](/plugins/core/condition/io.kestra.plugin.core.condition.not)
 - [Or](/plugins/core/condition/io.kestra.plugin.core.condition.or)
 - [Weekend](/plugins/core/condition/io.kestra.plugin.core.condition.weekend)
 - [PublicHoliday](/plugins/core/condition/io.kestra.plugin.core.condition.publicholiday)
 - [TimeBetween](/plugins/core/condition/io.kestra.plugin.core.condition.timebetween)

Here's an example using the `DayWeek` condition:

```yaml
id: conditions
namespace: company.team

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: This will execute only on Thursday!

triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "@hourly"
    conditions:
      - type: io.kestra.plugin.core.condition.DayWeek
        dayOfWeek: "THURSDAY"
```

## Recover missed schedules

### Automatically

By default, Kestra automatically recovers missed schedules. This means that if the Kestra server is down, the missed schedules will be executed as soon as the server is back up. However, this behavior is not always desirable, e.g. during a planned maintenance window. This behavior can be disabled by setting the `recoverMissedSchedules` configuration to `NONE`.

Configure `recoverMissedSchedules` behavior in your global Kestra configuration to choose whether you want to recover missed schedules automatically or not:

```yaml
kestra:
  plugins:
    configurations:
      - type: io.kestra.plugin.core.trigger.Schedule
        values:
          # available options: LAST | NONE | ALL -- default: ALL
          recoverMissedSchedules: NONE
```

The `recoverMissedSchedules` configuration can be set to `ALL`, `NONE` or `LAST`:
- `ALL`: Kestra will recover all missed schedules. This is the **default** value.
- `NONE`: Kestra will not recover any missed schedules.
- `LAST`: Kestra will recover only the last missed schedule for each flow.

Note that this is a global configuration that will apply to all flows, unless other behavior is explicitly defined within the flow definition like below:

```yaml
triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/15 * * * *"
    recoverMissedSchedules: NONE
```

In this example, the `recoverMissedSchedules` is set to `NONE`, which means that Kestra will not recover any missed schedules for this specific flow regardless of the global configuration or default `recoverMissedSchedules` behavior. If you have a missed window of executions with `recoverMissedSchedules: NONE`, then use Backfill to replay the missed executions.

### Using Backfill

Backfills are replays of missed schedule intervals between a defined start and end date.

To backfill the missed executions, go to the `Triggers` tab on the flow's detail page and click on the `Backfill executions` button.

![backfill1](../../../06.concepts/08.backfill/backfill1.png)

:::alert{type="info"}
Note: Ensure the backfill date range spans every missed schedule so the trigger can replay each execution.
:::

For more information on Backfill, check out the [dedicated documentation](../../../06.concepts/08.backfill/index.md).

#### Disabling the trigger

If you are unsure how to proceed, you can temporarily disable the trigger by setting `disabled: true` in the YAML or toggling it in the UI.

This is useful if you are figuring out what to do before the next schedule is due to run.

For more information on Disabled, check out the [dedicated documentation](../../16.disabled/index.md).

## Setting inputs inside of the schedule trigger

You can easily pass inputs to the Schedule Trigger by using the `inputs` property and passing them as a key-value pair.

In this example, the `user` input is set to "John Smith" inside of the `schedule` trigger:

```yaml
id: myflow
namespace: company.team

inputs:
  - id: user
    type: STRING
    defaults: Rick Astley

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: "Hello {{ inputs.user }}! 🚀"

triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/1 * * * *"
    inputs:
      user: John Smith
```

## Disable a schedule trigger after a specified execution state

Schedule triggers have an optional property, `stopAfter`, that disables a trigger after a specified execution state has been reached: for example, `SUCCESS`, `FAILED`, `KILLED`, `SKIPPED`, etc. Refer to the [Schedule Trigger documentation](/plugins/core/trigger/io.kestra.plugin.core.trigger.schedule#properties_stopAfter-body) for more property details.

For example, you may want to disable a trigger for a `FAILED` or `KILLED` flow to avoid multiple runs of that flow that is misconfigured and needs attention. The property is added to the trigger definition like below:

```yaml
id: myflow
namespace: company.team

inputs:
  - id: user
    type: STRING
    defaults: Rick Astley

tasks:
  - id: hello
    type: io.kestra.plugin.core.log.Log
    message: "Hello {{ inputs.user }}! 🚀"

triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/1 * * * *"
    stopAfter:
      - FAILED
      - KILLED
    inputs:
      user: John Smith
```

## Detect stuck Schedule Triggers

Kestra has a plugin, [ScheduleMonitor](/plugins/plugin-kestra/kestra-triggers/io.kestra.plugin.kestra.triggers.schedulemonitor), for detecting stuck or misconfigured Schedule Triggers. It checks periodically and can run at the Tenant level, for a specific Namespace, or for a single Flow.

For example, set this up as a [System Flow](../../../06.concepts/system-flows/index.md) and send an alert if any Schedule Triggers come back showing an issue:

```yaml
id: detect_stuck_schedules
namespace: system

tasks:
  - id: send_alert
    runIf: "{{ trigger.data }}"
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: https://kestra.io/api/mock
    messageText: The following Schedule triggers seem unhealthy {{ trigger.data }}

triggers:
  - id: stuck_schedules
    type: io.kestra.plugin.kestra.triggers.ScheduleMonitor
    auth:
      username: admin@kestra.io # pass your Kestra username as secret
      password: Admin1234       # pass your Kestra password as secret
    namespace: company.team
    flowId: daily_sync
    interval: PT1H              # poll for stuck schedules every 1h
```

By default, the trigger checks all schedules in the current Tenant ([Multi-tenancy](../../../07.enterprise/02.governance/tenants/index.md) is an Enterprise feature) if no Namespace or Flow is specified.

A Schedule trigger also gets stuck when the execution it started is ignored, with a Kill Switch of type **IGNORE** or an `--ignore-*` executor flag. The trigger stays locked until you unlock it by hand. See [Unlock triggers after ignoring executions](../index.mdx#unlock-triggers-after-ignoring-executions).
