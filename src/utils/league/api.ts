import { $fetchApiCached } from "~/utils/fetch"
import {
    boardParams,
    CARD_RANKS,
    PAGE_SIZE,
    profileHref,
    type BoardQuery,
    type LeagueData,
    type LeagueName,
    type Profile,
} from "~/components/league/types"

// `view` is a rolling period, 30d or 12m, or nothing for the current season
export const leaguePath = (view?: string, query: BoardQuery = {}, limit = PAGE_SIZE) =>
    `/communities/league?${new URLSearchParams({
        ...boardParams(view),
        ...(query.league ? { league: query.league } : {}),
        ...(query.q ? { q: query.q } : {}),
        ...(query.sort ? { sort: query.sort } : {}),
        ...(query.dir ? { dir: query.dir } : {}),
        limit: String(limit),
        offset: String(((query.page ?? 1) - 1) * limit),
    })}`

export const fetchLeague = (view?: string, query: BoardQuery = {}, limit = PAGE_SIZE) =>
    $fetchApiCached<LeagueData>(leaguePath(view, query, limit))

export const fetchLeagueCounts = async (data: LeagueData, view?: string) => {
    if (view === "12m") return data.leagueCounts
    const totals = await Promise.all(
        data.leagues.map(async ({ name }) => {
            const { total } = await fetchLeague(view, { league: name }, 1)
            return [name, total] as const
        }),
    )
    return Object.fromEntries(totals) as Record<LeagueName, number>
}

export const hasShareCard = async (login: string, rank: number | null | undefined, origin: string) => {
    const { env } = await import("cloudflare:workers")
    if (!env.ASSETS) return rank != null && rank <= CARD_RANKS
    const card = new URL(`${profileHref(login)}/card.png`, origin)
    const response = await env.ASSETS.fetch(card, { method: "HEAD" })
    return response.ok
}

// A login that never contributed is a 404, not an error.
export const fetchProfile = async (login: string) => {
    try {
        return await $fetchApiCached<Profile>(`/communities/league/${encodeURIComponent(login)}`)
    } catch (error) {
        if ((error as { response?: { status: number } }).response?.status === 404)
            return undefined
        throw error
    }
}
