export type LeagueName = "Rookie" | "Pro" | "Expert" | "Legend"

export interface Standing {
    login: string
    avatar: string | null
    xp: number
    merged: number
    closed: number
    open: number
    rate: number | null
    repos: number
    area: string
    league: LeagueName
    rank: number | null
    leagueRank: number | null
}

export interface LeagueData {
    generatedFor: string
    season: { id: string; start: string; end: string; day: number; length: number }
    kpis: {
        contributors: number
        merged: number
        bugsConfirmed: number
    }
    leagues: { name: LeagueName; min: number }[]
    leagueCounts: Record<LeagueName, number>
    standings: Standing[]
    // How many contributors match the league and handle asked for, before paging
    total: number
    xp: {
        prMerged: Record<"core" | "plugin" | "blueprint" | "docs" | "other", number>
        bugConfirmed: number
        bugConfirmedCritical: number
        credit: { meetup: number; other: number }
    }
    caps: { perMonth: number; perRepoPerMonth: number }
    quality: { floor: number; minDecided: number }
}

export const shortDate = (day: string) =>
    new Date(`${day.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
    })

export const fullDate = (day: string) =>
    new Date(`${day.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "UTC",
    })

export const formatNumber = (n: number | null | undefined) =>
    n == null ? "–" : n.toLocaleString("en-US")

export const contributorCount = (total: number, merged?: number) => {
    const count = `${formatNumber(total)} ${total === 1 ? "contributor" : "contributors"}`
    return merged == null ? count : `${count} · ${formatNumber(merged)} with a merged PR`
}

export interface FeedItem {
    id: string
    source: "pr" | "bug"
    repo: string
    number: number
    title: string
    day: string
    xp: number
    area: string
    status: "scored" | "capped" | "no_score"
    reason: string
    security: boolean | null
}

export interface Badge {
    id: string
    name: string
    min: number
    earnedOn: string | null
    earnedBy: string | null
    value: number
}

export interface Profile {
    login: string
    avatar: string | null
    season: Standing | null
    league: LeagueName
    leagueXp: number
    badges: Badge[]
    firstMerged: string | null
    repos: string[]
    streakMonths: number
    bugs: number
    pending: {
        repo: string
        number: number
        title: string
        created: string
        xp: number
    }[]
    feed: FeedItem[]
    next: { name: LeagueName | null; min: number | null; missing: number | null }
}

export const profileHref = (login: string) =>
    `/community/league/${encodeURIComponent(login.toLowerCase())}`

export const ROLLING_PERIODS = new Map([
    ["30d", "Last 30 days"],
    ["12m", "Last 12 months"],
])

export const isRolling = (value: string | null | undefined): value is string =>
    value != null && ROLLING_PERIODS.has(value)

// A board is the current season, which is the default and has no parameter, or a rolling period
export const boardParams = (view?: string): Record<string, string> =>
    isRolling(view) ? { period: view } : {}

export type SortKey = "login" | "merged" | "rate" | "repos" | "xp"

export const PAGE_SIZE = 25

const SORT_KEYS: SortKey[] = ["login", "merged", "rate", "repos", "xp"]
const LEAGUES: LeagueName[] = ["Rookie", "Pro", "Expert", "Legend"]

// What a board URL asks for besides the period: all of it is handled by the API
export interface BoardQuery {
    league?: LeagueName
    q?: string
    sort?: SortKey
    dir?: "asc" | "desc"
    page?: number
}

export const defaultDir = (sort: SortKey) => (sort === "login" ? "asc" : "desc")

// Reads a board query from page parameters; what is not valid is ignored
export const readBoardQuery = (params: URLSearchParams): BoardQuery => {
    const league = LEAGUES.find(
        (name) => name.toLowerCase() === params.get("league")?.toLowerCase(),
    )
    const q = params.get("q")?.trim() ?? ""
    const sort = SORT_KEYS.find((key) => key === params.get("sort")?.toLowerCase())
    const dir = params.get("dir")?.toLowerCase()
    const page = Number.parseInt(params.get("page") ?? "", 10)
    return {
        ...(league ? { league } : {}),
        ...(/^[A-Za-z0-9-]{1,39}$/.test(q) ? { q } : {}),
        ...(sort ? { sort } : {}),
        ...(dir === "asc" || dir === "desc" ? { dir } : {}),
        ...(page > 1 ? { page } : {}),
    }
}

// The parameters of a board URL: what is the default is left out
export const boardQueryParams = (view?: string, query: BoardQuery = {}) => ({
    ...boardParams(view),
    ...(query.league ? { league: query.league } : {}),
    ...(query.q ? { q: query.q } : {}),
    ...(query.sort && query.sort !== "xp" ? { sort: query.sort } : {}),
    ...(query.dir && query.dir !== defaultDir(query.sort ?? "xp") ? { dir: query.dir } : {}),
    ...(query.page && query.page > 1 ? { page: String(query.page) } : {}),
})

export const boardHref = (view?: string, query: BoardQuery = {}) => {
    const search = new URLSearchParams(boardQueryParams(view, query)).toString()
    return `/community/league${search ? `?${search}` : ""}`
}

// The page URL with the board parameters replaced, other parameters kept. A past `quarter` is no longer a board.
export const withBoardParams = (url: URL, view?: string) => {
    const next = new URL(url)
    next.searchParams.delete("period")
    next.searchParams.delete("quarter")
    for (const [key, value] of Object.entries(boardParams(view)))
        next.searchParams.set(key, value)
    return next
}

// Same parameters, whatever their order
export const sameSearch = (a: URL, b: URL) => {
    const key = (url: URL) =>
        [...url.searchParams].map(([name, value]) => `${name}=${value}`).sort().join("&")
    return key(a) === key(b)
}

// How many of the season's top contributors get a share card, rendered at build time
export const CARD_RANKS = 100
