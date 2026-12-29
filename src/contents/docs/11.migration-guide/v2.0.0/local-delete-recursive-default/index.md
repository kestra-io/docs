---
title: local.Delete recursive Default Changed to false
h1: Set recursive Explicitly on local.Delete
sidebarTitle: local.Delete recursive Default
icon: /src/contents/docs/icons/migration-guide.svg
release: 2.0.0
editions: ["OSS", "EE"]
description: The recursive property of io.kestra.plugin.fs.local.Delete now defaults to false. Flows that delete a non-empty directory without setting recursive explicitly now fail.
---

The `recursive` property of `io.kestra.plugin.fs.local.Delete` now defaults to `false` instead of `true`. The change shipped in plugin-fs 2.7.0, so 1.3 instances running plugin-fs 2.7.0 or later already have it.

:::alert{type="warning"}
Flows that call `io.kestra.plugin.fs.local.Delete` on a non-empty directory without setting `recursive` explicitly fail with `DirectoryNotEmptyException`. An empty directory is still deleted.
:::

## Why the change

The previous default of `true` made directory deletions recursive without any explicit opt-in. A misconfigured `from` path could wipe an entire directory tree. The new default of `false` matches the behavior of every other `Delete` task in `plugin-fs` (SFTP, FTP, NFS, SMB) and requires an explicit opt-in for recursive deletion.

## Migration steps

`kestra-migrate` adds `recursive: true` to every `io.kestra.plugin.fs.local.Delete` task that does not set `recursive`, which keeps the 1.3 behavior. To opt in to the safer default instead, remove the property from tasks that should not delete subdirectories.

To update flows by hand:

1. Search all flows for tasks of type `io.kestra.plugin.fs.local.Delete`.
2. For each task where `from` points to a directory and `recursive` is not set, add `recursive: true` to preserve the previous behavior.
3. For tasks where `from` points to a single file, no change is needed — `recursive` has no effect on file targets.

**Before** (recursive deletion happened implicitly)

```yaml
- id: cleanup
  type: io.kestra.plugin.fs.local.Delete
  from: /data/uploads/processed/
```

**After** (opt in to keep the same behavior)

```yaml
- id: cleanup
  type: io.kestra.plugin.fs.local.Delete
  from: /data/uploads/processed/
  recursive: true
```
