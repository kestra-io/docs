---
title: "Kestra Disaster Recovery: Run an Active/Passive Standby Site"
h1: Recover from a site failure with an active/passive standby site
sidebarTitle: Disaster Recovery
icon: /src/contents/docs/icons/admin.svg
editions: ["OSS", "EE"]
description: Keep a standby Kestra site in sync with database and storage replication, and fail over to it by promoting the replica and switching DNS.
---

Run Kestra in two sites, one active and one on standby, so you can recover from the loss of a whole site.

[High availability](../high-availability/index.md) keeps Kestra running when one server, VM, or zone fails inside a site. A standby site covers the loss of the whole site, such as a data center outage. In this active/passive architecture, you replicate the data to the standby site, decide when to fail over, and run the switch yourself.

:::alert{type="info"}
Kestra has no built-in failover between sites. It doesn't detect that the active site is down or promote the standby site. Failing over is a manual or scripted procedure, described below.
:::

<!-- TODO(runtime test): architecture from the Pre-Sales "Worker/Controller in HA" design (two sites, Postgres geo-replica, Blob replication, DNS switch). Single-site worker failover was tested on 2.2 snapshot; a real two-site failover with managed Postgres promotion is NOT tested yet. Remove after the failover test. -->

## How the architecture works

Only one site runs Kestra at a time, because only one copy of the database can be written to.

- **Active site.** Runs every Kestra server: Webserver, Executor, Scheduler, Worker Controller, and Workers, in a [high availability](../high-availability/index.md) setup. For example, two VMs behind a load balancer, each running every server role.
- **Standby site.** Has the same infrastructure, Kestra version, and configuration, built from the same templates, with Kestra stopped. Its database is a read-only replica of the active site's database.
- **Replication.** The database and the internal storage replicate continuously from the active site to the standby site.
- **Routing.** Two DNS records point at the active site: one for the UI and API, and one for the Worker Controllers. Failing over moves both records to the standby site.

Workers can run outside both sites. They never connect to the database, only to a Worker Controller, so they follow the DNS record to whichever site is active.

## Prepare the standby site

### Replicate the data

Replicate everything Kestra keeps outside its servers:

- **Database.** Use your database's replication, such as a PostgreSQL streaming replica or a managed cross-region read replica. Keep the queue in this same database, which is the default for the database queue, so one replica carries both and they can't drift apart.
- **Internal storage.** Use your object store's replication, such as S3 cross-region replication, Azure geo-redundant storage, or GCS dual-region buckets. See [Backup and restore of internal storage](../backup-and-restore/index.md#backup-and-restore-of-internal-storage).

The data lost in a failover equals the larger of the two replication lags at the moment the active site fails.

This architecture covers the database queue in the same database as the repository. A [dedicated queue database](../../configuration/02.runtime-and-storage/index.md#dedicated-queue-database) can work, but both databases then need replication, and they promote at slightly different points. For Kafka, Redis, other queue backends, or Elasticsearch as the repository, contact Kestra before you build a standby site.

### Use the same configuration in both sites

Deploy the standby site from the same configuration as the active site, with these values identical:

- `kestra.encryption.secret-key`. Kestra encrypts `SECRET` inputs and outputs with this key, and some Enterprise Edition data, such as the credentials of Promote targets. See [Encryption](../../configuration/05.security-and-secrets/index.md#encryption).
- The secrets. With the [JDBC secrets backend](../../07.enterprise/02.governance/secrets-manager/index.md#jdbc-postgresql-h2-mysql), the secrets replicate with the database, so set the same `kestra.secret.jdbc.secret` key. In the open-source edition, set the same [`SECRET_` environment variables](../../06.concepts/04.secret/index.md#secrets-in-open-source).
- The Enterprise Edition license, under `kestra.ee.license`.
- `kestra.ee.worker.auth.jwt-signing-key`, if you enable [worker authentication](../../07.enterprise/04.scalability/worker-group/index.md#worker-authentication).
- `kestra.url`, set to the DNS name of the UI, so links in notifications work from either site. See [Webserver URL](../webserver-url/index.md).
- The Kestra version and the installed plugins.

Point the standby site's database connection at a host name you can repoint to the promoted replica, so its configuration doesn't change at failover. Point its internal storage configuration at the replicated copy, which can be a different bucket or account than the active site's.

Check that the standby site can reach everything the active site uses:

- The identity the standby site's servers run as can read and write the internal storage and read the secrets manager.
- Your identity provider is reachable, and the TLS certificates are valid for the DNS names the site serves.
- The image registry and the plugin repository are reachable.
- Firewall rules and IP allowlists on the systems your flows connect to include the standby site's addresses.

### Point Workers at a DNS name

Give the Worker Controllers of the active site one DNS name with one A record per controller, such as `kestra-controller.example.com`, and set the Workers to `DNS` discovery:

```yaml
kestra:
  worker:
    controllers:
      type: DNS
      dns:
        hostname: kestra-controller.example.com
        default-port: 50051
```

With `DNS` discovery, a Worker resolves the name again when it reconnects, so the same configuration works after failover. A `STATIC` endpoint with a single host name doesn't move to new addresses. See [controller discovery strategies](../../07.enterprise/04.scalability/worker-group/index.md#controller-discovery-strategies).

A Worker Controller embedded in a standalone server (`kestra server standalone`) listens only on the loopback address. If Workers run on other machines, set `kestra.controller.bind-address: 0.0.0.0` on each standalone server. See [where the Worker Controller runs](../../08.architecture/02.server-components/02.worker-controller/index.md#where-it-runs).

Run every Kestra server, Workers included, with a restart policy that restarts it whatever the exit code, such as systemd `Restart=always` or Docker `restart: always`. A Worker that can't reach any Worker Controller stops with exit code `0`. See [Worker liveness and shutdown](../../08.architecture/02.server-components/03.worker/index.md#liveness-and-shutdown).

Use a short TTL, such as 30 to 60 seconds, on both DNS records so clients pick up the change quickly.

## Fail over to the standby site

1. Confirm the active site is down, or stop Kestra there if it still runs, so that only one site writes to the data.
2. Promote the standby database replica to a writable primary, and repoint the database host name to it if needed.
3. Make the standby internal storage writable. Some object stores, such as Azure geo-redundant storage, keep the replicated copy unavailable or read-only until you fail the storage account over.
4. Start Kestra in the standby site.
5. Point both DNS records at the standby site: the UI and API record at its load balancer, and the Worker Controller record at its controllers.
6. Open the UI through its DNS name and run a test execution of a flow that runs on your Workers. It succeeds once the Workers have reconnected.

After the switch, Workers reconnect on their own. A Worker that lost its Worker Controller stops after the liveness timeout, its restart policy starts it again, and it resolves the DNS name to the new site's controllers. Executions created before the failure continue from their replicated state.

<!-- TODO(runtime test): worker reconnect after DNS switch, executions resuming, and the behavior of servers from the failed site still registered in the replicated database. -->

## What to expect after failover

- **Lost data.** Changes that weren't replicated yet when the active site failed are lost. The database and the internal storage replicate separately, so a database record can point to a file that never reached the standby storage. This includes execution files, KV values, and namespace files, whose content is in internal storage.
- **Tasks that run again.** The failed site's servers are still registered in the replicated database. The Executor in the new site marks them as disconnected once they miss their heartbeats, and resubmits the jobs of their Workers according to [`worker-task-restart-strategy`](../../configuration/05.security-and-secrets/index.md#liveness-and-worker-task-restarts). With the default `AFTER_TERMINATION_GRACE_PERIOD` strategy, the Executor waits one termination grace period after marking them disconnected, 5 minutes by default. Tasks that were running at the time of the failure can run twice, so make tasks idempotent where you can. See [Worker job resubmission](../server-lifecycle/index.md#worker-job-resubmission).
- **Missed schedules.** Schedules that came due while no site was running run when the Scheduler starts, according to [`recoverMissedSchedules`](../../05.workflow-components/07.triggers/01.schedule-trigger/index.md#recover-missed-schedules), which recovers all of them by default. A schedule that ran in the failed site but whose trigger state didn't replicate in time also runs again. Choose the setting for each flow before you go live: `ALL` for flows that process each time window, and `NONE` for flows where a late run does harm. You can [backfill](../../05.workflow-components/07.triggers/01.schedule-trigger/index.md#using-backfill) the skipped runs later.

## Switch sites during a planned window

When you move to the standby site on purpose, such as for maintenance, you can switch without losing data. Stop Kestra in the active site, wait until both the database and the internal storage replicas have caught up, then follow the [failover steps](#fail-over-to-the-standby-site) from step 2.

## Fail back

To return to the original site, rebuild it as the standby: set up its database as a replica of the new primary and replicate the internal storage back. Then [switch sites during a planned window](#switch-sites-during-a-planned-window).

## Test the procedure

Run the failover on a regular schedule, in a test environment or a planned window, and measure how long each step takes. The time from the failure to the end of the DNS switch is your recovery time.
