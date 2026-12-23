---
title: "Playground in Kestra UI: Build Flows Task by Task"
h1: Experiment and Debug Workflows with Kestra Playground
description: Experiment in the Kestra Playground. Build and test tasks iteratively in the UI to debug and refine workflows without full execution.
sidebarTitle: Playground
icon: /src/contents/docs/icons/ui.svg
editions: ["OSS", "EE"]
---

Playground mode supports iterative flow development by running tasks individually rather than executing the full workflow.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/p7UXd66GI1M?si=1Dzc6cjghO8BGAhh" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

**Playground mode** lets you build workflows iteratively, one task at a time. This feature is especially useful when building data processing flows, where you typically start with a task extracting data, and you need to inspect the output before knowing what kind of transformation might be required. Then, you can work on that transformation task without rerunning the extraction task.

If you've ever worked with a [Jupyter](https://jupyter.org/) notebook, you might be familiar with this pattern: you run the first cell to extract data, then you run the second cell to transform that data, and you can rerun the second cell multiple times to test different transformations without having to rerun the first cell again. Kestra's Playground mode allows you to do the same within your flows.

## Running tasks in Playground mode

Turn on the **Playground** switch in the flow editor header. Then hover over a task in **Flow Code** and click **Run task**, or click the **Play** icon on a task in the **No Code** or **Topology** view. This runs the flow up to and including that task, reusing the outputs of the tasks before it from your previous run, so only the selected task re-executes. To also run every task after it, open the menu next to **Run task** and choose **Run task & downstream**. In Playground mode, the header **Execute** button becomes **Run All Tasks**, which runs every task from the start.

The run history in the Playground panel lists the runs you started since you opened the flow in the editor, so you can go back to the outputs of an earlier run. The list is cleared when you leave the editor, and **Clear history** empties it. Playground runs don't appear in the **Executions** list, so they aren't confused with production executions.

If there is no earlier run to reuse, running a task starts the flow from the beginning and stops after that task.

### When reused results are reset

Playground reuses earlier task outputs as long as nothing that affects them has changed. It starts a fresh run when you change:

- a task before the one you run
- the flow `inputs`
- the flow `labels`
- the flow `variables`

Playground only tracks the flow definition. Reused results can still be out of date after a change to namespace files, KV store entries, [secrets](../../06.concepts/04.secret/index.md), or an external system a task reads from. Use **Run All Tasks** to start a fresh run when you change any of these.

To see Playground in action, check out the demo below.

<div style="position: relative; padding-bottom: calc(54.828% + 41px); height: 0px; width: 100%;"><iframe src="https://demo.arcade.software/6ndSRG2Yeak23aKuwosz?embed&embed_mobile=tab&embed_desktop=inline&show_copy_link=true" title="playground_data_pipeline | Kestra EE" frameborder="0" loading="lazy" webkitallowfullscreen mozallowfullscreen allowfullscreen allow="clipboard-write; autoplay" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; color-scheme: light;" ></iframe></div>

```yaml
id: playground_data_pipeline
namespace: company.team
description: |
  A step-by-step data pipeline designed for the Playground feature.
  Run each task individually to inspect outputs before proceeding to the next stage.
labels:
  team: engineering
  type: demo

tasks:
  - id: fetch_products
    type: io.kestra.plugin.core.http.Request
    uri: https://jsonplaceholder.typicode.com/todos?_limit=10
    method: GET

  - id: extract_titles
    type: io.kestra.plugin.core.output.OutputValues
    values:
      titles: "{{ outputs.fetch_products.body | jq('map(select(.completed == false)) | map(.title)') | first }}"

  - id: count_pending
    type: io.kestra.plugin.core.output.OutputValues
    values:
      count: "{{ outputs.fetch_products.body | jq('[.[] | select(.completed == false)] | length') | first }}"

  - id: build_report
    type: io.kestra.plugin.core.log.Log
    message: "Pending tasks: {{ outputs.count_pending.values.count }} | First item: {{ outputs.extract_titles.values.titles | jq('.[0]') | first }}"
```
