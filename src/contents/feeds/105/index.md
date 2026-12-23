---
title: "Kestra 2.1 is now available! 🥳 🎉"
link: "Read the release post"
href: "https://kestra.io/blogs/release-2-1"
image: ./image.jpg
publicationDate: 2026-12-01T10:00:00
addedDate: 2026-12-01T10:00:00
---

In 2.0, your flows became tools any AI agent could call. In 2.1, Kestra itself becomes an MCP server: Claude Code, Codex, Cursor, or any MCP client can read and edit flows, restart a failed run, search logs, and manage the KV store, with your permissions and every change in the audit log.

What's in it:

- 🤖 The Kestra MCP Server gives agents Kestra's own operations as tools
- ✅ The Approval task waits for a real yes or no, and requests can go to people or groups on a new Approvals page
- 📊 Execution artifacts show the SQL, tables, sync stats, and dbt model graph behind a data task
- 🔎 Searchable inputs and outputs let you find the execution that handled a given order ID
- 💾 Script checkpoints (beta) resume a long script where it failed instead of starting over
- 🗓️ A Timeline view shows every execution on a time axis, and the topology shows each task's type, state, and duration
- 📦 Assets get owners and leases, and an ASSET input lets people pick a VM or a deployment in a form
- 🚨 Cases link to tickets in Jira, ServiceNow, GitHub, Zendesk, and more
- 🔑 Keyless access to AWS, Google Cloud, and JFrog with OIDC tokens
- 📨 Four new queue backends: Pub/Sub, NATS JetStream, SQS/SNS, and Event Hubs
- 💻 A JetBrains plugin, Agent Skills for Claude Code, Codex, and Cursor, and script libraries in 10 more languages
- 🔌 60 new plugin repositories, including network automation for Arista, Cisco, Palo Alto, and Fortinet

Thank you to the 471 first-time contributors who joined us during Hacktober 💙

Release post: https://kestra.io/blogs/release-2-1
