import { getCollection, type CollectionEntry } from "astro:content"

export const REPORT_PATH = "/state-of-workflow-orchestration"
export const REPORT_TITLE = "The State of Workflow Orchestration 2027"
export const EDITION = "2027"
export const EDITION_LABEL = "January 2027 edition"
export const PUBLISHED = "2027-01-12"
export const PDF_PATH = "/the-state-of-workflow-orchestration-2027.pdf"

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
        { label: "Overview", path: REPORT_PATH },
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
