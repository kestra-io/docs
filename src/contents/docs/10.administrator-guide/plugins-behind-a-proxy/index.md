---
title: "Plugins Behind a Forward Proxy: Kestra Proxy Support"
h1: Run plugins behind a forward proxy
sidebarTitle: Plugins Behind a Proxy
icon: /src/contents/docs/icons/padlock.svg
description: See which Kestra plugins accept a proxy property, where to set it, which proxy types they support, and what still connects directly.
---

When the Kestra Worker can reach the internet only through a forward proxy, most plugins that call a cloud or SaaS API accept a `proxy` property. This page lists them, where the property sits, and what each plugin doesn't send through the proxy.

## How the proxy property works

Every plugin on this page takes the same block:

```yaml
proxy:
  type: HTTP
  address: proxy.example.com
  port: 3128
  username: "{{ secret('PROXY_USERNAME') }}"
  password: "{{ secret('PROXY_PASSWORD') }}"
```

The same rules apply to all of them:

- Set `type` explicitly. It defaults to `DIRECT`, and most plugins fail when `address` is set with `DIRECT`. A few plugins treat it as `HTTP`, and the Kubernetes task runner and Weaviate ignore the proxy with a warning.
- `address` takes a bare host name or IP address, without a scheme, credentials, or path. `port` is required.
- `username` and `password` are optional and use Basic authentication. They work only with an `HTTP` proxy: no plugin sends credentials to a `SOCKS` proxy. Store them as [secrets](../../06.concepts/04.secret/index.md).
- Without `proxy`, the plugin connects directly. The property applies to one task, trigger, or task runner. There's no list of hosts that bypass it, except the cloud metadata and managed-identity endpoints, which are always reached directly.
- The property covers only the calls made from the Kestra Worker. Containers, pods, and instances that a task or task runner starts use their own network.

## Plugins with a `proxy` property

Install at least the version listed in **Since** to get the property.

| Plugin | Tasks | Property | Proxy `type` | Since | Notes |
|---|---|---|---|---|---|
| AI | Model providers, Chroma and Elasticsearch embedding stores, Tavily and Firecrawl tools and retrievers | `provider.proxy`, `embeddings.proxy`, `embeddings.connection.proxy`, `proxy` | `HTTP` or `SOCKS`; `HTTP` only for Bedrock, Vertex AI, OCI, watsonx.ai, and Elasticsearch | 2.10.0 | LocalAI, ZhiPuAI, DashScope, the Vertex AI image model, Onnx, and `Fallback` fail when `proxy` is set. watsonx.ai doesn't take credentials. Doesn't affect the AI Copilot configuration. |
| Alibaba Cloud | All tasks and triggers | `proxy` | `HTTP` | 1.6.0 | MaxCompute doesn't support proxy authentication. |
| Anthropic | All tasks except `ClaudeCodeCLI` | `proxy` | `HTTP` or `SOCKS` | 1.12.0 | For `ClaudeCodeCLI`, set `HTTPS_PROXY` in `env`. |
| Apify | `actor.Run`, `task.Run`, `dataset.GetLastRun` | `options.proxy` | `HTTP` | 1.7.0 | |
| AWS | All tasks and triggers, `AwsCLI` | `proxy` | `HTTP` | 4.1.0 | Also covers STS. Instance metadata and EKS Pod Identity credentials stay direct. Profile role assumption, SSO, and `credential_process` don't use it. `AwsCLI` receives it as `HTTPS_PROXY` and `HTTP_PROXY`. |
| AWS (Enterprise) | `batch.Run`, AWS task runners, CloudWatch and S3 log exporters | `proxy` | `HTTP` | 1.21.0 | See the [AWS Batch task runner](../../task-runners/04.types/04.aws-batch-task-runner/index.md). |
| Azure | All tasks and triggers except `AzCLI` | `proxy` | `HTTP` or `SOCKS`; `HTTP` only for Event Hubs, Service Bus, and Cosmos DB | 3.8.0 | Event Hubs and Service Bus switch to AMQP over WebSockets on port 443. Cosmos DB switches to gateway mode. |
| Azure (Enterprise) | Azure task runners, Azure Monitor and Blob Storage log exporters | `proxy` | `HTTP` or `SOCKS` | 1.14.1 | See the [Azure Batch task runner](../../task-runners/04.types/07.azure-batch-task-runner/index.md#behind-a-proxy). |
| Box | All tasks and triggers | `proxy` | `HTTP` | 1.1.0 | |
| Databricks | All tasks and triggers, including `sql.Query` | `proxy` | `HTTP` | 1.7.0 | The GCP and CLI authentication types bypass it. The Lakebase PostgreSQL connection isn't proxied. |
| Deel | All tasks and triggers | `proxy` | `HTTP` | 1.1.0 | |
| Dropbox | All tasks | `proxy` | `HTTP` or `SOCKS` | 1.4.0 | |
| Elasticsearch | All tasks | `connection.proxy` | `HTTP` | 1.7.12 | With an `http://` host, the proxy can read the cluster's `Authorization` header. |
| Firecrawl | `Scrape`, `Crawl` | `proxy` | `HTTP` | 1.1.0 | |
| Gemini | All tasks | `proxy` | `HTTP` or `SOCKS` | 1.6.0 | |
| GitHub | All tasks and triggers | `proxy` | `HTTP` or `SOCKS` | 1.13.2 | |
| Google Cloud | All tasks and triggers except `GCloudCLI` | `proxy` | `HTTP`; `SOCKS` only for Cloud Storage, BigQuery, Compute Engine, and Dataflow | 2.19.0 | When `address` is set, an unset `type` means `HTTP`. Services called over gRPC reject `SOCKS`. |
| Google Cloud (Enterprise) | Google task runners, `cloudrun.Run`, GCS and Operational Suite log exporters | `proxy` | `HTTP`; `SOCKS` only for `runner.ComputeEngine` and `gcs.LogExporter` | 1.22.0 | See the [Google Cloud Run task runner](../../task-runners/04.types/11.google-cloudrun-task-runner/index.md). |
| Google Workspace | Drive, Sheets, Calendar, and Gmail tasks and triggers | `proxy` | `HTTP` or `SOCKS` | 2.6.0 | Google Chat tasks use `options.proxy`. |
| Huawei Cloud | All tasks and triggers | `proxy` | `HTTP` | 1.11.0 | An authenticated proxy can't be used with an `http://` `endpointOverride`. DMS Kafka ignores it, and RocketMQ and `KooCLI` use it only for `temporaryCredentials`. |
| Huawei Cloud (Enterprise) | CCI task runner, LTS log exporter | `proxy` | `HTTP` | 1.5.0 | See the [Huawei CCI task runner](../../task-runners/04.types/12.huawei-cci-task-runner/index.md). |
| InfluxDB | All tasks, `FluxTrigger` | `connection.proxy` | `HTTP` or `SOCKS` | 1.7.0 | |
| JDBC (Snowflake) | Snowflake `Query`, `Queries`, `Trigger`, `Upload`, `Download`, `Put` | `proxy` | `HTTP` | 4.1.0 | Other JDBC drivers and `SnowflakeCLI` don't have it. |
| Kafka | `Produce` and `Consume` with the AWS Glue schema registry | `schemaRegistryVendor.proxy` | `HTTP` | 1.17.0 | Covers the Glue API calls only, not the brokers. |
| Kestra | All tasks and triggers | `proxy` | `HTTP` | 4.0.0 | |
| Kubernetes (Enterprise) | Kubernetes task runner | `config.proxy` | `HTTP` or `SOCKS` | 1.21.5 | See the [Kubernetes task runner](../../task-runners/04.types/03.kubernetes-task-runner/index.md#behind-a-proxy). |
| LINE | All tasks | `options.proxy` | `HTTP` or `SOCKS` | 1.5.0 | |
| Linear | `issues.Create` | `proxy` | `HTTP` | 1.7.0 | |
| Microsoft 365 | All tasks and triggers | `proxy` | `HTTP` or `SOCKS` | 1.12.0 | |
| Microsoft Fabric | OneLake and Data Engineering tasks | `proxy` | `HTTP` or `SOCKS`; `HTTP` only for Data Engineering | 1.3.0 | The Warehouse SQL connection isn't proxied. Power BI tasks use `options.proxy`. |
| MinIO | All tasks, `Trigger` | `proxy` | `HTTP` or `SOCKS` | 1.7.0 | |
| OpenAI | All tasks | `proxy` | `HTTP` or `SOCKS` | 1.8.0 | |
| OpenSearch | All tasks | `connection.proxy` | `HTTP` or `SOCKS` | 1.7.8 | With an `http://` host, the proxy can read the cluster's `Authorization` header. |
| phpIPAM | All tasks, `NewAddressTrigger` | `proxy` | `HTTP` | 1.2.0 | |
| Playwright | `Check` | `proxy` | `HTTP` or `SOCKS` | 1.2.0 | The remote Playwright server applies the proxy; the connection from the worker to that server isn't proxied. A trace recorded with `ALWAYS` stores the proxy credentials. |
| Prefect | `CreateFlowRun` | `proxy` | `HTTP` | 1.5.0 | |
| Qdrant | All tasks | `proxy` | `HTTP` | 1.3.0 | |
| Resend | `Send`, `Create` | `proxy` | `HTTP` or `SOCKS` | 1.5.0 | |
| Sifflet | `RunRule` | `proxy` | `HTTP` | 1.5.0 | |
| Slack | `app.*` tasks | `proxy` | `HTTP` or `SOCKS` | 2.3.0 | Webhook tasks use `options.proxy`. |
| Spark | `JarSubmit` with `resume: true` | `proxy` | `HTTP` | 1.5.0 | Covers the Spark Master REST calls only, not the `spark-submit` process. |
| Stripe | All tasks except `HandleEvent` | `proxy` | `HTTP` | 1.5.0 | |
| Temporal | All tasks | `proxy` | `HTTP` | 1.2.0 | |
| Timefold | `Solve`, `GetDataset` | `proxy` | `HTTP` | 1.2.0 | |
| Twilio | All tasks | `proxy` | `HTTP` | 1.7.0 | |
| Typesense | All tasks | `proxy` | `HTTP` or `SOCKS` | 1.6.0 | |
| Weaviate | All tasks | `proxy` | `HTTP` | 2.2.0 | With REST credentials, also set the worker's `-Dhttp.proxyHost`, `-Dhttp.proxyPort`, `-Dhttp.proxyUser`, and `-Dhttp.proxyPassword` JVM properties. |
| YouTube | All tasks and triggers | `proxy` | `HTTP` or `SOCKS` | 1.5.0 | |
| Zendesk | `tickets.Create` | `proxy` | `HTTP` | 1.6.0 | |
| Arista (Enterprise) | EOS and CloudVision tasks | `proxy`, `imageHostProxy` | `HTTP` | 1.2.0 | Not with `transport: SSH`. |
| Aruba (Enterprise) | All tasks | `proxy` | `HTTP` | 1.2.0 | Not for `instant` tasks over SSH. |
| Cisco (Enterprise) | IOS XE, NX-OS, and ISE tasks and trigger | `restconf.proxy`, `nxapi.proxy`, `proxy` | `HTTP` | 1.2.0 | SSH connections aren't proxied. |
| Fortinet (Enterprise) | FortiGate and FortiManager tasks | `proxy`, `fortiManager.proxy` | `HTTP` | 1.2.0 | Not with `transport: SSH`. |
| Nutanix (Enterprise) | All tasks | `proxy` | `HTTP` | 3.2.0 | |
| Salesforce (Enterprise) | All tasks and the trigger | `connection.proxy` | `HTTP` or `SOCKS` | 1.8.0 | |
| VMware (Enterprise) | vCenter and ESXi tasks and triggers | `proxy` | `HTTP` | 1.6.0 | |

For the plugin properties and examples, see each task's page in the [plugin documentation](/plugins).

## Other components that use a proxy

- **HTTP tasks and plugins built on Kestra's HTTP client** set `options.proxy`, or use the JVM proxy settings with `kestra.tasks.http.use-system-proxy`. See [HTTP tasks behind a forward proxy](../../configuration/04.plugins-and-execution/index.md#http-tasks-behind-a-forward-proxy).
- **Secrets managers** and **internal storage** are configured on the server. See the [secrets manager proxy](../../07.enterprise/02.governance/secrets-manager/index.md#proxy) and the [internal storage proxy](../../configuration/02.runtime-and-storage/index.md#proxy).
- **Log Shipper exporters** are listed in [Send logs through a proxy](../../07.enterprise/02.governance/logshipper/index.md#send-logs-through-a-proxy).
- **The OpenLineage asset exporter** has a `proxy` property; see [Assets](../../07.enterprise/02.governance/01.assets/02.tasks-and-triggers/index.md).
- **Plugin downloads** and the server's own calls use the JVM proxy settings. See [MITM proxy configuration](../mitm-proxy-configuration/index.md).

## What the property doesn't cover

- Containers, pods, and instances started by task runners or script tasks: give them their own proxy settings, such as `HTTPS_PROXY` in `env`.
- `GCloudCLI`, `AzCLI`, and other CLI tasks without a `proxy` property.
- Protocols other than HTTP: Kafka brokers, JDBC drivers other than Snowflake, and SSH connections.

When a proxy inspects TLS traffic, Kestra must also trust its CA. See [Trust an internal CA for outbound HTTPS connections](../custom-ca/index.md).
