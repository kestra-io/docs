---
title: Manage dbt Projects with Kestra's Code Editor
h1: Clone, Edit, Test, and Push dbt Models from Kestra
icon: /src/contents/docs/icons/tutorial.svg
stage: Getting Started
topics:
  - Integrations
version: ">= 0.18.0"
description: Clone dbt projects from Git, edit models in Kestra's Code Editor, run tests, and push changes back to Git for seamless dbt project management.
---

Edit dbt code from Kestra's Code Editor

Kestra's built-in Code Editor allows you to manage dbt projects by cloning the Git repository with the dbt code and uploading it to your Kestra namespace. You can make changes to the dbt models directly from the Kestra UI, test them as part of an end-to-end workflow, and push the changes to the desired Git branch when you are ready. To schedule and run dbt Core in production, see [Orchestrate dbt Core with Kestra](/orchestration/dbt-core).

## Run a project straight from Git

To run the latest version of a dbt project without storing it in Kestra, clone the repository in a `WorkingDirectory` and run dbt on the cloned files:

```yaml
id: dbt_duckdb
namespace: company.datateam.dbt

tasks:
  - id: dbt
    type: io.kestra.plugin.core.flow.WorkingDirectory
    tasks:
      - id: clone_repository
        type: io.kestra.plugin.git.Clone
        url: https://github.com/kestra-io/dbt-example
        branch: main

      - id: dbt_build
        type: io.kestra.plugin.dbt.cli.DbtCLI
        taskRunner:
          type: io.kestra.plugin.scripts.runner.docker.Docker
        containerImage: ghcr.io/kestra-io/dbt-duckdb:latest
        commands:
          - dbt deps
          - dbt build
        profiles: |
          my_dbt_project:
            outputs:
              dev:
                type: duckdb
                path: ":memory:"
            target: dev
```

The `Clone` and `DbtCLI` tasks share the working directory, so dbt runs on the files that were just cloned. To edit the project from Kestra instead, store it as namespace files, as shown in the next section.

## Clone a dbt project from Git

This flow pulls a dbt project from Git and uploads it to Kestra as Namespace Files:

```yaml
id: upload_dbt_project
namespace: company.datateam.dbt

tasks:
  - id: wdir
    type: io.kestra.plugin.core.flow.WorkingDirectory
    tasks:
      - id: git_clone
        type: io.kestra.plugin.git.Clone
        url: https://github.com/kestra-io/dbt-example
        branch: master

      - id: upload
        type: io.kestra.plugin.core.namespace.UploadFiles
        namespace: "{{ flow.namespace }}"
        files:
          - "glob:**/dbt/**"
```

You can use this flow as an initial setup:
1. Add this flow within Kestra UI
2. Save it
3. Execute that flow
4. Click on the `Files` sidebar in the code editor to view the uploaded dbt files.

![dbt-code-editor](./dbt-code-editor.png)

## Run dbt CLI commands

Create a flow that runs dbt CLI commands:

```yaml
id: dbt_build
namespace: company.datateam.dbt

inputs:
  - id: dbt_command
    type: SELECT
    allowCustomValue: true
    defaults: dbt build --project-dir dbt --profiles-dir dbt --no-partial-parse
    values:
      - dbt build --project-dir dbt --profiles-dir dbt --no-partial-parse
      - dbt build --project-dir dbt --profiles-dir dbt --no-partial-parse --select +state:modified+ --defer --state .kestra-state

tasks:
  - id: dbt
    type: io.kestra.plugin.dbt.cli.DbtCLI
    namespaceFiles:
      enabled: true
    containerImage: ghcr.io/kestra-io/dbt-duckdb:latest
    projectDir: dbt
    commands:
      - "{{ inputs.dbt_command }}"
    loadManifest:
      key: manifest.json
      namespace: "{{ flow.namespace }}"
    storeManifest:
      key: manifest.json
      namespace: "{{ flow.namespace }}"
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
```

The `namespaceFiles` property lets you run dbt commands on the files uploaded to the namespace. This allows you to test the dbt models without having to build the entire project every time.

Between runs, `storeManifest` saves `target/manifest.json` to the KV Store after a successful run, and `loadManifest` writes it to `.kestra-state/manifest.json` in the project directory before the next run. Pass `--state .kestra-state` so that dbt state selection, such as `--select state:modified+`, compares against the last successful run. A failed run doesn't replace the stored manifest, so its models are selected again next time.

The `.kestra-state` directory requires plugin-dbt 2.7.0 or later. With an earlier version, `loadManifest` writes the manifest only to `target/manifest.json`, so pass `--state ./target --target-path ./dev` instead. `--target-path ./dev` keeps dbt from overwriting the loaded manifest.

To also rebuild models whose sources have new data, run `dbt source freshness`, save its `target/sources.json` with `storeSources`, load it with `loadSources`, and add `source_status:fresher+` to the selection. The selector fails until a `sources.json` has been stored, so run the plain build command first. The [DbtCLI task](/plugins/plugin-dbt/dbt-cli/io.kestra.plugin.dbt.cli.dbtcli) has a complete example.

Execute the flow using the default value for the `dbt_command` input.

## Edit dbt files

You can now open the dbt files in the Code Editor and make changes as needed. For example, add a new model `my_third_dbt_model.sql`:

```sql
select *
from {{ ref('my_first_dbt_model') }}
where id = 2
```

![dbt-code-editor](./dbt-code-editor-2.png)

Run the flow with the second value of the `dbt_command` input: dbt builds the new model and the model it depends on, `my_first_dbt_model`, and skips `my_second_dbt_model`, so you can test the change without rebuilding the whole project. The `+` before `state:modified+` selects those parent models. The example project needs it because its profile uses an in-memory DuckDB database, which is empty at the start of each run. With a warehouse that keeps its tables between runs, `--select state:modified+ --defer` is enough: `--defer` resolves references to unchanged models to the tables built by the previous run.

## Push changes to Git

Once you are satisfied with the changes, you can push them to the same Git repository to your desired Git branch using the [PushNamespaceFiles](../pushnamespacefiles/index.md).

```yaml
id: push_dbt_to_git
namespace: company.datateam.dbt

inputs:
  - id: commit_message
    type: STRING
    defaults: "Changes to dbt from Kestra"

tasks:
  - id: commit_and_push
    type: io.kestra.plugin.git.PushNamespaceFiles
    namespace: "{{ flow.namespace }}"
    username: git_username
    password: "{{ secret('GITHUB_ACCESS_TOKEN') }}"
    url: https://github.com/git_username/scripts
    branch: dev
    gitDirectory: dbt
    commitMessage: "{{ inputs.commit_message }}"
```

Adjust the `url`, `branch`, and `gitDirectory` properties to match your dbt Git repository structure. If the branch does not exist, it will be created. If you want to test this step more incrementally, you can set the `dryRun` property to `true` to validate the changes before committing them to Git.
