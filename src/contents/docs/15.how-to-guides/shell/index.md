---
title: Run Shell Scripts Inside Your Flows
h1: Execute Bash and Shell Commands in Kestra Workflows
description: Run Bash and shell scripts in Kestra workflows. Execute multi-step commands, chain scripts with pipes, and handle errors in automated shell tasks.
icon: /src/contents/docs/icons/bash.svg
stage: Getting Started
topics:
  - Scripting
---

Run shell scripts and commands in your flows, and send their outputs and metrics back to Kestra.

Write the shell code inline in the task, or run a `.sh` file.

## Scripts

To run several commands together as a small script, use the [`Script`](/plugins/plugin-script-shell/io.kestra.plugin.scripts.shell.script) task. This example calls the Docker Hub API and extracts the number of pulls with `jq`:

```yaml
id: shell_script
namespace: company.team
description: This flow runs the shell script.

tasks:
  - id: shell_script_task
    type: io.kestra.plugin.scripts.shell.Script
    containerImage: badouralix/curl-jq
    script: |
      # invoke a GET call on an API and extract information from the JSON response
      downloads=$(curl https://hub.docker.com/v2/repositories/kestra/kestra/ | jq -r '.pull_count')
      echo "Downloads: ${downloads}"
```

For all properties, see the [`Script` task reference](/plugins/plugin-script-shell/io.kestra.plugin.scripts.shell.script).

## Commands

The [`Commands`](/plugins/plugin-script-shell/io.kestra.plugin.scripts.shell.commands) task runs a list of shell commands. This example downloads a CSV file and prints it:

```yaml
id: shell_commands
namespace: company.team
description: This flow runs the shell commands.

tasks:
  - id: http_download
    type: io.kestra.plugin.core.http.Download
    uri: https://huggingface.co/datasets/kestra/datasets/raw/main/csv/orders.csv

  - id: shell_commands_task
    type: io.kestra.plugin.scripts.shell.Commands
    commands:
      - echo "The current execution is {{ execution.id }}"
      - cat {{ outputs.http_download.uri }}
```

Writing the expression straight into the command is safe here because Kestra generates the file path. To pass inputs or other values you don't control, see [Pass values safely to commands](#pass-values-safely-to-commands).

You can also store a script in a `.sh` file and run it as a command. For example, a `hello.sh` [namespace file](../../06.concepts/02.namespace-files/index.md) contains:

```bash
echo "Hi there! This is an example of executing a Shell script file."
sleep 2
echo "I am back from sleep"
```

To run it, call the script in a `Commands` task. Set `namespaceFiles.enabled` to `true` so the task can access the file:

```yaml
id: shell_invoke_file
namespace: company.team
description: This flow runs the shell script file.

tasks:
  - id: shell_invoke_file_task
    type: io.kestra.plugin.scripts.shell.Commands
    namespaceFiles:
      enabled: true
    commands:
      - sh hello.sh
```

For all properties, see the [`Commands` task reference](/plugins/plugin-script-shell/io.kestra.plugin.scripts.shell.commands).

## Pass values safely to commands

Kestra renders [expressions](../../expressions/index.mdx) into the command text before the shell runs it. If you write a value straight into a command, such as `echo "{{ inputs.text }}"`, the shell parses the value as code. Quotes in the value break the command, `$VAR` expands, and backticks and `$(...)` run commands. The task can still end in `SUCCESS`.

With the input ``it's "quoted" $HOME & `id` {x}``, `echo "{{ inputs.text }}"` prints:

```text
it's quoted /root & uid=0(root) gid=0(root) groups=0(root) {x}
```

The shell removed the double quotes, replaced `$HOME`, and ran `id`. Use one of the following patterns instead:

1. **Pass the value in an environment variable.** Set it in `env` and reference it as `"$NAME"`, with double quotes, in the command. The shell expands the variable but never parses its content. Use this by default.
2. **Escape the value with [`escapeChar('shell')`](../../expressions/03.filters/03.strings/index.mdx#escapechar)** when the value must be part of the command text. Wrap the result in single quotes: the filter escapes single quotes only, so it is safe only inside them.
3. **Pass JSON in an environment variable or a file.** Convert it with [`toJson`](../../expressions/03.filters/01.json/index.mdx#tojson), then read it from `"$NAME"` or pass the file to your tool. Don't write JSON directly into a command.

```yaml
id: pass_values_safely
namespace: company.team

inputs:
  - id: text
    type: STRING
  - id: payload
    type: JSON

tasks:
  - id: env_var
    type: io.kestra.plugin.scripts.shell.Commands
    env:
      TEXT: "{{ inputs.text }}"
    commands:
      - printf '%s\n' "$TEXT"

  - id: inline
    type: io.kestra.plugin.scripts.shell.Commands
    commands:
      - printf '%s\n' '{{ inputs.text | escapeChar("shell") }}'

  - id: json_env_var
    type: io.kestra.plugin.scripts.shell.Commands
    containerImage: badouralix/curl-jq
    env:
      PAYLOAD: "{{ inputs.payload | toJson }}"
    commands:
      - printf '%s' "$PAYLOAD" | jq .

  - id: json_file
    type: io.kestra.plugin.scripts.shell.Commands
    containerImage: badouralix/curl-jq
    inputFiles:
      payload.json: "{{ inputs.payload | toJson }}"
    commands:
      - jq . payload.json
```

With the same input, the `env_var` and `inline` tasks both print ``it's "quoted" $HOME & `id` {x}`` unchanged. The `json_env_var` and `json_file` tasks use an image that includes `jq`, because the default `ubuntu` image doesn't. The same patterns apply to the `Script` task.

## Handle outputs

To pass a value or a file from your shell code to other tasks, send it as an [output](../../05.workflow-components/06.outputs/index.md).

### Output variables

To send output variables, print JSON wrapped in `::{}::`:

```yaml
id: shell_outputs
namespace: company.team
description: This flow runs the shell command, and outputs the variable.

tasks:
  - id: shell_outputs_task
    type: io.kestra.plugin.scripts.shell.Commands
    commands:
      - echo '::{"outputs":{"test":"value","int":2,"bool":true,"float":3.65}}::'
```

The variables appear in the execution's **Outputs** tab:

![The Outputs tab of the execution, listing vars.test, vars.bool, vars.float, and vars.int from shell_outputs_task, along with its exitCode](./outputs.png)

Reference the variables in another task with `outputs.<task_id>.vars`:

```yaml
id: shell_outputs_usage
namespace: company.team
description: This flow runs the shell command, and outputs the variable.

tasks:
  - id: shell_outputs_task
    type: io.kestra.plugin.scripts.shell.Commands
    commands:
      - echo '::{"outputs":{"test":"value","int":2,"bool":true,"float":3.65}}::'

  - id: log_vars
    type: io.kestra.plugin.core.log.Log
    message: '{{ outputs.shell_outputs_task.vars.test }}'
```

This works the same way in the `Script` task.

### Output files

To send a file, write it in your shell code and list it in the task's `outputFiles` property. For the patterns that `outputFiles` accepts, see [Script outputs and metrics](../../16.scripts/06.outputs-metrics/index.md).

This example writes `output.txt` with the text `Hello world`. The next task references the file with `outputs.<task_id>.outputFiles['<filename>']` and reads its content with the `read()` function:

```yaml
id: shell_output_file
namespace: company.team
description: This flow runs the shell command to output a file.

tasks:
  - id: shell_outputs_task
    type: io.kestra.plugin.scripts.shell.Commands
    outputFiles:
      - output.txt
    commands:
      - echo 'Hello world' > output.txt

  - id: log_output
    type: io.kestra.plugin.core.log.Log
    message: "{{ read(outputs.shell_outputs_task.outputFiles['output.txt']) }}"
```

This works the same way in the `Script` task.

## Send metrics

[Metrics](../../16.scripts/06.outputs-metrics/index.md#outputs-and-metrics-in-script-and-commands-tasks) use the same `::{}::` pattern as outputs. This example sends a counter and a timer:

```yaml
id: shell_metrics
namespace: company.team
description: This flow runs the shell command, and puts out the metrics.

tasks:
  - id: shell_outputs_task
    type: io.kestra.plugin.scripts.shell.Commands
    commands:
      - echo 'There are 20 products in the cart'
      - echo '::{"outputs":{"productCount":20}}::'
      - echo '::{"metrics":[{"name":"productCount","type":"counter","value":20}]}::'
      - echo '::{"metrics":[{"name":"purchaseTime","type":"timer","value":32.44}]}::'
```

Both metrics appear in the execution's **Metrics** tab:

![The Metrics tab of the execution, listing the productCount counter with the value 20 and the purchaseTime timer with the value 32.44s](./metrics.png)

## Automate shell with triggers

To poll with shell code, use the `ScriptTrigger` or `CommandsTrigger` trigger. Both run shell code on an interval and start an execution only when the `exitCondition` matches.

Use `ScriptTrigger` for inline shell code:

```yaml
id: script_trigger
namespace: company.team

triggers:
  - id: script_failure
    type: io.kestra.plugin.scripts.shell.ScriptTrigger
    interval: PT10S
    exitCondition: "exit 1"
    edge: true
    containerImage: ubuntu
    script: |
      cat /path/that/does/not/exist

tasks:
  - id: log
    type: io.kestra.plugin.core.log.Log
    message: "Triggered with exitCode={{ trigger.exitCode }} (condition={{ trigger.condition }})"
```

Use `CommandsTrigger` to run a list of commands instead:

```yaml
id: commands_trigger
namespace: company.team

triggers:
  - id: commands_failure
    type: io.kestra.plugin.scripts.shell.CommandsTrigger
    interval: PT10S
    exitCondition: "exit 1"
    edge: true
    containerImage: ubuntu
    commands:
      - cat /path/that/does/not/exist

tasks:
  - id: log
    type: io.kestra.plugin.core.log.Log
    message: "Triggered with exitCode={{ trigger.exitCode }} (condition={{ trigger.condition }})"
```

Both triggers support:

- `interval` to control how often the script or commands run
- `exitCondition` to match an exit code such as `exit 1`, or a regex or substring matched against emitted vars and failure logs
- `edge` to emit only on a transition from not matching to matching
