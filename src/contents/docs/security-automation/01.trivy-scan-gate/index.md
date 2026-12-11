---
title: "Gate Deployments on Trivy Scan Findings in Kestra"
h1: Fail a Flow on Critical Vulnerabilities and Misconfigurations with Trivy
sidebarTitle: Trivy Scan Gate
icon: /src/contents/docs/icons/padlock.svg
stage: Intermediate
topics:
  - Integrations
  - DevOps
description: Scan a container image or Terraform code with Trivy in a Kestra flow, count the critical findings from the JSON report, and fail the flow before a vulnerable image or misconfigured infrastructure ships.
---

Scan a container image or infrastructure-as-code files with [Trivy](https://trivy.dev/), and fail the flow when the scan finds critical issues.

Put one of these flows in front of a deployment, run it from your CI pipeline, or schedule it against the images you already run. Each flow has three main tasks:

1. [`TrivyCLI`](/plugins/plugin-trivy) runs the scan and saves the JSON report as an output file.
2. [`OutputValues`](/plugins/core/output/io.kestra.plugin.core.output.outputvalues) counts the findings in the report with the [`jq`](../../expressions/03.filters/01.json/index.mdx#jq) filter.
3. [`Assert`](/plugins/core/execution/io.kestra.plugin.core.execution.assert) fails the execution when the count isn't zero, with an error message that names what it found.

## Prerequisites

- A Kestra instance whose workers can run Docker containers. `TrivyCLI` runs the `ghcr.io/aquasecurity/trivy` image with the [Docker task runner](../../task-runners/04.types/02.docker-task-runner/index.md) by default.
- Network access from the container to download the image you scan and Trivy's vulnerability database.

## Fail on critical vulnerabilities in an image

This flow scans the image given as an input for `HIGH` and `CRITICAL` vulnerabilities, and fails when it finds a critical one. It also runs every morning, so the images you already deployed are rescanned against new vulnerabilities:

```yaml
id: trivy_image_gate
namespace: company.security

inputs:
  - id: image
    type: STRING
    defaults: alpine:3.10
    searchable: true

concurrency:
  limit: 1

tasks:
  - id: scan
    type: io.kestra.plugin.trivy.cli.TrivyCLI
    containerImage: ghcr.io/aquasecurity/trivy:0.77.0
    retry:
      type: constant
      maxAttempts: 3
      interval: PT30S
    commands:
      - trivy image --scanners vuln --severity HIGH,CRITICAL --format json --output report.json {{ inputs.image }}
    outputFiles:
      - report.json

  - id: summary
    type: io.kestra.plugin.core.output.OutputValues
    values:
      critical: "{{ read(outputs.scan.outputFiles['report.json']) | jq('[.Results[]?.Vulnerabilities[]? | select(.Severity == \"CRITICAL\")] | length') | first }}"
      high: "{{ read(outputs.scan.outputFiles['report.json']) | jq('[.Results[]?.Vulnerabilities[]? | select(.Severity == \"HIGH\")] | length') | first }}"

  - id: label
    type: io.kestra.plugin.core.execution.Labels
    labels:
      critical_vulnerabilities: "{{ outputs.summary.values.critical }}"

  - id: gate
    type: io.kestra.plugin.core.execution.Assert
    errorMessage: "{{ inputs.image }} has {{ outputs.summary.values.critical }} critical and {{ outputs.summary.values.high }} high vulnerabilities"
    conditions:
      - "{{ outputs.summary.values.critical | number == 0 }}"

errors:
  - id: alert
    type: io.kestra.plugin.core.log.Log
    level: ERROR
    message: "{{ inputs.image }} failed the image gate (critical vulnerabilities: {{ outputs.summary.values.critical ?? 'unknown' }})"

outputs:
  - id: critical
    type: INT
    value: "{{ outputs.summary.values.critical }}"
  - id: high
    type: INT
    value: "{{ outputs.summary.values.high }}"

triggers:
  - id: nightly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 6 * * *"
```

Execute the flow with the default `alpine:3.10`, an old image with a known critical vulnerability. The `gate` task fails with:

```
alpine:3.10 has 1 critical and 0 high vulnerabilities
```

Then the `alert` task in `errors` logs `alpine:3.10 failed the image gate (critical vulnerabilities: 1)`. Replace it with the notification your team uses, such as a [Slack](/plugins/plugin-slack) message, or open a ticket with the [Jira](/plugins/plugin-jira) plugin.

![A failed trivy_image_gate execution in the Gantt view, with the critical_vulnerabilities: 1 label, the searchable image input, the failed gate task, and the alert task that ran in the errors branch](./trivy-gate-failed.png)

Execute it again with a current image, such as `alpine:3.21`. The gate passes, and the `critical` and `high` flow outputs return `0` and the number of high vulnerabilities.

What each part adds:

- **`containerImage`** pins the Trivy version, so a new Trivy release doesn't change the results between two scans of the same image.
- **[`retry`](../../05.workflow-components/12.retries/index.md)** reruns the scan when a network error interrupts the image or vulnerability database download.
- **[`concurrency`](../../05.workflow-components/14.concurrency/index.md)** runs one scan at a time. Each scan downloads the vulnerability database, so parallel scans multiply that download.
- **[`searchable: true`](../../05.workflow-components/05.inputs/index.md#searchable-inputs)** on the input lets you find every scan of an image from the **Executions** list.
- **The [`Labels`](/plugins/core/execution/io.kestra.plugin.core.execution.labels) task** records the critical count on the execution, so you can filter the **Executions** list for scans that found critical vulnerabilities.
- **Flow [`outputs`](../../05.workflow-components/06.outputs/index.md)** keep the counts on the execution, also when the gate fails, so the pipeline or flow that started the scan can read them.
- **[`errors`](../../05.workflow-components/11.errors/index.md)** runs the alert only when a task fails.

`OutputValues` stores each value as a string, so the condition converts the count with the [`number`](../../expressions/03.filters/02.collections/index.mdx#number) filter before comparing it.

The `report.json` output file of the `scan` task holds the full report, with the CVE IDs, affected packages, and fixed versions. Open it from the **Input/Output** tab of the execution, or pass it to a later task, for example to attach it to a ticket.

:::alert{type="info"}
In the Enterprise Edition, pin the Trivy version for every flow at once with a namespace [Policy](../../07.enterprise/02.governance/policies/index.md) instead of setting `containerImage` on each task. An `Add` rule with `on: PLUGIN`, a `where` condition on `type` equal to `io.kestra.plugin.trivy.cli.TrivyCLI`, and `containerImage` in `values` applies to every Trivy task in the namespace and its children.
:::

## Fail on misconfigurations in Terraform code

`trivy config` checks infrastructure-as-code files, such as Terraform, Kubernetes manifests, and Dockerfiles, against Trivy's misconfiguration rules. This flow writes a Terraform file into the task's working directory with `inputFiles` and scans it:

```yaml
id: trivy_iac_gate
namespace: company.security

tasks:
  - id: scan
    type: io.kestra.plugin.trivy.cli.TrivyCLI
    inputFiles:
      main.tf: |
        resource "aws_s3_bucket" "reports" {
          bucket = "company-reports"
        }

        resource "aws_s3_bucket_public_access_block" "reports" {
          bucket                  = aws_s3_bucket.reports.id
          block_public_acls       = false
          block_public_policy     = false
          ignore_public_acls      = false
          restrict_public_buckets = false
        }
    commands:
      - trivy config --severity HIGH,CRITICAL --format json --output iac.json .
    outputFiles:
      - iac.json

  - id: summary
    type: io.kestra.plugin.core.output.OutputValues
    values:
      failures: "{{ read(outputs.scan.outputFiles['iac.json']) | jq('[.Results[]?.Misconfigurations[]? | select(.Status == \"FAIL\")] | length') | first }}"
      titles: "{{ read(outputs.scan.outputFiles['iac.json']) | jq('[.Results[]?.Misconfigurations[]? | select(.Status == \"FAIL\") | .Title]') | first | join(', ') }}"

  - id: gate
    type: io.kestra.plugin.core.execution.Assert
    errorMessage: "Trivy found {{ outputs.summary.values.failures }} high or critical misconfigurations: {{ outputs.summary.values.titles }}"
    conditions:
      - "{{ outputs.summary.values.failures | number == 0 }}"
```

The bucket allows public access, so the `gate` task fails with:

```
Trivy found 5 high or critical misconfigurations: S3 Access block should block public ACL, S3 Access block should block public policy, S3 Access Block should Ignore Public ACL, S3 Access block should restrict public bucket to limit access, S3 encryption should use Customer Managed Keys
```

To scan your own code instead of an inline file, clone the repository first with the [Git `Clone`](/plugins/plugin-git) task inside a [`WorkingDirectory`](/plugins/core/flow/io.kestra.plugin.core.flow.workingdirectory), or store the files as [namespace files](../../06.concepts/02.namespace-files/index.md) and set `namespaceFiles.enabled: true` on the task.

## Run the gate from your pipeline

To block a deployment, start the flow from your CI pipeline and stop the pipeline when the execution fails. Execute the flow with [kestractl](../../kestra-cli/kestractl/index.md), or add a [Webhook trigger](../../05.workflow-components/07.triggers/03.webhook-trigger/index.md) with `wait: true` so the request stays open until the execution ends. See [CI/CD](../../version-control-cicd/index.mdx) for the options.

The `nightly` [Schedule trigger](../../05.workflow-components/07.triggers/01.schedule-trigger/index.md) scans the default image. To rescan every image you run, add one trigger per image with its own `inputs`, or loop over a list of images in a parent flow that starts this one as a [subflow](../../05.workflow-components/10.subflows/index.md).

## Things to know

- Trivy downloads its vulnerability database, about 150 MiB, at the start of every run because each task runs in a new container. On a local test instance, an image scan took about 13 seconds.
- `--severity` limits both the report and the count to the severities you list. To report every finding but fail only on critical ones, drop `--severity` and keep the `select(.Severity == "CRITICAL")` filter in the `jq` expression.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092) with plugin-trivy 1.4.4 and trivy 0.77.0: trivy_image_gate (pinned containerImage, retry, concurrency, searchable input, Labels, flow outputs, errors, Schedule) fails on alpine:3.10 ("1 critical and 0 high", label critical_vulnerabilities=1, outputs {critical:1, high:0}, alert log text as quoted) and succeeds on alpine:3.21 (outputs {critical:0, high:3}); trivy_iac_gate fails with the 5 misconfigurations listed above; scan 11-13 s, DB 147.14 MiB per run. `== 0` without `| number` fails on strings. Not exercised: retry and concurrency behavior (syntax accepted), Schedule firing. -->
