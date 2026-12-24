---
title: "Check Changes Against an OPA Policy in Kestra"
h1: Check a Change Against an Open Policy Agent Policy Before Applying It
sidebarTitle: OPA Policy Check
icon: /src/contents/docs/icons/padlock.svg
stage: Intermediate
topics:
  - Integrations
  - DevOps
editions: ["EE", "Cloud"]
description: Publish a Rego policy to Open Policy Agent from a Kestra flow, evaluate a firewall change request against it, and stop the flow with the policy's reasons when the change is denied.
---

Evaluate a change request against an [Open Policy Agent](https://www.openpolicyagent.org/) (OPA) policy, and stop the flow before it applies a change that the policy denies.

This guide uses a firewall change request as the example: a source network, a port, and a change ticket. The same pattern works for any change that a flow applies, such as a cloud resource, a user's access, or a deployment. Two flows split the work:

1. `publish_firewall_policy` uploads the Rego policy to OPA with the [`Upload`](/plugins/plugin-ee-opa) task. Run it whenever the policy changes.
2. `check_firewall_change` evaluates each request with the [`Evaluate`](/plugins/plugin-ee-opa) task and fails with the policy's reasons when the request is denied. An allowed request then waits for a reviewer's [approval](../../05.workflow-components/23.approvals/index.md) before the change is applied.

OPA policies and Kestra [Policies](../../07.enterprise/02.governance/policies/index.md) are different things. The OPA policy decides whether a change request is allowed. A Kestra Policy governs how flows are configured. This guide uses one to give every OPA task the server's address.

## Prerequisites

- The OPA plugin, available in the Enterprise Edition.
- An OPA server that your workers can reach, for example `openpolicyagent/opa` started with `run --server`. The examples use `http://opa:8181`. Replace it with your server's address.
- The `POLICY` permission on the `company.security` namespace, to create the Kestra Policy below.

## Set the OPA server address once

Instead of repeating `url` in every OPA task, create a Kestra Policy on the `company.security` namespace that adds it to each task of the OPA plugin. In the UI, open **Namespaces**, select `company.security`, open its **Policies** tab, and create:

```yaml
id: opa-server
description: OPA server for the security flows.
enforcement: ACTIVE
rules:
  - type: io.kestra.plugin.ee.rules.Add
    on: PLUGIN
    where:
      - field: type
        operator: STARTS_WITH
        value: io.kestra.plugin.ee.opa
    values:
      url: http://opa:8181
```

The rule applies to every flow in `company.security` and its child namespaces. A task that sets its own `url` keeps it. If your OPA server requires a bearer token, add `token: "{{ secret('OPA_TOKEN') }}"` to `values` so that no flow holds it.

## Publish the policy

The OPA policy denies a change that opens SSH or RDP to the whole internet, and any change without a `CHG` ticket. Each `deny` rule adds a message that explains the reason:

```yaml
id: publish_firewall_policy
namespace: company.security

tasks:
  - id: upload
    type: io.kestra.plugin.ee.opa.policy.Upload
    policyId: firewall-change
    policy: |
      package firewall.change

      deny contains msg if {
        input.source == "0.0.0.0/0"
        input.port in {22, 3389}
        msg := sprintf("port %d must not be open to the internet", [input.port])
      }

      deny contains msg if {
        not startswith(input.ticket, "CHG")
        msg := "the change needs a CHG ticket"
      }
```

`Upload` creates the policy, or replaces it when a policy with the same `policyId` already exists. To keep the Rego file in Git instead, store it as a [namespace file](../../06.concepts/02.namespace-files/index.md) and set `policy: "{{ read('firewall-change.rego') }}"`.

## Check a change request

This flow takes the change request as inputs, asks OPA for the `deny` messages of the `firewall.change` package, and fails when OPA returns any, or when OPA has no such rule. When OPA returns none, the flow waits for a reviewer before applying the change:

```yaml
id: check_firewall_change
namespace: company.security

inputs:
  - id: source
    type: STRING
    defaults: 0.0.0.0/0
  - id: port
    type: INT
    defaults: 22
  - id: ticket
    type: STRING
    defaults: none

tasks:
  - id: check
    type: io.kestra.plugin.ee.opa.policy.Evaluate
    policyPath: firewall/change/deny
    input: "{{ {'source': inputs.source, 'port': inputs.port, 'ticket': inputs.ticket} | toJson }}"

  - id: gate
    type: io.kestra.plugin.core.execution.Assert
    errorMessage: "{{ outputs.check.defined ? 'Policy denied the change: ' ~ (outputs.check.result | join('; ')) : 'OPA returned no result for firewall/change/deny. Check policyPath and that the policy is published.' }}"
    conditions:
      - "{{ outputs.check.defined }}"
      - "{{ (outputs.check.result ?? []) | length == 0 }}"

  - id: approve
    type: io.kestra.plugin.core.flow.Approval
    timeout: P1D
    commentRequired: ON_DENY
    onApprove:
      - id: apply
        type: io.kestra.plugin.core.log.Log
        message: "Opening port {{ inputs.port }} from {{ inputs.source }} ({{ inputs.ticket }}), approved by {{ outputs.approve.by }}"

outputs:
  - id: denial_reasons
    type: STRING
    value: "{{ (outputs.check.result ?? []) | join('; ') }}"
```

The `denial_reasons` flow output joins the deny messages into one line, so an App can show them to the requester. Kestra sets flow outputs even when the execution fails.

The flow editor shows two warnings for this flow, `Missing property "url"` and `Incorrect type. Expected "Input document"`. Both are expected: the Policy adds `url` when the flow runs, and `input` is a JSON expression instead of a map, as explained in [Keep number types in the input](#keep-number-types-in-the-input). To see the `url` the Policy adds, open **Policies** in the editor and turn on **Mutation preview**:

![The flow editor with Mutation preview turned on, showing the url line that the opa-server Policy adds to the check task](./opa-policy-mutation-preview.png)

Execute the flow with the default inputs. The `gate` task fails, and its log shows both reasons:

```
Policy denied the change: port 22 must not be open to the internet; the change needs a CHG ticket
```

Execute it with `source` set to `10.0.0.0/8`, `port` to `443`, and `ticket` to `CHG-1042`. The policy returns no message, so the execution pauses on the `approve` task:

![A paused check_firewall_change execution: check and gate succeeded, and approve is waiting for a review](./opa-approval-paused.png)

Select **Review**, then **Approve**. A comment is only required to deny, because the task sets `commentRequired: ON_DENY`:

![The Review dialog of the approve task, with a comment field and Deny and Approve buttons](./opa-approval-review.png)

The `apply` task runs and logs who approved the change. In a real flow, replace it with the task that makes the change, for example the Palo Alto Networks or Fortinet policy tasks listed in [Security Automation](../index.mdx#network-security). Reviewers can also find the pending request on the [**Approvals**](../../07.enterprise/02.governance/approvals/index.md) page, where its timeline records who decided and when, and in the [audit logs](../../07.enterprise/02.governance/06.audit-logs/index.md).

### How the check reads the policy

`policyPath` tells `Evaluate` which value to ask OPA for. It's the package name with its dots replaced by slashes, followed by the rule name: the package `firewall.change` and its rule `deny` give `firewall/change/deny`. `Evaluate` sends the request to `/v1/data/firewall/change/deny` on the OPA server, with `input` as the request's input document.

The `check` task's outputs depend on what OPA returns:

| Case | `result` | `defined` |
|---|---|---|
| The policy denies the change | `["port 22 must not be open to the internet", "the change needs a CHG ticket"]` | `true` |
| The policy allows the change | `[]` | `true` |
| No rule at `policyPath`, for example a typo or a policy that was never published | Not set | `false` |

A `deny contains msg` rule builds a set of messages, so `result` is empty when no rule matches, and the `gate` task lets the change through to review. When OPA has no rule at the path, it returns no `result` at all. The first condition of `gate` catches that case, so a mistyped `policyPath` stops the flow with a message that names the cause, instead of an error about a missing `result`. `outputs.check.response` holds OPA's full response, including `decision_id` when OPA logs decisions.

### Keep number types in the input

Write `input` as a single expression that ends with the [`toJson`](../../expressions/03.filters/01.json/index.mdx#tojson) filter, as above. If you write `input` as a YAML map with one expression per value, such as `port: "{{ inputs.port }}"`, each value is sent to OPA as a string. The policy then compares the string `"22"` with the number `22`, the port rule never matches, and the change passes that check.

### Simple rules without OPA

For a rule that only looks at the inputs, such as "the ticket starts with `CHG`", a flow [check](../../05.workflow-components/07.checks/index.md) blocks the execution before any task runs, without an OPA server. Use OPA when the rules are shared across tools, change often, or need data beyond the inputs.

## Let other teams request changes from an App

The teams that need a firewall change often don't use Kestra. An [App](../../07.enterprise/04.scalability/apps/index.md) gives them a form to submit the request, shows the policy's reasons when it's denied, and lets the security team review it on the same page. Create this App in `company.security`:

```yaml
id: firewall-change-request
namespace: company.security
type: io.kestra.plugin.ee.apps.Execution
flowId: check_firewall_change
displayName: Request a firewall change
description: Ask to open a port. The OPA policy checks the request, then the security team reviews it.
access:
  type: PRIVATE

layout:
  - on: OPEN
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: "## Request a firewall change\nEnter the source network, the port, and the change ticket."
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionForm
      - type: io.kestra.plugin.ee.apps.execution.blocks.CreateExecutionButton
        text: Submit request

  - on: CREATED
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Loading
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: RUNNING
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Loading
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: PAUSE
    task: approve
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: "## The policy allows this change\nIt now waits for a review by the security team."
      - type: io.kestra.plugin.ee.apps.execution.blocks.Inputs
      - type: io.kestra.plugin.ee.apps.execution.blocks.ApprovalReview
      - type: io.kestra.plugin.ee.apps.execution.blocks.CancelApprovalRequestButton
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: APPROVED
    task: approve
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Markdown
        content: "## Approved\nApplying the change now."
      - type: io.kestra.plugin.ee.apps.core.blocks.AutoRefresh

  - on: DENIED
    task: approve
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: ERROR
        content: The security team denied the change.

  - on: EXPIRED
    task: approve
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: WARNING
        content: Nobody reviewed the request within a day. Submit it again.

  - on: SUCCESS
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: SUCCESS
        content: "Port {{ inputs.port }} is open from {{ inputs.source }} ({{ inputs.ticket }})."

  - on: FAILURE
    blocks:
      - type: io.kestra.plugin.ee.apps.core.blocks.Alert
        style: ERROR
        content: The policy denied the change. Fix the request and submit it again.
      - type: io.kestra.plugin.ee.apps.execution.blocks.Outputs
```

Each layout matches a stage of the execution:

- `OPEN` shows the flow's inputs as a form.
- `CREATED` and `RUNNING` show a loading indicator while OPA evaluates the request. `AutoRefresh` switches the page to the next stage.
- `FAILURE` shows the policy's reasons from the `denial_reasons` flow output when the `gate` task fails.
- `PAUSE` shows the request and the review to the security team. `ApprovalReview` shows the comment field and the **Approve** and **Deny** buttons, and checks the reviewer's rights the same way as the Kestra UI. To limit who can decide, add an `assignment` to the `approve` task. See [Review from an App](../../07.enterprise/02.governance/approvals/index.md#review-from-an-app).
- `APPROVED`, `DENIED`, and `EXPIRED` show the decision. `SUCCESS` confirms the change once the `apply` task ends.

Open the App from **Apps** and submit the default request. The policy denies it, and the App lists both reasons:

![The App after a denied request, with an error alert and the denial_reasons output: port 22 must not be open to the internet; the change needs a CHG ticket](./opa-app-denied.png)

Submit a new request with `10.0.0.0/8`, `443`, and `CHG-1042`. The policy allows it, and the App shows the request with the review:

![The App's PAUSE layout: the policy allows this change, the request inputs port 443, source 10.0.0.0/8, and ticket CHG-1042, a comment field, and the Approve, Deny, and Cancel request buttons](./opa-app-review.png)

As a reviewer, click **Approve**. The App confirms `Port 443 is open from 10.0.0.0/8 (CHG-1042).` To list the App in a catalog or share it with a group, see [Apps](../../07.enterprise/04.scalability/apps/index.md).

## Other OPA tasks

The OPA plugin also lists and deletes policies, and compiles a query with partial evaluation. See the [plugin documentation](/plugins/plugin-ee-opa) for every property.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092) with plugin-ee-opa 1.3.5 against openpolicyagent/opa:latest on the compose network (http://docs-opa-test:8181 in the test, shown as http://opa:8181 here and masked in the mutation-preview screenshot). Namespace Policy opa-server (POST /api/v1/dev/namespaces/company.security/policies, x-yaml, 201) injected url into Upload and Evaluate (flows saved and ran without url). Results: default inputs denied with both messages; 10.0.0.0/8:443 CHG-1042 paused on approve, approved via POST .../actions/review?decision=APPROVE, apply logged "approved by"; 0.0.0.0/0:3389 CHG-7 denied for the port only (earlier run). Per-value map sent port as "22". read('firewall-change.rego') from a namespace file verified. Editor warnings observed as quoted. Not tested: token injection (test OPA had no auth), audit log entry. App re-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT) with openpolicyagent/opa:latest as alias opa: default request -> FAILURE layout with the denial_reasons flow output (flow outputs are set on failure); 10.0.0.0/8:443 CHG-1042 -> PAUSE layout with Inputs and ApprovalReview, Approve -> SUCCESS alert text as quoted. Task outputs aren't available in App block content (Application Error), hence the flow output. -->

<!-- gate rework live-verified 2026-12-15 on EE develop (:8092, dev tenant) with plugin-ee-opa against openpolicyagent/opa:latest (alias opa), url set per task (token lacks POLICY). Wrong policyPath: Evaluate outputs {"defined":false,"response":{}}; the old gate already failed closed but with "Unable to find `result`"; the new gate fails with the defined message, denial_reasons renders empty. Denied and allowed outputs as in the table (captured with a Log of outputs.check | toJson). Allowed request passes the gate. Screenshots predate the change but show the same task ids. -->
