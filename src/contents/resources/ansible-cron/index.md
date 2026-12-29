---
title: "Ansible Cron: Manage Cron Jobs and Run Playbooks on a Schedule"
description: "Create, disable and remove cron jobs with the Ansible cron module, avoid duplicates, and choose how to run your playbooks on a schedule."
metaTitle: "Ansible Cron: Manage Cron Jobs and Schedule Playbooks"
metaDescription: "Use the Ansible cron module to create, update and remove cron jobs without duplicates, then run playbooks on a schedule with cron, systemd or an orchestrator."
tag: "infrastructure"
date: 2026-12-24
slug: "ansible-cron"
related:
  - ansible-gui
  - edit-crontab
  - cron-replacement
faq:
  - question: "What does the Ansible cron module do?"
    answer: "It writes entries in a user's crontab or in a file under <code>/etc/cron.d</code>: one task per job, which it can add, update, comment out or remove. It can also set crontab variables such as <code>MAILTO</code>. It does not install cron itself."
  - question: "How do I run an Ansible playbook every hour?"
    answer: "Add a line to the crontab of the control node with the schedule <code>0 * * * *</code>, followed by the full path to <code>ansible-playbook</code>, your inventory and your playbook. Put <code>flock -n /tmp/site.lock</code> in front of the command, so that a new run is skipped while the previous one is still going, and send the output to a log file."
  - question: "Why does Ansible create duplicate cron jobs?"
    answer: "The module finds a job by its <code>name</code>. If the name changes between two runs, it no longer recognizes the first entry and adds a second one. Remove the old name with <code>state: absent</code>, then create the job under the new one."
  - question: "How do I remove a cron job with Ansible?"
    answer: "Run the cron module with the same <code>name</code> and <code>state: absent</code>. Add <code>user</code> if the job belongs to another account, or <code>cron_file</code> if it lives in <code>/etc/cron.d</code>. The schedule and the command are not needed."
  - question: "Can Ansible manage scheduled tasks on Windows?"
    answer: "Yes, with <code>community.windows.win_scheduled_task</code>, which creates and removes tasks in Windows Task Scheduler. The module comes from the community.windows collection, not from ansible-core. To see what those tasks need to run a script reliably, read <a href='/resources/infrastructure/powershell-task-scheduler'>how to run a PowerShell script from Task Scheduler</a>."
---

"Ansible cron" can mean two things. The `ansible.builtin.cron` module creates, updates and removes cron jobs on the hosts you manage. Running a playbook itself on a schedule is another matter, because Ansible has no built-in scheduler: you need cron or a systemd timer on the control node, `ansible-pull` on each host, or a tool such as AWX or Kestra. This page covers both.

## Create a cron job with the Ansible cron module

This playbook schedules a backup every day at `02:30` on the `databases` group:

```yaml
- name: Schedule the nightly backup
  hosts: databases
  become: true
  tasks:
    - name: Run the backup every day at 02:30
      ansible.builtin.cron:
        name: nightly backup
        minute: "30"
        hour: "2"
        job: /opt/scripts/backup.sh >> /var/log/backup.log 2>&1
```

With `become: true`, the job goes to root's crontab. On the host, `sudo crontab -l` now shows two lines:

```
#Ansible: nightly backup
30 2 * * * /opt/scripts/backup.sh >> /var/log/backup.log 2>&1
```

The comment is how the module [finds the job again](https://docs.ansible.com/projects/ansible/latest/collections/ansible/builtin/cron_module.html). Run the playbook a second time and nothing changes. Edit the hour and the same entry is updated.

The module is part of ansible-core, so there is nothing to install on your side. The host does need cron, which minimal images often leave out.

| Parameter | What it sets |
|---|---|
| `name` | Always required, and must stay the same between runs |
| `job` | The command, on one line. Required unless you remove the job |
| `minute`, `hour`, `day`, `month`, `weekday` | The schedule. Each one defaults to `*` |
| `special_time` | `reboot`, `hourly`, `daily`, `weekly`, `monthly` or `yearly`, in place of the five fields |
| `user` | Whose crontab to edit. By default, the user the task runs as. With `cron_file`, the account that runs the job |
| `cron_file` | A file in `/etc/cron.d` instead of a user's crontab |
| `disabled` | Comments the job out and keeps it in the crontab |
| `state` | `present` by default, `absent` to remove the job |

The time fields take the usual cron syntax: `*/15`, `1-5`, `0,30`. If you are unsure of an expression, the [cron expression generator](/resources/infrastructure/cron-expression-generator) shows its next run times.

## Ansible cron examples

Each task below goes under `tasks:` in a playbook like the one above.

Every 15 minutes:

```yaml
- name: Sync the inventory every 15 minutes
  ansible.builtin.cron:
    name: sync inventory
    minute: "*/15"
    job: /opt/scripts/sync.sh
```

Weekdays at `06:00`, in the crontab of another account, which must already exist:

```yaml
- name: Send the report on weekday mornings
  ansible.builtin.cron:
    name: morning report
    minute: "0"
    hour: "6"
    weekday: "1-5"
    user: app
    job: /opt/scripts/report.sh
```

At reboot:

```yaml
- name: Warm the cache after a reboot
  ansible.builtin.cron:
    name: warm the cache
    special_time: reboot
    job: /opt/scripts/warm-cache.sh
```

In its own file under `/etc/cron.d`, separate from the users' crontabs:

```yaml
- name: Rotate the exports at 04:00
  ansible.builtin.cron:
    name: rotate exports
    cron_file: app_exports
    user: root
    minute: "0"
    hour: "4"
    job: /opt/scripts/rotate.sh
```

An environment variable, here the address that receives the output of the jobs in this crontab. The host needs a working mail system:

```yaml
- name: Send cron output to the ops mailbox
  ansible.builtin.cron:
    name: MAILTO
    env: true
    job: ops@example.com
```

Pause a job without losing it. Keep the whole task and add `disabled`: without `job` the module fails, and without the time fields it overwrites the schedule with `* * * * *`.

```yaml
- name: Pause the morning report
  ansible.builtin.cron:
    name: morning report
    minute: "0"
    hour: "6"
    weekday: "1-5"
    user: app
    job: /opt/scripts/report.sh
    disabled: true
```

Remove a job:

```yaml
- name: Remove the inventory sync
  ansible.builtin.cron:
    name: sync inventory
    state: absent
```

## Mistakes that create duplicate or silent jobs

Preview the change first. The module supports check mode and diff mode, so `ansible-playbook site.yml --check --diff` prints the crontab lines it would add or remove. Most of the errors below show up there.

- Renaming a job leaves two of them. After changing `nightly backup` to `nightly db backup`, the backup runs twice at `02:30`. Remove the old name in the same playbook.
- Leaving out `minute` means every minute. With only `hour: "2"`, the entry becomes `* 2 * * *` and the job starts 60 times between `02:00` and `02:59`.
- An unescaped `%` cuts the command. Cron [turns it into a new line](https://man7.org/linux/man-pages/man5/crontab.5.html) and sends the rest to the command as input. Write `date +\%F`, and don't put the value in double quotes, since YAML rejects `\%` there.
- `cron_file` without `user` fails, unless you are removing the job. Use a file name without a dot, because many distributions ignore the others. Let the module be the only one to manage that file, and never point it at `/etc/crontab`.
- `special_time` together with a time field fails too.
- A log file the account can't write to stops the job before it starts. If a job runs under another `user`, don't redirect its output to a file in `/var/log` that only root can create.

If the entry is correct and the job still fails, look at cron's short `PATH` and minimal environment. Our [crontab guide](/resources/infrastructure/edit-crontab) covers those checks.

## How to schedule an Ansible playbook

Ansible runs a playbook once and exits, so something else has to start it each time.

| Option | What starts the playbook | Where you read the result | Fits when |
|---|---|---|---|
| Cron | The control node | A log file you set up | One or two playbooks, one operator |
| systemd timer | The control node | `journalctl` | The same, and a missed run matters |
| `ansible-pull` | Each host, for itself | On each host | Many hosts that can all reach the Git repository |
| AWX | The AWX server | Job history in its web UI | You already run AWX |
| Kestra | The Kestra server | Run history, with one line per Ansible task | Several playbooks, or other steps around them |

### Cron or a systemd timer on the control node

One crontab line is enough to start:

```
0 2 * * * cd /opt/playbooks && flock -n /tmp/site.lock /usr/bin/ansible-playbook -i inventory.ini site.yml >> /var/log/ansible-site.log 2>&1
```

The `cd` lets Ansible find the `ansible.cfg` of the project. `flock -n` gives up if the previous run still holds the lock, which prevents two runs from changing the same hosts at once. Without the redirect, cron mails the output to the owner of the crontab, and on a server with no mail system you never see it. Check the path with `which ansible-playbook`: an install with `pip` or in a virtual environment puts it elsewhere.

Test the line under the account that will run it. Cron doesn't have your SSH agent, and that account needs write access to the log file.

If the control node is off at `02:00`, that run is lost. A systemd timer with `OnCalendar=` and `Persistent=true` [starts it at the next boot](https://man7.org/linux/man-pages/man5/systemd.timer.5.html), and the output goes to the journal.

### ansible-pull on each host

With `ansible-pull`, each host [fetches the repository and applies the playbook to itself](https://docs.ansible.com/projects/ansible/latest/cli/ansible-pull.html). It still needs something to start it, usually a cron job, which you can create with the module from the first half of this page. Its `--sleep` option waits a random time before starting, so that hundreds of hosts don't hit the Git server together.

It scales well because no control node connects to every host. In exchange, Ansible has to be installed on each one, and nothing gathers the results: to know whether last night's run worked, you have to collect the logs yourself.

### AWX schedules

In AWX, a schedule is attached to a template, a project or an inventory source, and you set it in the web UI. Its documentation [recommends setting schedules in UTC](https://docs.ansible.com/projects/awx/en/24.6.1/userguide/scheduling.html), because repeating jobs may shift against local time when the clocks change.

Before you install AWX only for its schedules, note that it [has not shipped a release since July 2024](/resources/infrastructure/awx-release-status), and compare the [AWX alternatives](/resources/infrastructure/awx-alternatives). If you also want a screen to launch playbooks from, start with the [Ansible GUIs](/resources/infrastructure/ansible-gui).

## Schedule Ansible playbooks with Kestra

The crontab line works until someone asks which hosts failed last night and the answer is in a log file on one server. [Kestra](/) is an open source orchestrator: it takes the same cron expression and keeps the status, logs and duration of every run. This flow clones the repository, runs the playbook at `02:00` and sends a Slack message if it fails:

```yaml
id: nightly_playbook
namespace: company.team

concurrency:
  limit: 1
  behavior: QUEUE

tasks:
  - id: workdir
    type: io.kestra.plugin.core.flow.WorkingDirectory
    tasks:
      - id: clone
        type: io.kestra.plugin.git.Clone
        url: https://github.com/your-org/ansible-playbooks
        branch: main

      - id: playbook
        type: io.kestra.plugin.ansible.cli.AnsibleCLI
        containerImage: cytopia/ansible:latest-tools
        streamLogs: true
        inputFiles:
          id_rsa: "{{ secret('SSH_PRIVATE_KEY') }}"
        beforeCommands:
          - chmod 600 id_rsa
        commands:
          - ansible-playbook -i inventory.ini --private-key id_rsa --ssh-common-args="-o UserKnownHostsFile=known_hosts" site.yml
        timeout: PT1H

triggers:
  - id: nightly
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 2 * * *"
    timezone: Europe/Paris
    recoverMissedSchedules: LAST

errors:
  - id: alert
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK_URL') }}"
    messageText: "Nightly playbook failed. Execution {{ execution.id }}"
```

The repository holds `inventory.ini`, `site.yml` and a `known_hosts` file. That last one is needed because each run starts in a new container, which has never connected to your servers. For a private repository, add `username` and `password` (an access token) to the `clone` task.

The `playbook` task writes its own `ansible.cfg`, which replaces the one in your repository. If your project needs custom settings such as `roles_path` or `remote_user`, add them to the task's `ansibleConfig` property and keep the [default callback lines](/docs/how-to-guides/ansible-explicit-outputs#custom-ansibleconfig), which Kestra uses to show each Ansible task.

![Kestra Gantt view of the scheduled run, with one line per Ansible task and its duration](./ansible-schedule-gantt.png)

Compared with the crontab line:

- The [schedule](/docs/workflow-components/triggers/schedule-trigger) sets its own time zone, whatever the time zone of the server.
- If the Kestra server was down at `02:00`, the run starts when it comes back. `LAST` keeps only the most recent one if several were missed.
- A run started by hand while the nightly one is going waits for its turn, instead of being dropped as with `flock -n`.
- Every Ansible task shows its host, status and duration.
- The SSH key is read from a [secret](/docs/concepts/secret). In the open source edition, that is a base64-encoded environment variable on the Kestra server, here `SECRET_SSH_PRIVATE_KEY`.

Ansible itself doesn't have to be on the server, since it comes with the container image. The [Ansible how-to guide](/docs/how-to-guides/ansible) covers inventories, Vault and outputs, and the [playbook from Git blueprint](/blueprints/ansible-playbook-from-git) shows the same pattern with a private repository. To check for drift without changing anything, set `checkMode: true` and `diff: true` on the `playbook` task: the run reports what the playbook would change. The [config drift guide](/docs/how-to-guides/ansible-config-drift) shows how to send a Slack message for each changed host, with a flow that applies the playbook and runs Ansible on the Kestra server itself.

### When cron is enough

Stay with cron if you run one or two playbooks from a single control node and someone reads the log. A Kestra server is one more service to maintain, and two crontab lines don't justify it.

Move to an orchestrator when several people depend on the schedule, or when the playbook has to wait for something else, such as a Terraform run or a backup. The page on [running Ansible with other tools](/orchestration/ansible) shows those cases, and the [cron replacement guide](/resources/infrastructure/cron-replacement) compares the schedulers for jobs that have nothing to do with Ansible.
