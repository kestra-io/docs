import generateId from "~/utils/generateId"
import type { ComponentProps, ComponentRenderers } from "~/utils/docMarkdown"
import {
    apiReferenceMarkdown,
    linkListMarkdown,
    staticDocComponents,
    type DocLink,
} from "~/utils/docMarkdownComponents"
import {
    KESTRA_SITE_ORIGIN,
    resolveDocsPagePath,
    resolvePageUrl,
} from "~/utils/markdown-actions/resolveMarkdownUrl"
import { plainDocText } from "~/utils/versionedDocs"

export interface ChildCardItem {
    id: string
    title?: string
}

export interface ChildCardDoc {
    id: string
    filePath?: string
    body?: string
    data: {
        title: string
        sidebarTitle?: string
        description?: string
    }
}

export function selectChildCardDocs<T extends ChildCardDoc>(
    docs: readonly T[],
    contentPath: string,
    items?: readonly ChildCardItem[],
    reverse = false,
): { doc: T; item?: ChildCardItem }[] {
    if (items) {
        return items.map((item) => {
            const doc = docs.find((entry) => entry.id === item.id)
            if (!doc) {
                throw new Error(
                    "ChildCard could not find a documentation page with id: " + item.id,
                )
            }
            return { doc, item }
        })
    }
    return docs
        .filter(
            (doc) =>
                doc.id.startsWith(contentPath + "/") &&
                !doc.id.slice(contentPath.length + 1).includes("/"),
        )
        .sort((a, b) => {
            const cmp =
                a.filePath && b.filePath
                    ? a.filePath.localeCompare(b.filePath)
                    : a.id.localeCompare(b.id)
            return reverse ? -cmp : cmp
        })
        .map((doc) => ({ doc }))
}

export function childCardTitle(doc: ChildCardDoc, item?: ChildCardItem): string {
    return item?.title ?? doc.data.sidebarTitle ?? doc.data.title
}

export function childCardDescription(doc: ChildCardDoc): string {
    if (doc.data.description !== undefined) return doc.data.description
    const firstLine = doc.body
        ?.split("\n")
        .find(
            (line) =>
                line.trim().length > 0 &&
                !line.startsWith("#") &&
                !line.trim().startsWith("import "),
        )
    if (!firstLine) return ""
    const lastSlash = doc.id.lastIndexOf("/")
    const basePath = lastSlash >= 0 ? doc.id.substring(0, lastSlash) : doc.id
    return firstLine.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (match, text, url) => {
        if (url.startsWith(".")) {
            const resolvedPath = basePath ? basePath + "/" + url : url
            return "[" + text + "](/docs/" + generateId({ entry: resolvedPath }) + ")"
        }
        return match
    })
}

export function guideCardDescription(doc: ChildCardDoc): string | undefined {
    return doc.body?.split("\n").find((line) => line.trim().length > 0 && !line.startsWith("#"))
}

export interface TocItem {
    title: string
    sidebarTitle?: string
    path: string
    children?: TocItem[]
}

export function tocChildren(link: TocItem, max?: number): TocItem[] {
    const children = link.children ?? []
    const nested =
        (max === undefined || 0 < max) &&
        (children.length > 1 || (children.length === 1 && children[0].path !== link.path))
    return nested ? children : []
}

export function childTableOfContents(
    navTree: readonly TocItem[],
    docs: readonly ChildCardDoc[],
    contentPath: string,
): TocItem[] {
    const find = (nodes: readonly TocItem[], path: string): TocItem | undefined => {
        for (const node of nodes) {
            if (node.path === path) return node
            const found = node.children && find(node.children, path)
            if (found) return found
        }
        return undefined
    }
    const found = find(navTree, `/docs/${contentPath}`)
    if (found?.children) return found.children
    return docs
        .filter(
            (doc) =>
                doc.id.startsWith(`${contentPath}/`) &&
                doc.id !== contentPath &&
                !doc.id.slice(contentPath.length + 1).includes("/"),
        )
        .map((doc) => ({
            title: doc.data.title,
            sidebarTitle: doc.data.sidebarTitle,
            path: `/docs/${doc.id}`,
            children: [],
        }))
}

export interface RecentPost {
    id: string
    data: { title: string; date: Date }
}

export function recentPosts<T extends RecentPost>(posts: readonly T[], count = 4): T[] {
    return [...posts].sort((a, b) => b.data.date.getTime() - a.data.date.getTime()).slice(0, count)
}

function childCardItems(value: unknown): ChildCardItem[] | undefined {
    if (!Array.isArray(value)) return undefined
    return value.filter(
        (item): item is ChildCardItem =>
            typeof item === "object" && item !== null && typeof item.id === "string",
    )
}

const absolute = (href: string): string =>
    href.startsWith("/") ? new URL(href, KESTRA_SITE_ORIGIN).href : href

const docUrl = (id: string): string => resolvePageUrl(resolveDocsPagePath(id))

const contentPathOf = (pagePath: string): string =>
    pagePath.replace(/\/$/, "").replace("/docs/", "")

export const LATEST_DOC_COMPONENTS = [
    "ChildCard",
    "ChildTableOfContents",
    "GuidesChildCard",
    "PluginCount",
    "WhatsNew",
    "ApiDoc",
    "ApiDocEE",
    "CodeTabs",
    "HomePageButtons",
    "SupportLinks",
    "ReleaseTable",
    "DownloadLogoPack",
    "CardLogos",
    "LegacyAnchorRedirect",
] as const

export interface LatestDocData {
    pagePath: string
    today: string
    docs?: readonly ChildCardDoc[]
    navTree?: readonly TocItem[]
    posts?: readonly RecentPost[]
    pluginCount?: string
    apiSpecs?: { oss?: unknown; ee?: unknown }
}

export function latestDocComponents(data: LatestDocData): ComponentRenderers {
    const { pagePath, docs = [], navTree = [], posts = [] } = data
    const tocLink = (item: TocItem): DocLink => ({
        title: item.sidebarTitle || item.title,
        url: absolute(item.path),
    })
    return {
        ...staticDocComponents(absolute, data.today),
        ChildCard: (props: ComponentProps) => {
            const directory = typeof props.directory === "string" ? props.directory : pagePath
            const links = selectChildCardDocs(
                docs,
                directory.replace("/docs/", ""),
                childCardItems(props.items),
                props.reverse === true,
            ).map(({ doc, item }) => ({
                title: childCardTitle(doc, item),
                url: docUrl(doc.id),
                description: childCardDescription(doc) || undefined,
            }))
            return linkListMarkdown(links, typeof props.title === "string" ? props.title : undefined)
        },
        ChildTableOfContents: (props: ComponentProps) => {
            const target = typeof props.pageUrl === "string" && props.pageUrl ? props.pageUrl : pagePath
            const max = typeof props.max === "number" ? props.max : undefined
            return linkListMarkdown(
                childTableOfContents(navTree, docs, contentPathOf(target)).map((item) => ({
                    ...tocLink(item),
                    children: tocChildren(item, max).map(tocLink),
                })),
            )
        },
        GuidesChildCard: () =>
            linkListMarkdown(
                selectChildCardDocs(docs, contentPathOf(pagePath)).map(({ doc }) => {
                    const description = guideCardDescription(doc)
                    return {
                        title: doc.data.title,
                        url: docUrl(doc.id),
                        description: description ? plainDocText(description) : undefined,
                    }
                }),
            ),
        PluginCount: () => (data.pluginCount ? `${data.pluginCount}+` : "hundreds of"),
        WhatsNew: () =>
            linkListMarkdown(
                recentPosts(posts).map((post) => ({
                    title: post.data.title,
                    url: absolute(`/blogs/${post.id}`),
                })),
                "What's New in Kestra",
            ),
        ApiDoc: () => apiReferenceMarkdown(absolute("/kestra.yml"), data.apiSpecs?.oss),
        ApiDocEE: () => apiReferenceMarkdown(absolute("/kestra-ee.yml"), data.apiSpecs?.ee),
    }
}
