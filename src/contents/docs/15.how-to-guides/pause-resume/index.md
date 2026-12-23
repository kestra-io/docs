---
title: Pause and Resume Flows in Kestra
h1: How to Pause a Workflow and Resume It on Demand
description: Pause and resume Kestra workflow executions on demand. Use manual triggers, scheduled waits, and approval gates to control flow progression at runtime.
icon: /src/contents/docs/icons/tutorial.svg
stage: Getting Started
topics:
  - Kestra Concepts
---

How to Pause and Resume your flows.

:::alert{type="info"}
When a person has to approve or deny what happens next, use the [`Approval` task](../../05.workflow-components/23.approvals/index.md) instead. It runs different tasks for each decision and records the reviewer's comment.
:::

Here are common scenarios where the Pause and Resume feature is particularly useful:
1. **Output Validation**: you can pause a workflow to check the logs and view the generated outputs before processing downstream tasks.
2. **Manual Approval**: the execution can wait for manual approval, e.g. after validating that a file has been correctly uploaded to an external system.
3. **Human-in-the-loop**: you can pause a workflow execution to perform a human task before resuming the execution, e.g. to validate a trained machine learning model before deploying it to production.

## How to pause and resume a workflow

```yaml
id: pause_resume
namespace: company.team

tasks:
  - id: pause
    type: io.kestra.plugin.core.flow.Pause

  - id: after_pause
    type: io.kestra.plugin.core.log.Log
    message: Execution has been resumed!
```

The `Pause` task will pause the execution and the `Log` task will run only once the workflow has been resumed.

## Pause and resume a workflow from the UI

You can either use the [Pause](/plugins/core/flow/io.kestra.plugin.core.flow.pause) task or pause a running execution with **Pause** at the top of the execution page. Once the execution is paused, inspect the logs and outputs, then click **Resume** at the top of the execution page:

![A paused execution's Overview tab, with Resume at the top of the page highlighted](./pause_resume.png)

## Bulk-resuming paused workflows

You can bulk-resume paused workflows from the `Executions` page: select the executions you want to resume, open the **Bulk actions** menu (**⋮**), and select **Resume**:

![Four paused executions selected on a flow's Executions tab, with the bulk actions menu open and Resume highlighted](./pause_resume2.png)

This feature is useful when you have multiple paused workflows and want to resume them all at once.

**Resume** also resumes executions stopped at a debug breakpoint (`BREAKPOINT` state), so you can select paused and breakpoint executions together. A breakpoint execution resumed this way has all of its remaining breakpoints removed and runs to the end. To keep stopping at later breakpoints, open the execution and resume it on its own, choosing which breakpoints to keep.

:::alert{type="warning"}
Select only executions in the `PAUSED` or `BREAKPOINT` state. If any selected execution is in another state, or is in `BREAKPOINT` without a breakpoint set, nothing is resumed and Kestra lists the executions to remove from the selection.
:::

To bulk-resume through the API, use `POST /api/v1/{tenant}/executions/resume/by-ids` with a list of execution IDs, or `POST /api/v1/{tenant}/executions/resume/by-query` with [query filters](../../api-reference/04.query-filters.md). Both handle `PAUSED` and `BREAKPOINT` executions the same way as the **Resume** bulk action.


### Manual Approval Process

Below, you can see an example of a workflow that sends a Slack message requesting approval for a vacation request to a manager. The workflow execution is paused until the manager resumes it with custom input values. Those input values indicate whether the request was approved and the reason for the decision.

```yaml
id: vacation_approval_process
namespace: company.team

inputs:
  - id: request.name
    type: STRING
    defaults: Rick Astley

  - id: request.start_date
    type: DATE
    defaults: 2024-07-01

  - id: request.end_date
    type: DATE
    defaults: 2024-07-07

  - id: slack_webhook_uri
    type: URI
    defaults: https://kestra.io/api/mock

tasks:
  - id: sendApprovalRequest
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ inputs.slack_webhook_uri }}"
    messageText: "Validate holiday request for {{ inputs.request.name }}. To approve the request, click on the `Resume` button here http://localhost:8080/ui/executions/{{flow.namespace}}/{{flow.id}}/{{execution.id}}"

  - id: waitForApproval
    type: io.kestra.plugin.core.flow.Pause
    inputs:
      - id: approved
        description: Approve the request?
        type: BOOL
        defaults: true
      - id: reason
        description: Reason for approval or rejection?
        type: STRING
        defaults: Approved

  - id: approve
    type: io.kestra.plugin.core.http.Request
    uri: https://kestra.io/api/mock
    method: POST
    contentType: application/json
    body: "{{ inputs.request }}"

  - id: log
    type: io.kestra.plugin.core.log.Log
    message: Status is {{ outputs.waitForApproval.inputs.reason }}. Process finished with {{ outputs.approve.body }}
```

When you click on the `Resume` button in the UI, you will be prompted to provide the approval status and the reason for their decision. The workflow will then continue with the provided input values.

![The Resume execution dialog for the vacation approval flow, with approved turned on and a reason filled in](./pause_resume_1.png)

After the execution resumes, downstream tasks read the values entered at resume time from the `inputs` output of the `Pause` task, for example `{{ outputs.waitForApproval.inputs.reason }}`:

![The Input/Output tab of a resumed execution, showing the Pause task's inputs, its deprecated onResume copy, and resumed details, with the expression outputs.waitForApproval.inputs.reason previewed on the right](./pause_resume_2.png)

### Who resumed the execution

In Enterprise Edition, the `Pause` task records the identity of whoever resumed the execution in `outputs.<taskId>.resumed.by`. Reference it in downstream tasks to capture the approver:

```yaml
  - id: log_approver
    type: io.kestra.plugin.core.log.Log
    message: "Approved by {{ outputs.wait_for_approval.resumed.by }}"
```

`resumed.by` is set when the execution is resumed from the Kestra UI, the API, or an App. For service accounts it contains the service account name; for standard users it contains the username.

In the open-source edition, including with basic authentication, Kestra doesn't record who resumed the execution, so `resumed` has no `by` key and the expression above fails. Add a fallback to keep the task from failing:

```yaml
  - id: log_approver
    type: io.kestra.plugin.core.log.Log
    message: "Approved by {{ outputs.wait_for_approval.resumed.by ?? 'unknown' }}"
```

`resumed` also holds `on`, when the execution was resumed, and `to`, the state the `Pause` task ended in.

## Pause for days or weeks

Kestra stores a paused execution and its remaining `pauseDuration`, so a pause can last days or weeks and survives a restart of Kestra.

When someone resumes the execution before `pauseDuration` runs out, the `Pause` task succeeds. Its `behavior` property only applies when the duration runs out.

To start another flow once the paused flow finishes, use a [Flow trigger](../../05.workflow-components/07.triggers/02.flow-trigger/index.md) on the paused flow's final state, such as `SUCCESS`. There is no resumed state: resuming moves the execution from `PAUSED` back to `RUNNING`, and a Flow trigger listening to `RUNNING` also fires when the execution starts.
