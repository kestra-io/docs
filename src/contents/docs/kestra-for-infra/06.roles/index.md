---
title: "Roles in a Kestra Infrastructure Tenant"
h1: Roles in an Infrastructure Tenant
description: The Requester, Approver, and Platform engineer managed roles of an Infrastructure tenant, and what each one sees and can do.
sidebarTitle: Roles
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.1.0"
---

An Infrastructure tenant has three [managed roles](../../07.enterprise/03.auth/rbac/index.md#managed-roles) for the people who use it: someone who requests infrastructure, someone who approves requests, and someone who builds the catalog. The sidebar and the buttons follow the role, so each role sees only what it can use.

| Role | Sees and does | Permissions |
|---|---|---|
| **Requester** | Catalog, Requests, Deployments, and Inventory. Sends a request, follows it, and reads what it produced. | `APP`: `VIEW`, `LIST`, `EXECUTE`, `ACCESS_FILES`, `ACCESS_LOGS` · `ASSET`: `VIEW`, `LIST` · `EXECUTION`: `VIEW`, `LIST`, `FOLLOW`, `ACCESS_OUTPUTS` |
| **Approver** | Everything a requester sees, plus Approvals, Cases, and Executions. Approves or denies a request with a comment, resumes a HumanTask assigned to them, which they find under Executions, and runs the [actions attached to a case](../../07.enterprise/02.governance/cases/index.md#case-actions). | Requester, plus `EXECUTION`: `REVIEW`, `RESUME` · `CASE`: `VIEW`, `LIST`, `FOLLOW`, `UPDATE`, `EXECUTE` |
| **Platform engineer** | Everything in the tenant except its administration: users, roles, groups, audit logs, and policies. | Developer, plus `CASE`: `CREATE`, `UPDATE`, `DELETE`, `FOLLOW`, `TEMPLATE`, `EXECUTE` |

Kestra creates the three roles with an Infrastructure tenant, or when a tenant switches to the `INFRASTRUCTURE` type. A tenant that leaves the type keeps them and their bindings. In other tenants, the role editor offers them as presets.

Requester and Approver can be bound to a namespace. Platform engineer holds tenant-level permissions, so it can only be bound to the whole tenant. See [Namespace bindings](../../07.enterprise/03.auth/rbac/index.md#namespace-bindings).
