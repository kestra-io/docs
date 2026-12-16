---
title: "Home Page of a Kestra Infrastructure Tenant"
h1: The Home Page of an Infrastructure Tenant
description: What platform engineers, approvers, and requesters see when they open an Infrastructure tenant, from failed requests and waiting approvals to leases that end soon.
sidebarTitle: Home
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
---

Home shows what needs attention in an Infrastructure tenant, with blocks that depend on what each person is allowed to do.

A platform engineer sees what failed or is stuck across the tenant. An approver sees the requests waiting on them. A requester doesn't use Home: they land on the [Catalog](../02.catalog-and-requests/index.md), which shows their own requests in progress and their leases that end soon.

## Where each person lands

After sign-in, from the tenant's root URL, or after switching tenants:

| Person | Lands on | Permission that decides it |
|---|---|---|
| Platform engineer | **Home** | `APP` `CREATE` |
| Approver | **Home** | `EXECUTION` `REVIEW` and `CASE` `LIST` |
| Requester, with neither of the above | **Catalog** | `APP` `EXECUTE` |

The [managed roles](../06.roles/index.md) of an Infrastructure tenant follow this table: Platform engineer and Approver land on Home, and Requester lands on the Catalog. A requester doesn't see **Home** in the sidebar, and opening its URL shows **Access denied**. An Instance Owner gets every block.

The execution dashboard that a tenant shows by default stays under **Dashboards**.

## What a platform engineer sees

- **Figures:** failed requests over the last 7 days, approvals waiting with the age of the oldest, open Cases, and leases that end within 7 days. Click a figure to open its list.
- **Failed requests:** the requests that failed over the last 7 days, with the task that failed.
- **Approvals waiting** and **Open Cases:** every pending approval request and open Case in the tenant, with a link to the full list.
- **Leases ending within 7 days**, with **Extend** to change a lease.

![Home for a platform engineer: four figures for failed requests, approvals waiting, open Cases, and leases ending, then the failed requests, requests per day, approvals waiting, and open Cases blocks](./infra-home-platform.png)

With the `DASHBOARD` `VIEW` permission, the page also shows charts: **Requests per day, last 30 days**, **Requests by catalog item, last 30 days**, and **Deployments by owner**, which counts active deployments only. The managed Requester and Approver roles don't hold this permission. Requests by catalog item are grouped by the flow the item runs, so two items that run the same flow appear as one.

While the tenant has no catalog item, no request, and nothing in its inventory, the page shows **Publish your first catalog item** with a **Create a catalog item** button instead of the blocks.

## What an approver sees

- **Figures:** approvals waiting, active deployments, and leases that end within 7 days.
- **Approvals waiting on you:** each request with its catalog item, the requester, the form values, how long it has waited, and **Review**. **Review** opens the same dialog as the [Approvals](../../07.enterprise/02.governance/approvals/index.md) page. The block and the figure count only the requests whose `Approval` task names you or one of your groups in its [`assignment`](../../07.enterprise/02.governance/approvals/index.md#request-an-approval-from-specific-reviewers). A request without an `assignment` appears on the Approvals page, not here.
- **Leases ending within 7 days.**

**Active deployments** counts the deployments whose status is `active`, plus those with no status, such as imported ones. Click it to open **Deployments** filtered on that status. **Leases ending** counts every deployment whose lease ends within 7 days, stopped ones included, since a stopped deployment still exists.

![Home for an approver: figures for approvals waiting, active deployments, and leases ending, a request waiting on the approver with Review, their own requests in progress, and the deployments sorted by lease end](./infra-home-approver.png)

## Your own requests on Home

A platform engineer or an approver who can also request from the catalog, with `APP` `EXECUTE`, gets two more blocks: **Your requests in progress**, and **Deployments** sorted by lease end, with expired leases first, in place of the leases ending block. The managed Approver role can request, so it gets them.

## What a requester sees on the Catalog

Above the catalog items, a requester sees up to three of each:

- **Your requests in progress**, each at one of four steps: **Sent**, **Waiting for approval**, **Being provisioned**, or **Ready**.
- **Leases ending within 7 days.**

![The Catalog for a requester: two requests in progress at the Waiting for approval step, a lease ending in less than 3 days, and the catalog items below](./infra-catalog-requester.png)

A block with nothing to show is hidden, so on a first visit the requester sees the plain Catalog. When no catalog item is shared with them, the Catalog shows **Nothing to request yet**.

## Someone with several roles

A person who holds several roles sees the blocks of each on Home. When someone is both a platform engineer and an approver, the tenant-wide **Approvals waiting** block takes the place of **Approvals waiting on you**.

## Extend a lease from Home

**Extend** appears next to a deployment when you can update assets in its namespace and the deployment isn't destroyed. It opens the same lease choices as the deployment's page. See [Extend or change a lease](../03.deployments/index.md#extend-or-change-a-lease). Home has no decommission button: decommission a deployment from its page, with a [day-2 action](../03.deployments/index.md#run-a-day-2-action).

## What each block lists

Each block shows the records your [namespace permissions](../../07.enterprise/03.auth/rbac/index.md#namespace-bindings) let you see. A deployment doesn't record who requested it, so the deployments and leases blocks list every deployment you can see, not only the ones you requested.

A block with nothing to list stays in place and says so, for example **No failed request in the last 7 days**, so the layout doesn't change between visits. A block that couldn't load says **This could not be loaded**.

<!-- Verified 2026-12-14 against kestra-ee develop (homeBlocks.ts, homeState.ts, InfrastructureHome.vue, ApprovalsWaiting.vue (assignedToMe), RequesterBand.vue, DeploymentsByLease.vue, requestStep.ts, en.json; PRs #12882, #13116) and live on EE develop (:8092, tenant docs-infra): Instance Owner Home (platform blocks); a user with the managed Requester role lands on /catalog from the root URL, has no Home in the sidebar, gets /errors/403 on /home, and sees the requests-in-progress and leases-ending bands; a user with the managed Approver role lands on /home, sees the three approver figures, an assigned approval with Review, and its own requests and deployments blocks. An unassigned Approval wasn't listed under Approvals waiting on you. -->

<!-- Active deployments and Deployments by owner counting only active or status-less deployments: kestra-ee#13198 (PR #13204, merged 2026-12-10, after the local develop image of 2026-12-08), verified in source only. TODO(runtime test) on a newer image. -->
