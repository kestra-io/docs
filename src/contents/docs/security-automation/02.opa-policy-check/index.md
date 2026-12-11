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

OPA policies and Kestra [Policies](../../07.enterprise/02.governance/policies/index.md) are different things. The OPA policy decides whether a change request is allowed. A Kestra Policy governs how flows are configured: this guide uses one to give every OPA task the server's address.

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

This flow takes the change request as inputs, asks OPA for the `deny` messages of the `firewall.change` package, and fails when there's at least one. When there's none, it waits for a reviewer before applying the change:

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
    errorMessage: "Policy denied the change: {{ outputs.check.result | join('; ') }}"
    conditions:
      - "{{ outputs.check.result | length == 0 }}"

  - id: approve
    type: io.kestra.plugin.core.flow.Approval
    timeout: P1D
    commentRequired: ON_DENY
    onApprove:
      - id: apply
        type: io.kestra.plugin.core.log.Log
        message: "Opening port {{ inputs.port }} from {{ inputs.source }} ({{ inputs.ticket }}), approved by {{ outputs.approve.by }}"
```

`policyPath` is the path under OPA's `/v1/data` API: the package `firewall.change` and its rule `deny`, joined with slashes. The `result` output holds the rule's value, here the list of deny messages.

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

The `apply` task runs and logs who approved the change. In a real flow, replace it with the task that makes the change, for example the Palo Alto Networks or Fortinet policy tasks listed in [Security Automation](../index.mdx#network-security). Reviewers can also find the pending request on the [**Approvals**](../../07.enterprise/02.governance/approvals/index.md) page, where its timeline records who decided and when. The [audit logs](../../07.enterprise/02.governance/06.audit-logs/index.md) also record the decision and the reviewer.

To start the check from a form instead of the **Execute** dialog, put the flow behind an [App](../../07.enterprise/04.scalability/apps/index.md).

### Keep number types in the input

Write `input` as a single expression that ends with the [`toJson`](../../expressions/03.filters/01.json/index.mdx#tojson) filter, as above. If you write `input` as a YAML map with one expression per value, such as `port: "{{ inputs.port }}"`, each value is sent to OPA as a string. The policy then compares the string `"22"` with the number `22`, the port rule never matches, and the change passes that check.

### Simple rules without OPA

For a rule that only looks at the inputs, such as "the ticket starts with `CHG`", a flow [check](../../05.workflow-components/07.checks/index.md) blocks the execution before any task runs, without an OPA server. Use OPA when the rules are shared across tools, change often, or need data beyond the inputs.

## Other OPA tasks

The OPA plugin also lists and deletes policies, and compiles a query with partial evaluation. See the [plugin documentation](/plugins/plugin-ee-opa) for every property.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092) with plugin-ee-opa 1.3.5 against openpolicyagent/opa:latest on the compose network (http://docs-opa-test:8181 in the test, shown as http://opa:8181 here and masked in the mutation-preview screenshot). Namespace Policy opa-server (POST /api/v1/dev/namespaces/company.security/policies, x-yaml, 201) injected url into Upload and Evaluate (flows saved and ran without url). Results: default inputs denied with both messages; 10.0.0.0/8:443 CHG-1042 paused on approve, approved via POST .../actions/review?decision=APPROVE, apply logged "approved by"; 0.0.0.0/0:3389 CHG-7 denied for the port only (earlier run). Per-value map sent port as "22". read('firewall-change.rego') from a namespace file verified. Editor warnings observed as quoted. Not tested: token injection (test OPA had no auth), Apps, audit log entry. -->
