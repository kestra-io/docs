---
title: Deprecated Script Tasks Removed in Kestra 2.2
h1: Replace the Removed Groovy and Legacy Script Tasks
sidebarTitle: Removed Script Tasks
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.2.0
description: Kestra 2.2.0 ships version 2 of the Scripts plugin, which removes the Groovy Eval and FileTransform tasks and the legacy io.kestra.core.tasks.scripts tasks. Replace them before upgrading.
---

Kestra 2.2.0 ships version 2 of the Scripts plugin, which removes long-deprecated script tasks. A flow that still uses one fails validation with `Invalid type`, and you can't save it until you replace the task.

## Removed tasks and replacements

| Removed task | Replacement |
|---|---|
| `io.kestra.plugin.scripts.groovy.Eval`, `io.kestra.plugin.scripts.groovy.FileTransform` | `io.kestra.plugin.scripts.groovy.Script` or `io.kestra.plugin.scripts.groovy.Commands` |
| `io.kestra.core.tasks.scripts.Python` | `io.kestra.plugin.scripts.python.Script` or `io.kestra.plugin.scripts.python.Commands` |
| `io.kestra.core.tasks.scripts.Bash` | `io.kestra.plugin.scripts.shell.Script` or `io.kestra.plugin.scripts.shell.Commands` |
| `io.kestra.core.tasks.scripts.Node` | `io.kestra.plugin.scripts.node.Script` or `io.kestra.plugin.scripts.node.Commands` |

<!-- TODO(2.2): plugin-scripts 2.x also removes the jython and nashorn modules, but the develop image still bundles their 1.20.0 jars, so jython.* and nashorn.* still validate. Add them here if engineering drops those jars (asked on kestra-io/plugin-scripts#361). -->

`kestra-migrate` doesn't flag these tasks, so find them yourself before upgrading.

## Find affected flows

Search the flow source for the removed types, for example in a Git repository that holds your flows:

```bash
grep -rlE "io\.kestra\.plugin\.scripts\.groovy\.(Eval|FileTransform)|io\.kestra\.core\.tasks\.scripts\.(Python|Bash|Node)" flows/
```
