import { KESTRA_SITE_ORIGIN } from "~/utils/markdown-actions/resolveMarkdownUrl"
import type { ComponentProps, ComponentRenderers } from "~/utils/docMarkdown"
import {
    apiReferenceMarkdown,
    buttonLinks,
    linkListMarkdown,
    staticDocComponents,
    type DocLink,
} from "~/utils/docMarkdownComponents"

// Helpers for the versioned documentation routing (kestra.io/docs/{major.minor}/...).
// Versioned doc pages are fetched at request time from api.kestra.io; the latest
// docs keep being served by Astro's static content collection.

// Matches a versioned docs URL: /docs/{major.minor}(/rest...)?
export const VERSIONED_DOCS_PATH = /^\/docs\/(\d+\.\d+)(\/.*)?$/

/** "1.3.34" -> "1.3", "2.0.0-rc10" -> "2.0"; undefined if not MAJOR.MINOR-shaped. */
export function versionMajorMinor(version: string): string | undefined {
    const m = /^(\d+)\.(\d+)/.exec(version)
    return m ? `${m[1]}.${m[2]}` : undefined
}

/** Numeric compare of two MAJOR.MINOR labels (not string compare — "1.10" > "1.2"). */
function compareVersionLabels(a: string, b: string): number {
    const [aMaj, aMin] = a.split(".").map(Number)
    const [bMaj, bMin] = b.split(".").map(Number)
    return aMaj !== bMaj ? aMaj - bMaj : aMin - bMin
}

/** True if `version` is <= `latest` (or `latest` is unknown). Guards against a pre-release tag (e.g. a "2.0" RC) outranking the real GA latest in the raw /v1/versions list. */
/**
 * Docs-latest, pinned ahead of product-latest. A major's docs can land before
 * its release, and /v1/versions/latest then still answers the previous release
 * while this site's own content is already the new one: set this to the new
 * MAJOR.MINOR ("2.0") to serve it as the unversioned /docs and demote the
 * released version to a normal versioned doc. Back to undefined once the
 * release is GA and the API agrees.
 */
export const DOCS_LATEST_OVERRIDE: string | undefined = undefined

/**
 * The version this site's own /docs content is: the pin while one is set, else
 * what the API reports. Takes the pin as an argument rather than defaulting to
 * DOCS_LATEST_OVERRIDE — a default parameter is also applied to an explicit
 * `undefined`, which would make "nothing pinned" untestable.
 */
export function docsLatestVersion(
    apiLatest: string | undefined,
    override: string | undefined,
): string | undefined {
    return override ?? apiLatest
}

function isAtMostLatest(version: string, latest: string | undefined): boolean {
    return !latest || compareVersionLabels(version, latest) <= 0
}

/** Deduped MAJOR.MINOR labels from the raw /v1/versions payload, >= 1.0, sorted newest first. */
export function docVersionLabels(versions: { version: string }[]): string[] {
    const seen = new Set<string>()
    for (const { version } of versions) {
        const label = versionMajorMinor(version)
        if (label && Number(label.split(".")[0]) >= 1) seen.add(label)
    }
    return [...seen].sort((a, b) => compareVersionLabels(b, a))
}

/**
 * API URL (relative to API_URL) for a versioned doc page.
 * Patch is always ".0".
 * path "" (home) -> /docs/docs/versions/{ver}.0
 * path "tutorial/inputs" -> /docs/docs/tutorial/inputs/versions/{ver}.0
 */
export function apiDocPath(version: string, path: string): string {
    const cleaned = path.replace(/^\/+|\/+$/g, "")
    const base = cleaned ? `docs/docs/${cleaned}` : "docs/docs"
    return `/${base}/versions/${version}.0`
}

/** Where a failed/missing versioned sub-page degrades to: that version's home. */
export function versionHomeHref(version: string): string {
    return `/docs/${version}`
}

/**
 * True for a doc path that is asset-shaped (stale hotlink/crawler URL like
 * "1.2/x.png"), never a real page: apiDocPath deterministically 500s on these
 * (it always doubles "docs", unlike versionedAssetUrl), so they must be
 * treated as missing rather than fetched. Requires a letter in the extension —
 * migration-guide pages named like "0.19.0" end in digits and are real pages.
 */
export function isAssetShapedDocPath(path: string): boolean {
    return /\.(?=[a-z0-9]*[a-z])[a-z0-9]{2,5}$/i.test(path)
}

export type VersionedRouteDecision =
    | { kind: "pass" }
    | { kind: "unavailable" }
    | { kind: "redirect"; location: string }
    | { kind: "fetch" }

/** Pre-fetch routing decision for a matched /docs/{version}/... URL: GA latest redirects to canonical, a known older version fetches the archived copy, unknown 404s (or 503s if the version list itself is down). */
export function decideVersionedRoute(input: {
    version: string
    path: string
    isMarkdownRequest: boolean
    /** URL query string incl. "?", or "" — preserved on redirects */
    search: string
    /** MAJOR.MINOR of the current GA release, or undefined when /versions/latest couldn't be fetched. */
    latest: string | undefined
    /** MAJOR.MINOR labels the API reports; may include latest's own label or a pre-release ahead of it — both filtered out below. */
    known: string[]
    /** false when the version list itself couldn't be fetched and there's no stale fallback. */
    knownOk: boolean
    /** What the API still calls latest. Differs from `latest` only while DOCS_LATEST_OVERRIDE pins docs-latest ahead of it. */
    productLatest?: string
}): VersionedRouteDecision {
    const { version, path, isMarkdownRequest, search, latest, known, knownOk, productLatest } = input
    const bare = path ? `/docs/${path}` : "/docs"
    const toLatest = (): VersionedRouteDecision => ({
        kind: "redirect",
        location: `${isMarkdownRequest ? `${bare}.md` : bare}${search}`,
    })
    if (version === latest) {
        return toLatest()
    }
    if (known.includes(version) && isAtMostLatest(version, latest)) {
        return { kind: "fetch" }
    }
    if (!knownOk && !known.length) {
        // The demoted version is what most readers are on, and before the
        // override it redirected here, which needs no API at all — keep that
        // rather than 503-ing the current release along with the archives.
        if (productLatest && productLatest !== latest && version === productLatest) {
            return toLatest()
        }
        return { kind: "unavailable" }
    }
    return { kind: "pass" }
}

/**
 * 302 target for a sub-page missing within a known version: that version's
 * own home — a deliberate soft-404 (unlike the plugins hard-404 policy) that
 * keeps the reader on their version, not latest. Honors the .md contract and
 * keeps the query string.
 */
export function missingDocFallbackHref(
    version: string,
    isMarkdownRequest: boolean,
    search: string,
): string {
    const home = versionHomeHref(version)
    return `${isMarkdownRequest ? `${home}.md` : home}${search}`
}

/**
 * True for a root-absolute asset ref with a file extension ("/docs/tutorial/x.png"),
 * how the corpus authored assets up to 1.1. Relative refs go through resolveRelativeAssetRef.
 */
export function isVersionedAssetRef(src: string): boolean {
    if (!src || !src.startsWith("/") || src.startsWith("//")) return false
    return /\.[a-z0-9]+$/i.test(src.split(/[?#]/)[0])
}

/**
 * True for a 1.2+ colocated asset ref ("./create-button.png", "../okta/sso.png").
 * Extension test as in isAssetShapedDocPath, so "./01.fundamentals" isn't one.
 */
export function isRelativeAssetRef(src: string): boolean {
    if (!src || src.startsWith("/") || src.startsWith("#")) return false
    if (/^[a-z][a-z0-9+.-]*:/i.test(src)) return false
    return isAssetShapedDocPath(src.split(/[?#]/)[0])
}

/**
 * Relative asset ref -> the root-absolute form versionedAssetUrl expects, resolved against
 * `baseDir`. Directory ordering prefixes drop (the served tree is the cleaned one), filenames keep theirs.
 */
export function resolveRelativeAssetRef(baseDir: string, src: string): string {
    const cut = src.search(/[?#]/)
    const path = cut === -1 ? src : src.slice(0, cut)
    const suffix = cut === -1 ? "" : src.slice(cut)
    const segments = path.split("/")
    const file = segments.pop() ?? ""
    const parts = baseDir ? baseDir.split("/") : []
    for (const raw of segments) {
        if (raw === "" || raw === ".") continue
        if (raw === "..") {
            parts.pop()
            continue
        }
        parts.push(raw.replace(/^\d+\./, ""))
    }
    parts.push(file)
    return `/docs/${parts.join("/")}${suffix}`
}

/**
 * Versioned asset URL, mirroring the Kestra in-app doc store's resourceUrl: the
 * "/docs" controller domain is prepended to the raw (root-absolute) ref, then
 * "/versions/{ver}.0". So "/docs/tutorial/x.png" -> {api}/docs/docs/tutorial/x.png
 * /versions/{ver}.0 (the doubled "docs"), while a bare "/autocompletion.gif" ->
 * {api}/docs/autocompletion.gif/versions/{ver}.0 (single "docs"). This is NOT
 * apiDocPath, which always doubles "docs" and so 500s on the root-asset form.
 */
export function versionedAssetUrl(
    apiUrl: string,
    version: string,
    src: string,
): string {
    return `${apiUrl}/docs${src}/versions/${version}.0`
}

export type SpecEdition = "oss" | "ee"

/** This site's route for a version's OpenAPI spec, proxied by [edition].yml.ts. */
export function versionedSpecHref(version: string, edition: SpecEdition): string {
    return `/api/openapi/${version}/${edition}.yml`
}

/**
 * The OpenAPI spec is a static asset of the live site, so an archived page would
 * otherwise document today's API. The docs indexing job uploads `public/` per
 * version alongside the doc assets, so each release's own spec is already served
 * at the versioned asset path. Undefined for anything but major.minor, so no
 * path can be spliced into the fetched URL.
 */
export function versionedSpecSourceUrl(
    apiUrl: string,
    version: string,
    edition: SpecEdition,
): string | undefined {
    if (!/^\d+\.\d+$/.test(version)) return undefined
    return versionedAssetUrl(apiUrl, version, edition === "ee" ? "/kestra-ee.yml" : "/kestra.yml")
}

/**
 * True for an in-content href that should be resolved against the versioned
 * docs tree: a relative path ("./x.md", "../y/z.md", "plugins/a.md"). Absolute
 * paths, anchors and anything with a scheme (http:, mailto:, data:) are left
 * alone.
 */
export function isRelativeDocHref(href: string): boolean {
    if (!href || href.startsWith("/") || href.startsWith("#")) return false
    return !/^[a-z][a-z0-9+.-]*:/i.test(href)
}

/**
 * The directory the page's markdown lives in, which relative links and asset refs resolve
 * against: itself for an index page, its parent for a leaf. Version home ("") -> "".
 */
export function docLinkBaseDir(path: string, children: DocChildren): string {
    const cleaned = path.replace(/^\/+|\/+$/g, "")
    if (!cleaned) return ""
    // Since 1.2 every page is its own directory's index.md, so one with no
    // child PAGES (only colocated screenshots) is still a directory.
    if (children[`docs/${cleaned}`]?.isIndex) return cleaned
    const prefix = `docs/${cleaned}/`
    if (Object.keys(children).some((k) => k.startsWith(prefix))) return cleaned
    const slash = cleaned.lastIndexOf("/")
    return slash === -1 ? "" : cleaned.slice(0, slash)
}

/**
 * Rewrite a relative in-content link to its versioned pretty URL. Old markdown
 * links to the SOURCE files ("../07.architecture/09.internal-storage.md"),
 * whose "NN." ordering prefixes and ".md" extension never appear in routes —
 * left verbatim, every such link 302s back to the version home. So: resolve
 * against the page's own directory, dropping ordering prefixes, ".md" and
 * "index" segments, and re-root under /docs/{version} (like the live site's
 * link handling, but keeping the reader inside the version).
 */
export function resolveVersionedDocLink(
    version: string,
    baseDir: string,
    href: string,
): string {
    const cut = href.search(/[?#]/)
    const path = cut === -1 ? href : href.slice(0, cut)
    const suffix = cut === -1 ? "" : href.slice(cut)
    const parts: string[] = baseDir ? baseDir.split("/") : []
    for (const raw of path.split("/")) {
        if (raw === "" || raw === ".") continue
        if (raw === "..") {
            parts.pop()
            continue
        }
        const seg = raw.replace(/^\d+\./, "").replace(/\.mdx?$/i, "")
        if (seg === "index") continue
        parts.push(seg)
    }
    const rel = parts.join("/")
    return (rel ? `/docs/${version}/${rel}` : `/docs/${version}`) + suffix
}

/**
 * Resolver for the relative links in a versioned page's `.md` body: page links
 * re-root under /docs/{version} exactly as the rendered page's do, colocated
 * assets map to their versioned API file. Absolute, so they hold wherever the
 * Markdown ends up.
 */
export function versionedDocLinkResolver(
    version: string,
    baseDir: string,
    apiUrl: string,
): (target: string) => string {
    return (target) => {
        const cut = target.search(/[?#]/)
        const path = cut === -1 ? target : target.slice(0, cut)
        const suffix = cut === -1 ? "" : target.slice(cut)
        if (!/\.mdx?$/i.test(path) && isRelativeAssetRef(path)) {
            return versionedAssetUrl(apiUrl, version, resolveRelativeAssetRef(baseDir, path)) + suffix
        }
        return `${KESTRA_SITE_ORIGIN}${resolveVersionedDocLink(version, baseDir, target)}`
    }
}

/**
 * Target URL when switching to `version` (empty string = latest) from
 * `pathname`, which may itself be a latest-docs path or already versioned
 * (`/docs/{otherVersion}/...`). Re-roots the bare sub-path under the new
 * version, e.g. ("1.3", "/docs/1.2/tutorial/inputs") -> "/docs/1.3/tutorial/inputs".
 */
export function switchVersionHref(version: string, pathname: string): string {
    const match = VERSIONED_DOCS_PATH.exec(pathname)
    const bare = match
        ? (match[2] ?? "").replace(/^\/+/, "")
        : pathname.replace(/^\/docs\/?/, "")
    // Only ever a same-origin "/docs/..." path, never a scheme (e.g. "javascript:")
    // even from a tampered `version` value, since it must match "1.2"-style versions.
    if (!version || !/^\d+\.\d+$/.test(version)) return bare ? `/docs/${bare}` : "/docs"
    return bare ? `/docs/${version}/${bare}` : `/docs/${version}`
}

/**
 * switchVersionHref, plus a reachability probe when switching to Latest:
 * versioned targets are soft-handled by the middleware (missing page → 302 to
 * the version home), but a Latest target hits static routing and hard-404s
 * whenever the page was removed — precisely the likeliest divergence when
 * coming from an old version. (Renamed pages redirect and probe fine.) Only a
 * confirmed 404 falls back to the docs home; any other status or a probe
 * error still attempts the direct navigation, mirroring the middleware's
 * 404-vs-transient split.
 */
/**
 * Whether a click on the banner's "View latest" CTA should be intercepted for
 * the HEAD probe below. Modified clicks (new tab, new window, save, middle
 * button) must keep the browser's own behaviour.
 */
export function shouldInterceptCtaClick(event: {
    button: number
    metaKey: boolean
    ctrlKey: boolean
    shiftKey: boolean
    altKey: boolean
}): boolean {
    return (
        event.button === 0 &&
        !event.metaKey &&
        !event.ctrlKey &&
        !event.shiftKey &&
        !event.altKey
    )
}

export async function resolveVersionSwitchHref(
    version: string,
    pathname: string,
    fetcher: typeof fetch = fetch,
): Promise<string> {
    const target = switchVersionHref(version, pathname)
    if (/^\/docs\/\d+\.\d+(\/|$)/.test(target) || target === "/docs") return target
    try {
        // Bounded: an unbounded hung probe would leave the select switched
        // while the page never navigates.
        const res = await fetcher(target, {
            method: "HEAD",
            signal: AbortSignal.timeout(1500),
        })
        if (res.status === 404) return "/docs"
    } catch {
        // fall through to the direct attempt
    }
    return target
}

export interface VersionOption {
    /** version label, or "" for Latest — the <option> value */
    version: string
    /** "Latest (X)" or "1.3" */
    label: string
    selected: boolean
}

/** MAJOR.MINOR the path is pinned to, or undefined on the latest docs and anywhere else on the site. */
export function docsVersionFromPath(pathname: string): string | undefined {
    return VERSIONED_DOCS_PATH.exec(pathname)?.[1] ?? undefined
}

/**
 * What the search modal should query from a given page, and which version its
 * docs hits must be prefixed with. Search is always scoped to one indexed
 * version — the one being read — so results describe the docs in front of the
 * reader. `hrefVersion` is unset when that version is what /docs itself serves,
 * since those hits are already live URLs; only a demoted or archived version
 * needs the segment back, as the index stores paths without it.
 */
export function searchScope(
    pathname: string,
    docsLatest: string | undefined,
): { version: string | undefined; hrefVersion: string | undefined } {
    const version = docsVersionFromPath(pathname) ?? docsLatest
    return {
        version,
        hrefVersion: version && version !== docsLatest ? version : undefined,
    }
}

/**
 * Where a search hit points. The index stores docs paths without their version
 * segment, so a hit from an archived version needs it put back; everything else
 * (blogs, plugins, blueprints, and docs hits from the version /docs serves) is
 * already a live URL.
 */
export function searchResultHref(
    result: { url: string; type?: string },
    hrefVersion: string | undefined,
): string {
    if (hrefVersion && result.type === "DOCS") {
        return docChildHref(hrefVersion, result.url)
    }
    return `/${result.url}`
}

/** Options for the version <select>: Latest, then each other known version (latest's own label excluded — already folded into Latest). */
export function versionSelectOptions(
    latest: string | undefined,
    known: string[],
    current: string | null,
): VersionOption[] {
    const options: VersionOption[] = [
        {
            version: "",
            label: latest ? `Latest (${latest})` : "Latest",
            selected: !current || current === latest,
        },
    ]
    for (const v of known) {
        if (v === latest || !isAtMostLatest(v, latest)) continue
        options.push({ version: v, label: v, selected: v === current })
    }
    return options
}

const FRONTMATTER_BLOCK_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/

/**
 * Extract a frontmatter field via /^key: value$/m, unwrapping YAML quotes.
 * Matches only within the leading frontmatter block, not the whole document —
 * flow YAML samples in the body routinely have their own column-0 `key:`
 * lines (e.g. `description:` on a flow) that would otherwise be picked up.
 */
export function frontmatterField(markdown: string, key: string): string | undefined {
    const block = FRONTMATTER_BLOCK_RE.exec(markdown)?.[1] ?? ""
    const raw = new RegExp(`^${key}: (.*)$`, "m").exec(block)?.[1]?.trim()
    // A block scalar indicator (`description: >`) carries no value on its line.
    if (raw === undefined || /^[>|][-+0-9]{0,2}$/.test(raw)) return undefined
    return raw.replace(/^(['"])(.*)\1$/, "$2")
}

/** Strip a leading ---...--- frontmatter block, returning the body only. */
export function stripFrontmatter(markdown: string): string {
    return markdown.replace(FRONTMATTER_BLOCK_RE, "")
}

export interface HomePageButton {
    label: string
    href: string
}

// ---------------------------------------------------------------------------
// Documentation navigation tree (the versioned page's left sidebar).
//
// The /docs/docs/versions/{ver}.0/children endpoint returns a FLAT map keyed by
// full path ("docs", "docs/getting-started", "docs/getting-started/quickstart"),
// already sorted in navigation order. We rebuild the hierarchy from the path
// segments. This is the RAW path hierarchy — unlike the latest-docs sidebar,
// which groups pages into a handful of curated, hardcoded sections.
// ---------------------------------------------------------------------------
export interface DocChildMeta {
    title: string
    // Pages flagged hideSidebar (brand-assets, why-kestra) are omitted from the
    // tree, mirroring the latest-docs sidebar (RecursiveNavSidebar.vue).
    hideSidebar?: boolean
    /** keeps the page in the sidebar but collapses its subtree (how-to-guides renders its own card grid instead) */
    hideSubMenus?: boolean
    /** short markdown-flavored summary, feeds the ChildCard grids */
    description?: string
    /** root-absolute icon ref ("/docs/icons/x.svg"), versioned like any asset */
    icon?: string
    /** short label for the sidebar/breadcrumb, mirroring the latest docs' frontmatter field */
    sidebarTitle?: string
    /** true for a directory's own index page */
    isIndex?: boolean
    /** how-to-guide difficulty, feeds GuidesChildCard's stage filter */
    stage?: string
    /** how-to-guide categories, feeds GuidesChildCard's topic filter */
    topics?: string[]
}
/** Flat children-endpoint payload, keyed by full path ("docs", "docs/x", ...). */
export type DocChildren = Record<string, DocChildMeta>

/** One curated sidebar section as published per version in docs/_sections.json. */
export interface DocSection {
    title: string
    /** page titles, in sidebar order */
    pages: string[]
}

/** Data the versionedDocs middleware hands off to the `docs-versioned` SSR page via `Astro.locals`. */
export interface VersionedDocLocals {
    version: string
    path: string
    markdown: string
    children: DocChildren
}

export interface DocTreeNode {
    /** full key, e.g. "docs/getting-started" */
    path: string
    title: string
    children: DocTreeNode[]
}

const humanizeSegment = (key: string): string =>
    (key.split("/").pop() ?? key)
        .replace(/[-_]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())

// Rebuild the nav tree from the flat map. Parents are created lazily (a
// placeholder gets its real title once its own key is processed) because the
// endpoint sometimes lists a child before its parent. Drops hideSidebar subtrees.
export function buildDocTree(children: DocChildren): DocTreeNode[] {
    const hidden = Object.entries(children)
        .filter(([, meta]) => meta?.hideSidebar)
        .map(([key]) => key)
    const isHidden = (key: string): boolean =>
        hidden.some((h) => key === h || key.startsWith(`${h}/`))
    const nodes = new Map<string, DocTreeNode>()
    const roots: DocTreeNode[] = []
    const getOrCreate = (key: string): DocTreeNode => {
        let node = nodes.get(key)
        if (!node) {
            node = { path: key, title: humanizeSegment(key), children: [] }
            nodes.set(key, node)
        }
        return node
    }
    for (const [key, meta] of Object.entries(children)) {
        if (isHidden(key)) continue
        const node = getOrCreate(key)
        // Prefer the short sidebarTitle (matches the curated section map's
        // titles and avoids wrapping long SEO titles), falling back to title
        // on older versions that don't return sidebarTitle at all.
        const label = meta?.sidebarTitle ?? meta?.title
        if (label) node.title = label
        const slash = key.lastIndexOf("/")
        if (slash === -1) {
            roots.push(node)
        } else {
            getOrCreate(key.slice(0, slash)).children.push(node)
        }
    }
    return roots
}

/**
 * Direct (one-segment-deeper) children of a node in the flat map, in nav
 * order, skipping hideSidebar pages — the data behind the ChildCard grids.
 */
export function directDocChildren(
    children: DocChildren,
    parentKey: string,
): { key: string; meta: DocChildMeta }[] {
    const prefix = `${parentKey}/`
    return Object.entries(children)
        .filter(
            ([key, meta]) =>
                key.startsWith(prefix) &&
                !key.slice(prefix.length).includes("/") &&
                !meta?.hideSidebar,
        )
        .map(([key, meta]) => ({ key, meta }))
}

/**
 * Children descriptions are markdown-flavored ("Follow the [Quickstart
 * Guide](./01.quickstart.md)…"); cards want plain text, so unwrap links and
 * strip inline markers.
 */
export function plainDocText(md: string): string {
    return md
        .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/[`*_]/g, "")
        .trim()
}

/** Versioned URL for a children key. "docs" -> /docs/{v}; "docs/x" -> /docs/{v}/x. */
export function docChildHref(version: string, key: string): string {
    const rel = key.replace(/^docs(?:\/|$)/, "")
    return rel ? `/docs/${version}/${rel}` : `/docs/${version}`
}

/** The children map key a card/ToC component is pointed at, defaulting to the page's own. */
export function childCardTargetKey(props: Record<string, unknown>, pageKey: string): string {
    // The MDC parser kebab-cases camelCase attribute names, so a 0.19-era
    // `{pageUrl="..."}` directive lands as `page-url`, not `pageUrl` — check
    // both so the intended directory is honored.
    const target = props.pageUrl ?? props["page-url"] ?? props.directory
    if (typeof target !== "string") return pageKey
    return `docs/${target.replace(/^\/?docs\/?/, "").replace(/\/+$/, "")}`.replace(/\/$/, "")
}

export function versionedChildCardLinks(
    version: string,
    children: DocChildren,
    parentKey: string,
): DocLink[] {
    return directDocChildren(children, parentKey).map(({ key, meta }) => ({
        title: meta.sidebarTitle ?? meta.title ?? key.split("/").pop() ?? key,
        url: `${KESTRA_SITE_ORIGIN}${docChildHref(version, key)}`,
        description: meta.description ? plainDocText(meta.description) : undefined,
    }))
}

/**
 * Old markdown's absolute links ("/docs/getting-started/quickstart") point at
 * the LATEST docs, silently ejecting the reader from the version they chose.
 * Re-root them under /docs/{version} when the children map confirms the page
 * exists in this version; otherwise (page since added, or the map failed to
 * load) leave them on latest, which at least resolves.
 */
export function repointAbsoluteDocHref(
    href: string,
    ctx: { version: string; children: DocChildren },
): string {
    const cut = href.search(/[?#]/)
    const path = cut === -1 ? href : href.slice(0, cut)
    const suffix = cut === -1 ? "" : href.slice(cut)
    const rel = path.replace(/^\/docs\/?/, "").replace(/\/+$/, "")
    if (/^\d+\.\d+(\/|$)/.test(rel)) return href // already versioned
    if (!rel) return ctx.children.docs ? `/docs/${ctx.version}${suffix}` : href
    if (!ctx.children[`docs/${rel}`]) return href
    return `/docs/${ctx.version}/${rel}${suffix}`
}

function boundJson(value: unknown): unknown {
    if (typeof value !== "string") return undefined
    try {
        return JSON.parse(value)
    } catch {
        return undefined
    }
}

export function versionedDocComponents(
    version: string,
    children: DocChildren,
    pageKey: string,
    today: string,
): ComponentRenderers {
    const absolute = (href: string) =>
        href.startsWith("/") ? new URL(href, KESTRA_SITE_ORIGIN).href : href
    const resolveHref = (href: string) =>
        absolute(href.startsWith("/docs") ? repointAbsoluteDocHref(href, { version, children }) : href)
    const cards = (props: ComponentProps) =>
        linkListMarkdown(
            versionedChildCardLinks(version, children, childCardTargetKey(props, pageKey)),
            typeof props.title === "string" ? props.title : undefined,
        )
    const tocLink = ({ key, meta }: { key: string; meta: DocChildMeta }): DocLink => ({
        title: meta.sidebarTitle ?? meta.title ?? key.split("/").pop() ?? key,
        url: `${KESTRA_SITE_ORIGIN}${docChildHref(version, key)}`,
    })
    return {
        ...staticDocComponents(resolveHref, today),
        HomePageButtons: ({ ":buttons": bound, buttons, ...rest }) =>
            linkListMarkdown(
                buttonLinks({ ...rest, buttons: buttons ?? boundJson(bound) }, resolveHref),
            ),
        HomePageHeader: (props) => (typeof props.title === "string" ? `## ${props.title}\n` : ""),
        ChildCard: cards,
        BigChildCards: cards,
        GuidesChildCard: () => linkListMarkdown(versionedChildCardLinks(version, children, pageKey)),
        ChildTableOfContents: (props) => {
            const nested = props.max === undefined || Number(props.max) > 0
            return linkListMarkdown(
                directDocChildren(children, childCardTargetKey(props, pageKey)).map((item) => {
                    const grandchildren = nested ? directDocChildren(children, item.key) : []
                    const shown =
                        grandchildren.length > 1 ||
                        (grandchildren.length === 1 && grandchildren[0].key !== item.key)
                    return { ...tocLink(item), children: shown ? grandchildren.map(tocLink) : [] }
                }),
            )
        },
        PluginCount: () => "hundreds of",
        WhatsNew: () => "",
        ApiDoc: () => apiReferenceMarkdown(absolute(versionedSpecHref(version, "oss"))),
        ApiDocEE: () => apiReferenceMarkdown(absolute(versionedSpecHref(version, "ee"))),
        ApiDocee: () => apiReferenceMarkdown(absolute(versionedSpecHref(version, "ee"))),
    }
}

/** The children key for the page currently being viewed (path after the version). */
export function currentDocKey(path: string): string {
    const cleaned = path.replace(/^\/+|\/+$/g, "")
    return cleaned ? `docs/${cleaned}` : "docs"
}
