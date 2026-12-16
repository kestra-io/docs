---
title: Run JavaScript Inside Your Flows
h1: Execute JavaScript Scripts in Kestra Workflows
description: Run JavaScript and Node.js scripts in Kestra. Install npm packages at runtime and pass outputs between tasks using inputs and variables.
icon: /src/contents/docs/icons/nodejs.svg
stage: Getting Started
topics:
  - Scripting
---

Run Node.js code directly in your flows and generate outputs.

You can execute NodeJS code in a flow by either writing your NodeJS inline or by executing a `.js` file. You can also get outputs and metrics from your NodeJS code too.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/nACf-2mnonk?si=OzJP7gtN-AbGrkr_" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

In this example, the flow will install the required npm packages, make an API request to fetch data and use the NodeJS Kestra Library to generate outputs and metrics using this data.


## Scripts

If you want to write a short amount of NodeJS code to perform a task, you can use the [io.kestra.plugin.scripts.node.Script](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.script) type to write it directly inside your flow. This allows you to keep everything in one place.

```yaml
id: js_scripts
namespace: company.team

description: This flow will install the npm package in a Docker container, and use kestra's NodeJS Script task to run the script.

tasks:
  - id: run_nodejs_script
    type: io.kestra.plugin.scripts.node.Script
    beforeCommands:
      - npm install requestify
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: node:slim
    script: |
      const requestify = require('requestify');

      function GetDockerImageDownloads(imageName){
        // Queries the Docker Hub API to get the number of downloads for a specific Docker image.
        var url = `https://hub.docker.com/v2/repositories/${imageName}/`
        console.log(url)
        requestify.get(url)
          .then(function(response) {
            result = JSON.parse(response.body);
            console.log(result['pull_count']);
            return result['pull_count'];
          })
          .catch(function(error) {
            console.log(error);
          })
      }

      GetDockerImageDownloads("kestra/kestra")
```

You can read more about the Scripts type in the [Plugin documentation](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.script)

## Commands

If you would prefer to put your NodeJS code in a `.js` file (e.g. your code is much longer or spread across multiple files), you can run the previous example using the [io.kestra.plugin.scripts.node.Commands](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.commands) type:

```yaml
id: js_commands
namespace: company.team

description: This flow will install the npm package in a Docker container, and use kestra's NodeJS Commands task to run the script.

tasks:
  - id: run_nodejs_commands
    type: io.kestra.plugin.scripts.node.Commands
    namespaceFiles:
      enabled: true
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: node:slim
    beforeCommands:
      - npm install requestify
    commands:
      - node docker_image_downloads.js
```

You'll need to add your JavaScript code using the Editor or [sync it using Git](../../version-control-cicd/04.git/index.md) so Kestra can see it. You'll also need to set the `enabled` flag for the `namespaceFiles` property to `true` so Kestra can access the file.

You can read more about the Commands type in the [Plugin documentation](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.commands).

## Handling Outputs

If you want to get a variable or file from your JavaScript code, you can use an [output](../../05.workflow-components/06.outputs/index.md).

To pass your variables to Kestra, install the [`@kestra-io/libs` npm package](https://npm.io/package/@kestra-io/libs).

```bash
npm install @kestra-io/libs
```

### Variable Output

You'll need to use the `Kestra` class to pass your variables to Kestra as outputs. Using the `outputs` method, you can pass a dictionary of variables where the `key` is the name of the output you'll reference in Kestra.

Using the same example as above, we can pass the number of downloads as an output.

```javascript
const requestify = require('requestify');
const Kestra = require('@kestra-io/libs');

function GetDockerImageDownloads(imageName){
  // Queries the Docker Hub API to get the number of downloads for a specific Docker image.
  var url = `https://hub.docker.com/v2/repositories/${imageName}/`
  console.log(url)
  requestify.get(url)
    .then(function(response) {
      result = JSON.parse(response.body);
      Kestra.outputs({"pull_count": result['pull_count']})
      return result['pull_count'];
    })
    .catch(function(error) {
      console.log(error);
    })
}

GetDockerImageDownloads("kestra/kestra")
```

Once your NodeJS file has executed, you'll be able to access the outputs in later tasks as seen below:

```yaml
id: outputs_nodejs
namespace: company.team

description: This flow will install the npm package in a Docker container, and use kestra's NodeJS Commands task to run the script.

tasks:
  - id: run_nodejs_commands
    type: io.kestra.plugin.scripts.node.Commands
    namespaceFiles:
      enabled: true
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: node:slim
    beforeCommands:
      - npm install requestify
      - npm install @kestra-io/libs
    commands:
      - node outputs_nodejs.js

  - id: log_downloads
    type: io.kestra.plugin.core.log.Log
    message: "Number of downloads: {{ outputs.run_nodejs_commands.vars.pull_count }}"
```

_This example works for both [io.kestra.plugin.scripts.node.Script](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.script) and [io.kestra.plugin.scripts.node.Commands](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.commands)._

### File Output

Inside of your JavaScript code, write a file to the system. You'll need to add `outputFiles` property to your flow and list the file you're trying to access. In this case, we want to access `downloads.txt`. More information on the formats you can use for this property can be found in [Script Output Metrics](../../16.scripts/06.outputs-metrics/index.md).

The example below write a `.txt` file containing the number of downloads, similar the output we used earlier. We can then read the content of the file using the syntax `{{ outputs.{task_id}.outputFiles['{filename}'] }}`

```yaml
id: js_outputs_files_scripts
namespace: company.team

description: This flow will install the npm package in a Docker container, and use kestra's NodeJS library to generate outputs (number of downloads of the Kestra Docker image).

tasks:
  - id: nodejs_outputs
    type: io.kestra.plugin.scripts.node.Script
    beforeCommands:
      - npm install requestify
    taskRunner:
      type: io.kestra.plugin.scripts.runner.docker.Docker
    containerImage: node:slim
    outputFiles:
      - downloads.txt
    script: |
      const requestify = require('requestify');
      const fs = require('fs');

      function GetDockerImageDownloads(imageName){
        // Queries the Docker Hub API to get the number of downloads for a specific Docker image.
        var url = `https://hub.docker.com/v2/repositories/${imageName}/`
        console.log(url)
        requestify.get(url)
          .then(function(response) {
            result = JSON.parse(response.body);
            fs.writeFile("downloads.txt", result['pull_count'].toString(), (err) => {
              if (err) throw err;
            })
            return result['pull_count'];
          })
          .catch(function(error) {
            console.log(error);
          })
      }

      GetDockerImageDownloads("kestra/kestra");
```

We can also preview our file directly in the **Input/Output** tab.

![outputs](./outputs.png)

_This example works for both [io.kestra.plugin.scripts.node.Script](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.script) and [io.kestra.plugin.scripts.node.Commands](/plugins/plugin-script-node/io.kestra.plugin.scripts.node.commands)._

## Handling Metrics

You can also get [metrics](../../16.scripts/06.outputs-metrics/index.md#outputs-and-metrics-in-script-and-commands-tasks) from your NodeJS code. In this example, we can use the `Date` class to time the execution time of the function and then pass this to Kestra so it can be viewed in the Metrics tab. No flow changes are needed.

```javascript
const Kestra = require('@kestra-io/libs');
const requestify = require('requestify');

function GetDockerImageDownloads(imageName){
  // Queries the Docker Hub API to get the number of downloads for a specific Docker image.
  var url = `https://hub.docker.com/v2/repositories/${imageName}/`
  console.log(url)
  requestify.get(url)
    .then(function(response) {
      result = JSON.parse(response.body);
      Kestra.outputs({"pull_count": result['pull_count']})
      return result['pull_count'];
    })
    .catch(function(error) {
      console.log(error);
    })
}

start = new Date().getTime();
GetDockerImageDownloads("kestra/kestra")
end = new Date().getTime();
duration = (end - start) / 1000
Kestra.timer('duration', end - start);
```

Once this has executed, `duration` will be viewable under **Metrics**.
![metrics](./metrics.png)

## Automate JavaScript with triggers

You can also use JavaScript itself as polling logic by using `ScriptTrigger` or `CommandsTrigger`. These trigger types run Node.js code on an interval and start a flow execution only when the `exitCondition` matches.

Use `ScriptTrigger` for inline Node.js code:

```yaml
id: node_script_trigger
namespace: company.team

triggers:
  - id: script_failure
    type: io.kestra.plugin.scripts.node.ScriptTrigger
    interval: PT10S
    exitCondition: "exit 1"
    edge: true
    script: |
      throw new Error("boom");

tasks:
  - id: log
    type: io.kestra.plugin.core.log.Log
    message: "Triggered with exitCode={{ trigger.exitCode }} (condition={{ trigger.condition }})"
```

Use `CommandsTrigger` when you want to run Node.js commands instead:

```yaml
id: node_commands_trigger
namespace: company.team

triggers:
  - id: on_fail
    type: io.kestra.plugin.scripts.node.CommandsTrigger
    interval: PT5S
    exitCondition: "exit 1"
    edge: true
    commands:
      - node -e "throw new Error('boom')"

tasks:
  - id: log
    type: io.kestra.plugin.core.log.Log
    message: "Triggered with exitCode={{ trigger.exitCode }} (condition={{ trigger.condition }})"
```

These trigger types support:

- `interval` to control how often the script or commands run
- `exitCondition` to match an exit code such as `exit 1`, or a regex or substring matched against emitted vars and failure logs
- `edge` to emit only on a transition from not matching to matching

## Execute GraalVM Task

Kestra also supports GraalVM integration, allowing you to execute JavaScript code directly on the JVM, with the potential for performance improvements. There are currently two tasks:
- [Eval](/plugins/plugin-graalvm/js-graalvm/io.kestra.plugin.graalvm.js.eval)
- [FileTransform](/plugins/plugin-graalvm/js-graalvm/io.kestra.plugin.graalvm.js.filetransform)

In this example, the `Eval` task is used to manipulate data from a previous task. As GraalVM can polyfill from Java, we can use the `int()` function to convert the string into an integer. Additionally, using the `outputs` property simplifies the process of fetching variables from JavaScript and accessing them inside Kestra. It is useful if you want to manipulate data and pass the new format to another task.

```yaml
id: parse_json_data
namespace: company.team

tasks:
  - id: download
    type: io.kestra.plugin.core.http.Download
    uri: http://xkcd.com/info.0.json

  - id: graal
    type: io.kestra.plugin.graalvm.js.Eval
    outputs:
      - data
    script: |
      data = {{ read(outputs.download.uri) }}
      data["next_month"] = int(data["month"]) + 1
```
