import type { APIRoute } from "astro"
import { getReportPages } from "~/utils/stateOfOrchestration"
import { reportMarkdown } from "~/utils/stateOfOrchestrationMarkdown"

export const GET: APIRoute = async () =>
    new Response(reportMarkdown(await getReportPages()), {
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
