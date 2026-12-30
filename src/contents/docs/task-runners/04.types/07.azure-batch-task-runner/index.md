---
title: "Azure Batch Task Runner: Run Tasks on Azure Containers"
h1: Offload Large-Scale Parallel Tasks to Azure Batch
sidebarTitle: Azure Batch Task Runner
icon: /src/contents/docs/icons/concepts.svg
version: ">= 0.18.0"
editions: ["EE", "Cloud"]
description: Offload tasks to Azure Batch to run large-scale parallel and high-performance computing applications efficiently.
---

Run tasks as containers on Azure Batch VMs.

For non-containerized workloads that must run directly on the VM OS, use the [Azure Virtual Machine task runner](../08.azure-virtualmachine-task-runner/index.md) instead.

## Offload tasks to Azure Batch

This task runner deploys a container for the task in a specified Azure Batch pool.

To launch a task on Azure Batch, there are two main concepts to understand:
1. **Pool** — mandatory; not created by the task. This is a pool composed of nodes where your task can run.
2. **Job** — created by the task runner; contains information about which image, commands, and resources to use.

## How the Azure Batch task runner works

To support `inputFiles`, `namespaceFiles`, and `outputFiles`, the Azure Batch task runner relies on [resource files](https://learn.microsoft.com/en-us/azure/batch/resource-files) and [output files](https://learn.microsoft.com/en-us/rest/api/batchservice/tasks/create-task), which transit through [Azure Blob Storage](https://azure.microsoft.com/en-us/products/storage/blobs).

The container does not start in the Kestra working directory. Use `{{ workingDir }}` or `WORKING_DIR` to reference input and output files — for example, `cat {{ workingDir }}/myFile.txt` rather than `cat myFile.txt`.

The following Pebble expressions and environment variables are available inside the container at runtime:

- `{{ workingDir }}` / `WORKING_DIR` — the working directory path inside the container where input files are staged.
- `{{ outputDir }}` / `OUTPUT_DIR` — the output directory path inside the working directory where output files must be written.
- `{{ bucketPath }}` / `BUCKET_PATH` — the path in Azure Blob Storage allocated for this task run, used to stage input and output files.

## Authentication requirements

The Azure Batch task runner described on this page uses the following credentials:

- a Batch account access key (`account`, `accessKey`, `endpoint`)
- an Azure Blob Storage connection string (`blobStorage.connectionString`)

Because the runner uses shared keys rather than Azure RBAC to submit jobs, this page does not define a minimum Azure role assignment in the same way as the AWS Batch or Google Cloud Run task runners.

Instead, the minimum requirement for Kestra is:

- access to a Batch account key for the target Batch account
- access to a Blob Storage connection string for the container used to stage input and output files

If your organization uses Azure RBAC to control who can create or rotate those credentials, manage that access outside Kestra as part of your platform setup.

#### Alternative blob storage authentication

Instead of a `connectionString`, you can authenticate to blob storage using a shared key directly. In that case, provide the following properties under `blobStorage` instead:

- `containerName` — the name of the blob container.
- `endpoint` — the blob storage endpoint URL (e.g. `https://<account>.blob.core.windows.net`).
- `sharedKeyAccountName` — the storage account name.
- `sharedKeyAccountAccessKey` — the storage account access key.

Example:

```yaml
blobStorage:
  containerName: "{{ vars.containerName }}"
  endpoint: "{{ secret('AZURE_BLOB_ENDPOINT') }}"
  sharedKeyAccountName: "{{ secret('AZURE_STORAGE_ACCOUNT_NAME') }}"
  sharedKeyAccountAccessKey: "{{ secret('AZURE_STORAGE_ACCOUNT_KEY') }}"
```

#### Behind a proxy

If the Kestra Worker reaches Azure through a forward proxy, set the optional `proxy` property on the task runner. It routes the Batch client calls (job and task calls, log streaming) and the Blob staging through the proxy. Without `proxy`, the runner connects directly.

```yaml
proxy:
  type: HTTP
  address: proxy.example.com
  port: 3128
  username: "{{ secret('PROXY_USERNAME') }}"
  password: "{{ secret('PROXY_PASSWORD') }}"
```

Set `type` to `HTTP` or `SOCKS`. `username` and `password` are optional; store them as secrets. The managed-identity endpoints (`169.254.169.254` and `localhost`) are always reached directly, never through the proxy.

:::alert{type="info"}
If the Kestra Worker running this task is terminated, the Azure Batch job will continue running until completion. Upon restart, the Worker will resume processing on the existing job unless `resume` is set to `false`.
:::

## Key properties

| Property | Default | Description |
|---|---|---|
| `poolId` | — | **Required.** ID of the Azure Batch pool on which to run the job. |
| `delete` | `true` | Whether to delete the job upon completion. If `false`, a task retry could reconnect to a previous failed job. |
| `resume` | `true` | Whether to reconnect to an existing job if one already exists (useful after a Worker restart). |
| `waitUntilCompletion` | `PT1H` | Maximum duration to wait for job completion. Overridden by the task-level `timeout` property if set. |
| `completionCheckInterval` | `PT5S` | How often Kestra polls Azure Batch for job completion. Lower values increase API call frequency. |
| `streamLogs` | `false` | Enable log streaming during task execution. Useful with `timeout` — ensures logs up to the termination point are captured. |
| `registry` | — | Private container registry configuration for pulling images that require authentication. |
| `blobStorage` | — | Blob storage configuration for staging input/output files. Required when using `inputFiles`, `outputFiles`, or `namespaceFiles`. |
| `proxy` | — | Proxy configuration (`type`, `address`, `port`, `username`, `password`) for the runner's Azure calls. See [Behind a proxy](#behind-a-proxy). |

## A full flow example

```yaml
id: azure_batch_runner
namespace: company.team

variables:
  poolId: "poolId"
  containerName: "containerName"

tasks:
  - id: scrape_environment_info
    type: io.kestra.plugin.scripts.python.Commands
    containerImage: ghcr.io/kestra-io/pydata:latest
    taskRunner:
      type: io.kestra.plugin.ee.azure.runner.Batch
      account: "{{ secret('AZURE_ACCOUNT') }}"
      accessKey: "{{ secret('AZURE_ACCESS_KEY') }}"
      endpoint: "{{ secret('AZURE_ENDPOINT') }}"
      poolId: "{{ vars.poolId }}"
      blobStorage:
        containerName: "{{ vars.containerName }}"
        connectionString: "{{ secret('AZURE_CONNECTION_STRING') }}"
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

        print("Hello from Azure Batch and Kestra!")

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

            filename = 'environment_info.json'
            with open(filename, 'w') as json_file:
                json.dump(env_info, json_file, indent=4)

        if __name__ == '__main__':
          print_environment_info()
```

:::alert{type="info"}
For a full list of properties available in the Azure Batch task runner, see the [Azure plugin documentation](/plugins/plugin-ee-azure/azure-runner/io.kestra.plugin.ee.azure.runner.batch) or view them in the built-in Code Editor in the Kestra UI.
:::

## Full step-by-step guide: setting up Azure Batch from scratch

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/nHzgPFbXIxY?si=YsUaL1bc5ehEcZ7O" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

### Before you begin

Before starting, ensure you have the following:
1. A Microsoft Azure account.
2. A Kestra instance with Azure credentials stored as [secrets](../../../06.concepts/04.secret/index.md) or environment variables.

### Azure portal setup

#### Create a Batch account and Azure Storage account

Once logged into your Azure account, search for **Batch accounts** and select the first option under **Services**.

![search](./search.png)

On that page, select **Create** to make a new account.

![create-account](./create-account.png)

Select the appropriate resource group, then fill in the **Account name** and **Location** fields. Next, click **Select a storage account**.

![new-account](./new-account.png)

If you don’t have an existing storage account, click **Create new** and type a name (e.g., `mybatchstorage`). Leave the other settings as defaults and select **OK**.

![storage-account](./storage-account.png)

![create-storage-account](./create-storage-account.png)

After the details are filled, click **Review + create** and then **Create** to finish creating the Batch account.

![account-created](./account-created.png)

Once the account is created, you’ll see a **Deployment succeeded** message. Select **Go to resource** to open the account.

#### Create a pool

With your Batch account ready, you can create a pool of compute nodes in which Kestra will run tasks.

On the Batch account page, select **Pools** from the left navigation menu, then click **Add** at the top.

![pools-menu](./pools-menu.png)

On the **Add pool** page, enter a **Pool ID**.

![pool-name](./pool-name.png)

Under **Operating System**:
- Select **Publisher**: `microsoft-azure-batch`
- Select **Offer**: `ubuntu-server-container`
- Select **Sku**: `20-04-lts`

![os](./os.png)

Scroll to **Node size** and select **Standard_A1_v2**, which provides 1 vCPU and 2 GB of memory. Enter **2** for **Target dedicated nodes**.

![node-size](./node-size.png)

Once complete, select **OK** to create the pool.

#### Create an access key

In your Batch account, go to **Settings** → **Keys**. Generate a new set of keys. You will need:
- `Batch account` for `account`
- `Account endpoint` for `endpoint`
- `Primary access key` for `accessKey`

#### Create blob storage

Search for **Storage accounts** and select your newly created account. Under **Data storage**, select **Containers**, then click **+ Container** to make a new one.

![data-storage](./data-storage.png)

Enter a name for the container and select **Create**.

![create-container](./create-container.png)

Now that you’ve created your Batch account, storage account, pool, and container, you can create your flow in Kestra.

### Creating your flow

Below is an example flow that runs a Python file called `main.py` on an Azure Batch task runner. At the top of the [io.kestra.plugin.scripts.python.Commands](/plugins/plugin-script-python/io.kestra.plugin.scripts.python.commands) task, you’ll define the task runner properties:

```yaml
containerImage: ghcr.io/kestra-io/pydata:latest
taskRunner:
  type: io.kestra.plugin.ee.azure.runner.Batch
  account: "{{ secret('AZURE_ACCOUNT') }}"
  accessKey: "{{ secret('AZURE_ACCESS_KEY') }}"
  endpoint: "{{ secret('AZURE_ENDPOINT') }}"
  poolId: "{{ vars.poolId }}"
  blobStorage:
    containerName: "{{ vars.containerName }}"
    connectionString: "{{ secret('AZURE_CONNECTION_STRING') }}"
```

Here you can provide Azure details such as `account`, `accessKey`, `endpoint`, `poolId`, and `blobStorage`. These can be added as [secrets](../../../06.concepts/04.secret/index.md) and [variables](../../../05.workflow-components/04.variables/index.md).

```yaml
id: azure_batch_runner
namespace: company.team

variables:
  poolId: "poolId"
  containerName: "containerName"

tasks:
  - id: get_env_info
    type: io.kestra.plugin.scripts.python.Commands
    containerImage: ghcr.io/kestra-io/pydata:latest
    taskRunner:
      type: io.kestra.plugin.ee.azure.runner.Batch
      account: "{{ secret('AZURE_ACCOUNT') }}"
      accessKey: "{{ secret('AZURE_ACCESS_KEY') }}"
      endpoint: "{{ secret('AZURE_ENDPOINT') }}"
      poolId: "{{ vars.poolId }}"
      blobStorage:
        containerName: "{{ vars.containerName }}"
        connectionString: "{{ secret('AZURE_CONNECTION_STRING') }}"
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

        print("Hello from Azure Batch and Kestra!")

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

            filename = 'environment_info.json'
            with open(filename, 'w') as json_file:
                json.dump(env_info, json_file, indent=4)

        if __name__ == '__main__':
          print_environment_info()
```

When you execute the flow, you can see the task runner logs in Kestra:

![logs](./logs.png)

You can also view the created task runner in the Azure Portal:

![batch-jobs](./batch-jobs.png)

Once the task is complete, Azure automatically shuts down the runner.

You can view the generated outputs in the execution's **Input/Output** tab in Kestra, which includes the information produced by the Azure Batch task runner from the Python script:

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

```yaml
id: batch_with_monitoring
namespace: company.team

tasks:
  - id: run
    type: io.kestra.plugin.scripts.shell.Commands
    containerImage: ubuntu:latest
    taskRunner:
      type: io.kestra.plugin.ee.azure.runner.Batch
      account: "{{ secret('AZURE_ACCOUNT') }}"
      accessKey: "{{ secret('AZURE_ACCESS_KEY') }}"
      endpoint: "{{ secret('AZURE_ENDPOINT') }}"
      poolId: "{{ vars.poolId }}"
      blobStorage:
        containerName: "{{ vars.containerName }}"
        connectionString: "{{ secret('AZURE_CONNECTION_STRING') }}"
      monitoring:
        enabled: true
    commands:
      - echo "stdout line"
      - echo "stderr line" >&2
```

| Property | Default | Description |
|---|---|---|
| `monitoring.enabled` | `false` | When true, wraps the task command with kotlp. |
| `monitoring.metricsInterval` | `PT1S` | How often kotlp samples the container's resource usage. Accepts values between `PT0.001S` and `PT1H`. |

### Constraints

Three requirements apply when monitoring is enabled:

- `blobStorage` must be configured. kotlp is staged as a working-directory file and uploaded to blob storage alongside other input files. The task fails immediately if `blobStorage` is absent.
- The image must provide `/bin/sh` and `gzip`, and the container must have a writable `$TMPDIR` (default `/tmp`). Standard images (Ubuntu, Debian, Alpine) satisfy all three. `scratch` and distroless images do not work.
- An explicit `commands` list is required. kotlp wraps the command you supply; it cannot wrap an image entrypoint.

The Azure Batch node agent stages the kotlp binary as root without an execute permission. The runner handles this automatically using a shell preamble that copies the binary to `$TMPDIR` and sets the execute bit before invoking kotlp.

## Execution details

In an execution, open the **Artifacts** tab, or the **Artifacts** tab of the task run's popup, and select the task's **Runner details** artifact. It shows the job's configuration and, after the run, its resource metrics.

Azure Batch is the only task runner that emits detailed CPU and I/O metrics — the post-execution metrics are especially useful for right-sizing pool nodes and diagnosing performance bottlenecks.

Until the task run finishes, the artifact shows values from the task definition and marks any value that contains a Pebble expression as a template. Once it finishes, the artifact shows the values the run used, read from the task outputs, and `—` for any value the run didn't report.

**Pre-execution:**
- Batch account endpoint
- Pool ID
- Container image
- Blob storage container used for file staging

**Post-execution:**

| Signal | Description |
|---|---|
| Job ID | Reference for looking up the job in the Azure Portal |
| Pool ID | The pool where the job ran |
| Container image | The container image the task ran in |
| Blob storage container used for file staging | The container used to stage working directory files |
| Job status | The terminal job status |
| Wall clock | Total elapsed time from job start to finish |
| CPU kernel | Kernel CPU time consumed by the container |
| CPU user | User CPU time consumed by the container |
| I/O read | Read operation count and total GiB read |
| I/O write | Write operation count and total GiB written |
| Container exit code | Container exit code |
