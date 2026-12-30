---
title: "VMware Aria Automation Alternatives: 6 Ways to Replace VCF Automation (vRA)"
description: "Six alternatives to VMware Aria Automation, now VCF Automation, compared by what each one replaces: the request catalog, the vRO workflow engine, provisioning and day-2 actions."
metaTitle: "VMware Aria Automation (VCF Automation) Alternatives"
metaDescription: "Compare six alternatives to VMware Aria Automation (now VCF Automation): what each replaces in vRA and vRO, and what to decide before October 2027."
tag: infrastructure
date: 2026-05-15
lastUpdated: 2026-12-30
faq:
  - question: "What are the best alternatives to VCF Automation?"
    answer: "It depends on which part you need to replace. Kestra replaces the workflow engine (vRO) and the request forms, on any hypervisor. HPE Morpheus Enterprise is the closest to a full cloud management platform, Nutanix NCM Self-Service suits teams moving to Nutanix, Red Hat Ansible Automation Platform suits automation already written as playbooks, and HCP Terraform suits teams that provision everything with Terraform."
  - question: "What is VMware Aria Automation called now?"
    answer: "VCF Automation. The product was first called vRealize Automation (vRA), then Aria Automation, and became VCF Automation in VMware Cloud Foundation 9. Its workflow engine, vRealize Orchestrator (vRO), is now VCF Operations orchestrator."
  - question: "When does support for Aria Automation end?"
    answer: "General support for Aria Automation 8.18 ends on October 11, 2027, the same day as vSphere 8. Earlier Aria Automation and vRealize Automation releases are already out of general support."
  - question: "Do I have to leave vSphere to replace Aria Automation?"
    answer: "No. The automation and the hypervisor are separate decisions. Kestra, Ansible Automation Platform, HPE Morpheus and Terraform all work with vSphere, so you can replace vRA first and keep your VMs where they are."
  - question: "Is there an open source alternative to Aria Automation?"
    answer: "Kestra's core is open source under Apache 2.0 and covers the workflow engine, request forms and approvals. The native vSphere plugin and the Apps catalog are part of Kestra Enterprise. With the open source edition, you provision on vSphere through Terraform."
  - question: "What is VMware Aria Automation used for?"
    answer: "It lets users request virtual machines and other infrastructure from a self-service catalog, applies approvals and policies, and runs vRO workflows around each deployment. It is mostly used in private and hybrid clouds built on vSphere."
  - question: "Is this the same product as Aria Operations (vROps)?"
    answer: "No. Aria Operations, formerly vRealize Operations (vROps) and now VCF Operations, monitors performance, capacity and cost. Aria Automation provisions infrastructure and runs workflows. To replace vROps, look at monitoring platforms. Kestra can then act on their alerts, for example by starting a remediation flow."
---

The main alternatives to VMware Aria Automation, now called VCF Automation, are [Kestra](/infra-automation), Red Hat Ansible Automation Platform, HPE Morpheus Enterprise, Nutanix NCM Self-Service, Quali Torque and HCP Terraform.

They don't all replace the same thing. Aria Automation, which many teams still call vRA, is a self-service catalog with a workflow engine behind it, vRealize Orchestrator (vRO). Some of these products are strong on the catalog, others on the workflows. This page compares them on both.

Two related decisions have their own guides: which hypervisor to run ([VMware alternatives](/resources/infrastructure/vmware-alternatives)), and whether to move to a public cloud ([VMware cloud alternatives](/resources/infrastructure/vmware-cloud-alternatives)). If you have already chosen Kestra, go straight to the [vRA migration guide](/resources/migration/vra).

## Why look for an alternative to VMware Aria Automation?

General support for vSphere 8 and the VCF 5 stack [ends on October 11, 2027](https://blogs.vmware.com/cloud-foundation/2026/10/13/customer-favorite-capabilities-accelerating-your-path-to-vcf-9-1-1/). Aria Automation 8.18, the last release under that name, stops on the same day.

Pricing is the other reason. Aria Automation is no longer sold on its own. It comes with VMware Cloud Foundation, licensed per core, so the cost of your automation follows the size of your vSphere estate, however much or little you automate.

You can also upgrade to VCF Automation 9. Before you plan for it, check that it still does what you rely on:

- Pipelines is [no longer supported](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/release-notes/vmware-cloud-foundation-90-release-notes/platform-product-support-notes/product-support-notes-vcf-automation.html), and neither are VMware Cloud Director and Avi Load Balancer cloud accounts.
- Since 9.1.1, native management of AWS, Azure and Google Cloud is [deprecated and disabled by default](https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/release-notes/vmware-cloud-foundation-9-1-1-0-release-notes/vcfautomation-9-1-1-0-release-notes.html) in VM Apps organizations. An administrator can turn it back on.

The upgrade also keeps your workflows inside the hypervisor contract, which is what most of the products below let you avoid.

## How we compared these alternatives

We looked at how each product handles the four jobs Aria Automation does today:

- the [self-service catalog](/resources/infrastructure/self-service-infrastructure), with its request forms and approvals
- the workflows around each request, which call ServiceNow, IPAM, DNS or your own scripts
- provisioning, on vSphere and on whatever you may run after it
- [day-2 operations](/resources/infrastructure/day-2-operations) such as resizing, patching and decommissioning

| Tool | Request catalog | Workflow engine | Provisions on | License |
|---|---|---|---|---|
| **Kestra** | Flow inputs shown as a form; Apps in Enterprise and Cloud | YAML flows with triggers, approvals and retries | vSphere, Nutanix, Proxmox and public clouds, with plugins or Terraform | Apache 2.0, plus an Enterprise edition |
| **Red Hat Ansible Automation Platform** | Self-service automation portal | Job and workflow templates that run playbooks | Any platform with an Ansible collection, vSphere included | Commercial |
| **HPE Morpheus Enterprise** | Built-in service catalog | Provisioning and operational workflows | VMware, HPE HVM, Nutanix, Hyper-V and public clouds | Commercial |
| **Nutanix NCM Self-Service** | Marketplace of published blueprints | Blueprints and runbooks | Nutanix, VMware, AWS, Azure and Google Cloud | Commercial |
| **Quali Torque** | Catalog of environments | Runs your Terraform and Helm files | Wherever your infrastructure code deploys | Commercial |
| **HCP Terraform** | No-code modules | Terraform runs | Any platform with a Terraform provider, vSphere included | Commercial |

## 1. Kestra: one workflow layer for any hypervisor

Kestra is an open source orchestration platform. Each workflow is a YAML file, called a flow, that calls the tools you already use, such as [Terraform](/orchestration/terraform), [Ansible](/orchestration/ansible), ServiceNow or a PowerShell script. It takes over from vRO, and from the request form in front of it.

A VM request becomes a flow with inputs, which users fill in as a form, an [approval](/docs/workflow-components/approvals), and the tasks that create and configure the machine. Only the tasks that create the VM know which hypervisor they talk to. The same request can run on [vSphere](/orchestration/vmware) today and on [Proxmox VE](/orchestration/proxmox) or [Nutanix AHV](/orchestration/nutanix) later. Flows are kept in Git and reviewed like the rest of your [infrastructure code](/resources/infrastructure/everything-as-code).

The engine, the forms and the approvals are open source. The native vSphere and Nutanix plugins, the Apps catalog, RBAC and SSO come with Kestra Enterprise. With the open source edition, you reach vSphere through Terraform.

A [Fortune 500 manufacturer](/stories/fortune-500-company) replaced vRA with Kestra. Its automation licensing cost dropped by 90%, and deliveries that took six months now take six days.

**Best for:** infrastructure teams that want to replace vRA without tying their workflows to the next hypervisor. [Kestra vs VMware Aria Automation](/vs/vmware-cloud-foundation) compares the two feature by feature.

## 2. Red Hat Ansible Automation Platform: for automation already in playbooks

Ansible Automation Platform is Red Hat's commercial platform for running Ansible across an organization, with access control, certified collections and Event-Driven Ansible. Its [self-service automation portal](https://www.redhat.com/en/technologies/management/ansible/self-service-automation) turns job templates into forms, and workflow templates can include approval nodes.

It fits if your vRO workflows mostly configure and patch machines. Branching on data returned by an earlier job, or looping at the workflow level, requires Red Hat's automation orchestrator, a paid add-on. Kestra does both in its open source edition and runs your existing playbooks as tasks, so you don't have to rewrite them.

**Best for:** teams that have standardized on Ansible and don't expect to orchestrate much else. See [Kestra vs Ansible Automation Platform](/vs/ansible-automation-platform).

## 3. HPE Morpheus Enterprise: a full cloud management platform

Morpheus is the product closest to Aria Automation in scope. One console holds the service catalog, provisioning on VMware, HPE's own HVM hypervisor and public clouds, and cost reporting. It also integrates with vRealize Orchestrator.

Workflows are lists of tasks attached to a provisioning phase or run on demand, and they need the Advanced or Enterprise tier. The platform is proprietary, so your catalog and your workflows depend on one vendor's license again.

**Best for:** enterprises that want the catalog, the inventory and cost reporting in a single console. Read [Kestra vs HPE Morpheus](/vs/morpheus), or our list of [Morpheus alternatives](/resources/infrastructure/morpheus-alternatives).

## 4. Nutanix NCM Self-Service: the native option on Nutanix

NCM Self-Service, formerly Nutanix Calm, publishes blueprints to a marketplace where users deploy them, with runbooks for day-2 tasks. It [supports Nutanix, VMware, AWS, Azure and Google Cloud](https://www.nutanix.com/library/datasheets/ncm), with an add-on for public cloud accounts.

It is a natural choice if you are moving to Nutanix AHV. Your automation would then come from the hypervisor vendor, as it did with VMware. Kestra drives Nutanix from the outside, so the workflows stay if the platform changes.

**Best for:** teams that have already chosen Nutanix and want its own portal.

## 5. Quali Torque: on-demand environments

Torque turns existing Terraform and Helm files into complete environments that developers request from a catalog. It runs on-premises, in a private cloud or in a hybrid setup.

It manages whole environments, so runbooks and patching usually stay in another tool. Quali now presents Torque mainly as a control plane for AI workloads. Ask how well it covers ordinary VM requests before you shortlist it.

**Best for:** platform teams that hand out short-lived development and test environments.

## 6. HCP Terraform: for teams that provision everything with Terraform

HCP Terraform is the new name of Terraform Cloud, and Terraform Enterprise is the version you host yourself. Both run Terraform remotely, with shared state, a private module registry and policy checks. [No-code provisioning](https://developer.hashicorp.com/terraform/cloud-docs/workspaces/no-code-provisioning/module-design), in the Standard and Premium editions, lets users deploy an approved module without writing Terraform.

What it manages is the Terraform run. A vRA request often has to wait for an approval, configure the machine and close a ticket as well, which takes an orchestrator around Terraform. In Kestra, the Terraform run is one task in that flow.

**Best for:** teams whose requests start and end with Terraform. Our guide to [Terraform Cloud alternatives](/resources/infrastructure/terraform-cloud-alternative) covers the other options.

## How to choose the right alternative

Start from what you are keeping:

- If vSphere stays, replace only the automation. Kestra calls vCenter like any other system, and the hypervisor decision can wait.
- If you are moving to Nutanix, NCM Self-Service is the native portal. Choose Kestra if some of your VMs will run elsewhere.
- If nearly all your automation is Ansible, Ansible Automation Platform keeps it in one place. Kestra fits better once requests also involve Terraform, tickets and other teams.
- If you need cost reporting next to the catalog, look at Morpheus, with Kestra for the processes that go beyond provisioning.
- If you want to test without a contract, install Kestra's open source edition. Our page on [open source vRA replacements](/resources/infrastructure/open-source-vmware-vra-replacement) shows what it covers and where it stops.

Then try your shortlist on one real catalog item, including the approval and the ticket update. A demo that only creates a VM won't show you the differences.
