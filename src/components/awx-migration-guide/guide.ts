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
    subhead: "Keep your playbooks. Replace the controller and everything built around it.",
    lead: "Moving off AWX, Ansible Tower or Red Hat Ansible Automation Platform? Your playbooks, roles and execution environments stay as they are. Job templates, surveys and schedules become one flow file, and the portals, pipelines and scripts around the controller move into the same flow.",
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
    scrollHint: "Scroll sideways to see the full diagram.",
    lead: "The controller is the only thing that changes. Your Ansible content stays where it is, and the tools around it move into the same flow.",
    todayAlt:
        "Today, with AWX or AAP: requests from ITSM forms, chat and AI agents and a homegrown portal go to the AWX or AAP controller, which holds job templates, surveys, schedules, credentials and RBAC and runs your Ansible content (playbooks and roles, inventories, execution environments). Everything else (Terraform, Helm, scripts and cron jobs) runs in separate tools, not connected to the controller.",
    kestraAlt:
        "With Kestra: the same requests, from ITSM forms, chat and AI agents, and Kestra Apps or your own portal, go to Kestra, which holds flows, Apps, triggers, secrets, approvals and RBAC. Playbooks and roles, inventories and execution environments are marked keep and stay as they are. Terraform and Helm are also kept, and with scripts and cron jobs they run in the same flow.",
}

export const COMPARE = {
    title: "AWX vs AAP vs Kestra",
    columns: ["AWX", "AAP", "Kestra"],
    rows: [
        { label: "What it automates", values: ["Ansible playbooks", "Ansible playbooks + orchestrator add-on for other tools", "Ansible, Terraform, Helm, scripts and ITSM tickets in one flow"] },
        { label: "Who can request work", values: ["Controller users, through surveys", "AAP users, through surveys and a self-service portal", "Anyone you grant access, from an App, your ITSM, a chat or an AI agent"] },
        { label: "Reacting to events", values: ["Separate EDA server", "Event-Driven Ansible, with rulebooks and decision environments", "Webhook, schedule and streaming triggers on the flow"] },
        { label: "Where playbooks live", values: ["Git", "Git", "Git, unchanged"] },
        { label: "Where job definitions live", values: ["Controller database, or Git through collections that sync it", "Controller database, or Git through collections that sync it", "YAML files in Git. The file is the job, with no sync step."] },
        { label: "Teams and networks", values: ["Organizations, RBAC, execution nodes", "Organizations, RBAC, automation mesh", "Namespaces, RBAC, workers in each network"] },
        { label: "Cost model", values: ["Free, your engineers run it", "Per managed node, plus add-ons", "Open source core, paid edition priced independently of managed nodes"] },
        { label: "Releases and support", values: ["Last release July 2024, community support", "Red Hat support, 2.4 out of maintenance", "Regular releases, community and commercial support"] },
        // The summary row closes the table.
        { label: "Best fit", summary: true, values: ["Teams with engineers to maintain it", "Teams standardized on Red Hat", "Teams that want Ansible, provisioning and self-service in one platform, without per-node pricing"] },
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
    lead: "The linux-patching job template lives across four controller screens. In Kestra it is one flow file.",
    controllerTitle: "Four controller screens",
    // Placeholders until the lab captures arrive. The recording fills the
    // left side on desktop; the four screenshots stand in for it on small
    // screens and with reduced motion. See RECORDINGS in AwxScene.astro.
    controllers: [
        {
            label: "AWX",
            recording: "RECORDING V1 (desktop only): looping screen recording of the four AWX screens, with a poster image",
            screens: [
                "SCREENSHOT F1 (mobile and reduced motion only): job template details",
                "SCREENSHOT F2 (mobile and reduced motion only): survey",
                "SCREENSHOT F3 (mobile and reduced motion only): machine credential",
                "SCREENSHOT F4 (mobile and reduced motion only): schedule",
            ],
        },
        {
            label: "AAP",
            recording: "RECORDING V2 (desktop only): looping screen recording of the four AAP screens, with a poster image",
            screens: [
                "SCREENSHOT AAP-F1 (mobile and reduced motion only): job template details",
                "SCREENSHOT AAP-F2 (mobile and reduced motion only): survey",
                "SCREENSHOT AAP-F3 (mobile and reduced motion only): machine credential",
                "SCREENSHOT AAP-F4 (mobile and reduced motion only): schedule",
            ],
        },
    ],
    kestraTitle: "One flow file",
    // Each callout highlights its lines in the flow. See CALLOUTS in
    // AwxScene.astro for the line ranges.
    callouts: [
        "Job template → flow id",
        "Survey → inputs",
        "Project and execution environment → git.Clone and containerImage",
        "Credential → secret()",
        "Schedule → Schedule trigger",
    ],
    calloutHint: "Select a row to highlight its lines in the flow.",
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
            caption: "One `curl` call starts the flow. Your ServiceNow catalog item, chat bot or developer portal starts it the same way. Add a Webhook trigger to the flow and an alert from your monitoring starts it too, with no rulebook or separate event server to set up.",
        },
    ],
    history: {
        placeholder: "SCREENSHOT X: Kestra executions list, linux_patching runs from the App, the AI agent and the API",
        caption: "Three requests from three places, one flow, one audit trail.",
    },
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
            `Move one job template end to end before planning the rest. Pick one that runs often and that people request through a survey. If you want a pattern to start from, the [Ansible orchestration page](${ANSIBLE}) has several examples with blueprints, including rolling patch waves.`,
            "Use the same playbook, the same execution environment image, the same hosts and the same inputs, then compare the job output in the controller with the execution in Kestra. You can do this on your own with the open source edition, or run it as a proof of concept with our engineers.",
        ],
        cta: { label: "Plan a Proof of Concept", href: "/demo" },
        visual: {
            kind: "results",
            label: "The job output in AWX above the execution in Kestra",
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
    cta: { label: string; href: string; solid: boolean }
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
    ],
    after: "Once the job templates run in Kestra, see the patterns platform and network teams build next on",
    afterLink: { label: "Ansible orchestration with Kestra", href: ANSIBLE },
    todo: "TODO: swap to a 'Patch Linux hosts with Ansible' blueprint of this page's flow once published",
}

// The handouts are placeholders until their files exist.
export const REVIEW = {
    title: "Ready for Enterprise Review",
    items: [
        {
            icon: "mdi:shield-check-outline",
            title: "Security and Compliance",
            text: "SOC 2 Type 2 and GDPR, independently audited. The report is available on request.",
            handout: "HANDOUT H3: link to the security overview",
        },
        {
            icon: "mdi:lan-disconnect",
            title: "Isolated Networks and Air-Gapped Sites",
            text: "Workers connect outbound to the control plane, so a worker group inside a restricted zone needs no inbound access. Air-gapped sites run their own instance from mirrored images.",
            handout: "HANDOUT H2: link to the deployment options",
        },
        {
            icon: "mdi:account-key-outline",
            title: "Access and Audit",
            text: "SSO through OIDC, SAML or LDAP, SCIM sync, RBAC per namespace, and audit logs you can ship to your own tools.",
        },
    ],
}

// The mapping follows the capability map handout (public/
// kestra-awx-aap-capability-map.pdf, draft of December 2026) row for row:
// its six groups, verdicts and edition labels. The last column is a web-only
// extra. `aap` marks the objects that exist only in AAP.
const row = (cells: string[], aap = false) => ({ cells, ...(aap ? { tag: "AAP" } : {}) })

export const MAPPING = [
    {
        title: "1. Request intake",
        icon: "mdi:form-select",
        rows: [
            row(["Surveys", "Replace", "Flow inputs, typed and validated at launch, or Kestra Apps for people who do not build flows", "OSS + EE", "`inputs:`"]),
            row(["Self-service portal", "Replace or Integrate", "Kestra Apps, or your ITSM or chat tool calling Kestra through the API", "OSS + EE", ""], true),
            row(["Approval nodes", "Replace or Integrate", "The Approval task, with approve and deny branches (OSS) and named reviewers and approval cases (EE), or your ITSM approval", "OSS + EE", "`io.kestra.plugin.core.flow.Approval`"]),
            row(["API and CLI launches", "Replace", "Webhook trigger or the Kestra API, with inputs passed in the request", "OSS", "`POST /api/v1/main/executions/<ns>/<flow>`"]),
        ],
    },
    {
        title: "2. Triggers and events",
        icon: "mdi:lightning-bolt-outline",
        rows: [
            row(["Schedules", "Replace", "Schedule triggers", "OSS", '`cron: "0 2 * * 6"`']),
            row(["EDA rulebooks and activations", "Replace", "A trigger on the flow (webhook, Kafka or another queue) with a condition in place of the rule, and no decision environment or activation to run", "OSS", "`triggers:`"], true),
            row(["Event sources (Alertmanager, PagerDuty, Dynatrace, Splunk, Kafka)", "Integrate", "They send to a Kestra webhook, checked by key and HMAC signature, or to a topic, and the flow writes status back", "OSS", "`io.kestra.plugin.core.trigger.Webhook`"]),
        ],
    },
    {
        title: "3. Controller",
        icon: "mdi:server-outline",
        rows: [
            row(["Job templates", "Replace", "A flow with an Ansible task that runs your playbook with its inventory, limit and extra variables", "OSS", "`io.kestra.plugin.ansible.cli.AnsibleCLI`"]),
            row(["Workflow templates", "Replace", "Flows and subflows, with conditions, retries and error branches", "OSS", "`io.kestra.plugin.core.flow.Subflow`"]),
            row(["Automation orchestrator", "Replace", "Flows, which branch on outputs and run Terraform, ITSM and API steps next to the playbook", "OSS", "`If` or `Switch`"], true),
            row(["Job slicing", "Replace", "Loop over host batches with a concurrency limit, each batch run with its own limit", "OSS", "`ForEach` with `concurrencyLimit:`"]),
            row(["Instance groups, execution nodes and mesh", "Replace", "Worker groups in each network zone. Workers in restricted networks connect outbound only, with capacity reserved per queue", "EE", "`workerSelector:`"], true),
            row(["Organizations, teams, roles and SSO", "Replace", "Tenants, namespaces and roles, with SSO through OIDC, SAML or LDAP and SCIM sync", "EE", "`namespace: infra.linux`"]),
            row(["Policy enforcement (OPA)", "Replace or Keep", "Policies that inject, validate or block flow settings per namespace, or a flow task that checks with your OPA server first", "EE", ""], true),
            row(["Activity stream", "Replace", "Audit logs, which can be shipped to your observability platform", "EE", ""]),
            row(["Job output and history", "Replace", "Executions with logs and outputs, kept in your own database", "OSS", "`GET /api/v1/main/executions`"]),
            row(["Notifications", "Replace", "Slack, Teams, email and other notification tasks, run when a flow ends", "OSS", "`afterExecution:`"]),
            row(["Configuration as code", "Replace", "Flows are YAML files in Git, so the file is the object, with no translator to the controller. Deployed by CI, kestractl or Terraform", "OSS", "`kestractl flows deploy`"]),
            row(["Lightspeed", "Keep", "Keep it for writing playbooks. Kestra's AI Copilot writes and edits the flows around them", "OSS", ""], true),
        ],
    },
    {
        title: "4. Content",
        icon: "mdi:source-repository",
        rows: [
            row(["Projects (playbooks and roles in Git)", "Keep", "Cloned from Git at run time, or synced into namespace files. Playbooks run unchanged", "OSS", "`io.kestra.plugin.git.Clone`"]),
            row(["Execution environments and collections", "Keep", "The same images, set as the container image on the Ansible task. Collections can also be installed at run time", "OSS", "`containerImage:`"]),
            row(["Private automation hub", "Keep", "Collections still come from your private automation hub or Galaxy, installed by the task or built into the image", "OSS", "`beforeCommands:`"], true),
        ],
    },
    {
        title: "5. Credentials",
        icon: "mdi:key-outline",
        rows: [
            row(["Machine, network and cloud credentials", "Replace", "Kestra secrets, passed to the task as an SSH key file, passwords or environment variables", "OSS + EE", "`{{ secret('LINUX_SSH_KEY') }}`"]),
            row(["Vault, CyberArk and cloud secret stores", "Keep", "Used directly as Kestra's secrets backend, including CyberArk Central Credential Provider", "EE", "`{{ secret('...') }}`"]),
        ],
    },
    {
        title: "6. Inventory sources",
        icon: "mdi:server-network",
        rows: [
            row(["Inventories and smart inventories", "Replace or Keep", "Kestra Assets (EE), which record the hosts each playbook runs against and let operators pick targets at launch, or inventory files in Git", "OSS + EE", "`-i inventory/linux.yml`"]),
            row(["Inventory sources and sync (CMDB, NetBox, cloud, vCenter)", "Integrate", "Dynamic inventory plugins run inside the task as they do today, or a scheduled flow loads hosts into Assets through the bulk API", "OSS + EE", "`-i netbox.yml`"]),
        ],
    },
]

export const MAPPING_PDF = "/kestra-awx-aap-capability-map.pdf"
export const MAPPING_DOWNLOAD = "Download the capability map (PDF)"
export const MAPPING_TITLE = "AWX and AAP to Kestra Mapping"
export const MAPPING_LEAD =
    "Every AWX and AAP object, what Kestra does with it and the edition you need, as in the capability map you can take to your team."
// The handout's legend, word for word.
export const MAPPING_LEGEND = [
    { term: "Replace", text: "Kestra takes it over and the incumbent goes away" },
    { term: "Integrate", text: "The incumbent stays, and Kestra connects to it in both directions" },
    { term: "Keep", text: "The incumbent stays and Kestra calls it" },
    { term: "OSS", text: "Kestra Open Source" },
    { term: "EE", text: "Kestra Enterprise Edition" },
]
export const MAPPING_COLUMNS = ["In AWX or AAP", "Verdict", "In Kestra", "Edition", "In the flow YAML"]
