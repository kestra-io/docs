import { escapeHtml } from "~/components/migration/highlight"
import type { HeroRow } from "~/components/airflow-migration-guide/AfHeroVisual.astro"
import { AWX_EXPORT, INVENTORY_TERMINAL, LAUNCH_FLOW, lineOf } from "./lab"

const inline = (text: string) =>
    escapeHtml(text)
        .replace(/`([^`]+)`/g, "<code>$1</code>")
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')

// Links to Red Hat and the AWX repository are competitor sites.
const NOFOLLOW = "nofollow noopener"
const external = (href: string, label: string) =>
    `<a href="${href}" target="_blank" rel="${NOFOLLOW}">${label}</a>`

const RELEASE_STATUS = "/resources/infrastructure/awx-release-status"
const VS_AAP = "/vs/ansible-automation-platform"
const ANSIBLE = "/orchestration/ansible"
const AAP_24_EOM =
    "https://www.redhat.com/en/blog/end-of-maintenance-support-for-ansible-automation-platform-2.4"

export const HERO = {
    title: "AWX and Ansible Automation Platform Migration Guide",
    subhead: "Keep your playbooks. Replace the controller.",
    lead: "Moving off AWX, Ansible Tower or Red Hat Ansible Automation Platform? Your playbooks, roles and collections stay as they are. What moves is the controller configuration around them: job templates, surveys, credentials, schedules and workflow templates.",
    ctas: [
        { label: "Try Kestra OSS", href: "/docs/quickstart", solid: true },
        { label: "Talk to a migration engineer", href: "/demo" },
    ],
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

export const STATUS = {
    title: "Where AWX and AAP Stand",
    items: [
        {
            icon: "mdi:tag-outline",
            title: "July 2, 2024",
            text: "AWX 24.6.1 ships, the last published release.",
        },
        {
            icon: "mdi:source-merge",
            title: "January 2026",
            text: inline("A refactor of AWX is merged into the `devel` branch, with no release attached."),
        },
        {
            icon: "mdi:pipe-disconnected",
            title: "November 16, 2026",
            text: `The maintainers remove the release pipeline (${external("https://github.com/ansible/awx/pull/16803", "ansible/awx#16803")}), noting that AWX releases are no longer published.`,
        },
        {
            icon: "mdi:calendar-alert",
            title: "June 30, 2026",
            text: `AAP 2.4 leaves maintenance support. Moving off it is a project of its own: RHEL 9, a containerized install, and an upgrade through 2.6 before 2.7 (${external(AAP_24_EOM, "Red Hat's announcement")}).`,
        },
    ],
    after: "If you run AWX, there's no newer release to move to. If you run AAP 2.4, staying supported means a new install on RHEL 9 and an upgrade through 2.6. Either way, the controller is changing.",
    links: [
        { label: "AWX release status", href: RELEASE_STATUS },
        { label: "Red Hat's announcement", href: AAP_24_EOM, rel: NOFOLLOW },
    ],
}

export const LEAVE = [
    {
        icon: "mdi:shield-alert-outline",
        title: "No releases means patching it yourselves",
        text: "Security fixes, the operator, the UI and Event-Driven Ansible become your team's code to maintain.",
    },
    {
        icon: "mdi:source-repository",
        title: "Config as code means maintaining your own sync",
        text: inline(
            "Job templates, surveys and workflows live in the controller's database, or in Git through a custom `awx.awx` sync your team keeps running.",
        ),
    },
    {
        icon: "mdi:form-select",
        title: "People outside the team need a form, not the controller",
        text: "Requests arrive from Jira, ServiceNow and Slack, and surveys only work for people who log into AWX.",
    },
    {
        icon: "mdi:server-plus-outline",
        title: "The renewal grows with every managed node",
        text: "AAP is subscribed per managed node, so automating more devices means a bigger renewal.",
    },
]

export const COMPARE_ROWS = [
    { label: "Releases and support", values: ["AWX: no published releases. AAP: Red Hat support, per managed node", "Weekly patch releases, open source; Enterprise support with an SLA"] },
    { label: "Job definitions", values: ["Objects in the controller database, or a custom Git sync", "YAML in your Git repository, synced per team"] },
    { label: "Self-service", values: ["Surveys, for people with controller access", "Apps and webhooks in front of any flow (Enterprise)"] },
    { label: "Where jobs run", values: ["Instance groups, execution nodes, automation mesh", "Worker groups that connect outbound from each site (Enterprise)"] },
    { label: "Beyond Ansible", values: ["Workflow templates chain job templates and approval nodes. Steps beyond Ansible need the paid automation orchestrator add-on (AAP 2.7+, on OpenShift).", "Terraform, ITSM, approvals, events and AI agents in the same flow"] },
]

export const COMPARE_MORE = { label: "Full comparison: Kestra vs AAP", href: VS_AAP }

export const STARTS = {
    title: "Converting Your AWX Configuration: Two Starting Points",
    lead: "How you convert depends on where your AWX configuration lives today.",
    items: [
        {
            icon: "mdi:file-code-outline",
            title: "Your config is already code",
            text: inline(
                "Your job templates, surveys and schedules are `awx.awx` YAML in Git, applied by a pipeline. Those files are the specification: give them to your coding agent with the Kestra flow skill, get one flow per job template, and keep one repository per team synced to its own namespace.",
            ),
        },
        {
            icon: "mdi:monitor-dashboard",
            title: "Your config lives in the UI",
            text: inline(
                "Export it with `awx export`, read what the export leaves out from the API (instance groups, credential lookups, each template's last run), then convert the export the same way.",
            ),
        },
    ],
    after: "Either way, the playbooks, roles and collections don't change. What you rewrite is the controller's configuration around them.",
}

const row = (cells: string[]) => ({ cells })

export const AAP = {
    title: "Coming From AAP",
    lead: "AAP's automation controller uses the same objects as AWX, so everything on this page applies. The other AAP components map like this:",
    components: {
        label: "AAP components",
        columns: ["AAP", "In Kestra"],
        rows: [
            row(["Private automation hub", "Keep it. The AnsibleCLI task installs collections from it before the playbook runs, or you build them into the image."]),
            row(["Event-Driven Ansible controller", "Triggers on the flow: webhook, Kafka or realtime."]),
            row(["Platform gateway (SSO, RBAC)", "SSO, RBAC and tenants (Enterprise)."]),
            row(["Automation mesh", "Worker groups (Enterprise)."]),
            row(["Lightspeed", "Keep using it for playbook code. Kestra's AI Copilot writes the flows around them."]),
        ],
    },
    plan: {
        label: "An example plan",
        columns: ["When", "Step"],
        rows: [
            row(["6 months before the notice date", "Inventory: templates, last run, hosts still automated"]),
            row(["5 to 3 months before", "Convert the first wave and deploy it next to AAP"]),
            row(["3 months before, until the notice date", "Run both; Kestra launches the remaining templates through the controller's API"]),
            row(["Notice date", "Size the renewal to the hosts still in AAP, or don't renew"]),
        ],
    },
    after: "Hosts you've moved stop counting as managed nodes, so you can size the renewal to what's left.",
    screenshot: "SCREENSHOT E: AAP host metrics page showing the managed-node count (from the AAP trial)",
}

export const HOW = {
    headingId: "awx-how-title",
    title: "What Moves and What Stays",
    steps: [
        {
            title: "Keep the playbook",
            text: "It stays in Git, unchanged.",
        },
        {
            title: "Rewrite the controller config",
            text: "The job template, survey, credential and schedule become one flow file.",
        },
        {
            title: "Run it and compare",
            text: "Same hosts, same recap.",
        },
    ],
    // The four AWX screens a job template is spread across, as placeholders
    // until the lab screenshots arrive.
    awxTitle: "In AWX: four screens",
    awxScreens: [
        "SCREENSHOT F1: job template details",
        "SCREENSHOT F2: survey",
        "SCREENSHOT F3: machine credential",
        "SCREENSHOT F4: schedule",
    ],
    kestraTitle: "In Kestra: one flow file",
    // Each callout starts from the screen it comes from.
    callouts: [
        "F1 template → flow id",
        "F2 survey → inputs",
        "F1 project, execution environment → git.Clone, containerImage",
        "F3 credential → secret()",
        "F4 schedule → Schedule trigger",
    ],
    exportLabel: "See the awx export of the same job template",
    playbookCaption: "The same file AWX runs. It doesn't change.",
    awxResultCaption: "The AWX job for linux-patching, ending with the PLAY RECAP.",
    resultCaption: "Ansible's output streamed into the Kestra execution, ending with the same recap as the AWX job.",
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

export const SURVEY = {
    title: "Beyond the AWX Survey: One Flow, Many Front Doors",
    lead: "In AWX, a survey is a form inside the controller, so everyone who fills it in needs an AWX login and an execute role on the job template. In Kestra, the same flow can sit behind as many front doors as you need, without anyone seeing the flow or the playbook.",
    awxCaption: "In AWX: one door, for people with an AWX login.",
    doors: [
        { label: "Kestra App", caption: "A form for people outside the team (Enterprise)." },
        {
            label: "Claude, through MCP",
            placeholder: "SCREENSHOT M: a request in Claude that starts linux_patching through Kestra's MCP server",
            caption: "An AI assistant starts the same flow, with the same inputs.",
        },
        {
            label: "Slack",
            placeholder: "SCREENSHOT S: a request in Slack that starts linux_patching, with the result posted back",
            caption: "A request in a channel, and the result back in the thread.",
        },
    ],
    history: {
        placeholder: "SCREENSHOT X: Kestra executions list, linux_patching runs from the App, Claude and Slack",
        caption: "Three front doors, one flow, one execution history.",
    },
    appLabel: "See how the App is defined",
    flowRef: "The App starts the linux_patching flow shown in",
    link: { label: "Apps", href: "/docs/enterprise/scalability/apps" },
    todo: "TODO: confirm MCP server edition and the Slack setup from the lab before publishing.",
}

export interface TerminalSide {
    kind: "terminal"
    label: string
    lines: { cmd?: string; out?: string[]; note?: string }[]
}

export interface CodeSide {
    kind: "code"
    title: string
    code: string
    lang: "yaml" | "terminal"
    // Line ranges (1-based, inclusive) shown before the reader expands the file.
    show: [number, number][]
}

export type StepSide = (TerminalSide | CodeSide) & { note?: string }

export interface StepVisual {
    label: string
    side?: StepSide
    checks: string[]
}

interface StepLink {
    label: string
    href: string
    rel?: string
}

export const PLAN_TITLE = "AWX Migration Plan in 4 Steps"

export const STEPS: {
    label: string
    title: string
    text: string
    ctas: StepLink[]
    visual: StepVisual
}[] = [
    {
        label: "Inventory",
        title: "List What You Run",
        text: "If your config is in Git, the repositories are your inventory. Otherwise, export with awx export and read what it leaves out from the API: instance groups, credential lookups and each template's last run. Retire what hasn't run in 12 months and mark workflow templates for redesign.",
        ctas: [
            {
                label: "AWX CLI export",
                href: "https://github.com/ansible/awx/blob/devel/awxkit/awxkit/cli/docs/source/examples.rst",
                rel: NOFOLLOW,
            },
        ],
        visual: {
            label: "The AWX CLI export, last run per template and instance groups",
            side: {
                kind: "code",
                title: "Terminal",
                code: INVENTORY_TERMINAL,
                lang: "terminal",
                // The export's first lines, then the last runs and instance groups.
                show: [
                    [1, 10],
                    [lineOf(INVENTORY_TERMINAL, "job_templates list"), INVENTORY_TERMINAL.split("\n").length],
                ],
                note: "awxkit 24.6.1 runs on Python 3.11 or older, and a read-only token leaves credentials out of the export.",
            },
            checks: [
                "Every job template, with its last run",
                "Where jobs run today (instance groups)",
                "Templates, surveys, schedules and credential references in one export",
            ],
        },
    },
    {
        label: "Convert",
        title: "Convert, One Repository per Team",
        text: "Write the flows with your coding agent, using the Kestra flow skill, or start from a blueprint. Each team keeps its own repository, synced to its own namespace on every merge to main, so Git stays the source of truth.",
        ctas: [
            { label: "Kestra agent skills on GitHub", href: "https://github.com/kestra-io/agent-skills" },
            { label: "Blueprints for Ansible", href: ANSIBLE },
        ],
        visual: {
            label: "The converted flows in one team repository, pushed to main and synced to its namespace",
            side: {
                kind: "terminal",
                label: "Terminal: convert, one repository per team",
                lines: [
                    { cmd: "ls flows/infra.linux" },
                    { out: ["linux_patching.yaml  launch_awx_template.yaml"] },
                    { cmd: "git push origin main" },
                    { note: "CI syncs flows/ and namespace files to infra.linux" },
                ],
            },
            checks: [
                "One flow per job template",
                "One repository per team, one namespace per repository",
                "Deployed next to AWX, schedules still off",
            ],
        },
    },
    {
        label: "Run both",
        title: "Run Both Until the Last Template Moves",
        text: "Disable each moved schedule in AWX and keep the job template as a rollback. Templates that haven't moved stay in AWX, and Kestra launches them through the controller's API, so their schedules and forms can move first and the job templates later.",
        ctas: [{ label: "HTTP Request task", href: "/plugins/core/http/io.kestra.plugin.core.http.request" }],
        visual: {
            label: "The flow that launches an AWX job template through the controller's API",
            side: {
                kind: "code",
                title: "launch_awx_template.yaml",
                code: LAUNCH_FLOW,
                lang: "yaml",
                show: [[1, 20]],
            },
            checks: [
                "linux-patching runs in Kestra, with an App in front",
                "network-change is still in AWX, launched from Kestra",
                "Every run lands in Kestra's execution history",
            ],
        },
    },
    {
        label: "Switch off",
        title: "Switch AWX Off",
        text: "When no schedule or trigger is left in AWX, export the job history you need for audit, revoke the controller's tokens, rotate the credentials it held and uninstall it.",
        ctas: [{ label: "Kestra API reference", href: "/docs/api-reference" }],
        visual: {
            label: "Switch-off checklist",
            checks: [
                "Job history exported",
                "Tokens revoked",
                "Credentials rotated",
                "AWX uninstalled",
            ],
        },
    },
]

const TINTS = ["#E6C359", "#59E659", "#59BCE6", "#E67FA2"]

const isExternal = (href: string) => href.startsWith("http")

export const PLAN_DOMAINS = STEPS.map((step, i) => {
    const [cta, ...more] = step.ctas.map((link) => ({ ...link, external: isExternal(link.href) }))
    return {
        id: `awx-${step.label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        label: step.label,
        tint: TINTS[i],
        title: step.title,
        description: step.text,
        cta,
        moreCtas: more,
    }
})

export const PATTERNS = {
    title: "After the Move",
    lead: inline(
        `Once the job templates run in Kestra, these are the patterns platform and network teams build next. Each one is on [Ansible orchestration with Kestra](${ANSIBLE}).`,
    ),
    items: [
        {
            icon: "mdi:magnify-scan",
            title: "Nightly check-mode audit",
            text: "Run playbooks in check mode on a schedule and flag drift before it becomes an incident.",
        },
        {
            icon: "mdi:waves",
            title: "Rolling OS patch wave",
            text: "Patch in batches, verify each batch, and stop the wave when one fails.",
        },
        {
            icon: "mdi:alarm-light-outline",
            title: "Event-triggered remediation",
            text: "An alert starts the flow that fixes the host, with no rulebook or activation to run.",
        },
        {
            icon: "mdi:server-network",
            title: "Inventory from NetBox or Terraform",
            text: "Build the inventory at run time from your source of truth.",
        },
        {
            icon: "mdi:router-network",
            title: "Network change with dry run, approval and rollback",
            text: "Check mode, an approval with the diff attached, the change in its window, post-checks and an automatic rollback.",
        },
    ],
}

// The blueprint is the "Rolling patch wave" entry on /orchestration/ansible
// (src/contents/orchestration/ansible.yaml, blueprintId ansible-rolling-patch-wave).
export const CLOSING = {
    title: "Start from a real flow",
    lead: "Open the rolling OS patch wave blueprint in Kestra, point it at your playbook repository and hosts, and run your first playbook outside AWX.",
    primary: { label: "Rolling OS patch wave", href: "/blueprints/ansible-rolling-patch-wave" },
    secondary: { label: "Talk to a migration engineer", href: "/demo" },
    todo: "TODO: swap to a 'Patch Linux hosts with Ansible' blueprint of this page's flow once published",
}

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
]

export const MAPPING_LEAD =
    "Every AWX and AAP construct, the Kestra feature that replaces it, and what you write in the flow YAML."

export const PITFALLS = [
    {
        title: "",
        icon: "",
        rows: [
            row(["Collections missing at run time", "AWX installs `requirements.yml` when it syncs a project. Install them before the playbook runs, from your private automation hub or Galaxy mirror on a network without internet, or build them into the image."]),
            row(["Roles pulled from several Git repositories", "If a controller repository pulls roles from other repositories at run time, keep `requirements.yml` with Git sources and give the install step a credential that can reach them."]),
            row(["Credentials AWX injected silently", "Machine, become and cloud credentials reach AWX jobs without appearing in the playbook. Pass every one explicitly."]),
            row(["Variables that lived only in the controller", "Inventory, group and host variables, and extra variables set on the job template, are in AWX's database. Export them before you switch AWX off."]),
            row(["Extra variable precedence", "AWX merges template, survey and launch variables in a fixed order. Build the `-e` arguments so the final value is the one you expect."]),
            row(["Approvers who aren't notified", "A Pause task waits quietly. Send a notification before it, use a system flow that fires whenever an execution pauses, or use Approvals."]),
            row(["Loading tens of thousands of devices into Assets", "Load them once in bulk, keep them current from source-of-truth events such as NetBox webhooks, and size the web server for the API load."]),
            row(["A job running twice", "Disable the AWX schedule as you enable the Kestra one."]),
            row(["Counting runs per host", "A playbook across 500 hosts is one task run in Kestra. Re-count before sizing anything on run volume."]),
            row(["Reusing the AWX execution environment", "Use plugin-ansible 3.0.0 or later. To reuse the AWX EE, set `user: root` on the Docker task runner: the AWX EE runs as a user with no writable home."]),
            row(["Missing Ansible's own output", "In plugin-ansible 3.0.0, set `streamLogs: true` to see PLAY and TASK lines and the PLAY RECAP in the execution log."]),
            row(["Assuming worker groups, RBAC or secrets backends in open source", "They are Enterprise. Decide the edition before the first flow ships."]),
        ],
    },
]

export function runEditions(cloudHref = "/cloud") {
    return [
        {
            id: "core" as const,
            title: "Kestra Core",
            badge: "Open Source",
            text: "Apache 2.0. Replaces one team's AWX: flows, the AnsibleCLI task, inputs, schedules, webhooks, subflows and Pause.",
            cta: { label: "Get started", href: "/docs/quickstart" },
        },
        {
            id: "cloud" as const,
            title: "Kestra Cloud",
            // Wording follows /cloud (src/pages/cloud.astro, platform cards).
            text: "The same flows, fully managed: upgrades, scaling, backups and uptime handled by our team. SSO, audit logs, fine-grained RBAC and a secret manager scoped by namespace, for teams whose hosts are reachable from the internet.",
            cta: { label: "Start your Cloud trial", href: cloudHref },
            featured: true,
        },
        {
            id: "enterprise" as const,
            title: "Kestra Enterprise",
            text: "Self-hosted, hybrid or air-gapped. Worker groups for every site and network zone, Apps, Assets, Approvals, tenants and high availability.",
            cta: { label: "Talk to sales", href: "/demo" },
        },
    ]
}
