---
title: "Flow Revisions in Kestra: Versioning and Rollbacks"
h1: Version and Roll Back Your Flows with Revisions
description: Track and manage flow versions in Kestra with built-in revision history. Roll back to any previous version to undo changes and maintain reliability.
sidebarTitle: Revision
icon: /src/contents/docs/icons/concepts.svg
docId: revisions
---

Every time you save a flow, Kestra creates a new revision. The **Revisions** tab lists all revisions for a flow — compare any two side-by-side or line-by-line, and roll back to a previous version at any time.

<div class="video-container">
    <iframe src="https://www.youtube.com/embed/lpHl52Rlvr0?si=RyPvvhGNkTmskLKP" title="YouTube video player" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

![Side-by-side diff of two flow revisions in the Revisions tab](./revisions.png)

## Draft revisions

A draft revision saves your changes without making them live. Triggers and other flows only start published revisions, so you can iterate on a flow that is already in production.

In the flow editor:

- **Save draft** (`Ctrl`+`S` or `Cmd`+`S`) saves the changes as a draft revision.
- **Publish** (`Ctrl`+`Alt`+`S` or `Cmd`+`Alt`+`S`) saves them as a published revision, which triggers start, other flows can call, and whose failures reach alert flows.

With unsaved changes, **Save draft** is the main button and **Publish** is in its dropdown. On a saved draft, **Publish** is the main button. A Playground run on a changed flow and **Apply** in the [AI Copilot](../../develop-with-ai/01.ai-copilot/index.md) also save a draft.

While the latest revision is a draft, the flow's name in the top bar shows a **Draft** badge. Hover over the badge to see what the draft means for the flow:

- **This flow is a draft**: the flow has no published revision, so triggers and other flows don't start it. Run it from the Playground, or publish it.
- **The latest revision is a draft**: schedules, webhooks, and other flows still run the published revision.

When you publish, Kestra confirms which revision is now live.

:::alert{type="warning"}
Flow triggers don't fall back to the published revision. While the latest revision of a flow is a draft, its [Flow triggers](../../05.workflow-components/07.triggers/02.flow-trigger/index.md) don't start it. Publish the draft to start them again.
:::

In a Playground run, a `Subflow` task without a `revision` runs the latest revision of the child flow, draft included, so you can test a set of draft flows together. Other executions only call published revisions.

### Execute a flow that has a draft

<!-- TODO(runtime test): verified against kestra#23511 and kestra-ee#13451 source only; check on a develop image built after 2026-12-15. -->

An execution always runs a published revision. The **Execute** button in the top bar shows which one:

- **Publish & Execute**: the flow has no published revision. The button saves the editor content as a draft and opens the execute dialog, which validates the draft's inputs. Click **Publish & Execute** in the dialog to publish the draft as a new revision and execute it. **Cancel**, `Esc`, or closing the dialog leaves the flow as a draft. The button appears only if you can edit and execute the flow.
- **Execute revision N**: the latest revision is a draft over published revision N. The execution runs revision N, not the draft shown in the editor.

To publish a draft over a published revision and execute it in one step, open the dropdown next to **Save draft** or **Publish** and select **Publish & Execute**. The item also appears when a published flow has unsaved changes.

`Ctrl`+`E` or `Cmd`+`E` does the same as the **Execute** button.

:::alert{type="info"}
On Kestra Enterprise, you can promote a published revision to another environment (staging, production) directly from the flow's **Deploy** tab, without copy-pasting YAML or setting up a CI/CD pipeline. See [Promote flows across environments](../../07.enterprise/02.governance/promote/index.md).
:::
