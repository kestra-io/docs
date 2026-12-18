import { $fetchApiCached } from "~/utils/fetch"
import { boardParams, PAGE_SIZE, type BoardQuery, type LeagueData, type Profile } from "./types"

// `view` is a rolling period, 30d or 12m, or nothing for the current season
export const fetchLeague = (view?: string, query: BoardQuery = {}, limit = PAGE_SIZE) =>
    $fetchApiCached<LeagueData>(
        `/communities/league?${new URLSearchParams({
            ...boardParams(view),
            ...(query.league ? { league: query.league } : {}),
            ...(query.q ? { q: query.q } : {}),
            ...(query.sort ? { sort: query.sort } : {}),
            ...(query.dir ? { dir: query.dir } : {}),
            limit: String(limit),
            offset: String(((query.page ?? 1) - 1) * limit),
        })}`,
    )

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
