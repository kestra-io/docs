import type { PhrasingContent, Root, RootContent, Table, TableRow } from "mdast"
import type { MdxJsxFlowElement, MdxJsxTextElement } from "mdast-util-mdx-jsx"
import remarkGfm from "remark-gfm"
import remarkMdx from "remark-mdx"
import remarkParse from "remark-parse"
import remarkStringify from "remark-stringify"
import { unified } from "unified"
import {
    BOTTOM_BANDS,
    CORE,
    CORE_TITLE,
    CRITERIA,
    DOMAINS,
    ENGINES,
    ENGINES_LABEL,
    MAP_CAPTION,
    MAP_TITLE,
    MATRIX_CAPTION,
    OUT_OF_SCOPE,
    SCOPE_TITLE,
    SINGLE_INDUSTRY,
    TOP_BANDS,
    WORKLOAD_BAND,
    domainUseLabel,
    type Band,
} from "~/components/state-of-workflow-orchestration/marketData"
import {
    ABOUT_PATH,
    FINDINGS,
    REPORT_DESCRIPTION,
    REPORT_PATH,
    REPORT_TITLE,
    SCOPE_PATH,
    pagePath,
    type ReportPage,
} from "~/utils/stateOfOrchestration"

const SITE = "https://kestra.io"

type JsxElement = MdxJsxFlowElement | MdxJsxTextElement

const PHRASING = new Set([
    "text",
    "strong",
    "emphasis",
    "delete",
    "link",
    "inlineCode",
    "break",
    "image",
])

const parse = (markdown: string) =>
    unified().use(remarkParse).use(remarkGfm).parse(markdown).children

const stringify = (children: RootContent[]) =>
    unified()
        .use(remarkGfm)
        .use(remarkStringify, { bullet: "-", emphasis: "_" })
        .stringify({ type: "root", children } as Root)

const attribute = (node: JsxElement, name: string) => {
    const attr = node.attributes.find(
        (entry) => entry.type === "mdxJsxAttribute" && entry.name === name,
    )
    if (!attr || attr.type !== "mdxJsxAttribute") return undefined
    if (attr.value === null || attr.value === undefined) return "true"
    return typeof attr.value === "string" ? attr.value : attr.value.value
}

const absolute = (href: string) => (href.startsWith("/") ? SITE + href : href)

function tidy(nodes: PhrasingContent[]): PhrasingContent[] {
    const merged: PhrasingContent[] = []
    for (const node of nodes) {
        const last = merged.at(-1)
        if (node.type === "text" && last?.type === "text")
            last.value += node.value
        else merged.push(node.type === "text" ? { ...node } : node)
    }
    merged.forEach((node) => {
        if (node.type === "text") node.value = node.value.replace(/\s+/g, " ")
    })
    const first = merged[0]
    if (first?.type === "text") first.value = first.value.trimStart()
    const last = merged.at(-1)
    if (last?.type === "text") last.value = last.value.trimEnd()
    return merged.filter((node) => node.type !== "text" || node.value)
}

function toFlow(nodes: RootContent[]): RootContent[] {
    const flow: RootContent[] = []
    let run: PhrasingContent[] = []
    const flush = () => {
        const hasText = run.some(
            (node) => node.type !== "text" || node.value.trim(),
        )
        if (hasText) flow.push({ type: "paragraph", children: tidy(run) })
        run = []
    }
    for (const node of nodes) {
        if (PHRASING.has(node.type)) run.push(node as PhrasingContent)
        else {
            flush()
            flow.push(node)
        }
    }
    flush()
    return flow
}

function toPhrasing(nodes: RootContent[]): PhrasingContent[] {
    const phrasing: PhrasingContent[] = []
    for (const node of convert(nodes)) {
        if (PHRASING.has(node.type)) phrasing.push(node as PhrasingContent)
        else if ("children" in node) {
            if (phrasing.length) phrasing.push({ type: "text", value: " " })
            phrasing.push(...toPhrasing(node.children as RootContent[]))
        }
    }
    return phrasing
}

function bandLine(band: Band, vendors: boolean) {
    const names = vendors ? `: ${band.names.join(", ")}` : ""
    return `- **${band.title}** (${band.note})${names}`
}

function marketMap(vendors: boolean, caption: boolean) {
    const core = vendors
        ? `: ${CORE.map(({ name, openSource }) =>
              openSource ? `${name} (open source core)` : name,
          ).join(", ")}. Criteria: ${CRITERIA.join("; ")}.`
        : `: ${CRITERIA.join("; ")}.`
    const lines = [
        `**${MAP_TITLE}**`,
        "",
        ...TOP_BANDS.map((band) => bandLine(band, vendors)),
        `- **${CORE_TITLE}**${core} ${ENGINES_LABEL} ${ENGINES}.`,
        ...BOTTOM_BANDS.map((band) => bandLine(band, vendors)),
        bandLine(WORKLOAD_BAND, vendors),
    ]
    if (caption && vendors) lines.push("", MAP_CAPTION)
    return parse(lines.join("\n"))
}

function scopeDiagram() {
    const lines = [
        `**${SCOPE_TITLE}**`,
        "",
        `- **Covered: Workflow orchestration**: ${DOMAINS.join(", ")}`,
        ...OUT_OF_SCOPE.map(
            ({ title, note, names }) =>
                `- **Not covered: ${title}** (${note}): ${names.join(", ")}`,
        ),
        `- **Not covered: ${SINGLE_INDUSTRY.title}** (${SINGLE_INDUSTRY.note})`,
    ]
    return parse(lines.join("\n"))
}

function domainMatrix() {
    const rows = [
        `| Platform | ${DOMAINS.join(" | ")} |`,
        `| --- | ${DOMAINS.map(() => "---").join(" | ")} |`,
        ...CORE.map(
            ({ name, use }) =>
                `| ${name} | ${use.map((level) => domainUseLabel(level) ?? "").join(" | ")} |`,
        ),
    ]
    return parse(`**${MATRIX_CAPTION}**\n\n${rows.join("\n")}`)
}

function findJsx(nodes: RootContent[], names: string[]): JsxElement[] {
    return nodes.flatMap((node) => {
        if (isJsx(node) && node.name && names.includes(node.name)) return [node]
        return "children" in node
            ? findJsx(node.children as RootContent[], names)
            : []
    })
}

function table(node: JsxElement): Table {
    const rows: TableRow[] = findJsx(node.children as RootContent[], [
        "tr",
    ]).map((row) => ({
        type: "tableRow",
        children: findJsx(row.children as RootContent[], ["th", "td"]).map(
            (cell) => ({
                type: "tableCell",
                children: tidy(toPhrasing(cell.children as RootContent[])),
            }),
        ),
    }))
    return { type: "table", children: rows }
}

const isJsx = (node: RootContent): node is JsxElement =>
    node.type === "mdxJsxFlowElement" || node.type === "mdxJsxTextElement"

function element(node: JsxElement): RootContent[] {
    const children = node.children as RootContent[]
    switch (node.name) {
        case "Cite":
            return [{ type: "text", value: `[${attribute(node, "n")}]` }]
        case "MarketMap":
            return marketMap(
                attribute(node, "vendors") !== "false",
                attribute(node, "caption") !== "false",
            )
        case "ScopeDiagram":
            return scopeDiagram()
        case "DomainMatrix":
            return domainMatrix()
        case "table":
            return [table(node)]
        case "figcaption":
            return [{ type: "strong", children: toPhrasing(children) }]
        case "ol":
        case "ul":
            return [
                {
                    type: "list",
                    ordered: node.name === "ol",
                    spread: false,
                    children: children.filter(isJsx).map((item) => ({
                        type: "listItem",
                        spread: false,
                        children: toFlow(
                            convert(item.children as RootContent[]),
                        ) as never,
                    })),
                },
            ]
        case "b":
        case "strong":
            return [{ type: "strong", children: toPhrasing(children) }]
        case "em":
        case "i":
            return [{ type: "emphasis", children: toPhrasing(children) }]
        case "a":
            return [
                {
                    type: "link",
                    url: absolute(attribute(node, "href") ?? ""),
                    children: toPhrasing(children),
                },
            ]
    }
    if (node.name && /^[A-Z]/.test(node.name)) return []
    const converted = convert(children)
    return node.type === "mdxJsxFlowElement" ? toFlow(converted) : converted
}

function convert(nodes: RootContent[]): RootContent[] {
    return nodes.flatMap((node): RootContent[] => {
        if (node.type === "mdxjsEsm" || node.type === "mdxFlowExpression")
            return []
        if (node.type === "mdxTextExpression") {
            const literal = /^\s*"(.*)"\s*$/.exec(node.value)
            return literal ? [{ type: "text", value: literal[1] }] : []
        }
        if (isJsx(node)) return element(node)
        if (node.type === "link") return [{ ...node, url: absolute(node.url) }]
        if (node.type === "paragraph")
            return [
                {
                    ...node,
                    children: tidy(convert(node.children) as PhrasingContent[]),
                },
            ]
        if ("children" in node)
            return [
                {
                    ...node,
                    children: convert(node.children as RootContent[]),
                } as RootContent,
            ]
        return [node]
    })
}

export function chapterMarkdown(page: ReportPage) {
    const tree = unified()
        .use(remarkParse)
        .use(remarkMdx)
        .use(remarkGfm)
        .parse(page.body ?? "")
    const header = [
        `# ${page.data.h1}`,
        "",
        ...(page.data.tldr
            ? ["**TL;DR**", "", ...page.data.tldr.map((line) => `- ${line}`)]
            : [`> ${page.data.summary}`]),
        "",
        `Part of [${REPORT_TITLE}](${SITE}${REPORT_PATH}).`,
        "",
        "",
    ].join("\n")
    return header + stringify(toFlow(convert(tree.children))).trimStart()
}

export function reportMarkdown(pages: ReportPage[]) {
    const lines = [
        `# ${REPORT_TITLE}`,
        "",
        `> ${REPORT_DESCRIPTION}`,
        "",
        `**Workflow orchestration is the software that runs the steps of a workflow in the right order across many systems.** This report covers platforms used across industries, in four domains: data pipelines, infrastructure, applications and business processes. Tools built for a single industry are not covered. See [what this report covers](${SITE}${SCOPE_PATH}) and [the full map](${SITE}${REPORT_PATH}/landscape).`,
        "",
        "## The main findings",
        "",
        ...FINDINGS.flatMap(({ title, text, href, source }, index) => [
            `### Finding ${index + 1}: ${title}`,
            "",
            `${text} [${source}](${SITE}${href})`,
            "",
        ]),
        "## Chapters",
        "",
        ...pages.map(
            (page) =>
                `- [${page.data.h1}](${SITE}${pagePath(page)}): ${page.data.summary}`,
        ),
        "",
        `Kestra publishes this report. It uses public sources and applies the same rules to every vendor, including Kestra. No vendor paid to be included. Read [how the report was made](${SITE}${ABOUT_PATH}), including sources, vendor selection and corrections.`,
    ]
    return lines.join("\n") + "\n"
}
