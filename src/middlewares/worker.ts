import { handle } from '@astrojs/cloudflare/handler';
import { buildContentSecurityPolicy } from "./contentSecurityPolicy";
import { defineCFMiddleware, type CFMiddleware } from './worker.types';
import { proxyTracking } from "../utils/trackingProxy";
import { withConsentRegion } from "./consentRegion";
import { previewAuth } from "./previewAuth";
import { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, PREVIEW_AUTH_SECRET } from "astro:env/server";
import { VERSIONED_DOCS_PATH } from "../utils/versionedDocs";
import {
    isNegotiatedPath,
    markdownTwinPath,
    markdownTwinResponse,
    prefersMarkdown,
    withVaryAccept,
} from "./markdownNegotiation";
import { isStaticAssetPath } from "./staticAssets";

const setupContentSecurityPolicyHeaders = defineCFMiddleware(async (url, next) => {
    // disable for tracking
    if (url.pathname.startsWith("/t/")) {
        return next()
    }

    const nextResponse = await next()
    const response = new Response(nextResponse.body, nextResponse)

    const isInsecureOrigin = url.protocol === "http:"
    const contentSecurityPolicy = buildContentSecurityPolicy(url)

    response.headers.set(
        "x-frame-options",
        isInsecureOrigin ? "SAMEORIGIN" : "DENY",
    )
    response.headers.set("x-content-type-options", "nosniff")
    response.headers.set("x-download-options", "nosniff")
    response.headers.set(
        "access-control-allow-origin",
        url.protocol + "//" + url.host,
    )
    response.headers.set("cross-origin-opener-policy", "same-origin")
    response.headers.set("cross-origin-resource-policy", "same-origin")
    response.headers.set(
        "permissions-policy",
        "camera=(), display-capture=(), fullscreen=(*), geolocation=(), microphone=()",
    )
    response.headers.set("referrer-policy", "strict-origin-when-cross-origin")
    response.headers.set("x-permitted-cross-domain-policies", "none")
    response.headers.set("content-security-policy", contentSecurityPolicy)

    // HSTS is ignored over http anyway, so do not claim it there.
    if (!isInsecureOrigin) {
        response.headers.set("strict-transport-security", "max-age=31536000")
    }

    return response
})

const noIndex = defineCFMiddleware(async (url, next) => {
    // disable for tracking
    if (url.pathname.startsWith("/t/")) {
        return next()
    }

    // Check if the request is coming from the .workers.dev domain or others
    if (url.host !== "kestra.io") {
        const nextResponse = await next()
        const response = new Response(nextResponse.body, nextResponse)

        response.headers.set("X-Robots-Tag", "noindex, nofollow")

        return response
    }

    return next()
})


// Force HTML documents to always revalidate. Content-hashed assets
// (/_astro/* via public/_headers, /icons/* via the icon endpoint) are cached
// "forever" with `immutable`, so the only thing that must stay fresh is the
// HTML that references them. Without this, an edge/browser-cached page keeps
// pointing at /_astro/*.js|css filenames from a previous deploy — those hashes
// no longer exist post-deploy and 404 (~5k/week in Cloudflare logs), breaking
// JS for users on stale pages and wasting bot crawl budget. `max-age=0,
// must-revalidate` lets caches store the page but revalidate every time (cheap
// 304s when unchanged), guaranteeing the referenced asset hashes are current.
// Only text/html responses are touched, so JSON/feed/SVG endpoints keep their
// own Cache-Control.
const setupHtmlCacheControl = defineCFMiddleware(async (url, next) => {
    // disable for tracking
    if (url.pathname.startsWith("/t/")) {
        return next()
    }

    const nextResponse = await next()

    const contentType = nextResponse.headers.get("content-type") || ""
    if (!contentType.includes("text/html")) {
        return nextResponse
    }

    const response = new Response(nextResponse.body, nextResponse)
    response.headers.set("cache-control", "public, max-age=0, must-revalidate")

    return response
})


// RFC 8288 Link headers on the homepage so agents can find the machine-readable resources.
const AGENT_DISCOVERY_LINKS = [
    '</.well-known/api-catalog>; rel="api-catalog"',
    '</docs/api-reference>; rel="service-doc"',
    '</llms.txt>; rel="describedby"; type="text/plain"',
].join(", ")

const setupAgentDiscoveryLinks = defineCFMiddleware(async (url, next) => {
    const nextResponse = await next()
    if (url.pathname !== "/") {
        return nextResponse
    }

    const response = new Response(nextResponse.body, nextResponse)
    response.headers.append("link", AGENT_DISCOVERY_LINKS)

    return response
})

// `withConsentRegion` is intentionally absent from this chain — it must run
// outside the edge-cache boundary, so it wraps each returned response below
// instead. It also re-sets the `Cache-Control` that `setupHtmlCacheControl`
// just wrote: `max-age=0, must-revalidate` is preserved (that's what #5196
// needs), but `public` becomes `private` because the body it returns carries a
// per-visitor region attribute.
const middlewares: CFMiddleware[] = [setupContentSecurityPolicyHeaders, noIndex, setupHtmlCacheControl, setupAgentDiscoveryLinks]

// TTL (seconds) for edge-cached SSR HTML. Kept in sync with the 1h upstream
// API cache in src/utils/fetch.ts so a page's HTML and its data expire
// together. Once s-maxage lapses the next request is a cache miss and re-renders.
// `stale-while-revalidate` is advisory for browsers and any downstream shared
// cache (the Workers Cache API does not revalidate in the background itself).
const EDGE_CACHE_TTL = 60 * 60
const EDGE_CACHE_SWR = 60 * 60 * 24
const EDGE_CACHE_JSON_BROWSER_TTL = 60 * 5

// The plugin & blueprint templates declare `prerender = false`, so every hit
// re-runs a full Astro render inside the Worker (high TTFB — see issue #5158).
// Their HTML is public and request-independent (any content that varies —
// `?version=` on plugins, `?q=` on pattern pages — is part of the URL and
// therefore part of the cache key), so it is safe to serve from Cloudflare's
// edge cache. The search popup's plugin and blueprint indexes are built from
// the same API data, and would otherwise re-read it on every popup open. Other
// `prerender = false` routes (/api/*, /t/*, careers apply, cloud-early-access,
// hubspot-submit, …) are intentionally excluded.
function isEdgeCacheablePage(url: URL): boolean {
    const path = url.pathname
    return (
        path === "/api/plugins-search" ||
        path === "/api/blueprints-search" ||
        path === "/plugins" ||
        path.startsWith("/plugins/") ||
        path === "/blueprints" ||
        path.startsWith("/blueprints/") ||
        // Versioned docs, SSR-rendered from per-release markdown fetched at
        // request time — the MDC parse + Shiki pass make every miss expensive.
        // Their .md variants bypass this cache via the extension short-circuit
        // below; that's fine, they're a cheap fetch + string reshape, no rendering.
        VERSIONED_DOCS_PATH.test(path)
    )
}

// Analytics/campaign query params never change the rendered HTML. Stripping
// them (and sorting the rest) from the cache key keeps campaign traffic from
// fragmenting the cache into per-visitor misses.
const TRACKING_PARAMS = new Set([
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "utm_id",
    "gclid",
    "gbraid",
    "wbraid",
    "fbclid",
    "msclkid",
    "mc_cid",
    "mc_eid",
    "ref",
    "ref_src",
    "yclid",
    "twclid",
    "igshid",
    "_hsenc",
    "_hsmi",
    // emailing personalisation token, read in src/scripts/cookieconsent.ts
    "ke",
])

// `caches.default` is a Cloudflare Workers runtime extension that is absent
// from the ambient DOM `CacheStorage` type, so we narrow it explicitly (the
// runtime values here are DOM `Request`/`Response`).
interface EdgeCache {
    match(request: Request): Promise<Response | undefined>
    put(request: Request, response: Response): Promise<void>
}

function edgeCache(): EdgeCache {
    return (caches as unknown as { default: EdgeCache }).default
}

function edgeCacheKey(url: URL): Request {
    const keyUrl = new URL(url.toString())
    for (const param of [...keyUrl.searchParams.keys()]) {
        if (TRACKING_PARAMS.has(param.toLowerCase())) {
            keyUrl.searchParams.delete(param)
        }
    }
    keyUrl.searchParams.sort()
    return new Request(keyUrl.toString(), { method: "GET" })
}

export default {
    async fetch(
        request: Parameters<typeof handle>[0],
        env: Parameters<typeof handle>[1],
        ctx: Parameters<typeof handle>[2],
    ) {
        const url = new URL(request.url)

        // First, so nothing on a workers.dev host (tracking proxy, static
        // assets, redirects) is reachable without a kestra.io Google sign-in.
        // First, so nothing on a workers.dev host (tracking proxy, static
        // assets, redirects) is reachable without a kestra.io Google sign-in.
        const denied = await previewAuth(request as unknown as Request, {
            clientId: GOOGLE_CLIENT_ID,
            clientSecret: GOOGLE_CLIENT_SECRET,
            secret: PREVIEW_AUTH_SECRET,
        })
        if (denied) {
            return denied
        }

        // Proxy PostHog analytics directly, before Astro can apply
        // `trailingSlash: "never"`. posthog-js posts to /t/i/v0/e/ with a
        // trailing slash; letting Astro 301 it strips the slash with a redirect
        // that has no CORS header, which breaks every cross-origin instance.
        // Must also run before the static-asset check below (/t/static/* paths
        // have file extensions).
        if (url.pathname.startsWith("/t/")) {
            return proxyTracking(request)
        }

        // Enforce no-trailing-slash canonical URLs site-wide (SEO consolidation).
        // Cloudflare's `html_handling: drop-trailing-slash` is bypassed by
        // `run_worker_first: true` (see PR #4547), so the worker must do the
        // 301 itself. `/t/` is excluded because its trailing slash is part of
        // the tracking payload forwarded to /login?next=...
        if (
            url.pathname.length > 1 &&
            url.pathname.endsWith("/") &&
            !url.pathname.startsWith("/t/")
        ) {
            url.pathname = url.pathname.replace(/\/+$/, "")
            return Response.redirect(url.toString(), 301)
        }

        // Agents asking for Markdown get the page's authored `.md` twin
        // (see ./markdownNegotiation). Runs before the static-file shortcut,
        // since a version home such as /docs/1.3 looks like a file name, and
        // before the edge-cache lookup, so a cached HTML page is never served
        // to them and the twin is never stored under the HTML page's key.
        const twinPath =
            (request.method === "GET" || request.method === "HEAD") &&
            prefersMarkdown(request.headers.get("accept"))
                ? markdownTwinPath(url.pathname)
                : null
        if (twinPath) {
            const twinUrl = new URL(url.toString())
            twinUrl.pathname = twinPath
            const twin = await handle(
                new Request(
                    twinUrl.toString(),
                    request as unknown as Request,
                ) as unknown as Parameters<typeof handle>[0],
                env,
                ctx,
            )
            const contentType = twin.headers.get("content-type") || ""
            if (twin.status === 200 && !contentType.includes("text/html")) {
                return markdownTwinResponse(twin, twinPath)
            }
            // No twin for this page: fall through to the HTML response.
        }

        // Pages with a Markdown twin answer differently depending on Accept,
        // so their HTML says so too (shared caches must not reuse it for an
        // agent). Added after the edge-cache write: the stored copy stays as is.
        const varyIfNegotiated = (response: Response) =>
            isNegotiatedPath(url.pathname) ? withVaryAccept(response) : response

        // Serve static assets directly without middleware overhead. Matched on
        // a known-extension allowlist: plugin element pages and release pages
        // end in something that looks like an extension (`…flow.subflow`,
        // `…/v1.3.39`) but are SSR/HTML pages that need the headers and the
        // edge cache below.
        if (isStaticAssetPath(url.pathname)) {
            return varyIfNegotiated(await handle(request, env, ctx))
        }

        // Edge-cache the rendered HTML of the SSR plugin & blueprint pages.
        // Because `run_worker_first: true` routes every request through this
        // Worker, Cloudflare's CDN never caches the generated HTML on its own;
        // we do it explicitly via the Cache API so each page is rendered at
        // most once per TTL (and the CSP is rebuilt at most once per TTL too).
        const canEdgeCache =
            request.method === "GET" &&
            url.host === "kestra.io" &&
            isEdgeCacheablePage(url)
        const cacheKey = canEdgeCache ? edgeCacheKey(url) : undefined

        if (cacheKey) {
            const hit = await edgeCache().match(cacheKey)
            if (hit) {
                // A hit short-circuits the middleware chain, so the region has
                // to be injected here too — the cached body carries none.
                return varyIfNegotiated(withConsentRegion(hit, request))
            }
        }

        let response: Response | undefined = undefined
        function next() {
            if (response) {
                return Promise.resolve(response)
            }
            return handle(request, env, ctx)
        }

        for (const middleware of middlewares) {
            response = await middleware(new URL(request.url), next, request)
        }

        const finalResponse = await next()

        if (cacheKey && finalResponse.status === 200) {
            const response = new Response(finalResponse.body, finalResponse)
            const browserTtl = finalResponse.headers
                .get("content-type")
                ?.includes("application/json")
                ? `max-age=${EDGE_CACHE_JSON_BROWSER_TTL}, `
                : ""
            response.headers.set(
                "Cache-Control",
                `public, ${browserTtl}s-maxage=${EDGE_CACHE_TTL}, stale-while-revalidate=${EDGE_CACHE_SWR}`,
            )

            // Cloudflare's Cache API rejects `put()` on any response carrying a
            // `Set-Cookie` header. Because the write runs inside
            // `ctx.waitUntil`, that rejection would be swallowed — silently
            // disabling the cache and re-rendering on every request. These
            // routes are public and request-independent (no server-set cookies
            // today), but strip `Set-Cookie` from the stored copy so a future
            // cookie can never quietly break caching, and guard the write so a
            // failed `put()` degrades to "not cached" instead of an unhandled
            // rejection.
            //
            // Cloned *before* `withConsentRegion` below so the stored copy stays
            // region-agnostic and keeps its `s-maxage`; each later visitor gets
            // their own region injected on the hit path above.
            const toStore = response.clone()
            toStore.headers.delete("Set-Cookie")
            ctx.waitUntil(
                edgeCache()
                    .put(cacheKey, toStore)
                    .catch((error) => {
                        console.error(
                            `Edge cache put failed for ${cacheKey.url}: ${error}`,
                        )
                    }),
            )

            return varyIfNegotiated(withConsentRegion(response, request))
        }

        return varyIfNegotiated(withConsentRegion(finalResponse, request))
    },
}