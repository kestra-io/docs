---
title: "Replay Executions in Kestra: Rerun from Any Task"
h1: Re-run Any Workflow Execution from a Chosen Task
description: Replay Kestra workflow executions from any chosen task run. Re-trigger failed or incomplete executions without starting from scratch for faster recovery.
sidebarTitle: Replay
icon: /src/contents/docs/icons/dev.svg
---

Replay re-runs a workflow execution from any chosen task, skipping tasks that already completed successfully. Use it to recover from failures without reprocessing upstream tasks, or to iterate on a specific task without re-running the full flow.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/RvNc3gLXMEs?si=sBuEo3yPfJvi4K48" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

To replay from a specific task, open the **Gantt** or **Logs** tab of any execution and use the three-dot menu on the task run. You can also replay a single execution or bulk-replay from the **Executions** page, with the option to use the latest flow revision.

To replay all missed schedule intervals in a time window instead, see [Backfill](../../05.workflow-components/07.triggers/01.schedule-trigger/index.md#using-backfill).

## Example: fixing a failed task and replaying

Consider a flow that downloads a file and then validates its schema:

```yaml
id: replay_demo
namespace: company.team

tasks:
  - id: download
    type: io.kestra.plugin.core.http.Download
    uri: https://huggingface.co/datasets/kestra/datasets/raw/main/csv/orders.csv

  - id: validate
    type: io.kestra.plugin.core.execution.Assert
    errorMessage: "Schema validation failed — unexpected number of columns"
    conditions:
      - "{{ 8 >= 5 }}"

  - id: notify
    type: io.kestra.plugin.core.log.Log
    message: Validation passed, data is ready for processing.
```

Run the flow once with `8 == 5` as the condition. `download` succeeds, then `validate` fails because the assertion is always false.

Open the failed execution and go to the **Gantt** tab. Use the three-dot menu on `validate` to select **Fix with AI**, or correct the condition yourself: change `8 == 5` to `8 >= 5` and save as a new revision. Then select **Replay** from the same menu.

![Gantt tab of a failed execution showing the three-dot menu on validate with Fix with AI and Replay options](./replay-task.png)

In the confirmation dialog, select **Latest flow revision** to use the revision containing your fix.

![Replay execution dialog showing revision options: Original flow revision, Latest flow revision, and Specific flow revision](./latest-revision.png)

The `download` task is skipped; Kestra reuses its output from the original execution. Only `validate` and `notify` run again. The **Attempt 2/2** label on `validate` confirms this is the replayed run.

![Gantt view of the replayed execution showing download skipped, validate with Attempt 2/2 succeeding, and notify running](./task-count.png)

The **Overview** tab shows the attempt number, the revision used, a `system.replay: true` label marking this as a replay, and a `system.correlationId` label linking back to the original execution.

![Overview tab showing Execution is Replayed badge, system.replay: true label, 2 revisions, 2 attempts, and a link to the original execution](./replay-execution-overview.png)

## Replay on another flow revision

When you replay from a task run on the **Latest flow revision** or a **Specific flow revision**, Kestra reuses the stored results of the tasks before the one you replay from. The original revision produced those results, so Kestra first checks that the chosen revision would have produced the same results, and refuses the replay otherwise.

Compared with the revision the execution ran on, Kestra refuses the replay when:

- a task before the one you replay from changed, was renamed, was removed, or had a task inserted in front of it (Flowable tasks are compared recursively; Kestra ignores changes to `description`, `retry`, `timeout`, `workerSelector`, `allowFailure`, and `allowWarning`)
- an input was removed, changed type, or lost its default value.
- a variable was removed or changed.

You can still edit the task you replay from, any task after it, and any task that never ran. Replaying on the original revision, or replaying from the start without selecting a task run, needs no check because nothing is reused.

The replay dialog runs the check as soon as you pick a revision and shows the result before you confirm. When the check fails, the confirm button is disabled and the dialog shows the reason. Select **Replay from start instead** to keep the chosen revision and run every task again. Kestra keeps and links the original execution, as with any replay.

The API exposes the same check. `POST /api/v1/{tenant}/executions/{executionId}/actions/replay/validate` takes the `taskRunId` and `revision` query parameters and returns `200` when the replay is possible, or `409` with the reason when it is not.

### What the check cannot tell

Kestra compares flow definitions. A passing check does not make a replay on another revision deterministic, because the results of the tasks after the chosen one can still depend on things outside the flow:

- secrets, which Kestra reads on every call and which may have been rotated or expired
- file inputs and non-interactive inputs, which may have changed since the original run
- [Pebble](../../06.concepts/06.pebble/index.md) expressions that call external systems, which may return different values today

## Replay with modified inputs

When you replay from the start and the flow has inputs, the replay dialog lets you choose the inputs of the new execution:

- **Reuse original inputs** runs the replay with the inputs of the original execution.
- **Modify inputs** opens the input form, filled in with the original values. Change the values you need, then select **Replay**.

When you replay from a task run, the dialog doesn't offer **Modify inputs**, and the replay reuses the original inputs. If the original execution has no inputs, for example because the flow had none when it ran, the dialog opens the input form for every replay so that you can fill them in.

To script the same replay, open the **cURL command** tab of the input form. It shows the API call for the values in the form. The endpoint is `POST /api/v1/{tenant}/executions/{executionId}/actions/replay-with-inputs`. It takes the inputs as multipart form fields, as when you [execute a flow with inputs](../../05.workflow-components/03.execution/index.md#execute-with-inputs), and the same `taskRunId` and `revision` query parameters as `/actions/replay`:

```bash
curl -X POST \
  -F 'region=us-east-1' \
  -F 'batch_size=500' \
  'http://localhost:8080/api/v1/main/executions/<executionId>/actions/replay-with-inputs'
```

The inputs you send replace the original ones. An input you leave out takes its default value, and the request fails if a required input without a default is missing.

`kestractl executions replay-with-inputs` has no option to send inputs, so it fails with `Required Body [inputs] not specified` ([kestra-io/kestractl#213](https://github.com/kestra-io/kestractl/issues/213)). To reuse the original inputs from the command line, use `kestractl executions replay`, which also accepts `--task-run-id` and `--revision`.

<!-- Verified 2026-11-11: API and kestractl live on EE develop 3eb24d4. The replay dialog (Reuse/Modify, prefilled form, cURL tab) is source-verified in Restart.vue and ReplayWithInputs.vue, not clicked through. -->

## Replay with overrides

When a task fails because an earlier task produced a wrong value, such as a trailing space in an ID or an outdated URL, replay from the failed task with that value replaced. The earlier task doesn't run again.

In this flow, `lookup` returns a store code with a trailing space, so `load` fails:

```yaml
id: store_batch
namespace: company.team

tasks:
  - id: lookup
    type: io.kestra.plugin.core.output.OutputValues
    values:
      store_code: "S042 "

  - id: load
    type: io.kestra.plugin.core.execution.Assert
    conditions:
      - "{{ outputs.lookup.values.store_code == 'S042' }}"

  - id: report
    type: io.kestra.plugin.core.log.Log
    message: "Loaded store {{ outputs.lookup.values.store_code }}"
```

1. Open the failed execution and go to the **Gantt** or **Logs** tab.
2. Open the three-dot menu on the `load` task run and select **Replay with overrides**.
3. The dialog lists each output of an earlier task that `load` reads, here `outputs.lookup.values.store_code` with its current value `S042 `. Change it to `S042` and select **Replay with overrides**.

The new execution reuses `lookup` with the replaced value, so `load` succeeds and `report` logs `Loaded store S042`.

- The replay runs on the revision of the original execution. Earlier tasks don't run again. The values you change replace their outputs in the new execution, for the task you replay from and every task after it. The original execution keeps its values.
- The action is available once the execution has finished, on the last attempt of a task run.
- The dialog lists the outputs that the task reads in its own properties, inside `{{ }}`, with fixed keys such as `outputs.lookup.values.store_code` or `outputs.lookup['values'].store_code`. When nothing qualifies, it shows **Nothing to override**. It doesn't list:
  - an output read with a dynamic key, such as `outputs.lookup.values[taskrun.value]`
  - an output read inside `{% %}` tags
  - an output read by a task nested in a flowable task
  - the outputs of a task that ran more than once before, for example in a loop
- A new value keeps the type of the current one: a number, `true` or `false`, or valid JSON for an object or an array.
- Secrets, KV pairs, and files aren't outputs, so you can't override them here. To change the inputs, replay from the start and [modify the inputs](#replay-with-modified-inputs).
- Each task run whose outputs were replaced logs a warning that names the original execution and task run, where the original values stay until that execution is purged.

Through the API, send the outputs in the body of `POST /api/v1/{tenant}/executions/{executionId}/actions/replay` with the `taskRunId` query parameter, keyed by the ID of the task run whose outputs you replace. They replace all the outputs of that task run, so send the complete outputs, not only the changed key:

```bash
curl -X POST \
  -H 'Content-Type: application/json' \
  -d '{"outputs": {"<lookupTaskRunId>": {"values": {"store_code": "S042"}}}}' \
  'http://localhost:8080/api/v1/main/executions/<executionId>/actions/replay?taskRunId=<loadTaskRunId>'
```

The API doesn't read the task's expressions, so you can replace the outputs of any task run that the replay reuses. The request fails with `409` when you send overrides without a `taskRunId`, or for a task run that the replay doesn't reuse: the one you replay from, its parent tasks, and the task runs after it. In the Enterprise Edition, replacing outputs also requires the `ACCESS_OUTPUTS` permission on the execution, in addition to `REPLAY`. `kestractl executions replay` has no option to replace outputs.

<!-- TODO(runtime test): "Replay with overrides" (kestra-ee#8606) written from source only: kestra 2e2acc391e (ExecutionService.replay with outputOverrides, ExecutionController.replayExecution + ReplayWithOverridesRequest, ReplayWithOverrides.vue, replayOverrides.ts, TaskRunActions.vue, en.json replayOverrides.*) and kestra-ee ExecutionController.replayExecution (ACCESS_OUTPUTS when outputs is non-empty). Not run live: the local develop image (2026-12-08) predates the merge (2026-12-11). On a newer develop image, run store_batch, replay load with overrides, check the dialog rows, the Nothing to override state, the WARN log text, the 409 on overriding the load task run, the EE 403 without ACCESS_OUTPUTS (the UI shows the action with REPLAY only), and take a dialog screenshot. -->
