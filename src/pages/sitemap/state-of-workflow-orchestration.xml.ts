import type { APIRoute } from "astro"
import { sitemapResponse, formatLastMod, gitLastModified } from "~/utils/sitemap.ts"
import { getReportPages, pagePath } from "~/utils/stateOfOrchestration"

export const GET: APIRoute = async () => {
    const pages = await getReportPages()

    const urls = pages.map((page) => ({
        loc: `https://kestra.io${pagePath(page)}`,
        lastmod: formatLastMod(gitLastModified(page.filePath ?? "")),
    }))

    return sitemapResponse(urls)
}
