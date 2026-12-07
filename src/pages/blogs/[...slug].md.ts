import type { APIRoute } from "astro"
import { getCollection } from "astro:content"
import { rewriteEmbeds } from "~/utils/docMarkdown"
import { entryCacheKey } from "~/utils/incrementalCacheKey"
import {
    fetchTotalPluginsCount,
    pluginCountScope,
    replaceTotalPluginsPlaceholder,
} from "~/utils/plugins/pluginCount"

export async function getStaticPaths() {
    const blogsPages = await getCollection("blogs")
    const totalPlugins = await fetchTotalPluginsCount()
    return blogsPages.map((post) => ({
        params: { slug: post.id },
        props: {
            title: post.data.title,
            source: rewriteEmbeds(replaceTotalPluginsPlaceholder(post.body ?? "", totalPlugins)),
        },
        cacheKey: entryCacheKey(post, ...pluginCountScope(totalPlugins, post.body)),
    }))
}

/**
 * respond with the raw markdown content of the blog post.
 * to be used by AI or other tools that want to consume the markdown content directly.
 */
export const GET: APIRoute = ({ props }) => {
    return new Response(`# ${props.title}\n\n${props.source}`, {
        status: 200,
        headers: {
            "Content-Type": "text/markdown; charset=utf-8",
        },
    })
}
