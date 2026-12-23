---
title: "Gate Deployments and Audit Clusters with Trivy in Kestra"
h1: Scan Images, Kubernetes Clusters, and Terraform Code with Trivy
sidebarTitle: Trivy Scans
icon: /src/contents/docs/icons/padlock.svg
stage: Intermediate
topics:
  - Integrations
  - DevOps
description: Fail a Kestra flow on critical vulnerabilities in an image or misconfigurations in Terraform code, and audit every image running in a Kubernetes cluster each week with a report per team.
---

Scan a container image or infrastructure-as-code files with [Trivy](https://trivy.dev/), and fail the flow when the scan finds critical issues.

Put a gate in front of a deployment, run it from your CI pipeline, or audit every image that already runs in a Kubernetes cluster. The image and Terraform gates are built on three tasks:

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
- **Flow [`outputs`](../../05.workflow-components/06.outputs/index.md)** keep the counts on the execution, even when the gate fails, so the pipeline or flow that started the scan can read them.
- **[`errors`](../../05.workflow-components/11.errors/index.md)** runs the alert only when a task fails.

`OutputValues` stores each value as a string, so the condition converts the count with the [`number`](../../expressions/03.filters/02.collections/index.mdx#number) filter before comparing it.

The `report.json` output file of the `scan` task holds the full report, with the CVE IDs, affected packages, and fixed versions. Open it from the **Input/Output** tab of the execution, or pass it to a later task, for example to attach it to a ticket.

:::alert{type="info"}
In the Enterprise Edition, pin the Trivy version for every flow at once with a namespace [Policy](../../07.enterprise/02.governance/policies/index.md) instead of setting `containerImage` on each task. An `Add` rule with `on: PLUGIN`, a `where` condition on `type` equal to `io.kestra.plugin.trivy.cli.TrivyCLI`, and `containerImage` in `values` applies to every Trivy task in the namespace and its children.
:::

## Audit every image running in a Kubernetes cluster

The image gate checks one image before it ships. To find vulnerabilities in what already runs, list the images of every pod in the cluster, scan each one, and send each team a weekly summary of its images:

```yaml
id: audit_cluster_images
namespace: company.security
description: Scan every image running in the cluster each week, and report the findings to each team.

concurrency:
  limit: 1

tasks:
  - id: pods
    type: io.kestra.plugin.kubernetes.kubectl.Get
    connection:
      masterUrl: "{{ secret('K8S_API_URL') }}"
      caCertData: "{{ secret('K8S_CA_DATA') }}"
      oauthToken: "{{ secret('K8S_AUDIT_TOKEN') }}"
    namespace: ""
    resourceType: pods
    fetchType: FETCH

  - id: images
    type: io.kestra.plugin.scripts.python.Script
    containerImage: python:3.13-slim
    dependencies:
      - kestra
    inputFiles:
      pods.json: "{{ outputs.pods | toJson }}"
    outputFiles:
      - images.txt
    script: |
      import json
      from kestra import Kestra

      pods = json.load(open("pods.json"))
      teams = {}
      for meta, item in zip(pods["metadataItems"], pods["statusItems"]):
          status = item["status"]
          for container in status.get("initContainerStatuses", []) + status.get("containerStatuses", []):
              teams.setdefault(container["image"], set()).add(meta["namespace"])

      open("images.txt", "w").write("\n".join(sorted(teams)) + "\n")
      Kestra.outputs({"teams": {image: sorted(namespaces) for image, namespaces in teams.items()}})

  - id: scan
    type: io.kestra.plugin.trivy.cli.TrivyCLI
    containerImage: ghcr.io/aquasecurity/trivy:0.77.0
    retry:
      type: constant
      maxAttempts: 3
      interval: PT30S
    inputFiles:
      images.txt: "{{ outputs.images.outputFiles['images.txt'] }}"
    commands:
      - mkdir reports
      - n=0; while read -r image; do n=$((n+1)); trivy image --quiet --scanners vuln --severity HIGH,CRITICAL --format json --output "reports/$n.json" "$image"; done < images.txt
    outputFiles:
      - reports/*.json

  - id: report
    type: io.kestra.plugin.scripts.python.Script
    containerImage: python:3.13-slim
    dependencies:
      - kestra
    inputFiles: "{{ outputs.scan.outputFiles }}"
    env:
      TEAMS: "{{ outputs.images.vars.teams | toJson }}"
    outputFiles:
      - vulnerabilities.csv
    script: |
      import csv, glob, json, os
      from kestra import Kestra

      teams = json.loads(os.environ["TEAMS"])
      rows, summary = [], {}
      for path in sorted(glob.glob("reports/*.json")):
          report = json.load(open(path))
          image = report["ArtifactName"]
          found = [v for r in report.get("Results", []) for v in r.get("Vulnerabilities") or []]
          critical = sum(v["Severity"] == "CRITICAL" for v in found)
          high = sum(v["Severity"] == "HIGH" for v in found)
          for team in teams.get(image, ["unknown"]):
              rows.append({"team": team, "image": image, "critical": critical, "high": high})
              s = summary.setdefault(team, {"team": team, "images": 0, "critical": 0, "high": 0})
              s["images"] += 1
              s["critical"] += critical
              s["high"] += high

      rows.sort(key=lambda r: (r["team"], -r["critical"], -r["high"]))
      with open("vulnerabilities.csv", "w", newline="") as f:
          writer = csv.DictWriter(f, fieldnames=["team", "image", "critical", "high"])
          writer.writeheader()
          writer.writerows(rows)

      for s in summary.values():
          s["details"] = "\n".join(
              f"• `{r['image']}`: {r['critical']} critical, {r['high']} high"
              for r in rows if r["team"] == s["team"]
          )
          Kestra.counter(f"critical.{s['team']}", s["critical"], {})
          Kestra.counter(f"high.{s['team']}", s["high"], {})

      Kestra.outputs({"teams": sorted(summary.values(), key=lambda s: s["team"])})

  - id: notify_teams
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ outputs.report.vars.teams }}"
    tasks:
      - id: notify
        type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
        url: "{{ secret('SLACK_WEBHOOK_' ~ (fromJson(item.value).team | upper | replace({'-': '_'}))) }}"
        messageText: |
          {% set team = fromJson(item.value) %}*Weekly image scan for `{{ team.team }}`*: {{ team.critical }} critical and {{ team.high }} high vulnerabilities in {{ team.images }} images.
          {{ team.details }}

triggers:
  - id: weekly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 7 * * MON"
```

The flow treats each Kubernetes namespace as a team:

1. **`pods`** lists the pods of every namespace through the Kubernetes API. An empty `namespace` reads all namespaces, like `kubectl get pods -A`, so the flow doesn't need `kubectl`.
2. **`images`** collects the image of each container and init container from the pods' status, which holds the image each container actually runs, and records the namespaces that run each one. An image used in several namespaces is scanned once.
3. **`scan`** scans every image in one Trivy container, so the vulnerability database is downloaded once per run instead of once per image. Trivy names the scanned image in each report's `ArtifactName`.
4. **`report`** counts the critical and high vulnerabilities per image, writes `vulnerabilities.csv` with one row per team and image, and outputs a total per team with the list of its images. It also records each total as a [metric](../../16.scripts/06.outputs-metrics/index.md), such as `critical.payments`, for the dashboard below.
5. **`notify_teams`** sends each team its summary in Slack. The [`Loop`](../../14.best-practices/11.loop/index.md) task runs once per team. Each item is passed as JSON, so [`fromJson`](../../expressions/04.functions/03.parsing/index.mdx#fromjson) turns it back into an object.

On a test cluster with a `payments` and a `storefront` namespace, `vulnerabilities.csv` lists each team's images, worst first:

```csv
team,image,critical,high
kube-system,docker.io/rancher/local-path-provisioner:v0.0.30,4,70
kube-system,docker.io/rancher/mirrored-coredns-coredns:1.12.0,2,59
payments,docker.io/library/nginx:1.25.3,21,215
payments,docker.io/library/redis:7.0.15,11,108
storefront,docker.io/library/nginx:1.25.3,21,215
storefront,docker.io/library/python:3.10-slim,0,61
```

### Send each team its report

Each team gets a message in its own Slack channel through an [incoming webhook](https://api.slack.com/messaging/webhooks). The `notify` task builds the name of the secret that holds the webhook URL from the team: `payments` reads `SLACK_WEBHOOK_PAYMENTS`, and `kube-system` reads `SLACK_WEBHOOK_KUBE_SYSTEM`. Create one [secret](../../06.concepts/04.secret/index.md) per namespace. When a namespace has no secret, its iteration fails and so does the execution, while the other teams still get their report, so a new namespace without a channel doesn't go unnoticed.

The `payments` team receives:

```text
*Weekly image scan for `payments`*: 32 critical and 323 high vulnerabilities in 2 images.
• `docker.io/library/nginx:1.25.3`: 21 critical, 215 high
• `docker.io/library/redis:7.0.15`: 11 critical, 108 high
```

To email the teams instead, replace the task with the [Mail](/plugins/plugin-notifications) `MailSend` task and attach `vulnerabilities.csv`.

### Track vulnerabilities over time on a dashboard

The metrics that the `report` task records feed a [custom dashboard](../../09.ui/00.dashboard/index.md). Dashboards read a metric's name and value, but not its tags, so the team is part of the name. In the UI, open **Dashboards**, click **+ Create new dashboard**, and paste:

```yaml
id: image_vulnerabilities
title: Container image vulnerabilities
description: Critical and high vulnerabilities per team, from the weekly cluster image audit.
timeWindow:
  default: P30D
  max: P365D
charts:
  - id: critical_by_team
    type: io.kestra.plugin.core.dashboard.chart.TimeSeries
    chartOptions:
      displayName: Critical vulnerabilities by team
      column: date
      colorByColumn: team
    data:
      type: io.kestra.plugin.core.dashboard.data.Metrics
      columns:
        date:
          field: DATE
          displayName: Date
        team:
          field: NAME
          displayName: Team
        critical:
          field: VALUE
          displayName: Critical
          agg: MAX
          graphStyle: BARS
      where:
        - field: FLOW_ID
          type: EQUAL_TO
          value: audit_cluster_images
        - field: NAME
          type: STARTS_WITH
          value: critical.

  - id: latest_by_team
    type: io.kestra.plugin.core.dashboard.chart.Table
    chartOptions:
      displayName: Highest counts in the time window
    data:
      type: io.kestra.plugin.core.dashboard.data.Metrics
      columns:
        metric:
          field: NAME
          displayName: Severity and team
        count:
          field: VALUE
          displayName: Vulnerabilities
          agg: MAX
      where:
        - field: FLOW_ID
          type: EQUAL_TO
          value: audit_cluster_images
        - field: NAME
          type: REGEX
          value: "^(critical|high)\\."
      orderBy:
        - column: count
          order: DESC
```

The bar chart stacks each team's critical vulnerabilities per run, so each weekly audit adds a bar and you can see whether a team's count goes down. The table lists the highest count of each severity and team in the selected time window:

![The Container image vulnerabilities dashboard after one audit: a bar stacking critical vulnerabilities for payments, storefront, and kube-system, and a table of high and critical counts per team](./cluster-audit-dashboard.png)

### Give the flow read-only access to the cluster

The flow only lists pods, so give it a service account that can do nothing else:

```bash
kubectl create serviceaccount image-auditor -n kube-system
kubectl create clusterrole pod-reader --verb=get,list --resource=pods
kubectl create clusterrolebinding image-auditor --clusterrole=pod-reader --serviceaccount=kube-system:image-auditor
kubectl create token image-auditor -n kube-system --duration=8760h
```

Store the token as the `K8S_AUDIT_TOKEN` [secret](../../06.concepts/04.secret/index.md), the API server URL as `K8S_API_URL`, and the cluster's base64-encoded CA certificate, the `certificate-authority-data` value of your kubeconfig, as `K8S_CA_DATA`. When Kestra runs in the cluster it audits, drop `connection` and set `inheritClusterConfig: true` on the `pods` task to use the worker's own service account instead.

To scan images from a private registry, give Trivy its credentials with the `TRIVY_USERNAME` and `TRIVY_PASSWORD` variables in the `scan` task's `env`, from secrets.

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

The `nightly` [Schedule trigger](../../05.workflow-components/07.triggers/01.schedule-trigger/index.md) scans the default image. To rescan every image that runs in a Kubernetes cluster, see [Audit every image running in a Kubernetes cluster](#audit-every-image-running-in-a-kubernetes-cluster).

## Things to know

- Trivy downloads its vulnerability database, about 150 MiB, at the start of every run, because each task runs in a new container. To scan many images, scan them in one task, as the cluster audit does.
- `--severity` limits both the report and the count to the severities you list. To report every finding but fail only on critical ones, drop `--severity` and keep the `select(.Severity == "CRITICAL")` filter in the `jq` expression.

<!-- Live-verified 2026-12-11 on EE develop (2.2.0-SNAPSHOT, :8092) with plugin-trivy 1.4.4 and trivy 0.77.0: trivy_image_gate (pinned containerImage, retry, concurrency, searchable input, Labels, flow outputs, errors, Schedule) fails on alpine:3.10 ("1 critical and 0 high", label critical_vulnerabilities=1, outputs {critical:1, high:0}, alert log text as quoted) and succeeds on alpine:3.21 (outputs {critical:0, high:3}); trivy_iac_gate fails with the 5 misconfigurations listed above; scan 11-13 s, DB 147.14 MiB per run. `== 0` without `| number` fails on strings. Not exercised: retry and concurrency behavior (syntax accepted), Schedule firing. -->

<!-- Cluster audit live-verified 2026-12-15 on EE develop (:8092, dev tenant) against a k3s v1.31.4 container (rancher/k3s) on the compose network, with plugin-kubernetes kubectl.Get (namespace "" listed pods across namespaces), a pod-reader service account token and CA data as secrets (masterUrl https://k3s:6443 in the test), trivy 0.77.0, python:3.13-slim. Workloads: payments (nginx:1.25.3, redis:7.0.15), storefront (nginx:1.25.3, python:3.10-slim), plus k3s kube-system. Run SUCCESS in 1m32s; CSV and team totals as quoted (payments 32 critical / 323 high in 2 images); Loop ran 3 iterations. item.value is a JSON string in Loop iterations, hence fromJson. Round 2 (same day): SlackIncomingWebhook against a local echo server (mendhak/http-https-echo as slack-mock) with one secret per team; each team's webhook received the message quoted above, kube-system via SLACK_WEBHOOK_KUBE_SYSTEM. Kestra.counter(f"critical.{team}") recorded critical.payments=32 etc. (metrics API); dashboard created via POST /dashboards (id is mandatory), both charts rendered as in the screenshot. Missing team secret: that iteration FAILED (secret not found), the other two sent, execution FAILED. Not tested: inheritClusterConfig, private registry credentials, real Slack, MailSend. -->
