---
title: Default SDK Credentials for Tasks That Call the Kestra API
h1: Set Up Default SDK Credentials
description: Set the default credentials that Git sync, Kestra plugin tasks, the AI KestraFlow tool, and Cases use to call the Kestra API, and fix the missing credentials error.
sidebarTitle: SDK Credentials
icon: /src/contents/docs/icons/admin.svg
editions: ["OSS", "EE", "Cloud"]
---

Set default SDK credentials once so that tasks that call the Kestra API run without an `auth` block in every flow.

The following tasks call the API through the [Kestra SDK](../../api-reference/kestra-sdk/index.mdx) and need an API token, or a username and a password:

- The Git sync and push tasks, such as `SyncFlows`, `NamespaceSync`, and `PushFlows`. See [Version control with Git](../../version-control-cicd/04.git/index.md).
- The tasks of the [Kestra plugin](/plugins/plugin-kestra), `io.kestra.plugin.kestra.*`.
- The [`KestraFlow` tool](/plugins/plugin-ai/tool/io.kestra.plugin.ai.tool.kestraflow) of AI agents.
- The system flows that [Cases](../../07.enterprise/02.governance/cases/index.md) generates in the system namespace for auto-attach and external ticket automation.

## How a task finds its credentials

A task uses the first of these levels that sets credentials:

1. The `auth` property of the task, with an `apiToken`, or a `username` and a `password`.
2. The default credentials of the flow's namespace (Enterprise Edition).
3. The default credentials of the tenant (Enterprise Edition).
4. The `kestra.tasks.sdk.authentication` configuration properties.

Namespace credentials apply only to flows in exactly that namespace. Child namespaces do not inherit them.

A level that sets any property hides the levels below it. A namespace that sets only a **Kestra URL**, or only a username or a password, hides the tenant credentials, so tasks in that namespace find no credentials.

When a task sets no `kestraUrl`, it uses the URL stored at the same level as the default credentials, then the `kestra.url` configuration. If your workers run apart from the webserver, set this URL so that tasks reach the webserver.

## Let Kestra create the credentials

:::badge{version=">=2.2" editions="EE,Cloud"}
:::

Kestra Enterprise Edition offers to create the credentials in three places:

- The **Default SDK credentials** step of the instance setup, for the tenant that setup creates.
- The **SDK credentials** step of the tenant creation wizard, for the new tenant.
- The **Set up default SDK credentials** dialog. It opens on your first visit to **System Flows** or **Cases** when no credentials resolve for the system namespace.

Kestra creates nothing until you turn on **Create default SDK credentials** in a step, or click **Create credentials** in the dialog. **Not now** closes the dialog for that tenant in your browser.

The dialog appears only to instance owners, and to users who can update the system namespace and create service accounts, roles, and bindings.

When the configuration file already sets `kestra.tasks.sdk.authentication`, Kestra keeps it. The setup and wizard steps create nothing, and the dialog does not open, also when the properties are only partly set. Fix them in the configuration file. Kestra reads the webserver configuration for this check. If only your workers set these properties, the dialog still opens, and tenant credentials created there take precedence over the worker configuration.

### Choose the tenant or a namespace

The dialog preselects the system namespace. Namespace credentials cover only flows in that namespace, which is where Cases keeps its system flows.

Instance owners can choose **The whole tenant** instead. Choose it when Git sync writes flows across namespaces. The setup and wizard steps always create tenant credentials.

:::alert{type="info"}
Tenant credentials apply to every flow of the tenant that sets no credentials of its own. Any flow author can then use the token's permissions in every namespace through the Kestra plugin tasks.
:::

### What Kestra creates

For the chosen scope, Kestra creates:

- A service account named `kestra-sdk-tasks` for the tenant, or `kestra-sdk-tasks-<namespace>` for a namespace, such as `kestra-sdk-tasks-system`. For a namespace ID that contains dots or capital letters, Kestra replaces them with hyphens and lowercase letters and appends a short hash, such as `kestra-sdk-tasks-company-team-1a2b3c4d`.
- The `SDK_TASKS` role, unless the tenant already has it.
- A binding of the service account to the role. For a namespace, the binding covers only that namespace.
- An API token with no expiry, stored as the default credentials of the tenant or the namespace.

The `SDK_TASKS` role grants these permissions:

| Permission | Actions |
|---|---|
| `FLOW` | `VIEW`, `LIST`, `CREATE`, `UPDATE`, `DELETE`, `EXECUTE`, `IMPORT`, `EXPORT` |
| `NAMESPACE` | `VIEW`, `LIST`, `CREATE` |
| `CASE` | `CREATE`, `UPDATE` |
| `EXECUTION` | `VIEW`, `LIST` |
| `TRIGGER` | `VIEW` |

To grant other permissions, select **Use one of my roles instead** in the dialog and pick a role. For namespace credentials, the role can hold namespace-level permissions only. If a task fails with a permission error, add the missing permission to the role.

To replace the token, clear **Default authentication credentials** in the tenant or namespace settings. Then call `POST /api/v1/{tenant}/sdk-credentials` with `{"scope": "TENANT"}`, or with `{"scope": "NAMESPACE", "namespace": "system"}`. Kestra reuses the service account and revokes the default token it created before. The call returns `409 Conflict` while the scope still holds credentials.

The tenant scope requires an instance owner. The namespace scope requires the `NAMESPACE` `UPDATE` permission, plus `CREATE` on service accounts and bindings, `CREATE` on roles (`VIEW` when the request names a `roleId`), and `UPDATE` on service accounts when the service account already exists.

## Set the credentials manually

### Set the credentials in tenant or namespace settings

:::badge{editions="EE,Cloud"}
:::

Use an API token of a service account that has the permissions your tasks need. See [Service accounts](../../07.enterprise/03.auth/service-accounts/index.md).

1. Open the settings of the scope:
   - For a tenant, go to **Instance Owner → Tenants → All tenants** and select the settings (cog) icon of the tenant.
   - For a namespace, open the namespace and select its **Edit** tab.
2. In **Default authentication credentials**, enter the **API Token**. To use Basic authentication instead, enter a **Username** and a **Password**.
3. If your workers cannot reach the webserver at its default URL, enter the **Kestra URL**.
4. Save the settings.

### Set the credentials in the configuration file

The `kestra.tasks.sdk.authentication` properties are the last fallback in every edition. In the open-source edition, they are the only default, and they take the username and password of `kestra.server.basic-auth` unless you set them. See [SDK default authentication](../01.configuration-basics/index.md#sdk-default-authentication).

To use other credentials, add the properties to your Kestra configuration:

```yaml
kestra:
  tasks:
    sdk:
      authentication:
        url: http://kestra-webserver:8080
        username: admin@kestra.io
        password: "${KESTRA_SDK_PASSWORD}"
```

Replace `url` with the address where workers reach the webserver. To authenticate with an API token, set `api-token` instead of `username` and `password`.

## Fix "No Kestra API credentials found for this task"

A task fails with this error when it finds no credentials at any level:

```text
No Kestra API credentials found for this task.
```

The Kestra plugin triggers report the same error. The `KestraFlow` tool of AI agents reports `No Kestra API credentials found for this tool.` and has the same fix.

To fix it, set credentials at one level:

- In Enterprise Edition, [let Kestra create them](#let-kestra-create-the-credentials), or enter them in the [tenant or namespace settings](#set-the-credentials-in-tenant-or-namespace-settings).
- In the open-source edition, set `kestra.server.basic-auth` or the [configuration properties](#set-the-credentials-in-the-configuration-file).
- For a single task, set its `auth` property.

If credentials are set and the error persists, check these causes:

- The namespace sets only a **Kestra URL**, or an incomplete username and password. Add full credentials to it, or clear it so that the tenant credentials apply.
- The credentials are set on a parent namespace. Namespace credentials do not apply to child namespaces.

## Call a Kestra API that requires no authentication

Set `auth.auto` to `false` on the task. The task then ignores every default, including the default URL, and calls the API with no credentials:

```yaml
id: list_namespaces
namespace: company.team

tasks:
  - id: list
    type: io.kestra.plugin.kestra.namespaces.List
    kestraUrl: http://localhost:8080
    auth:
      auto: false
```
