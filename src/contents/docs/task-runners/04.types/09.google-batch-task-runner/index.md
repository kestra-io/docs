---
title: "Google Batch Task Runner: Run Tasks on Cloud VMs"
h1: Provision and Manage Google Cloud Compute with Kestra Tasks
sidebarTitle: Google Batch Task Runner
icon: /src/contents/docs/icons/concepts.svg
version: ">= 0.18.0"
editions: ["EE", "Cloud"]
description: Execute tasks using Google Batch to provision and manage compute resources on Google Cloud efficiently.
---

Run tasks as containers on Google Cloud VMs.

## Offload tasks to Google Cloud Batch

The Google Batch task runner deploys a container for each task on a specified Google Cloud Batch VM.

To launch tasks on Google Cloud Batch, you should understand five main concepts:

1. **Machine type** — a required property that defines the compute machine type where the task will be deployed. If no `reservation` is specified, a new compute instance will be created for each batch, which can add up to a minute of startup latency.
2. **Reservation** — an optional property that lets you reserve virtual machines in advance to avoid the delay of provisioning new instances for every task.
3. **Network interfaces** — optional; if not specified, the runner will use the default network interface.
4. **Compute resources** — an optional property that overrides CPU (in milliCPU), memory (in MiB), and boot disk size per task, independently of the machine type. Defaults are 2000 milliCPU (2 vCPU) and 2048 MiB. Values must stay compatible with the chosen machine type — for example, `n2-standard-2` provides 2 vCPUs and 8 GiB of memory, so `cpu` must not exceed `2000` and `memory` must not exceed `8192`.

    ```yaml
    computeResource:
      cpu: "1000"      # 1 vCPU in milliCPU
      memory: "1024"   # 1 GiB in MiB
      bootDisk: "20GiB"
    ```

5. **Task retries** — use `maxRetryCount` (0–10, default 0) to have Google Batch automatically retry a failed task container before marking the job as failed. Combine with `lifecyclePolicies` for fine-grained control over which exit codes trigger a retry.

## How the Google Batch task runner works

To support `inputFiles`, `namespaceFiles`, and `outputFiles`, the Google Batch task runner performs the following actions:

- Mounts a volume from a GCS bucket.
- Uploads input files to the bucket before launching the container.
- Downloads output files from the bucket after the container finishes.
- Alternatively, any file written to `{{ outputDir }}` (accessible via the `OUTPUT_DIR` environment variable) is automatically captured as an output — useful when the set of output files is not known in advance.

:::alert{type="warning"}
Unlike other task runners, the Google Batch task runner executes commands from the **root directory** (`/`), not the working directory. You must always reference files using the `{{ workingDir }}` expression or the `WORKING_DIR` environment variable — for example, `python {{ workingDir }}/main.py` instead of `python main.py`.
:::

The following Pebble expressions and environment variables are available inside the task:

| Pebble expression | Environment variable | Description |
|---|---|---|
| `{{ workingDir }}` | `WORKING_DIR` | Path to the task's working directory where input files are placed |
| `{{ outputDir }}` | `OUTPUT_DIR` | Path to the output directory; files written here are automatically captured |
| `{{ bucketPath }}` | `BUCKET_PATH` | GCS URI of the task's staging folder in the configured bucket |

:::alert{type="info"}
If the Kestra worker processing this task is restarted, the Batch job continues running on GCP. When the worker comes back up, it automatically reattaches to the existing job (matched by labels) rather than creating a new one. Set `resume: false` to disable this behavior.
:::

By default, the task runner deletes the Batch job and all staging files from the GCS bucket once the task completes. Set `delete: false` to retain them for inspection — but be aware that stale jobs may be reused by the `resume` logic on the next run.

## Example flow

```yaml
id: gcp_batch_runner
namespace: company.team

variables:
  region: europe-west9

tasks:
  - id: scrape_environment_info
    type: io.kestra.plugin.scripts.python.Commands
    containerImage: ghcr.io/kestra-io/pydata:latest
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.Batch
      projectId: "{{ secret('GCP_PROJECT_ID') }}"
      region: "{{ vars.region }}"
      bucket: "{{ secret('GCS_BUCKET') }}"
      serviceAccount: "{{ secret('GOOGLE_SA') }}"
    commands:
      - python {{ workingDir }}/main.py
    namespaceFiles:
      enabled: true
    outputFiles:
      - "environment_info.json"
    inputFiles:
      main.py: |
        import platform
        import socket
        import sys
        import json
        from kestra import Kestra

        print("Hello from GCP Batch and kestra!")

        def print_environment_info():
            print(f"Host's network name: {platform.node()}")
            print(f"Python version: {platform.python_version()}")
            print(f"Platform information (instance type): {platform.platform()}")
            print(f"OS/Arch: {sys.platform}/{platform.machine()}")

            env_info = {
                "host": platform.node(),
                "platform": platform.platform(),
                "OS": sys.platform,
                "python_version": platform.python_version(),
            }
            Kestra.outputs(env_info)

            filename = '{{ workingDir }}/environment_info.json'
            with open(filename, 'w') as json_file:
                json.dump(env_info, json_file, indent=4)

        if __name__ == '__main__':
          print_environment_info()
```

:::alert{type="info"}
For a full list of available properties, see the [Google Batch plugin documentation](/plugins/plugin-ee-gcp/google-cloud-task-runner/io.kestra.plugin.ee.gcp.runner.batch) or explore the configuration in the built-in Code Editor.
:::

## Choose the service account the VMs run as

The task runner works with two service accounts:

- `serviceAccount` is the JSON key Kestra uses to create the Batch job and read and write the staging bucket.
- `runtimeServiceAccount` is the email of the service account the Batch VMs run as. When it's unset, the VMs run as the project's default Compute Engine service account.

Set `runtimeServiceAccount` when the identity running the task isn't allowed to act as the default Compute Engine service account, or when the VMs should run with fewer permissions than that account has. The property accepts an email only. A JSON key fails the task with an error that points to `serviceAccount`.

Set it next to the other task runner properties:

```yaml
taskRunner:
  type: io.kestra.plugin.ee.gcp.runner.Batch
  projectId: "{{ secret('GCP_PROJECT_ID') }}"
  region: europe-west9
  bucket: "{{ secret('GCS_BUCKET') }}"
  serviceAccount: "{{ secret('GOOGLE_SA') }}"
  runtimeServiceAccount: batch-vms@my-project.iam.gserviceaccount.com
```

The roles each account needs are listed in [Required IAM roles](#required-iam-roles).

## Behind a proxy

<!-- TODO(runtime test): verified from plugin-ee-gcp source (kestra-io/plugin-ee-gcp#293, merge 755b78e36) and plugin-gcp-lib v1.3.0 GcpProxy; not released yet. Test behind an authenticated proxy on the first plugin-ee-gcp release after v1.21.3, then remove this marker. -->
If the Kestra Worker reaches Google Cloud through a forward proxy, set the optional `proxy` property on the task runner. It routes the calls the worker makes to Google through the proxy: the Batch API, Cloud Logging, the staging bucket, and the token calls. Without `proxy`, the runner keeps its default network settings, including any JVM proxy settings.

```yaml
proxy:
  type: HTTP
  address: proxy.example.com
  port: 3128
  username: "{{ secret('PROXY_USERNAME') }}"
  password: "{{ secret('PROXY_PASSWORD') }}"
```

- `type` defaults to `HTTP`. The runner calls Google over gRPC, so a `SOCKS` proxy fails the task before it creates anything. A proxy that rejects the credentials returns HTTP 407, which shows up as an `UNAVAILABLE` error.
- `address` takes a bare host name or IP address, without a scheme, credentials, or path. `port` is required.
- `username` and `password` authenticate to an `HTTP` proxy with Basic authentication. Store them as secrets.
- The metadata server, link-local addresses, and loopback addresses are always reached directly, never through the proxy.

The proxy applies only to calls from the Kestra Worker. The Batch VMs, including [kotlp](#monitoring) and the bucket mount, use their own network.

---

## Full setup guide: running Google Batch from scratch

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/kk084vVyZDM?si=zY1-yY_eivumpGGl" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

### Before you begin

You'll need the following prerequisites:

1. A Google Cloud account.
2. A Kestra instance with Google credentials stored as [secrets](../../../06.concepts/04.secret/index.md) or set as environment variables.

### Required IAM roles

The service account used by Kestra (`serviceAccount`) needs the following roles:

| Role | Purpose |
|---|---|
| `roles/batch.jobsEditor` | Create and manage Batch jobs |
| `roles/logging.viewer` | Stream task logs from Cloud Logging |
| `roles/storage.objectAdmin` | Read and write staging files in the GCS bucket |
| `roles/iam.serviceAccountUser` | Allow Batch to run jobs as the service account the VMs run as, granted on that account |

The service account the VMs run as, either `runtimeServiceAccount` or the default Compute Engine service account, needs these roles:

| Role | Purpose |
|---|---|
| `roles/storage.objectUser` | Read and write the task's files in the GCS bucket |
| `roles/batch.agentReporter` | Report the VM's state to Batch |
| `roles/logging.logWriter` | Write the task's logs to Cloud Logging |

### Google Cloud Console setup

#### Create a project

If you don't already have one, create a new project in the Google Cloud Console.

![project](../../04.types/11.google-cloudrun-task-runner/project.png)

Once created, ensure your new project is selected in the top navigation bar.

![project_selection](../../04.types/11.google-cloudrun-task-runner/project-selection.png)

#### Enable the Batch API

Navigate to the **APIs & Services** section and search for **Batch API**. Enable it so Kestra can create and manage Batch jobs.

![batchapi](./batchapi.png)

After enabling the API, you'll be prompted to create credentials for integration.

#### Create a service account

Once the Batch API is active, create a service account to allow Kestra to access GCP resources.

Follow the prompt for **Application data**, which will generate a new service account.

![api-credentials-1](./api-credentials-1.png)

Give the service account a descriptive name.

![sa-1](./sa-1.png)

Assign the following roles:
- **Batch Job Editor**
- **Logs Viewer**
- **Storage Object Admin**

![roles](./roles.png)

Next, create a key for this service account by going to **Keys → Add Key**, and choose **JSON**. This will generate credentials you can add to Kestra as a secret or directly into your flow configuration.

![create-key](./create-key.png)

See [Google credentials guide](../../../15.how-to-guides/google-credentials/index.md) for more details.

Grant this service account access to the **Compute Engine default service account** by navigating to **IAM & Admin → Service Accounts → Permissions → Grant Access**, then assigning the **Service Account User** role. If the VMs run as another account set in `runtimeServiceAccount`, grant the role on that account instead.

![compute](./compute.png)

#### Create a storage bucket

Search for "Bucket" in the Cloud Console and create a new GCS bucket. You can keep the default configuration for now.

![bucket](../../04.types/11.google-cloudrun-task-runner/bucket.png)

### Create a flow

Below is a sample flow that runs a Python file (`main.py`) using the Google Batch Task Runner. The `taskRunner` section defines properties such as the project, region, and bucket.

:::alert{type="info"}
By default, the task runner uses the default network configuration of your Google Cloud project. If none exists, you can configure connectivity manually using the `networkInterfaces` property. See the [Google Cloud Batch Task Runner documentation](https://kestra.io/plugins/plugin-ee-gcp/google-cloud-task-runner/io.kestra.plugin.ee.gcp.runner.batch#properties_networkInterfaces-body) for details.
:::

```yaml
id: gcp_batch_runner
namespace: company.team

variables:
  region: europe-west2

tasks:
  - id: scrape_environment_info
    type: io.kestra.plugin.scripts.python.Commands
    containerImage: ghcr.io/kestra-io/kestrapy:latest
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.Batch
      projectId: "{{ secret('GCP_PROJECT_ID') }}"
      region: "{{ vars.region }}"
      bucket: "{{ secret('GCS_BUCKET') }}"
      serviceAccount: "{{ secret('GOOGLE_SA') }}"
    commands:
      - python {{ workingDir }}/main.py
    namespaceFiles:
      enabled: true
    outputFiles:
      - "environment_info.json"
    inputFiles:
      main.py: |
        import platform
        import socket
        import sys
        import json
        from kestra import Kestra

        print("Hello from GCP Batch and kestra!")

        def print_environment_info():
            print(f"Host's network name: {platform.node()}")
            print(f"Python version: {platform.python_version()}")
            print(f"Platform information (instance type): {platform.platform()}")
            print(f"OS/Arch: {sys.platform}/{platform.machine()}")

            env_info = {
                "host": platform.node(),
                "platform": platform.platform(),
                "OS": sys.platform,
                "python_version": platform.python_version(),
            }
            Kestra.outputs(env_info)

            filename = '{{ workingDir }}/environment_info.json'
            with open(filename, 'w') as json_file:
                json.dump(env_info, json_file, indent=4)

        print_environment_info()
```

When you execute the flow, the logs will show the task runner being created:

![logs](./logs.png)

You can also confirm job creation directly in the Google Cloud Console:

![batch-jobs](./batch-jobs.png)

After the task completes, the runner automatically shuts down. You can review output artifacts in the execution's **Input/Output** tab:

![outputs](./outputs.png)

## Monitoring

Set `monitoring.enabled: true` to run the task command under [kotlp](https://github.com/kestra-io/kotlp), a portable observability wrapper Kestra stages into the task's working directory and uploads with other input files. No image change is needed.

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

Monitoring fixes a limitation of the Cloud Logging stream: stdout and stderr are both delivered as a single stream with no way to distinguish them. kotlp tags each line with the stream it came from, so lines the command wrote to stderr are logged at ERROR instead of INFO.

```yaml
id: gcp_batch_with_monitoring
namespace: company.team

tasks:
  - id: run
    type: io.kestra.plugin.scripts.shell.Commands
    containerImage: ubuntu:latest
    taskRunner:
      type: io.kestra.plugin.ee.gcp.runner.Batch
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
| `monitoring.enabled` | `false` | When true, wraps the task command with kotlp. |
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
- Machine type
- Service account
- Staging GCS bucket
- Whether the job deletes on completion (`delete` flag), before an execution only
- Whether an existing job will be resumed on Worker restart (`resume` flag), before an execution only
- Timeout

Until the task run finishes, the artifact shows values from the task definition and marks any value that contains a Pebble expression as a template. Once it finishes, the artifact shows the values the run used, read from the task outputs, and `—` for any value the run didn't report.

**Post-execution:**
- Job name — GCP resource identifier for the Batch job
- Resumed or new — whether the job reused an existing run or was freshly created
- Duration — total execution time of the job
- Deletion triggered — whether the job was deleted after completion
- Adopted a completed run — shown only when the runner recovered the results of a run that had already finished, from the staging bucket, instead of running the job again
