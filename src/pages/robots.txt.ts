export const prerender = false

import type { APIRoute } from "astro"
import * as envField from "astro:env/server"

export const GET: APIRoute = async () => {
const disabled = import.meta.env.DEV || envField.PREVIEW
    const result = `# indexing ${disabled ? "disabled" : "enabled"}

User-agent: *
Disallow: ${disabled ? "*" : "/slack"}
${disabled ? "" : `Disallow: /t/
Disallow: /flags/
# Block faceted /blueprints/search navigation (crawler trap: combinatorial
# ?tags=/?tools=/?page=/?size=/?sort= permutations, incl. the old ?clid= bug).
# Old /blueprints?… URLs 301 to /blueprints/search?…, so keep them blocked too.
# The clean /blueprints overview, /blueprints/search listing and
# /blueprints/<slug> detail pages have no query string, so they stay
# crawlable and indexable.
Disallow: /blueprints?*
Disallow: /blueprints/search?*
Disallow: /*?tags=
# Page fragments the search popup fetches for its previews.
Disallow: /docs-preview/
Disallow: /blogs-preview/
# Build assets — CSS, JS, fonts accessible for robots rendering
Allow: /_astro/
Disallow: /_nuxt/
Disallow: /__nuxt_content/
# Cloudflare image optimization (keep indexable)
Allow: /cdn-cgi/image/
Disallow: /cdn-cgi/
# Block tracking parameters
Disallow: /*?q=
Disallow: /*?search=
Disallow: /*?ref=
Disallow: /*?utm_
Disallow: /*?clid=
Disallow: /*&clid=
Disallow: /*?__hs
Disallow: /*&__hs
`}${disabled ? "" : "Sitemap: https://kestra.io/sitemap/index.xml"}`

    return new Response(result, {
        headers: {
            "Content-Type": "text/plain; charset=utf-8",
        },
    })
}