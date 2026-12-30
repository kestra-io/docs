---
title: "Google Cloud Run Task Runner: Serverless Task Execution"
h1: Run Kestra Tasks as Serverless Containers on Google Cloud Run
sidebarTitle: Google Cloud Run Task Runner
icon: /src/contents/docs/icons/concepts.svg
version: ">= 0.18.0"
editions: ["EE", "Cloud"]
description: Run tasks as serverless containers on Google Cloud Run for scalable and managed execution.
---

Run tasks as containers on Google Cloud Run.

If you already manage Cloud Run Jobs outside Kestra (via Terraform, `gcloud`, or the console) and want Kestra to trigger executions of those existing jobs, use [`io.kestra.plugin.ee.gcp.cloudrun.Run`](/plugins/plugin-ee-gcp/google-cloud-run/io.kestra.plugin.ee.gcp.cloudrun.run) instead. That task submits an execution against an existing job without creating or modifying the job definition.

## Overview

The Google Cloud Run task runner deploys the container for each task as a Cloud Run Job. When no file operations are configured, the container starts in the root directory — use the `{{ workingDir }}` Pebble expression or the `WORKING_DIR` environment variable to reference input files and outputs rather than relying on the current directory.

## File handling

To use the `inputFiles`, `outputFiles`, or `namespaceFiles` properties, set the `bucket` property. The bucket acts as an intermediary storage layer:

- Input and namespace files are uploaded to the bucket before the task runs.
- Output files are stored in the bucket during execution and made available for download and preview in the Kestra UI afterward.

The task runner creates a unique folder for each run. You can access this folder using the `{{ bucketPath }}` Pebble expression or the `BUCKET_PATH` environment variable.

### Syncing the full working directory

Set `syncWorkingDirectory: true` to download the entire working directory after task completion, which is useful when tasks produce files dynamically without knowing their names in advance:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west2
  bucket: "{{ secret('GCP_BUCKET') }}"
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  syncWorkingDirectory: true
```

## IAM permissions

The service account used by Kestra must be able to create Cloud Run jobs, view logs, and access the Cloud Storage bucket used for staging files.

Grant the following IAM roles to the Kestra service account:

- **Cloud Run Developer**
- **Logs Viewer**
- **Storage Admin** if you use `inputFiles`, `outputFiles`, or `namespaceFiles` with a `bucket`

If Cloud Run jobs execute as the Compute Engine default service account, also grant the Kestra service account the **Service Account User** role on that service account.

## Termination behavior

:::alert{type="warning"}
If the Kestra Worker running this task is terminated, the Cloud Run job continues to run until completion. This prevents interruptions due to Worker crashes.

If you manually stop the execution from the Kestra UI, the Cloud Run job is terminated to avoid unnecessary costs. _(This behavior is under development; track progress [on GitHub](https://github.com/kestra-io/plugin-gcp/issues/381))._
:::

By default, jobs are deleted after the task completes. When a Kestra Worker restarts mid-execution, `resume: true` (the default) reattaches to the already-running execution of a matching job so the task continues instead of re-running from scratch. When no running execution is found, a new job definition is created with a unique ID, unless `useBucketForLog` is enabled and the previous run had already completed, in which case its logs and outputs are recovered from the bucket instead of the work being re-run. `resume` does not reuse job definitions across independent task runs. Note that `resume: true` issues a `listJobs` call on every task start to look for a match — its cost grows with the project's job inventory. Use `delete: false` to keep the job for inspection after completion, or `resume: false` to force a new execution on every attempt:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west2
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  delete: false
  resume: false
```

## Container resources

Use the `resources` property to set CPU and memory limits on the Cloud Run container. Both `cpu` and `memory` accept static values or Pebble expressions:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west2
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  resources:
    cpu: "2"
    memory: "4Gi"
```

CPU accepts whole vCPUs (`1`, `2`, `4`, `8`) or millicores (`1000m`). Memory accepts standard SI suffixes (`512Mi`, `1Gi`, `2Gi`).

Both fields support Pebble expressions, so you can size containers dynamically from flow inputs:

```yaml
inputs:
  - id: cpu_count
    type: INT
    defaults: 2
  - id: memory_gb
    type: INT
    defaults: 4

tasks:
  - id: run
    type: io.kestra.plugin.scripts.shell.Commands
    containerImage: ubuntu
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.CloudRun
      projectId: "{{ secret('GCP_PROJECT_ID') }}"
      region: europe-west2
      serviceAccount: "{{ secret('GOOGLE_SA') }}"
      resources:
        cpu: "{{ inputs.cpu_count }}"
        memory: "{{ inputs.memory_gb }}Gi"
    commands:
      - echo "Running with {{ inputs.cpu_count }} vCPUs and {{ inputs.memory_gb }}Gi memory"
```

## Timeout and polling

Three properties control how long the runner waits and how often it checks job status:

| Property | Default | Description |
|---|---|---|
| `waitUntilCompletion` | `PT1H` | Maps to the GCP **Task timeout** field visible in the GCP console under Task capacity. Controls both the GCP-enforced task timeout and the Kestra polling timeout — the Cloud Run task is forcibly terminated by GCP when this duration elapses. The Kestra task-level `timeout` property takes precedence when set. GCP maximum is 168 hours (`PT168H`). |
| `completionCheckInterval` | `PT5S` | How often to poll the Cloud Run API for job status. Lower values reduce latency for short jobs; higher values reduce API calls for long ones. |
| `waitForLogInterval` | `PT5S` | Extra time to stream late log entries after job completion. |

:::alert{type="info"}
The task-level `logToFile` property controls where Kestra stores log lines it has already retrieved. It does not affect polling frequency or quota consumption. On the default log transport, retrieval goes through `entries.list` at the `logPollInterval` rate, which defaults to `completionCheckInterval`. To reduce Cloud Logging read-quota pressure, raise `logPollInterval`, which does not slow status detection, or set `useBucketForLog: true` to have the container write its logs to the staging bucket instead, which removes the 60 requests per minute per project cap entirely.
:::

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west2
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  waitUntilCompletion: PT4H
  completionCheckInterval: PT30S
  waitForLogInterval: PT10S
```

## Job retries

`maxRetries` controls the number of Cloud Run task-level retries (default `3`). These are retries within the Cloud Run execution itself, not Kestra-level task retries. Set to `0` to disable:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west2
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  maxRetries: 0
```

## VPC networking

### VPC Access Connector

Route job traffic through a Serverless VPC Access Connector to reach private resources such as Cloud SQL or internal services. Both `vpcAccessConnector` and `vpcEgress` must be set together:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west1
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  vpcAccessConnector: projects/my-project/locations/europe-west1/connectors/my-connector
  vpcEgress: PRIVATE_RANGES_ONLY
```

`vpcEgress` accepts `PRIVATE_RANGES_ONLY` (only private RFC 1918 ranges use the connector) or `ALL_TRAFFIC` (all outbound traffic uses the connector).

### Direct VPC Egress

Direct VPC Egress connects the job to a VPC network without a connector. Set `network` and/or `subnetwork` using full resource paths. `vpcAccessConnector` and Direct VPC Egress are mutually exclusive:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west1
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  network: projects/my-project/global/networks/my-vpc
  subnetwork: projects/my-project/regions/europe-west1/subnetworks/my-subnet
  vpcEgress: ALL_TRAFFIC
```

## Private Service Connect endpoints

When Kestra runs where the public `*.googleapis.com` hosts aren't reachable, such as on-premises or in a locked-down network, the task runner can reach Google APIs through [Private Service Connect](https://cloud.google.com/vpc/docs/private-service-connect) endpoints instead. Each property overrides one API endpoint. Leave a property unset to use the default host:

| Property | API | Format |
|---|---|---|
| `runEndpoint` | Cloud Run Admin API | `host:port`, for example `run-psc.p.googleapis.com:443` |
| `loggingEndpoint` | Cloud Logging API | `host:port`, for example `logging-psc.p.googleapis.com:443` |
| `storageEndpoint` | Cloud Storage API | URL, for example `https://storage-psc.p.googleapis.com` |
| `iamCredentialsEndpoint` | IAM Credentials API, used to impersonate `impersonatedServiceAccount` | URL, for example `https://iamcredentials-psc.p.googleapis.com` |

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west1
  impersonatedServiceAccount: kestra-runner@my-project.iam.gserviceaccount.com
  runEndpoint: run-psc.p.googleapis.com:443
  loggingEndpoint: logging-psc.p.googleapis.com:443
  storageEndpoint: https://storage-psc.p.googleapis.com
  iamCredentialsEndpoint: https://iamcredentials-psc.p.googleapis.com
```

The access token is sent to `storageEndpoint` and `iamCredentialsEndpoint`, so they must use HTTPS: a bare host gets `https://` added, and an `http://` URL is rejected. Point every endpoint only at a Google API or Private Service Connect host you trust.

When `loggingEndpoint` is set and the task runner reads logs from Cloud Logging, it checks the endpoint with one log read before it creates the job, so a wrong endpoint fails the task before anything runs. With `useBucketForLog`, logs are read from the bucket and `loggingEndpoint` isn't used.

With Workload Identity Federation, the `sts` and `oauth2` hosts aren't set on the task runner. Set them as `token_url` and `service_account_impersonation_url` in the credential configuration JSON.

The [`cloudrun.Run`](/plugins/plugin-ee-gcp/google-cloud-run/io.kestra.plugin.ee.gcp.cloudrun.run) task accepts the same `runEndpoint`, `loggingEndpoint`, and `iamCredentialsEndpoint` properties.

## Behind a proxy

<!-- TODO(runtime test): verified from plugin-ee-gcp source (kestra-io/plugin-ee-gcp#293, merge 755b78e36) and plugin-gcp-lib v1.3.0 GcpProxy; not released yet. Test behind an authenticated proxy on the first plugin-ee-gcp release after v1.21.3, then remove this marker. -->
If the Kestra Worker reaches Google Cloud through a forward proxy, set the optional `proxy` property on the task runner. It routes the calls the worker makes to Google through the proxy: the Cloud Run Admin API, Cloud Logging, the staging bucket, the IAM Credentials API, and the token calls. With [Private Service Connect endpoints](#private-service-connect-endpoints), the calls to those endpoints go through the proxy too. Without `proxy`, the runner keeps its default network settings, including any JVM proxy settings.

```yaml
proxy:
  type: HTTP
  address: proxy.example.com
  port: 3128
  username: "{{ secret('PROXY_USERNAME') }}"
  password: "{{ secret('PROXY_PASSWORD') }}"
```

- `type` defaults to `HTTP`. The runner calls Google over gRPC, so a `SOCKS` proxy fails the task before it creates anything. A proxy that rejects the credentials returns HTTP 407, which shows up as an `UNAVAILABLE` error. The error message then names the `proxy` properties to check.
- `address` takes a bare host name or IP address, without a scheme, credentials, or path. `port` is required.
- `username` and `password` authenticate to an `HTTP` proxy with Basic authentication. Store them as secrets.
- The metadata server, link-local addresses, and loopback addresses are always reached directly, never through the proxy.

The proxy applies only to calls from the Kestra Worker. The Cloud Run job's own outbound traffic, including the bucket mount, uses the job's network. The [`cloudrun.Run`](/plugins/plugin-ee-gcp/google-cloud-run/io.kestra.plugin.ee.gcp.cloudrun.run) task accepts the same `proxy` property.

## Mounting GCS buckets as volumes

Use `volumes` to mount one or more GCS buckets directly into the container at specified paths. This is independent of the `bucket` property used for file transfer, and is useful for mounting reference datasets or shared outputs:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west1
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  volumes:
    - bucket: my-reference-data-bucket
      mountPath: /data
      readOnly: true
    - bucket: my-output-bucket
      mountPath: /output
```

Each entry requires `bucket` (the GCS bucket name) and `mountPath` (the absolute path inside the container). Set `readOnly: true` for read-only access; the default is read-write.

## Service account configuration

The Cloud Run task runner uses three service account properties with distinct roles:

| Property | Purpose |
|---|---|
| `serviceAccount` | JSON key used for Kestra API calls to create and manage Cloud Run jobs. Also used as the job execution identity when `runtimeServiceAccount` is not set. |
| `runtimeServiceAccount` | Email of the service account that the Cloud Run container runs as (`--service-account` equivalent). Controls what GCP resources the container can access at runtime. When set, takes precedence over `serviceAccount` for job execution identity. |
| `impersonatedServiceAccount` | Email of a service account to impersonate for API calls (`--impersonate-service-account` equivalent). Applies to job creation and management, not the container runtime. |

Use `runtimeServiceAccount` when the container needs a different identity from the service account Kestra uses to manage jobs:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.CloudRun
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west2
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  runtimeServiceAccount: container-runner@my-project.iam.gserviceaccount.com
```

## Example flows

### Basic example

The following example runs a shell command inside a Cloud Run container:

```yaml
id: new-shell
namespace: company.team

variables:
  projectId: myProjectId
  region: europe-west2

tasks:
  - id: shell
    type: io.kestra.plugin.scripts.shell.Commands
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.CloudRun
      projectId: "{{ vars.projectId }}"
      region: "{{ vars.region }}"
      serviceAccount: "{{ secret('GOOGLE_SA') }}"
    commands:
      - echo "Hello World"
```

### Example with file inputs and outputs

The following flow uploads an input file to GCS, runs a shell command, and retrieves the output:

```yaml
id: new-shell-with-file
namespace: company.team

variables:
  projectId: myProjectId
  region: europe-west2

inputs:
  - id: file
    type: FILE

tasks:
  - id: shell
    type: io.kestra.plugin.scripts.shell.Commands
    inputFiles:
      data.txt: "{{ inputs.file }}"
    outputFiles:
      - out.txt
    containerImage: ubuntu
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.CloudRun
      projectId: "{{ vars.projectId }}"
      region: "{{ vars.region }}"
      bucket: "{{ vars.bucket }}"
      serviceAccount: "{{ secret('GOOGLE_SA') }}"
    commands:
      - cp {{ workingDir }}/data.txt {{ workingDir }}/out.txt
```

:::alert{type="info"}
For a complete list of properties available in the Cloud Run task runner, see the [GCP plugin documentation](/plugins/plugin-ee-gcp/google-cloud-task-runner/io.kestra.plugin.ee.gcp.runner.cloudrun) or explore the configuration in the built-in Code Editor.
:::

## How to run tasks on Google Cloud Run

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/pxN8sCreUAA?si=VsnBBjNZRDit5gxD" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

### Before you begin

Ensure you have the following:

1. A Google Cloud account.
2. A Kestra instance with Google credentials stored as [secrets](../../../06.concepts/04.secret/index.md) or as environment variables.

### Google Cloud Console setup

#### Create a project

If you don't already have one, create a new project in the Google Cloud Console.

![project](./project.png)

Ensure the new project is selected in the top navigation bar.

![project_selection](./project-selection.png)

#### Enable the Cloud Run Admin API

Open **APIs & Services → Enable APIs and Services**, then search for and enable **Cloud Run Admin API**.

![cloudrunapi](./cloudrunapi.png)

#### Create a service account

After enabling the API, create a service account to allow Kestra to access Cloud Run resources.

In the search bar, find **Service Accounts** and select **Create Service Account**.

![sa-1](./sa-1.png)

Assign the following roles to the service account:

- **Cloud Run Developer**
- **Logs Viewer**
- **Storage Admin** (required for file upload and download)

![roles](./roles.png)

Refer to the [Google credentials guide](../../../15.how-to-guides/google-credentials/index.md) for details on adding the service account to Kestra as a secret.

To grant access to the Compute Engine default service account, go to **IAM & Admin → Service Accounts → Permissions → Grant Access**, and assign the **Service Account User** role to your new service account.

![compute](./compute.png)

#### Create a storage bucket

Search for "Bucket" in the Cloud Console and create a new GCS bucket. Use default settings unless otherwise required.

![bucket](./bucket.png)

### Create a flow

The following flow runs a shell script using the Google Cloud Run task runner and copies a file under a new name:

```yaml
id: new-shell-with-file
namespace: company.team

variables:
  projectId: myProjectId
  region: europe-west2

inputs:
  - id: file
    type: FILE

tasks:
  - id: shell
    type: io.kestra.plugin.scripts.shell.Commands
    inputFiles:
      data.txt: "{{ inputs.file }}"
    outputFiles:
      - out.txt
    containerImage: ubuntu
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.CloudRun
      projectId: "{{ secret('GCP_PROJECT_ID') }}"
      region: "{{ vars.region }}"
      bucket: "{{ secret('GCP_BUCKET') }}"
      serviceAccount: "{{ secret('GOOGLE_SA') }}"
    commands:
      - cp {{ workingDir }}/data.txt {{ workingDir }}/out.txt
```

When you execute the flow, the Kestra logs confirm that the Cloud Run job was created and started:

![logs](./logs.png)

You can also verify job creation in the Google Cloud Console:

![jobs](./jobs.png)

After the task completes, the Cloud Run job is automatically deleted to free up resources.

## Monitoring

Set `monitoring.enabled: true` to run the task command under [kotlp](https://github.com/kestra-io/kotlp), a portable observability wrapper Kestra stages into the task's working directory and uploads with other input files. No image change is needed.

:::alert{type="info"}
`monitoring.enabled` has no effect when `useBucketForLog: true`. In that mode, the runner already invokes kotlp and reports the same metrics and stderr tagging, sampled every `logFlushInterval` (default `PT2S`). `monitoring.metricsInterval` is ignored. Set `monitoring.enabled: true` only when `useBucketForLog` is not set or is `false`.
:::

kotlp reports the container's resource usage as `process.*` task metrics, sampled every `monitoring.metricsInterval` (default `PT1S`):

| Metric | Type | Unit | Attribute |
|---|---|---|---|
| `process.cpu.time` | sum | `s` | `cpu.mode`: `user` or `system` |
| `process.cpu.utilization` | gauge | `1` | `cpu.mode`: `user` or `system` |
| `process.memory.usage` | gauge | `By` | — |
| `process.memory.virtual` | gauge | `By` | — |
| `process.disk.io` | sum | `By` | `disk.io.direction`: `read` or `write` |
| `process.network.io` | sum | `By` | `network.io.direction`: `receive` or `transmit` |
| `process.thread.count` | gauge | `{thread}` | — |
| `process.open_file_descriptor.count` | gauge | `{count}` | — |

The three sum metrics (`process.cpu.time`, `process.disk.io`, `process.network.io`) are cumulative and reflect totals for the entire run. `process.network.io` counts all traffic in the network namespace the command runs in, including loopback, not only the command's own. The gauge metrics reflect the last sample taken before the command exits, not a peak. A task that spikes memory early and frees it before finishing reports the figure at exit, not the high-water mark.

kotlp also runs an embedded OTLP receiver. The command can send its spans to it. When [tracing](../../../10.administrator-guide/open-telemetry/index.md#spans-from-monitored-task-runners) is enabled, Kestra exports those spans, and kotlp's own span for the command, under the task span.

Cloud Logging does not give container stderr an ERROR severity, so without monitoring those lines are logged at INFO. kotlp tags each line with the stream it came from, so lines the command wrote to stderr are logged at ERROR instead of INFO.

```yaml
id: cloudrun_with_monitoring
namespace: company.team

tasks:
  - id: run
    type: io.kestra.plugin.scripts.shell.Commands
    containerImage: ubuntu:latest
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.CloudRun
      projectId: "{{ secret('GCP_PROJECT_ID') }}"
      region: "{{ secret('GCP_REGION') }}"
      bucket: "{{ secret('GCS_BUCKET') }}"
      serviceAccount: "{{ secret('GOOGLE_SA') }}"
      monitoring:
        enabled: true
    commands:
      - echo "stdout line"
      - echo "stderr line" >&2
```

| Property | Default | Description |
|---|---|---|
| `monitoring.enabled` | `false` | When true, wraps the task command with kotlp. Has no effect when `useBucketForLog: true`. |
| `monitoring.metricsInterval` | `PT1S` | How often kotlp samples the container's resource usage. Values below 1 ms are treated as 1 ms. |

### Constraints

Three requirements apply when monitoring is enabled:

- `bucket` must be configured. kotlp is staged as a working-directory file and uploaded to the GCS bucket alongside other input files. The task fails immediately if `bucket` is absent.
- The image must provide `/bin/sh` and `gzip`, and the container must have a writable `$TMPDIR` (default `/tmp`). Standard images (Ubuntu, Debian, Alpine) satisfy all three. `scratch` and distroless images do not work.
- An explicit `commands` list is required. kotlp wraps the command you supply; it cannot wrap an image entrypoint.

The kotlp binary is staged to the gcsfuse-mounted working directory, which does not preserve the execute permission. The runner handles this automatically by copying the binary to `$TMPDIR` and setting the execute bit before invoking kotlp.

## Execution details

In an execution, open the **Artifacts** tab, or the **Artifacts** tab of the task run's popup, and select the task's **Runner details** artifact. It shows the job's configuration and, after the run, the job's details.

**Configuration:**
- Project ID and region
- Service account
- Staging GCS bucket
- Whether the job deletes on completion (`delete` flag), before an execution only
- Whether an existing job will be resumed on Worker restart (`resume` flag), before an execution only
- Timeout

Until the task run finishes, the artifact shows values from the task definition and marks any value that contains a Pebble expression as a template. Once it finishes, the artifact shows the values the run used, read from the task outputs, and `—` for any value the run didn't report.

**Post-execution:**
- Job name — GCP resource identifier for the Cloud Run job
- Resumed or new — whether the job reused an existing run or was freshly created
- Duration — total execution time of the job
- Deletion triggered — whether the job was deleted after completion
- Adopted a completed run — shown only when the runner recovered the results of a run that had already finished, from the staging bucket, instead of running the job again
