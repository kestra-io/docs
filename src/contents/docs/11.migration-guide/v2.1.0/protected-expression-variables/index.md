---
title: Kestra Variables Can't Be Redefined in Expressions
h1: Rename Expression Variables That Reuse a Kestra Variable Name
sidebarTitle: Protected Expression Variables
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.1.0
editions: ["OSS", "EE", "Cloud"]
description: From the patch release after 2.1.0, a set tag, for loop, or macro argument can't use the name of a variable Kestra provides, such as flow, task, or labels. Rename the variable in the expression.
---

From the patch release after Kestra 2.1.0, an expression can't redefine a variable that Kestra provides. A `set` tag, a `for` loop, a `macro` argument, or a named argument in a macro call that uses one of these names makes the expression fail to render:

`flow`, `execution`, `task`, `taskrun`, `trigger`, `inputs`, `outputs`, `tasks`, `labels`, `files`, `envs`, `globals`, `kestra`

Kestra functions such as `secret()`, `kv()`, and `read()` read these variables to know which tenant, namespace, and execution they act for. Before this change, an expression could redefine them and make a function act for another namespace or tenant.

## Who is affected

Flows, apps, and other resources with an expression that binds one of these names, for example:

```twig
{% for task in outputs.list.values %}{{ task }}{% endfor %}
{% set labels = ["urgent", "billing"] %}
{% macro row(flow) %}{{ flow }}{% endmacro %}
{{ row(flow="orders") }}
```

When the expression is rendered, the task fails with:

```text
The variable 'task' is provided by Kestra and cannot be redefined in an expression.
```

`item`, `vars`, `parent`, and `parents` are still allowed as variable names.

## What to do

Rename the variable in the expression:

```twig
{% for value in outputs.list.values %}{{ value }}{% endfor %}
{% set ticket_labels = ["urgent", "billing"] %}
{% macro row(flow_id) %}{{ flow_id }}{% endmacro %}
{{ row(flow_id="orders") }}
```

To find affected flows, search the flow source for `set flow`, `for task in`, and the other names with [Source search](../../../09.ui/01.flows/index.md#source-search).

<!-- TODO(runtime test): documented from kestra releases/v2.1.x (5fcc8f366f, backport of kestra#23436), not yet in a release. Source read in full: core/.../pebble/ProtectedVariables.java (NAMES, errorMessage, the for/set/macro parsers, the call-site check in ProtectedMacroNode), ExtensionCustomizer.java (replaces the For/Set/Macro token parsers), PebbleEngineFactory.java (every engine is built with newPebbleEngineBuilder, which registers ExtensionCustomizer). NAMES also holds the internal __kestra_render_depth, left out on purpose. Verify on the release: the error text, and whether a flow with such an expression is refused on save or only fails at render. -->
