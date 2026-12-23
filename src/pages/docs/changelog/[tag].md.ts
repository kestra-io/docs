import type { APIRoute, GetStaticPaths } from "astro"
import { buildReleaseMarkdown } from "~/utils/changelog/markdown"
import { fetchMajorReleases, type GitHubRelease } from "~/utils/fetchChangelogVersions"
import { hashString } from "~/utils/incrementalCacheKey"

// Same releases as [tag].astro, so every release page has a Markdown twin.
export const getStaticPaths = (async () => {
    const releases = await fetchMajorReleases(150)

    return releases.map((release: GitHubRelease) => ({
        cacheKey: hashString(
            JSON.stringify([
                release.tag_name,
                release.name ?? "",
                release.published_at,
                release.body,
            ]),
        ),
        params: { tag: release.tag_name },
        props: { release },
    }))
}) satisfies GetStaticPaths

export const GET: APIRoute<{ release: GitHubRelease }> = ({ props }) =>
    new Response(buildReleaseMarkdown(props.release), {
        status: 200,
        headers: {
            "Content-Type": "text/markdown; charset=utf-8",
        },
    })
