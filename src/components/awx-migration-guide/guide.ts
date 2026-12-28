import { escapeHtml } from "~/components/migration/highlight"
import type { HeroRow } from "~/components/airflow-migration-guide/AfHeroVisual.astro"
import { AWX_EXPORT, lineOf } from "./lab"

// Links to Red Hat and the AWX repository are competitor sites.
const NOFOLLOW = "nofollow noopener"

// Inline markdown (code, bold, links) to HTML. External links are all
// competitor sites here, so they open in a new tab with nofollow.
export const rich = (text: string) =>
    escapeHtml(text)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, href: string) =>
            href.startsWith("http")
                ? `<a href="${href}" target="_blank" rel="${NOFOLLOW}">${label}</a>`
                : `<a href="${href}">${label}</a>`,
        )

// The same text with the markdown marks dropped, for schema fields.
export const plain = (text: string) =>
    text
        .replace(/`([^`]+)`/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")

const VS_AAP = "/vs/ansible-automation-platform"
const ALTERNATIVES = "/resources/infrastructure/awx-alternatives"
const ANSIBLE = "/orchestration/ansible"
const BLUEPRINT = "/blueprints/ansible-rolling-patch-wave"
const AAP_24_EOM =
    "https://www.redhat.com/en/blog/end-of-maintenance-support-for-ansible-automation-platform-2.4"
const AWX_RELEASE_STATUS = "/resources/infrastructure/awx-release-status"
const AWS_LISTING = "https://aws.amazon.com/marketplace/pp/prodview-sa5doyy5jsvkm"

// Buttons repeated across the page.
const TRY = { label: "Try Kestra OSS", href: "/get-started", solid: true }
const TALK = { label: "Book a migration call", href: "/demo", solid: false }

export const HERO = {
    title: "Migrate from AWX and Ansible Automation Platform to Kestra",
    lead: "Keep your playbooks. Replace the controller and modernize everything built around it.",
    // The secondary button scrolls to the AWX vs AAP vs Kestra table.
    ctas: [
        { ...TALK, solid: true, arrow: true },
        { label: "See how it works", href: "#awx-keep-title", solid: false },
    ],
    visualAlt:
        "AWX and AAP struck through, with an arrow down to Kestra. Kestra connects your Ansible playbooks with Terraform, ServiceNow, Helm, Slack and scripts.",
}

const awxLine = (needle: string) => lineOf(AWX_EXPORT, needle)

// Lines and line numbers from the lab's awx export of linux-patching.
export const HERO_ROWS: HeroRow[] = [
    {
        code: [
            [awxLine("survey_enabled:"), "  survey_enabled: <c>true</c>"],
            [awxLine("survey_spec:"), "    survey_spec:"],
        ],
        kestra: { id: "inputs", type: "flow inputs", plugin: "", fallback: "mdi:form-textbox" },
    },
    {
        code: [
            [awxLine("  project:"), "  project:"],
            [awxLine("name: linux-playbooks"), "    name: <s>linux-playbooks</s>"],
            [awxLine("playbook:"), "  playbook: <s>playbooks/patch.yml</s>"],
        ],
        kestra: { id: "ansible", type: "ansible.cli.AnsibleCLI", fallback: "mdi:ansible" },
    },
    {
        code: [
            [awxLine("- name: weekly-patch"), "- name: <s>weekly-patch</s>"],
            // A plain YAML scalar folds onto the next line with the same value.
            [awxLine("rrule:"), "  rrule: <s>DTSTART:20260103T020000Z</s>"],
            ["", "   <s>RRULE:FREQ=WEEKLY;INTERVAL=1;BYDAY=SA</s>"],
        ],
        kestra: { id: "weekly_patch", type: "core.trigger.Schedule", fallback: "mdi:clock-outline" },
    },
]

// The approved copy (awx-guide-copy-v5) verbatim. Bullets and paragraphs
// are inline markdown, rendered with rich().
export const LEAVE = {
    title: "Why Teams Leave AWX and Ansible Automation Platform (AAP)",
    lead: "Most teams leave to modernize their automation, adding self-service, provisioning, event-driven runs and one audit trail for everything that runs, AI agents included.",
    columns: [
        {
            icon: "mdi:ansible",
            title: "If You Run AWX",
            bullets: [
                `**No more releases.** The last one was [24.6.1, in July 2024](${AWX_RELEASE_STATUS}), and in November 2026 the maintainers removed the release pipeline.`,
                "**Your engineers carry it.** Security fixes and upgrades for the controller are now your team's work.",
                "**Self-service is a build project.** Surveys only reach people with a controller login, so teams write and maintain their own portal.",
            ],
        },
        {
            icon: "mdi:redhat",
            title: "If You Run Ansible Automation Platform (AAP)",
            bullets: [
                `**AAP 2.4 lost maintenance support.** [Support ended June 30, 2026](${AAP_24_EOM}), and getting up to date means RHEL 9 first, with no direct jump from 2.4 to 2.7.`,
                `**Priced per managed node.** Red Hat's own [AWS Marketplace listing](${AWS_LISTING}) is $19,250 per 100 nodes per year, so 5,000 nodes come to $962,500 before any discount.`,
                "**Logic between steps costs extra.** Workflow templates chain job templates on success or failure. Branching on results, loops and AI agent steps need the automation orchestrator, a paid add-on on AAP 2.7.",
            ],
        },
    ],
    after: "Either way, your playbooks stay exactly as they are.",
}

// Quote from the story's frontmatter, src/contents/customer-stories/
// scaling-secure-infrastructure-at-credit-agricole-with-kestra/index.md.
export const QUOTE = {
    text: "Kestra allowed us to move from fragmented automation to a unified control plane—secure, scalable, and manageable by all our teams.",
    person: "Julien Legrand, Data Product Owner",
    company: "Crédit Agricole",
    href: "/stories/credit-agricole",
    // TODO: replace with an AWX/AAP field quote, cleared by the account owner.
}

export const DIAGRAMS = {
    headingId: "awx-keep-title",
    title: "What Changes When You Move to Kestra",
    scrollHint: "Scroll sideways to see the full diagram.",
    lead: "Your playbooks and inventories move over as they are. Kestra replaces the controller, adds self-service and AI agents in front of it, and brings Terraform, Helm and scripts into the same flows.",
    todayAlt:
        "Requests from ITSM forms, chat bots and a homegrown portal go to the AWX or AAP controller, which runs your Ansible content. Terraform, Helm and scripts live in other tools, each with its own pipeline, logs and access.",
    kestraAlt:
        "Requests from ITSM forms, new Kestra Apps and AI agents through MCP go to Kestra, with conditions and loops, retries and subflows, event triggers with no rulebook, and approvals. Kestra runs your Ansible content and Terraform, Helm and scripts in the same flow, with one execution history, audit log and set of permissions.",
}

export const COMPARE = {
    title: "AWX vs AAP vs Kestra",
    columns: ["AWX", "AAP", "Kestra"],
    rows: [
        { label: "What it automates", values: ["Ansible playbooks", "Ansible playbooks", "Ansible, Terraform, Helm, scripts and APIs, each in its own container"] },
        { label: "Who can request work", values: ["Controller users, through surveys", "AAP users, through surveys and a self-service portal, and AI agents through an MCP server in technology preview", "Anyone you grant access, from an App, your ITSM, a chat or an AI agent"] },
        { label: "Reacting to events", values: ["Separate EDA server", "Event-Driven Ansible, with rulebooks and decision environments", "Webhook, schedule and streaming triggers on the flow"] },
        { label: "Logic between steps", values: ["Success and failure paths, approvals", "Same, plus branching, loops and AI steps with the orchestrator add-on", "Branching, loops, retries, approvals and subflows in every edition"] },
        { label: "Where playbooks live", values: ["Git", "Git", "Git"] },
        { label: "Where job definitions live", values: ["Controller database, or Git through collections that sync it", "Controller database, or Git through collections that sync it", "YAML files in Git. The file is the job, with no sync step."] },
        { label: "Teams and networks", values: ["Organizations, RBAC, execution nodes", "Organizations, RBAC, automation mesh", "Namespaces, RBAC, workers in each network"] },
        { label: "Cost model", values: ["Free, your engineers run it", "Per managed node, plus add-ons", "Open source core, paid edition priced independently of managed nodes"] },
        { label: "Releases and support", values: ["Last release July 2024, community support", "Red Hat support, 2.4 out of maintenance", "Regular releases, community and commercial support"] },
        { label: "Best fit", values: ["Teams with engineers to maintain it", "Teams standardized on Red Hat", "Teams that want Ansible, provisioning and self-service in one platform, without per-node pricing"] },
    ],
    moreLead: "More detail",
    more: [
        { label: "Kestra vs Ansible Automation Platform", href: VS_AAP },
        { label: "AWX alternatives", href: ALTERNATIVES },
    ],
}

export const HOW = {
    headingId: "awx-how-title",
    title: "Your Job Template as One Versioned File",
    lead: [
        "Take a job template that patches Linux hosts. In AWX or AAP it's four objects: the template, its survey, a credential and a schedule. In Kestra it's one flow file you keep in Git and can still edit in the no-code editor, with revision history on every change.",
    ],
    controllerTitle: "The same job in AWX or AAP",
    // A screen recording fills the left side on desktop; the four
    // screenshots stand in for it on small screens and with reduced motion.
    // See MEDIA in AwxScene.astro.
    controllers: ["AWX", "AAP"],
    screens: ["Job template details", "Survey", "Machine credential", "Schedule"],
    kestraTitle: "In Kestra, one flow file covers all of it",
    // Each callout highlights its lines in the flow. See CALLOUTS in
    // AwxScene.astro for the line ranges.
    callouts: [
        "Job template → flow id",
        "Survey → inputs",
        "Project and execution environment → git.Clone and containerImage",
        "Credential → secret()",
        "Schedule → Schedule trigger",
    ],
    // Not a mapping: the flow's own MCP trigger, which makes it a named tool.
    extraCallout: "AI agents → MCP trigger",
    calloutHint: "Select one to highlight its part of the flow.",
    // One line under the flow, and in awx.md.
    pluginNote: "This example needs plugin-ansible 3.0 or later.",
    // TODO: confirm Kestra 2.1 is GA, else say 2.1 (pre-release). Kept from
    // the lab versions line that used to sit under the result.
}

export const SURVEY = {
    title: "Take Requests From Wherever Your Teams Work",
    lead: [
        "Kestra Apps put the same form in front of the people who request the work, with RBAC deciding who can run what. The same flow also takes requests from AI agents, webhooks and the API.",
    ],
    controllers: [
        { label: "AWX", caption: "The survey on the `linux-patching` job template." },
        {
            label: "AAP",
            caption: "The same survey in AAP. AAP also offers a self-service portal for people with an AAP login, installed separately. AAP 2.6 and later include an MCP server, in technology preview.",
        },
    ],
    doors: [
        {
            kind: "app" as const,
            label: "Kestra App",
            caption: "A form for people who never open Kestra. Same inputs as the survey, plus an optional ticket number.",
        },
        {
            kind: "agent" as const,
            label: "AI Agent",
            caption: "Ask Claude for the patch run in plain language. It starts the same flow with the same inputs, through the Kestra MCP server.",
        },
        {
            kind: "curl" as const,
            label: "Webhook or API",
            caption: "One call to the executions API starts the flow, the same way you call the controller's API today. Add a Webhook trigger and an alert, a ServiceNow catalog item or a chat bot can start it too, with no rulebook or separate event server.",
        },
    ],
    // Transcribed from the lab's Claude Code session.
    agent: {
        title: "Claude Code, connected to Kestra's MCP server",
        request: "Patch openssl on our prod Linux hosts. Ticket OPS-4821.",
        call: 'kestra - patch_linux_hosts (MCP)(environment: "prod", packages: "openssl", ticket: "OPS-4821")',
        result: `{
  "environment": "prod",
  "ticket": "OPS-4821",
  "hosts": {
    "linux-prod-01": "ok",
    "linux-prod-02": "ok"
  },
  "packages": "openssl"
}`,
        reply: "I ran the Kestra patch flow for `openssl` on prod under ticket OPS-4821. It updated one host at a time, and it reported success on both:",
        table: {
            head: ["Host", "Result"],
            rows: [
                ["linux-prod-01", "ok"],
                ["linux-prod-02", "ok"],
            ],
        },
    },
    after: "All three requests start the same flow, and each one lands in the same execution history.",
}

export const PLAN_TITLE = "AWX and AAP Migration Plan in 4 Steps"

export type StepVisual =
    | { kind: "inventory"; label: string; exportLabel: string }
    | {
          kind: "results"
          label: string
          tabsLabel: string
          labels: [string, string]
          awxCaption: string
          kestraCaption: string
      }
    | { kind: "launch"; label: string; callout: { title: string; body: string } }
    | { kind: "schedule"; label: string; caption: string }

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
        label: "Inventory",
        paragraphs: [
            "List everything the controller holds.",
            [
                "**Config already in Git?** Those files are your list, so skip the export.",
                "**Otherwise,** run `awx export` to get your job templates, surveys, schedules and inventories in one file.",
            ],
            "Either way, recreate credentials as [Kestra secrets](/docs/concepts/secret), or point Kestra Enterprise at your [existing secrets manager](/docs/enterprise/governance/secrets-manager).",
        ],
        note: "On AAP 2.5 and later, run `export AWXKIT_API_BASE_PATH=/api/controller/` first.",
        visual: {
            kind: "inventory",
            label: "The awx export mapped to the flow, with the full output from the lab one click away",
            exportLabel: "See the full export",
        },
    },
    {
        label: "Prove It",
        paragraphs: [
            "Pick one job template that runs often and that people request through a survey, and move it end to end: same playbook, same execution environment image, same hosts, same inputs. Then compare the controller's job output with the Kestra execution.",
            `Start from one of the [Ansible blueprints](${ANSIBLE}), on your own or with our engineers.`,
        ],
        cta: TALK,
        visual: {
            kind: "results",
            label: "The job output in AWX and the execution in Kestra, one per tab",
            tabsLabel: "Job output",
            labels: ["AWX job", "Kestra execution"],
            awxCaption: "The AWX job for linux-patching, ending with the PLAY RECAP.",
            kestraCaption: "The Kestra execution, ending with the same recap.",
        },
    },
    {
        label: "Convert and Run Both",
        paragraphs: [
            "Move the rest in waves, by team or by environment.",
            "Keep each schedule enabled on one side only.",
        ],
        visual: {
            kind: "launch",
            label: "The task that launches a job template through the controller's API",
            callout: {
                title: "Launch What Hasn't Moved Yet From Kestra",
                body: "A Kestra flow can launch any job template that is still in the controller and wait for the result. Requesters go to Kestra from day one, whether the work behind the request has moved or not.",
            },
        },
    },
    {
        label: "Switch Off",
        paragraphs: [
            "When a wave has run clean in Kestra, disable its schedules and templates in the controller. Keep the controller read-only for as long as you need its job history, then shut it down. On AAP, plan the last wave ahead of the renewal date.",
        ],
        visual: {
            kind: "schedule",
            label: "The schedule, disabled in the controller",
            caption: "The weekly-patch schedule, disabled in the controller.",
        },
    },
]

// A step's text as one plain string, for schema fields.
export const stepText = (step: (typeof STEPS)[number]) =>
    [...step.paragraphs.flat(), ...(step.note ? [step.note] : [])].map(plain).join(" ")

const TINTS = ["#E6C359", "#59E659", "#59BCE6", "#E67FA2"]

export const PLAN_DOMAINS = STEPS.map((step, i) => ({
    id: `awx-${step.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    label: `${i + 1}. ${step.label}`,
    tint: TINTS[i],
    title: `${i + 1}. ${step.label}`,
    description: stepText(step),
    descriptionHtml:
        step.paragraphs
            .map((block) =>
                typeof block === "string"
                    ? `<p>${rich(block)}</p>`
                    : `<ul class="awx-small-list">${block.map((item) => `<li>${rich(item)}</li>`).join("")}</ul>`,
            )
            .join("") +
        (step.note ? `<p><small>${rich(step.note)}</small></p>` : ""),
    cta: step.cta ?? null,
}))

// The blueprint is the "Rolling patch wave" entry on /orchestration/ansible
// (src/contents/orchestration/ansible.yaml, blueprintId ansible-rolling-patch-wave).
export const START = {
    title: "Get Started",
    items: [
        {
            icon: "mdi:file-code-outline",
            title: "Try It on Your Own",
            text: `Install the open source edition and start from the [rolling OS patch wave blueprint](${BLUEPRINT}). Point it at your playbook repository and hosts, and run your first playbook outside the controller.`,
            cta: { ...TRY, solid: false },
        },
        {
            icon: "mdi:account-hard-hat-outline",
            title: "Talk to Our Team",
            text: "Talk to an engineer about your controller setup and whether Kestra fits it. If it does, we'll help you plan and run a proof of concept with your own playbooks and hosts.",
            cta: { ...TALK, solid: true },
        },
    ],
    // TODO: swap to a 'Patch Linux hosts with Ansible' blueprint of this
    // page's flow once published.
}

export const REVIEW = {
    headingId: "awx-enterprise-title",
    title: "Enterprise Ready",
    download: "Download the PDF",
    items: [
        {
            icon: "mdi:shield-check-outline",
            title: "Security and Compliance",
            text: "SOC 2 Type 2 and GDPR, independently audited. The overview covers identity, secrets, audit logs, tenant isolation and transport for your security review.",
            pdf: "https://hs.kestra.io/hubfs/kestra-security-overview-enterprise-edition.pdf",
        },
        {
            icon: "mdi:server-network",
            title: "Deployment Options",
            text: "Where Kestra runs, the backends it needs, restricted network zones, high availability and sizing. It also says what an air-gapped install needs before it starts.",
            pdf: "https://hs.kestra.io/hubfs/kestra-deployment-options-enterprise-edition.pdf",
        },
        {
            icon: "mdi:lan",
            title: "Worker Groups",
            text: "Run each task in the network, region or host it needs to reach. Workers connect outbound to the control plane, so a restricted zone needs no inbound firewall rules.",
            pdf: "https://hs.kestra.io/hubfs/EE%20handouts%20and%20migration%20guides/kestra-worker-groups-enterprise-edition.pdf",
        },
    ],
}
