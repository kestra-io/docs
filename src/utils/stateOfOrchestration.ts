import { getCollection, type CollectionEntry } from "astro:content"

export const REPORT_PATH = "/state-of-workflow-orchestration"
export const REPORT_TITLE = "The State of Workflow Orchestration 2027"
export const EDITION = "2027"
export const EDITION_LABEL = "January 2027 edition"
export const PUBLISHED = "2027-01-12"
export const SCOPE_PATH = `${REPORT_PATH}/workflow-orchestration-defined#what-this-report-does-not-cover`
export const ABOUT_PATH = `${REPORT_PATH}/notes-and-references#about-this-report`
export const PDF_PATH = "/the-state-of-workflow-orchestration-2027.pdf"

export const REPORT_DESCRIPTION =
    "What changed in the workflow orchestration market in 2026, which platforms serve which kind of work, and what buyers should consider in 2027."

export const FINDINGS = [
    {
        title: "AI agents need orchestration",
        text: "Agents act on real systems, so they need approvals, budgets, retries that cannot double-book, and an audit record.",
        href: `${REPORT_PATH}/2026-in-review#why-orchestration-became-a-topic-for-boards-and-cios`,
        source: "Chapter 2: Why orchestration became a topic for boards",
    },
    {
        title: "Most enterprises run several orchestration layers side by side",
        text: "Orchestration platforms grow out of their home domain, and clouds, data platforms and suites add orchestration of their own.",
        href: `${REPORT_PATH}/trends#trend-1-platforms-grow-beyond-their-home-domain`,
        source: "Chapter 4: Trend 1",
    },
    {
        title: "Durable execution is a concept that every layer adopts",
        text: "Code that persists each completed step and resumes after a crash used to be associated mainly with one vendor.",
        href: `${REPORT_PATH}/trends#trend-3-durable-execution-spreads-to-every-layer`,
        source: "Chapter 4: Trend 3",
    },
    {
        title: "Investors funded orchestration vendors at a new scale",
        text: "Temporal raised 850 million dollars in two rounds and reached a valuation of 12.55 billion dollars.",
        href: `${REPORT_PATH}/2026-in-review#funding-and-ownership`,
        source: "Chapter 2: Funding and ownership",
    },
    {
        title: "Large installed bases are up for decision",
        text: "Broadcom’s licensing changes force enterprises to decide where their VMware provisioning workflows run next.",
        href: `${REPORT_PATH}/2026-in-review#installed-bases-up-for-decision`,
        source: "Chapter 2: Installed bases up for decision",
    },
    {
        title: "Sovereignty and licenses became procurement criteria",
        text: "Many tenders now require self-hosted or air-gapped deployment, and regulators in Europe and the United States ask for exit plans and audit records.",
        href: `${REPORT_PATH}/trends#trend-5-sovereignty-and-open-source-as-procurement-criteria`,
        source: "Chapter 4: Trend 5",
    },
    {
        title: "The market crosses analyst categories",
        text: "Each category covers one slice, so this report maps the market as a core of platforms with bands of tools around it.",
        href: `${REPORT_PATH}/notes-and-references#how-this-report-complements-analyst-research`,
        source: "How this report complements analyst research",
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
