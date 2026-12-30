---
title: "VMware Alternatives: 7 Platforms to Run Your VMs, One to Automate Them"
description: "Seven VMware alternatives compared by what takes over from vCenter, vSAN and NSX, and how Kestra replaces vRA on all of them, so your automation survives the next change of hypervisor."
metaTitle: "7 VMware Alternatives and What Each One Replaces"
metaDescription: "Compare 7 VMware alternatives by what replaces vCenter, vSAN and NSX, and see how Kestra replaces vRA on Proxmox, Nutanix, Hyper-V and the others."
tag: "infrastructure"
date: 2026-12-16
slug: "vmware-alternatives"
faq:
  - question: "What is the best alternative for VMware?"
    answer: "It depends on what you already run. Proxmox VE suits Linux teams that want an open source platform, Hyper-V suits Windows Server estates, Nutanix AHV is the closest to a full VMware stack from one vendor, and OpenShift Virtualization or Harvester suit teams already on Kubernetes. Kestra replaces vRA on any of them, so the automation doesn't have to depend on that choice."
  - question: "Is Kestra a VMware alternative?"
    answer: "For vRA and vRO, yes. Kestra replaces the request forms, approvals and workflows that run on top of vSphere. It is not a hypervisor: your VMs run on vSphere, Proxmox VE, Nutanix AHV, Hyper-V or another platform, and Kestra drives it."
  - question: "Why are people ditching VMware?"
    answer: "Mostly because of licensing. After acquiring VMware, Broadcom ended perpetual licenses and moved customers to subscriptions, largely sold as bundles. Larger teams that only need the hypervisor can end up paying for components they don't use."
  - question: "Who is VMware's biggest competitor?"
    answer: "For the whole stack (hypervisor, storage, networking and management), Nutanix is the most direct competitor. For the hypervisor alone, the usual comparisons are Microsoft Hyper-V and Proxmox VE."
  - question: "Is Proxmox as good as VMware?"
    answer: "Proxmox VE has clustering, high availability, live migration, shared storage with Ceph and software-defined networking, without a license fee. Check the gaps that matter to you first: several clusters on one screen need a separate install, and your backup, monitoring and storage vendors must support it."
  - question: "Is there a free alternative to VMware?"
    answer: "Yes. Proxmox VE, XCP-ng, OpenStack and Harvester are open source and free to run, with paid support available. To run a few VMs on a laptop or workstation, VirtualBox is the usual free choice, but it does not replace vSphere on servers."
  - question: "Is VMware becoming obsolete?"
    answer: "No. vSphere is still developed, sold and widely used. What changed is how it is licensed, which is why teams compare alternatives at renewal time."
---

Replacing VMware takes two decisions: where your VMs will run, and what will automate them.

For the first, the main VMware alternatives are Proxmox VE, XCP-ng and OpenStack (open source), Nutanix AHV and Microsoft Hyper-V (commercial), and Red Hat OpenShift Virtualization and Harvester, which run VMs on Kubernetes. For the second, [Kestra](/infra-automation), an open source orchestration platform, replaces vRA (vRealize Automation, now VCF Automation) and works with all seven, as well as with vSphere. You can set it up before you pick a hypervisor, and keep it if you change again.

In this video, Diego Arias, Senior DevOps Engineer at Kestra, goes through the seven platforms and the automation on top in under seven minutes.

<div class="video-container">
  <iframe src="https://www.youtube.com/embed/bFR0ZxFCsSQ" title="Why VMware Is No Longer The Default (And What To Run Instead)" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>

## Why teams look for VMware alternatives

Broadcom closed its acquisition of VMware in November 2023, then [ended the sale of perpetual licenses](https://blogs.vmware.com/cloud-foundation/2024/01/22/vmware-end-of-availability-of-perpetual-licensing-and-saas-services/) in favor of subscriptions. vSAN and NSX now come mainly as parts of a bundle. Broadcom has since added vSphere Express, a smaller offer with a cap on cores, so larger teams that only want the hypervisor are the most likely to pay for more than they use.

There is also a deadline: [vSphere 8 loses general support on October 11, 2027](/resources/infrastructure/vsphere-8-end-of-life).

The same bundle holds the automation. vRA is sold as part of VMware Cloud Foundation, so a team that leaves the bundle has to replace its VM request forms and workflows too, and that part is often discovered halfway through the project.

Moving the disks takes more preparation than it did. Broadcom [stopped public downloads of the VDDK](https://www.theregister.com/virtualization/2026/09/10/vmware-defends-ending-downloads-of-sdk-that-helps-vm-backups-or-migrations-to-rivals/5295421), the software kit many migration and backup tools use to read VMware disks. Ask how a tool reads your disks before you build a plan around it.

## What each VMware alternative replaces

| Platform | Management (vCenter) | Shared storage (vSAN) | Networking (NSX) | VM import from vSphere | Automation (vRA) |
|---|---|---|---|---|---|
| Proxmox VE | Built-in web interface on every node | Ceph | Built-in software-defined network and firewall | Built-in import wizard | Kestra, [Proxmox plugin](/plugins/plugin-proxmox) |
| XCP-ng | Xen Orchestra | XOSTOR | Network controller in Xen Orchestra | Import tool in Xen Orchestra | Kestra, over the Xen Orchestra API |
| OpenStack | Horizon or Skyline | Cinder, on a backend such as Ceph | Neutron | Third-party tools such as virt-v2v | Kestra, [OpenStack plugin](/plugins/plugin-openstack) |
| Nutanix AHV | Prism Central | Nutanix storage | Nutanix Flow | Nutanix Move | Kestra, [Nutanix plugin](/plugins/plugin-ee-nutanix) |
| Hyper-V | Windows Admin Center or System Center VMM | Storage Spaces Direct | Network Controller | System Center VMM, VMs powered off | Kestra, [Hyper-V plugin](/plugins/plugin-ee-hyperv) |
| OpenShift Virtualization | OpenShift console | OpenShift Data Foundation | OVN-Kubernetes, no direct NSX equivalent | Migration Toolkit for Virtualization | Kestra, [Kubernetes plugin](/plugins/plugin-kubernetes) |
| Harvester | Harvester UI, Rancher for several clusters | Longhorn | VLANs and overlay networks | VM import add-on | Kestra, [Kubernetes plugin](/plugins/plugin-kubernetes) |

Every column changes with the platform except the last one.

## How Kestra replaces vRA on all seven platforms

With VMware, a VM request goes through vRA, and vRO, its workflow engine, does the work behind it. Some alternatives come with a portal of their own, such as Nutanix NCM Self-Service, but rebuilding your workflows there ties them to one vendor again.

In Kestra, the request is a flow: a form, an approval, the tasks that create the VM, and the Ansible playbook that configures it. Only the tasks that create the VM know which hypervisor they talk to. When the platform changes, you swap those and keep the rest.

![One Kestra flow handles the request form, the approval, the VM creation, the Ansible configuration and the ticket update, and drives vSphere, Proxmox VE, XCP-ng, OpenStack, Nutanix AHV, Hyper-V, OpenShift Virtualization and Harvester](./kestra-on-any-hypervisor.png)

| In vRA and vRO | In Kestra | Edition |
|---|---|---|
| Catalog item | The flow's inputs, filled in from the Kestra UI | Open source |
| Catalog with its own page and access rules | [Apps](/docs/enterprise/scalability/apps) | Enterprise and Cloud |
| Approval | The [`Approval` task](/docs/workflow-components/approvals), which pauses the flow until a reviewer approves or denies it | Open source |
| vRO workflow | A flow written in YAML and kept in Git | Open source |
| Day 2 action | A flow started by hand, on a schedule, or by an event | Open source |

A Fortune 500 industrial company [replaced vRA and vRO with Kestra](/stories/fortune-500-company) this way. It kept Ansible and ServiceNow, and its automation licensing cost dropped by 90%.

## The 7 VMware alternatives

### 1. Proxmox VE

Proxmox VE runs VMs with KVM and Linux containers with LXC on the same hosts. There is no vCenter to install: each node serves the web interface and can manage the whole cluster. High availability, live migration and Ceph storage are part of the product, under an open source license. A paid subscription adds the enterprise update repository and, above the entry level, technical support.

Managing several clusters from one screen takes a separate product, Proxmox Datacenter Manager. [The import wizard](https://pve.proxmox.com/wiki/Migrate_to_Proxmox_VE) needs the source VM powered off and can't read disks stored on vSAN, so those disks have to move to another datastore first.

**With Kestra:** the open source plugin clones VMs, takes a snapshot before a patch and rolls back if the patch fails, and live-migrates VMs off a node before maintenance. You get VM requests and [maintenance workflows on Proxmox](/orchestration/proxmox) without a license fee on either side.

### 2. XCP-ng

XCP-ng uses the Xen hypervisor. Xen Orchestra does the work of vCenter: one web interface for all your hosts, with backups and an import tool for VMware. Vates, the company behind both, is based in France, which counts for teams that want a European vendor.

You can build Xen Orchestra from source at no cost, without professional support. With the packaged appliance, load balancing and the network controller come only with some Vates plans, and XOSTOR, the shared storage layer, is a paid option.

**With Kestra:** there is no dedicated plugin, so a flow uses HTTP tasks to call the Xen Orchestra REST API, which can start, snapshot and migrate VMs. Each call returns a task ID that the flow follows until the work is done.

### 3. OpenStack

OpenStack is a set of services for building a private cloud: Nova for compute, Cinder for volumes, Neutron for networks. It gives your teams cloud-style APIs and projects rather than a like-for-like vCenter.

Restarting VMs after a host failure and balancing load between hosts are handled by two additional services, Masakari and Watcher. Most companies will need dedicated staff to run it, or one of the commercial distributions.

**With Kestra:** your internal teams fill in a form instead of learning the OpenStack APIs. The open source plugin creates and resizes servers, restores them from a snapshot, and can start a flow when a server changes state.

### 4. Nutanix AHV

Nutanix is the closest like-for-like replacement: hypervisor, pooled storage and management come in one product, Nutanix Cloud Infrastructure. Prism Central manages all the clusters and VMs restart on healthy hosts by default. Nutanix Move, free for Nutanix customers, copies VMs from vSphere and can do it without the VDDK in supported configurations.

AHV isn't sold on its own, and it has to run on hardware from Nutanix's compatibility list. What you get of Flow depends on the edition: microsegmentation, the closest match to the NSX firewall, is an add-on on some of them. Ask for quotes that cover the same scope as your VMware contract.

**With Kestra:** the Enterprise plugin deploys VMs from templates and creates a recovery point before a risky change. It can also list VMs by category, for example to patch one environment at a time. See more [Nutanix workflows](/orchestration/nutanix).

### 5. Microsoft Hyper-V

Hyper-V is included in Windows Server, along with failover clustering and live migration. Windows Admin Center or System Center Virtual Machine Manager (VMM) handles management.

The edition decides how much of VMware it can replace. [Storage Spaces Direct and Network Controller](https://learn.microsoft.com/en-us/windows-server/get-started/editions-comparison), the counterparts of vSAN and NSX, require Datacenter. Standard also covers only two Windows Server VMs per license, while Datacenter has no limit. Azure Local (formerly Azure Stack HCI) is a separate product: it runs Hyper-V on validated hardware, is managed through Azure and is billed per physical core.

**With Kestra:** the Enterprise plugin takes a checkpoint before Windows updates, restores it if a server doesn't come back, and can start a flow when a VM stops. The PowerShell scripts your admins already use can run as steps in the same flow.

### 6. Red Hat OpenShift Virtualization

OpenShift Virtualization runs VMs inside pods with KubeVirt, next to your containers, and is included in every OpenShift edition. A VM becomes a Kubernetes object described in YAML, managed from the same console as your applications.

Some vSphere habits don't carry over. Red Hat's upstream documentation states there is [no direct equivalent for NSX](https://docs.okd.io/latest/virt/about_virt/about-virt.html), live migration needs shared storage that several nodes can write to at once, and VMs restart after a node failure only once you have installed and configured the health check and remediation operators. It suits a team that already runs Kubernetes. For companies that only have VMs, Red Hat sells a reduced edition, OpenShift Virtualization Engine.

**With Kestra:** the open source Kubernetes plugin applies the VM's YAML and waits until it is ready. The flow then handles what happens outside the cluster, such as the ServiceNow ticket or the Ansible run inside the VM.

### 7. Harvester

Harvester, sold with support as SUSE Virtualization, is also built on KubeVirt, with Longhorn for storage. It installs on bare metal as a complete platform, so you don't need an existing Kubernetes cluster. You need at least three nodes for high availability, and its import add-on shuts each source VM down before copying it. If you run Rancher, it can manage your Harvester clusters next to your Kubernetes ones.

**With Kestra:** Harvester and OpenShift both describe VMs with KubeVirt, so a flow written for one can be adapted to the other by changing the storage and network settings in the VM's YAML.

## How to choose a VMware alternative

The hypervisor depends on your team and your hardware. The Kestra edition mostly depends on the plugin that platform needs.

| Your situation | Run VMs on | Automate with | Check before you commit |
|---|---|---|---|
| A Linux team with a small budget | Proxmox VE or XCP-ng | Kestra open source | Who answers when a cluster fails at night |
| Mostly Windows Server VMs | Hyper-V | Kestra Enterprise | Whether you need the Datacenter edition |
| One vendor for hypervisor, storage and support | Nutanix AHV | Kestra Enterprise | Hardware compatibility and the edition quoted |
| A private cloud for many internal teams | OpenStack | Kestra open source, or Enterprise for access rules by team | Whether you can staff it |
| Applications already on Kubernetes | OpenShift Virtualization or Harvester | Kestra open source | Networking, and VM skills in the Kubernetes team |
| No decision before the next renewal | vSphere for now | Kestra Enterprise, replacing vRA first | Which workflows depend on vRA |

Test backup early, because support varies. [Veeam Backup & Replication](https://helpcenter.veeam.com/docs/vbr/userguide/platform_support.html) covers Proxmox VE, XCP-ng, Nutanix AHV, Hyper-V, OpenShift Virtualization and Red Hat's OpenStack distribution. Harvester is protected by a different Veeam product, Kasten.

For license prices and support terms, Diego [scored the same seven platforms in six scenarios](/blogs/vmware-alternatives-scorecard), with a source for each line. If the target is a public cloud or a replacement for the full VMware Cloud Foundation bundle, see the [VMware Cloud alternatives](/resources/infrastructure/vmware-cloud-alternatives).

## Run vSphere and its replacement from one Kestra flow

During a VMware exit, both platforms run side by side for months. With this flow, people keep one request form for both. The requester picks the target and a reviewer approves or denies the request. Once it is approved, the matching branch clones a template and the same playbook configures the VM. A denial cancels the run.

```yaml
id: provision-vm
namespace: company.infra

inputs:
  - id: vm_name
    type: STRING
    defaults: app-server-01
  - id: hypervisor
    type: SELECT
    values: [vsphere, proxmox]
    defaults: proxmox
  - id: proxmox_vm_id
    type: INT
    description: Free VMID in the Proxmox cluster.
    dependsOn:
      inputs:
        - hypervisor
      condition: "{{ inputs.hypervisor == 'proxmox' }}"
  - id: vm_address
    type: STRING
    description: Hostname or IP that Ansible uses to reach the VM.

tasks:
  - id: approval
    type: io.kestra.plugin.core.flow.Approval

  - id: create_vm
    type: io.kestra.plugin.core.flow.Switch
    value: "{{ inputs.hypervisor }}"
    cases:
      vsphere:
        - id: vsphere_clone
          type: io.kestra.plugin.ee.vmware.vcenter.CloneVm
          server: vcenter.company.local
          username: "{{ secret('VMWARE_VCENTER_USERNAME') }}"
          password: "{{ secret('VMWARE_VCENTER_PASSWORD') }}"
          sourceVmName: ubuntu-template
          targetVmName: "{{ inputs.vm_name }}"
          hostname: esxi01.company.local
          datastoreName: datastore1
          powerOn: true
      proxmox:
        - id: proxmox_clone
          type: io.kestra.plugin.proxmox.vm.Clone
          host: pve.company.local
          node: pve1
          tokenId: "{{ secret('PROXMOX_TOKEN_ID') }}"
          tokenSecret: "{{ secret('PROXMOX_TOKEN_SECRET') }}"
          vmName: ubuntu-template
          newId: "{{ inputs.proxmox_vm_id }}"
          newName: "{{ inputs.vm_name }}"
          full: true
        - id: proxmox_start
          type: io.kestra.plugin.proxmox.vm.Start
          host: pve.company.local
          node: pve1
          tokenId: "{{ secret('PROXMOX_TOKEN_ID') }}"
          tokenSecret: "{{ secret('PROXMOX_TOKEN_SECRET') }}"
          vmName: "{{ inputs.proxmox_vm_id }}"

  - id: configure
    type: io.kestra.plugin.ansible.cli.AnsibleCLI
    namespaceFiles:
      enabled: true
    inputFiles:
      inventory.ini: |
        [app]
        {{ inputs.vm_name }} ansible_host={{ inputs.vm_address }} ansible_user=ubuntu
    commands:
      - ansible-playbook -i inventory.ini configure.yml
    retry:
      type: constant
      interval: PT2M
      maxAttempts: 3
```

When the last VM leaves vSphere, remove `vsphere` from the `hypervisor` values and delete its branch. The approval and the playbook don't change. To send VMs to Hyper-V or Nutanix instead, add a branch with that plugin's clone task.

The flow doesn't assign the IP address: your template, cloud-init or DHCP has to give the VM the `vm_address` entered in the form. The playbook, `configure.yml`, is stored in the namespace files. The `vsphere` branch uses the Enterprise [VMware plugin](/plugins/plugin-ee-vmware), while the Proxmox and Ansible tasks are open source.

If you already run vRA, the [vRA to Kestra migration guide](/resources/migration/vra) covers what moves and in which order. Fernando Mattos also explains why [replacing the orchestrator first](/blogs/vmware-exit-strategy-orchestrator-first) makes the hypervisor a separate decision.
