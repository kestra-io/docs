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
const AWX_RELEASE_PIPELINE = "https://github.com/ansible/awx/pull/16803"

export const HERO = {
    title: "Migrate from AWX and Ansible Automation Platform to Kestra",
    subhead: "Keep your playbooks. Replace the controller.",
    lead: "Moving off AWX, Ansible Tower or Red Hat Ansible Automation Platform? Your playbooks, roles and collections stay as they are. What moves is the controller configuration around them: job templates, surveys, credentials, schedules and workflow templates.",
    ctas: [
        { label: "Try Kestra OSS", href: "/docs/quickstart", solid: true },
        { label: "Talk to a migration engineer", href: "/demo" },
    ],
    todo: "TODO (Virgile): confirm the split between this H1 and the meta title, which keeps 'Migration Guide'",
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

// Sections 2, 4, 6, 7 and 8 use the approved copy (awx-guide-copy-v3)
// verbatim. Bullets and paragraphs are inline markdown, rendered with rich().
export const LEAVE = {
    title: "Why Teams Leave AWX and AAP",
    columns: [
        {
            icon: "mdi:ansible",
            title: "If You Run AWX",
            bullets: [
                `**No more published releases.** The last one is [24.6.1, from July 2024](${AWX_RELEASE_PIPELINE}).`,
                "**Your engineers patch the controller.** Security fixes and upgrades are now your team's work.",
                "**Self-service means building it yourself.** Surveys only reach people with a controller login, so teams end up writing their own portal.",
            ],
        },
        {
            icon: "mdi:redhat",
            title: "If You Run AAP",
            bullets: [
                `**AAP 2.4 is out of maintenance.** [Support ended June 30, 2026](${AAP_24_EOM}), and the upgrade means RHEL 9 and a new installer.`,
                "**Priced per managed node.** Every host you automate adds to the renewal.",
                "**Anything beyond Ansible requires an add-on.** The automation orchestrator is sold separately and needs AAP 2.7.",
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
    todo: "TODO: replace with an AWX/AAP field quote, cleared by the account owner (urgent)",
}

export const DIAGRAMS = {
    headingId: "awx-keep-title",
    title: "What You Keep, What You Replace",
    lead: "The controller is the only thing that changes. Your Ansible content stays where it is, and the tools around it move into the same flow.",
    todayAlt:
        "Today, with AWX or AAP: requests from ITSM forms, chat and AI agents and a homegrown portal go to the AWX or AAP controller, which holds job templates, surveys, schedules, credentials and RBAC and runs your Ansible content (playbooks and roles, inventories, execution environments). Terraform, Helm, scripts and cron sit in separate tools that are not connected, with separate pipelines, logs and access.",
    kestraAlt:
        "With Kestra: the same requests, from ITSM forms, chat and AI agents, and Kestra Apps or your own portal, go to Kestra, which holds flows, Apps, triggers, secrets, approvals and RBAC. Playbooks and roles, inventories and execution environments are marked keep and stay as they are. Terraform and Helm are also kept, and with scripts and schedules they run in the same flow.",
}

export const COMPARE = {
    title: "AWX vs AAP vs Kestra",
    columns: ["AWX", "AAP", "Kestra"],
    rows: [
        { label: "What it automates", values: ["Ansible playbooks", "Ansible playbooks + orchestrator add-on for other tools", "Ansible, Terraform, Helm, scripts and ITSM tickets in one flow"] },
        { label: "Who can request work", values: ["Controller users, through surveys", "AAP users, through surveys and a self-service portal", "Anyone you grant access, from an App, your ITSM, a chat or an AI agent"] },
        { label: "Reacting to events", values: ["Separate EDA server", "Event-Driven Ansible, with rulebooks and decision environments", "Webhook, schedule and streaming triggers on the flow"] },
        { label: "Where playbooks live", values: ["Git", "Git", "Git, unchanged"] },
        { label: "Where job definitions live", values: ["Controller database", "Controller database", "YAML files in Git"] },
        { label: "Teams and networks", values: ["Organizations, RBAC, execution nodes", "Organizations, RBAC, automation mesh", "Namespaces, RBAC, workers in each network"] },
        { label: "Cost model", values: ["Free, your engineers run it", "Per managed node, plus add-ons", "Open source core, paid edition priced independently of managed nodes"] },
        { label: "Best fit", values: ["Teams with engineers to maintain it", "Teams standardized on Red Hat", "Teams that want Ansible, provisioning and self-service in one platform, without per-node pricing"] },
        { label: "Releases and support", values: ["Last release July 2024, community support", "Red Hat support, 2.4 out of maintenance", "Regular releases, community and commercial support"] },
    ],
    moreLead: "More detail",
    more: [
        { label: "Kestra vs Ansible Automation Platform", href: VS_AAP },
        { label: "AWX alternatives", href: ALTERNATIVES },
    ],
}

export const HOW = {
    headingId: "awx-how-title",
    title: "Four Controller Screens, One Flow File",
    controllerTitle: "Four controller screens",
    // The four screens a job template is spread across, as placeholders until
    // the lab screenshots arrive.
    controllers: [
        {
            label: "AWX",
            screens: [
                "SCREENSHOT F1: job template details",
                "SCREENSHOT F2: survey",
                "SCREENSHOT F3: machine credential",
                "SCREENSHOT F4: schedule",
            ],
            // Until the recording exists. See RECORDING in AwxScene.astro.
            recording: "RECORDING V1: short looping screen recording of the four AWX screens, with a poster image. Replaces this grid on desktop.",
        },
        {
            label: "AAP",
            screens: [
                "SCREENSHOT AAP-F1: job template details",
                "SCREENSHOT AAP-F2: survey",
                "SCREENSHOT AAP-F3: machine credential",
                "SCREENSHOT AAP-F4: schedule",
            ],
        },
    ],
    kestraTitle: "One flow file",
    // Each callout starts from the screen it comes from.
    callouts: [
        "F1 template → flow id",
        "F2 survey → inputs",
        "F1 project, execution environment → git.Clone, containerImage",
        "F3 credential → secret()",
        "F4 schedule → Schedule trigger",
    ],
    exportLabel: "See the awx export of the same job template",
    // Kept from the lab versions line that used to sit under the result.
    versionsTodo: "TODO: confirm Kestra 2.1 is GA before Dec 8, else say 2.1 (pre-release)",
}

export const SURVEY = {
    title: "Beyond the Survey: One Flow, Many Front Doors",
    lead: "A survey is the controller's request form, and it works for people who log in to the controller. In Kestra the same flow takes requests from wherever your teams already work, and every request lands in the same executions list.",
    controllers: [
        { label: "AWX", caption: "The survey on the `linux-patching` job template." },
        {
            label: "AAP",
            placeholder: "SCREENSHOT AAP-P: the AAP survey or self-service portal for the same job template",
            caption: "AAP has the same survey, and a self-service portal for people with an AAP login. Both live inside AAP.",
        },
    ],
    doors: [
        {
            kind: "app" as const,
            label: "Kestra App",
            caption: "A form for people who never open Kestra. Same inputs as the survey, plus an optional ticket number.",
        },
        {
            kind: "placeholder" as const,
            label: "AI Agent",
            placeholder: "SCREENSHOT M: a request in Claude that starts linux_patching through the Kestra MCP server",
            caption: "Ask Claude for the patch run in plain language. It starts the same flow with the same inputs, through the Kestra MCP server.",
        },
        {
            kind: "curl" as const,
            label: "API or Webhook",
            caption: "One `curl` call starts the flow. Your ServiceNow catalog item, chat bot or developer portal starts it the same way, and so does an alert from your monitoring. The webhook is one trigger on the flow, with no rulebook or separate event server to set up.",
        },
    ],
    history: {
        placeholder: "SCREENSHOT X: Kestra executions list, linux_patching runs from the App, the AI agent and the API",
        caption: "Three requests from three places, one flow, one audit trail.",
    },
    appLabel: "See how the App is defined",
    flowRef: "The App starts the linux_patching flow shown in",
    link: { label: "Apps", href: "/docs/enterprise/scalability/apps" },
    todo: "TODO: confirm MCP server edition from the lab before publishing.",
}

export const PLAN_TITLE = "Migration Plan in 4 Steps"

export type StepVisual =
    | { kind: "inventory"; label: string }
    | { kind: "results"; label: string; awxCaption: string; kestraCaption: string }
    | { kind: "launch"; label: string; callout: { title: string; body: string } }
    | { kind: "placeholder"; label: string; placeholder: string }

export const STEPS: {
    label: string
    paragraphs: string[]
    cta?: { label: string; href: string }
    visual: StepVisual
}[] = [
    {
        label: "Inventory",
        paragraphs: [
            "Run `awx export` to get every job template, survey, schedule, credential and inventory in one file. If your team already keeps the controller configuration as code in Git, use those files. Rank the job templates by how often they run.",
        ],
        visual: {
            kind: "inventory",
            label: "The awx export output from the lab, with the last run of each job template",
        },
    },
    {
        label: "Prove It",
        paragraphs: [
            // /orchestration/ansible has five examples, three of them with
            // blueprints (src/contents/orchestration/ansible.yaml).
            `Move one job template end to end before planning the rest. Pick one that runs often and that people request through a survey. If you want a pattern to start from, the [Ansible orchestration page](${ANSIBLE}) has three examples with blueprints, including rolling patch waves.`,
            "Use the same playbook, the same execution environment image, the same hosts and the same inputs, then compare the job output in the controller with the execution in Kestra. You can do this on your own with the open source edition, or run it as a proof of concept with our engineers.",
        ],
        cta: { label: "Plan a Proof of Concept", href: "/demo" },
        visual: {
            kind: "results",
            label: "The job output in AWX next to the execution in Kestra",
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
            label: "The flow that launches a job template through the controller's API",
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
            kind: "placeholder",
            label: "The schedule, disabled in the controller",
            placeholder: "SCREENSHOT F4: the weekly-patch schedule, disabled in the controller",
        },
    },
]

const TINTS = ["#E6C359", "#59E659", "#59BCE6", "#E67FA2"]

export const PLAN_DOMAINS = STEPS.map((step, i) => ({
    id: `awx-${step.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
    label: `${i + 1}. ${step.label}`,
    tint: TINTS[i],
    title: `${i + 1}. ${step.label}`,
    description: step.paragraphs.map(plain).join(" "),
    descriptionHtml: step.paragraphs.map((text) => `<p>${rich(text)}</p>`).join(""),
    cta: step.cta ?? null,
}))

export const COSTS = {
    title: "What It Costs to Stay",
    columns: [
        {
            icon: "mdi:ansible",
            title: "If You Stay on AWX",
            bullets: [
                "**Engineer time on the controller.** Your team builds, patches and upgrades AWX itself.",
                "**Engineer time around it.** The self-service portal and the glue to Terraform are code your team wrote and now maintains.",
                "**Or a move to AAP.** That is a new subscription priced per managed node, and a migration of its own.",
            ],
        },
        {
            icon: "mdi:redhat",
            title: "If You Stay on AAP",
            bullets: [
                "**The renewal.** A public AWS Marketplace listing for self-managed AAP is $19,250 per 100 nodes per year. At that rate 5,000 nodes is $962,500 a year, before any negotiated discount.",
                "**The 2.4 upgrade.** Staying supported means RHEL 9, the containerized installer and a stop at 2.6 on the way to 2.7.",
                "**The add-on.** Orchestrating anything beyond Ansible means buying the automation orchestrator.",
            ],
        },
    ],
    // Shown on the page next to the price until the listing is confirmed.
    priceTodo: "TODO: confirm the listing and link it, nofollow",
    screenshot: "SCREENSHOT E: AAP host metrics page showing the managed-node count (from the AAP trial)",
    after: "You can move job templates in waves and size the next renewal to the hosts that are still on AAP.",
}

// The blueprint is the "Rolling patch wave" entry on /orchestration/ansible
// (src/contents/orchestration/ansible.yaml, blueprintId ansible-rolling-patch-wave).
type StartItem = {
    icon: string
    title: string
    text: string
    cta?: { label: string; href: string; solid: boolean }
    handouts?: string[]
}

export const START = {
    title: "Get Started",
    items: <StartItem[]>[
        {
            icon: "mdi:file-code-outline",
            title: "Start From This Flow",
            text: "Open the rolling OS patch wave blueprint in Kestra, point it at your playbook repository and hosts, and run your first playbook outside the controller.",
            cta: { label: "Start from this flow", href: BLUEPRINT, solid: true },
        },
        {
            icon: "mdi:account-hard-hat-outline",
            title: "Plan a Proof of Concept",
            text: "Move one job template end to end with our engineers, using your playbook, your execution environment image and your hosts.",
            cta: { label: "Plan a proof of concept", href: "/demo", solid: false },
        },
        {
            icon: "mdi:file-document-multiple-outline",
            title: "Take These to Your Team",
            text: "Three handouts for the people who review the move.",
            handouts: [
                "HANDOUT H1: capability map",
                "HANDOUT H2: deployment options",
                "HANDOUT H3: security overview",
            ],
        },
    ],
    after: "Once the job templates run in Kestra, see the patterns platform and network teams build next on",
    afterLink: { label: "Ansible orchestration with Kestra", href: ANSIBLE },
    todo: "TODO: swap to a 'Patch Linux hosts with Ansible' blueprint of this page's flow once published",
}

const row = (cells: string[]) => ({ cells })

export const MAPPING = [
    {
        title: "Job templates and launching",
        icon: "mdi:play-box-outline",
        rows: [
            row(["Job template", "A flow with an AnsibleCLI task", "`id` and `namespace`"]),
            row(["Job (one run)", "Execution, one per run across all hosts", "`GET /api/v1/main/executions`"]),
            row(["Survey", "Flow inputs, or a Kestra App (Enterprise)", "`inputs:`"]),
            row(["Prompt on launch (limit, tags, inventory)", "Inputs passed to the task", '`limit: "{{ inputs.limit }}"`']),
            row(["Extra variables", "`-e` built from inputs", "`-e reboot={{ inputs.reboot }}`"]),
            row(["Launch from Jira, ServiceNow or a Slack bot", "Executions API or a Webhook trigger", "`POST /api/v1/main/executions/<ns>/<flow>`"]),
            row(["Schedule", "Schedule trigger", '`cron: "0 2 * * 6"`']),
            row(["Notification template", "Notification task on failure", "`errors:`"]),
        ],
    },
    {
        title: "Projects, collections and credentials",
        icon: "mdi:source-repository",
        rows: [
            row(["Project", "Git clone at run time, or Git sync to namespace files", "`io.kestra.plugin.git.Clone`"]),
            row(["`awx.awx` config in Git", "One repository per team, synced to its namespace", "Git sync on merge"]),
            row(["Collections and roles from `requirements.yml`", "Installed before the playbook from your hub, or built into the image", "`beforeCommands:`"]),
            row(["Execution environment", "The AnsibleCLI task's image with your collections, or your own EE image once tested", "`containerImage:`"]),
            row(["Machine credential", "Secret passed as a file or an env var", "`{{ secret('LINUX_SSH_KEY') }}`"]),
            row(["Credential lookup (Vault, CyberArk)", "Secrets backend, per namespace (Enterprise)", "`{{ secret('...') }}`"]),
        ],
    },
    {
        title: "Workflows and approvals",
        icon: "mdi:source-branch",
        rows: [
            row(["Workflow template", "A flow, with subflows, If and Switch", "`io.kestra.plugin.core.flow.Subflow`"]),
            row(["Approval node", "Pause task with a notification, or Approvals (Enterprise)", "`io.kestra.plugin.core.flow.Pause`"]),
            row(["Success and failure paths", "Conditions on outputs, and an error branch", "`If`, `Switch`, `errors:`"]),
        ],
    },
    {
        title: "Inventory and where jobs run",
        icon: "mdi:server-network",
        rows: [
            row(["Static inventory, host_vars, group_vars", "Files in Git, arriving with the clone", "`-i inventories/prod`"]),
            row(["Dynamic inventory source", "The same inventory plugin, run by ansible-core", "`-i netbox.yml`"]),
            row(["Named inventory (a group of hosts, often a NetBox filter)", "A dynamic inventory with filters, or Assets selected by metadata (Enterprise)", "`-i netbox.yml`"]),
            row(["Inventory as a record", "The Ansible plugin registers the hosts in a playbook's inventory file as assets (Enterprise)", ""]),
            row(["Instance group, execution node", "Worker group, selected by tags (Enterprise)", "`workerSelector:`"]),
            row(["Automation mesh, hop nodes", "Workers that connect outbound from each site (Enterprise)", "`workerSelector:`"]),
        ],
    },
    {
        title: "Events",
        icon: "mdi:lightning-bolt-outline",
        rows: [
            row(["Rulebook event source", "Webhook, Kafka or realtime trigger", "`io.kestra.plugin.core.trigger.Webhook`"]),
            row(["Rule condition", "Expression on the trigger", '`when: "{{ ... }}"`']),
            row(["`run_job_template` action", "The flow's tasks, or a subflow", "`io.kestra.plugin.core.flow.Subflow`"]),
        ],
    },
    {
        title: "Platform",
        icon: "mdi:server-outline",
        rows: [
            row(["Organizations, teams, roles", "Tenants, namespaces, RBAC and SSO (Enterprise)", "`namespace: infra.linux`"]),
            row(["Promoting content between instances", "Git per environment, deployed with kestractl", "`kestractl flows deploy`"]),
            row(["AWX API, awx CLI, `awx.awx` collection", "Kestra API, kestractl, Terraform provider", "`kestractl`"]),
            row(["Job history", "Executions, logs and outputs in your own database", "`GET /api/v1/main/executions`"]),
        ],
    },
    {
        title: "AAP components",
        icon: "mdi:puzzle-outline",
        rows: [
            row(["Private automation hub", "Keep it. The AnsibleCLI task installs collections from it before the playbook runs, or you build them into the image.", "`beforeCommands:`"]),
            row(["Event-Driven Ansible controller", "Triggers on the flow: webhook, Kafka or realtime.", "`io.kestra.plugin.core.trigger.Webhook`"]),
            row(["Platform gateway (SSO, RBAC)", "SSO, RBAC and tenants (Enterprise).", ""]),
            row(["Automation mesh", "Worker groups (Enterprise).", "`workerSelector:`"]),
            row(["Lightspeed", "Keep using it for playbook code. Kestra's AI Copilot writes the flows around them.", ""]),
        ],
    },
]

export const MAPPING_TITLE = "AWX and AAP to Kestra Mapping"
export const MAPPING_LEAD =
    "Every AWX and AAP construct, the Kestra feature that replaces it, and what you write in the flow YAML."
export const MAPPING_COLUMNS = ["AWX / AAP", "Kestra", "In the flow YAML"]
