import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { renderDocBody } from "~/utils/docMarkdown"
import { loadLatestDocComponents } from "~/utils/latestDocComponents"
import { docSourceFile, latestDocLinkResolver } from "~/utils/latestDocLinks"
import { resolveDocsPagePath, resolvePageUrl } from "~/utils/markdown-actions"

export const prerender = true

export const GET: APIRoute = async () => {
    const docs = await getCollection("docs")

    const sorted = docs.sort((a, b) => a.id.localeCompare(b.id))

    const header = `# Kestra Complete Documentation

> Full content snapshot of all Kestra documentation pages. For the curated index, see /llms.txt.
> Append .md to any kestra.io/docs/* URL to retrieve that page as plain Markdown.

Total pages: ${sorted.length}

---

`

    const sections = await Promise.all(
        sorted.map(async (doc) => {
            const pagePath = resolveDocsPagePath(doc.id)
            const url = resolvePageUrl(pagePath)
            const title = doc.data.title
            const description = doc.data.description ? `\n> ${doc.data.description}\n` : ""
            const resolveLink = doc.filePath
                ? latestDocLinkResolver(url, docSourceFile(doc.filePath))
                : undefined
            const components = await loadLatestDocComponents(doc.body, pagePath)
            const body = renderDocBody(doc.body ?? "", resolveLink, components)
            return `# ${title}\n\nURL: ${url}\n${description}\n${body}\n\n---\n`
        }),
    )

    return new Response(header + sections.join("\n"), {
        status: 200,
        headers: {
            "Content-Type": "text/plain; charset=utf-8",
            "Cache-Control": "public, max-age=3600",
        },
    })
}
