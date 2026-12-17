---
title: Audit Machines and Tool Versions with Ansible in Kestra
h1: Use Ansible Playbooks to Check Resources and Automate Updates
icon: /src/contents/docs/icons/ansiblecli.svg
stage: Intermediate
description: Use Ansible playbooks orchestrated by Kestra to audit machine resources, check tool versions, and automate infrastructure updates.
---

Run Ansible playbooks from Kestra and coordinate downstream infrastructure tasks. For an overview of how Kestra orchestrates Ansible (scheduling, retries, chaining with Terraform), see [Orchestrate Ansible with Kestra](/orchestration/ansible).

Ansible is an agentless automation tool that uses YAML playbooks to describe desired state and apply it over SSH or APIs. Teams rely on it to install software, manage configs, update systems, and provision cloud infrastructure.

## System report playbook (cross-platform)

This playbook audits a host without assuming the OS, captures diagnostics, and upgrades `python3` when needed using the appropriate package manager (`apt`, `yum`, or Homebrew). It writes a JSON report to `./system_info.json`. You can extend the same pattern to a real-world fleet by adding an inventory of servers or laptops, running over SSH instead of `localhost`, and inserting more version/presence checks for tools your team depends on (e.g., `node`, `aws`, `kubectl`). In multi-machine mode, facts and JSON outputs can be aggregated centrally to spot drift and trigger remediations.

:::collapse{title="View the playbook"}
```yaml
---
- name: Collect and report system information (system agnostic)
  hosts: localhost
  connection: local
  gather_facts: true

  vars:
    system_info_output: "./system_info.json"
    python3_min_version: "3.11.0"

  tasks:
    - name: Show basic system summary
      ansible.builtin.debug:
        msg:
          - "Hostname: {{ ansible_facts['hostname'] | default('unknown') }}"
          - "OS family: {{ ansible_facts['os_family'] | default('unknown') }}"
          - "Distribution: {{ ansible_facts['distribution'] | default('') }} {{ ansible_facts['distribution_version'] | default('') }}"
          - "Kernel: {{ ansible_facts['kernel'] | default('unknown') }}"
          - "Architecture: {{ ansible_facts['architecture'] | default('unknown') }}"
          - "CPU(s): {{ ansible_facts['processor_vcpus'] | default('unknown') }}"
          - "Total RAM (MB): {{ ansible_facts['memtotal_mb'] | default('unknown') }}"
          - "Primary IP: {{ ansible_facts['default_ipv4']['address'] | default('unknown') }}"

    # -----------------------------
    # Extra checks / diagnostics
    # -----------------------------

    - name: Check overall disk usage (df -h)
      ansible.builtin.command: df -h
      register: disk_usage
      changed_when: false
      failed_when: false   # in case df is not available

    - name: Check load average and uptime
      ansible.builtin.command: uptime
      register: uptime_cmd
      changed_when: false
      failed_when: false

    - name: Show top 5 memory-hungry processes
      ansible.builtin.shell: |
        ps aux | head -n 1
        ps aux | sort -nrk 4 | head -n 5
      register: top_mem_processes
      changed_when: false
      failed_when: false

    # -----------------------------
    # Python3 detection & version
    # -----------------------------

    - name: Check if python3 is installed
      ansible.builtin.command: python3 --version
      register: python3_check
      failed_when: false
      changed_when: false

    - name: Parse python3 version
      ansible.builtin.set_fact:
        python3_installed: "{{ python3_check.rc == 0 }}"
        python3_version: >-
          {{
            (python3_check.stdout.split()[1])
            if (python3_check.rc == 0 and (python3_check.stdout | length > 0))
            else 'unknown'
          }}

    - name: Debug python3 detection
      ansible.builtin.debug:
        msg:
          - "python3 installed: {{ python3_installed }}"
          - "python3 version: {{ python3_version }}"

    # -----------------------------
    # OS family convenience flags
    # -----------------------------

    - name: Set OS family flags
      ansible.builtin.set_fact:
        os_family: "{{ ansible_facts['os_family'] | default('Unknown') }}"
        is_debian: "{{ ansible_facts['os_family'] == 'Debian' }}"
        is_redhat: "{{ ansible_facts['os_family'] == 'RedHat' }}"
        is_darwin: "{{ ansible_facts['os_family'] == 'Darwin' }}"

    # -----------------------------
    # Decide if python3 upgrade is needed
    # -----------------------------

    - name: Decide if python3 upgrade is needed
      ansible.builtin.set_fact:
        python3_needs_upgrade: >-
          {{
            python3_installed
            and python3_version != 'unknown'
            and (python3_version is version(python3_min_version, '<'))
          }}

    - name: Debug python3 upgrade decision
      ansible.builtin.debug:
        msg:
          - "Minimum required python3 version: {{ python3_min_version }}"
          - "Current python3 version: {{ python3_version }}"
          - "Needs upgrade: {{ python3_needs_upgrade }}"

    - name: Initialize python3 upgrade result
      ansible.builtin.set_fact:
        python3_upgrade_result:
          manager: "none"
          attempted: false
          note: "No upgrade attempted yet."

    # -----------------------------
    # Debian / Ubuntu path (apt)
    # -----------------------------

    - name: Upgrade python3 via apt if needed (Debian family)
      ansible.builtin.apt:
        name: python3
        state: latest
        update_cache: yes
      when:
        - is_debian
        - python3_needs_upgrade
      register: python3_upgrade_apt

    - name: Record python3 upgrade result for Debian family
      ansible.builtin.set_fact:
        python3_upgrade_result: >-
          {{
            python3_upgrade_result | combine(
              {
                'manager': 'apt',
                'attempted': python3_needs_upgrade,
                'note': (
                  python3_needs_upgrade
                  | ternary(
                      'python3 upgrade handled by apt on Debian-based system (see play output).',
                      'python3 already meets minimum version; apt upgrade not required.'
                    )
                )
              },
              recursive=True
            )
          }}
      when: is_debian

    # -----------------------------
    # RedHat / CentOS / Fedora path (yum)
    # -----------------------------

    - name: Upgrade python3 via yum if needed (RedHat family)
      ansible.builtin.yum:
        name: python3
        state: latest
      when:
        - is_redhat
        - python3_needs_upgrade
      register: python3_upgrade_yum

    - name: Record python3 upgrade result for RedHat family
      ansible.builtin.set_fact:
        python3_upgrade_result: >-
          {{
            python3_upgrade_result | combine(
              {
                'manager': 'yum',
                'attempted': python3_needs_upgrade,
                'note': (
                  python3_needs_upgrade
                  | ternary(
                      'python3 upgrade handled by yum on RedHat-based system (see play output).',
                      'python3 already meets minimum version; yum upgrade not required.'
                    )
                )
              },
              recursive=True
            )
          }}
      when: is_redhat

    # -----------------------------
    # macOS path (Homebrew)
    # -----------------------------

    - name: Check if Homebrew is installed (macOS)
      ansible.builtin.command: brew --version
      register: brew_check
      failed_when: false
      changed_when: false
      when: is_darwin

    - name: Upgrade python via Homebrew if needed (macOS)
      ansible.builtin.command: brew upgrade python
      when:
        - is_darwin
        - python3_needs_upgrade
        - brew_check.rc == 0
      register: python3_upgrade_brew
      changed_when: true

    - name: Record python3 upgrade result for macOS
      ansible.builtin.set_fact:
        python3_upgrade_result: >-
          {{
            python3_upgrade_result | combine(
              {
                'manager': (brew_check.rc == 0) | ternary('brew', 'none'),
                'attempted': (python3_needs_upgrade and brew_check.rc == 0),
                'note': (
                  (not python3_needs_upgrade)
                  | ternary(
                      'python3 already meets minimum version; brew upgrade not required.',
                      (
                        brew_check.rc == 0
                        | ternary(
                            'python upgrade handled by Homebrew on macOS (see play output).',
                            'Homebrew not available; cannot upgrade python on macOS.'
                          )
                      )
                    )
                )
              },
              recursive=True
            )
          }}
      when: is_darwin

    # -----------------------------
    # Build & write combined report
    # -----------------------------

    - name: Build combined system info structure
      ansible.builtin.set_fact:
        full_system_info:
          collected_at: "{{ ansible_facts['date_time']['iso8601'] | default('') }}"
          hostname: "{{ ansible_facts['hostname'] | default('') }}"
          os:
            family: "{{ ansible_facts['os_family'] | default('') }}"
            distribution: "{{ ansible_facts['distribution'] | default('') }}"
            version: "{{ ansible_facts['distribution_version'] | default('') }}"
            release: "{{ ansible_facts['distribution_release'] | default('') }}"
            kernel: "{{ ansible_facts['kernel'] | default('') }}"
          hardware:
            architecture: "{{ ansible_facts['architecture'] | default('') }}"
            cpu_model: "{{ ansible_facts['processor'][1] | default('') if ansible_facts.get('processor') else '' }}"
            vcpus: "{{ ansible_facts['processor_vcpus'] | default(0) }}"
            memtotal_mb: "{{ ansible_facts['memtotal_mb'] | default(0) }}"
          network:
            default_ipv4: "{{ ansible_facts['default_ipv4'] | default({}) }}"
            all_ipv4: "{{ ansible_facts['all_ipv4_addresses'] | default([]) }}"
            interfaces: "{{ ansible_facts['interfaces'] | default([]) }}"
          storage:
            mounts: "{{ ansible_facts['mounts'] | default([]) }}"
          virtualization:
            type: "{{ ansible_facts['virtualization_type'] | default('') }}"
            role: "{{ ansible_facts['virtualization_role'] | default('') }}"
          diagnostics:
            disk_usage: "{{ disk_usage.stdout | default('') }}"
            uptime: "{{ uptime_cmd.stdout | default('') }}"
            top_mem_processes: "{{ top_mem_processes.stdout | default('') }}"
          python3:
            installed: "{{ python3_installed }}"
            version: "{{ python3_version }}"
            minimum_required: "{{ python3_min_version }}"
            needs_upgrade: "{{ python3_needs_upgrade }}"
            upgrade: "{{ python3_upgrade_result }}"
          ansible_facts: "{{ ansible_facts }}"

    - name: Write full system info to JSON file
      ansible.builtin.copy:
        dest: "{{ system_info_output }}"
        content: "{{ full_system_info | to_nice_json }}"
        mode: "0600"

    - name: Print location of saved system info
      ansible.builtin.debug:
        msg:
          - "Full system information written to: {{ system_info_output }}"
          - "You can inspect it with: jq '.' {{ system_info_output }}  (if jq is installed)"
```
:::

### What this playbook covers

It gathers the usual suspects (OS family, distro, kernel, CPU, RAM, IP), then pulls quick diagnostics like disk usage, uptime, and top memory processes. It checks `python3` and, if it's older than `3.11.0`, upgrades it with the right package manager depending on the OS of the machine (`apt`, `yum`, or Homebrew).

Each play in the playbook generates a log and output, for example, there is a log for each diagnostic metric check, a log for Python3 detection and version, and a log for building and writing the combined report to name a few.

The image below shows an example output targeting a local machine where `python3` is installed (`python3_installed`), but the Python version is `"3.10.4"`.

![Ansible Python Check](./ansible-python-check.png)

Ansible also reports that `"python3_needs_upgrade": true` and depending on the detected OS of the machine, upgrades accordingly.

![Ansible Python Needs Upgrade](./ansible-python-needs-upgrade.png)

Everything from this Python upgrade to other machine diagnostics are aggregated in `system_info.json` with mode `0600` so you have a tidy, readable report. This playbook can of course be adapted for other checks and in principle demonstrates the possibilities when you combine Ansible with Kestra.

### Run it locally

Ensure Ansible is installed and save the YAML as `system_info.yml`, run it against localhost, and inspect the output:
- `ansible-playbook -i localhost, -c local system_info.yml`
- Optionally inspect the JSON: `jq '.' system_info.json`

The diagnostics report captured looks like the following (macOS):

```json
{
  "diagnostics": {
    "disk_usage": [
      "Filesystem      Size   Used  Avail Capacity iused      ifree %iused  Mounted on",
      "/dev/disk3s1   466Gi  128Gi  318Gi    29% 1453290 4882459910    0%   /"
    ],
    "uptime": "18:42  up 5 days,  7:31, 4 users, load averages: 2.34 2.11 1.98",
    "top_mem_processes": [
      "USER         PID  %CPU %MEM      VSZ      RSS   TT  STAT STARTED      TIME COMMAND",
      "jdoe        4287  23.5  9.8  9876544  823456   ??  R    9:12PM   0:21.43 /Applications/Chrome",
      "jdoe        1562   7.3  5.4  6453320  455121   ??  S    7:58AM  12:11.01 /usr/bin/python3 myscript.py",
      "_windowser   991   3.8  3.8  5432100  315789   ??  S    Fri11AM   5:45.22 WindowServer",
      "root          72   1.2  2.2  4321000  190233   ??  S    Sun09AM   3:12.90 /usr/libexec/trustd",
      "jdoe        2178   0.9  1.6  3876543  131442   ??  S    Sat08PM   1:03.07 Slack"
    ]
  }
}
```

And the machine information outputs the follwing for local macOS machine:

```plaintext
TASK [Show basic system summary] *************************************************************************************************************************************
ok: [localhost] => {
    "msg": [
        "Hostname: Mac",
        "OS: Darwin MacOSX 15.6.1",
        "Kernel: 24.6.0",
        "Architecture: arm64",
        "CPU(s): 10",
        "Total RAM (MB): 24576",
        "Primary IP: 10.0.0.42"
    ]
}
```

### Run it from Kestra

Embed the playbook in your flow's YAML inline, and collect the report with a single [Ansible CLI task](/plugins/plugin-ansible/io.kestra.plugin.ansible.cli.ansiblecli):

```yaml
id: system_report
namespace: company.team

tasks:
  - id: system_info
    type: io.kestra.plugin.ansible.cli.AnsibleCLI
    inputFiles:
      playbook.yml: |
        # paste the playbook above
      inventory.ini: |
        localhost ansible_connection=local
    outputFiles:
      - system_info.json
    containerImage: cytopia/ansible:latest-tools
    commands:
      - ansible-playbook -i inventory.ini playbook.yml
```

Or, keep the playbook as a [Namespace File](../../06.concepts/02.namespace-files/index.md) and reference it directly with the same [Ansible CLI task](/plugins/plugin-ansible/io.kestra.plugin.ansible.cli.ansiblecli).

![Namespace Files](./flow-namespace-files.png)

Also add the `inventory.ini` file to the Namespace (`localhost ansible_connection=local`). For simplicity, this guide checks the local machine, but of course this example can be expanded to utilize Ansible's capability to SSH into multiple servers and perform operations:

```yaml
id: system_report
namespace: company.team

tasks:
  - id: system_info
    type: io.kestra.plugin.ansible.cli.AnsibleCLI
    namespaceFiles:
      enabled: true
    outputFiles:
      - system_info.json
    containerImage: cytopia/ansible:latest-tools
    commands:
      - ansible-playbook -i inventory.ini system_info.yml
```

After the run, the `outputFiles` property allows you to preview or download `system_info.json` from the task outputs and feed it into downstream checks or dashboards.

![Ansible File Output](./ansible-outputs.png)

To change how the playbook runs without editing `commands`, set the task's typed options: `checkMode` (`--check`), `diff` (`--diff`), `limit`, `tags`, `skipTags`, `verbosity` (`0` to `4`), and `forks`. Kestra adds the matching flags to every `ansible-playbook` command in the task, so `checkMode: true` with `diff: true` reports what the playbook would change without applying it.

### Install Galaxy collections and Python packages

When your playbooks use Galaxy collections or Python libraries that the image doesn't include, declare them on the task with `galaxyDependencies` and `pythonDependencies`. For example, if you extend the playbook with the `community.general.json_query` filter, it needs the `community.general` collection and the `jmespath` package:

```yaml
id: system_report
namespace: company.team

tasks:
  - id: system_info
    type: io.kestra.plugin.ansible.cli.AnsibleCLI
    namespaceFiles:
      enabled: true
    galaxyDependencies:
      - community.general
    pythonDependencies:
      - jmespath
    outputFiles:
      - system_info.json
    containerImage: cytopia/ansible:latest-tools
    commands:
      - ansible-playbook -i inventory.ini system_info.yml
```

Kestra installs them before the commands run and caches the result in internal storage. The next execution with the same dependencies, container image, and task runner restores the cache instead of reinstalling, and logs `Restored Ansible dependencies from cache`. A `requirements.yml` or `requirements.txt` added through Namespace Files or `inputFiles` is installed and cached the same way.

The cache expires after `dependencyCacheTtl` (default `P7D`). Its key does not track new releases of unpinned dependencies or a new image behind a floating tag such as `latest`, so pin exact versions (for example, `jmespath==1.0.1`) and image tags if you need a predictable install. Set `dependencyCacheEnabled: false` to install fresh on every run.

### Run it with Ansible Runner

The [Ansible Runner task](/plugins/plugin-ansible/io.kestra.plugin.ansible.runner.ansiblerunner) runs the same playbook through `ansible-runner` inside an Ansible Execution Environment image. Use it when you want typed `project` and `inventory` properties instead of hand-written commands, and structured run results as task outputs. By default, it runs `ghcr.io/ansible/community-ansible-dev-tools`, a Fedora-based image that runs as root. Set `containerImage` to use another Execution Environment.

With the same Namespace Files, point `project.playbook` and `inventory.file` at the playbook and inventory. Extra variables can come from files as well as inline values. Add a `vars/audit.yml` Namespace File that raises the minimum Python version:

```yaml
python3_min_version: "3.12.0"
```

Then load it with `runnerEnv.extraVarsFiles`:

```yaml
id: system_report_runner
namespace: company.team

tasks:
  - id: system_info
    type: io.kestra.plugin.ansible.runner.AnsibleRunner
    containerImage: ghcr.io/ansible/community-ansible-dev-tools:v26.11.1
    namespaceFiles:
      enabled: true
    project:
      playbook: system_info.yml
    inventory:
      file: inventory.ini
    runnerEnv:
      extraVarsFiles:
        - vars/audit.yml
    outputFiles:
      - system_info.json
    logsMode: SUMMARY
```

Ansible extra variables take precedence over the `vars` block in the playbook, so this run checks Python against `3.12.0` instead of `3.11.0`. Files listed in `extraVarsFiles` accept JSON or YAML from the working directory, Namespace Files (`nsfile://company.team/vars/audit.yml`), or internal storage (`kestra:///...`). Kestra merges them in order, and inline `runnerEnv.extraVars` values override keys from the files. Values under sensitive key names such as `token`, `secret`, or `vault` are masked in logs.

`runnerEnv` also holds `envVars`, `passwords`, `sshKey`, `vaultPassword` (plugin-ansible 3.1.0 or later), and `vaultIds` and `vaultPasswordFile` (plugin-ansible 3.2.0 or later). The task-level `env` property sets the container's environment variables. In plugin-ansible versions before 3.0.0, these runner options were nested under `env` instead.

`inventory.file` also accepts a Namespace File URI, so the task can read the inventory without `namespaceFiles`, including an inventory shared from another namespace:

```yaml
    inventory:
      file: nsfile://company.shared/inventories/production.ini
```

Use `nsfile:///inventory.ini` for a file in the flow's own namespace. A file in another namespace must be allowed for the flow's namespace. See [file access](../../06.concepts/file-access/index.md) for the URI forms.

`logsMode: SUMMARY` streams plays, tasks, failures, and the recap instead of every output line. After the run, the task outputs include:

- `status` and `rc`: the final run status (`successful`, `failed`, or `timeout`) and return code.
- `failures`, `failedHosts`, and `stats`: failure counts and per-host statistics.
- `resultsUri`: a `results.json` report in internal storage with the status, summary, and failed hosts and tasks.
- `artifactsUri`: a ZIP archive of the raw `ansible-runner` job events.
- `outputFiles`: the captured `system_info.json`.

`ansible-runner` runs the playbook from its `runner/project` directory, so the report is keyed by that path. Reference it downstream with `{{ outputs.system_info.outputFiles['runner/project/system_info.json'] }}`, for example as the `from` value in the S3 upload below.

By default, the task fails when the run status is not `successful`. Set `failOnErrors: false` to let downstream tasks inspect `failedHosts` instead.

As with the Ansible CLI task, each playbook task appears as its own task run in the execution's **Gantt** and **Logs** tabs, with its duration, its status, and the results of each host.

#### Use Ansible Vault

This section requires plugin-ansible 3.1.0 or later.

`extraVarsFiles` doesn't accept Ansible Vault content. The task parses these files itself and can't decrypt them, so it fails before the run starts if a file is encrypted as a whole (it starts with `$ANSIBLE_VAULT`) or holds inline `!vault` values. Pass those values through `runnerEnv.extraVars` with the [`secret()` function](../../expressions/04.functions/02.data-access/index.mdx#secret) instead, or let Ansible decrypt it with one of the Vault options below.

For the second option, keep the encrypted file in the project and load it from the playbook, for example with `vars_files`:

```yaml
- hosts: all
  vars_files:
    - vars/secrets.yml
  tasks:
    - name: Use a decrypted value
      ansible.builtin.debug:
        msg: "db_password has {{ db_password | length }} characters"
```

Then set the Vault password on the task:

```yaml
    runnerEnv:
      vaultPassword: "{{ secret('ANSIBLE_VAULT_PASSWORD') }}"
    idleTimeout: PT10M
```

`vaultPassword` decrypts Vault-encrypted playbooks, vars files, and inline `!vault` values that Ansible reads, and the password is masked in logs. It covers the default vault ID. Set `timeout` or `idleTimeout` on the task, because `ansible-runner` waits on an unanswered Vault prompt until the job times out.

From plugin-ansible 3.2.0, two more options cover other Vault setups.

For vaults encrypted with labels (`--vault-id`), map each label to its password with `vaultIds`:

```yaml
    runnerEnv:
      vaultIds:
        dev: "{{ secret('ANSIBLE_VAULT_DEV') }}"
        prod: "{{ secret('ANSIBLE_VAULT_PROD') }}"
```

Labels can contain letters, digits, `_`, `.`, and `-`, and can't start with `.` or `-`. You can set `vaultIds` alongside `vaultPassword`, which still covers the default vault.

To read the default vault's password from a file, set `vaultPasswordFile` to a working directory path, a Namespace File, or an internal storage URI:

```yaml
    runnerEnv:
      vaultPasswordFile: nsfile:///vault/client.sh
```

A file whose first line starts with `#!` runs as a vault client script, for example one that fetches the password from a secret manager. Any other file is read as the password. Kestra masks a password read from a file, but it can't mask the output of a script. The container must run as root or as the worker's user, and the default image runs as root. `vaultPasswordFile` can be combined with `vaultIds` but not with `vaultPassword`: setting both fails before the run starts.

### Upload the report to S3

Extend the Namespace File flow with an [S3 Upload task](/plugins/plugin-aws/aws-s3/io.kestra.plugin.aws.s3.upload) and store credentials in [secrets](../../06.concepts/04.secret/index.md):

```yaml
id: system_report_to_s3
namespace: company.team

tasks:
  - id: system_info
    type: io.kestra.plugin.ansible.cli.AnsibleCLI
    namespaceFiles:
      enabled: true
    outputFiles:
      - system_info.json
    containerImage: cytopia/ansible:latest-tools
    commands:
      - ansible-playbook -i inventory.ini system_info.yml

  - id: upload_output_to_s3
    type: io.kestra.plugin.aws.s3.Upload
    region: "{{ secret('AWS_DEFAULT_REGION') }}"
    accessKeyId: "{{ secret('AWS_ACCESS_KEY_ID') }}"
    secretKeyId: "{{ secret('AWS_SECRET_KEY_ID') }}"
    bucket: "{{ secret('S3_BUCKET_NAME') }}"
    key: "system_reports/{{ execution.id }}/system_info.json"
    from: "{{ outputs.system_info.outputFiles['system_info.json'] }}"
```

![S3 Bucket Upload](./ansible-s3-upload.png)

The `upload_output_to_s3` task pushes the generated JSON to S3 using secrets for credentials and bucket name; reuse `outputFiles` expressions anywhere you need the file.

### Add a Slack notification

To include a separate notification to the relevant channels, add the [Slack Incoming Webhook task](/plugins/plugin-slack/slack-notifications/io.kestra.plugin.slack.notifications.slackincomingwebhook) after the upload with a message alerting that "Machine X" had outdated software and patched an upgrade. You can swap Slack for any other notifier in the Plugin catalog or chain multiple notifications if needed:

```yaml
  - id: slack_notification
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK_URL') }}"
    messageText: "Machine `{{ flow.id }}` had outdated Python and an upgrade took place during execution `{{ execution.id }}`. Report available at S3: `{{ outputs.upload_output_to_s3.key }}`"
```

![Slack Notification](./ansible-slack-notification.png)

### Trigger it (scheduled or event-driven)

Lastly, add a trigger so the flow runs automatically — either on a schedule ([Schedule trigger](../../05.workflow-components/07.triggers/01.schedule-trigger/index.md)) or from an external event ([Webhook trigger](../../05.workflow-components/07.triggers/03.webhook-trigger/index.md)):

```yaml
triggers:
  - id: nightly_audit
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 2 * * *"   # every night at 2 AM

  # Or, event-driven example (e.g., HTTP webhook from your MDM/ITSM):
  # - id: mdm_webhook
  #   type: io.kestra.plugin.core.http.Webhook
```

A trigger allows you to build a historical log of machine health in S3 and Slack without manual runs.

### Wrap up

Ansible handles host-level automation — collecting facts, checking software package versions, remediating with the right package manager, and so much more. Kestra now orchestrates the run, stores secrets, uploads the JSON report to S3, and notifies Slack (or your preferred channel) so teams see when upgrades occur. Together they scale this cross-platform playbook from one laptop to a fleet, with repeatable runs and downstream integrations ready to consume the results.

If your playbooks handle sensitive data such as credentials or connection strings, see [Declare Explicit Outputs in Ansible Playbooks](../ansible-explicit-outputs/index.md) to control exactly what appears in `vars.outputs`.
