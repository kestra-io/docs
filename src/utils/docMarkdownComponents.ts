import type { ComponentProps, ComponentRenderers } from "~/utils/docMarkdown"

export interface DocLink {
    title: string
    url: string
    description?: string
    children?: DocLink[]
}

export type HrefResolver = (href: string) => string

const text = (value: unknown): string | undefined =>
    typeof value === "string" && value ? value : undefined

const records = (value: unknown): Record<string, unknown>[] =>
    Array.isArray(value)
        ? value.filter(
              (item): item is Record<string, unknown> => typeof item === "object" && item !== null,
          )
        : []

function linkLine({ title, url, description }: DocLink): string {
    const label = title.replace(/[[\]]/g, "\\$&")
    const summary = description?.replace(/\s+/g, " ").trim()
    return `- [${label}](${url})${summary ? `: ${summary}` : ""}`
}

export function linkListMarkdown(links: readonly DocLink[], title?: string): string {
    const list = links
        .flatMap((link) => [
            linkLine(link),
            ...(link.children ?? []).map((child) => `  ${linkLine(child)}`),
        ])
        .join("\n")
    if (!list) return ""
    return title ? `## ${title}\n\n${list}` : list
}

export function codeTabsMarkdown(props: ComponentProps): string {
    const groupLang = text(props.lang) ?? "bash"
    return records(props.tabs)
        .flatMap((tab) => {
            const code = text(tab.code)
            if (code === undefined) return []
            const longest = Math.max(0, ...(code.match(/`+/g) ?? []).map((run) => run.length))
            const fence = "`".repeat(Math.max(3, longest + 1))
            const label = text(tab.label)
            return [
                `${label ? `**${label}**\n\n` : ""}${fence}${text(tab.lang) ?? groupLang}\n${code}\n${fence}`,
            ]
        })
        .join("\n\n")
}

export function buttonLinks(props: ComponentProps, resolveHref: HrefResolver): DocLink[] {
    return records(props.buttons).flatMap((button) => {
        const title = text(button.label)
        const href = text(button.href)
        return title && href ? [{ title, url: resolveHref(href) }] : []
    })
}

export const SUPPORT_LINKS = [
    {
        label: "Community Slack",
        description: "Discuss topics with other users and kestra Team",
        href: "https://kestra.io/slack",
        icon: "mdi:slack",
    },
    {
        label: "GitHub",
        description: "Give our open-source project a star",
        href: "https://github.com/kestra-io/kestra",
        icon: "mdi:github",
    },
    {
        label: "Help Center",
        description: "Contact support for help with your Enterprise account",
        href: "https://kestra.io/demo",
        icon: "mdi:lifebuoy",
    },
]

export interface Release {
    version: string
    type: "LTS" | "Feature"
    /** YYYY-MM-DD */
    released: string
    /** YYYY-MM-DD, overrides the computed end of support */
    supportEnds?: string
}

export interface ReleaseRow extends Release {
    ends?: string
    supported: boolean
    latest: boolean
}

export function releaseRows(
    releases: readonly Release[],
    show: "supported" | "ended",
    today: string,
): ReleaseRow[] {
    const byNewest = [...releases].sort((a, b) => b.released.localeCompare(a.released))
    const rows = byNewest.map((release, index) => {
        let ends = release.supportEnds
        if (!ends && release.type === "LTS") {
            const [y, m, d] = release.released.split("-")
            ends = `${Number(y) + 1}-${m}-${d}`
        } else if (!ends) {
            ends = byNewest[index - 1]?.released
        }
        return { ...release, ends, supported: !ends || ends > today }
    })
    const latestSupported = rows.find((row) => row.supported)?.version
    return rows
        .filter((row) => (show === "supported" ? row.supported : !row.supported))
        .map((row) => ({ ...row, latest: row.version === latestSupported }))
}

export const releaseStatus = (row: ReleaseRow): string =>
    row.supported ? `✅ Supported${row.latest ? " (latest)" : ""}` : "⛔ End of life"

export const releaseSupportMonth = (row: ReleaseRow): string =>
    row.ends ? row.ends.slice(0, 7) : "Until the next release"

export const releaseNotesUrl = (version: string): string =>
    `https://github.com/kestra-io/kestra/releases/tag/v${version}.0`

export function releaseTableMarkdown(props: ComponentProps, today: string): string {
    const show = props.show === "ended" ? "ended" : "supported"
    const releases = records(props.releases).filter(
        (release): release is Record<string, unknown> & Release =>
            typeof release.version === "string" &&
            typeof release.released === "string" &&
            (release.type === "LTS" || release.type === "Feature"),
    )
    const rows = releaseRows(releases, show, today)
    if (!rows.length) {
        return show === "supported" ? "No supported releases." : "No end-of-life releases."
    }
    return [
        `| Version | Type | Status | Released | ${show === "supported" ? "Support ends" : "Support ended"} | Release notes |`,
        "| --- | --- | --- | --- | --- | --- |",
        ...rows.map(
            (row) =>
                `| **${row.version}** | ${row.type} | ${releaseStatus(row)} | ${row.released} | ${releaseSupportMonth(row)} | [GitHub release](${releaseNotesUrl(row.version)}) |`,
        ),
    ].join("\n")
}

export function staticDocComponents(resolveHref: HrefResolver, today: string): ComponentRenderers {
    return {
        CodeTabs: codeTabsMarkdown,
        HomePageButtons: (props) => linkListMarkdown(buttonLinks(props, resolveHref)),
        SupportLinks: (props) =>
            linkListMarkdown(
                SUPPORT_LINKS.map(({ label, href, description }) => ({
                    title: label,
                    url: href,
                    description,
                })),
                text(props.title),
            ),
        ReleaseTable: (props) => releaseTableMarkdown(props, today),
        DownloadLogoPack: () => `[Download Logo Pack](${resolveHref("/kestra-logo-kit.zip")})`,
        CardLogos: () => "",
        LegacyAnchorRedirect: () => "",
    }
}

export function apiReferenceMarkdown(specUrl: string): string {
    return `[OpenAPI specification](${specUrl})`
}
