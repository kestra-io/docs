---
title: Plugins & Execution Configuration in Kestra
h1: Configure Plugins, Static Policies, Retries & System Flows
description: Configure plugin installation, static policies, feature flags, retries, task settings, system flows, templates, and execution-related behavior in Kestra.
sidebarTitle: Plugins and Execution
icon: /src/contents/docs/icons/admin.svg
---

Use this page when configuring how tasks, plugins, and execution-time behaviors work across your Kestra instance.

## Plugins

This section is about how Kestra discovers and distributes plugin code. If a task type is missing, a plugin version needs to be pinned, or your organization uses a private artifact source, start here.

This area includes:

- installing plugins
- custom Maven repositories
- Enterprise plugin repositories
- static policies for installation-wide defaults and enforcement (Enterprise Edition)
- plugin security and allowed plugins
- plugin management settings

For many teams, this is the most important section after runtime setup because it centralizes behavior shared across many flows.

[Install `kestractl`](../../kestra-cli/kestractl/index.md#installation), then download plugins with [`kestractl plugins`](../../kestra-cli/kestractl/index.md#plugin-management) and copy or mount the JARs into the Kestra plugins directory:

```bash
kestractl plugins get io.kestra.plugin:plugin-script-python --compatible-for <version>
```

See [Install Selected Plugins on a Slim Kestra Image](../../15.how-to-guides/slim-image-plugins/index.md) for the full workflow. From inside a Kestra image, the server CLI can also install plugins directly with [`kestra plugins install`](../../kestra-cli/kestra-server/index.md#kestra-plugins-install).

The repositories below are used when the Kestra server downloads plugins itself, for example with `kestra plugins install` or [Versioned Plugins](../../07.enterprise/05.instance/versioned-plugins/index.md). `kestractl` takes its repository and credentials as flags instead.

Add custom repositories:

```yaml
kestra:
  plugins:
    repositories:
      central:
        url: https://repo.maven.apache.org/maven2/
      google-artifact-registry:
        url: https://${GCP_REGISTRY_LOCATION}-maven.pkg.dev/${GCP_PROJECT_ID}/${GCP_REPOSITORY}
        basic-auth:
          username: oauth2accesstoken
          password: ${GCP_OAUTH_ACCESS_TOKEN}
```

Install EE plugins from the Kestra registry:

```yaml
kestra:
  plugins:
    repositories:
      kestra-io:
        url: https://registry.kestra.io/maven
        basic-auth:
          username: ${kestra.ee.license.id:}
          password: ${kestra.ee.license.fingerprint:}
```

Most teams only need custom repositories if they publish private plugins or mirror public artifacts through an internal registry.

## Static policies (global defaults and enforcement)

In Kestra 2.0, global plugin defaults are replaced by static policies declared under `kestra.policies` in server configuration. Static policies form the outermost scope, apply across all tenants, and cannot be overridden through the API.

:::alert{type="warning"}
`kestra.plugins.defaults` is removed in Kestra 2.0. See the [pluginDefaults Removed migration guide](../../11.migration-guide/v2.0.0/plugin-defaults-removed/index.md) to convert existing defaults to policies.
:::

Apply an installation-wide default that flows can still override:

```yaml
kestra:
  policies:
    - id: global-log-level
      description: "Default log level for all Log tasks."
      rules:
        - type: io.kestra.plugin.ee.rules.Add
          on: PLUGIN
          where:
            - field: type
              operator: EQUAL_TO
              value: io.kestra.plugin.core.log.Log
          values:
            level: ERROR
```

Enforce a value that tasks cannot override (`override: true`):

```yaml
kestra:
  policies:
    - id: enforce-docker-isolation
      description: "Force Docker task runner for all shell script tasks."
      rules:
        - type: io.kestra.plugin.ee.rules.Add
          on: PLUGIN
          override: true
          where:
            - field: type
              operator: STARTS_WITH
              value: io.kestra.plugin.scripts.shell
          values:
            containerImage: ubuntu:latest
            taskRunner:
              type: io.kestra.plugin.scripts.runner.docker.Docker
```

Static policies are evaluated by the Executor and propagated to all components, so every server should have the same `kestra.policies` configuration. A malformed static policy prevents server startup (fail-closed) — validate in a staging environment first.

Precedence works as follows:

- Static policies (`kestra.policies`) form the outermost scope
- Tenant-level and namespace-level Policies apply inside that
- Task properties fill any remaining unset values
- `override: true` on a policy rule always wins over the author's value

Use `override: false` (the default) for convenience defaults and `override: true` when the platform must enforce a value such as a specific task runner.

Enable or preconfigure plugin features globally:

```yaml
kestra:
  plugins:
    configurations:
      - type: io.kestra.plugin.core.flow.Subflow
        values:
          outputs:
            enabled: true
      - type: io.kestra.plugin.core.trigger.Schedule
        values:
          recoverMissedSchedules: NONE
```

You can also enable Docker task-runner volume mounting:

```yaml
kestra:
  plugins:
    configurations:
      - type: io.kestra.plugin.scripts.runner.docker.Docker
        values:
          volumeEnabled: true
```

The examples in this section do different jobs: `defaults` applies reusable task values, while `configurations` enables or tunes plugin features that are not always expressed directly in a flow.

## Plugin security and management

This section becomes relevant once you want governance over what can be installed or when plugin lifecycle is managed centrally instead of manually on each instance.

In Enterprise Edition, you can restrict which plugins are allowed:

```yaml
kestra:
  plugins:
    security:
      includes:
        - io.kestra.*
      excludes:
        - io.kestra.plugin.core.debug.Echo
```

Managed plugins are configured under `kestra.plugins.management`:

```yaml
kestra:
  plugins:
    management:
      enabled: true
      remote-storage-enabled: true
      custom-plugins-enabled: true
      local-repository-path: /tmp/kestra/plugins-repository
      auto-reload-enabled: true
      auto-reload-interval: 60s
      default-version: LATEST
      worker-access: STORAGE    # EE only: STORAGE (default) or CONTROLLER
```

- `remote-storage-enabled`: store managed plugins in internal storage rather than on local disk
- `auto-reload-enabled` / `auto-reload-interval`: check for updated plugins on a fixed interval
- `default-version`: controls which plugin version is selected when no explicit version is pinned; accepts `LATEST`, `OLDEST`, `NONE`, or a specific version string
- `worker-access` (EE): controls how workers fetch managed plugin artifacts. Set to `CONTROLLER` when a worker runs with dedicated storage, separate from the internal storage that the webserver and Worker Controller use. See [Dedicated-storage workers](../06.enterprise-and-advanced/index.md#dedicated-storage-workers).

[Plugin endpoints](../../plugin-developer-guide/10.plugin-ui/index.md#running-backend-logic-with-plugin-endpoints) are configured under `kestra.plugins.endpoint`:

```yaml
kestra:
  plugins:
    endpoint:
      enabled: true          # default; set to false to remove the endpoint API
      max-body-size: 10485760 # default, in bytes; larger request bodies return 413
```

## Execution behavior

These settings affect how the platform behaves around tasks and executions globally. Use them for platform-wide operational defaults, not for flow-specific logic.

This part of the configuration also includes:

- retries
- temporary task storage
- HTTP task URL filtering
- HTTP tasks behind a forward proxy
- tutorial flows
- system flows
- local flow synchronization
- enabling templates

Global retries for internal storage and secret-manager calls:

```yaml
kestra:
  retries:
    attempts: 5
    delay: 1s
    max-delay: ~
    multiplier: 2.0
```

`max-delay` caps the maximum backoff interval. It is undefined by default, which means the delay grows without bound according to the multiplier.

:::alert{type="warning"}
These retries do not apply to tasks. Configure task retries with the `retry` property in the flow.
:::

Example task-level retry:

```yaml
tasks:
  - id: fetch
    type: io.kestra.plugin.core.http.Request
    uri: https://example.com/api
    retry:
      type: constant
      interval: PT5M
      maxDuration: PT1H
      maxAttempts: 3
      warningOnRetry: true
```

That distinction matters: `kestra.retries` protects platform integrations such as storage and secret backends, while task retry behavior belongs in the flow. See [Retries](../../05.workflow-components/12.retries/index.md) for task-level and flow-level options. In Enterprise Edition, a [Policy](../../07.enterprise/02.governance/policies/index.md) can add a flow-level `retry` to every flow in a namespace or tenant.

Use `kestra.tasks.tmp-dir` when task runners need a predictable working directory on the host or inside a mounted volume:

```yaml
kestra:
  tasks:
    tmp-dir:
      path: /tmp/kestra-wd/tmp
```

Ensure your container or VM volume mounts align with that path:

```yaml
volumes:
  - kestra-data:/app/storage
  - /var/run/docker.sock:/var/run/docker.sock
  - /home/kestra:/home/kestra
```

### Maximum log line length

Task runners limit the length of a log line when a script writes too much without ending it, so that a script can't fill the memory of the worker. Set the limit with `kestra.tasks.logs.max-line-length`, on the worker or on the standalone server:

```yaml
kestra:
  tasks:
    logs:
      max-line-length: 10485760
```

- The value is a number of characters, `10485760` by default and at least `1048576` (1 MiB). The Kubernetes task runner, and the Azure and Google Cloud task runners when they read log files, count bytes.
- The Process and Docker task runners log the rest of the line as a new line. The other runners listed above drop it.
- An output or metric line (`::{...}::`) longer than the limit is ignored, and the task logs an error. Write large outputs to a file and declare it in `outputFiles`.
- To send larger output lines from a separate worker, also increase `kestra.grpc.max-inbound-message-size` on the worker controller.

### HTTP task URL filtering

Use `kestra.tasks.http` to restrict which URLs HTTP plugin tasks can call. Configure an allow-list, a deny-list, or both:

```yaml
kestra:
  tasks:
    http:
      allowed-list:
        - https://api.example.com
      denied-list:
        - http://169.254.169.254
        - http://localhost
```

| Key | Default | Description |
|---|---|---|
| `kestra.tasks.http.allowed-list` | `[]` | When non-empty, a request URI must match at least one entry or the task fails. |
| `kestra.tasks.http.denied-list` | `[]` | A request URI that matches any entry causes the task to fail. Evaluated after the allowed-list. |

For security guidance and matching behavior, see [HTTP task URL filtering](../../security-hardening/index.md#http-task-url-filtering).

### HTTP tasks behind a forward proxy

:::badge{version=">=2.0.12" editions="OSS,EE"}
:::

By default, HTTP tasks and plugins built on Kestra's HTTP client ignore the JVM proxy settings and connect directly unless the task sets `options.proxy`. Set `use-system-proxy` to make them use the JVM proxy settings, the same ones plugin installation reads:

```yaml
kestra:
  tasks:
    http:
      use-system-proxy: true
```

| Key | Default | Description |
|---|---|---|
| `kestra.tasks.http.use-system-proxy` | `false` | When `true`, an HTTP task that does not set `options.proxy` uses the JVM proxy settings, including `http.nonProxyHosts` and proxy authentication. Has no effect unless `http.proxyHost` or `https.proxyHost` is set. |

The proxy itself is defined with JVM properties in `JAVA_OPTS`:

```yaml
services:
  kestra:
    environment:
      JAVA_OPTS: >-
        -Dhttps.proxyHost=proxy.example.com -Dhttps.proxyPort=3128
        -Dhttps.proxyUser=kestra -Dhttps.proxyPassword=secret
        -Dhttp.proxyHost=proxy.example.com -Dhttp.proxyPort=3128
        -Dhttp.proxyUser=kestra -Dhttp.proxyPassword=secret
        -Dhttp.nonProxyHosts=localhost|127.*|*.corp|*.svc.cluster.local
```

- `http.nonProxyHosts` lists the hosts reached directly, separated by `|`, with `*` as a wildcard. It applies to both HTTP and HTTPS URLs.
- `http.nonProxyHosts` is matched against the host name in the URL, not the IP address it resolves to. `10.*` matches `http://10.1.2.3/` but not `https://wiki.example.local/` even when that host resolves to `10.1.2.3`, so list every internal domain.
- `proxyUser` and `proxyPassword` are sent only when the proxy answers `407 Proxy Authentication Required`.
- `options.proxy` on a task still takes precedence over the JVM proxy settings.
- Tasks and triggers of the Kestra plugin (`io.kestra.plugin.kestra`), except `ScheduleMonitor`, ignore the JVM proxy settings and URL filtering. From plugin-kestra 4.0.0, set their `proxy` property instead.
- From plugin-kestra 4.0.0, the `ScheduleMonitor` trigger follows `use-system-proxy` and URL filtering. Earlier versions follow the JVM proxy settings by default.
- `denied-list` still applies whether a request goes through the proxy or directly.

:::alert{type="warning"}
Before enabling `use-system-proxy` on an instance that already sets JVM proxy properties, check that `http.nonProxyHosts` lists every internal host your HTTP tasks call. A host missing from the list is sent to the proxy, which usually cannot reach internal services.
:::

Kestra is a Java application, so it does not read the `HTTP_PROXY`, `HTTPS_PROXY` or `NO_PROXY` environment variables. Use the JVM properties above instead.

Plugins that call a cloud or SaaS API through their own client, such as AWS, Azure, Google Cloud, or Databricks, don't follow `use-system-proxy`. Set their `proxy` property instead: see [Plugins behind a forward proxy](../../10.administrator-guide/plugins-behind-a-proxy/index.md).

Reserve `system` for background workflows, or rename it if your organization already uses that namespace for something else:

```yaml
kestra:
  system-flows:
    namespace: system
```

Disable tutorial flows outside trial or demo environments:

```yaml
kestra:
  tutorial-flows:
    enabled: false
```

Templates are deprecated and disabled by default, but can still be re-enabled for migration work:

```yaml
kestra:
  templates:
    enabled: true
```

```yaml
micronaut:
  io:
    watch:
      enabled: true
      paths:
        - /path/to/your/flows
```

Use Micronaut file watching only when you want local flow synchronization from disk into Kestra.

### Executor loop intervals

:::badge{version=">=2.1" editions="OSS,EE"}
:::

Two properties control how often the executor checks delayed executions and evaluates SLA deadlines:

```yaml
kestra:
  executor:
    execution-delay-loop-periodicity-ms: 1000
    monitor-sla-loop-periodicity-ms: 1000
```

| Property | Default | Description |
|---|---|---|
| `execution-delay-loop-periodicity-ms` | `1000` | Milliseconds between checks for executions whose start has been deferred. |
| `monitor-sla-loop-periodicity-ms` | `1000` | Milliseconds between SLA monitor loop runs for deadline detection. |

Lower values improve SLA accuracy and reduce deferred-execution start latency at the cost of slightly higher executor load. The defaults are appropriate for most deployments.

## Variables and rendering

These settings influence expression rendering across the whole instance. They are linked here because they affect execution-time behavior, but they are documented in more depth on the runtime page.

Relevant runtime-wide settings include:

- environment variable prefixes
- global variables
- recursive rendering
- template cache

Those settings are documented in more detail on [Runtime and Storage](../02.runtime-and-storage/index.md), since they affect the whole instance and not just plugin behavior.

### Subflow function configuration

The `subflow()` Pebble function, used to populate `SELECT` and `MULTISELECT` input dropdowns at form render time, has three configurable limits. All three accept ISO 8601 duration strings or integers.

```yaml
kestra:
  pebble:
    subflow-function:
      default-timeout: PT1M   # timeout when the caller omits the timeout argument
      max-timeout: PT5M       # hard cap — larger values are rejected at runtime
      max-depth: 3            # maximum nesting depth of subflow() calls on one render thread
```

| Key | Default | Description |
|---|---|---|
| `kestra.pebble.subflow-function.default-timeout` | `PT1M` | Applied when the `timeout` argument is not passed. Keep this short — the call blocks the Execute form render. |
| `kestra.pebble.subflow-function.max-timeout` | `PT5M` | Hard cap. A `timeout` argument larger than this value is rejected at runtime with an error. |
| `kestra.pebble.subflow-function.max-depth` | `3` | Guards against runaway recursion. A subflow whose own inputs also call `subflow()` counts against this limit. |

Increase `max-timeout` only if your data-fetching subflows genuinely need longer — long form renders degrade user experience. Increase `max-depth` only if you have intentionally nested multi-level dependent dropdowns.

## Related docs

- Installation-wide configuration rules: [Policies](../../07.enterprise/02.governance/policies/index.md) (Enterprise Edition)
- Universal file access: [File Access](../../06.concepts/file-access/index.md)
- Storage backends, JVM, and global variables: [Runtime and Storage](../02.runtime-and-storage/index.md)
- Execution data isolation and enterprise-only runtime features: [Enterprise and Advanced](../06.enterprise-and-advanced/index.md)
