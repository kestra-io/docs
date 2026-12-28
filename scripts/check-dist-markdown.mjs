// @ts-check
/**
 * Fails when built pages would lose content in the Markdown that Cloudflare
 * serves to AI agents (`Accept: text/markdown`): a heading inside a `<header>` on
 * any page, since Cloudflare strips that element, or a broken rule on `/`,
 * `/pricing` or `/enterprise`.
 *
 * For the rules, the built HTML is converted with node-html-markdown, which only
 * approximates Cloudflare's converter. A local pass is not proof; production is.
 * Local output is also smaller: its URLs are relative and it has no JSON-LD.
 *
 * `--url` runs the rules, without the heading check, on a live site. It only
 * reports, since Cloudflare caches conversions and a probe can read the previous
 * deploy.
 *
 * Usage: node scripts/check-dist-markdown.mjs [distDir]
 *        node scripts/check-dist-markdown.mjs --url https://kestra.io
 */

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { NodeHtmlMarkdown } from "node-html-markdown"
import { parse } from "node-html-parser"

const PAGES = ["/", "/pricing", "/enterprise"]
const HOME_STORIES = 4
const MAX_LINE_LENGTH = 2000
const H1_WITHIN_LINES = 15
// 25 KB on production (#5663); local output is about 15% smaller.
const MAX_HOME_BYTES = { dist: 21_000, url: 25_000 }

/** @param {string} md */
const contentLines = (md) =>
    md
        .replace(/^---\n[\s\S]*?\n---\n/, "")
        .replace(/```json\n\{"@context"[\s\S]*?```/g, "")
        .trim()
        .split("\n")

/** @param {string} md */
function emptyPlanCells(md) {
    const rows = contentLines(md)
        .filter((line) => line.startsWith("|") && !/^[|\s:-]+$/.test(line))
        .map((line) => {
            const [feature, ...plans] = line
                .replace(/^\||\|\s*$/g, "")
                .split(/(?<!\\)\|/)
                .map((cell) => cell.trim())
            return { feature, plans, blank: plans.every((cell) => !cell) }
        })
    if (rows.length === 0) return ["no comparison table found"]
    // A group title ("Platform") has no plan cells and is followed by a filled row.
    return rows
        .filter(({ feature, plans, blank }, i) => {
            const isGroup = blank && !feature.includes("](") && rows[i + 1]?.blank === false
            return !isGroup && (blank || plans.includes(""))
        })
        .map(({ feature }) => `empty plan cell: ${feature.slice(0, 60)}`)
}

/**
 * @typedef {"dist" | "url"} Mode
 * @typedef {{ name: string, page?: string, check: (md: string, mode: Mode) => string[] }} Rule
 */

/** @type {Rule[]} */
export const RULES = [
    { name: "pricing-cells", page: "/pricing", check: emptyPlanCells },
    {
        name: "plugin-count",
        check: (md) =>
            /(?<![\d,.])0\+[\s*_]*plugins/i.test(md) ? ["plugin count rendered as 0+"] : [],
    },
    {
        name: "home-stories",
        page: "/",
        check: (md) => {
            const links = md.matchAll(/\[\s*Read the story[^\]]*\]\([^)]*\/stories\/([\w-]+)/g)
            const { size } = new Set([...links].map(([, slug]) => slug))
            return size < HOME_STORIES
                ? [`${size} of ${HOME_STORIES} customer stories present`]
                : []
        },
    },
    {
        name: "line-length",
        page: "/",
        check: (md) =>
            contentLines(md)
                .filter((line) => line.length > MAX_LINE_LENGTH)
                .map((line) => `${line.length} characters on one line: ${line.slice(0, 60)}`),
    },
    {
        name: "h1-near-top",
        check: (md) =>
            contentLines(md)
                .slice(0, H1_WITHIN_LINES)
                .some((line) => /^#\s+\S/.test(line))
                ? []
                : [`no H1 in the first ${H1_WITHIN_LINES} lines (is it inside a <header>?)`],
    },
    {
        name: "size",
        page: "/",
        check: (md, mode) => {
            const bytes = Buffer.byteLength(md)
            return bytes > MAX_HOME_BYTES[mode]
                ? [`${bytes} bytes, limit is ${MAX_HOME_BYTES[mode]}`]
                : []
        },
    },
]

/** @param {string} md @param {Rule[]} rules @param {Mode} [mode] @returns {string[]} */
export function checkMarkdown(md, rules, mode = "dist") {
    return rules.flatMap((rule) =>
        rule.check(md, mode).map((message) => `[${rule.name}] ${message}`),
    )
}

/** @param {string} html */
export function toMarkdown(html) {
    return NodeHtmlMarkdown.translate(html, {
        ignore: ["nav", "header", "footer", "style", "svg", "script"],
    })
}

/**
 * H1 to H3 headings that sit inside a `<header>`.
 * @param {string} html @returns {string[]}
 */
export function headingsInHeader(html) {
    // A regex would also match code samples, which are kept raw in `data-code` attributes.
    const root = parse(html, { blockTextElements: { script: false, style: false } })
    return root.querySelectorAll("header h1, header h2, header h3").map((heading) => {
        const text = heading.innerHTML
            .replace(/<[^>]+>/g, " ")
            .replace(/\s+/g, " ")
            .trim()
        return `<${heading.rawTagName}> ${text}`
    })
}

/** @param {string} distDir @returns {Map<string, string[]>} heading to the pages that lose it */
export function findHeadingsInHeader(distDir) {
    const found = new Map()
    for (const file of fs.readdirSync(distDir, { recursive: true, encoding: "utf-8" })) {
        if (!file.endsWith(".html")) continue
        const html = fs.readFileSync(path.join(distDir, file), "utf-8")
        for (const heading of new Set(headingsInHeader(html))) {
            found.set(heading, [...(found.get(heading) ?? []), file])
        }
    }
    return found
}

/** @param {string} origin @param {string} page */
async function fetchMarkdown(origin, page) {
    const url = new URL(page, origin)
    url.searchParams.set("md-check", String(Date.now()))
    const response = await fetch(url, { headers: { Accept: "text/markdown" } })
    const type = response.headers.get("content-type") ?? ""
    if (!response.ok || !type.includes("text/markdown")) {
        throw new Error(`${url} returned ${response.status} ${type}, expected text/markdown`)
    }
    return response.text()
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const [first = "dist", origin] = process.argv.slice(2)
    /** @type {Mode} */
    const mode = first === "--url" ? "url" : "dist"
    if (mode === "url" && !origin) {
        console.error("Usage: node scripts/check-dist-markdown.mjs --url https://kestra.io")
        process.exit(1)
    }
    // Server-output builds (the Cloudflare adapter) put static files in dist/client.
    const client = path.join(first, "client")
    const distDir = fs.existsSync(client) ? client : first
    if (mode === "dist" && !fs.existsSync(path.join(distDir, "index.html"))) {
        console.error(`No index.html under ${distDir}, nothing to check`)
        process.exit(1)
    }

    let failures = 0
    for (const page of PAGES) {
        const md =
            mode === "url"
                ? await fetchMarkdown(origin, page)
                : toMarkdown(fs.readFileSync(path.join(distDir, page, "index.html"), "utf-8"))
        const problems = checkMarkdown(
            md,
            RULES.filter((rule) => !rule.page || rule.page === page),
            mode,
        )
        failures += problems.length
        console.log(`${page}: ${Buffer.byteLength(md)} bytes, ${problems.length} problem(s)`)
        for (const problem of problems) console.error(`  ${problem}`)
    }
    if (mode === "dist") {
        const lost = findHeadingsInHeader(distDir)
        failures += lost.size
        console.log(`all pages: ${lost.size} heading(s) inside a <header>`)
        for (const [heading, pages] of lost) {
            const more = pages.length > 1 ? ` and ${pages.length - 1} more` : ""
            console.error(`  ${heading}  <- ${pages[0]}${more}`)
        }
        if (lost.size > 0)
            console.error(
                "Cloudflare drops <header> from the Markdown; wrap section headings in a <div>.",
            )
    }
    if (failures > 0 && mode === "dist") process.exit(1)
}