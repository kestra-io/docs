export const prerender = false

import type { APIRoute } from "astro"
import { API_URL } from "astro:env/client"

type ApiResult = {
    url: string
    type: string
    title: string
    highlights?: string[]
}

const SITE = "https://kestra.io"
const LIMIT = 20

const markdown = (body: string, status = 200, headers: HeadersInit = {}) =>
    new Response(body, {
        status,
        headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Accept-Query": "text/markdown",
            ...headers,
        },
    })

const snippet = (highlights: string[] = []) =>
    highlights
        .find((text) => text.includes("<mark>") && !text.startsWith("---"))
        ?.replace(/<[^>]*>/g, "")
        .replace(/\s+/g, " ")
        .trim()

export const GET: APIRoute = async ({ url }) => {
    const query = url.searchParams.get("q")?.trim()
    if (!query) {
        return markdown("# Missing query\n\nPass a search query as `?q={query}`.", 400)
    }

    let found: { results?: ApiResult[] }
    try {
        const response = await fetch(`${API_URL}/search?${new URLSearchParams({ q: query })}`)
        if (!response.ok) throw new Error(String(response.status))
        found = await response.json()
    } catch {
        return markdown("# Search unavailable\n\nTry again shortly.", 503, { "Retry-After": "30" })
    }

    const results = (found.results ?? []).slice(0, LIMIT)
    const items = results.map(({ url: path, type, title, highlights }) => {
        const text = snippet(highlights)
        return `- [${title}](${SITE}/${path}) (${type.toLowerCase()})${text ? `\n  ${text}` : ""}`
    })

    return markdown(
        `# Search results for: "${query}"\n\n${items.join("\n") || "No results."}\n`,
        200,
        { "Cache-Control": "public, max-age=300" },
    )
}
