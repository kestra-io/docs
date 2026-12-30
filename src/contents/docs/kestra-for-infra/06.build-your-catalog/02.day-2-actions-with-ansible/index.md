---
title: "Configure Servers with Ansible in Kestra Infra"
h1: Configure the Servers with Ansible
description: Let owners change a server pool's configuration from its deployment page with the Ansible Configure task: a reviewed check, a canary rollout, and a smoke test.
sidebarTitle: Configure with Ansible
icon: /src/contents/docs/icons/admin.svg
editions: ["EE"]
version: ">= 2.2.0"
stage: Intermediate
topics:
  - Integrations
  - DevOps
---

<!-- DRAFT for Governed Provisioning (plugin-ee-ansible, merged). TODO(runtime test) on a develop image with the plugins. -->

Let the owners of a server pool change its configuration from the deployment's page, with a check of every change before it runs and a rollout one batch at a time.

The **Update configuration** action from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md) runs the flow in this guide. Its [`Configure`](/plugins/plugin-ee-ansible) task:

1. Runs the playbook in check mode (`ansible-playbook --check --diff`) on every server of the deployment.
2. Opens an approval Case that shows, for each host, what the playbook would change.
3. Once approved, runs the playbook on one server first, then on the rest, and runs a smoke test after each batch.

:::alert{type="info"}
The `Configure` task is in beta.
:::

## Prerequisites

- The `orders-web` deployment and the setup from [Provision a server pool from the Catalog](../01.provision-from-the-catalog/index.md).
- A [secret](../../../06.concepts/04.secret/index.md) `WEB_POOL_SSH_KEY` in `platform.catalog`, with the private key that matches `WEB_POOL_SSH_PUBLIC_KEY`.
- Workers that can run Docker containers. `Configure` runs the `cytopia/ansible:2.20-tools-0.59` image with the [Docker task runner](../../../task-runners/04.types/02.docker-task-runner/index.md) by default. With the Docker task runner, the check pins the image to its digest, and the run uses the same digest.

## Store the playbooks as namespace files

Store two playbooks in `platform.catalog`, under `ansible/`. The first, `ansible/web.yml`, installs and configures nginx:

```yaml
- hosts: all
  become: true
  tasks:
    - name: Install nginx
      community.general.apk:
        name: nginx
        state: present

    - name: Set the worker connections
      ansible.builtin.lineinfile:
        path: /etc/nginx/nginx.conf
        regexp: '^\s*worker_connections'
        line: "    worker_connections {{ worker_connections }};"
```

The second, `ansible/smoke-test.yml`, checks that the configuration is valid:

```yaml
- hosts: all
  become: true
  tasks:
    - name: Check the nginx configuration
      ansible.builtin.command: nginx -t
      changed_when: false
```

## Create the action flow

The flow's ID and namespace must match the `actions` entry of the `Deploy` task, here `platform.catalog` and `configure_web_pool`:

```yaml
id: configure_web_pool
namespace: platform.catalog
description: Day-2 action. Change the nginx configuration of a server pool, a canary server first.

inputs:
  - id: worker_connections
    type: SELECT
    displayName: Worker connections
    values:
      - "512"
      - "1024"
      - "2048"
    defaults: "1024"

tasks:
  - id: configure
    type: io.kestra.plugin.ee.ansible.Configure
    directory: ansible
    namespaceFiles:
      enabled: true
    inputFiles:
      ansible/web-pool.key: "{{ secret('WEB_POOL_SSH_KEY') }}"
    playbook: web.yml
    validate: smoke-test.yml
    hosts:
      deployment: "{{ labels.system.assetId }}"
    extraVars:
      worker_connections: "{{ inputs.worker_connections }}"
      ansible_user: kestra
      ansible_port: 2222
    env:
      ANSIBLE_PRIVATE_KEY_FILE: web-pool.key
      ANSIBLE_HOST_KEY_CHECKING: "False"
    galaxyDependencies:
      - community.general
    rollout:
      serial:
        - "1"
        - "100%"
    title: "Update the configuration of {{ labels.system.assetId }}"
    assignment:
      groups:
        - platform
    timeout: P1D
```

How it works:

- **The inputs** become the action's form. The flow doesn't take the pool as an input: Kestra labels the execution with the deployment it runs on, and `hosts.deployment` reads it as `labels.system.assetId`.
- **`hosts.deployment`** turns every active server of the deployment into a host, from the `host` that `Deploy` recorded. Ansible needs no inventory file.
- **`inputFiles`** and **`env`** give Ansible the SSH key, written next to the playbooks. **`extraVars`** passes the new setting and the SSH user and port of the example servers.
- **`validate`** runs `smoke-test.yml` on the hosts each batch changed. A failure stops the rollout.
- **`rollout.serial`** configures one server first, then the rest. The last size repeats, so `["1", "10%"]` would continue 10% at a time.
- **`title`**, **`assignment`**, and **`timeout`** describe the review, as for `Deploy`.

## Run the action

1. Open **Deployments** and select `orders-web`.
2. On the **Actions** card, click **Open actions**, select **Update configuration**, keep `1024`, and click **Execute**.
3. As a member of the `platform` group, open the approval Case. It shows the check: the hosts that would change, and a diff of each task on each host. Click **Review**, then approve.

`Configure` runs the playbook on `orders-web-1`, runs the smoke test on it, then does the same on `orders-web-2`. Each server's asset records the last run: `ansible.configuration` is `applied`, and **Tools** lists **Ansible** next to **OpenTofu**.

A denied request runs nothing on the servers. A failed server fails the execution and stops the rollout after its batch. Ansible has no rollback, so the servers already configured keep the change.

If the playbook, the variables, the files, or the hosts changed between the check and the approval, the run fails before it changes any server, so the playbook never runs differently from what the reviewer saw.

<!-- TODO(screenshot): the approval Case with the Ansible check view. -->

The execution appears on the deployment's **Executions** tab. To run the same action from a script, call the asset actions API. See [Run a day-2 action](../../03.deployments/index.md#run-a-day-2-action).

## At production scale

- **A large fleet.** Roll out in steps, such as `["1", "10%", "100%"]`, and set `rollout.maxFailPercentage` to stop when too many hosts fail in a batch.
- **Real servers.** With servers from your cloud or hypervisor, `hosts.deployment` reaches them through the `host` that `Deploy` recorded. Drop the `ansible_port` override.
- **Hosts that Kestra didn't provision.** Use `hosts.inventory` with an inventory file instead of `hosts.deployment`. `Configure` links each host to a recorded server with the same address, or records it as a new `VM` asset.
- **Roles and collections.** List them in `galaxyDependencies`, or in a `requirements.yml` next to the playbook. `Configure` caches them between runs.
- **Provision and configure in one request.** Add the `Configure` task after `Deploy` in the provisioning flow, so one request creates and configures the pool. A drift check flow can then run both tasks with `mode: DRIFT_CHECK`.

## Next steps

- [Detect and fix drift](../03.detect-and-fix-drift/index.md): check the pool for changes made outside the code.
- [Deployments, leases, and day-2 actions](../../03.deployments/index.md): actions, their `when` conditions, and permissions.

<!-- Drafted 2026-12-14, rewritten 2026-12-28 against merged source: plugin-ee-ansible main (Ansible.DEFAULT_IMAGE cytopia/ansible:2.20-tools-0.59, Configure beta = true and digest pinning, Targets, rollout), plugin-ee-deploy-lib main (AbstractConfigure mode). Open question: Configure's description says to put it in the same flow as the deployment's Deploy task, after it; this guide runs it from a separate action flow. Confirm that a separate flow is supported. TODO(runtime test): every YAML block; linuxserver/openssh-server listens on 2222 and may lack Python for Ansible modules (pick another image if so); apk and nginx paths on that image; the check view; whether an asset action passes labels.system.assetId to hosts.deployment as expected. -->
