import type { APIRoute } from "astro"
import {
    collectionContentDigest,
    entryCacheKey,
} from "~/utils/incrementalCacheKey"
import { getReportPages, pageSlug } from "~/utils/stateOfOrchestration"
import { chapterMarkdown } from "~/utils/stateOfOrchestrationMarkdown"

export async function getStaticPaths() {
    const pages = await getReportPages()
    const scope = collectionContentDigest(pages)
    return pages.map((page) => ({
        params: { chapter: pageSlug(page) },
        props: { markdown: chapterMarkdown(page) },
        cacheKey: entryCacheKey(page, scope),
    }))
}

export const GET: APIRoute = ({ props }) =>
    new Response(props.markdown, {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
