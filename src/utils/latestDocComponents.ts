import { getCollection } from "astro:content"
import { latestDocComponents, LATEST_DOC_COMPONENTS } from "~/utils/docChildCards"
import { usedComponents, type ComponentRenderers } from "~/utils/docMarkdown"
import { getNavigationTree } from "~/utils/getNavigationTree"
import { fetchTotalPluginsCount } from "~/utils/plugins/pluginCount"

const DOCS_BACKED = ["ChildCard", "ChildTableOfContents", "GuidesChildCard"]

export const today = (): string => new Date().toISOString().slice(0, 10)

export async function loadLatestDocComponents(
    source: string | undefined,
    pagePath: string,
): Promise<ComponentRenderers> {
    const used = usedComponents(source, LATEST_DOC_COMPONENTS)
    const docs = used.some((name) => DOCS_BACKED.includes(name))
        ? await getCollection("docs")
        : undefined
    return latestDocComponents({
        pagePath,
        today: today(),
        docs,
        navTree:
            docs && used.includes("ChildTableOfContents") ? getNavigationTree([...docs]) : undefined,
        posts: used.includes("WhatsNew")
            ? await getCollection("blogs", ({ data }) => !data.lang)
            : undefined,
        pluginCount: used.includes("PluginCount") ? await fetchTotalPluginsCount() : undefined,
    })
}

export function latestDocComponentsScope(
    source: string | undefined,
    siblingsDigest: string,
    totalPlugins: string,
): (string | undefined)[] {
    const used = usedComponents(source, LATEST_DOC_COMPONENTS)
    return [
        ...(used.some((name) => DOCS_BACKED.includes(name)) ? [siblingsDigest] : []),
        ...(used.includes("PluginCount") ? [`p${totalPlugins}`] : []),
        ...(used.includes("ReleaseTable") ? [today()] : []),
        ...(used.includes("WhatsNew") ? [undefined] : []),
    ]
}
