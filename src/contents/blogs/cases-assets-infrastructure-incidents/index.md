---
title: "Kestra Enterprise Cases and Assets: Infrastructure Incidents from Detection to Resolution"
description: "Use Cases and Assets in Kestra Enterprise to run infrastructure incidents end to end, on any virtualization platform and with any ITSM tool, shown here with VMware vSphere, ServiceNow, and Ansible."
date: 2026-12-07T00:00:00
category: Solutions
author:
  name: Martin-Pierre Roset
  linkedin: https://www.linkedin.com/in/martin-pierre-roset/
  image: "mproset"
image: ./main.webp
---

An infrastructure incident usually spans four tools: the monitoring that raised it, the ITSM ticket that tracks it, the virtualization console where someone looks at it, and the playbook that fixes it.

[Cases](/docs/enterprise/governance/cases) and [Assets](/docs/enterprise/governance/assets) in Kestra Enterprise connect them. Assets hold the inventory of hosts, datastores, services, and VMs. A case tracks each incident next to the executions that found it and fixed it, carries the ticket number, and offers the remediation flow as a button. Everything in this post runs on Kestra Enterprise.

The example uses VMware vSphere, ServiceNow, and Ansible. Swapping the inventory script and a few tasks moves the same loop to Proxmox, Nutanix, or OpenStack, and to Jira or Zendesk on the ticket side. It follows the rules an SRE team would set for incident handling:

- hypervisor events open a case within seconds, and a scheduled sweep catches drift and anything an event missed
- one case per problem, routed to the team that owns the asset, with repeat detections counted instead of piling up
- a ticket in the ITSM tool for every case, kept in step in both directions
- fixes run from the case, with an approval from the owning team when the fix could undo something deliberate
- cases that resolve themselves once the check passes again, and escalate when nobody acknowledges them

:::alert{type="info"}
Kestra doesn't replace your monitoring tool or your CMDB. Detection here comes from vCenter events and checks, ServiceNow stays the system of record for tickets, and Kestra runs the loop between them: the case, the fix, the approval, and the resolution.
:::

![Five open cases in Kestra: snapshot sprawl, a host in maintenance mode without a planned window, a disconnected ESXi host, a production VM powered off, and both members of a tier-1 service on one host, with their severities, SLA state, and assignee groups](./cases-open.webp)

## The estate as assets

The `vsphere_inventory` flow runs a Python task that reads vCenter through [`govc`](https://github.com/vmware/govmomi), VMware's vSphere CLI. With `assets.enableAuto` on, a script task can emit any number of assets in one line of output, so the task writes the whole estate at once:

```yaml
- id: collect
  type: io.kestra.plugin.scripts.python.Commands
  namespaceFiles:
    enabled: true
  env:
    VSPHERE_USERNAME: "{{ secret('VSPHERE_USERNAME') }}"
    VSPHERE_PASSWORD: "{{ secret('VSPHERE_PASSWORD') }}"
  assets:
    enableAuto: true
  commands:
    - python3 collect_inventory.py
```

Each VM becomes a `VM` asset with its power state, host, cluster, datastores, vCPUs, memory, and snapshot count as metadata. It is `partOf` its service and `related` to the host it runs on and the datastores it uses. Hosts are part of their cluster, and clusters part of the datacenter. The service, environment, tier, and owning team come from vCenter custom attributes, so the inventory follows whatever the vSphere team already maintains.

```python
{"id": "par1.vm.pg-primary-01", "type": "io.kestra.plugin.ee.assets.VM",
 "owner": "group:dba", "partOf": {"id": "par1.service.prod.billing-db", "role": "member"},
 "related": [{"id": "par1.host.esx-prod-01", "role": "runs-on"},
             {"id": "par1.ds.ds-prod-nfs-01", "role": "storage"}],
 "assetActions": [
     {"namespace": "infra.vsphere", "flowId": "action_power_on_vm", "label": "Power on",
      "when": [{"field": "metadata.state", "operator": "NOT_EQUAL_TO", "value": "poweredOn"}]},
     {"namespace": "infra.vsphere", "flowId": "action_snapshot_vm", "label": "Take snapshot"}],
 "metadata": {"state": "poweredOff", "env": "prod", "tier": "1", "service": "billing-db", ...}}
```

The lab estate gives 28 assets: one datacenter, two clusters, five ESXi hosts, two NFS datastores, seven services, and eleven VMs. The padlocks mark assets under a maintenance lock, covered further down.

![The Assets list in Kestra with the PAR1 datacenter, its clusters, datastores, ESXi hosts, services, and VMs, each with its type and metadata, and two assets locked](./assets-list.webp)

![The dependencies graph of the pg-primary-01 VM asset in Kestra, with the inventory flow at the center and the VM linked to its host, its datastore, and its billing-db service](./asset-dependencies.webp)

The `assetActions` entry puts flows on the asset page. Its `when` condition offers **Power on** only while the VM is not running.

![The Actions dialog on the pg-primary-01 asset page, offering Power on and Take snapshot](./asset-actions.webp)

## Five checks

The same task compares what it read against the rules for production:

| Finding | Severity | Routed to | Fix offered on the case |
|---|---|---|---|
| Production VM not powered on | tier 1 Critical, tier 2 High, tier 3 Medium | the VM's owning team | Power on VM, approved by that team for tier 1 |
| ESXi host disconnected | Critical | platform on-call | Reconnect host (Ansible) |
| Host in maintenance mode without a planned window | Medium | platform on-call | Exit maintenance mode (Ansible) |
| Production VM with three or more snapshots | Low | the VM's owning team | Keep the latest snapshot only |
| All running members of a tier-1 service on one host | High | the service's owning team | Spread members across hosts |

Each finding has a key, for example `vm-down.pg-primary-01` or `anti-affinity.public-api`.

## Events first, a sweep for the rest

Waiting for a schedule is too slow for a production database that just went down, so detection starts from vCenter events. The VMware plugin's `vcenter.Trigger` covers VM power events, with `eventType: VM_POWERED_OFF` polled every 30 seconds. A second flow, `vcenter_events`, reads vCenter's event log every 30 seconds for the events the plugin trigger doesn't cover: a host losing its connection or coming back, a host entering or leaving maintenance mode, a VM migrating to another host, a VM powering back on. It keeps its position in the log in the KV store, so a restart picks up where it stopped. Neither flow holds a rule of its own. On a relevant event, both run the inventory, where all the rules live. In this run, the case for a powered-off `pg-primary-01` opened 26 seconds after the VM went down, and a vMotion that put both `public-api` gateways on the same host got its case in the same time.

The schedule stays, every 15 minutes. It catches the drift no single event describes, such as snapshots piling up, and anything an event missed while Kestra or vCenter restarted. It also confirms recovery, since a case only resolves when a check sees vCenter report the normal state again.

## One case per problem, routed to its owner

A VM that stays down for an hour is seen by several checks, and it should still be one case with a readable history. Each run first sorts its findings. One that already has an open case only bumps a detection count and a last-seen time in the KV store, so the case timeline records changes and nothing else. New findings go to the `incident_open` subflow, where `CreateCase` takes the finding key as its `deduplicationKey` as a second guard:

```yaml
- id: case
  type: io.kestra.plugin.kestra.ee.cases.CreateCase
  auth:
    apiToken: "{{ secret('KESTRA_API_TOKEN') }}"
  linkMatchingExecutions: true
  deduplicationKey: "{{ inputs.finding.key }}"
  title: "{{ inputs.finding.title }}"
  severity: "{{ inputs.finding.severity }}"
  sla:
    acknowledgement: "{{ vars.sla[inputs.finding.severity].ack }}"
    resolution: "{{ vars.sla[inputs.finding.severity].resolve }}"
  assignees:
    groups:
      - "{{ inputs.finding.owner }}"
  assetIds:
    - "{{ inputs.finding.asset_id }}"
  labels:
    finding: "{{ inputs.finding.key }}"
    check: "{{ inputs.finding.category }}"
    service: "{{ inputs.finding.service }}"
  actions:
    - label: "{{ inputs.finding.action_label }}"
      namespace: infra.vsphere
      flowId: "{{ inputs.finding.action_flow }}"
    - label: Re-run the checks now
      namespace: infra.vsphere
      flowId: vsphere_inventory
```

The owner comes from the asset, so a down database goes to the `dba` group and a `public-api` placement problem to `platform`, while host problems go to `platform-oncall`. The SLA follows the severity: a Critical case must be acknowledged within 15 minutes and resolved within 4 hours, and a Low one within a day and a week. The labels become custom fields at the top of the case.

![The case for pg-primary-01 powered off: Critical, open, the finding, check, service and cluster fields, SLA countdowns, the ServiceNow incident INC0010016 as external ticket, the Power on VM and Re-run the checks now actions, the dba group as assignee, and the linked VM asset](./case-open.webp)

## The ticket stays in ServiceNow

The service desk works in ServiceNow, so every new case also opens a ServiceNow incident. The same subflow runs the ServiceNow plugin's `CreateIncident` task when the case was just created, mapping the case severity to impact and urgency and putting the case link in the description:

```yaml
- id: ticket
  type: io.kestra.plugin.servicenow.CreateIncident
  runIf: "{{ outputs.case.created }}"
  domain: "{{ secret('SERVICENOW_INSTANCE') }}"
  username: "{{ secret('SERVICENOW_USERNAME') }}"
  password: "{{ secret('SERVICENOW_PASSWORD') }}"
  shortDescription: "{{ inputs.finding.title }}"
  incidentDescription: |
    {{ inputs.finding.summary }}

    Kestra case: {{ vars.kestra_url }}/ui/{{ flow.tenantId }}/cases/{{ outputs.case.caseId }}
  impact: "{{ vars.snow_impact[inputs.finding.severity] }}"
  urgency: "{{ vars.snow_urgency[inputs.finding.severity] }}"
```

The incident number is then linked back to the case as its external ticket, so the case above shows `INC0010016`, and searching the Cases list by incident number finds it. On the ServiceNow side, the service desk sees one incident per case, with the priority set from the case severity:

![The ServiceNow incident list filtered on incidents opened by Kestra: six incidents for the run, from the disconnected host and the powered-off VMs to the snapshot sprawl and the public-api placement, with their priorities, all resolved, four by svc_kestra and two by the service desk](./servicenow-incidents.webp)

ServiceNow is the example here, and any ITSM tool with an API works the same way. Kestra has plugins for Jira, Zendesk, GitHub, GitLab, Linear, and HubSpot tickets, and an HTTP task covers the rest, so the `ticket` task and the sync flow change while the cases stay the same. Kestra Enterprise can also generate the ticket part for you: **Cases → Settings → External ticket automation** connects one of those systems and opens a ticket for every new case.

The sync works in both directions. When Kestra resolves a case, the incident is resolved with a resolution code and a note that links back to the case:

![ServiceNow incident INC0010016 for pg-primary-01, Critical priority from the case severity, the Kestra case link in the description, and the resolution written by Kestra Integration with the number of checks that saw the problem](./servicenow-incident.webp)

What happens on the case shows up in the incident too. A fix run from the case writes a work note with who ran it and what vCenter reports afterwards, and an escalation writes one when it raises the severity. Here is the activity of the incident for a powered-off `billing-worker-01`, from its opening by Kestra to the power on and the automatic resolution:

![The activity stream of ServiceNow incident INC0010020: opened by Kestra Integration with impact and priority set, a work note that admin@kestra.local ran Power on VM with the execution link and the poweredOn result, and the resolution with code and notes written by Kestra](./servicenow-activity.webp)

When the service desk resolves the incident first, the `servicenow_sync` flow notices within a minute and resolves the case with the ServiceNow resolution as its note. Here an engineer finished a BIOS update, took the host out of maintenance mode by hand, and closed the incident:

![The case for esx-stg-01 in maintenance mode, resolved with the note that INC0010017 was resolved in ServiceNow, quoting the resolution code and the engineer's notes](./case-from-servicenow.webp)

## The fix is a button on the case

Each case action is a flow. When someone runs it from the case, Kestra links the execution to the case and labels it with the case ID and the person who ran it, so the flow finds its target without any input. Host recovery is an Ansible playbook, so it can sit next to the team's other host procedures. It uses the `vmware.vmware` collection to read the host state, reconnect the host if vCenter lost it, take it out of maintenance mode if it was left there, and check the result. The case action runs it with the Ansible plugin, from a namespace file, with the vCenter credentials from Kestra secrets:

```yaml
- id: playbook
  type: io.kestra.plugin.ansible.cli.AnsibleCLI
  namespaceFiles:
    enabled: true
    include:
      - ansible/**
  env:
    VMWARE_HOST: "{{ vars.vsphere_server }}"
    VMWARE_USER: "{{ secret('VSPHERE_USERNAME') }}"
    VMWARE_PASSWORD: "{{ secret('VSPHERE_PASSWORD') }}"
  commands:
    - >-
      ansible-playbook -i localhost, ansible/host_recover.yml
      -e esxi_host={{ outputs.target.vars.host }}
      -e datacenter={{ vars.datacenter }}
```

Kestra shows each playbook task as its own task run, so the execution linked to the case shows every step of the playbook next to the Kestra tasks around it.

![The action_host_recover execution run from the case for esx-prod-02, labeled with the case ID, with the target task, the Ansible playbook task and its five playbook steps as task runs, the report task that commented on the case, and the recheck subflow](./ansible-gantt.webp)

The other actions follow the same pattern: `action_snapshot_cleanup` keeps the newest snapshot and deletes the older ones with `DeleteVmSnapshot`, and `action_rebalance_service` moves members of a tier-1 service to the least loaded other hosts of the cluster.

## A tier-1 VM needs its owner's approval

Reconnecting a disconnected host is always safe. Powering on a production database can undo a shutdown someone on the database team did on purpose, during a failover test or a migration. So the power-on action asks the owning team before it calls vCenter, with the [`Approval` task](/docs/enterprise/governance/approvals). For anything that is not a tier-1 production VM, `autoApprove` lets the action go through without waiting:

```yaml
- id: owner_approval
  type: io.kestra.plugin.core.flow.Approval
  title: "Power on {{ outputs.target.vars.vm_name }} ({{ outputs.target.vars.service }}, tier {{ outputs.target.vars.tier }})"
  autoApprove: "{{ outputs.target.vars.tier != '1' or outputs.target.vars.env != 'prod' }}"
  timeout: PT1H
  commentRequired: ON_DENY
  decisions:
    approve: Power it on
    deny: Keep it off
  assignment:
    groups:
      - "{{ outputs.target.vars.owner }}"
```

The request opens on the **Approvals** page, assigned to the `dba` group, with a link back to the incident. The incident case gets a comment that the action is waiting for approval, and a denial writes the reviewer's reason on the case.

![The approval request to power on pg-primary-01 (billing-db, tier 1): High, pending, the description with who asked and the incident link, the paused action_power_on_vm execution, and the Review button](./approval-request.webp)

Once a member of `dba` approved with a note that it was not a planned failover, the action powered the VM on with `StartVm`, checked that vCenter reports it `poweredOn`, and ran the checks again:

![The action_power_on_vm execution linked to its incident case and its approval, with the owner_approval task waiting one minute and nineteen seconds before power_on, verify, and recheck ran](./action-gantt.webp)

## The case closes itself

At the end of each inventory run, a reconcile step compares the open cases with the findings of that run. When a finding is gone, it resolves the case with a note that says which run saw it pass and how many checks had seen the problem, then resolves the ServiceNow incident. The timeline keeps the whole story, from the ticket to the approval and the power-on result.

![The resolved case for pg-primary-01: resolution Fixed with the note that the check passed again and two checks saw the problem, both SLAs met, the action execution linked, and the timeline from creation through the approval request and the power on to the resolution](./case-resolved.webp)

## Planned maintenance is a lock

Patching a host means putting it in maintenance mode, which the checks would report. Instead of keeping a silence list in another tool, the team locks the host asset in Kestra for the length of the window. While the lock holds, the inventory leaves that host's record alone and opens no case for it. Once the lock expires, a host still in maintenance mode is an incident again.

![The esx-stg-02 host asset locked until 12:55 PM by admin@kestra.local, with its metadata kept as it was before the window](./host-locked.webp)

## When nobody acknowledges

Cases record an `SLA_ACKNOWLEDGEMENT_BREACHED` event when a case passes its acknowledgement target. The `case_sla_escalation` flow reads those events from the Cases API every minute and keeps its position in the KV store. For each breach, it raises the severity one level and adds `platform-oncall` as a second assignee, with a note that says why, so someone new hears about it.

In this run, nobody acknowledged the `public-api` placement case within its 30-minute target. The breach was recorded at 11:21 AM. A minute later the case was Critical, assigned to `platform` and `platform-oncall`, and the escalation note said why.

![The public-api placement case, now Critical with its acknowledgement SLA overdue and assigned to platform and platform-oncall](./case-escalated.webp)

![The case timeline: acknowledgement SLA breached at 11:21 AM, severity changed from HIGH to CRITICAL at 11:22 AM, and platform-oncall assigned with the escalation note](./case-escalated-timeline.webp)

## Before you run it in production

A production rollout would add a few things the lab leaves out:

- Flap protection. Open a case only after a finding holds for a couple of minutes, and resolve only after it stays clear for as long, so a host that bounces doesn't open and close ten cases.
- Locks from change requests. Create the maintenance lock from an approved ServiceNow change, so every window has a record and nobody forgets to remove one.
- Automatic remediation for the safest fixes. Reconnecting a host can run on its own, with a limit on how many automatic fixes run per hour, since a burst usually means a bigger outage underneath.

## Not only vSphere

The vSphere-specific parts are the inventory script and the tasks inside the action flows. The rest of this post works the same on another hypervisor. To run the same loop on another platform, rewrite `collect_inventory.py` to read it and swap the tasks in the actions:

- Proxmox VE with the [Proxmox plugin](/plugins/plugin-proxmox)
- Nutanix with the [Nutanix plugin](/plugins/plugin-ee-nutanix)
- OpenStack with the [OpenStack plugin](/plugins/plugin-openstack)
- anything with an API or an Ansible collection, such as Hyper-V, XCP-ng, or a public cloud, through HTTP tasks or the Ansible plugin

An estate that runs several of these can keep them side by side as assets, with one set of cases and one ServiceNow queue.

## Next to Ansible Automation Platform and Aria Automation

Ansible Automation Platform runs Ansible well, with inventories, credentials, job templates, approval nodes in workflows, and Event-Driven Ansible for reacting to events. Kestra runs the playbook here too, as one task in the case action. What this loop adds around it is the incident record, a case with an SLA, an owner, an escalation path, a timeline, and a linked ticket, and the estate kept as assets with relations and locks. The same flow can call Python, an API, Terraform, or ServiceNow next to Ansible, so teams that don't write playbooks work on the same platform.

VMware Aria Automation is built around the VMware stack, with a self-service catalog, templates, and Orchestrator workflows. The flows in this post only touch vSphere in the inventory script and the actions, so the cases, assets, and approvals carry over to Proxmox, Nutanix, OpenStack, or a public cloud.


## Permissions

Every call from the flows to Kestra uses one service account, `svc-infra-automation`, with a role bound to the `infra` namespace only. The role can create and update cases, write assets, read and write the KV store, and run the action flows. A second, read-only role lets it look up the owning groups when it assigns a case. Reviewing an approval needs the `REVIEW` action on executions in the namespace, and membership in the group the request is assigned to.

On the ServiceNow side, the flows log in as `svc_kestra`, a user marked web service access only with the `itil` role to work on incidents and the `snc_basic_auth_api_access` role that recent ServiceNow releases require for password logins over the API. The Kestra API token, the vCenter credentials, and the ServiceNow credentials are Kestra secrets, and the vCenter certificate is checked against the internal CA on every call.

People run the case actions and review approvals under their own name, and the case timeline shows it next to what the automation did.

## How this lab runs

The vCenter in this post is VMware's vCenter simulator, `vcsim` from the [govmomi](https://github.com/vmware/govmomi) project. It answers the vSphere API with a datacenter, clusters, ESXi hosts, NFS datastores, VMs, custom attributes, snapshots, power operations, vMotion, and events, so the Kestra VMware plugin, `govc`, Ansible's `vmware.vmware` collection, and the flows talk to it as they would to a real vCenter. Incidents were caused with `govc`: a powered-off VM, a disconnected host, snapshots piling up, a VM moved next to its twin, and a host left in maintenance mode.

Pointing the flows at a production vCenter means changing three variables (server, port, CA certificate) and two secrets.

## Try it

- Read the [Cases](/docs/enterprise/governance/cases), [Assets](/docs/enterprise/governance/assets), and [Approvals](/docs/enterprise/governance/approvals) documentation.
- See what the [VMware plugin](/plugins/plugin-ee-vmware), the [ServiceNow plugin](/plugins/plugin-servicenow), and the [Ansible plugin](/plugins/plugin-ansible) cover, and [how Kestra replaces the legacy VMware automation layer](/blogs/control-vmware-with-kestra).
- Read what else is in [Kestra 2.1](/blogs/release-2-1).

Cases, Assets, and team approvals are part of Kestra Enterprise. To see this loop on your own estate and ITSM, [book a demo](/demo).
