import { escapeHtml } from "~/components/migration/highlight"
import flow from "./vm-provisioning-flow.yml?raw"

// Inline markdown (code, bold, links) to HTML. External links open in a
// new tab; the site adds rel itself.
export const rich = (text: string) =>
    escapeHtml(text)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, href: string) =>
            href.startsWith("http")
                ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${label}</a>`
                : `<a href="${href}">${label}</a>`,
        )

// The same text with the markdown marks dropped, for schema fields.
export const plain = (text: string) =>
    text
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")

// The long-form guide this page condenses.
export const FULL_GUIDE = "/resources/migration/vra/guide"
const ASSISTANT = "/resources/migration/vra/assistant"
const PAYBACK = "/resources/migration/vra/payback"
const ALTERNATIVES = "/resources/infrastructure/vmware-aria-automation-alternatives"
const OPEN_SOURCE = "/resources/infrastructure/open-source-vmware-vra-replacement"
const BLUEPRINT = "/blueprints/vmware-provision-configure-register"
const GARTNER = "https://www.theregister.com/2024/08/26/vmware_explore_preview/"
const SUPPORT_DATES =
    "https://blogs.vmware.com/cloud-foundation/2026/10/13/customer-favorite-capabilities-accelerating-your-path-to-vcf-9-1-1/"
const VCF_90_NOTES =
    "https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-0/release-notes/vmware-cloud-foundation-90-release-notes/platform-product-support-notes/product-support-notes-vcf-automation.html"
const VCF_911_NOTES =
    "https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later/9-1/release-notes/vmware-cloud-foundation-9-1-1-0-release-notes/vcfautomation-9-1-1-0-release-notes.html"
const DEMO_VIDEO = "brZo-5NdP2E"

// Buttons repeated across the page.
const TRY = { label: "Try Kestra OSS", href: "/get-started", solid: true }
const TALK = { label: "Book a migration call", href: "/demo", solid: false }
const ASSESS = { label: "Get the Migration Assistant", href: ASSISTANT, solid: false }

// The blueprint's flow, shown as is.
export const KESTRA_FLOW = flow.replace(/\n+$/, "")

// 1-based line number of the first line containing `needle`.
export const lineOf = (code: string, needle: string) => {
    const index = code.split("\n").findIndex((line) => line.includes(needle))
    if (index < 0) throw new Error(`"${needle}" not found in the flow`)
    return index + 1
}

export const HERO = {
    // The no-break space keeps "Start With" on one line.
    title: "Moving Off VMware? Start\u00a0With vRA and vRO",
    highlight: "vRA and vRO",
    lead: "General support for vSphere 8 and Aria Automation 8.18 ends on October 11, 2027. Move your vRA and vRO workflows to Kestra first, then decide separately whether to upgrade VMware or switch hypervisors.",
    ctas: [{ ...TALK, solid: true, arrow: true }, ASSESS],
    link: { label: "Read the full guide", href: FULL_GUIDE },
    visualAlt:
        "vRA and vRO struck through, with an arrow down to Kestra. Kestra connects to Terraform, ServiceNow, Ansible and scripts, with vSphere, Nutanix and Proxmox together underneath.",
    legacy: ["vRA", "vRO"],
    platformsLabel: "Your choice of hypervisor",
}

// The H1 is a question, so the HowTo schema gets its own name.
export const HOWTO_NAME = "Migrate from VMware vRA and vRO to Kestra"

export const LEAVE = {
    title: "Why Start With the Orchestrator",
    soft: "With the Orchestrator",
    lead: "vSphere 8 and vRA lose general support on the same day, but you can replace them separately. In Kestra, a change of hypervisor only touches the tasks that create the VMs.",
    columns: [
        {
            icon: "mdi:calendar-clock-outline",
            title: "The Deadline and the Renewal",
            bullets: [
                `**General support for both ends on October 11, 2027.** Upgrading to VCF 9.0 doesn't buy time, because [its own support ends on September 17, 2027](${SUPPORT_DATES}). You would need 9.1.`,
                "**No longer sold on its own.** vRA is part of VMware Cloud Foundation, licensed per core on subscription, so the automation layer is priced as part of the hypervisor.",
                `**Renewals are going up.** [Gartner expects](${GARTNER}) most VMware customers' bills to grow by 200 to 500 percent at their next renewal.`,
            ],
        },
        {
            icon: "mdi:road-variant",
            title: "Automation Tied to One Hypervisor",
            bullets: [
                "**The workflows don't follow the VMs.** Workflows built on the vCenter plugin only act on vCenter, so a VM you move to Nutanix or Proxmox leaves them behind.",
                `**VMware decides what your automation can reach.** VCF 9 [ended support for Pipelines and the vRO Update Manager plugin](${VCF_90_NOTES}). Native AWS, Azure and GCP management is deprecated and [off by default in 9.1.1](${VCF_911_NOTES}), until an administrator turns it back on.`,
                "**Few plugins reach outside VMware.** Every other integration is a library you write and then maintain yourself, and the Git integration needs a vRA licence.",
            ],
        },
    ],
    after: "You can leave vRA and keep vSphere.",
    afterSoft: "and keep vSphere.",
}

// From the story's page, /stories/fortune-500-company, as quoted in the
// full guide.
export const QUOTE = {
    text: "We eliminated the high cost and risk of VMware vRA. What used to take 6 months now takes 6 days with Kestra.",
    person: "Principal Hosting",
    company: "Fortune 500 manufacturer",
    href: "/stories/fortune-500-company",
    stats: [
        { value: "30×", label: "faster delivery" },
        { value: "90%", label: "lower licensing cost than Aria Automation" },
        { value: "5", label: "isolated automation platforms" },
    ],
}

export const DIAGRAMS = {
    headingId: "vra-keep-title",
    title: "What Changes When You Move to Kestra",
    soft: "When You Move to Kestra",
    scrollHint: "Scroll sideways to see the full diagram.",
    lead: "ServiceNow, Terraform, Ansible, your CMDB, IPAM, secrets manager and infrastructure targets stay where they are. Kestra replaces the workflow engine, and you decide where the catalog and the resource inventory live afterwards.",
    today: {
        label: "Today",
        caption: "Your current estate with vRA and vRO. Dark boxes are what vRA or vRO owns, white boxes are yours and stay.",
        alt: "Your current estate with vRA and vRO: six parts around the vRA and vRO workflow engine, with request intake and governance, triggers and events, records of truth, platform services, execution tooling and templates, and the targets they act on. Dark boxes are what vRA or vRO owns, white boxes are yours and stay.",
    },
    tabsLabel: "With Kestra",
    targets: [
        {
            label: "Kestra under your ITSM",
            caption: "ServiceNow or BMC Helix keeps the catalog, approvals, request history and CMDB. Kestra replaces vRO, and the ITSM calls a Kestra flow where it previously called vRA.",
            alt: "Example estate with Kestra under your existing ITSM: Kestra is the workflow engine, Kestra triggers replace vRO schedules, the vRA lifecycle is retired, the ITSM portal stays as the front door and catalog, and the CMDB holds the record of what was deployed.",
        },
        {
            label: "Kestra as your front door",
            caption: "Kestra Apps become the catalog, with a form in front of each flow. Approvals run in Kestra, and Kestra Assets hold the inventory of what was provisioned.",
            alt: "Example estate with Kestra as your front door: Kestra Apps become the front door and catalog, Kestra Assets hold the record of what was deployed, Kestra is the workflow engine, and the vRA lifecycle is retired.",
        },
    ],
}

// `{totalPlugins}` is filled in by the page with the live count.
export const COMPARE = {
    title: "vRA and vRO vs Kestra",
    columns: ["vRA and vRO", "Kestra"],
    rows: [
        {
            label: "What it reaches",
            values: [
                "VMware, with a handful of built-in plugins that reach outside it",
                "vSphere, Nutanix and Proxmox, cloud accounts, Kubernetes, ITSM and CMDB, IPAM and DNS, Terraform and Ansible",
            ],
        },
        {
            label: "Integrations",
            values: [
                "Libraries you write and maintain yourself",
                "{totalPlugins}+ plugins, including Infoblox, NetBox and SolarWinds",
            ],
        },
        {
            label: "Workflow definitions",
            values: [
                "Held in vRO. The Git integration needs a vRA licence.",
                "Declarative YAML in your own Git repository, reviewed through pull requests",
            ],
        },
        {
            label: "Task code",
            values: [
                "vRO JavaScript",
                "Python, Shell, PowerShell or another language that runs in a container",
            ],
        },
        {
            label: "Licensing",
            values: [
                "Sold inside VMware Cloud Foundation, per core on subscription",
                "Open source core. Kestra Enterprise is licensed by instance.",
            ],
        },
        {
            label: "Roadmap",
            values: [
                "Decided by VMware. Several vRO plugins were deprecated in VCF 9.",
                "Open source core, so the definitions don't depend on a proprietary editor",
            ],
        },
    ],
    moreLead: "More detail",
    more: [
        { label: "Aria Automation alternatives", href: ALTERNATIVES },
        { label: "Open-source vRA replacement", href: OPEN_SOURCE },
    ],
}

export const HOW = {
    headingId: "vra-how-title",
    title: "Your Catalog Item as One Versioned File",
    soft: "as One Versioned File",
    lead: [
        "Take a catalog item that provisions a VM. In vRA and vRO it's a request form, a cloud template, and the workflows and actions behind them. In Kestra it's one flow file you keep in Git and review through pull requests.",
    ],
    demoTitle: "See it running",
    demoText:
        "This 8-minute demo shows Kestra running the VM lifecycle on vSphere, from the request to the audit trail. Only the vCenter steps are tied to VMware.",
    demo: {
        id: DEMO_VIDEO,
        title: "Kestra replacing vRA: the VM lifecycle on vSphere",
    },
    partsTitle: "The same service in vRA and vRO",
    parts: [
        "Catalog item and request form",
        "Cloud template",
        "vRO workflows and actions",
        "Configuration elements and SecureStrings",
    ],
    kestraTitle: "In Kestra, one flow file covers all of it",
    // Each callout highlights its lines in the flow. See RANGES in
    // VraScene.astro for the line ranges.
    callouts: [
        "Catalog item → flow id",
        "Request form → inputs",
        "Cloud template → clone task",
        "Workflow items → tasks",
        "SecureString → secret()",
        "Retry code → retry",
    ],
    calloutHint: "Select one to highlight its part of the flow.",
    flowFile: "vmware-provision-configure-register.yaml",
    note: `From the [VMware VM provisioning blueprint](${BLUEPRINT}). The vCenter task needs Kestra Enterprise Edition.`,
}

export const WHERE = {
    headingId: "vra-where-title",
    // The block title only draws the letters in BlockTitle.astro.
    title: "Where Each Part Ends Up",
    columns: ["Kestra under your ITSM", "Kestra as your front door"],
    rows: [
        {
            label: "Catalog and request forms",
            values: ["ITSM catalog, each item calling a Kestra flow", "Kestra Apps"],
        },
        {
            label: "Approvals",
            values: [
                "ITSM approval step. Kestra receives the approved request.",
                "Kestra, with an Approval task or Cases",
            ],
        },
        {
            label: "Request history",
            values: ["ITSM, with execution detail in Kestra", "Kestra executions"],
        },
        {
            label: "Inventory of what was provisioned",
            values: [
                "ITSM CMDB",
                "Kestra Assets, with the CMDB updated from flows if one is kept",
            ],
        },
        {
            label: "Resource actions",
            values: [
                "Kestra flows, invoked from the ITSM against a CMDB record",
                "Kestra flows, attached to the asset",
            ],
        },
        { label: "Everything else", values: ["Unchanged", "Unchanged"] },
    ],
    moreLead: "More detail",
    more: [{ label: "The two target architectures", href: `${FULL_GUIDE}#section-3-1-2` }],
}

export const PLAN_TITLE = "vRA and vRO Migration Plan in 4 Stages"
export const PLAN_SOFT = "in 4 Stages"

export type StepVisual =
    | { kind: "brief"; label: string; shot: "translation" | "waves"; alt: string; caption: string; callout?: { title: string; body: string } }
    | { kind: "phases"; label: string; alt: string; caption: string }
    | { kind: "checklist"; label: string; callout: { title: string; body: string }; listTitle: string; list: string[] }

export const STEPS: {
    label: string
    // A nested array is a list of small bullets.
    paragraphs: (string | string[])[]
    // Small text after the paragraphs.
    note?: string
    cta?: { label: string; href: string }
    visual: StepVisual
}[] = [
    {
        label: "Assess",
        paragraphs: [
            "Decide what happens to each part of your environment, then inventory, rationalize and classify the workflows that move.",
            [
                "**Fewer workflows move than the export shows.** Workflows that have not run in twelve months are candidates for retirement, near-duplicates collapse into one flow with inputs, and wrappers carry no conversion cost.",
                "**The Migration Assistant does most of this for you.** It's free and open source, and reads your exported package on your own machine.",
            ],
        ],
        note: `Stage 1 in detail: [section 3 of the full guide](${FULL_GUIDE}#section-3).`,
        cta: ASSESS,
        visual: {
            kind: "brief",
            label: "The Migration Assistant's brief for a sample load balancer service",
            shot: "translation",
            alt: "The brief's recommendation to convert: 59 of 59 elements have a path to Kestra and 47 are ready now, with a table of each vRA and vRO part, what it becomes in Kestra, and whether it converts directly or needs a redesign.",
            caption: "The brief for a sample load balancer service: each part, what it becomes in Kestra, and whether it converts directly or needs a redesign.",
        },
    },
    {
        label: "Proof of Concept",
        paragraphs: [
            "Build two or three real workflows with us, on Kestra Enterprise, measured against vRA on the same criteria.",
            "A proof of concept runs for three weeks from the kick-off call, including the install. You end with working flows, a measured conversion rate, before-and-after numbers, and a sizing and quotation.",
        ],
        note: `Stage 2 in detail: [section 4 of the full guide](${FULL_GUIDE}#section-4).`,
        cta: TALK,
        visual: {
            kind: "phases",
            label: "The five phases of a proof of concept",
            alt: "The five phases of a proof of concept: 01 Scoping, before kick-off; 02 Launchpad, day 0; 03 Install, first days; 04 Sprint, weeks 1 to 3; 05 Review and decision, weekly and at the end. Launchpad through Review and decision span three weeks from kick-off, with weekly working sessions across the Sprint and Review phases.",
            caption: "The five phases of a proof of concept.",
        },
    },
    {
        label: "Migrate",
        paragraphs: [
            "Convert one pattern group at a time, with acceptance criteria agreed before each wave starts.",
            "vRA keeps running until each wave is verified and switched over, so every wave is reversible until you retire it.",
        ],
        note: `Stage 3 in detail: [section 5 of the full guide](${FULL_GUIDE}#section-5).`,
        visual: {
            kind: "brief",
            label: "The two waves the brief proposes, and the wrap-before-replacing step",
            shot: "waves",
            alt: "The two waves in the brief: Wave 1 holds the four load-balancer workflows with all 30 entry criteria met, and Wave 2 replaces vRA's app, flow and resources, starting once Wave 1 is migrated and verified, with 15 of 16 criteria met.",
            caption: "The two waves the brief proposes for the same sample load balancer service.",
            callout: {
                title: "Wrap Before Replacing",
                body: "A useful intermediate step is to point the existing trigger at a Kestra flow that calls the vRO workflow. Once the trigger path works, replace the vRO workflow itself. Each change can then be tested separately.",
            },
        },
    },
    {
        label: "Exit",
        paragraphs: [
            "Retire the vRA side of each wave once it is verified, then decommission and close out the licence.",
            "Term licences do not refund mid-contract, so build the wave plan backwards from the renewal date, or from October 11, 2027 if that comes first, and leave enough time to validate the final wave before notice is due.",
        ],
        note: `Stage 4 in detail: [section 6 of the full guide](${FULL_GUIDE}#section-6).`,
        cta: { label: "Work out your payback", href: PAYBACK },
        visual: {
            kind: "checklist",
            label: "The renewal and support dates, and the checklist that validates the exit from each wave",
            callout: {
                title: "Two Dates Set the Schedule",
                body: "If the last wave slips past your renewal date, you renew, and the saving moves out by a full term. After October 11, 2027, when general support for Aria Automation 8.18 ends, whatever still runs on vRA gets no new patches.",
            },
            listTitle: "Validate the exit from each wave",
            list: [
                "Nothing still routes to vRO for these workflows.",
                "No schedule still fires there.",
                "No catalog item still points at it.",
                "No subscription still listens for a lifecycle event that these workflows depended on.",
            ],
        },
    },
]

// A step's text as one plain string, for schema fields.
export const stepText = (step: (typeof STEPS)[number]) =>
    step.paragraphs.flat().map(plain).join(" ")

const TINTS = ["#E6C359", "#59E659", "#59BCE6", "#E67FA2"]

export const PLAN_DOMAINS = STEPS.map((step, i) => ({
    id: `vra-${step.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    label: `${i + 1}. ${step.label}`,
    tint: TINTS[i],
    title: `${i + 1}. ${step.label}`,
    description: stepText(step),
    descriptionHtml:
        step.paragraphs
            .map((block) =>
                typeof block === "string"
                    ? `<p>${rich(block)}</p>`
                    : `<ul class="vra-small-list">${block.map((item) => `<li>${rich(item)}</li>`).join("")}</ul>`,
            )
            .join("") +
        (step.note ? `<p><small>${rich(step.note)}</small></p>` : ""),
    cta: step.cta ?? null,
}))

export const REVIEW = {
    headingId: "vra-enterprise-title",
    title: "Enterprise Ready",
    download: "Download the PDF",
    items: [
        {
            icon: "mdi:map-outline",
            title: "The Capability Map",
            text: "One row per thing in the vRA and vRO world, what it becomes in Kestra, and which edition you need. Grouped by the six parts, with Direct and Redesign marking how each one converts.",
            pdf: "https://hs.kestra.io/hubfs/kestra-vmware-migration-capability-map.pdf",
        },
        {
            icon: "mdi:server-network",
            title: "Deployment Options",
            text: "Where Kestra runs, backends, components, restricted network zones, HA and sizing, and the named gaps, including what an air-gapped install needs before anything starts.",
            pdf: "https://hs.kestra.io/hubfs/kestra-deployment-options-enterprise-edition.pdf",
        },
        {
            icon: "mdi:shield-check-outline",
            title: "Security and Compliance",
            text: "The SOC 2 Type 2 and GDPR audit, self-hosted and air-gapped deployment, where your data lives, and the controls for identity, secrets, audit, tenant isolation and transport.",
            pdf: "https://hs.kestra.io/hubfs/kestra-security-overview-enterprise-edition.pdf",
        },
    ],
}

export const START = {
    title: "Get Started",
    soft: "Started",
    items: [
        {
            icon: "mdi:clipboard-search-outline",
            title: "Run the Assessment",
            text: "Export your vRO package, then run the Kestra Migration Assistant for vRA on your own machine. You get a brief describing your estate, a recommendation for every workflow, the Kestra plugins that cover your integrations, and a migration plan in waves.",
            cta: ASSESS,
        },
        {
            icon: "mdi:account-hard-hat-outline",
            title: "Run a Proof of Concept With Us",
            text: "A migration proof of concept uses two or three workflows from your environment, including at least one difficult one, and connects them to the systems they use today.",
            cta: { ...TALK, solid: true },
        },
        {
            icon: "mdi:file-code-outline",
            title: "Start With Open Source",
            text: "Kestra's core is open source and requires no commercial agreement. Install it, choose a small set of real workflows, and build them. The [infrastructure automation use case](/infra-automation) is a practical starting point.",
            cta: { ...TRY, solid: false },
        },
    ],
}

export const FAQ_TITLE = "Questions from vRA and vRO Teams"
export const FAQ_SOFT = "from vRA and vRO Teams"

// The questions this page adds before the full guide's own FAQ.
export const FAQ_FIRST = [
    {
        question: "Should we upgrade to VCF Automation 9 or replace it?",
        answer: "Upgrade if you are staying on VMware Cloud Foundation and your workflows rarely leave VMware. Go straight to 9.1, because general support for 9.0 ends on September 17, 2027, before vSphere 8. Check first whether you use Pipelines or the vRO Update Manager plugin, which VCF 9 no longer supports. Replace it if your workflows also have to reach other systems, or if you haven't settled on a hypervisor. They then run in Kestra, and vSphere stays for as long as you need it.",
    },
    {
        question: "Are vRA, Aria Automation and VCF Automation the same product?",
        answer: "Yes, under three successive names. vRealize Automation (vRA) became Aria Automation, then VCF Automation in VMware Cloud Foundation 9. vRealize Orchestrator (vRO) became Aria Automation Orchestrator, then VCF Operations orchestrator. This plan applies whichever name your version carries.",
    },
]
