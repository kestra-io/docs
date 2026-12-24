import YAML from "yaml"
import { frontmatterField } from "~/utils/versionedDocs"

export interface DocMarkdownMeta {
    title: string
    h1?: string
    description?: string
    url: string
}

const FRONTMATTER_BLOCK_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/
const META_KEYS = ["title", "h1", "description"] as const

/**
 * The page metadata in a raw markdown source's frontmatter, parsed as YAML so
 * block scalars (`description: >`) and quoted values come through intact.
 * Falls back to the line-based frontmatterField when the block isn't valid
 * YAML or a value isn't a plain string.
 */
export function parseDocFrontmatter(
    markdown: string,
): Partial<Pick<DocMarkdownMeta, (typeof META_KEYS)[number]>> {
    let parsed: Record<string, unknown> = {}
    try {
        const block = FRONTMATTER_BLOCK_RE.exec(markdown)?.[1]
        const value = block === undefined ? undefined : YAML.parse(block)
        if (value && typeof value === "object") parsed = value as Record<string, unknown>
    } catch {
        // Malformed frontmatter: the per-line fallback below still finds what it can.
    }
    const meta: Partial<Pick<DocMarkdownMeta, (typeof META_KEYS)[number]>> = {}
    for (const key of META_KEYS) {
        const value = parsed[key]
        const text = typeof value === "string" ? value.trim() : frontmatterField(markdown, key)
        if (text) meta[key] = text
    }
    return meta
}

export type RelativeLinkResolver = (target: string) => string | undefined

export function splitLinkTarget(target: string): [path: string, suffix: string] {
    const cut = target.search(/[?#]/)
    return cut === -1 ? [target, ""] : [target.slice(0, cut), target.slice(cut)]
}

const RELATIVE_LINK_RE = /\]\((\.\.?\/[^\s)]*)((?:\s+"[^"]*")?)\)/g
const FENCE_RE = /^( *)(`{3,}|~{3,})(.*)$/

function fencedLineFlags(lines: readonly string[]): boolean[] {
    let fence: { marker: string; indent: number } | undefined
    return lines.map((line) => {
        const match = FENCE_RE.exec(line)
        if (match) {
            const [, spaces, marker, rest] = match
            if (!fence) {
                fence = { marker, indent: spaces.length }
                return true
            }
            if (
                marker[0] === fence.marker[0] &&
                marker.length >= fence.marker.length &&
                spaces.length <= fence.indent + 3 &&
                rest.trim() === ""
            ) {
                fence = undefined
                return true
            }
        }
        return fence !== undefined
    })
}

function mapOutsideFences(body: string, transform: (text: string) => string): string {
    const lines = body.split("\n")
    const fenced = fencedLineFlags(lines)
    const out: string[] = []
    let start = 0
    while (start < lines.length) {
        let end = start
        while (end < lines.length && fenced[end] === fenced[start]) end++
        const text = lines.slice(start, end).join("\n")
        out.push(fenced[start] ? text : transform(text))
        start = end
    }
    return out.join("\n")
}

export function rewriteRelativeLinks(body: string, resolve: RelativeLinkResolver): string {
    const lines = body.split("\n")
    const fenced = fencedLineFlags(lines)
    return lines
        .map((line, index) =>
            fenced[index]
                ? line
                : line.replace(RELATIVE_LINK_RE, (written, target, title) => {
                      const resolved = resolve(target)
                      return resolved === undefined ? written : `](${resolved}${title})`
                  }),
        )
        .join("\n")
}

export type ComponentProps = Record<string, unknown>

export type ComponentRenderer = (props: ComponentProps) => string

export type ComponentRenderers = Record<string, ComponentRenderer>

type Scope = Record<string, unknown>

interface Parsed {
    value: unknown
    end: number
}

const ESCAPES: Record<string, string> = { n: "\n", t: "\t", r: "\r", b: "\b", f: "\f", v: "\v", 0: "\0" }
const LITERALS: Record<string, unknown> = { true: true, false: false, null: null, undefined }

function skipTrivia(source: string, from: number): number {
    let pos = from
    for (;;) {
        while (pos < source.length && /\s/.test(source[pos])) pos++
        if (source.startsWith("//", pos)) {
            const eol = source.indexOf("\n", pos)
            pos = eol === -1 ? source.length : eol
        } else if (source.startsWith("/*", pos)) {
            const close = source.indexOf("*/", pos + 2)
            if (close === -1) return source.length
            pos = close + 2
        } else {
            return pos
        }
    }
}

function parseString(source: string, from: number): Parsed | undefined {
    const quote = source[from]
    let value = ""
    for (let pos = from + 1; pos < source.length; pos++) {
        const char = source[pos]
        if (char === quote) return { value, end: pos + 1 }
        if (quote === "`" && char === "$" && source[pos + 1] === "{") return undefined
        if (char !== "\\") {
            value += char
            continue
        }
        const next = source[++pos]
        if (next === "u" && /^[0-9a-fA-F]{4}$/.test(source.slice(pos + 1, pos + 5))) {
            value += String.fromCharCode(parseInt(source.slice(pos + 1, pos + 5), 16))
            pos += 4
        } else if (next === "\r" && source[pos + 1] === "\n") {
            pos++
        } else if (next !== "\n") {
            value += ESCAPES[next] ?? next
        }
    }
    return undefined
}

function parseValue(source: string, from: number, scope: Scope): Parsed | undefined {
    const pos = skipTrivia(source, from)
    const char = source[pos]
    if (char === '"' || char === "'" || char === "`") return parseString(source, pos)
    if (char === "[") {
        const value: unknown[] = []
        let next = skipTrivia(source, pos + 1)
        while (source[next] !== "]") {
            const item = parseValue(source, next, scope)
            if (!item) return undefined
            value.push(item.value)
            next = skipTrivia(source, item.end)
            if (source[next] === ",") next = skipTrivia(source, next + 1)
            else if (source[next] !== "]") return undefined
        }
        return { value, end: next + 1 }
    }
    if (char === "{") {
        const value: Record<string, unknown> = {}
        let next = skipTrivia(source, pos + 1)
        while (source[next] !== "}") {
            const quoted = source[next] === '"' || source[next] === "'"
            const key = quoted
                ? parseString(source, next)
                : /^[A-Za-z_$][\w$]*|^\d+/.exec(source.slice(next))?.[0]
            if (key === undefined) return undefined
            const name = typeof key === "string" ? key : String(key.value)
            next = skipTrivia(source, typeof key === "string" ? next + key.length : key.end)
            if (source[next] !== ":") return undefined
            const item = parseValue(source, next + 1, scope)
            if (!item) return undefined
            value[name] = item.value
            next = skipTrivia(source, item.end)
            if (source[next] === ",") next = skipTrivia(source, next + 1)
            else if (source[next] !== "}") return undefined
        }
        return { value, end: next + 1 }
    }
    const number = /^-?\d+(?:\.\d+)?/.exec(source.slice(pos))?.[0]
    if (number) return { value: Number(number), end: pos + number.length }
    const word = /^[A-Za-z_$][\w$]*/.exec(source.slice(pos))?.[0]
    if (!word) return undefined
    if (word in LITERALS) return { value: LITERALS[word], end: pos + word.length }
    return Object.hasOwn(scope, word) ? { value: scope[word], end: pos + word.length } : undefined
}

export function parseLiteral(source: string, scope: Scope = {}): Parsed | undefined {
    return parseValue(source, 0, scope)
}

function closingBrace(source: string, open: number): number {
    let depth = 0
    let quote: string | undefined
    for (let i = open; i < source.length; i++) {
        const char = source[i]
        if (quote) {
            if (char === "\\") i++
            else if (char === quote) quote = undefined
        } else if (char === '"' || char === "'" || char === "`") {
            quote = char
        } else if (char === "{") {
            depth++
        } else if (char === "}" && --depth === 0) {
            return i
        }
    }
    return -1
}

interface ParsedProps {
    props: ComponentProps
    end: number
    closed: boolean
}

function scanProps(source: string, from: number, scope: Scope): ParsedProps | undefined {
    const props: ComponentProps = {}
    let pos = from
    for (;;) {
        while (pos < source.length && /\s/.test(source[pos])) pos++
        if (pos >= source.length) return { props, end: pos, closed: false }
        if (source.startsWith("/>", pos)) return { props, end: pos + 2, closed: true }
        const name = /^[A-Za-z_:@][\w:.-]*/.exec(source.slice(pos))?.[0]
        if (!name) return undefined
        pos += name.length
        let after = pos
        while (after < source.length && /\s/.test(source[after])) after++
        if (source[after] !== "=") {
            props[name] = true
            continue
        }
        after++
        while (after < source.length && /\s/.test(source[after])) after++
        const opener = source[after]
        if (opener === '"' || opener === "'") {
            const close = source.indexOf(opener, after + 1)
            if (close === -1) return undefined
            props[name] = source.slice(after + 1, close)
            pos = close + 1
        } else if (opener === "{") {
            const close = closingBrace(source, after)
            if (close === -1) return undefined
            const inner = source.slice(after + 1, close)
            const parsed = parseValue(inner, 0, scope)
            if (parsed && skipTrivia(inner, parsed.end) === inner.length) props[name] = parsed.value
            pos = close + 1
        } else {
            return undefined
        }
    }
}

export function parseComponentProps(source: string, scope: Scope = {}): ComponentProps {
    return scanProps(source, 0, scope)?.props ?? {}
}

const COMPONENT_IMPORT_RE =
    /^import\s+[A-Za-z_$][\w$]*\s+from\s+["']~\/[^"'\n]+["'];?[ \t]*(?:\r?\n|$)/gm
const JSX_COMMENT_RE = /^[ \t]*\{\/\*[\s\S]*?\*\/\}[ \t]*(?:\r?\n|$)/gm
const EXPORT_CONST_RE = /^export\s+const\s+([A-Za-z_$][\w$]*)\s*=\s*/gm

function stripExports(text: string, scope: Scope): string {
    let out = ""
    let last = 0
    EXPORT_CONST_RE.lastIndex = 0
    for (let match = EXPORT_CONST_RE.exec(text); match; match = EXPORT_CONST_RE.exec(text)) {
        const parsed = parseValue(text, EXPORT_CONST_RE.lastIndex, scope)
        if (!parsed) continue
        const tail = /^;?[ \t]*(?:\r?\n|$)/.exec(text.slice(parsed.end))
        if (!tail) continue
        scope[match[1]] = parsed.value
        out += text.slice(last, match.index)
        last = parsed.end + tail[0].length
        EXPORT_CONST_RE.lastIndex = last
    }
    return out + text.slice(last)
}

export function stripMdxScaffolding(body: string): { body: string; scope: Scope } {
    const scope: Scope = {}
    const stripped = mapOutsideFences(body, (text) =>
        stripExports(text.replace(COMPONENT_IMPORT_RE, "").replace(JSX_COMMENT_RE, ""), scope),
    )
    return { body: stripped, scope }
}

export function usedComponents(body: string | undefined, names: readonly string[]): string[] {
    if (!body) return []
    return names.filter((name) => new RegExp(`(?:<|:{2,})${name}(?![\\w-])`).test(body))
}

function insideInlineCode(text: string, lineStart: number, at: number): boolean {
    return (text.slice(lineStart, at).split("`").length - 1) % 2 === 1
}

function expandJsxTags(text: string, renderers: ComponentRenderers, scope: Scope): string {
    const tag = /<([A-Z][A-Za-z0-9]*)(?![\w-])/g
    let out = ""
    let last = 0
    for (let match = tag.exec(text); match; match = tag.exec(text)) {
        const render = Object.hasOwn(renderers, match[1]) ? renderers[match[1]] : undefined
        if (!render) continue
        const lineStart = text.lastIndexOf("\n", match.index - 1) + 1
        if (insideInlineCode(text, lineStart, match.index)) continue
        const scanned = scanProps(text, tag.lastIndex, scope)
        if (!scanned?.closed) continue
        const rendered = render(scanned.props)
        const eol = text.indexOf("\n", scanned.end)
        const lineEnd = eol === -1 ? text.length : eol
        const indent = text.slice(lineStart, match.index)
        const alone = indent.trim() === "" && text.slice(scanned.end, lineEnd).trim() === ""
        if (!alone) {
            out += text.slice(last, match.index) + rendered
            last = scanned.end
        } else if (rendered) {
            const block = rendered
                .split("\n")
                .map((line) => (line ? indent + line : line))
                .join("\n")
            out += text.slice(last, lineStart) + block
            last = lineEnd
        } else {
            out += text.slice(last, lineStart)
            last = /^(?:\r?\n){1,2}/.exec(text.slice(lineEnd))?.[0].length ?? 0
            last += lineEnd
        }
        tag.lastIndex = last
    }
    return out + text.slice(last)
}

function expandMdcBlocks(text: string, renderers: ComponentRenderers, scope: Scope): string {
    const names = Object.keys(renderers).filter((name) => /^[A-Za-z0-9]+$/.test(name))
    if (!names.length) return text
    const block = new RegExp(
        `^[ \\t]*(:{2,})(${names.join("|")})(?:\\{(.*)\\})?[ \\t]*(?:\\r?\\n[ \\t]*\\1[ \\t]*)?$`,
        "gm",
    )
    return text.replace(block, (_block, _colons, name: string, attrs: string | undefined) =>
        renderers[name](parseComponentProps(attrs ?? "", scope)),
    )
}

export function expandComponents(
    body: string,
    renderers: ComponentRenderers,
    scope: Scope = {},
): string {
    if (!usedComponents(body, Object.keys(renderers)).length) return body
    return mapOutsideFences(body, (text) =>
        expandMdcBlocks(expandJsxTags(text, renderers, scope), renderers, scope),
    )
}

const WRAPPED_IFRAME_RE = /<div\b[^>]*>\s*<iframe\b([^>]*)>[\s\S]*?<\/iframe>\s*<\/div>/g
const IFRAME_RE = /<iframe\b([^>]*)>[\s\S]*?<\/iframe>/g
const GENERIC_EMBED_TITLES = new Set(["youtube video player"])
const ENTITIES: Record<string, string> = { amp: "&", quot: '"', "#39": "'", apos: "'", lt: "<", gt: ">" }

function attribute(attributes: string, name: string): string | undefined {
    const value = new RegExp(`(?<![\\w-])${name}\\s*=\\s*(["'])([\\s\\S]*?)\\1`).exec(attributes)?.[2]
    return value?.replace(/&(amp|quot|#39|apos|lt|gt);/g, (_, entity: string) => ENTITIES[entity]).trim()
}

export function embedLink(src: string, title?: string): { label: string; url: string } {
    const named = title && !GENERIC_EMBED_TITLES.has(title.toLowerCase()) ? title : undefined
    let parsed: URL | undefined
    try {
        parsed = new URL(src)
    } catch {
        parsed = undefined
    }
    const host = parsed?.hostname.replace(/^www\./, "")
    if (parsed && (host === "youtube.com" || host === "youtube-nocookie.com")) {
        const id = /^\/embed\/([^/]+)/.exec(parsed.pathname)?.[1]
        const list = parsed.searchParams.get("list")
        const start = parsed.searchParams.get("start")
        const url = new URL("https://www.youtube.com/watch")
        if (id === "videoseries" && list) {
            url.pathname = "/playlist"
            url.searchParams.set("list", list)
        } else if (id) {
            url.searchParams.set("v", id)
            if (list) url.searchParams.set("list", list)
            if (start) url.searchParams.set("t", start)
        }
        if (id) {
            const kind = url.pathname === "/playlist" ? "playlist" : "video"
            const label = named
                ? `${kind === "playlist" ? "Playlist" : "Video"}: ${named}`
                : `Watch the ${kind} on YouTube`
            return { label, url: url.href }
        }
    }
    if (parsed && host === "demo.arcade.software") {
        const id = parsed.pathname.split("/").find(Boolean)
        if (id) {
            return {
                label: named ? `Interactive demo: ${named}` : "Open the interactive demo",
                url: `https://app.arcade.software/share/${id}`,
            }
        }
    }
    if (parsed && host === "docs.google.com" && parsed.pathname.startsWith("/presentation/")) {
        return { label: named ? `Presentation: ${named}` : "Open the presentation", url: src }
    }
    return { label: named ?? "Open the embedded content", url: src }
}

function embedMarkdown(written: string, attributes: string): string {
    const src = attribute(attributes, "src")
    if (!src) return written
    const { label, url } = embedLink(src, attribute(attributes, "title"))
    const target = url.replace(/[()\s]/g, (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`)
    return `[${label.replace(/[[\]]/g, "\\$&")}](${target})`
}

export function rewriteEmbeds(body: string): string {
    if (!body.includes("<iframe")) return body
    return mapOutsideFences(body, (text) =>
        text.replace(WRAPPED_IFRAME_RE, embedMarkdown).replace(IFRAME_RE, embedMarkdown),
    )
}

export function renderDocBody(
    body: string,
    resolveLink?: RelativeLinkResolver,
    components?: ComponentRenderers,
): string {
    const source = stripMdxScaffolding(body)
    // A body straight from a stripped source keeps the blank line that followed
    // its frontmatter; the heading already provides that separation.
    const trimmed = source.body.replace(/^(?:[ \t]*\r?\n)+/, "")
    const linked = resolveLink ? rewriteRelativeLinks(trimmed, resolveLink) : trimmed
    const content = components ? expandComponents(linked, components, source.scope) : linked
    return rewriteEmbeds(content)
}

export function buildDocMarkdown(
    meta: DocMarkdownMeta,
    body: string,
    resolveLink?: RelativeLinkResolver,
    components?: ComponentRenderers,
): string {
    const frontmatter = YAML.stringify(
        { title: meta.title, description: meta.description, url: meta.url },
        { lineWidth: 0 },
    )
    const heading = meta.h1 ?? meta.title
    const content = renderDocBody(body, resolveLink, components)
    return `---\n${frontmatter}---\n\n# ${heading}\n\n${content}`
}
