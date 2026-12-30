import { getCollection, type CollectionEntry } from "astro:content"

export const REPORT_PATH = "/state-of-workflow-orchestration"
export const REPORT_TITLE = "The State of Workflow Orchestration 2027"
export const EDITION = "2027"
export const EDITION_LABEL = "January 2027 edition"
export const PUBLISHED = "2027-01-12"
export const SCOPE_PATH = `${REPORT_PATH}/workflow-orchestration-defined#what-this-report-does-not-cover`
export const PDF_PATH = "/the-state-of-workflow-orchestration-2027.pdf"

export const REPORT_DESCRIPTION =
    "What changed in the workflow orchestration market in 2026, which platforms serve which kind of work, and what buyers should consider in 2027."

export const FINDINGS = [
    {
        title: "AI agents need orchestration",
        text: "Agents act on real systems, so they need approvals, budgets, retries that cannot double-book, and an audit record. Every large application suite launched a studio for agents, and every cloud provider launched a runtime for them.",
    },
    {
        title: "Most enterprises run several orchestration layers side by side",
        text: "Orchestration platforms grow out of their home domain, and clouds, data platforms and suites add orchestration of their own. Unified orchestration across data, infrastructure, applications and business processes is a target picture that some vendors pursue and many enterprises approach in steps.",
    },
    {
        title: "Durable execution is a concept that every layer adopts",
        text: "Code that persists each completed step and resumes after a crash used to be associated mainly with one vendor. Since December 2025, AWS has shipped it as a feature of Lambda, UiPath runs its Maestro process engine on it, and in 2026 Apache Airflow added it for agent steps.",
    },
    {
        title: "Investors funded orchestration vendors at a new scale",
        text: "Temporal raised 850 million dollars in two rounds and reached a valuation of 12.55 billion dollars. Prefect agreed to acquire Dagster, SAP invested in n8n, and Camunda opened a funded campaign to win customers from Pega. Kestra, Orkes and Restate closed Series A and B rounds one level below, for platforms that already run in enterprise production.",
    },
    {
        title: "Large installed bases are up for decision",
        text: "Broadcom’s licensing changes force enterprises to decide where their VMware provisioning workflows run next. AWX, the open source upstream of the automation controller in Red Hat’s Ansible Automation Platform, has not published a release since July 2024, although development in the repository continues. Camunda 7’s community edition has been at end of life since October 2025, and the move to Camunda 8 is a migration to a new architecture.",
    },
    {
        title: "Sovereignty and licenses became procurement criteria",
        text: "Many tenders now require self-hosted or air-gapped deployment, and regulators in Europe and the United States ask for exit plans and audit records.",
    },
    {
        title: "No analyst category covers the whole market",
        text: "Each category covers one slice, so this report maps the market as a core of platforms with bands of tools around it and reads the core through four domains of work.",
    },
]

export type ReportPage = CollectionEntry<"stateOfOrchestration">

export const pageSlug = (page: ReportPage) => page.id.slice(EDITION.length + 1)
export const pagePath = (page: ReportPage) => `${REPORT_PATH}/${pageSlug(page)}`

export async function getReportPages() {
    const pages = await getCollection("stateOfOrchestration", ({ id }) =>
        id.startsWith(`${EDITION}/`),
    )
    return pages.sort((a, b) => (a.data.chapter ?? 99) - (b.data.chapter ?? 99))
}

export interface ReportNavItem {
    label: string
    path: string
}

export function buildReportNavigation(pages: ReportPage[]) {
    const items: ReportNavItem[] = [
        { label: "Home", path: REPORT_PATH },
        ...pages.map((page) => ({
            label: page.data.h1,
            path: pagePath(page),
        })),
    ]

    const pageOrder = [
        {
            title: REPORT_TITLE,
            children: items.map(({ label, path }) => ({ title: label, path })),
        },
    ]

    return { items, pageOrder }
}
