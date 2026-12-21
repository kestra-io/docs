---
title: Standalone Server Worker Controller Listens on Loopback
h1: Let Remote Workers Reach a Standalone Server's Worker Controller
sidebarTitle: Standalone Controller Bind Address
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.0.0
editions: ["OSS", "EE"]
description: From 2.0.16 and 2.1.1, a standalone server's Worker Controller listens only on loopback. Set kestra.controller.bind-address so Workers on other hosts can connect.
---

From Kestra 2.0.16 and 2.1.1, the [Worker Controller](../../../08.architecture/02.server-components/02.worker-controller/index.md) embedded in a standalone server (`kestra server standalone` or `kestra server local`) listens only on the loopback address. Earlier versions listened on all network interfaces.

The standalone server's own embedded Worker still connects. Workers on other hosts can no longer reach port `50051`, and fail with:

```plaintext
DEADLINE_EXCEEDED: CallOptions deadline exceeded ... Connection refused: <host>:50051
Caused by: java.net.ConnectException: finishConnect(..) failed with error(-111): Connection refused
```

The server log shows `Controller binding the gRPC server to localhost:50051`. In Docker, connections to `localhost:50051` from the host can still succeed through the published port, so the problem can look like a network or credential issue.

The Worker Controller of the Webserver and of `kestra server controller` still listens on all network interfaces.

<!-- TODO(runtime test): loopback default, bind log line, and the startup warning were live-verified on kestra-ee develop (2026-12-21). The DNS/STORAGE discovery case and the Docker published-port symptom come from the docs#6779 reporter's tests. -->

## Who is affected

- Deployments that run a standalone server with Workers on other hosts or in other containers.
- Standalone servers whose embedded Worker uses `DNS` or `STORAGE` controller discovery.

## What to do

Set `kestra.controller.bind-address` on the standalone server:

```yaml
kestra:
  controller:
    bind-address: 0.0.0.0
```

The Worker Controller logs a warning at startup when it listens on an address other than loopback without client authentication. To require it, enable [gRPC basic authentication](../../../08.architecture/02.server-components/02.worker-controller/index.md#securing-the-connection) in the open-source edition, or worker authentication or mutual TLS in Enterprise Edition.
