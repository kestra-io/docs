---
title: "Plugins in Kestra: Tasks, Triggers, Integrations"
h1: Find, Choose, and Use Kestra Plugins for Any Integration
description: Understand how Kestra plugins work, how to choose versions, and where to find or build the right integration.
sidebarTitle: Plugins
icon: /src/contents/docs/icons/flow.svg
docId: plugins
---

Plugins are the integrations that let flows connect to databases, APIs, file systems, queues, and runtime environments. Every task and trigger in Kestra is provided by a plugin. Browse the full catalog at [kestra.io/plugins](/plugins).

For the security plugins grouped by job, such as detection and response or code scanning, see [Security Automation](../../security-automation/index.mdx).

## Plugin categories

Plugins come in three categories:

- **Tasks** perform work (HTTP, JDBC, Python, Spark, Script, etc.).
- **Triggers** start executions ([Schedule](../07.triggers/01.schedule-trigger/index.md), [Webhook](../07.triggers/03.webhook-trigger/index.md), [Kafka](../07.triggers/05.realtime-trigger/index.md), Pub/Sub).
- **Conditions** control when triggers fire or which branch of a [Switch](/plugins/core/flow/io.kestra.plugin.core.flow.switch) runs.

:::alert{type="info"}
The [Docs MCP Server](../../develop-with-ai/02.kestra-mcp-resources/index.md) gives AI coding agents like Claude Code and Cursor live access to plugin task schemas, properties, and version history. Add it to your agent for accurate plugin reference while writing flows.
:::

## Choosing versions

Kestra can host multiple versions of the same plugin:

- Pin a version on an individual task or trigger with `version: "1.0.0"`.
- When `version` is omitted, the instance-wide default applies (often `LATEST`).
- In Enterprise Edition, the Instance Owner installs and manages versions from the **Plugins** page (see [Versioned Plugins](../../07.enterprise/05.instance/versioned-plugins/index.md#from-the-ui)).

```yaml
id: postgres_query
namespace: company.team

tasks:
  - id: fetch
    type: io.kestra.plugin.jdbc.postgresql.Query
    version: "1.0.0"
    url: jdbc:postgresql://127.0.0.1:56982/
    username: "{{ secret('POSTGRES_USERNAME') }}"
    password: "{{ secret('POSTGRES_PASSWORD') }}"
    sql: select * from orders limit 1000
    fetchType: STORE
```

## Common configuration patterns

### Handling outputs: fetch vs. store

The `fetchType` property controls how task outputs are returned. For large datasets, use `STORE`: it writes results to internal storage and returns only a URI, preventing large payloads from bloating the execution context.

| Setting | Use when you need | Stored in context | Pebble access |
|---|---|---|---|
| `fetchType: FETCH_ONE` | A single small record | The value itself | `{{ outputs.task.value }}` |
| `fetchType: FETCH` | A small list | The list values | `{{ outputs.task.value }}` |
| `fetchType: NONE` | No result | Nothing | n/a |
| `fetchType: STORE` | Large payloads | Only a URI | `{{ outputs.task.uri }}` |

`value` and `uri` are mutually exclusive: `FETCH`/`FETCH_ONE` exposes `value`; `STORE` exposes `uri`. Accessing the wrong one raises an execution error.

:::alert{type="info"}
For guidance on large outputs, see [Managing output data volume](../../14.best-practices/0.flows/index.md#managing-output-data-volume).
:::

### Secrets

Secrets store connection strings, URLs, usernames, tokens, and passwords. Any value written directly in a flow definition is stored in its [revision history](../../06.concepts/03.revision/index.md) and visible to anyone with access to the flow.

```yaml
username: "{{ secret('POSTGRES_USERNAME') }}"
password: "{{ secret('POSTGRES_PASSWORD') }}"
```

See [Secrets in Open Source](../../06.concepts/04.secret/index.md#secrets-in-open-source) or [Secrets Manager](../../07.enterprise/02.governance/secrets-manager/index.md) (Enterprise Edition).

## Installing plugins

- **OSS**: the standard Kestra Docker image ships with plugins pre-installed. The **Plugins** page lists them, one card per plugin. Installing and upgrading plugins from that page requires the Enterprise Edition.
- **UI (Enterprise Edition)**: the Instance Owner installs, updates, and uninstalls plugin versions from the **Plugins** page.

See [Install Selected Plugins on a Slim Kestra Image](../../15.how-to-guides/slim-image-plugins/index.md) to download plugins with [`kestractl`](../../kestra-cli/kestractl/index.md#installation) and add them to a custom image or Docker Compose setup.

## Building or requesting plugins

- **Build**: see the [Plugin Developer Guide](../../plugin-developer-guide/index.mdx).
- **Request**: open an issue in the [Kestra repository](https://github.com/kestra-io/kestra/issues) or ask in the [Kestra Slack community](https://kestra.io/slack).
