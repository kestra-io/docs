---
title: "Audit Logs in Kestra: Governance and Compliance"
h1: Track User Activity and Flow Executions with Audit Logs
description: Ensure compliance with Kestra Audit Logs. Track and monitor all user activities, flow executions, and system changes for security and governance.
sidebarTitle: Audit Logs
icon: /src/contents/docs/icons/admin.svg
editions: ["EE", "Cloud"]
docId: auditlogs
---

Audit Logs record every action taken in your Kestra instance by users and service accounts.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/Qz24gBPGZHs?si=RaI14lzO_zt3nL_T" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## Audit logs

By reviewing Audit Logs, system administrators can track user activity, and security teams can investigate incidents and ensure compliance with regulatory requirements.

## Why audit logs matter

Audit logs are a historical record that developers and system administrators can use to track changes, monitor system usage, and verify system activity. They track the sequence of activities, ensuring accountability and providing data for troubleshooting and analysis. Because audit logs are immutable, they can also be used to detect and investigate security incidents. If you use the Elasticsearch backend, you can use Kibana to search and visualize your logs.

## Accessing audit logs

Audit logs are available under the **Tenant** section in the UI. The page provides a detailed table of recorded events:

![Audit Logs](./audit-logs-filter.png)

Each row in the table represents a distinct event with several columns providing specific details:

- **Resource Type** column categorizes the resource that the event is associated with, such as editing a flow (FLOW) or executing it (EXECUTION).
- **Action** indicates whether a given resource has been created, updated, or deleted.
- **Actor** identifies who performed the action. The user can be a human, a system, or a service account.
- **Details** section offers an in-depth description of the event, including identifiers such as the `id`, `namespace`, `flowId`, `executionId`, revision, etc. — those fields depend on the type of resource the event is associated with.
- **Date** represents the timestamp of when the event occurred.
- **Changes** shows two buttons: one to view the revision and a second to link you directly to the resource that created the log.

## Full diff view

The icon in the **Changes** column opens the full diff for that event, showing the `before` and `after` states side-by-side:

![Changes Diff](./changes_diff.png)

To open a diff, you need `VIEW` on the audited resource in its namespace, not only `AUDITLOG` permissions. Some resource types need a tenant-wide grant or an instance owner. See the `AUDITLOG` entry in the [permissions reference](../../03.auth/rbac/permissions-reference/index.md) for the full rules.

## Resumes and approval decisions

When someone resumes a paused execution, decides on an [Approval](../../../05.workflow-components/23.approvals/index.md) task, or cancels an approval request, the audit log entry records the task, the decision, the resulting state, and the reviewer's input values. `SECRET` inputs are masked. Users with `AUDITLOG` `VIEW` on the namespace can read these values, as they can already read execution inputs in the [full diff view](#full-diff-view).

When the action comes from an [App](../../04.scalability/apps/index.md), the entry records the user who made the request and their IP address, plus the impersonating user if there is one.

With the Elasticsearch backend, entries written before the upgrade to 2.1 aren't reindexed, so filters on these values only match newer entries.

## Filtering audit logs

The **Add filters** button opens the Advanced filter dialog. Multiple conditions can be combined; for example, Interval (Last 7 days) and Resource type (NAMESPACE):

![Advanced filter dialog](./audit_logs.png)

To filter for a specific event, click any tag in the **Details** column to add it as a filter condition.

## Purging audit logs

Audit logs accumulate over time. The `PurgeAuditLogs` task removes old records, with filters for date range, `namespace`, `resources`, and `actions` (`CREATE`, `READ`, `UPDATE`, `DELETE`).

:::alert{type="info"}
Additional **Purge tasks** are described in the [dedicated section](../../../10.administrator-guide/purge/index.md).
:::

Example retention policy that purges audit logs older than one month:

```yaml
id: audit_log_cleanup
namespace: system
tasks:
  - id: purge_audit_logs
    type: io.kestra.plugin.ee.core.log.PurgeAuditLogs
    description: Purge audit logs older than 1 month
    endDate: "{{ now() | dateAdd(-1, 'MONTHS') }}"
```

Note how the above flow is added to the `system` namespace, which is the default namespace for System Flows. This ensures that this maintenance flow and its executions are hidden from the main UI, making them only visible within the `system` namespace that can be managed by platform administrators.

Combining the [System Flows](../../../06.concepts/system-flows/index.md) functionality with the `PurgeAuditLogs` task provides a simple way to manage your audit logs as code and from the UI, ensuring you keep them as long as you need to stay compliant while keeping your database clean and performant.

## Export audit logs

Audit logs can be forwarded to an external monitoring system such as Datadog, AWS CloudWatch, Google Operational Suite, and more with the [Audit Log Shipper task](../logshipper/index.md#audit-log-shipper).
