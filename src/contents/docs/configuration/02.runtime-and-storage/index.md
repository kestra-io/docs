---
title: Runtime & Storage Configuration in Kestra
h1: Configure Repository, Queue, Datasource & Internal Storage
description: Configure Kestra's repository, queue, datasource, internal storage, server runtime, JVM behavior, environment settings, and variables.
sidebarTitle: Runtime and Storage
icon: /src/contents/docs/icons/admin.svg
---

Use this page when configuring the core runtime services that make Kestra run.

## Core setup decisions

Every Kestra deployment must define:

- repository type
- queue type
- internal storage type

Optionally, in Kestra 2.0 and later, you can also configure a separate log store:

- log data store (defaults to the repository backend if not set)

The common production path is PostgreSQL for queue and repository, plus an object store or durable internal storage backend.

Queues and repositories must stay compatible:

- in-memory queue with in-memory repository for local testing only
- JDBC queue with H2, MySQL, or PostgreSQL repository, in the same database or in a [dedicated queue database](#dedicated-queue-database)
- Kafka queue with Elasticsearch repository in Enterprise Edition

## Allocated CPU cores

Kestra sizes several internal thread pools based on the number of CPU cores available to the process. By default, it uses the number of CPU cores reported by the runtime environment.

If you want Kestra to size those pools using a different value, set `kestra.allocated-cpu-cores`:

```yaml
kestra:
  allocated-cpu-cores: 2
```

This is useful when you want to limit how aggressively Kestra allocates Executor, Scheduler, system worker, and queue-related threads without changing container limits or host-level CPU settings. It doesn't change the default thread count of a Worker, which you set with the Worker's `--thread` option.

## Database and datasources

Start here if you are choosing the queue and repository backend for a new Kestra instance or moving from a local setup to a durable environment. In most teams, this is the first configuration page they revisit after initial installation.

Use `kestra.queue.type` and `kestra.repository.type` to select your backend:

```yaml
kestra:
  queue:
    type: postgres
  repository:
    type: postgres
```

Then define the datasource:

```yaml
datasources:
  postgres:
    url: jdbc:postgresql://localhost:5432/kestra
    driver-class-name: org.postgresql.Driver
    username: kestra
    password: k3str4
```

The examples below are intentionally minimal. Use them to confirm the backend choice and basic connection shape first, then add pooling and operational settings afterward.

Minimal datasource examples:

:::collapse{title="PostgreSQL"}
```yaml
kestra:
  queue:
    type: postgres
  repository:
    type: postgres

datasources:
  postgres:
    url: jdbc:postgresql://localhost:5432/kestra
    driver-class-name: org.postgresql.Driver
    username: kestra
    password: k3str4
```
:::

:::collapse{title="MySQL"}
```yaml
kestra:
  queue:
    type: mysql
  repository:
    type: mysql

datasources:
  mysql:
    url: jdbc:mysql://localhost:3306/kestra
    driver-class-name: com.mysql.cj.jdbc.Driver
    username: kestra
    password: k3str4
    dialect: MYSQL
    transaction-isolation: TRANSACTION_READ_COMMITTED
```

Kestra requires the `READ COMMITTED` isolation level on MySQL. The `transaction-isolation` property sets it for Kestra's connections. You can omit it if the MySQL server already sets `transaction_isolation=READ-COMMITTED`. See [MySQL settings](../../10.administrator-guide/00.requirements/index.md#mysql-settings) for both options.
:::

:::collapse{title="H2"}
```yaml
kestra:
  queue:
    type: h2
  repository:
    type: h2

datasources:
  h2:
    url: jdbc:h2:mem:public;DB_CLOSE_DELAY=-1;DB_CLOSE_ON_EXIT=FALSE
    username: sa
    password: ""
    driver-class-name: org.h2.Driver
```
:::

Use H2 for local development. For production, prefer PostgreSQL, or MySQL if PostgreSQL is not an option.

:::alert{type="info"}
For PostgreSQL performance issues, consider `random_page_cost=1.1` and `kestra.queue.postgres.disable-seq-scan=true` if queue polling is choosing poor query plans.
:::

### Dedicated queue database

By default, the JDBC queue shares the repository's database. To move the queue to its own database, add a `kestra.queue.jdbc` block with a connection URL and credentials. Use this to spread load across two database servers, or to pair a repository and a queue that run on different database engines.

The following example keeps the repository in MySQL and runs the queue on a separate PostgreSQL database:

```yaml
kestra:
  repository:
    type: mysql
  queue:
    type: postgres
    jdbc:
      type: postgres
      url: jdbc:postgresql://pg-queue:5432/kestra_queue
      username: kestra
      password: k3str4

datasources:
  mysql:
    url: jdbc:mysql://mysql:3306/kestra
    driver-class-name: com.mysql.cj.jdbc.Driver
    username: kestra
    password: k3str4
    dialect: MYSQL
```

| Property | Description |
| --- | --- |
| `kestra.queue.jdbc.type` | Queue database type: `postgres`, `mysql`, or `h2`. Set it to the same value as `kestra.queue.type`. |
| `kestra.queue.jdbc.url` | JDBC URL of the queue database. When set, Kestra opens a separate connection pool for the queue. |
| `kestra.queue.jdbc.username` | Queue database username. Required when `url` is set. |
| `kestra.queue.jdbc.password` | Queue database password. |

Kestra applies these rules at startup:

- Kestra uses a dedicated queue database only when both `type` and `url` are set. If `type` is missing, Kestra ignores the block and keeps the queue in the main database.
- Kestra never reuses the main datasource credentials for the queue database. If `url` is set without `username`, Kestra fails to start.
- If `kestra.queue.jdbc.type` differs from `kestra.repository.type` and no `url` is set, Kestra fails to start, because the queue would run SQL for one engine against the other.

Keep `kestra.queue.type` and `kestra.queue.jdbc.type` identical: `kestra.queue.type` selects which queue table schema Kestra creates, and `kestra.queue.jdbc.type` selects the SQL dialect for the connection.

Only the `queues` table moves to the dedicated database. Flows, executions, and Kestra's other state tables stay in the main database. To tune the queue's connection pool, see [Connection pooling and JDBC queue tuning](#connection-pooling-and-jdbc-queue-tuning).

:::alert{type="warning"}
Kestra records queue schema migrations in the main database and skips any migration already recorded there. It creates the `queues` table in a dedicated database only when the main database has no record of those migrations, such as on a new installation. If you move an existing instance's queue to an empty database, or replace the queue database with an empty one, Kestra fails to start with `relation "queues" does not exist`.
:::

## Log data store

By default, execution logs are stored in the same database as flows and executions. In Kestra 2.0+, you can route logs to a separate store by setting `kestra.logs.type`. If this key is not set, logs continue to use the repository backend — no migration needed.

```yaml
kestra:
  logs:
    type: postgres          # or h2, mysql, elasticsearch
    postgres:
      url: jdbc:postgresql://logs-db:5432/kestra_logs
      username: kestra
      password: k3str4
```

The External Log Data Store is an Enterprise Edition feature. Both JDBC (H2, Postgres, MySQL) and Elasticsearch backends require EE. For full configuration examples and the capability reference, see the [External Log Data Store](../../10.administrator-guide/log-data-store/index.md) guide.

## Connection pooling and JDBC queue tuning

Most users can keep the defaults here until they see either connection pressure or queue latency. This section matters most for larger deployments, split-component topologies, or databases that are already under load.

Kestra uses HikariCP for datasource pooling. Common options include:

| Property | Purpose | Default |
| --- | --- | --- |
| `maximum-pool-size` | Maximum number of open connections | `10` |
| `minimum-idle` | Minimum number of idle connections | `10` |
| `connection-timeout` | Max wait for a connection (ms) | `30000` |
| `idle-timeout` | Max idle time (ms) | `600000` |
| `max-lifetime` | Max connection lifetime (ms) | `1800000` |

:::collapse{title="Full HikariCP property reference"}
| Property | Type | Description | Default |
| --- | --- | --- | --- |
| `url` | String | JDBC connection string | — |
| `username` | String | Database username | — |
| `password` | String | Database password | — |
| `catalog` | String | Default catalog | driver default |
| `schema` | String | Default schema | driver default |
| `transaction-isolation` | String | Default transaction isolation level. On MySQL, set to `TRANSACTION_READ_COMMITTED` unless the server already uses `READ-COMMITTED`. | driver default |
| `pool-name` | String | Pool name | `HikariPool-<generated>` |
| `maximum-pool-size` | Int | Maximum number of open connections | `10` |
| `minimum-idle` | Long | Minimum number of idle connections | `10` |
| `connection-timeout` | Long | Max time to wait for a connection (ms) | `30000` |
| `idle-timeout` | Long | Max time a connection can be idle (ms) | `600000` |
| `max-lifetime` | Long | Max connection lifetime (ms) | `1800000` |
| `validation-timeout` | Long | Max time to validate a connection (ms) | `5000` |
| `initialization-fail-timeout` | Long | Timeout for pool initialization failure (ms) | `1` |
| `leak-detection-threshold` | Long | Threshold before a connection leak is reported (ms) | `0` |
| `connection-init-sql` | String | SQL executed on each new connection | `null` |
| `connection-test-query` | String | Query used to validate connections | `null` |
:::

Example:

```yaml
datasources:
  postgres:
    url: jdbc:postgresql://localhost:5432/kestra
    driver-class-name: org.postgresql.Driver
    username: kestra
    password: k3str4
    maximum-pool-size: 20
    minimum-idle: 10
```

A [dedicated queue database](#dedicated-queue-database) has its own pool, named `kestra-queue-<type>` unless you set `pool-name`. Set its HikariCP options under `kestra.queue.jdbc` instead of `datasources`:

```yaml
kestra:
  queue:
    jdbc:
      type: postgres
      url: jdbc:postgresql://pg-queue:5432/kestra_queue
      username: kestra
      password: k3str4
      maximum-pool-size: 20
```

Rough connection planning:

- standalone server: about 10 connections
- split components: about 40 connections
- split components with 3 replicas: about 120 connections

JDBC queues long-poll the `queues` table. Lower intervals reduce latency but increase database load:

```yaml
kestra:
  jdbc:
    queues:
      poll-size: 100
      min-poll-interval: 25ms
      max-poll-interval: 1000ms
      poll-switch-interval: 5s
```

The JDBC cleaner removes old queue rows:

```yaml
kestra:
  jdbc:
    cleaner:
      initial-delay: 1h
      fixed-delay: 1h
      retention: 7d
```

To reject oversized messages before they reach the `queues` table, see [Queue prefix and message protection](#queue-prefix-and-message-protection).

If you are not troubleshooting queue throughput or database pressure, you can usually leave the JDBC queue settings alone and return to them only when scaling.

## Queue prefix and message protection

These properties apply to every queue backend: JDBC, Kafka, Redis, and AMQP.

| Property | Description | Default |
|---|---|---|
| `kestra.queue.prefix` | Name prefix added to every queue. Use this when multiple Kestra clusters share one backend to prevent stream collisions. With Kafka, it also starts every consumer group ID, unless [`kestra.queue.kafka.client.consumer-prefix`](../06.enterprise-and-advanced/index.md#elasticsearch-kafka-and-indexing) is set. | — |
| `kestra.queue.message-protection.enabled` | Reject messages larger than `limit` before they reach the backend. Terminal execution states are always allowed through regardless of size. | `true` |
| `kestra.queue.message-protection.limit` | Maximum serialized message size in bytes. Required when `message-protection.enabled` is `true`. | `1048576` (1 MiB) |

```yaml
kestra:
  queue:
    prefix: prod
    message-protection:
      enabled: true
      limit: 1048576   # 1 MiB
```

Set `prefix` when multiple Kestra clusters share one queue backend, for example staging and production on the same Kafka cluster or Redis instance. Kestra adds the prefix to every queue name, so each cluster reads and writes only its own queues.

## Internal storage

`kestra.storage.type` controls where Kestra stores internal files such as task outputs, namespace files, and execution artifacts. Choose the backend based on durability and whether all Kestra components can reach the same storage.

Common options include:

- `local` for local testing
- `s3`
- `s3files`
- `gcs`
- `azure`
- `minio` for any S3-compatible object store
- other object-storage-compatible backends

The default local storage is fine for local testing but not for every production topology. The important distinction is whether every Kestra component can see the same files.

:::alert{type="info"}
The examples on this page use the kebab-case keys of `application.yml`. To configure [dedicated storage for a tenant](../../07.enterprise/02.governance/tenants/index.md#dedicated-storage-and-secrets-backend-per-tenant) or a namespace in the UI, rename the keys to camelCase, for example `accessKey` instead of `access-key`. See [Use camelCase keys](../../07.enterprise/02.governance/tenants/index.md#use-camelcase-keys).
:::

### Local storage deployment guidance

Local storage works well for standalone deployments with a persistent volume. In distributed deployments, it only works safely when all components share the same filesystem through a `ReadWriteMany` volume or an equivalent shared storage layer.

If that shared filesystem does not exist, move to object storage instead of trying to share host paths between services.

### Storage isolation

Storage isolation restricts which Kestra services are permitted to access internal storage files directly:

```yaml
kestra:
  storage:
    type: gcs
    isolation:
      enabled: true
      denied-services:
        - EXECUTOR
```

| Property | Description |
|---|---|
| `isolation.enabled` | Enable service isolation (default `false`). |
| `isolation.denied-services` | List of Kestra service names that must not access storage (e.g. `EXECUTOR`, `INDEXER`, `SCHEDULER`). |

---

### Local

```yaml
kestra:
  storage:
    type: local
    local:
      base-path: /app/storage
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `base-path` | string | **Yes** | — | Filesystem path where Kestra stores internal files. |

Local storage works for standalone deployments with a persistent volume. In distributed deployments, it only works safely when all components share the same filesystem through a `ReadWriteMany` volume or equivalent shared storage. If that is not the case, use object storage instead.

---

### AWS S3

#### Minimum configuration

```yaml
kestra:
  storage:
    type: s3
    s3:
      bucket: my-kestra-bucket
      region: us-east-1
```

With explicit credentials:

```yaml
kestra:
  storage:
    type: s3
    s3:
      bucket: my-kestra-bucket
      region: us-east-1
      access-key: YOUR_ACCESS_KEY
      secret-key: YOUR_SECRET_KEY
```

#### Configuration reference

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `bucket` | string | **Yes** | — | S3 bucket for internal storage. |
| `access-key` | string | No | — | AWS access key ID. Falls back to `DefaultCredentialsProvider` if not set. |
| `secret-key` | string | No | — | AWS secret access key. |
| `region` | string | No | — | AWS region (e.g. `us-east-1`). |
| `endpoint` | string | No | — | Custom endpoint URL for S3-compatible services or VPC PrivateLink. |
| `force-path-style` | boolean | No | `false` | Force path-style addressing instead of virtual-hosted style. |
| `path` | string | No | — | Object key prefix within the bucket (e.g. `kestra/`). |
| `sts-role-arn` | string | No | — | IAM role ARN to assume via STS before accessing the bucket. |
| `sts-role-external-id` | string | No | — | External ID for STS AssumeRole. |
| `sts-role-session-name` | string | No | — | Session name for the assumed role. |
| `sts-role-session-duration` | duration | No | `PT15M` | Duration of the assumed-role session. |
| `sts-endpoint-override` | string | No | — | Override the STS endpoint URL. |
| `proxy` | object | No | — | HTTP proxy for every call to S3 and STS. See [Proxy](#proxy). |
| `s3-files-compatible` | boolean | No | `false` | Enable S3 bucket versioning when the bucket is first initialized. Set to `true` when the same bucket is shared with the `S3FilesStorage` backend (`type: s3-files`), which mounts S3 Files as a local NFS filesystem and requires versioning to be enabled. |

#### S3-compatible endpoints

The `s3` backend targets Amazon S3 by default. Set `endpoint` to point that same backend at another S3-compatible object store, for example Backblaze B2, Cloudflare R2, or Ceph. Some endpoints also require `force-path-style: true`. Self-hosted S3-compatible stores can alternatively use the dedicated [`type: minio`](#s3-compatible-storage) backend.

```yaml
kestra:
  storage:
    type: s3
    s3:
      bucket: my-kestra-bucket
      endpoint: https://your-s3-endpoint.example.com
      force-path-style: true
      access-key: YOUR_ACCESS_KEY
      secret-key: YOUR_SECRET_KEY
```

#### Proxy

Set `proxy` when Kestra must reach S3 through an HTTP proxy, for example in a network where an authenticated proxy is the only way out. The proxy applies to every client of the storage: S3, S3 CRT transfers, and STS (`sts-role-arn` and web identity tokens). There is no list of hosts that bypass the proxy, so a custom `endpoint` also goes through it.

```yaml
kestra:
  storage:
    type: s3
    s3:
      bucket: my-kestra-bucket
      region: us-east-1
      proxy:
        type: HTTP
        address: proxy.example.com
        port: 3128
        username: kestra
        password: ${S3_PROXY_PASSWORD}
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `proxy.type` | string | **Yes**, `HTTP` | `DIRECT` | Set `HTTP` to use the proxy. With the default `DIRECT`, the proxy is ignored and Kestra logs a warning if `address` is set. SOCKS is not supported. |
| `proxy.address` | string | **Yes**, when `type` is `HTTP` | — | Host name or IP address of the proxy. An empty `address` means no proxy. |
| `proxy.port` | integer | **Yes**, when `address` is set | — | Port of the proxy, from `1` to `65535`. |
| `proxy.username` | string | No | — | Username for Basic proxy authentication. Set it together with `password`. |
| `proxy.password` | string | No | — | Password for Basic proxy authentication. Set it together with `username`. |

When `proxy` is set:

- `proxy` takes precedence over the `HTTPS_PROXY` and `HTTP_PROXY` environment variables and the JVM proxy settings. Without `proxy`, Kestra keeps using those settings as before.
- Values are read as is: expressions are not evaluated in this configuration. Use environment variable placeholders such as `${S3_PROXY_PASSWORD}` for the password.
- Kestra fails to start with a configuration error if `type` is `SOCKS`, if `port` is missing or out of range, or if only one of `username` and `password` is set. The password is never logged.

#### Credential resolution order

1. `access-key` / `secret-key` in config.
2. `sts-role-arn` — role assumption chained on top of any resolved identity.
3. `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` environment variables.
4. AWS CLI profile (`~/.aws/credentials`).
5. EKS Pod Identity or IRSA (IAM Roles for Service Accounts).
6. EC2/ECS instance metadata profile.

:::alert{type="warning"}
If you inject S3 credentials through Helm `extraEnvVars`, use double underscores on multi-word property names. `KESTRA_STORAGE_S3_ACCESS_KEY` is parsed as `kestra.storage.s3.access.key` (nested) and rejected at startup. Use `KESTRA_STORAGE_S3_ACCESS__KEY` instead. See [Environment variable conversion](../01.configuration-basics/index.md#environment-variable-conversion).
:::

#### Permissions

Grant the IAM identity Kestra uses (user, role, or instance profile) the following permissions on the bucket:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:ListBucket", "s3:GetBucketLocation"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET/*"
    }
  ]
}
```

If `s3-files-compatible: true` is set, also include `s3:PutBucketVersioning` in the bucket-level statement. If `sts-role-arn` is set, the calling identity additionally needs `sts:AssumeRole` on that role ARN.

---

### Google Cloud Storage

#### Minimum configuration

```yaml
kestra:
  storage:
    type: gcs
    gcs:
      bucket: my-kestra-bucket
      project-id: my-gcp-project
```

With an explicit service account key:

```yaml
kestra:
  storage:
    type: gcs
    gcs:
      bucket: my-kestra-bucket
      project-id: my-gcp-project
      service-account: |
        { "type": "service_account", ... }
```

#### Configuration reference

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `bucket` | string | **Yes** | — | GCS bucket for internal storage. |
| `project-id` | string | No | — | GCP project ID. |
| `service-account` | string | No | — | Service account JSON key. Falls back to `GOOGLE_APPLICATION_CREDENTIALS` or ambient credentials (GKE Workload Identity, GCE metadata) if omitted. |
| `path` | string | No | — | Object prefix within the bucket (e.g. `kestra/`). |
| `proxy` | object | No | — | HTTP proxy for every call to GCS and the Google authentication endpoints. See [Proxy](#proxy-1). |

#### Proxy

Set `proxy` when Kestra must reach Google Cloud through an HTTP proxy, for example in a network where an authenticated proxy is the only way out. The proxy applies to the storage calls and to the credential calls: token refresh, default credentials, and IAM `signBlob`. The GCE metadata server (`169.254.169.254`, `metadata.google.internal`, `metadata`, and the `GCE_METADATA_HOST` host), used by the default credentials on GCE and GKE, is always reached directly.

```yaml
kestra:
  storage:
    type: gcs
    gcs:
      bucket: my-kestra-bucket
      project-id: my-gcp-project
      proxy:
        type: HTTP
        address: proxy.example.com
        port: 3128
        username: kestra
        password: ${GCS_PROXY_PASSWORD}
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `proxy.type` | string | **Yes**, `HTTP` | `DIRECT` | Set `HTTP` to use the proxy. With the default `DIRECT`, the proxy is ignored and Kestra logs a warning if `address` is set. SOCKS is not supported. |
| `proxy.address` | string | **Yes**, when `type` is `HTTP` | — | Host name or IP address of the proxy. An empty `address` means no proxy. |
| `proxy.port` | integer | **Yes**, when `address` is set | — | Port of the proxy, from `1` to `65535`. |
| `proxy.username` | string | No | — | Username for Basic proxy authentication. Set it together with `password`. |
| `proxy.password` | string | No | — | Password for Basic proxy authentication. Set it together with `username`. |

When `proxy` is set:

- `proxy` takes precedence over the `HTTPS_PROXY` and `HTTP_PROXY` environment variables and the JVM proxy settings. Without `proxy`, Kestra keeps using those settings as before.
- Kestra sends the credentials after the proxy answers `407` with a `Proxy-Authenticate` challenge. A proxy that rejects an unauthenticated request without this challenge is not supported.
- Values are read as is: expressions are not evaluated in this configuration. Use environment variable placeholders such as `${GCS_PROXY_PASSWORD}` for the password.
- Kestra fails to start with a configuration error if `type` is `SOCKS`, if `port` is missing or out of range, or if only one of `username` and `password` is set. The password is never logged.

#### Credential resolution order

1. `service-account` JSON key in config.
2. `GOOGLE_APPLICATION_CREDENTIALS` environment variable pointing to a key file.
3. Google default application credentials (Workload Identity on GKE, GCE metadata server, gcloud CLI).

:::alert{type="warning"}
`KESTRA_STORAGE_GCS_PROJECT_ID` is parsed as `kestra.storage.gcs.project.id` (nested) and rejected at startup. Use `KESTRA_STORAGE_GCS_PROJECT__ID` with double underscores, or keep the value in YAML. See [Environment variable conversion](../01.configuration-basics/index.md#environment-variable-conversion).
:::

#### Permissions

Assign the `roles/storage.objectAdmin` predefined role on the bucket (not the project) to the service account or workload identity principal. Fine-grained equivalent:

| Permission | Purpose |
|---|---|
| `storage.objects.create` | Upload files to internal storage |
| `storage.objects.delete` | Remove files from internal storage |
| `storage.objects.get` | Download files from internal storage |
| `storage.objects.list` | List objects in the bucket |
| `storage.buckets.get` | Read bucket metadata |

---

### S3 Files

Use `s3files` when Kestra runs on a host where an [S3 Files](https://aws.amazon.com/blogs/aws/launching-s3-files-making-s3-buckets-accessible-as-file-systems/) NFS filesystem is already mounted locally. This backend reads and writes directly through the local filesystem — no S3 SDK or AWS credentials are required.

Mount the NFS filesystem on every host that runs a Kestra component before configuring this backend. All components must share the same mount path.

```yaml
kestra:
  storage:
    type: s3files
    s3files:
      mount-path: "/mnt/s3files"
```

`mount-path` must point to a directory that exists and is readable and writable by the Kestra process. Kestra will not create the directory on startup.

Object metadata is stored in `.meta` sidecar files alongside each object on the filesystem. Custom S3 object metadata is not exposed through this backend.

If you prefer to keep the S3 SDK path (for example, because not every host has the NFS mount), use the standard `s3` backend with `s3-files-compatible: true` instead.

---

### Azure Blob Storage

:::alert{type="info"}
Disable hierarchical namespace on the target container. That Azure feature is not supported by the storage backend.
:::

#### Minimum configuration

```yaml
kestra:
  storage:
    type: azure
    azure:
      endpoint: https://myaccount.blob.core.windows.net
      container: kestra-storage
```

#### Configuration reference

**Connection**

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `endpoint` | string | **Yes** | — | Azure Blob service endpoint (e.g. `https://<account>.blob.core.windows.net`). |
| `container` | string | **Yes** | — | Container name used for internal storage. |
| `proxy` | object | No | — | HTTP or SOCKS proxy for Blob Storage and Microsoft Entra ID token calls. See [Proxy](#proxy-2). |

**Connection string auth**

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `connection-string` | string | No | — | Full Azure Storage connection string. Highest-priority auth — if set, all other auth properties are ignored. |

**Shared key auth**

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `shared-key-account-name` | string | No | — | Storage account name. Used together with `shared-key-account-access-key`. |
| `shared-key-account-access-key` | string | No | — | Storage account access key. |

**SAS token auth**

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `sas-token` | string | No | — | Shared Access Signature token. |

**Managed identity auth**

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `managed-identity-client-id` | string | No | — | Client ID of a user-assigned managed identity. Omit for system-assigned. |
| `managed-identity-resource-id` | string | No | — | Resource ID of a user-assigned managed identity. Alternative to `managed-identity-client-id`. |

**Workload identity auth**

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `workload-identity-client-id` | string | No | — | Client ID for Azure Workload Identity (AKS federated credentials). |

**All auth modes**

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `additionally-allowed-tenants` | string[] | No | — | Additional tenant IDs the credential may acquire tokens for. Use `"*"` to allow any tenant. |

#### Credential resolution order

1. `connection-string` — if set, all other auth properties are skipped.
2. `shared-key-account-name` + `shared-key-account-access-key`.
3. `sas-token`.
4. `DefaultAzureCredential` chain — environment variables (`AZURE_CLIENT_ID`, `AZURE_CLIENT_SECRET`, `AZURE_TENANT_ID`), then managed identity (honoring `managed-identity-client-id` / `managed-identity-resource-id`), then workload identity (honoring `workload-identity-client-id`), then Azure CLI.

#### Proxy

Set `proxy` when Kestra must reach Azure through an HTTP or SOCKS proxy, for example in a network where an authenticated proxy is the only way out. The proxy applies to both Blob Storage calls and Microsoft Entra ID token calls, and Kestra sends the credentials on the first connection to the proxy.

```yaml
kestra:
  storage:
    type: azure
    azure:
      endpoint: https://myaccount.blob.core.windows.net
      container: kestra-storage
      proxy:
        address: proxy.example.com
        port: 3128
        username: kestra
        password: ${PROXY_PASSWORD}
        non-proxy-hosts: "*.internal.example.com"
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `proxy.type` | string | No | `HTTP` | `HTTP` for an HTTP proxy, `SOCKS` for a SOCKS5 proxy, `DIRECT` to disable the proxy. |
| `proxy.address` | string | **Yes**, when `proxy` is set | — | Host name or IP address of the proxy. |
| `proxy.port` | integer | **Yes**, when `proxy` is set | — | Port of the proxy, from `1` to `65535`. |
| `proxy.username` | string | No | — | Username for Basic proxy authentication. Set it together with `password`. |
| `proxy.password` | string | No | — | Password for Basic proxy authentication. Set it together with `username`. |
| `proxy.non-proxy-hosts` | string | No | — | Hosts that bypass the proxy, separated by `\|`, with `*` wildcards, for example `*.internal.example.com\|10.0.0.1`. |

When `proxy` is set:

- `169.254.169.254`, `localhost`, and `127.0.0.1` always bypass the proxy, so managed identity and workload identity keep reaching their local token endpoints.
- `proxy` takes precedence over the `HTTPS_PROXY` and `HTTP_PROXY` environment variables and the JVM proxy settings. Without `proxy`, the Azure SDK keeps using those settings as before.
- Kestra fails to start with a `407 Proxy Authentication Required` error if the proxy rejects the credentials, and with a configuration error if `address` or `port` is missing or if only one of `username` and `password` is set.

#### Permissions

Assign the **Storage Blob Data Contributor** built-in role to the identity (service principal, managed identity, or workload identity principal) on the container or storage account. This role covers all data-plane read, write, and delete operations on blobs.

Connection string and shared key auth carry full data-plane access inherently and do not require a role assignment.

---

### S3-compatible storage

Use `type: minio` for any S3-compatible object storage, such as Ceph RGW, SeaweedFS, Garage, Versity S3 Gateway, or Outscale OOS. The type name comes from the MinIO Java client library the backend uses. It does not require a MinIO server.

:::alert{type="warning"}
The open source MinIO server is no longer maintained: its repository was archived in April 2026 and MinIO no longer publishes community Docker images. If you run Kestra on a MinIO server, plan a move to another S3-compatible store. The `minio` storage type keeps working with the new endpoint.
:::

#### Minimum configuration

```yaml
kestra:
  storage:
    type: minio
    minio:
      endpoint: s3.example.com
      port: 9000
      secure: false
      access-key: ${AWS_ACCESS_KEY_ID}
      secret-key: ${AWS_SECRET_ACCESS_KEY}
      region: "default"
      bucket: my-bucket
      part-size: 5MB
      # httpConnectTimeout: PT10S  # optional; omit to use OkHttp default (10 s)
      # httpReadTimeout: PT10S     # optional; omit to use OkHttp default (10 s)
      # httpWriteTimeout: PT10S    # optional; omit to use OkHttp default (10 s)
```

#### Configuration reference

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `endpoint` | string | **Yes** | — | S3-compatible server hostname or URL. |
| `port` | integer | No | `0` | Server port. Default `0` uses the standard port for the chosen scheme. |
| `secure` | boolean | No | `false` | Use TLS for the connection. |
| `access-key` | string | No | — | Access key ID. |
| `secret-key` | string | No | — | Secret access key. |
| `region` | string | No | — | Region to include in request signing. |
| `bucket` | string | **Yes** | — | Bucket name. |
| `part-size` | size | No | `5MB` | Multipart upload part size. Minimum 5 MiB. |
| `vhost` | boolean | No | `false` | Enable virtual-hosted style bucket URLs (`bucket.endpoint`). Leave `false` for path-style addressing. |
| `ca-pem` | string | No | — | CA certificate PEM for custom TLS trust. |
| `client-pem` | string | No | — | Client certificate PEM for mutual TLS. |
| `http-connect-timeout` | duration | No | — | HTTP connection timeout. |
| `http-read-timeout` | duration | No | — | HTTP read timeout. |
| `http-write-timeout` | duration | No | — | HTTP write timeout. |
| `http-connection-keep-alive` | duration | No | — | HTTP keep-alive duration. |
| `proxy-configuration` | object | No | — | Proxy used to reach the S3 endpoint and the STS credential calls. See [Proxy](#proxy-3). |
| `ssl-options` | object | No | — | Advanced SSL/TLS options (protocols, cipher suites, trust manager). |

If your object store requires virtual-hosted style addressing, set `vhost: true` and point `endpoint` at the base domain rather than `bucket.domain`.

#### Proxy

Set `proxy-configuration` when Kestra must reach the S3-compatible endpoint through a proxy, for example in a network where an authenticated proxy is the only way out. When `access-key` and `secret-key` are not set, the STS credential calls also go through the proxy. Instance metadata endpoints (EC2 IMDS, ECS and EKS container credentials) are always reached directly.

```yaml
kestra:
  storage:
    type: minio
    minio:
      endpoint: s3.example.com
      bucket: my-bucket
      proxy-configuration:
        type: HTTP
        address: proxy.example.com
        port: 3128
        username: kestra
        password: ${PROXY_PASSWORD}
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `proxy-configuration.type` | string | **Yes**, `HTTP` or `SOCKS` | `DIRECT` | `HTTP` for an HTTP proxy, `SOCKS` for a SOCKS proxy. The default `DIRECT` means no proxy. |
| `proxy-configuration.address` | string | **Yes**, when `type` is not `DIRECT` | — | Host name or IP address of the proxy. |
| `proxy-configuration.port` | integer | **Yes**, when `type` is not `DIRECT` | — | Port of the proxy. |
| `proxy-configuration.username` | string | No | — | Username for Basic proxy authentication. Used only with an `HTTP` proxy, and only when `password` is also set. |
| `proxy-configuration.password` | string | No | — | Password for Basic proxy authentication. Used only with an `HTTP` proxy, and only when `username` is also set. |

When `proxy-configuration` is set:

- It takes precedence over the JVM proxy settings (`http.proxyHost`, `https.proxyHost`).
- If the proxy rejects the credentials, the call fails after one authenticated attempt instead of retrying.

#### Permissions

Grant the access key read and write access to the bucket. On stores that accept AWS-style IAM policies, use a policy like the following:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:ListBucket", "s3:GetBucketLocation"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET"
    },
    {
      "Effect": "Allow",
      "Action": ["s3:GetObject", "s3:PutObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::YOUR_BUCKET/*"
    }
  ]
}
```

If your store does not accept IAM policies, apply the equivalent bucket ACL or user permissions through its admin interface.

---

If large bucket operations such as `deleteByPrefix()` produce `SocketException: Socket closed` errors on heavily loaded or large buckets, increase `httpReadTimeout` or set it to `PT0S` to disable the timeout entirely.

### SeaweedFS

```yaml
kestra:
  storage:
    type: seaweedfs
    seaweedfs:
      filer-host: localhost
      filer-port: 18888
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `filer-host` | string | **Yes** | — | Hostname or IP of the SeaweedFS filer server. |
| `filer-port` | integer | No | `18888` | gRPC port of the SeaweedFS filer server. |
| `prefix` | string | No | `""` | Filer folder under which Kestra stores all data. For example, `kestra` stores files under `/kestra/<tenant>/...`. Applied from `storage-seaweedfs` 2.0.0; earlier versions ignore it and write to the filer root. |
| `replication` | string | No | `"000"` | Replication factor (`000` = no replication, `001` = 1 copy). |

SeaweedFS has no built-in authentication. Control access at the network level by restricting which hosts can reach the filer gRPC port.

:::alert{type="warning"}
If you set `prefix` before upgrading to `storage-seaweedfs` 2.0.0, your data is still at the filer root. Either remove `prefix` from the configuration, or stop every Kestra component and, in `weed shell`, run `fs.mkdir /<prefix>` and `fs.mv /<folder> /<prefix>/` for each tenant folder and instance-level folder such as `_plugins` before restarting. Don't run old and new plugin versions side by side.
:::

To move existing data from MinIO or Amazon S3 to SeaweedFS, see [Migrate to SeaweedFS](../../10.administrator-guide/backup-and-restore/index.md#migrate-to-seaweedfs).

---

### Cloudflare R2

```yaml
kestra:
  storage:
    type: cloudflare
    cloudflare:
      account-id: YOUR_CLOUDFLARE_ACCOUNT_ID
      bucket: kestra-storage
      access-key-id: YOUR_R2_ACCESS_KEY_ID
      secret-access-key: YOUR_R2_SECRET_ACCESS_KEY
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `account-id` | string | **Yes** | — | Cloudflare account ID, used to build the R2 endpoint. |
| `bucket` | string | **Yes** | — | R2 bucket name. |
| `access-key-id` | string | No | — | R2 API token access key ID. |
| `secret-access-key` | string | No | — | R2 API token secret access key. |
| `path` | string | No | — | Object key prefix within the bucket. |
| `endpoint-override` | string | No | — | Override the R2 endpoint URL (used for testing with S3-compatible services). |
| `proxy` | object | No | — | HTTP proxy for every R2 call. See [Proxy](#proxy-4). |

#### Proxy

Set `proxy` when Kestra must reach Cloudflare R2 through an HTTP proxy, for example in a network where an authenticated proxy is the only way out. The proxy applies to every R2 call, from both the synchronous and the asynchronous client.

```yaml
kestra:
  storage:
    type: cloudflare
    cloudflare:
      account-id: YOUR_CLOUDFLARE_ACCOUNT_ID
      bucket: kestra-storage
      access-key-id: YOUR_R2_ACCESS_KEY_ID
      secret-access-key: YOUR_R2_SECRET_ACCESS_KEY
      proxy:
        address: proxy.example.com
        port: 3128
        username: kestra
        password: ${PROXY_PASSWORD}
```

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `proxy.type` | string | No | `HTTP` | `HTTP` routes R2 calls through the proxy, `DIRECT` disables it. SOCKS is not supported. |
| `proxy.address` | string | **Yes**, when `type` is `HTTP` | — | Host name or IP address of the proxy, without a scheme or path. For example, `proxy.example.com`. |
| `proxy.port` | integer | **Yes**, when `type` is `HTTP` | — | Port of the proxy, from `1` to `65535`. |
| `proxy.username` | string | No | — | Username for Basic proxy authentication. Set it together with `password`. |
| `proxy.password` | string | No | — | Password for Basic proxy authentication. Set it together with `username`. |

When `proxy` is set:

- `proxy` takes precedence over the `HTTPS_PROXY` and `HTTP_PROXY` environment variables and the JVM proxy settings. Hosts listed in `NO_PROXY` or the JVM `http.nonProxyHosts` setting still go direct. Without `proxy`, or with `type: DIRECT`, Kestra keeps using the environment and JVM settings as before.
- Kestra fails to start with a configuration error if `type` is `SOCKS`, if `address` is missing or contains a scheme, a path, or user information, if `port` is missing or out of range, or if only one of `username` and `password` is set.

#### Permissions

Create an R2 API token with **Object Read & Write** permissions. Scope the token to the specific bucket rather than all buckets. R2 does not use IAM-style policies — permissions are set directly on the API token in the Cloudflare dashboard under **R2 → Manage R2 API Tokens**.

---

### Huawei OBS

Kestra supports Huawei Cloud Object Storage Service (OBS) as an internal storage backend.

#### Minimum configuration

```yaml
kestra:
  storage:
    type: obs
    obs:
      access-key: YOUR_OBS_ACCESS_KEY
      secret-key: YOUR_OBS_SECRET_KEY
      bucket: kestra-storage
      region: cn-north-4
```

#### Configuration reference

| Property | Type | Required | Default | Description |
|---|---|---|---|---|
| `access-key` | string | **Yes** | — | OBS access key (AK). |
| `secret-key` | string | **Yes** | — | OBS secret key (SK). |
| `bucket` | string | **Yes** | — | OBS bucket for internal storage. |
| `region` | string | No | — | Huawei Cloud region (e.g. `cn-north-4`). Resolves to `https://obs.<region>.myhuaweicloud.com`. Ignored when `endpoint` is set. |
| `endpoint` | string | No | — | Explicit OBS or S3-compatible endpoint URL. Takes precedence over `region`. |
| `security-token` | string | No | — | Security token for temporary AK/SK credentials. |
| `path` | string | No | — | Object key prefix within the bucket. |
| `path-style-access` | boolean | No | `false` | Use path-style bucket addressing. Required for most S3-compatible endpoints. |

#### Permissions

Attach a bucket policy or Huawei IAM policy granting the AK/SK identity the following actions on the bucket and its objects:

| Action | Scope |
|---|---|
| `obs:bucket:ListAllMyBuckets`, `obs:bucket:ListBucket`, `obs:bucket:GetBucketLocation` | Bucket |
| `obs:object:GetObject`, `obs:object:PutObject`, `obs:object:DeleteObject` | Objects (`/*`) |

Alternatively, assign the predefined **OBSFullAccess** Huawei IAM policy scoped to the bucket if a custom bucket policy is not required.

## Server, environment, and JVM settings

These settings shape how the instance presents itself and how the Java process behaves at runtime. They are less about feature enablement and more about making the deployment fit its environment.

Common runtime areas include:

- `kestra.server.*` for basic auth and liveness
- `kestra.url` for the instance URL
- `kestra.environment.*` for environment display metadata
- `JAVA_OPTS` for JVM tuning such as timezone and heap settings
- `kestra.variables.*` for global variables and recursive rendering behavior

Environment metadata shown in the UI:

```yaml
kestra:
  environment:
    name: Production
    color: "#FCB37C"
```

JVM settings are usually passed through `JAVA_OPTS`:

```bash
export JAVA_OPTS="-Duser.timezone=Europe/Paris -Xmx1g"
```

Common uses include:

- setting `user.timezone` to control scheduling and log display
- setting a fixed heap with `-Xmx`
- configuring Java proxy settings for outbound access

Global variables and rendering behavior also live here:

```yaml
kestra:
  variables:
    env-vars-prefix: ENV_
    globals:
      region: eu-west-1
    recursive-rendering: true
    cache-enabled: true
```

`env-vars-prefix` controls which environment variables become available in expressions under `envs.*`. For example, `ENV_MY_VARIABLE` becomes `{{ envs.my_variable }}`.

Use `globals` for values that need to be available in every flow, `recursive-rendering` only when you intentionally want pre-0.14 recursive behavior, and `cache-enabled` when you need to trade CPU for correctness while debugging template changes. Set `cache-size` to limit the number of cached templates (default `1000`):

```yaml
kestra:
  variables:
    cache-size: 1000
```

## Optional runtime features

These settings are not part of the core queue or repository setup, but they do matter in real deployments.

Some notifications and generated links depend on `kestra.url` being set to the public base URL without `/ui` or `/api`:

```yaml
kestra:
  url: https://www.my-host.com/kestra/
```

The web UI can also be customized at runtime:

```yaml
kestra:
  webserver:
    google-analytics: UA-12345678-1
    html-head: |
      <style type="text/css">
        .v-sidebar-menu .logo:after {
          content: "Local";
        }
      </style>
```

Use `html-head` sparingly for environment banners, extra CSS, or internal scripts that must load with the app shell.

### Local file access

To allow universal file access from host-mounted paths, both mount the directory and add it to the allowlist:

```yaml
kestra:
  local-files:
    allowed-paths:
      - /scripts
    enable-preview: false
```

Without the allowlist, file-access URIs pointing at local host paths will be rejected even if the path is mounted into the container.

The `io.kestra.plugin.fs.local.Upload` and `io.kestra.plugin.fs.local.Uploads` tasks enforce their own `allowed-paths` check, independent of `kestra.local-files.allowed-paths`. Configure permitted directories under `plugins.configurations`:

```yaml
kestra:
  plugins:
    configurations:
      - type: io.kestra.plugin.fs.local.Uploads
        values:
          allowed-paths:
            - /data/uploads
      - type: io.kestra.plugin.fs.local.Upload
        values:
          allowed-paths:
            - /data/uploads
```

## When to use this page

- Need logs, telemetry, metrics, endpoints, CORS, or SSL: [Observability and Networking](../03.observability-and-networking/index.md)
- Need static policies, retries, task temp storage, templates, or system flows: [Plugins and Execution](../04.plugins-and-execution/index.md)
- Need secret backends or server hardening: [Security and Secrets](../05.security-and-secrets/index.md)
