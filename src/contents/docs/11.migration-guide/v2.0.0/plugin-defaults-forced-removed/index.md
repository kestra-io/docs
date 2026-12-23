---
title: pluginDefaults.forced Removed from Flows
h1: Migrate pluginDefaults That Use forced
sidebarTitle: pluginDefaults.forced Removed from Flows
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.0.0
editions: ["OSS", "EE"]
description: The forced property is removed from flow-level pluginDefaults in Kestra 2.0. In 2.0, pluginDefaults is removed entirely — migrate to Policies (EE) or inline task values (OSS).
---

Flow-level `pluginDefaults` is removed in Kestra 2.0, including the `forced` property.

:::alert{type="warning"}
Any flow with a `pluginDefaults` block fails to parse after upgrading to 2.0.0, whether or not it sets `forced: true`. Removing `forced` alone doesn't make the flow valid.
:::

## Migration steps

1. Search all flows for `pluginDefaults` blocks:

   ```bash
   grep -rl "pluginDefaults:" flows/
   ```

2. Replace each block:
   - In the Enterprise Edition, move it to a [Policy](../../../07.enterprise/02.governance/policies/index.md). A default with `forced: true` corresponds to an `Add` rule with `override: true`.
   - In the open-source edition, inline the values on each task.

See [pluginDefaults removed](../plugin-defaults-removed/index.md) for the complete guide, which covers flow-level, namespace-level, and global plugin defaults.
