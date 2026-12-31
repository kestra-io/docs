import { describe, expect, it } from "vitest"
import {
    boardHref,
    boardParams,
    contributorCount,
    fullDate,
    isRolling,
    profileHref,
    sameSearch,
    shortDate,
    withBoardParams,
} from "./types"

describe("league dates", () => {
    it("keeps the year on dates outside the season", () => {
        expect(fullDate("2022-04-18")).toBe("18 Apr 2022")
        expect(fullDate("2026-12-21T09:30:00Z")).toBe("21 Dec 2026")
        expect(shortDate("2022-04-18")).toBe("18 Apr")
    })
})

describe("contributor count", () => {
    it("adds the contributors with a merged PR when known", () => {
        expect(contributorCount(1638, 573)).toBe("1,638 contributors · 573 with a merged PR")
        expect(contributorCount(6)).toBe("6 contributors")
        expect(contributorCount(1)).toBe("1 contributor")
    })
})

describe("league board URLs", () => {
    it("sends a rolling period as a parameter and the season as none", () => {
        expect(isRolling("30d")).toBe(true)
        expect(isRolling("12m")).toBe(true)
        expect(isRolling("season")).toBe(false)
        expect(isRolling("2026-Q4")).toBe(false)
        expect(boardParams("12m")).toEqual({ period: "12m" })
        expect(boardParams("season")).toEqual({})
        expect(boardParams()).toEqual({})
    })

    it("gives the season no URL of its own", () => {
        expect(boardHref()).toBe("/community/league")
        expect(boardHref("season", { league: "Pro" })).toBe("/community/league?league=Pro")
        expect(boardHref("30d")).toBe("/community/league?period=30d")
        expect(boardHref("12m", { league: "Pro" })).toBe("/community/league?period=12m&league=Pro")
    })

    it("drops a past quarter and keeps the other parameters", () => {
        const url = new URL("https://kestra.io/community/league?quarter=2026-Q2&utm_source=x")
        expect(withBoardParams(url).search).toBe("?utm_source=x")
        expect(withBoardParams(url, "12m").search).toBe("?utm_source=x&period=12m")
    })

    it("links a profile without any period", () => {
        expect(profileHref("Yuri1969")).toBe("/community/league/yuri1969")
    })
})

it("compares search parameters whatever their order", () => {
    const a = new URL("https://kestra.io/community/league?period=12m&q=yuri")
    expect(sameSearch(a, new URL("https://kestra.io/community/league?q=yuri&period=12m"))).toBe(true)
    expect(sameSearch(a, new URL("https://kestra.io/community/league?period=12m"))).toBe(false)
})
