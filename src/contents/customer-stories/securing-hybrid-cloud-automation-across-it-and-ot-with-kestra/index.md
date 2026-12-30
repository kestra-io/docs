---
title: A Fortune 500 Industrial Company Gives Each OT Domain Its Own Automation Platform, With Kestra Replacing VMware Aria Automation
rank: 1
description: A Fortune 500 industrial company rebuilt its hybrid cloud automation so that no control plane spans two OT domains. Each domain runs its own Kestra, and VMware Aria Automation is retired.
metaTitle: "Fortune 500 Industrial Company & Kestra: One Automation Platform per OT Domain"
metaDescription: A Fortune 500 industrial company rebuilt its hybrid cloud automation so that no control plane spans two OT domains. Each domain runs its own Kestra, and VMware Aria Automation is retired.
heroImage: ./hero.jpg
featuredImage: ./hero.jpg
logo: ./logo.svg
logoDark: ./logo-dark.svg
tasks: 
  - io.kestra.plugin.ansible.cli.AnsibleCLI
  - io.kestra.plugin.scripts.python.Script
  - io.kestra.plugin.scripts.powershell.Script
  - io.kestra.plugin.servicenow.Get
  - io.kestra.plugin.git.SyncFlows
kpi1: |
  4 OT + 1 IT
  isolated automation platforms
  no control plane spans two domains
kpi2: |
  30× faster
  time to deliver
  six days, where it took six months
kpi3: |
  –90%
  licensing cost
  compared with Aria Automation
quote: We eliminated the high cost and risk of VMware vRA.  What used to take 6
  months now takes 6 days with Kestra!
quotePerson: Principal Hosting
quotePersonTitle: ""
industry: Heavy Industry
headquarter: Australia
region: Australia
companySize: "5,000+"
solution: Hybrid cloud automation rebuilt as one isolated platform for each OT domain, replacing VMware Aria Automation
tagline: Global Fortune 500 heavy industry manufacturer
companyName: Fortune 500 Company
useCase: Server provisioning, decommissioning and alert remediation, with one isolated orchestrator for each OT domain
useCaseShort: Infrastructure Orchestration
cta: "What would your security team say if no automation control plane spanned two OT domains?"
intro: A Fortune 500 industrial company rebuilt its hybrid cloud automation so that each OT domain runs its own isolated platform. Kestra replaced VMware Aria Automation, and Ansible, Python and ServiceNow stayed in place.
deployment: Self-hosted · Kestra Enterprise
---

## A cyber requirement that one orchestrator could not meet

The company's Hybrid Cloud Automation team runs provisioning, decommissioning and remediation workflows across virtualization platforms and IT service management. For years VMware Aria Automation was the orchestration front end.

Two things changed. The licensing cost stopped matching the value. And a cybersecurity realignment of the OT tenancies set a rule the old design could not follow.

> "One of these cyber requirements is no control plane shall span any of them, it could be six separate control planes."

## One Kestra for each OT domain

The team turned the rule into its architecture. Each OT domain gets its own self-hosted Kestra, and the IT side gets another.

![How the company uses Kestra: ServiceNow requests, monitoring alerts and engineers start flows on a separate Kestra instance for each OT domain, which clone servers, run Ansible and update ServiceNow](./architecture.webp)

**Isolated by design.** Each instance is deployed for one asset and can run air-gapped. Remote workers keep execution on site, traffic follows the approved OT network zones, access goes through Active Directory with least-privilege roles, and audit events go to Splunk.

**The existing tools kept their jobs.** Ansible still does the heavy lifting, API integrations are written in Python, ServiceNow approves the work and Splunk holds the audit trail. Kestra took over the orchestration only.

> "Ansible output parsing was a massive win, it's deterministic and made our life so much easier."

**Server provisioning.** A flow clones a server from a vCenter template, runs an Ansible playbook that joins it to the domain and installs the agents, then creates the entry in the ServiceNow CMDB. Decommissioning runs the same way once ServiceNow approves it.

**Alert remediation.** An alert from Splunk or SCOM, such as a server at 100% CPU, starts triage and remediation steps, and the flow [updates the incident in ServiceNow](/resources/infrastructure/servicenow-automation).

**Workflows as software.** Flows, their scripts and their tests are synced from Git, so a change is versioned and reviewed before it runs. Engineers start a flow from a form with dynamic dropdowns.

> "Everything come from the UI with dynamic dropdown and then the magic green button and off we go."

## Aria Automation retired, and a second team moving in

- **Four OT platforms and one IT platform run in isolation.**
- **An automation is delivered in six days**, where it took six months.
- **Licensing costs 90% less** than Aria Automation.
- **A disruptive automation stays inside its asset boundary**, and a domain can be isolated during a cyber event.
- **Errors are readable.** A native Python runtime shows the failure, where the old tool gave an ambiguous message.
- **Aria Automation was retired in the first half of 2026**, after both ran side by side.

A second infrastructure team has since started moving its Ansible automations onto Kestra. Its first automations run in production, each one a Kestra flow that [wraps an existing playbook](/orchestration/ansible), and the team plans to finish the move by mid-2027.

The approach the first team followed, from inventorying the estate to retiring vRA, is written up in our [vRA to Kestra migration guide](/resources/migration/vra).

## Kestra in the stack

<div class="stack-row">
<span class="stack-pill">Kestra Enterprise</span>
<span class="stack-pill">Remote workers</span>
<span class="stack-pill">Ansible</span>
<span class="stack-pill">Python</span>
<span class="stack-pill">PowerShell</span>
<span class="stack-pill">ServiceNow</span>
<span class="stack-pill">Splunk</span>
<span class="stack-pill">vCenter</span>
<span class="stack-pill">Git</span>
</div>
