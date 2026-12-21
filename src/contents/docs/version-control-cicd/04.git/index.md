---
title: "Version Control with Git: Sync, Push, and Clone Flows"
h1: Version Kestra Flows and Namespace Files with Git
sidebarTitle: Version Control with Git
icon: /src/contents/docs/icons/dev.svg
description: Learn patterns for versioning Kestra flows and namespace files with Git, including Sync, Push, and Clone strategies.
---

Learn how to pair Kestra with Git so you can version flows, namespace files, and related artifacts alongside your application code.

## Version flows and namespace files with Git

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/videoseries?si=wOyAUkgChRUuJxcy&amp;list=PLEK3H8YwZn1p7tyd9RV5-WDxh_ZGpMpA3" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

Kestra supports version control with Git. You can use one or more repositories to store your [flows](../../05.workflow-components/01.flow/index.md), [namespace files](../../06.concepts/02.namespace-files/index.md), [apps](../../07.enterprise/04.scalability/apps/index.md), [tests](../../07.enterprise/02.governance/unit-tests/index.md), and [dashboards](../../09.ui/00.dashboard/index.md), tracking changes through Git history.

There are multiple ways to combine Kestra with Git:
- [SyncFlows](/plugins/plugin-git/io.kestra.plugin.git.syncflows) implements GitOps with Git as the single source of truth for flows.
- [SyncNamespaceFiles](/plugins/plugin-git/io.kestra.plugin.git.syncnamespacefiles) syncs namespace files the same way.
- [PushFlows](/plugins/plugin-git/io.kestra.plugin.git.pushflows) commits and pushes flow edits from the UI to Git, useful when you rely on the built-in editor but still want version history.
- [PushNamespaceFiles](/plugins/plugin-git/io.kestra.plugin.git.pushnamespacefiles) does the same for namespace files.
- [Clone](https://kestra.io/plugins/plugin-git/io.kestra.plugin.git.clone) clones a repository directly into a flow so scripts are available at runtime.
- [TenantSync](/plugins/plugin-git/io.kestra.plugin.git.tenantsync) synchronizes all namespaces in a tenant, including flows, files, apps, tests, and dashboards.
- [NamespaceSync](/plugins/plugin-git/io.kestra.plugin.git.namespacesync) keeps a single namespace in sync with a Git repo.
- [PushBlueprints](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.pushblueprints) (Enterprise Edition) commits and pushes custom blueprints from Kestra to Git.
- [SyncBlueprints](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.syncblueprints) (Enterprise Edition) syncs custom blueprints from Git into Kestra.
- A custom [CI/CD](../cicd/index.md) pipeline lets you manage deployments yourself (GitHub Actions, Terraform, etc.) while keeping Git authoritative.
- [Promote](../../07.enterprise/02.governance/promote/index.md) (Enterprise Edition) moves flows between environments directly from the Kestra UI, with a diff review and confirmation gate — no Git setup required.

The image below shows how to choose the right pattern based on your needs:

![git](./git.png)

The following sections cover each pattern and when to use it.

## Git SyncFlows and SyncNamespaceFiles

The [Git SyncFlows](/plugins/plugin-git/io.kestra.plugin.git.syncflows) pattern implements GitOps with Git as the single source of truth. Store flows in Git, and run a sync flow that automatically applies changes into Kestra. The [Git SyncNamespaceFiles](/plugins/plugin-git/io.kestra.plugin.git.syncnamespacefiles) pattern mirrors this for namespace files.

Here's how it works:
- Store flows and namespace files in Git.
- Schedule a sync flow that automatically applies changes from Git to Kestra.
- Modify files in Git whenever you need to change a flow or namespace file.
- The sync flow applies those changes, overwriting any conflicting UI edits with the Git version.

This pattern suits teams that treat Git as the single source of truth and prefer not to edit flows or namespace files in the UI. No CI/CD pipeline is required, so it's ideal if you already follow GitOps practices or come from a Kubernetes background. For a step-by-step setup, see [Sync from Git](./02.sync-from-git/index.md).

Here is an example sync flow to declaratively apply changes from Git to Kestra:

```yaml
id: sync_from_git
namespace: company.ops

tasks:
  - id: git
    type: io.kestra.plugin.git.SyncFlows
    url: https://github.com/kestra/scripts
    branch: main
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    targetNamespace: git
    includeChildNamespaces: true # optional; by default, it's set to false to allow explicit definition
    gitDirectory: your_git_dir

triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/1 * * * *" # every minute
```

Commit this flow to Git or add it via the built-in editor; it won't be overwritten by reconciliation.

You can also sync namespace files with the example below:

```yaml
id: sync_from_git
namespace: company.ops

tasks:
  - id: git
    type: io.kestra.plugin.git.SyncNamespaceFiles
    namespace: prod
    gitDirectory: _files # optional; set to _files by default
    url: https://github.com/kestra-io/flows
    branch: main
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
```

On Enterprise Edition, if the target `namespace` does not exist, `SyncNamespaceFiles` creates it automatically before writing any files. The task needs credentials to do this: configure task-level `auth` or instance-level `kestra.tasks.sdk.authentication.*` (see [SDK authentication](../../11.migration-guide/v2.0.0/sdk-authentication/index.md)). Without credentials, the task logs a warning and continues, but the namespace will not appear in the UI until it is created manually. On OSS, namespaces have no create API and this behavior is not available.

Use `namespaceDirectory` to control where files land inside the namespace independently of `gitDirectory`. For example, `gitDirectory: scripts` paired with `namespaceDirectory: /shared-scripts` reads from the `scripts/` folder in the repo and writes into the `shared-scripts` folder in the namespace. When `delete: true` is set, only files under the `namespaceDirectory` prefix are eligible for deletion; files elsewhere in the namespace are not touched. `PushNamespaceFiles` accepts the same property and strips the prefix from the Git path, so a sync-then-push round-trip produces an empty diff.

You can also trigger this flow with a [GitHub webhook](../../05.workflow-components/07.triggers/03.webhook-trigger/index.md) whenever changes land in Git:

```yaml
id: sync_from_git
namespace: company.ops

tasks:
  - id: git
    type: io.kestra.plugin.git.SyncFlows
    url: https://github.com/kestra/scripts
    branch: main
    targetNamespace: git
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"

triggers:
  - id: github_webhook
    type: io.kestra.plugin.core.trigger.Webhook
    key: "{{ secret('WEBHOOK_KEY') }}"
```

The webhook key authenticates requests and prevents unauthorized access. For the flow above, paste the following URL into your repository’s **Webhooks** settings:

```bash
http://your_kestra_host:8080/api/v1/<your_tenant>/executions/webhook/company.ops/sync_from_git/your_secret_key
```

![github_webhook](./github_webhook.png)

Following the pattern:

```bash
http://<host>/api/v1/<tenant>/executions/webhook/<namespace>/<flow>/<webhook_key>
```

## CI/CD

The CI/CD pattern still treats Git as the single source of truth but pushes code changes to Kestra whenever a pull request merges. Unlike the Sync pattern, you manage the automation (GitHub Actions, Terraform, etc.). See the [CI/CD](../cicd/index.md) docs for setup details.

## Git PushFlows and PushNamespaceFiles

The [Git PushFlows](/plugins/plugin-git/io.kestra.plugin.git.pushflows) pattern lets you edit flows in the UI while pushing versions to Git. The [Git PushNamespaceFiles](/plugins/plugin-git/io.kestra.plugin.git.pushnamespacefiles) pattern offers the same workflow for namespace files.

Example flow for pushing from Kestra to Git:

```yaml
id: push_to_git
namespace: company.ops

tasks:
  - id: commit_and_push
    type: io.kestra.plugin.git.PushFlows
    url: https://github.com/kestra-io/scripts
    sourceNamespace: dev
    targetNamespace: pod
    flows: "*"
    branch: kestra
    username: github_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    commitMessage: add namespace files changes

triggers:
  - id: schedule
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 * * * *" # every hour
```

Example flow for pushing namespace files:

```yaml
id: push_to_git
namespace: company.ops

tasks:
  - id: commit_and_push
    type: io.kestra.plugin.git.PushNamespaceFiles
    namespace: dev
    files: "*"
    gitDirectory: _files
    url: https://github.com/kestra-io/scripts # required string
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    branch: dev
    commitMessage: "add namespace files"


triggers:
  - id: schedule_push_to_git
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "*/15 * * * *"
```

Use this pattern to push to a feature branch and open a pull request for review. For a step-by-step setup, see [Push to Git](./01.push-to-git/index.md).

## Git Clone

The [Git Clone](/plugins/plugin-git/io.kestra.plugin.git.clone) pattern clones a repository at runtime so you can orchestrate code managed elsewhere, for example:
- dbt projects via the [dbt CLI task](/plugins/plugin-dbt/dbt-cli/io.kestra.plugin.dbt.cli.dbtcli)
- Infrastructure deployments via [Terraform CLI](/plugins/plugin-terraform/io.kestra.plugin.terraform.cli.terraformcli), [OpenTofu CLI](/plugins/plugin-opentofu/io.kestra.plugin.opentofu.cli.opentofucli), [Terragrunt CLI](/plugins/plugin-terragrunt/io.kestra.plugin.terragrunt.cli.terragruntcli), or [Ansible CLI](/plugins/plugin-ansible/io.kestra.plugin.ansible.cli.ansiblecli)
- Docker builds via the [Docker Build task](/plugins/plugin-docker/docker-cli/io.kestra.plugin.docker.cli.build)

## Git TenantSync and NamespaceSync

Both [Git TenantSync](/plugins/plugin-git/io.kestra.plugin.git.tenantsync) and [Git NamespaceSync](/plugins/plugin-git/io.kestra.plugin.git.namespacesync) give you full control over synchronizing Kestra objects with your Git repository.

- **`TenantSync`** – synchronizes **all namespaces** in a tenant. Always syncs flows and namespace files. In Enterprise Edition, also syncs apps, unit tests, reusable input sets, custom blueprints, and dashboards.
  - Requires `kestraUrl` and `auth` so the task can call Kestra's API with tenant-wide RBAC.
  - Useful when you need to back up the entire tenant to Git and promote environments through pull requests.
  - When `sourceOfTruth: GIT`, namespaces discovered in Git that have content are created automatically.

- **`NamespaceSync`** – synchronizes flows and namespace files within a **single namespace** with your Git repository. In Enterprise Edition, also syncs apps, unit tests, and reusable input sets.
  - Requires the `namespace` property but not `kestraUrl` or `auth`; it relies on namespace-level RBAC and can be run by any user with sufficient permissions.
  - Ideal for teams that sync one namespace per repository, allowing owners to manage their own syncs.
  - The flow running this task does not need to live in the namespace being synced — a flow in `company.ops` can sync `company.team`.
  - **Namespace creation**: When `sourceOfTruth: GIT`, the target namespace is created automatically if it does not exist — in both OSS and Enterprise Edition. When `sourceOfTruth: KESTRA`, the namespace must already exist.

- **`SyncNamespaceFiles`** – syncs namespace files only (not flows, apps, or tests). Unlike `NamespaceSync`, it does not require `kestraUrl` or `auth` for the sync itself, but namespace creation on EE requires credentials. Set task-level `auth` or instance-level `kestra.tasks.sdk.authentication.*`. Without credentials, a missing namespace is not created and files remain invisible in the UI. On OSS, namespace creation is not available; files still sync to storage.

`TenantSync` and `NamespaceSync` both support:
- `sourceOfTruth` (`GIT` or `KESTRA`) to define the update strategy.
- `sourceOfTruthOverrides` to override the sync direction per resource kind. In OSS, exposes `flows` and `namespaceFiles`. In Enterprise Edition, `NamespaceSync` also exposes `apps`, `unitTests`, and `reusableInputs`; `TenantSync` additionally exposes `blueprints` and `dashboards` (which have no namespace and can only be synced at the tenant level). Any field left unset falls back to `sourceOfTruth`.
- `whenMissingInSource` with options `DELETE`, `KEEP`, or `FAIL` to control how missing objects should be handled.
- An **opinionated folder structure** for flows, apps, dashboards, tests, and files with one folder per namespace (see [Git directory structure](#git-directory-structure) below).
- `protectedNamespaces` to ensure your Kestra objects from critical namespaces (such as `system`) are not accidentally deleted, regardless of which direction `sourceOfTruth` is set.
- Validation rules requiring explicit Git `branch` and optional `gitDirectory`.
- Options like `dryRun` and `onInvalidSyntax` for safe rollouts and error handling.

### Mixed source of truth

Use `sourceOfTruthOverrides` when flows and namespace files have different owners. A common pattern is to treat Kestra as the source of truth for flows (authored in the UI) while treating Git as the source of truth for namespace files (code checked into the repo):

```yaml
tasks:
  - id: sync
    type: io.kestra.plugin.git.NamespaceSync
    namespace: company.team
    sourceOfTruth: KESTRA          # flows: Kestra -> Git
    sourceOfTruthOverrides:
      namespaceFiles: GIT          # namespace files: Git -> Kestra
    whenMissingInSource: KEEP
    url: https://github.com/org/repo
    branch: main
```

`whenMissingInSource` is a single global setting, but "missing in source" means different things depending on which direction each kind syncs:

| Resource kind | Source of truth | `KEEP` holds... |
|---|---|---|
| Namespace files | Git | Files in Kestra that are absent from Git |
| Flows | Kestra | Flows in Git that are absent from Kestra |

`protectedNamespaces` still guards every deletion regardless of direction.

Example usage of the `TenantSync` task:

```yaml
id: tenant_git_sync
namespace: company.ops

tasks:
  - id: tenant
    type: io.kestra.plugin.git.TenantSync
    sourceOfTruth: KESTRA
    whenMissingInSource: DELETE
    url: https://github.com/org/repo
    branch: main
    protectedNamespaces:
      - system
    kestraUrl: http://localhost:8080
    auth:
      username: admin@kestra.io
      password: "{{ secret('KESTRA_PASSWORD') }}"
```

Example usage of the `NamespaceSync` task:

```yaml
id: namespace_git_sync
namespace: company.ops

tasks:
  - id: namespace
    type: io.kestra.plugin.git.NamespaceSync
    namespace: company.team
    sourceOfTruth: GIT
    whenMissingInSource: KEEP
    url: https://github.com/org/repo
    branch: main
    protectedNamespaces:
      - system
```

### Git directory structure

Both `TenantSync` and `NamespaceSync` expect a specific folder structure inside your Git repository. The optional `gitDirectory` property sets a base folder within the repo; if omitted the repo root is used. Under that base, Kestra uses a fixed layout organized by namespace and resource type:

| Resource type | Path in Git |
| --- | --- |
| Flows | `<namespace>/flows/<flowId>.yaml` |
| Namespace files | `<namespace>/files/<path>` |
| Apps (EE only) | `<namespace>/apps/<appId>.yaml` |
| Unit tests (EE only) | `<namespace>/tests/<testId>.yaml` |
| Reusable input sets (EE only) | `<namespace>/reusable-inputs/<id>.yaml` |
| Dashboards (EE only) | `_global/dashboards/<dashboardId>.yaml` |
| Custom blueprints (EE only) | `_global/blueprints/<blueprintId>.yaml` |

| `gitDirectory` | Namespace | Expected Git path |
| --- | --- | --- |
| (not set) | `company` | `company/flows/my-flow.yaml` |
| `monorepo` | `company.ops` | `monorepo/company.ops/flows/flow.yaml` |
| `projectA` | `company.team` | `projectA/company.team/flows/flow.yaml` |

A dotted namespace such as `company.team` maps to a folder **literally named `company.team`** in Git — not to a nested `company/team` path.

#### How resource identity works

**The filename stem is the resource ID.** For flows, unit tests, reusable input sets, and dashboards the part of the filename before `.yaml` is used as the object's ID during sync — not the `id` field written inside the YAML. Apps and custom blueprints are exceptions. `TenantSync` identifies an app by the `namespace` and `id` written inside the YAML, so the filename does not affect matching. Blueprint sync reads the `id` field from the YAML content and falls back to the filename stem only when the field is absent. Namespace files use their full relative path under `<namespace>/files/` as the file path identity.

This has an important consequence: **the filename must match the `id` inside the YAML**. When Kestra pushes objects from the UI to Git (for example with `sourceOfTruth: KESTRA`), it generates filenames from the object's ID automatically. If you later rename a file in Git, the sync treats the old filename as a deleted object and the new filename as a new object. When it tries to create the new object, Kestra rejects it because a resource with that ID already exists in the instance — resulting in an error like:

```
Invalid entity: Flow already exists for id 'solutions_ai_search_annual_report'
```

To avoid this error, keep filenames in sync with the `id` field inside each YAML. If you need to rename a file, also update the `id` inside the YAML at the same time.

#### Handling mismatched filenames with `onInvalidSyntax`

If you encounter files whose names do not match the expected ID (for example after a manual rename), you can control how the sync reacts using the `onInvalidSyntax` property:

| Value | Behavior |
| --- | --- |
| `FAIL` (default) | Throws an exception and stops the sync |
| `WARN` | Logs a warning and continues |
| `SKIP` | Logs an info message and continues |

Use `WARN` or `SKIP` as a short-term workaround while you correct the naming in Git:

```yaml
tasks:
  - id: sync
    type: io.kestra.plugin.git.TenantSync
    sourceOfTruth: GIT
    onInvalidSyntax: WARN
    # ... other properties
```

## Git PushBlueprints and SyncBlueprints

These tasks are available in Enterprise Edition and Cloud only.

[PushBlueprints](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.pushblueprints) and [SyncBlueprints](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.syncblueprints) bring Git version control to custom blueprints, following the same push/sync pattern as flows and namespace files. Because blueprints are tenant-scoped rather than namespace-scoped, both tasks operate across all blueprints in the tenant regardless of the flow's own namespace.

**`PushBlueprints`** commits all custom blueprints from Kestra to a Git repository. Blueprints are stored under `_blueprints/` by default, with one YAML file per blueprint:

```yaml
id: push_blueprints
namespace: company.ops
tasks:
  - id: commit_and_push
    type: io.kestra.plugin.ee.git.PushBlueprints
    url: https://github.com/kestra-io/scripts
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    branch: main
    commitMessage: "push blueprints from {{ flow.namespace ~ '.' ~ flow.id }}"
```

**`SyncBlueprints`** treats Git as the source of truth and applies blueprint changes from Git into Kestra. Set `delete: true` to remove blueprints present in Kestra but absent in Git — this is destructive, so use `dryRun: true` first to preview changes:

```yaml
id: sync_blueprints_from_git
namespace: company.ops
tasks:
  - id: git
    type: io.kestra.plugin.ee.git.SyncBlueprints
    delete: true
    url: https://github.com/kestra-io/blueprints
    branch: main
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    dryRun: true
triggers:
  - id: every_full_hour
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 * * * *"
```

## Git SyncApps and SyncUnitTests

These tasks are available in Enterprise Edition and Cloud only.

[SyncApps](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.syncapps) and [SyncUnitTests](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.syncunittests) treat Git as the source of truth for apps and unit tests, following the same sync pattern as flows and namespace files.

Both tasks accept an optional `namespace` property. When set, only apps or unit tests in that namespace and its child namespaces are synced, and with `delete: true` only those resources are eligible for deletion. When left empty, the task operates across all apps or unit tests in the tenant, which is the default. Set `namespace` to keep one-repo-per-namespace setups safe to run with `delete: true` without touching resources owned by other namespaces.

```yaml
id: sync_apps_from_git
namespace: company.ops
tasks:
  - id: git
    type: io.kestra.plugin.ee.git.SyncApps
    namespace: company.team
    delete: true
    url: https://github.com/my-org/company-team
    branch: main
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    dryRun: true
triggers:
  - id: every_full_hour
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 * * * *"
```

Dashboards are not attached to a namespace, so [SyncDashboards](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.syncdashboards) has no namespace scoping and operates across all dashboards in the tenant.

## Git SyncReusableInputs and PushReusableInputs

These tasks are available in Enterprise Edition and Cloud only.

<!-- TODO(runtime test): verified from plugin-ee-git#207 source (SyncReusableInputs, PushReusableInputs, NamespaceSync, TenantSync); test once the plugin-ee-git release after v2.5.7 is out, then remove this marker. -->
[SyncReusableInputs](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.syncreusableinputs) and [PushReusableInputs](/plugins/plugin-ee-git/io.kestra.plugin.ee.git.pushreusableinputs) sync the [reusable input sets](../../05.workflow-components/22.reusable-inputs/index.md) of one namespace with Git, so you can promote them with the flows that reference them. Both tasks require `namespace` and read or write one `<id>.yaml` file per set under `gitDirectory`, which defaults to `_reusable_inputs`. Sets inherited from a parent namespace are skipped.

```yaml
id: sync_reusable_inputs
namespace: company.ops
tasks:
  - id: git
    type: io.kestra.plugin.ee.git.SyncReusableInputs
    namespace: company.team
    url: https://github.com/my-org/company-team
    branch: main
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    auth:
      apiToken: "{{ secret('KESTRA_API_TOKEN') }}"
    dryRun: true
```

:::alert{type="warning"}
Kestra doesn't check whether flows still use a set before deleting it. When a sync deletes a set, with `delete: true` or with `whenMissingInSource: DELETE` on `NamespaceSync` or `TenantSync`, flows that reference it fail on their next save or execution. Review the `dryRun` diff first.
:::
