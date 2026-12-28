---
title: "How to Run a PowerShell Script from Task Scheduler"
description: "Set up a scheduled PowerShell script in the Task Scheduler window or with Register-ScheduledTask, choose the account it runs under, make failures visible, and run the same script on several Windows servers."
metaTitle: "Run a PowerShell Script from Task Scheduler: GUI and Code"
metaDescription: "Run a PowerShell script from Task Scheduler with the GUI or Register-ScheduledTask, pick the right account, get real exit codes, and scale to many servers."
tag: "infrastructure"
date: 2026-12-23
slug: "powershell-task-scheduler"
related:
  - windows-task-scheduler-alternatives
  - powershell-automation-alternatives
  - active-directory-automation
faq:
  - question: "Can a scheduled task run a PowerShell script?"
    answer: "Yes. Set the task's program to `powershell.exe` and pass the script in the arguments, for example `-NoProfile -ExecutionPolicy Bypass -File \"C:\\Scripts\\report.ps1\"`. Do not put the `.ps1` file in the program field: Windows opens it with its associated application instead of running it."
  - question: "How do I run a PowerShell scheduled task with parameters?"
    answer: "Add the parameters after the script path, for example `-File \"C:\\Scripts\\report.ps1\" -Region EU -Days 7`. Everything after the path goes to the script. `-File` cannot pass an array, so send a comma-separated string and split it in the script."
  - question: "How do I run a PowerShell script as administrator from Task Scheduler?"
    answer: "Use an account that is an administrator on the machine and tick `Run with highest privileges` on the General tab. In PowerShell, add `-RunLevel Highest` to `New-ScheduledTaskPrincipal`. Leave it off when the script does not need those rights."
  - question: "Is -ExecutionPolicy Bypass safe in a scheduled task?"
    answer: "It applies only to the PowerShell process the task starts. Microsoft does not treat the execution policy as a security boundary, so the real protection is elsewhere: restrict who can edit the script and its folder, and give the task's account only the rights it needs."
  - question: "Why does my scheduled PowerShell script not run?"
    answer: "The usual causes are a relative path, a mapped drive the task's account cannot see, or an account without rights on the script or the network share. Run the task by hand from Task Scheduler, read its Last Run Result, and add `Start-Transcript` to the script to see where it stops."
---

To run a PowerShell script from Task Scheduler, create a task that starts `powershell.exe` with the arguments `-NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\report.ps1"`, then choose a trigger and an account. You can do it in the Task Scheduler window or with `Register-ScheduledTask`. Use the full path to the script, and have the script return an exit code: Task Scheduler can report a task as completed when the script inside it failed.

## Before you schedule: three checks

1. Save the script as a `.ps1` file and run it by hand, ideally with the account the task will use.
2. Replace relative paths with full ones. For network files, use the UNC path (`\\server\share`): [each logon session has its own drive letters](https://learn.microsoft.com/en-us/windows/win32/services/services-and-redirected-drives), so the `Z:` drive you see may not exist for the task.
3. Note which PowerShell you tested with. Windows PowerShell is `powershell.exe`, PowerShell 7 is `pwsh.exe`, and some modules only work in one of them.

## Run a PowerShell script from Task Scheduler (GUI)

1. Open Task Scheduler and click **Create Task**. **Create Basic Task** hides the account and security options.
2. On **General**, name the task and pick the account. Select **Run whether user is logged on or not** for a server job. Tick **Run with highest privileges** only if the script needs administrator rights.
3. On **Triggers**, click **New** and set the schedule.
4. On **Actions**, click **New**, keep **Start a program**, and fill in the three fields:
   - Program/script: `powershell.exe`
   - Add arguments: `-NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\report.ps1"`
   - Start in: `C:\Scripts`, without quotes
5. On **Settings**, tick **Run task as soon as possible after a scheduled start is missed** if the server may be off at that time.
6. Save, right-click the task, and choose **Run**. Check what the script produced as well as the status shown in the list.

| Argument | What it does |
|---|---|
| `-NoProfile` | Skips the profile scripts, so the run does not depend on someone's personal settings |
| `-ExecutionPolicy Bypass` | Lets this one process run the script whatever the machine's policy |
| `-File "path"` | Runs the script and keeps its exit code. It must come last: what follows the path goes to the script |
| `-Region EU` | Example of a script parameter, placed after the path |

`Bypass` often worries security teams. Microsoft's documentation says the execution policy [is not a security boundary](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_execution_policies), since users can get around it. Restricting who can edit `C:\Scripts` protects you more than changing this argument.

## Create the scheduled task with PowerShell

The same task in code can be reviewed, kept in Git, and registered again on another machine. Run this in an elevated session:

```powershell
$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\Scripts\report.ps1"' `
  -WorkingDirectory 'C:\Scripts'

$trigger = New-ScheduledTaskTrigger -Daily -At '6:00AM'

$principal = New-ScheduledTaskPrincipal -UserId 'NT AUTHORITY\SYSTEM' -LogonType ServiceAccount

$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable `
  -MultipleInstances IgnoreNew `
  -ExecutionTimeLimit (New-TimeSpan -Hours 1)

Register-ScheduledTask -TaskName 'Daily report' -Action $action -Trigger $trigger `
  -Principal $principal -Settings $settings
```

`SYSTEM` keeps the example short, but it has full rights on the machine. Give a script that only reads files or calls an API a less privileged account.

Set the time limit yourself. Without `-ExecutionTimeLimit`, [the default is three days](https://learn.microsoft.com/en-us/powershell/module/scheduledtasks/new-scheduledtasksettingsset), which is a long time for a stuck script to go unnoticed.

### Triggers

| Schedule | Trigger |
|---|---|
| Every day | `New-ScheduledTaskTrigger -Daily -At '6:00AM'` |
| Monday and Thursday | `New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday, Thursday -At '6:00AM'` |
| At startup | `New-ScheduledTaskTrigger -AtStartup` |
| When a user logs on | `New-ScheduledTaskTrigger -AtLogOn` |
| Every 15 minutes | `New-ScheduledTaskTrigger -Once -At '6:00AM' -RepetitionInterval (New-TimeSpan -Minutes 15)` |

The cmdlet has no monthly option. Create a monthly trigger in the window, or run the task daily and let the script exit on the other days.

### List, run, change and delete a task

```powershell
Get-ScheduledTask -TaskName 'Daily report'            # definition and state
Get-ScheduledTaskInfo -TaskName 'Daily report'        # last run and its result
Start-ScheduledTask -TaskName 'Daily report'          # run it now
Set-ScheduledTask -TaskName 'Daily report' -Trigger (New-ScheduledTaskTrigger -Daily -At '7:00AM')
Unregister-ScheduledTask -TaskName 'Daily report'     # delete it
```

## Which account should run the task

Many scripts that work by hand and fail on schedule have an account problem.

| Account | Password | Network access | Use it for |
|---|---|---|---|
| User, password stored | Saved with the task, to update when it changes | Yes, as that user | Scripts that read a share or call another server |
| User, **Do not store password** ticked | Not saved | None | Local work under a named account |
| `SYSTEM` | None | As the computer account | Local administration |
| Group managed service account (gMSA) | Managed by Active Directory | Yes, as that account | Domain servers, several machines sharing one account |

The second row catches people out. That checkbox is the S4U logon type, and [it gives no access to the network or to encrypted files](https://learn.microsoft.com/en-us/windows/win32/taskschd/principal-logontype). The task starts on time, then fails on the first `\\server\share` it touches.

A gMSA is usually the best choice in a domain, because nobody has to handle its password. It needs some preparation in the directory, which can join your other [Active Directory automation](/resources/infrastructure/active-directory-automation).

## Why the task says it completed but the script did nothing

Task Scheduler watches the process it started. If `powershell.exe` opens, hits an error, prints it to a window nobody sees, and closes with code 0, the task completed.

| Symptom | Cause | Fix |
|---|---|---|
| A failure is reported as a success | By default PowerShell reports many errors and carries on | Set `$ErrorActionPreference = 'Stop'` and end with an explicit exit code |
| Your own exit codes all become 1 | The task uses `-Command` | Use `-File`, which [keeps the code passed to `exit`](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.core/about/about_powershell_exe) |
| Works by hand, fails on schedule | Mapped drive, relative path, or another account | UNC path, **Start in** filled in, test with the task's account |
| A run is missing after a reboot | The server was off at the scheduled time | `-StartWhenAvailable` |
| A run is missing while another was active | The rule for overlapping runs | Choose `IgnoreNew`, `Queue` or `Parallel` with `-MultipleInstances` |

This skeleton handles the first case and leaves a log behind:

```powershell
$ErrorActionPreference = 'Stop'
$exitCode = 0
Start-Transcript -Path "C:\Scripts\logs\report-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"

try {
    Copy-Item 'C:\Reports\daily.csv' '\\fileserver\reports\'
}
catch {
    Write-Output "Failed: $_"
    $exitCode = 1
}
finally {
    Stop-Transcript
}

exit $exitCode
```

Programs such as `robocopy` or `sqlcmd` do not trigger the `catch` block when they return an error code. Test `$LASTEXITCODE` after calling them.

Two values of Last Run Result look like errors and are only states: `0x41301` means the task is running, and `0x41303` that it has not run yet.

## Run the same script on several Windows servers

One option is to register the task on each server. The task cmdlets accept remote sessions, so you can do it from one place, once the script has been copied to every machine:

```powershell
$sessions = New-CimSession -ComputerName 'srv-app-01', 'srv-app-02', 'srv-sql-01'

Register-ScheduledTask -TaskName 'Daily report' -Action $action -Trigger $trigger `
  -Principal $principal -Settings $settings -CimSession $sessions
```

This is fine for a handful of servers. Each one keeps its own history, so finding out which run failed last night means asking all of them.

The other option is a single task on one machine that sends the script out:

```powershell
Invoke-Command -ComputerName 'srv-app-01', 'srv-app-02', 'srv-sql-01' -FilePath 'C:\Scripts\report.ps1'
```

You now have one schedule and one copy of the script, and PowerShell contacts up to 32 servers at a time by default. The task still returns a single result for the whole group, and running it again repeats the work on the servers that had succeeded.

Remoting also changes what the script can reach. Once it runs on a remote server, it cannot use your credentials to open a share on a third one. Microsoft calls this [the second hop](https://learn.microsoft.com/en-us/powershell/scripting/security/remoting/ps-remoting-second-hop) and compares the ways around it.

## Schedule PowerShell scripts across servers with Kestra

One financial company schedules more than 40 PowerShell tasks from a single Kestra instance on Windows. Its scripts and SQL Server jobs used to be spread across tools; the team wanted every department's failures and alerts in one place.

Kestra is an open source orchestration platform. The schedule, the list of servers, and the script go in one YAML file, called a flow. This one collects free disk space from three servers every weekday at 6 a.m.:

```yaml
id: disk_report_fleet
namespace: company.team

inputs:
  - id: servers
    type: ARRAY
    itemType: STRING
    defaults: ["srv-app-01.example.com", "srv-app-02.example.com", "srv-sql-01.example.com"]

tasks:
  - id: each_server
    type: io.kestra.plugin.core.flow.Loop
    values: "{{ inputs.servers }}"
    concurrencyLimit: 5
    tasks:
      - id: disk_report
        type: io.kestra.plugin.scripts.powershell.Commands
        beforeCommands:
          - Install-Module -Name PSWSMan -RequiredVersion 3.0.0 -Force -Scope AllUsers
          - Enable-PSWSMan -Force
        env:
          SERVER: "{{ item.value }}"
          REMOTE_USER: "{{ secret('WINRM_USER') }}"
          REMOTE_PASSWORD: "{{ secret('WINRM_PASSWORD') }}"
        inputFiles:
          report.ps1: |
            $ErrorActionPreference = 'Stop'
            $password = ConvertTo-SecureString $env:REMOTE_PASSWORD -AsPlainText -Force
            $cred = [pscredential]::new($env:REMOTE_USER, $password)
            Invoke-Command -ComputerName $env:SERVER -Authentication Negotiate -Credential $cred -ScriptBlock {
              Get-Volume | Where-Object DriveLetter | Select-Object DriveLetter, SizeRemaining, Size
            }
        commands:
          - ./report.ps1
        timeout: PT10M
        retry:
          type: constant
          interval: PT1M
          maxAttempts: 3

triggers:
  - id: every_morning
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 6 * * 1-5"
    timezone: America/New_York

errors:
  - id: alert
    type: io.kestra.plugin.slack.notifications.SlackIncomingWebhook
    url: "{{ secret('SLACK_WEBHOOK_URL') }}"
    payload: |
      {"text": "Disk report failed. Execution {{ execution.id }}"}
```

Each server gets its own run, with its own logs. If `srv-sql-01` does not answer, only that server is retried, up to three attempts in total, and Slack gets one message if it still fails. The password comes from a [secret](/docs/concepts/secret), and the [Schedule trigger](/docs/workflow-components/triggers/schedule-trigger) sets the time zone.

By default, the [PowerShell plugin](/plugins/plugin-script-powershell) runs `pwsh` in a Linux container, and the script reaches the Windows servers over WinRM, which must be enabled on them. A script that needs Windows PowerShell or a local module can run on Windows itself: [install Kestra on that machine](/docs/installation/windows) and use the Process task runner. To send tasks from a central Kestra to several Windows machines without remoting, use [worker groups](/docs/enterprise/scalability/worker-group), an Enterprise feature. The [PowerShell guide](/docs/how-to-guides/powershell) covers script files, outputs, and metrics.

For one or two servers whose scripts do not depend on each other, Task Scheduler is enough, provided someone looks at the results. If you have outgrown it, compare the [alternatives to Windows Task Scheduler](/resources/infrastructure/windows-task-scheduler-alternatives). If the scripts themselves are getting hard to maintain, start with the [alternatives to PowerShell automation](/resources/infrastructure/powershell-automation-alternatives).
