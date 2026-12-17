---
title: "Troubleshoot Kestra: Kubernetes, Docker, and Startup Issues"
h1: Diagnose and resolve common Kestra deployment and runtime issues
sidebarTitle: Troubleshooting
icon: /src/contents/docs/icons/faq.svg
description: Solutions for common Kestra issues, including pod restarts, unprocessable executions, and Docker-in-Docker problems.
---

Common issues and fixes for Kestra deployments.

## CrashLoopBackoff when restarting all pods

**Question:** "When I restart all Kubernetes pods at once, they get stuck in a `CrashLoopBackoff` for a number of minutes before eventually resolving — why does it happen?"

This is likely caused by Java startup behavior, which can consume a lot of resources and cause liveness probes to fail. Since Java loads many classes at startup, pods may restart multiple times before stabilizing. Setting the CPU limit to 2 times the request can improve startup time and resolve failing health checks.

## Unprocessable execution

If the executor can't process an execution, for example because loading it crashes the executor, you can tell Kestra to ignore it. In Kestra Enterprise, use a [Kill Switch](../../07.enterprise/05.instance/kill-switch/index.md) of type **IGNORE** instead, which needs no restart.

Start the executor server (or the standalone server if you don't run separate components) with the identifiers of the executions to ignore:

```sh
kestra server executor --ignore-executions 6FSPERUe1JwbYmMmdwRlgV,5iLGjTLOHAVGUGlsesFaMb
```

You can also ignore executions at broader levels. Each flag takes a comma-separated list:

| Flag | Ignores | Format |
|---|---|---|
| `--ignore-flows` | All executions of the listed flows | `tenant\|namespace\|flowId` |
| `--ignore-namespaces` | All executions in the listed namespaces | `tenant\|namespace` |
| `--ignore-tenants` | All executions in the listed tenants | Tenant ID |

For example, to ignore all executions of the `daily-data-sync` flow in the `production-data` namespace of the `companyA` tenant:

```sh
kestra server executor "--ignore-flows=companyA|production-data|daily-data-sync"
```

:::alert{type="danger"}
Kestra drops every message for an ignored execution, so the execution never ends. A trigger that started it, such as a Schedule trigger, stays locked and stops firing, and Kestra doesn't release the lock on its own. Once the executor runs normally again, [unlock the affected triggers](../../05.workflow-components/07.triggers/index.mdx#unlock-triggers-after-ignoring-executions), and expect each one to run every schedule it missed.
:::

## Docker in Docker (DinD)

If you face issues using Docker in Docker (e.g., with [Script tasks](../../16.scripts/index.mdx) using the `DOCKER` runner), start troubleshooting by attaching to the DinD container:

```sh
docker run -it --privileged docker:dind sh
```

From there, use:

- `docker logs <container_id>` to view logs
- `docker inspect <container_id>` to get environment, network, and configuration details

These commands help diagnose misconfigurations.

## Docker in Docker using Helm charts

On some Kubernetes deployments, using DinD with our default Helm charts can result in errors such as:

```bash
Device "ip_tables" does not exist.
ip_tables              24576  4 iptable_raw,iptable_mangle,iptable_nat,iptable_filter
modprobe: can't change directory to '/lib/modules': No such file or directory
error: attempting to run rootless dockerd but need 'kernel.unprivileged_userns_clone' (/proc/sys/kernel/unprivileged_userns_clone) set to 1
```

To fix this, switch DinD to insecure (privileged) mode by setting the following values:

```yaml
dind:
  mode: 'insecure'
  base:
    insecure:
      image:
        tag: dind
      args:
        - --log-level=fatal
      securityContext:
        runAsUser: 0
        runAsGroup: 0
```

## DinD on a Mac with Apple silicon (ARM)

If you see errors like:

```plaintext
java.io.IOException: com.sun.jna.LastErrorException: [111] Connection refused
```

it may be caused by running Docker in Docker on ARM-based Macs.

Try using an embedded Docker server as shown below:

:::collapse{title="Example docker-compose.yml"}
```yaml
## volumes omitted for brevity
services:
  postgres:
    image: postgres
    # ...
  dind:
    image: docker:dind
    privileged: true
    environment:
      DOCKER_HOST: unix://dind/docker.sock
    command:
      - --log-level=fatal
    volumes:
      - dind-socket:/dind
      - tmp-data:/tmp/kestra-wd

  kestra:
    image: kestra/kestra:latest
    entrypoint: /bin/bash
    user: "root" # dev only — not for production
    command:
      - -c
      - /app/kestra server standalone --worker-thread=128
    volumes:
      - kestra-data:/app/storage
      - dind-socket:/dind
      - tmp-data:/tmp/kestra-wd
    environment:
      KESTRA_CONFIGURATION: |
        datasources:
          postgres:
            url: jdbc:postgresql://postgres:5432/kestra
            driver-class-name: org.postgresql.Driver
            username: kestra
            password: k3str4
        kestra:
          storage:
            type: local
            local:
              base-path: "/app/storage"
          queue:
            type: postgres
          tasks:
            tmp-dir:
              path: /tmp/kestra-wd/tmp
    ports:
      - "8080:8080"
      - "8081:8081"
```
:::

## Certificate errors ("PKIX path building failed")

If plugin installation or HTTPS calls fail with `PKIX path building failed: unable to find valid certification path to requested target`, the JVM doesn't trust the CA that signed the server certificate. This happens with internal services signed by a private CA, and behind proxies or endpoint agents that inspect TLS traffic and re-sign it with their own CA.

Add that CA to the Kestra truststore. See [Trust a custom CA](../custom-ca/index.md), which also explains how to identify the CA your proxy uses.

## tmp directory errors ("No such file or directory")

If you encounter errors such as `"No such file or directory"` related to the tmp directory, it usually means the directory is not mounted correctly.

In your `docker-compose.yml`, ensure the `tmpDir` path matches the mounted volume:

```yaml
kestra:
  tasks:
    tmp-dir:
      path: /home/kestra/tmp
```

Example volume configuration:

```yaml
volumes:
  - kestra-data:/app/storage
  - /var/run/docker.sock:/var/run/docker.sock
  - /home/kestra:/home/kestra
```

This ensures Kestra can properly access the tmp directory.
