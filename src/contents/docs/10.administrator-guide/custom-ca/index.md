---
title: "Trust a Custom CA in Kestra: Docker and Kubernetes"
h1: Trust an internal CA for outbound HTTPS connections
sidebarTitle: Custom CA Certificates
icon: /src/contents/docs/icons/padlock.svg
description: Add an internal, self-signed, or TLS-inspecting proxy CA to the Kestra JVM truststore on Docker, Docker Compose, or Kubernetes, and keep it current across upgrades.
---

Add your internal root certificate authority (CA) to the Kestra JVM truststore so Kestra can install plugins and tasks can call HTTPS services signed by that CA, including when a corporate proxy inspects TLS traffic.

Without it, tasks that connect to those services fail with:

```plaintext
javax.net.ssl.SSLHandshakeException: PKIX path building failed: unable to find valid certification path to requested target
```

Plugin installation fails with the same cause, for example when a flow uses a plugin that isn't installed yet:

```plaintext
WARN  i.k.c.plugins.PluginCatalogService Failed to retrieve available plugins from Kestra API. Cause: Connect Error: (certificate_unknown) PKIX path building failed
ERROR i.k.c.p.PluginInstallJobRegistry Async plugin install job ... failed
WARN  i.k.c.p.PluginAutoInstallService Plugin auto-install did not succeed within PT30S for artifacts [io.kestra.plugin:plugin-script-python:jar:LATEST]
```

## When you need a custom truststore

You need this setup when Kestra connects over HTTPS to an endpoint whose certificate chains to a CA that the JVM doesn't ship with:

- **A TLS-inspecting proxy or endpoint security agent.** Products such as Zscaler, Netskope, or Forcepoint (Websense) decrypt outbound HTTPS traffic and re-sign it with their own CA, including traffic to public services. Kestra then fails to reach Maven Central to install plugins, the Kestra API to list available plugins, and every public endpoint your tasks call. See [Identify the CA to trust](#identify-the-ca-to-trust) to find which CA to add.
- **Internal services.** APIs, artifact registries, or object storage whose certificates are signed by a private or self-signed CA.
- **The Kestra API itself.** Tasks in the [Kestra plugin](/plugins/plugin-kestra) call the Kestra API at `kestraUrl`, which defaults to the [`kestra.url`](../webserver-url/index.md) setting. If `kestra.url` is served with a certificate from an internal CA, these tasks fail with the same `PKIX path building failed` error, even though they run inside Kestra. See [Kestra plugin tasks](#kestra-plugin-tasks) for an alternative that avoids the truststore.
- **Your identity provider (Enterprise Edition).** The webserver fetches the OpenID Connect discovery document from the issuer URL at startup. If that fetch fails, Kestra still starts, but SSO login returns HTTP 500 with `Failed to retrieve OpenID configuration`. To stop Kestra from starting in that case, see [Stop startup when the identity provider is unreachable](../../07.enterprise/03.auth/sso/index.md#stop-startup-when-the-identity-provider-is-unreachable).

<!-- TODO(runtime test): Email row verified from plugin-email#128 source (MailSend trustedHosts/verifyServerIdentity descriptions and TLS error hints) and the plugin-email#114 reproduction; test MailSend against an SMTPS server with a self-signed certificate, then remove this marker. -->
The JVM truststore covers outbound connections made by the Kestra JVM. Other TLS settings have their own configuration:

| Connection | Configured with |
| --- | --- |
| Browsers and API clients connecting to Kestra over HTTPS | `micronaut.server.ssl`. See [Configure SSL for Kestra](../ssl-configuration/index.md). |
| Workers connecting to the controller over gRPC (Enterprise Edition) | `kestra.grpc.tls.trust-store`. See [Worker Groups transport security](../../07.enterprise/04.scalability/worker-group/index.md#transport-security-tls). |
| Commands run by script tasks, such as Python or Shell scripts | A CA bundle passed to the script's runtime. See [Script tasks](#script-tasks). |
| Connections opened by plugins that have their own CA or truststore property, for example AMQP `sslCaCertificate`, MQTT `crt`, or the Syslog log exporter's `trustStorePath` | The plugin property. When set, it applies only to that connection and is usually used instead of the JVM truststore, so it must contain every CA that connection needs. When unset, the JVM truststore applies. |
| Email tasks (`MailSend`, `MailExecution`, and `MailTemplate`) connecting to an SMTP server whose certificate is self-signed or signed by a private CA | The JVM truststore, or the task's `trustedHosts` property, which accepts the listed host's certificate without checking it against the truststore. `verifyServerIdentity: false` only skips the host-name check and doesn't make the certificate trusted. See the [Email plugin](/plugins/plugin-email). |
| Git tasks connecting to a Git remote or to the Kestra API over HTTPS | The task's `trustedCaPemPath` property, a PEM CA bundle trusted in addition to the JVM truststore. It applies only to the task that sets it. See the [Git plugin](/plugins/plugin-git). |

## How the JVM truststore works

The JVM ships with a default truststore, `cacerts`, that holds the public CAs. Setting `-Djavax.net.ssl.trustStore` **replaces** that default; it doesn't add to it. The truststore you point Kestra at must therefore hold the image's `cacerts` **plus** your internal CA.

:::alert{type="warning"}
Don't point `javax.net.ssl.trustStore` at a file that holds only your internal CA. Kestra then stops trusting every public endpoint, including cloud APIs, GitHub, and SaaS services, and those tasks fail with the same `PKIX path building failed` error.
:::

Import your internal **root** CA, not the server certificates it signs. Server certificates are renewed often, and each renewal would break trust; the root CA stays valid for years and covers every certificate it issues.

## Identify the CA to trust

The CA to add is the one at the top of the chain that Kestra actually receives, which isn't always your organization's root CA. A TLS-inspecting proxy or endpoint agent usually re-signs traffic with a dedicated CA, separate from the company PKI. Importing the company root CA then changes nothing, and the error stays the same.

Check the chain from the machine or network where Kestra runs. Add `-proxy <host>:<port>` if you use an explicit proxy:

```bash
openssl s_client -connect repo.maven.apache.org:443 -showcerts </dev/null 2>/dev/null | grep -E "s:|i:"
```

Each certificate shows its subject (`s:`) and its issuer (`i:`). The last issuer is the CA to trust. Behind a TLS-inspecting endpoint agent, the output looks like this:

```plaintext
 0 s:O=Websense, Inc., ..., CN=repo.maven.apache.org
   i:O=Websense, Inc., ..., CN=Websense Public Primary Certificate Authority
 1 s:O=Websense, Inc., ..., CN=Websense Public Primary Certificate Authority
   i:O=Websense, Inc., ..., CN=Websense Public Primary Certificate Authority
```

Here, the CA to trust is `Websense Public Primary Certificate Authority`, not the company root CA. Ask your IT team for that certificate. When the proxy sends its CA in the chain, as in this example where certificate `1` is self-signed, you can also extract it:

```bash
openssl s_client -connect repo.maven.apache.org:443 -showcerts </dev/null 2>/dev/null \
  | awk '/BEGIN CERTIFICATE/{n++} n==2{print} n==2 && /END CERTIFICATE/{exit}' > proxy-ca.pem
openssl x509 -in proxy-ca.pem -noout -subject -fingerprint -sha256
```

A certificate taken from the network is only as trustworthy as the network itself. Compare its fingerprint with the one in your operating system's certificate store or with the one your IT team provides before you trust it.

## Prerequisites

- The root CA certificate in PEM format, a text file whose first line contains `BEGIN CERTIFICATE`. The examples use `internal-root-ca.pem`. You don't need to convert it to PKCS12. A `.cer` file is either PEM or binary DER: if its first line doesn't contain `BEGIN CERTIFICATE`, convert it with `openssl x509 -inform der -in internal-root-ca.cer -out internal-root-ca.pem`.
- Docker, to read `cacerts` from the Kestra image and run `keytool`. The Kestra image ships `keytool`, so you don't need a local JDK.
- For Kubernetes: `kubectl` and `helm` access to the namespace where Kestra runs.

:::alert{type="info"}
On Docker and Docker Compose, the quickest option is to [add the CA at container start](#alternative-add-the-ca-at-container-start-docker-and-docker-compose): you mount the PEM file and skip the truststore steps below.
:::

## Build the truststore

Build the truststore from the same Kestra image tag that you deploy. The steps are the same for Docker, Docker Compose, and Kubernetes. They create `ssl/truststore.p12` from your PEM file: you don't need to provide a truststore yourself.

1. **Set the image** to the exact tag you run, and place your root CA in a working directory:

   ```bash
   KESTRA_IMAGE=registry.kestra.io/docker/kestra:latest  # replace with the tag you deploy
   mkdir -p ssl
   cp /path/to/internal-root-ca.pem ssl/
   ```

2. **Copy `cacerts` out of the image.** The file is already in PKCS12 format, so no conversion is needed:

   ```bash
   docker run --rm --entrypoint cat "$KESTRA_IMAGE" \
     /opt/java/openjdk/lib/security/cacerts > ssl/truststore.p12
   ```

   On Kubernetes, you can instead copy it from a running pod with `kubectl cp $NAMESPACE/$POD_NAME:/opt/java/openjdk/lib/security/cacerts ./ssl/truststore.p12`.

3. **Import the root CA** with the `keytool` bundled in the image:

   ```bash
   docker run --rm --user "$(id -u):$(id -g)" -v "$PWD/ssl:/ssl" \
     --entrypoint keytool "$KESTRA_IMAGE" \
     -importcert -noprompt \
     -alias internal-root-ca \
     -file /ssl/internal-root-ca.pem \
     -keystore /ssl/truststore.p12 \
     -storepass changeit
   ```

   If you have a JDK installed locally, you can run the same `keytool -importcert` command directly against `ssl/truststore.p12`.

4. **Verify the truststore** holds both your CA and the public CAs:

   ```bash
   docker run --rm -v "$PWD/ssl:/ssl:ro" --entrypoint keytool "$KESTRA_IMAGE" \
     -list -keystore /ssl/truststore.p12 -storepass changeit | grep -E "contains|internal-root-ca"
   ```

   The output lists your alias and a total of more than 100 entries:

   ```plaintext
   Your keystore contains 118 entries
   internal-root-ca, Nov 24, 2026, trustedCertEntry,
   ```

   If the total is 1, you imported into an empty truststore instead of a copy of `cacerts`. Restart from step 2.

`changeit` is the default `cacerts` password. If you change it with `keytool -storepasswd`, use the new value in every command and in `JAVA_OPTS`.

## Configure Kestra to use the truststore

Mount `truststore.p12` into the Kestra container and point the JVM at it with `JAVA_OPTS`. If you already set `JAVA_OPTS`, append these flags to the existing value.

Apply the truststore to every Kestra server that makes outbound calls: workers run tasks, and the webserver calls your identity provider. A standalone server covers both. In a distributed deployment, configure each component, including workers that run outside the cluster or on other Docker hosts.

### Docker Compose

Add a bind mount and the `JAVA_OPTS` variable to the Kestra service:

```yaml
services:
  kestra:
    image: registry.kestra.io/docker/kestra:latest
    volumes:
      - ./ssl/truststore.p12:/app/ssl/truststore.p12:ro
      # ...your existing volumes
    environment:
      JAVA_OPTS: >-
        -Djavax.net.ssl.trustStore=/app/ssl/truststore.p12
        -Djavax.net.ssl.trustStorePassword=changeit
        -Djavax.net.ssl.trustStoreType=PKCS12
      # ...your existing environment variables
```

Recreate the container to apply the change:

```bash
docker compose up -d kestra
```

### Docker

Add the same mount and variable to your `docker run` command. For example:

```bash
docker run -d --name kestra \
  -v "$PWD/ssl/truststore.p12:/app/ssl/truststore.p12:ro" \
  -e JAVA_OPTS="-Djavax.net.ssl.trustStore=/app/ssl/truststore.p12 -Djavax.net.ssl.trustStorePassword=changeit -Djavax.net.ssl.trustStoreType=PKCS12" \
  -p 8080:8080 \
  "$KESTRA_IMAGE" server local
```

### Kubernetes with Helm

1. **Create a Secret** from the truststore. The `truststore.p12=` prefix sets the key name, which becomes the mounted filename:

   ```bash
   kubectl create secret generic kestra-truststore \
     --from-file=truststore.p12=ssl/truststore.p12 \
     -n $NAMESPACE --save-config
   ```

2. **Mount the Secret and set `JAVA_OPTS`** in your `values.yaml`:

   ```yaml
   common:
     extraVolumes:
       - name: truststore
         secret:
           secretName: kestra-truststore
     extraVolumeMounts:
       - name: truststore
         mountPath: /app/ssl
         readOnly: true
     extraEnv:
       - name: JAVA_OPTS
         value: >-
           -Djavax.net.ssl.trustStore=/app/ssl/truststore.p12
           -Djavax.net.ssl.trustStorePassword=changeit
           -Djavax.net.ssl.trustStoreType=PKCS12
   ```

   Values under `common` apply to every component the chart deploys, including worker groups.

3. **Apply the values:**

   ```bash
   helm upgrade --install $RELEASE_NAME kestra/kestra -n $NAMESPACE -f values.yaml
   ```

:::alert{type="warning"}
The chart doesn't merge `extraEnv` entries by name. A `JAVA_OPTS` set in a component's own `extraEnv`, such as `deployments.worker.extraEnv`, is added next to the one from `common`, so the container gets two `JAVA_OPTS` entries. Helm 4 then rejects the install with `duplicate entries for key [name="JAVA_OPTS"]`. With client-side apply (Helm 3, or Helm 4 with `--server-side=false`), the component's value wins and the truststore flags are lost.

Set `JAVA_OPTS` in one place only: in `common.extraEnv`, or in the `extraEnv` of each component, with the truststore flags included. To add other JVM options to a single component, use `deployments.<component>.jvm.extraOpts` instead.
:::

## Verify outbound connections

Run a flow that calls one internal endpoint and one public endpoint. Both tasks must succeed:

```yaml
id: truststore_check
namespace: company.team

tasks:
  - id: internal_endpoint
    type: io.kestra.plugin.core.http.Request
    uri: https://internal.example.com/

  - id: public_endpoint
    type: io.kestra.plugin.core.http.Request
    uri: https://api.github.com/
```

- If `internal_endpoint` fails with `PKIX path building failed`, the JVM isn't using your truststore, or the truststore doesn't hold the CA that signed the server certificate. Check the value inside the container, for example with `docker compose exec kestra sh -c 'echo $JAVA_OPTS'`, and check the alias with the verification command in [Build the truststore](#build-the-truststore).
- If `public_endpoint` fails, the truststore holds only your CA. Rebuild it from `cacerts`. Other features that call public services, such as community blueprints, fail the same way.
- If both fail with `PKIX path building failed` while the truststore holds your CA, it may not be the CA that signs the traffic. See [Identify the CA to trust](#identify-the-ca-to-trust).
- Check that the files you mount exist on the host. When the source of a bind mount (`-v` or `volumes:`) doesn't exist, Docker creates an empty directory in its place, and Kestra starts without your truststore or certificate. Run `ls -l` on the host path from the directory where you start the container.

## Kestra plugin tasks

If TLS is terminated in front of Kestra, by a reverse proxy or an ingress, the webserver itself still serves plain HTTP on port `8080` inside your network. Tasks in the Kestra plugin can call that internal address instead of `kestra.url`, and then don't need the truststore. Set the default endpoint for all tasks in your configuration:

```yaml
kestra:
  tasks:
    sdk:
      authentication:
        url: http://kestra:8080 # internal service address
        username: admin@example.com
        password: "<password>"
```

The `url` is used only together with `username` and `password`, or `api-token`. To change a single task, set its `kestraUrl` property instead. Credentials go over this connection unencrypted, so use it only on a network you trust.

This doesn't apply when Kestra serves HTTPS itself with `micronaut.server.ssl`: the plain-HTTP port is then not started. Use the truststore in that case.

## Script tasks

Script tasks run their commands in a separate process or container, which doesn't use the Kestra JVM truststore. Pass a CA bundle to the runtime instead, and build it from the image's system bundle plus your CA. As with the JVM, some clients replace their default CAs with the file you give them; `requests` is one of them.

Upload `internal-root-ca.pem` as a [namespace file](../../06.concepts/02.namespace-files/index.md), then pass it to the task:

```yaml
id: script_with_internal_ca
namespace: company.team

tasks:
  - id: call_internal_api
    type: io.kestra.plugin.scripts.python.Script
    containerImage: python:3.12-slim
    inputFiles:
      internal-root-ca.pem: "{{ read('internal-root-ca.pem') }}"
    beforeCommands:
      - cat /etc/ssl/certs/ca-certificates.crt internal-root-ca.pem > ca-bundle.pem
      - pip install requests
    env:
      SSL_CERT_FILE: ca-bundle.pem
      REQUESTS_CA_BUNDLE: ca-bundle.pem
    script: |
      import requests
      print(requests.get("https://internal.example.com/").status_code)
```

- Set `REQUESTS_CA_BUNDLE` for `requests` and the Kestra Python library, which ignore `SSL_CERT_FILE`.
- Create the bundle before any command that downloads packages, such as `pip install`: the variables apply to `beforeCommands` too.
- The system bundle path depends on the image. `/etc/ssl/certs/ca-certificates.crt` applies to Debian, Ubuntu, and Alpine images.
- For `curl`, pass the bundle with `--cacert ca-bundle.pem`.

### Python dependencies and versions installed by uv

When a Python task sets `dependencies`, the worker uses [`uv`](https://docs.astral.sh/uv/) to download Python and the packages before the task runs, whatever the task runner. With the Process task runner, setting `pythonVersion` also makes the worker download Python with `uv`. `uv` uses its own list of public CAs and ignores both the JVM truststore and the system CA bundle, so behind a TLS-inspecting proxy the task fails with:

```plaintext
Could not find or install Python '3.13' path
```

Tell `uv` to use the system CA bundle, and add your CA to that bundle. This builds on the [container start script](#alternative-add-the-ca-at-container-start-docker-and-docker-compose), with the container running as `root`: as the `kestra` user, the script only updates the JVM truststore, not the system bundle that `uv` reads.

1. Next to `internal-root-ca.pem`, create a `uv.toml` file that contains:

   ```toml
   native-tls = true
   ```

2. Mount `uv.toml` as the system-wide `uv` configuration, `/etc/uv/uv.toml`, and set `UV_NATIVE_TLS=true` on the Kestra container. Both are needed: the worker downloads Python with only a few environment variables, so that step reads the setting from the file, and it installs packages with `--no-config`, so that step reads it from the environment.

   With `docker run`, the full command from the [single-container setup](../../02.installation/02.docker/index.md) becomes:

   ```bash
   docker run --pull=always --rm -it -p 8080:8080 --user=root \
     --name kestra \
     -v kestra_data:/app/storage \
     -v kestra_db:/app/data \
     -v /var/run/docker.sock:/var/run/docker.sock \
     -v /tmp:/tmp \
     -v "$PWD/ssl/internal-root-ca.pem:/certificates/internal-root-ca.crt:ro" \
     -v "$PWD/ssl/uv.toml:/etc/uv/uv.toml:ro" \
     -e USE_SYSTEM_CA_CERTS=1 \
     -e UV_NATIVE_TLS=true \
     --entrypoint /__cacert_entrypoint.sh \
     kestra/kestra:latest-slim docker-entrypoint.sh server local
   ```

   With Docker Compose, add these lines to the Kestra service in `docker-compose.yml`, then run `docker compose up -d kestra`:

   ```yaml
   services:
     kestra:
       user: "root"
       entrypoint: ["/__cacert_entrypoint.sh", "docker-entrypoint.sh"]
       volumes:
         - ./ssl/internal-root-ca.pem:/certificates/internal-root-ca.crt:ro
         - ./ssl/uv.toml:/etc/uv/uv.toml:ro
         # ...your existing volumes
       environment:
         USE_SYSTEM_CA_CERTS: "1"
         UV_NATIVE_TLS: "true"
         # ...your existing environment variables
   ```

## Keep the truststore current

The `cacerts` you copied freezes the JDK's list of public CAs at the image version you took it from. Kestra images pick up JDK updates, including in patch releases, and JDK updates add new CAs and remove distrusted ones. A truststore mounted from an older image misses the new CAs and keeps trusting removed ones.

Rebuild the truststore:

- **On every Kestra upgrade, including patch releases.** Repeat [Build the truststore](#build-the-truststore) with the new image tag, then replace the mounted file before you start the new version. On Kubernetes, update the Secret before running `helm upgrade`:

  ```bash
  kubectl create secret generic kestra-truststore \
    --from-file=truststore.p12=ssl/truststore.p12 \
    -n $NAMESPACE --dry-run=client -o yaml | kubectl apply -f -
  ```

  The JVM reads the truststore at startup, so a running Kestra keeps the old file until its pods or containers restart.
- **When your internal root CA rotates.** Import the new root under a new alias, and keep the old alias until no server presents a certificate signed by the old root.

### Alternative: bake the CA into a custom image

If you build your own Kestra image, import the CA into the image's `cacerts` at build time. The CA list then follows each base image you build from, and you don't need `JAVA_OPTS` or a mounted file:

```dockerfile
FROM registry.kestra.io/docker/kestra:latest
USER root
COPY internal-root-ca.pem /tmp/internal-root-ca.pem
RUN keytool -importcert -cacerts -noprompt \
      -alias internal-root-ca \
      -file /tmp/internal-root-ca.pem \
      -storepass changeit \
 && rm /tmp/internal-root-ca.pem
USER kestra
```

Rebuild the image for every Kestra version you deploy.

### Alternative: add the CA at container start (Docker and Docker Compose)

The Kestra image is based on Eclipse Temurin, which ships a `/__cacert_entrypoint.sh` script that adds CA certificates to the JVM truststore when the container starts. The truststore is then built from the `cacerts` of the image you run, so there's nothing to rebuild when you upgrade, and you don't set `javax.net.ssl.trustStore` yourself.

Mount the CA as a `.crt` file under `/certificates`, set `USE_SYSTEM_CA_CERTS`, and run the script before Kestra's own entrypoint:

```yaml
services:
  kestra:
    image: registry.kestra.io/docker/kestra:latest
    entrypoint: ["/__cacert_entrypoint.sh", "docker-entrypoint.sh"]
    volumes:
      - ./ssl/internal-root-ca.pem:/certificates/internal-root-ca.crt:ro
      # ...your existing volumes
    environment:
      USE_SYSTEM_CA_CERTS: "1"
      # ...your existing environment variables
```

With `docker run`, `--entrypoint` takes a single executable, so pass `docker-entrypoint.sh` as the first argument, before the Kestra command. For example, with the [single-container setup](../../02.installation/02.docker/index.md):

```bash
docker run --pull=always --rm -it -p 8080:8080 --user=root \
  --name kestra \
  -v kestra_data:/app/storage \
  -v kestra_db:/app/data \
  -v /var/run/docker.sock:/var/run/docker.sock \
  -v /tmp:/tmp \
  -v "$PWD/ssl/internal-root-ca.pem:/certificates/internal-root-ca.crt:ro" \
  -e USE_SYSTEM_CA_CERTS=1 \
  --entrypoint /__cacert_entrypoint.sh \
  kestra/kestra:latest-slim docker-entrypoint.sh server local
```

At startup, the container logs a line for each certificate it adds:

```plaintext
Adding certificate with alias <CA common name> to the JVM truststore
```

If that line is missing, the certificate wasn't mounted: check that the host path in the `-v` option points to an existing file.

- `USE_SYSTEM_CA_CERTS` alone has no effect: the Kestra image starts with `docker-entrypoint.sh`, so the script runs only when you set the `entrypoint` as shown.
- The script reads only files ending in `.crt` from `/certificates`. The file content stays in PEM format: only the name in the container changes. A file can hold several certificates, for example a root and an intermediate CA.
- As the default `kestra` user, the script writes a copy of the truststore to `/tmp` and passes it to the JVM through `JAVA_TOOL_OPTIONS`, so only the JVM trusts your CA. When the container runs as `root`, the script also adds the CA to the operating system's CA bundle, which commands run by the Process task runner use.
- Don't also set `-Djavax.net.ssl.trustStore` in `JAVA_OPTS`: it takes precedence over the truststore the script creates, and the JVM no longer trusts your CA.
- The Helm chart replaces the container command, so the image entrypoint doesn't run there. On Kubernetes, use the Secret-based setup above.
- The script comes from the Eclipse Temurin base image, not from Kestra.
