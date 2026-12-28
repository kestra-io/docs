---
title: "Approvals in Kestra Enterprise: Assignees, Approval Cases, and the Approvals Page"
h1: Assign, Track, and Audit Approval Requests
sidebarTitle: Approvals
description: Restrict who can review an Approval task, track every request as an approval case on the Approvals page, chain multi-step sign-offs, and let reviewers decide from an App.
icon: /src/contents/docs/icons/admin.svg
editions: ["EE", "Cloud"]
version: ">= 2.1.0"
docId: approvals
---

Kestra Enterprise adds reviewers, tracking, and notifications to the [`Approval` task](../../../05.workflow-components/23.approvals/index.md).

The `Approval` task page covers the decision branches, review inputs, automatic approval, expiry, and outputs. This page covers what Enterprise adds on top:

- `assignment` restricts who can review a request.
- Each request opens an approval case, listed on the **Approvals** page.
- A later `Approval` task can add its request to the same case for multi-step sign-offs.
- In-app notifications reach the assignees and the requester.
- App blocks let users review a request without opening Kestra.

## Request an approval from specific reviewers

The following task asks the platform leads to approve a production deployment within four hours:

```yaml
id: deploy_to_production
namespace: company.team

inputs:
  - id: version
    type: STRING
    defaults: "2.4.0"

tasks:
  - id: approve_deploy
    type: io.kestra.plugin.core.flow.Approval
    title: "Deploy {{ inputs.version }} to production"
    timeout: PT4H
    commentRequired: ON_DENY
    assignment:
      users:
        - release-manager@company.com
      groups:
        - Platform Leads
    case:
      severity: HIGH
      description: "Release notes: https://example.com/releases/{{ inputs.version }}"
    onApprove:
      - id: deploy
        type: io.kestra.plugin.core.log.Log
        message: "Deploying {{ inputs.version }}, approved by {{ outputs.approve_deploy.by }}"
```

| Property | Description |
|---|---|
| `title` | Title of the request, shown on the Approvals page and in notifications. Defaults to the task ID. |
| `assignment` | `users` (usernames) and `groups` (group names) allowed to review. Both accept expressions. At least one user or group is required. |
| `case.enabled` | Whether to open an approval case for the request. Defaults to `true`. |
| `case.severity` | Severity of the approval case: `CRITICAL`, `HIGH`, `MEDIUM`, or `LOW`. |
| `case.description` | Markdown description of the approval case. |
| `case.sla` | Deadline of the approval case. Defaults to the task's `timeout`. |
| `case.id` | ID of an existing approval case of the same execution to add this request to. See [Chain several sign-offs](#chain-several-sign-offs). |
| `case.deduplicationKey` | Key that lets a later request of the same flow take over the open approval case created with the same key. Ignored when `case.id` is set. See [Keep one open case per key](#keep-one-open-case-per-key). |
| `inAppNotification` | Whether to send in-app notifications when the request has no approval case. Defaults to `true`. |

If `assignment` names a user or a group that doesn't exist, the task fails instead of waiting for a review nobody can give, for example with `The assignment of approval 'approve_deploy' names the user 'release-manager@company.com', which does not exist.` Replace the users and groups in these examples with ones that exist on your instance.

To review a request, a user needs the `REVIEW` action on the `EXECUTION` permission in the flow's namespace. When the task sets `assignment`, the user must also be one of the assigned users, or a member of an assigned group. Everyone else gets an access-denied error, from the UI, the API, and Apps alike. See the [permissions reference](../../03.auth/rbac/permissions-reference/index.md) for the endpoints that check `REVIEW`.

## Approval cases

Each approval is a case of kind Approval, listed on the **Approvals** page and not on [Cases](../cases/index.md).

When the request opens, the approval case gets:

- The task's `title`, and the `case.severity` and `case.description` values.
- The `assignment` users and groups as assignees.
- The user who started the execution as a watcher, when a signed-in user started it.
- A resolution SLA equal to `case.sla`, or to the task's `timeout`.
- A link to the execution.

The `caseId` and `url` outputs of the task point to the approval case, and `onWait` tasks can already read them.

An approval case follows its request, so its status can't be changed by hand. The case closes when the request ends:

| How the request ends | Case status | Resolution reason |
|---|---|---|
| Approved | `RESOLVED` | `Approved` |
| Denied | `RESOLVED` | `Denied` |
| Expired | `RESOLVED` | `Expired` |
| Cancelled | `CANCELLED` | `Cancelled` |
| Execution killed | `CANCELLED` | `Killed` |

The resolution note is the reviewer's comment. The timeline records an `APPROVAL_DECIDED` event with the decision, the reviewer, and the comment. When the execution is killed or deleted, the timeline also records who did it, if your license includes audit logs.

Approval cases keep the other case features: comments, watchers, linked assets, custom fields, and [`CaseEvent` triggers](../cases/index.md#react-to-case-events). For example, a flow with a `CaseEvent` trigger on `APPROVAL_DECIDED` can post every decision to a channel.

### Keep one open case per key

When the same flow can ask for the same review many times, for example a drift check that runs every night, set `case.deduplicationKey` so that reviewers see only the latest request:

```yaml
case:
  deduplicationKey: "drift-{{ inputs.deployment }}"
```

When a request opens and an approval case created with the same key is still open, the request takes it over instead of opening a new one:

- The case gets the new request's title and description, and its assignees.
- The case is linked to the new execution only. Its timeline records an `EXECUTION_UNLINKED` event for each execution it leaves.
- Kestra kills the executions that were waiting on the case, so only the latest request can be decided.

Only requests of the same flow share a case: another flow with the same key gets its own. A request never takes over a case from its own execution, from that execution's subflows and Loop iterations, or from the execution that launched it.

Without an open case for the key, the request opens a new case with it. The OpenTofu and Terraform `Deploy` tasks use this to keep one open drift review per deployment.

Set `case.enabled: false` to skip the approval case. The request then doesn't appear on the Approvals page, and the `url` output links to the execution.

## The Approvals page

**Approvals** in the left menu lists every approval request you can see, with a **Resolution** column that shows how each request ended. Use the **List** and **Board** switch to show the requests as a list or as a board grouped by status: **Pending**, **Resolved**, or **Cancelled**. Switch the scope to **Mine** to see only the requests assigned to you or to one of your groups.

The list is sorted by **Deadline**: open requests with a deadline first, the nearest at the top, then open requests without a deadline, then closed requests. Click **Requested** to see the newest requests first. On each page, the requests you can review come first.

A pending request you can't review shows **Review** disabled. Hover over it to see why: the request is assigned to other users or groups, your role can't review approvals in its namespace, or its execution is no longer available.

![The Approvals list with a pending request whose Review button is disabled, and the tooltip Only security-lead@example.com can review this approval](./approvals-review-disabled.png)

Click a request's title to open its approval page, with its details and timeline. Once the request is decided, the page shows the decision, the reviewer, their comment, and the values they entered in the review inputs. The input values are shown only to users who can read the execution.

Click **Review**, on a list row or a board card, to open the execution with the review dialog. After the decision, **Back to Approvals** returns to the list. On the execution page, the banner of a paused execution offers **Open approval** and **Review**.

To cancel pending requests in bulk, select them and click **Cancel request**. Each request ends without a decision: no decision branch runs, and its execution ends in `CANCELLED`. The cancellations run in the background and report their progress in the notifications bell. Requests that can't be cancelled, for example because they're already closed or you aren't allowed to cancel them, are left untouched and listed with the reason.

To delete resolved or cancelled requests, select them and click **Delete**, or delete a request from its approval page. A pending request can't be deleted: cancel it first. **Delete** is unavailable while the selection includes a pending request, and the API refuses a delete call that includes one.

The Approvals page requires the `LIST` action on the `CASE` permission, opening a request requires `VIEW`, and deleting one requires `DELETE`.

From the API, cancel requests and check which ones you may review by approval case ID, up to 100 IDs per call. The cancel response lists each refused request with the reason in `refusals`, and returns the `operationId` of the background operation. Delete closed requests with the cases endpoint:

```bash
# Cancel pending requests without a decision
curl -X POST "https://{host}/api/v1/{tenant}/cases/approvals/cancel/by-ids" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '["{caseId1}", "{caseId2}"]'

# Delete resolved or cancelled requests
curl -X POST "https://{host}/api/v1/{tenant}/cases/by-ids/delete" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '["{caseId1}", "{caseId2}"]'

# List the requests the caller may review
curl -X POST "https://{host}/api/v1/{tenant}/cases/approvals/reviewable/by-ids" \
  -H "Authorization: Bearer {token}" \
  -H "Content-Type: application/json" \
  -d '["{caseId1}", "{caseId2}"]'
```

Of the IDs you send, the `reviewable/by-ids` response lists the requests you can review in `reviewable`, and the other pending ones in `refusals`, each with its `reason`: `NOT_ASSIGNEE`, `NO_REVIEW_PERMISSION`, or `UNAVAILABLE`. For `NOT_ASSIGNEE`, `users` and `groups` list the assignees:

```json
{
  "reviewable": [],
  "refusals": [
    {
      "caseId": "69s0BWdvanPhiKMCxDEQz2",
      "reason": "NOT_ASSIGNEE",
      "namespace": "platform.catalog",
      "users": ["security-lead@example.com"],
      "groups": []
    }
  ]
}
```

## Chain several sign-offs

A later `Approval` task in the same execution can add its request to an earlier approval case by passing the earlier task's `caseId` as `case.id`. The requests are reviewed one after the other, and the case keeps the full history in one timeline.

The following flow needs the team lead's approval, then the CTO's:

```yaml
id: purchase_request
namespace: company.team

tasks:
  - id: lead_approval
    type: io.kestra.plugin.core.flow.Approval
    title: Purchase request
    assignment:
      groups:
        - Team Leads

  - id: cto_approval
    type: io.kestra.plugin.core.flow.Approval
    title: Purchase request
    assignment:
      users:
        - cto@company.com
    case:
      id: "{{ outputs.lead_approval.caseId }}"

  - id: order
    type: io.kestra.plugin.core.log.Log
    message: "Approved by {{ outputs.lead_approval.by }} and {{ outputs.cto_approval.by }}"
```

When the second request joins the case:

- The case reopens if the first decision resolved it.
- The new task's assignees replace the previous ones, and the previous assignees become watchers.
- The case deadline restarts from the new request's `timeout` or `case.sla`.

`case.id` must name an approval case of the same execution that isn't cancelled.

## Notifications

When a request has an approval case, the case notifies its assignees and watchers in the app, like any [case](../cases/index.md#notifications).

When a request has no approval case, Kestra sends in-app notifications directly: to each assignee when the request opens, and to the requester when it's decided. Set `inAppNotification: false` to turn these off.

The requester is the user who started the execution from the UI, the API, an App, or a case action. An execution started by a schedule, a webhook, or a Flow trigger has no requester. To notify someone outside Kestra, add a notification task to `onWait`, `onApprove`, or `onDeny`.

## Review from an App

[Apps](../../04.scalability/apps/index.md) can show an approval request to reviewers outside the Kestra UI:

- The `ApprovalReview` block shows the review inputs, a comment field, and the two decision buttons.
- The `CancelApprovalRequestButton` block cancels the request without a decision.
- The `APPROVED`, `DENIED`, and `EXPIRED` stages show what happened after the decision. `APPROVED` applies until the execution ends, then `SUCCESS` or `FAILURE` takes over.

The following App lets users request a deployment with the `deploy_to_production` flow above, review it, and see the result:

```yaml
id: deploy_review
type: io.kestra.plugin.ee.apps.Execution
displayName: Production deployment
namespace: company.team
flowId: deploy_to_production
access:
  type: PRIVATE

layout:
  - on: OPEN
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: "## Request a production deployment"
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionForm
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionButton
        text: Request deployment

  - on: CREATED
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Loading
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: PAUSE
    task: approve_deploy
    blocks:
      - type: io.kestra.plugin.ee.apps.execution.blocks.Inputs
      - type: io.kestra.plugin.ee.apps.execution.blocks.ApprovalReview
      - type: io.kestra.plugin.ee.apps.execution.blocks.CancelApprovalRequestButton
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: APPROVED
    task: approve_deploy
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: "## Deployment approved, deploying {{ inputs.version }} now"
      - type: io.kestra.plugin.ee.apps.execution.blocks.Logs
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: DENIED
    task: approve_deploy
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: ERROR
        content: The deployment was denied.

  - on: EXPIRED
    task: approve_deploy
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: WARNING
        content: The request expired before anyone reviewed it.

  - on: SUCCESS
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: SUCCESS
        content: "Version {{ inputs.version }} is deployed."
      - type: io.kestra.plugin.ee.apps.execution.blocks.Logs
```

The App needs a layout for each stage the execution goes through:

- `OPEN` shows the flow's inputs and starts the execution.
- `CREATED` shows while the execution starts. The `Approval` task pauses the execution right away, and the App only switches layout when the page refreshes, so add an `AutoRefresh` block. Without it, the App stays on `CREATED`.
- `PAUSE` shows the request to the reviewer. Its `AutoRefresh` block switches the App to the outcome when someone decides from the **Approvals** page or the Kestra UI instead of the App.
- `APPROVED` shows after an approval while the `onApprove` tasks run. Its `AutoRefresh` block switches the App to `SUCCESS` when the execution ends.
- `SUCCESS` shows once the execution ends. Without it, the App shows an empty page after **Approve**.
- `DENIED` shows after a denial and stays after the execution ends in `CANCELLED`.
- `EXPIRED` shows when the request reaches its `timeout` without a decision. Without it, the App shows an empty page.

![The App's PAUSE layout, with the version input, a comment field, and the Approve, Deny, and Cancel request buttons](./approvals-app-review.png)

`task` binds a layout to one `Approval` task when the flow has several. To review from the App, open it as one of the users in the flow's `assignment`.

`ApprovalReview` checks `REVIEW` and the `assignment` the same way as the Kestra UI.

<!-- Approvals list sort and disabled Review (kestra-ee#12786, PR #13123) live-verified 2026-12-14 on EE develop (:8092, image 2026-12-08), tenant docs-infra: Deadline header sorted by default; an approval assigned to another user showed Review disabled with "Only <user> can review this approval."; reviewable/by-ids returned the refusal as shown (assignee masked). Reasons NO_REVIEW_PERMISSION and UNAVAILABLE from CasesController and en.json. -->

<!-- case.deduplicationKey drafted 2026-12-14 from kestra#23625 3f25d3b (Approval.CaseConfig) and kestra-ee#13383 35b2c74 (ApprovalCaseDeduplication, EEApprovalRequestHandler: case.id wins, reassign on takeover); scope rechecked 2026-12-28 on kestra-ee develop ApprovalCaseDeduplication (same tenant/namespace/flow/key, correlation id excludes own execution tree). TODO(runtime test). -->
