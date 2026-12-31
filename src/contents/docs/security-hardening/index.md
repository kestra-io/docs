---
title: "Security Hardening for Kestra: Network and Process Isolation"
h1: Harden your deployment with isolation and network controls
sidebarTitle: Security
icon: /src/contents/docs/icons/admin.svg
description: Best practices for hardening Kestra security, including network isolation, host-level controls, and plugin validation.
---

Secure a Kestra deployment with credential setup, network and worker isolation, transport security, request filtering, response headers, and endpoint protection.

This page covers securing Kestra itself. To run security work from your flows, such as responding to alerts or gating deployments on scan findings, see [Security Automation](../security-automation/index.mdx).

## Credential initialization

On Enterprise Edition, use [OIDC/SSO](../07.enterprise/03.auth/sso/index.md) or [LDAP](../07.enterprise/03.auth/sso/ldap/index.md) instead of Basic Authentication. These integrate with your existing identity provider, support MFA, and remove the risk of locally managed credentials. [One-Time-Password (OTP)](../07.enterprise/03.auth/04.authentication/index.md#passwordless-one-time-password) is also supported, though it provides less protection than SSO with MFA.

If you use Basic Authentication on OSS or EE, configure `username` and `password` in the application configuration file before you start Kestra in production. Kestra then skips the Setup page.

```yaml
kestra:
  server:
    basic-auth:
      username: admin@kestra.io
      password: "{{ your-strong-password }}"
```

:::alert{type="warning"}
On a fresh installation with no `basic-auth` credentials configured, the Setup page at `/ui/main/setup` is publicly reachable. Any user who reaches it first can set credentials and lock out the intended administrator.
:::

## Network isolation

By design, Kestra allows arbitrary HTTP calls and script execution. To prevent misuse of link-local metadata services (IMDS), isolate and block access at the network layer:

- Network ACLs or security groups: configure your VPC or firewall to deny all requests to link-local ranges (for example, `169.254.169.254/32`).
- Dedicated orchestration subnet: place Kestra workers in a private subnet with no route to management or metadata services.
- Egress proxy or NAT gateway filtering: route all outbound traffic through a proxy or gateway that can enforce allow-lists and block link-local IPs.

## Host-level isolation

Running workflows in isolated environments reduces the impact of potentially malicious flows:

- Container sandboxes: launch each flow execution in its own container (for example, Docker or Kubernetes Pod) with minimal privileges.
- Ephemeral compute: use Kestra's native [Task Runners](../task-runners/index.mdx) to auto-scale ephemeral compute nodes that are destroyed after each run, leaving no residual state.
- Minimum host permissions: grant only the OS-level rights required for the runtime; avoid mounting cloud credential files or granting host-level IAM roles directly.

## Worker isolation

Workers do not connect to the database. A worker opens an outbound gRPC stream to a Worker Controller, receives jobs on that stream, and sends results, logs, and metrics back on it. The database repositories are not on the worker classpath, so there is no worker-side setting that can re-enable direct database access. See [worker communication](../08.architecture/index.mdx#worker-communication) for how the stream works.

This changes what a compromised worker can reach:

- A worker holds no database credentials. An attacker who takes over a worker host gets the jobs that worker was given, not the tables holding every execution and flow.
- Secrets travel encrypted on the job queue and on the gRPC stream. The worker decrypts a secret at the moment a task uses it, and the plaintext is never written back into the execution.
- Worker gRPC traffic is flagged as internal, so IAM does not treat it as a user API call.

Because the worker only needs an outbound route to the controller, you can run it in a restricted subnet, a separate region, or an air-gapped site. Give it network access to the controller port and to the systems its tasks call, and nothing else. Do not give worker hosts database credentials or cloud IAM roles that the tasks themselves do not need.

The gRPC channel is plaintext and unauthenticated by default. Before a worker runs outside the network you trust, secure the channel as described in the next section.

## Transport security

In distributed deployments, Worker Controllers communicate with Workers over gRPC. By default, this channel is plaintext and unauthenticated: any process that can reach the controller port can register as a worker, receive tasks, read KV and namespace file metadata, and send task results back. The controller also sends each worker the instance's encryption key (`kestra.encryption.secret-key`) when it connects, so an unauthenticated worker can decrypt `SECRET` values.

### Basic authentication (OSS)

The open-source edition has no TLS on this channel, so keep controllers and workers on a trusted network. To stop unknown processes from connecting as workers, require a shared username and password:

```yaml
kestra:
  grpc:
    basic-auth:
      enabled: true
      username: kestra-worker
      password: ${KESTRA_GRPC_PASSWORD}
```

Set the same values on every worker and on every server that runs a controller. Webserver and standalone servers start an embedded controller unless you pass `--no-controller`, so they need the credentials too.

The credentials authenticate the worker fleet as a whole. They don't identify an individual worker or assign it to a worker group, and they're separate from `kestra.server.basic-auth`.

:::alert{type="warning"}
Basic authentication doesn't encrypt the channel. Every call carries the credentials base64-encoded, so anyone who can capture traffic between workers and the controller can read them.
:::

Health checks (`grpc.health.v1.Health`) don't require credentials, so orchestrator liveness probes keep working. To change the credentials, update them on every server, then restart the controllers and the workers.

To confirm the setup, check that the controller logs `gRPC basic authentication is enabled` at startup and that each worker logs `Connected to controller`. A worker with missing or wrong credentials doesn't start, and logs this error:

```
Failed connecting to Kestra controller (UNAUTHENTICATED): Missing or invalid basic authentication credentials. Configure kestra.grpc.basic-auth.username and kestra.grpc.basic-auth.password on this worker with the values expected by the controller.
```

See [gRPC basic authentication](../configuration/05.security-and-secrets/index.md#grpc-basic-authentication) for the property reference.

### TLS and worker authentication (EE)

Enterprise Edition encrypts the channel with TLS and can verify each worker's identity:

- **One-way TLS**: the controller presents a certificate, and workers verify it. Encrypts the channel without requiring worker certificates.
- **Mutual TLS (mTLS)**: both controller and worker present certificates. Use this when you need strong identity verification between components, not just encryption.

See [gRPC TLS/mTLS configuration](../configuration/06.enterprise-and-advanced/index.md#grpc-tlsmtls-ee-only) for setup instructions and a full property reference. With mTLS (`kestra.grpc.tls.client-auth: REQUIRE`), a worker without a certificate signed by the controller's trusted CA is refused at the handshake.

On top of transport security, Enterprise Edition workers can be required to present a JWT obtained with a per-group registration token (`kestra.ee.worker.auth.enabled`, off by default). See [worker authentication](../07.enterprise/04.scalability/worker-group/index.md#worker-authentication).

`kestra.grpc.basic-auth` has no effect on Enterprise Edition. Use worker authentication instead.

## HTTP task URL filtering

HTTP plugin tasks (`Request`, `Download`, `SseRequest`, and `Trigger`) make server-side HTTP calls to URIs controlled by flow authors. Without restrictions, a flow author can reach cloud metadata endpoints (such as `169.254.169.254` on AWS, GCP, and Azure), internal management APIs, or private services not reachable from the internet.

Configure an allow-list, a deny-list, or both under `kestra.tasks.http`:

```yaml
kestra:
  tasks:
    http:
      allowed-list:
        - https://api.example.com
        - https://*.data.partner.io   # matches foo.data.partner.io, bar.data.partner.io, etc.
      denied-list:
        - 169.254.0.0/16              # link-local range (AWS/GCP/Azure IMDS), all schemes
        - http://localhost
        - http://127.0.0.1
```

| Property | Default | Description |
|---|---|---|
| `kestra.tasks.http.allowed-list` | `[]` | When non-empty, a request URI must match at least one entry or the task fails. |
| `kestra.tasks.http.denied-list` | `[]` | A request URI that matches any entry causes the task to fail. Evaluated after the allowed-list. |

Both lists are empty by default. No filtering is applied unless you configure them.

When both lists are set, the allowed-list is checked first. A URI that matches an allowed-list entry but also matches a denied-list entry is still blocked.

:::alert{type="warning"}
**`allowed-list` is the enforcement boundary; `denied-list` is best-effort.** A hostname in the denied-list can be made to resolve to an IP that is not blocked, bypassing the check. The allowed-list cannot be bypassed this way: only entries that explicitly match are permitted. For strong SSRF protection, prefer an `allowed-list` over a `denied-list`.
:::

### Matching rules

Host matching is exact by default. The scheme and port must also match when specified. An entry without a path matches every path on its host.

- `https://api.example.com` matches `https://api.example.com/v1/data` but not `https://sub.api.example.com/v1/data`.
- `http://169.254.169.254` blocks `http://169.254.169.254/latest/meta-data/...`.

**Entries with a path**: the path matches whole segments and is case-sensitive. The entry matches that path and every path under it.

- `https://api.example.com/v1/reports` matches `/v1/reports` and `/v1/reports/daily`, but not `/v1/reports-admin` or `/V1/reports`.
- A request path that a server could read in more than one way never matches an allowed entry with a path, and always matches a denied entry with a path on the same host. This covers a `.` or `..` segment, a backslash, and a `%` that remains after the path is decoded. For example, `/50%25off` decodes to `/50%off`, so an allowed entry `https://shop.example.com/sales` rejects `https://shop.example.com/sales/50%25off`.
- A denied entry reads a backslash as `/` and ignores repeated slashes, so `https://api.example.com/admin` also blocks `https://api.example.com//admin`.
- For an allowed entry, a path parameter such as `;x=1` stays part of the segment it follows, so `https://api.example.com/v1/reports` matches `/v1/reports/daily;x=1` but not `/v1/reports;x=1`. A denied entry ignores path parameters, so `https://api.example.com/admin` blocks `/admin;x=1`.

**Wildcard subdomain matching**: prefix an entry with `*.` to match all subdomains of a hostname. Wildcards do not apply to IP addresses.

- `*.example.com` (or `https://*.example.com`) matches `foo.example.com` and `bar.example.com` but not `example.com`.
- To match both a domain and all its subdomains, add two entries: `example.com` and `*.example.com`.

**CIDR range matching**: write an entry as `network/prefixLength` to match every IP address in a range.

- `169.254.0.0/16` blocks any address in the link-local range, regardless of scheme.
- `http://10.0.0.0/8` blocks HTTP requests to any RFC-1918 `10.x.x.x` address.
- A CIDR entry matches only IP literals, never hostnames.

**IP canonicalization**: all textual representations of the same address match the same entry. `2852039166`, `169.254.43518`, and `169.254.169.254` are equivalent. Matching an entry never performs a DNS lookup.

**Other forms of a denied address**: when the denied list has at least one entry, Kestra also blocks these IP addresses, whether a request uses them directly or a hostname resolves to them:

- The unspecified address, `0.0.0.0` or `::`, even when no entry covers it.
- An IPv6 address that carries an IPv4 address matched by an IP or CIDR entry: IPv4-compatible (`::a.b.c.d`), NAT64 (`64:ff9b::/96`), and 6to4 (`2002::/16`) addresses.
- A host that some proxies read as a denied IPv4 address written in hexadecimal or octal, such as `0x7f.0.0.1` or `0177.0.0.1` for `127.0.0.1`.

**Resolved addresses**: when an HTTP task connects to a hostname, Kestra checks every address the name resolves to against the IP and CIDR entries of the denied list, and connects only to the addresses it checked. A hostname that resolves to `169.254.169.254` is blocked by a `169.254.0.0/16` entry, even though the hostname itself matches no entry.

**Underscore hostnames**: hosts containing underscores (for example, `kestra_internal_db`) are matched correctly.

**`Host` header**: when either list is set and a task sets its own `Host` header, the header must name the host of the URI.

- Host names are compared case-insensitively, and IP addresses in their canonical form.
- A port in the header must match the port of the URI. A header without a port matches any port.
- A request with more than one `Host` header fails.
- Kestra checks the header again on every redirect, so a request that sets its own `Host` header fails when it's redirected to another host.

When a URI is blocked, the task fails with an error that identifies the matching config key:

```
The URI http://169.254.169.254/... is in the configured denied list (kestra.tasks.http.denied-list).
```

When a hostname resolves to a denied address, the error names the host but not the address. Kestra logs the address at `DEBUG` level on the `io.kestra.core.http.client.HttpClient` logger:

```
The host 'metadata.internal' resolves to an address that is in the configured denied list (kestra.tasks.http.denied-list).
```

A `Host` header that doesn't match the URI fails with:

```
The Host header 'internal.example.com' does not match the host of the URI https://api.example.com/v1/data.
```

When a list is configured but the URI has no parseable host, the request is rejected rather than passing through silently.

**Task proxy**: when either list is set, Kestra checks the proxy that a task sets in `options.proxy` against the lists as the URI `http://<address>:<port>`. With an allowed list, add an entry for the proxy, such as `http://proxy.example.com:3128`. When the proxy address is a hostname, Kestra also checks the addresses it resolves to against the denied list. A proxy address that contains `@`, `/`, `?`, `#`, a backslash, or whitespace fails with:

```
The proxy address 'user@proxy.example.com' is not valid (options.proxy.address).
```

The JVM proxy that HTTP tasks use with [`kestra.tasks.http.use-system-proxy`](../configuration/04.plugins-and-execution/index.md#http-tasks-behind-a-forward-proxy) isn't checked against the lists.

:::alert{type="info"}
This filter applies to HTTP plugin tasks and the `http()` Pebble expression function.
:::

## Credential and Promote URL filtering (EE)

OAuth2 credentials and Promote targets also make server-side HTTP calls to URLs that users enter: the token endpoint of a [credential](../07.enterprise/03.auth/credentials/index.md), and the URL of a [promotion target](../07.enterprise/02.governance/promote/index.md). Without restrictions, a user who can create either one can point it at a cloud metadata endpoint or an internal service, and reach it with **Test connection**.

Restrict these URLs with an allowed list, a denied list, or both, under `kestra.security.http-client`:

```yaml
kestra:
  security:
    http-client:
      credentials:
        allowed-list:
          - https://oauth2.googleapis.com
          - https://login.microsoftonline.com
      promote:
        allowed-list:
          - https://kestra-prod.example.com
        denied-list:
          - 169.254.0.0/16
```

| Property | Default | What it checks |
|---|---|---|
| `kestra.security.http-client.credentials.allowed-list` and `denied-list` | `[]` | The token endpoint of `client_credentials`, JWT Bearer, and `private_key_jwt` credentials, on **Test connection** and each time Kestra fetches a token. GitHub App credentials always call `https://api.github.com` and aren't checked. |
| `kestra.security.http-client.promote.allowed-list` and `denied-list` | `[]` | The URL of a promotion target when it's created, updated, or tested, and again before each promotion to a target in server mode. |

Both lists are empty by default, so no filtering is applied until you set them. Entries follow the same [matching rules](#matching-rules) as HTTP tasks, and the allowed list is checked before the denied list.

Before each call, Kestra also resolves a hostname and rejects it when any of its addresses matches an IP or CIDR entry of the denied list. The call then resolves the hostname again, so a name whose DNS answer changes between the two lookups can still reach a denied address. As with HTTP tasks, prefer an allowed list for strong protection.

A credential whose token endpoint is rejected fails with this error, without the endpoint itself:

```
The token endpoint is rejected by the configured kestra.security.http-client.credentials allowed-list and denied-list.
```

A promotion target whose URL is rejected can't be saved or tested. The request fails with a `422` and a message that gives the reason, for example:

```
Promote target URL is rejected by kestra.security.http-client.promote: The host 'localhost' resolves to an address that is in the denied list.
```

A target saved before you set the lists fails when you promote to it in server mode.

## Encryption key

An encryption key under `kestra.encryption.secret-key` is required for `SECRET` inputs and outputs to be stored safely at rest. Without it, any flow that uses `SECRET`-typed inputs or outputs fails at runtime.

```yaml
kestra:
  encryption:
    secret-key: BASE64_ENCODED_STRING_OF_32_CHARACTERS
```

Generate a key with:

```bash
openssl rand -base64 32
```

See [Encryption configuration](../configuration/05.security-and-secrets/index.md#encryption) for full details.

## Signing keys (EE)

Enterprise Edition signs four kinds of tokens. When you leave their keys unset, each one falls back to `kestra.encryption.secret-key`:

| Property | Signs |
|---|---|
| `kestra.ee.worker.auth.jwt-signing-key` | Worker access tokens |
| `micronaut.security.token.jwt.signatures.secret.generator.secret` | User session tokens |
| `micronaut.security.token.jwt.generator.refresh-token.secret` | User refresh tokens |
| `micronaut.security.csrf.signature-key` | CSRF tokens |

The controller sends the encryption key to every worker when it connects, because workers need it to decrypt `SECRET` values. With the fallback, a worker therefore also holds the keys that sign worker access tokens and user sessions. A compromised worker could then issue itself an access token for any Worker Group, or sign a session for any user.

Give each of these properties its own key on every server except workers, and keep them out of the worker configuration:

```yaml
kestra:
  ee:
    worker:
      auth:
        jwt-signing-key: ${KESTRA_WORKER_JWT_SIGNING_KEY}

micronaut:
  security:
    csrf:
      signature-key: ${KESTRA_CSRF_SIGNATURE_KEY}
    token:
      jwt:
        generator:
          refresh-token:
            secret: ${KESTRA_REFRESH_TOKEN_SECRET}
        signatures:
          secret:
            generator:
              secret: ${KESTRA_SESSION_SIGNING_KEY}
```

Generate each key separately with `openssl rand -base64 32`, and use the same value of a given key on every server that holds it.

:::alert{type="warning"}
Changing a signing key invalidates the tokens it signed. After a session key changes, users sign in again. After `jwt-signing-key` changes, Kestra rejects the workers' current access tokens until they refresh them. Change it on every server at the same time, since a controller rejects access tokens signed with another key.
:::

## Plugin restrictions (EE)

Plugin restrictions control which task runners and plugins flow authors can use. At minimum, restrict the Process task runner in multi-tenant or untrusted environments: it runs directly on the worker host with no container isolation. See [Harden task runners](#harden-task-runners) to limit what the other runners can use.

Configure plugin restrictions and worker isolation under [Worker Isolation](../07.enterprise/02.governance/worker-isolation/index.md). For finer-grained policy enforcement across namespaces and tenants, use [Policies](../07.enterprise/02.governance/policies/index.md) to inject, validate, or reject plugin and flow configuration at save or execution time.

### Exclude local storage

A namespace administrator can give a namespace [dedicated internal storage](../07.enterprise/02.governance/07.namespace-management/index.md#dedicated-storage-and-secrets-manager). With the `local` storage type, they can point it at any path on the filesystem of the Kestra servers, and Kestra reads and writes files there. If you don't need local storage, exclude its plugin:

```yaml
kestra:
  plugins:
    security:
      excludes:
        - io.kestra.storage.local.LocalStorage
```

Kestra then can't use local storage. A namespace can still be saved with the `local` type, but every read or write of its files fails with `No storage interface can be found for 'kestra.storage.type=local'`, and nothing is written to the path.

The exclusion removes local storage everywhere, not only for namespaces: an instance whose internal storage is `local` fails to start. Use it only when the instance's own internal storage, every tenant's dedicated storage, and every namespace's dedicated storage use another type, such as S3, GCS, or Azure Blob Storage. See [Plugin security and management](../configuration/04.plugins-and-execution/index.md#plugin-security-and-management) for the `includes` and `excludes` settings.

## Harden task runners

A script task runs code written by the flow author. Without limits, one script can use all the CPU, memory, or disk of the machine it runs on and slow down every other execution. Decide where scripts run, then cap what each run can use.

### Choose where scripts run

| Task runner | Isolation | What to limit |
| --- | --- | --- |
| [Process](../task-runners/04.types/01.process-task-runner/index.md) | None: the script shares the worker's user, environment variables, CPU, memory, and disk. | It has no resource settings. Block it for authors you don't fully trust, or keep it on dedicated workers. |
| [Docker](../task-runners/04.types/02.docker-task-runner/index.md) | Container on the Docker host. | `cpu`, `memory`, `networkMode`, and `privileged`. All are unlimited or left to the author by default. |
| [Kubernetes](../task-runners/04.types/03.kubernetes-task-runner/index.md) (EE) | Pod in your cluster. | `resources`, `containerSpec`, and `podSpec`, plus the controls of the Kubernetes namespace. |
| [Cloud runners](../task-runners/04.types/index.mdx) (EE) | Job or virtual machine in your cloud account. | The machine size or resource request of the runner, plus the quotas of the cloud account. |

Whichever runner you use:

- Set a [`timeout`](../05.workflow-components/13.timeout/index.md) on script tasks, so that a script that never ends is stopped.
- Set a [`concurrency`](../05.workflow-components/14.concurrency/index.md) limit on flows that run scripts. Resource limits apply to each container, so ten concurrent executions can use ten times the limit.
- Run scripts from less trusted teams on a separate [Worker Group](../07.enterprise/04.scalability/worker-group/index.md) (EE), away from the workers that run critical flows.
- Don't run workers on the same machine as the other Kestra components or the database. A script that exhausts the host then affects only that worker.

### Enforce limits with Policies (EE)

Limits written in a flow protect you only as long as its author keeps them. In Enterprise Edition, use a [Policy](../07.enterprise/02.governance/policies/index.md) to apply them to every flow in a namespace, a tenant, or the whole instance.

This Policy runs script tasks in Docker and caps each container:

```yaml
id: harden-docker-runner
description: "Run scripts in Docker with CPU, memory, and time limits."
enforcement: ACTIVE
rules:
  # Declare the runner on script tasks that omit it, so that the next rules apply to it
  - type: io.kestra.plugin.ee.rules.Add
    on: PLUGIN
    where:
      - field: type
        operator: STARTS_WITH
        value: io.kestra.plugin.scripts
      - field: type
        operator: NOT_CONTAINS
        value: .runner.
    values:
      taskRunner:
        type: io.kestra.plugin.scripts.runner.docker.Docker

  # Stop script tasks after one hour
  - type: io.kestra.plugin.ee.rules.Add
    on: PLUGIN
    override: true
    where:
      - field: type
        operator: STARTS_WITH
        value: io.kestra.plugin.scripts
      - field: type
        operator: NOT_CONTAINS
        value: .runner.
    values:
      timeout: PT1H

  # Cap every Docker container, whatever the author wrote
  - type: io.kestra.plugin.ee.rules.Add
    on: PLUGIN
    override: true
    where:
      - field: type
        operator: EQUAL_TO
        value: io.kestra.plugin.scripts.runner.docker.Docker
    values:
      privileged: false
      cpu:
        cpus: 1
      memory:
        memory: "1GB"
        memorySwap: "1GB"
```

A second Policy keeps containers off the host network, limits the sizes an author can choose, rejects every other task runner, including Process, and blocks script triggers:

```yaml
id: restrict-task-runners
description: "Allow only the Docker task runner, within limits and without host networking."
enforcement: ACTIVE
rules:
  - type: io.kestra.plugin.ee.rules.Restrict
    on: PLUGIN
    where:
      - field: type
        operator: EQUAL_TO
        value: io.kestra.plugin.scripts.runner.docker.Docker
    property: networkMode
    enum:
      - bridge
      - none
    errorMessage: "networkMode must be bridge or none."

  - type: io.kestra.plugin.ee.rules.Restrict
    on: PLUGIN
    property: taskRunner.type
    enum:
      - io.kestra.plugin.scripts.runner.docker.Docker
    errorMessage: "Only the Docker task runner is allowed."

  # Script triggers run their script without the taskRunner and timeout of the flow
  - type: io.kestra.plugin.ee.rules.Deny
    on: PLUGIN
    where:
      - field: type
        operator: STARTS_WITH
        value: io.kestra.plugin.scripts
      - field: type
        operator: CONTAINS
        value: Trigger
    errorMessage: "Use a Schedule trigger and a script task instead of a script trigger."
```

- Script triggers accept neither `taskRunner` nor `timeout`, so the first Policy can't limit them. Keep the `Deny` rule unless every flow author is trusted.
- Keep the two Policies separate. A Policy doesn't check the content that its own rules added, so a `Restrict` rule on the Docker runner has no effect in the Policy that sets its limits.
- The `.runner.` condition matters: the type of the Docker runner also starts with `io.kestra.plugin.scripts`, and without the condition the runner would receive the properties meant for tasks.
- If your scripts use a custom Docker network, add its name to the `networkMode` list.
- `memorySwap` is the total of memory and swap. When it equals `memory`, the container can't use swap. When it isn't set, Docker lets the container use as much swap as memory.
- Tasks outside `io.kestra.plugin.scripts` also accept a `taskRunner`, such as the dbt, AWS, Azure, and Google Cloud CLI tasks. The container caps apply to them only when the flow declares the runner. Repeat the first two rules for each of these plugins you allow.
- `override: true` replaces the author's value, including a lower one. To let authors choose smaller limits, remove `override: true` from the third rule, so that it only fills in the values an author leaves out, and add the `Restrict` rules below to `restrict-task-runners`. Keep `privileged: false` in a rule with `override: true`. An author who lowers `memory.memory` should set `memorySwap` to the same value, or the default of 1 GB fills it in and lets the container swap. A `Restrict` rule alone doesn't apply to a value that isn't set.

```yaml
  - type: io.kestra.plugin.ee.rules.Restrict
    on: PLUGIN
    where:
      - field: type
        operator: EQUAL_TO
        value: io.kestra.plugin.scripts.runner.docker.Docker
    property: cpu.cpus
    max: 1

  - type: io.kestra.plugin.ee.rules.Restrict
    on: PLUGIN
    where:
      - field: type
        operator: EQUAL_TO
        value: io.kestra.plugin.scripts.runner.docker.Docker
    property: memory.memory
    enum:
      - "256MB"
      - "512MB"
      - "1GB"

  - type: io.kestra.plugin.ee.rules.Restrict
    on: PLUGIN
    where:
      - field: type
        operator: EQUAL_TO
        value: io.kestra.plugin.scripts.runner.docker.Docker
    property: memory.memorySwap
    enum:
      - "256MB"
      - "512MB"
      - "1GB"
```

Start `restrict-task-runners` with `enforcement: EVALUATE` to find the flows it would block. To enforce both Policies on every tenant, declare them as [static policies](../07.enterprise/02.governance/policies/index.md#static-policies) in the server configuration.

To remove the Process runner from the whole instance, add `io.kestra.plugin.core.runner.Process` to [`kestra.plugins.security.excludes`](../configuration/04.plugins-and-execution/index.md#plugin-security-and-management).

Also leave [`volume-enabled`](../16.scripts/bind-mount/index.md) off in the Docker runner's plugin configuration unless you need it: a flow that can mount host paths can read and change files on the Docker host.

### Limit Kubernetes pods

For the Kubernetes task runner, this Policy sets the resources of the main container. It also removes the properties that can otherwise add privileged sidecars, mount host paths, or change the image and security settings of the containers that transfer files:

```yaml
id: harden-kubernetes-runner
description: "Cap the pods created by the Kubernetes task runner."
enforcement: ACTIVE
rules:
  - type: io.kestra.plugin.ee.rules.Add
    on: PLUGIN
    override: true
    where:
      - field: type
        operator: EQUAL_TO
        value: io.kestra.plugin.ee.kubernetes.runner.Kubernetes
    values:
      namespace: kestra-scripts
      resources:
        request:
          cpu: "250m"
          memory: "256Mi"
        limit:
          cpu: "1"
          memory: "1Gi"
      containerSpec:
        securityContext:
          privileged: false
          allowPrivilegeEscalation: false

  - type: io.kestra.plugin.ee.rules.Delete
    on: PLUGIN
    where:
      - field: type
        operator: EQUAL_TO
        value: io.kestra.plugin.ee.kubernetes.runner.Kubernetes
    properties:
      - podSpec
      - containerSpec.securityContext.capabilities
      - containerDefaultSpec
      - fileSidecar
      - fileSideCarSpec
```

Flows lose their own file sidecar settings with this Policy. If your cluster needs a specific sidecar image, set `fileSidecar` in the `Add` rule and remove it from `properties`.

If you also use `restrict-task-runners`, add `io.kestra.plugin.ee.kubernetes.runner.Kubernetes` to the task runners it allows.

Then back the Policy with controls in the cluster, which apply however the pod was created:

- Create the pods in a dedicated Kubernetes namespace with a [ResourceQuota](https://kubernetes.io/docs/concepts/policy/resource-quotas/) for the total and a [LimitRange](https://kubernetes.io/docs/concepts/policy/limit-range/) for containers that set no limit.
- Enforce the `baseline` or `restricted` [Pod Security Standard](https://kubernetes.io/docs/concepts/security/pod-security-standards/) on that namespace to reject privileged containers and host mounts.
- Cap the number of processes per pod with the kubelet's [`podPidsLimit`](https://kubernetes.io/docs/concepts/policy/pid-limiting/).

### Harden runners in the open-source edition

The open-source edition has no Policies, so a flow author can always change the limits of a task. Protect the host instead:

- Run the Docker daemon used by scripts on a machine that doesn't host Kestra or its database.
- Set default limits, such as the number of open files, for every container in the Docker daemon with [`default-ulimits`](https://docs.docker.com/reference/cli/dockerd/#default-ulimit-settings).
- Limit the CPU and memory of the worker itself, with the limits of its container or systemd service. Scripts run by the Process runner share these limits with the worker.

## Plugin and code validation

- Plugin configuration: use Kestra’s plugin architecture, including [Plugin Versioning](../07.enterprise/05.instance/versioned-plugins/index.md), to control which plugins are allowed and [which should be prohibited](../07.enterprise/02.governance/worker-isolation/index.md).
- CI/CD validation: add a [Flow Validation step in your CI/CD pipeline](../version-control-cicd/cicd/index.md) to scan task definitions for disallowed patterns (for example, `169.254.169.254`) and block merging if detected.

## Security response headers

Kestra adds browser security headers to every HTTP response the Webserver sends, including error responses. Three are on by default: `X-Frame-Options`, `X-Content-Type-Options`, and `Referrer-Policy`.

`Content-Security-Policy` and `Strict-Transport-Security` (HSTS) are off until you set them under `kestra.webserver.security-headers`. Kestra sends HSTS only on HTTPS requests. Behind a TLS-terminating reverse proxy, configure the proxy to send `X-Forwarded-Proto: https` so Kestra recognizes the request as HTTPS and also marks its cookies `Secure`.

See [Security response headers](../configuration/03.observability-and-networking/index.md#security-response-headers) for the configuration properties, a report-only CSP example, and how to disable headers. To force the `Secure` cookie attribute regardless of the request, see [Secure cookies](../configuration/03.observability-and-networking/index.md#secure-cookies).

## Management endpoint access

Kestra exposes internal endpoints on a separate management port (default `8081`). These include health checks, metrics (`/metrics`), and runtime log level inspection (`/loggers`). This port is unauthenticated by default.

The primary protection is network isolation: do not expose port `8081` outside the internal network. Use firewall or security-group rules to restrict the management port to trusted internal hosts, such as monitoring agents, load balancer health checkers, and operations tooling.

When network isolation alone isn't enough, add Basic Auth to the management port and move it from its default by configuring `endpoints.all` in your `application.yml`:

```yaml
endpoints:
  all:
    port: 8084   # move away from the default 8081
    basic-auth:
      username: <management-username>
      password: <strong-password>
```

When `basic-auth` credentials are present, Kestra's management endpoint filter requires Basic Auth on every request to that port.

See [Kestra endpoints](../10.administrator-guide/03.monitoring/index.md#kestra-endpoints) for the full list of what is exposed on the management port.

## Webhook endpoints

Webhook URLs (`/api/v1/{tenant}/executions/webhook/{namespace}/{flowId}/{key}`) are served without authentication, even when Basic Authentication or SSO is enabled. The trigger's `key` is the only credential unless the trigger also verifies a signature, and anyone who has it can start the flow and choose the request body it receives.

- Treat the key as a credential: generate a long random value, store it as a [secret](../06.concepts/04.secret/index.md), and reference it with `{{ secret('WEBHOOK_KEY') }}`. To rotate it, update the secret; the flow does not change.
- The key is part of the URL path, so it appears in reverse proxy, load balancer, and access logs. Restrict who can read those logs.
- Treat request data as untrusted input. Pass it to script tasks through `env`, never inside `commands`, `beforeCommands`, `script`, or `interpreter`. See [Pass request data to scripts through environment variables](../05.workflow-components/07.triggers/03.webhook-trigger/index.md#pass-request-data-to-scripts-through-environment-variables).
- Run script tasks in webhook-triggered flows on the [Docker or Kubernetes task runners](../task-runners/index.mdx) rather than the Process runner. A command that runs through the Process runner runs on the worker host with the worker's privileges.
- If the provider signs its requests with an HMAC, such as GitHub's `X-Hub-Signature-256`, set the trigger's [`signature`](../05.workflow-components/07.triggers/03.webhook-trigger/index.md#verify-the-request-signature) property so Kestra rejects unsigned or tampered requests before creating an execution. For other caller authentication, such as mTLS or IP ranges, enforce it in a reverse proxy or API gateway in front of `/api/v1/*/executions/webhook/`.
- Keep [recursive rendering](../11.migration-guide/v0.14.0/recursive-rendering/index.md) (`kestra.variables.recursive-rendering`) disabled, which is the default. When enabled, expressions inside request data are evaluated.

## ZIP bomb protection

Kestra guards against ZIP bomb attacks on the two endpoints that accept user-uploaded ZIP archives: flow import and namespace file upload. The protection is opt-in and disabled by default.

Enable it under `kestra.security.zip-bomb-protection` in your `application.yml`:

```yaml
kestra:
  security:
    zip-bomb-protection:
      enabled: true
      max-number-of-entries: <integer>   # maximum number of entries in the archive
      max-entry-size: <bytes>            # maximum uncompressed size of a single entry
```

Both `max-number-of-entries` and `max-entry-size` are required when `enabled: true`. Set them based on the largest legitimate ZIP archives your users are expected to upload. When a ZIP exceeds either limit, the request is rejected with an HTTP 422 error.

:::alert{type="info"}
The protection applies only to user-uploaded ZIPs (flow import and namespace file upload). Internal Kestra archives used for task execution caching are not affected.
:::

## Related configuration

- [Encryption and secrets configuration](../configuration/05.security-and-secrets/index.md): encryption key setup, secret backend configuration, and auth security settings.
- [External Secrets Manager](../07.enterprise/02.governance/secrets-manager/index.md): integrate with AWS Secrets Manager, Azure Key Vault, GCP Secret Manager, HashiCorp Vault, and others to avoid storing credentials in Kestra directly.
- [Policies](../07.enterprise/02.governance/policies/index.md): enforce governance rules that inject, validate, or reject plugin and flow configuration across namespaces and tenants.

