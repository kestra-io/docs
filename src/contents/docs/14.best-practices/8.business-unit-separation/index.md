---
title: Business Unit Separation in Kestra Enterprise
h1: Isolate Business Units Using Tenants and Namespaces
sidebarTitle: Business Unit Separation
icon: /src/contents/docs/icons/best-practices.svg
editions: ["EE", "Cloud"]
description: Strategies for isolating business units in Kestra Enterprise using Tenants and Namespaces for security and governance.
---

Kestra Enterprise separates work at two levels. A tenant is strict isolation, and a namespace is lighter isolation: namespaces organize teams that work together, and tenants separate units that must never mix.

## Two tools, two jobs

| | Namespace | Tenant |
|---|---|---|
| **Use it for** | A team or a project | A business unit, a legal entity, or an end customer |
| **Shares** | Flows, data, and dependencies with the other namespaces of its tenant | Nothing with other tenants |
| **Isolation** | Lighter. Open to other namespaces by default, and each team with namespace update rights changes its own settings. | Strict. Closed by default, and only the Instance Owner changes its settings. |

Both can be combined: a business unit gets its own tenant, and each of its teams gets a namespace inside it.

## What a tenant adds on top of namespaces

### Closed by default

Nothing crosses tenants. A flow can't call a subflow, start from a [Flow trigger](../../05.workflow-components/07.triggers/02.flow-trigger/index.md), or read secrets, KV pairs, or files in another tenant.

Inside one tenant, namespaces are open to each other by default. A flow can read another namespace's secrets with `secret('KEY', namespace='other')`, its KV pairs, and its files. It can also call that namespace's flows as subflows and listen to its executions with a Flow trigger. The target namespace, or one of its parents, can block this with [Allowed Namespaces](../../07.enterprise/02.governance/07.namespace-management/index.md#allowed-namespaces).

[RBAC](../../07.enterprise/03.auth/rbac/index.md) doesn't change this. RBAC controls what users can do, and Allowed Namespaces controls what flows can read.

### Settings only the Instance Owner changes

Only the Instance Owner can change a [tenant's settings](../../07.enterprise/02.governance/tenants/index.md#tenant-settings): its internal storage, secrets manager, default worker selector, concurrency, and quotas.

A namespace has the same kinds of settings, and anyone with the `UPDATE` action on the `NAMESPACE` permission can change them, including its storage, secrets manager, and Allowed Namespaces. Grant that permission only to people who may change the namespace's isolation.

### Separate administrators

Each tenant has its own user access, groups, roles, service accounts, invitations, and audit logs. These permissions can only be granted on a whole tenant: Kestra rejects a binding to a namespace for a role that holds them, even a custom role. Business units that share a tenant therefore share the same administrators.

### Tenant-wide tasks stay in the tenant

Inside a tenant, a flow can reach every namespace with tenant-wide tasks. For example, [`PurgeExecutions`](../../10.administrator-guide/purge/index.md#namespace-scoping) and [`PurgeLogs`](../../10.administrator-guide/purge/index.md) without a `namespace` purge every namespace of the tenant, and the [Log Shipper](../../07.enterprise/02.governance/logshipper/index.md) without a `namespace` ships the logs of every namespace. These tasks fail only when a namespace's Allowed Namespaces excludes the flow's namespace.

### Reserved workers

A namespace's [default worker selector](../../07.enterprise/04.scalability/worker-group/index.md#flow-namespace-and-tenant-level-routing-defaults) is a default, not a reservation: any flow in the tenant can send its tasks to other workers by naming their tags in `workerSelector`. To reserve workers, the Instance Owner restricts a [Worker Queue](../../07.enterprise/04.scalability/worker-group/index.md#creating-worker-queues) to one or more tenants. A task from another tenant can't use that queue.

:::alert{type="info"}
Worker groups are not yet available in Kestra Cloud; they are supported only in Kestra Enterprise Edition.
:::

## What namespaces do well

- **Teams that share work.** Subflows, Flow triggers, and [flow dependencies](../../06.concepts/flow-dependencies/index.md) work across namespaces, but only inside one tenant.
- **Fine-grained access.** Bind a role to one namespace and its children, so a user can view one namespace and manage another. See [Namespace bindings](../../07.enterprise/03.auth/rbac/index.md#namespace-bindings).
- **Own storage, secrets, and workers.** A namespace can use its own [storage and secrets manager](../../07.enterprise/02.governance/07.namespace-management/index.md), for example the team's S3 bucket and Vault, set a default worker selector, and limit concurrency. Child namespaces inherit these settings.

## Choose between a tenant and a namespace

Ask these questions about the units you want to separate:

1. **Do they share flows or data?** Use namespaces in one tenant. Subflows, Flow triggers, and shared secrets only work inside a tenant.
2. **Must they never touch each other, even by mistake, and will an auditor ask for proof?** Use a tenant. Its isolation is on by default, with no setting to forget.
3. **Does each unit need its own administrators and audit log, or is it an end customer?** Use a tenant. Administration can't be delegated per namespace. Give each end customer its own tenant.

To separate development from production, a separate instance is safer than a tenant, because an outage of the instance stops every tenant on it. See [Choose a development environment](../3.develop-with-kestra/index.md#choose-a-development-environment).

## Summary of when to use tenants vs. namespaces

| | Tenant | Namespace |
|---|---|---|
| **Isolation** | ✅ Strict, closed by default | ⚠️ Lighter, open by default |
| **Flows read secrets, KV pairs, and files of others** | ✅ Never across tenants | ⚠️ Allowed unless the other namespace sets Allowed Namespaces |
| **Subflows and Flow triggers across units** | ❌ No | ✅ Yes, unless Allowed Namespaces restricts them |
| **Administration of users, groups, roles, service accounts, and audit logs** | ✅ Per tenant | ❌ Tenant-wide only, can't be granted on a namespace |
| **Who changes storage, secrets, and worker settings** | ✅ Only the Instance Owner | ⚠️ Anyone with namespace `UPDATE` |
| **Reserve workers** | ✅ Restrict a Worker Queue to the tenant | ❌ Default only, any flow can pick other workers |
| **Tenant-wide purge and log tasks** | ✅ Stay inside the tenant | ⚠️ Reach every namespace unless Allowed Namespaces blocks them |
| **Best for** | Business units, legal entities, and end customers that must never mix | Teams and projects that work together |

## Recommendations

- Use **tenants** for units that must never mix: business units with separate administrators, legal entities, and end customers.
- Use **namespaces** for teams that work together and share flows, data, and dependencies.
- In a tenant shared by several teams, set **Allowed Namespaces** on every namespace that holds sensitive secrets, KV pairs, or files, and on its parent namespaces as well. Grant the namespace `UPDATE` permission only to people who may change its isolation.
- Configure **dedicated secrets and internal storage backends** at the lowest level that needs them, tenant or namespace, for example to apply S3 lifecycle policies per team.

For a walkthrough of namespace-level RBAC for teams in one tenant, see the video below:

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/9I87QZJPl1Y?si=n0Izt0lK6BQ20Wfy" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>
