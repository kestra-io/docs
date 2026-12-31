---
title: "vSphere 8 End of Life: What Stops on October 11, 2027, and How to Plan for It"
description: "Support dates for vSphere 8, ESXi 8, vCenter 8 and Aria Automation (vRA), what ends on October 11, 2027, and what to do with your VMs and your automation before then."
metaTitle: "vSphere 8 End of Life (EOL): October 11, 2027"
metaDescription: "vSphere 8, ESXi 8 and vCenter 8 lose general support on October 11, 2027. See what stops, the Europe exception, the vRA dates and your options."
tag: "infrastructure"
date: 2026-12-30
slug: "vsphere-8-end-of-life"
related: ["vmware-alternatives", "vmware-aria-automation-alternatives", "vra-migration-guide"]
faq:
  - question: "When does vSphere 8 reach end of life?"
    answer: "General support ends on October 11, 2027 for vSphere 8, which includes ESXi 8 and vCenter 8. After that date, Broadcom publishes no new patches for them and provides no technical support."
  - question: "Will vSphere 8 still work after October 2027?"
    answer: "Yes. Hosts, vCenter and VMs keep running. What you lose is security patches, bug fixes and the ability to open a support case, so any vulnerability found after that date stays unpatched."
  - question: "Will Broadcom extend support for vSphere 8?"
    answer: "Only in part, and only in the European Economic Area. Active subscriptions to vSphere Standard 8 and Enterprise Plus 8 include extended support there until the subscription ends or until October 31, 2028, whichever comes first. The October 11, 2027 date has not moved."
  - question: "Can I upgrade from vSphere 8 to vSphere 9?"
    answer: "Yes, a direct upgrade from vSphere 8 is supported, while vSphere 7 has to go through version 8 first. Check your license and your CPUs before you plan it: vSphere 9 is not sold as Standard or Enterprise Plus, and it does not install on some older processors."
  - question: "When does VMware vRA reach end of life?"
    answer: "Aria Automation 8.18, the last release of what used to be vRealize Automation (vRA), loses support on October 11, 2027, the same day as vSphere 8. Earlier versions are already out of support. The product continues as VCF Automation, inside VMware Cloud Foundation."
  - question: "Is vSphere 7 still supported?"
    answer: "No. General support for vSphere 7 ended on October 2, 2025."
---

vSphere 8 reaches the end of general support on October 11, 2027. From that day, Broadcom stops publishing patches for ESXi 8 and vCenter 8 and stops taking support cases for them. Your hosts keep running, but a vulnerability found afterwards stays open.

Aria Automation 8.18, which many teams still call vRA, stops on the same day. If you run both, you have two replacements to plan: the platform under your VMs, and the automation that creates them.

## vSphere 8 end of support dates

| Product | General support ends | What to know |
|---|---|---|
| ESXi 8 and vCenter 8 | October 11, 2027 | Released on October 11, 2022 |
| vSAN 8, NSX 4 and VCF 5.2 | October 11, 2027 | Same date as vSphere 8 |
| Aria Automation 8.18 (vRA) | October 11, 2027 | Last release under the Aria name |
| ESX 9.0 and vCenter 9.0 | September 17, 2027 | Ends 24 days before vSphere 8 |
| ESX 9.1 and vCenter 9.1 | August 12, 2028 | The upgrade that buys time |
| ESXi 7 and vCenter 7 | October 2, 2025 | Already out of support |

The vSphere dates are listed on [endoflife.date](https://endoflife.date/esxi). For vSAN, NSX and VCF 5.2, they come from Broadcom's own overview, [as reported by heise](https://www.heise.de/en/news/VMware-Broadcom-gives-admins-more-time-11513574.html).

Upgrading to 9.0 gains you no time. VMware itself warns that [landing on 9.0 doesn't extend your runway](https://blogs.vmware.com/cloud-foundation/2026/10/13/customer-favorite-capabilities-accelerating-your-path-to-vcf-9-1-1/), and recommends going straight to 9.1.

### Is vSphere 8 supported until 2029?

You will also see October 11, 2029, the end of "technical guidance". That phase brings no new patches. For vSphere 7, Broadcom stated that it [applied only to older VMware contracts](https://blogs.vmware.com/cloud-foundation/2025/03/31/reminder-vsphere-7-to-reach-end-of-service-october-2-2025/), not to Broadcom ones. Ask for a written answer on your own contract before you count on 2029.

### Is there extended support for vSphere 8?

In the European Economic Area, yes. vSphere Standard 8 and Enterprise Plus 8 [stay on sale there until October 31, 2027](https://blogs.vmware.com/cloud-foundation/2026/11/04/broadcom-vcf-portfolio-updates/). Active subscriptions include extended support until they expire, or until October 31, 2028 at the latest.

Broadcom has not described what this support covers. Ask whether security patches are included. The announcement says nothing about perpetual licenses.

## Your options before October 2027

| Option | It fits if | Check first | What happens to vRA |
|---|---|---|---|
| Upgrade to 9.1 | You are staying with VMware | Your license and your CPUs | It becomes VCF Automation, or you replace it |
| Move to another hypervisor | The renewal no longer fits your budget | Backup, monitoring and storage support on the new platform | It stays behind with VMware |
| Move to a public cloud | The applications can run there without a rewrite | Network, latency and running costs | It stays behind with VMware |
| Stay on vSphere 8 | You need a few more months to finish an exit | What your auditors and insurers accept | It is out of support too |

Two checks can rule out the upgrade early. vSphere 9 is not sold as Standard or Enterprise Plus, so those customers have to change edition. And ESX 9.1 refuses to install on hosts whose CPUs VMware has discontinued, [such as Broadwell-EP](https://blogs.vmware.com/cloud-foundation/2026/12/09/modernizing-infrastructure-plan-your-vmware-cloud-foundation-9-1-2-upgrade-sequence/).

If you are leaving, our comparison of [VMware alternatives](/resources/infrastructure/vmware-alternatives) covers seven hypervisors, and [VMware Cloud alternatives](/resources/infrastructure/vmware-cloud-alternatives) covers the move to a cloud provider.

## vRA reaches end of life on the same day

vRealize Automation (vRA) became Aria Automation, then VCF Automation in version 9, so look for its dates under all three names. Version 8.18 is the last one you can run without VCF 9, and everything before it is already out of support.

Keeping the product means moving to VCF Automation, which is only sold inside VMware Cloud Foundation. Your vRealize Orchestrator (vRO) workflows go with it, so test them on the new version before you commit. Some functions of 8.18, Pipelines among them, are no longer supported there.

Replacing it is the other route. We compare six products in our guide to [VMware Aria Automation alternatives](/resources/infrastructure/vmware-aria-automation-alternatives).

## Replace the automation first, and decide on the hypervisor later

[Kestra](/infra-automation) is an open source orchestration platform that takes over from vRA and vRO: the request form, the approval, and the workflow that creates and configures the VM. It works with vSphere 8 today, and with the platform you choose next.

That gives you an order. Move your workflows to Kestra while your VMs stay on vSphere. When you change hypervisor, you edit the tasks that create the VM and keep the form, the approval and the Ansible playbooks. Moving the VMs no longer breaks the way people request them.

The form, the approval and the [Proxmox VE](/orchestration/proxmox) plugin are open source. The native [vSphere](/orchestration/vmware) and [Nutanix](/orchestration/nutanix) plugins are part of Kestra Enterprise. With the open source edition, you reach vSphere through Terraform.

One Fortune 500 manufacturer finished its [vRA migration](/resources/migration/vra) about twelve months after the start of the proof of concept, with the five or six people who already ran the platform.

## Count back from October 2027

Starting in January 2027 leaves you nine months, so cut the scope early. This is the order we suggest:

1. In January, list your ESXi hosts with their version and CPU model, your VMware renewal date, and the vRO workflows that ran in the last twelve months. The ones that didn't run are candidates for retirement.
2. In February, decide what happens to each cluster: upgrade to 9.1, move, or shut down. They don't all need the same answer.
3. In March, rebuild one catalog item in Kestra. Pick a VM request that people use every week, with its approval and its ticket update.
4. From April to August, move the rest in waves, and keep vRA running until each converted workflow has proved itself. If you are changing hypervisor, [one flow can serve both platforms](/resources/infrastructure/vmware-alternatives#run-vsphere-and-its-replacement-from-one-kestra-flow) during the move.
5. In September, switch off vRA. Any host still on vSphere 8 needs an owner, a removal date and restricted access to its management network.

For the inventory, the [Kestra Migration Assistant for vRA](/resources/migration/vra/assistant) is free and open source. It reads your exported vRO package on your own machine and tells you what each workflow does and what starts it.
