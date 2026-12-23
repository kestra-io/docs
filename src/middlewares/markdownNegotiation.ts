import { isAssetShapedDocPath } from "../utils/versionedDocs"

// Content negotiation for the pages that have an authored Markdown twin
// (`/docs/x` -> `/docs/x.md`, see the `*.md.ts` routes and the versioned-docs
// `.md` branch in src/middleware.ts). Without it, an agent sending
// `Accept: text/markdown` gets Cloudflare's generic HTML-to-Markdown
// conversion of the page, nav and TOC included, instead of the twin.
// Cloudflare only converts HTML responses, so a `text/markdown` response from
// the Worker reaches the client as is.

// Sections whose pages all have a `.md` twin route. Paths in these sections
// without a twin (index pages, tag lists) fall back to the normal response:
// the Worker only serves the twin when it answers 200 with a non-HTML body.
const NEGOTIATED_SECTIONS = ["/docs/", "/blogs/", "/resources/", "/orchestration/"]

/** Quality value of `type` in an Accept header, 0 when absent. */
function acceptQuality(accept: string, type: string): number {
    for (const entry of accept.split(",")) {
        const [mediaType, ...params] = entry.trim().toLowerCase().split(";")
        if (mediaType.trim() !== type) {
            continue
        }
        const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="))
        const value = q ? Number.parseFloat(q.slice(2)) : 1
        return Number.isNaN(value) ? 1 : value
    }
    return 0
}

/**
 * True when the client explicitly asks for Markdown and does not rank HTML
 * above it. `*\/*` and `text/*` alone keep the HTML page, so browsers and
 * generic fetchers are unaffected.
 */
export function prefersMarkdown(accept: string | null): boolean {
    if (!accept) {
        return false
    }
    const markdown = acceptQuality(accept, "text/markdown")
    return markdown > 0 && markdown >= acceptQuality(accept, "text/html")
}

/** Path of the Markdown twin to try for `pathname`, or null if the page has none. */
export function markdownTwinPath(pathname: string): string | null {
    if (pathname.length > 1 && pathname.endsWith("/")) {
        pathname = pathname.slice(0, -1)
    }
    // Static files and the `.md` URLs themselves are served as they are. An
    // extension needs a letter, so `/docs/1.3` and `/docs/migration-guide/v2.0.0`
    // count as docs pages.
    if (isAssetShapedDocPath(pathname)) {
        return null
    }
    if (pathname === "/docs") {
        return "/docs.md"
    }
    return NEGOTIATED_SECTIONS.some((section) => pathname.startsWith(section))
        ? `${pathname}.md`
        : null
}

/** True for paths whose response depends on the Accept header. */
export function isNegotiatedPath(pathname: string): boolean {
    return markdownTwinPath(pathname) !== null
}

/** Copy of `response` with `Accept` in its Vary header, keeping any existing value. */
export function withVaryAccept(response: Response): Response {
    const varied = new Response(response.body, response)
    const vary = response.headers.get("vary")
    if (!vary) {
        varied.headers.set("vary", "Accept")
    } else if (!/(^|,)\s*(accept|\*)\s*(?=,|$)/i.test(vary)) {
        varied.headers.set("vary", `${vary}, Accept`)
    }
    return varied
}

/**
 * The twin as sent to the client: `Vary: Accept`, the twin's path as
 * `Content-Location`, and an explicit UTF-8 charset (static `.md` files are
 * served as `text/markdown` without one).
 */
export function markdownTwinResponse(twin: Response, twinPath: string): Response {
    const response = withVaryAccept(twin)
    response.headers.set("content-type", "text/markdown; charset=utf-8")
    response.headers.set("content-location", twinPath)
    return response
}
