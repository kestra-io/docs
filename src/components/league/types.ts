export type LeagueName = "Rookie" | "Pro" | "Expert" | "Legend"

export type Period = "month" | "season" | "all"

export interface Standing {
    login: string
    xp: number
    merged: number
    closed: number
    open: number
    rate: number | null
    repos: number
    area: string
    league: LeagueName
    rank: number
    league_rank: number
    prev_rank?: number | null
    prev_league_rank?: number | null
}

export interface LeagueData {
    generated_for: string
    season: { id: string; start: string; end: string; day: number; length: number }
    month: { start: string; end: string; days: number }
    kpis: {
        season_contributors: number
        season_merged: number
        month_contributors: number
        season_bugs_confirmed: number
    }
    leagues: { name: LeagueName; min: number }[]
    league_counts: Record<LeagueName, number>
    standings: Record<Period, Standing[]>
    promoted: { login: string; league: LeagueName; from: LeagueName }[]
    xp: {
        pr_merged: Record<"core" | "plugin" | "blueprint" | "docs" | "other", number>
        bug_confirmed: number
        bug_confirmed_critical: number
        credit: { meetup: number; other: number }
    }
    caps: { per_month: number; per_repo_per_month: number }
    quality: { floor: number; min_decided: number }
}

export const shortDate = (day: string) =>
    new Date(`${day.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
    })

export const formatNumber = (n: number | null | undefined) =>
    n == null ? "–" : n.toLocaleString("en-US")

export interface FeedItem {
    source: "pr" | "bug"
    repo: string
    number: number
    title: string
    day: string
    xp: number
    area: string
    status: "scored" | "capped" | "no_score"
    reason: string
    security?: boolean
}

export interface Badge {
    id: string
    name: string
    min: number
    earned_on: string | null
    value: number
}

export interface Profile {
    login: string
    all: Standing
    league_xp: number
    league: LeagueName
    season: Standing | null
    month: Standing | null
    badges: Badge[]
    first_merged: string | null
    repos: string[]
    streak_months: number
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
