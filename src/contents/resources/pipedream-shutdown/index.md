---
title: "Pipedream Workflows Shutdown: What Stopped and What You Can Still Export"
description: "Pipedream Workflows went offline on December 4, 2026 and is not coming back. What still runs, how to export your workflows before April 30, 2027, and how to run them on Kestra."
metaTitle: "Pipedream Shutdown: What Stopped and What to Export Now"
metaDescription: "Pipedream Workflows stopped on December 4, 2026. See what still runs, how to export your workflows by April 30, 2027, and how to run them on Kestra."
tag: "infrastructure"
date: 2026-12-29
slug: "pipedream-shutdown"
related:
  - pipedream-alternatives
  - pipedream-migration-guide
  - windmill-alternatives
faq:
  - question: "Is Pipedream shutting down?"
    answer: "Only part of it. Pipedream Workflows and String were deprecated on December 17, 2026. Pipedream Connect, with its API, MCP servers and API proxy, continues and is still developed."
  - question: "Is Pipedream down right now?"
    answer: "Workflows has been offline since December 4, 2026 and will not be restored. Pipedream Connect has been back since December 10. For a current incident on Connect, check status.pipedream.com."
  - question: "Why did Pipedream Workflows stop before March 31, 2027?"
    answer: "Pipedream took its service offline on December 4, 2026 after a security incident. It then reviewed the time and resources needed to bring Workflows up to the security standard of the rest of the platform, and decided to deprecate it instead of restoring it until the planned date."
  - question: "Will I get a refund for Pipedream Workflows?"
    answer: "Yes. Pipedream is refunding all Workflows subscriptions, from December 4, 2026 to the end of the billing period. There is nothing to request. Questions go to Pipedream support."
  - question: "Can I have my Pipedream data deleted before April 30, 2027?"
    answer: "Yes, by deleting your account in its settings, once you have exported your workflows. If you still use Pipedream Connect, wait for April 30 instead: the automatic deletion only covers Workflows data."
  - question: "Can I move my Pipedream workflows to Kestra?"
    answer: "Yes. Export them as JSON, then turn each one into a Kestra flow. Node.js, Python, Go and Bash code moves into script tasks, and a coding agent with the Kestra agent skills can draft the flows for you to review. Secrets and connected accounts have to be set up again, because Pipedream does not export them."
  - question: "What happens to my workflows if I leave Kestra Cloud?"
    answer: "You keep them. Flows are YAML files, and you can run them on your own servers with Kestra Open Source, under the Apache 2.0 license. You would set up your secrets again there, and flows that use Enterprise-only plugins need Kestra Enterprise."
resourceCtaOverride:
  href: /resources/migration/pipedream
  label: Move to Kestra
  tagline: "Your Pipedream workflows can run on Kestra."
  taglineEnd: "Rebuild your first Pipedream workflow on Kestra. The guide goes from the exported JSON to a running flow."
---

Pipedream Workflows has been offline since December 4, 2026, and Pipedream deprecated it for good on December 17, along with String. Pipedream Connect is running. You can still export your workflows as JSON until **April 30, 2027**, the day Pipedream deletes all Workflows data.

The export is a record of what you built, and it runs nowhere until you rebuild it. Kestra runs the same webhooks, schedules and code steps, on a managed cloud or on your own servers. [See a Pipedream workflow moved to Kestra](#move-your-pipedream-workflows-to-kestra).

## Pipedream shutdown timeline

Workflows was due to stop on March 31, 2027. A security incident brought the end forward by almost four months.

| Date | What happened |
|---|---|
| December 4, 2026 | Pipedream takes its whole service offline after a security incident. Workflows stop running. |
| December 10, 2026 | Pipedream Connect comes back. Workflows stays offline. |
| December 17, 2026 | Pipedream deprecates Workflows and String, and reopens the export tool. |
| April 30, 2027 | The export tool closes. Workflows data is permanently deleted, including the credentials and OAuth tokens of connected accounts. |

The dates come from Pipedream's [deprecation notice](https://pipedream.com/docs/workflows) and its [incident log](https://status.pipedream.com/incidents/b0z0nrj3gdk9).

## What stopped and what still works

| Product | Status | What to do |
|---|---|---|
| Workflows | Stopped | Export each project, then [rebuild it on Kestra](/resources/migration/pipedream) |
| String | Stopped | Pipedream's docs describe no export for it |
| `*.m.pipedream.net` webhook URLs | No longer start a workflow | Point each sender at a new URL |
| Connect API, MCP servers, API proxy | Running | Rotate any client secret you have not renewed since December 4 |
| Pipedream CLI | Back, with `pd publish` as its only command | Authenticate it with an OAuth client |
| Workflows subscription | Refunded from December 4 | Nothing |

If you use Connect and your requests return `401 Unauthorized`, the cause is probably a revoked client secret. Pipedream revoked all of them during the incident, and [each one has to be rotated](https://pipedream.com/docs/service-restoration) on the API Clients page. API clients that use a public key are not affected.

Events sent to your workflows since December 4 started nothing. Some apps retry failed webhooks or let you resend them from their delivery logs, so look there for the orders, payments or form entries you missed.

## Export your workflows before April 30, 2027

The export has its own page and handles one project at a time.

1. Open the [Workflows export page](https://connect.pipedream.com/@/workflows-export). It shows your default workspace. For another one, put its name after the `@` in the URL.
2. Click **Export** next to each project. A large project can take more than ten minutes.
3. Click **Download** when the archive is ready.
4. Check the archive before you move on to the next project.

Each ZIP holds one JSON file per workflow, with its triggers, steps, code and settings, plus a `manifest.json` that lists every workflow in the project. That file tells you whether something is missing:

```bash
unzip project_export-proj_abc123.zip -d export

# true means the export hit its size limit
jq '.truncated' export/manifest.json

# workflows that are not in the archive, and why
jq -r '.workflows[] | select(.status != "exported") | "\(.status): \(.name)"' export/manifest.json

# every secret and account you will have to set up again
jq -r '.workflows[].warnings[]?' export/manifest.json
```

A `skipped_never_deployed` workflow had no deployed version, so there is nothing to export. `skipped_export_limit` means the project went over [500 workflows or 256 MB](https://pipedream.com/docs/workflows/export-workflows): move some workflows to another project and export each one.

## What the export leaves out

The archive describes how your workflows were built. It holds neither their data nor their credentials.

| Not in the export | What to do | Where it goes in Kestra |
|---|---|---|
| Secret props and HTTP credentials, shown as `<redacted>` | Create new ones | Secrets, scoped to a namespace |
| Connected accounts and OAuth tokens | Connect each app again | Your own OAuth client or API token, stored as a secret |
| Environment variables | Enter them again from your own records | Flow variables, or secrets |
| Data Stores | Rebuild them from the source system, or ask Pipedream support whether yours can still be read | [KV Store](/docs/concepts/kv-store) |
| File Store files | Same as Data Stores | [Namespace files](/docs/concepts/namespace-files) |
| Event history | Use the logs of the apps that called your workflows | Executions keep their own logs and outputs |
| Code of private multi-file components | Take it from the repository you published it from | Namespace files, or a custom plugin |

You have to enter every credential again, so create new API keys rather than reuse the old ones. Pipedream says the attacker took some static API keys from a limited number of workspaces, and that it contacted the customers concerned.

## Move your Pipedream workflows to Kestra

Kestra is an open-source orchestration platform, and your flows are YAML files you keep in Git. Pipedream Workflows could not be self-hosted, so its shutdown stopped every workflow at once. With Kestra, the flows you run on [Kestra Cloud](/cloud) also run on an instance you host yourself.

Your Node.js, Python, Go and Bash code goes into script tasks in the same language. The rest of a workflow has an equivalent too:

| In Pipedream | In Kestra | What you gain |
|---|---|---|
| HTTP trigger | [Webhook trigger](/docs/workflow-components/triggers/webhook-trigger) | One URL per flow, with a key you choose |
| Schedule trigger | [Schedule trigger](/docs/workflow-components/triggers/schedule-trigger) | Backfills for the dates you missed |
| Code step | Script task | Memory and CPU set per task |
| Loop written inside a code step | `Loop` task | Logs for each item, and a failed item can be replayed alone |
| Pre-built action | [Plugin](/plugins) task | {totalPlugins}+ plugins, and an HTTP task for any other API |
| GitHub sync, on paid plans | YAML files | Git sync, CI/CD and a Terraform provider |

Here is a signup webhook, cleaned by a Node.js step and posted to Slack:

```yaml
id: new_signup
namespace: growth

triggers:
  - id: webhook
    type: io.kestra.plugin.core.trigger.Webhook
    key: "{{ secret('SIGNUP_WEBHOOK_KEY') }}"

tasks:
  - id: clean
    type: io.kestra.plugin.scripts.node.Script
    beforeCommands:
      - npm install @kestra-io/libs
    env:
      BODY: "{{ trigger.body | toJson }}"
    script: |
      const Kestra = require("@kestra-io/libs");
      const body = JSON.parse(process.env.BODY);
      Kestra.outputs({ email: body.email.toLowerCase(), plan: body.plan ?? "free" });

  - id: notify
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK') }}"
    messageText: "New signup: {{ outputs.clean.vars.email }} ({{ outputs.clean.vars.plan }})"
    retry:
      type: constant
      interval: PT30S
      maxAttempts: 3
```

The script keeps the logic of the Pipedream step. It reads the request from a variable instead of `steps.trigger.event`, and returns its result with `Kestra.outputs()`.

You do not have to write each flow by hand. Give the exported JSON to Claude Code, Cursor or Codex with the [Kestra agent skills](/docs/develop-with-ai/agent-skills), and it drafts one flow per workflow for you to review. One finance team is moving 62 Pipedream workflows, across 16 projects, to Kestra Cloud.

To get started:

1. [Try Kestra Cloud](/cloud), the closest to what you had: we host, scale and upgrade it, and the trial needs no credit card. To run it yourself, install Kestra Open Source with [Docker Compose](/docs/installation/docker-compose).
2. Follow the [Pipedream migration guide](/resources/migration/pipedream) for the full table of equivalents and the switch of each webhook.
3. [Talk to our team](/demo) if you have many workflows or want help with the conversion.

To compare tools first, read our [Pipedream alternatives](/resources/infrastructure/pipedream-alternatives), with Zapier, Make, n8n, Temporal, Windmill and Kestra side by side.
