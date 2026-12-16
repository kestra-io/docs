import { describe, expect, it } from "vitest"
import { describeCron, nextRuns, parseCron, resolveWallTime, toAws, toQuartz, toSpring } from "./cron"
import { buildFormats } from "./formats"

const parse = (expression: string) => {
    const result = parseCron(expression)
    if (!result.ok || !result.fields) throw new Error(result.error)
    return result.fields
}

const iso = (dates: Date[]) => dates.map((d) => d.toISOString())

describe("parseCron", () => {
    it("accepts names, ranges, steps and lists", () => {
        const fields = parse("*/15 9-17 1,15 JAN-MAR MON-FRI")
        expect([...fields.minute.values]).toEqual([0, 15, 30, 45])
        expect([...fields.hour.values]).toHaveLength(9)
        expect([...fields.month.values]).toEqual([1, 2, 3])
        expect([...fields.dayOfWeek.values]).toEqual([1, 2, 3, 4, 5])
    })

    it("treats day-of-week 7 as Sunday", () => {
        expect([...parse("0 0 * * 7").dayOfWeek.values]).toEqual([0])
    })

    it("reads SUN as 7 in a day-of-week range", () => {
        expect([...parse("0 0 * * FRI-SUN").dayOfWeek.values].sort()).toEqual([0, 5, 6])
        expect(parseCron("0 0 * * SUN-TUE").error).toMatch(/SUN counts as 7/)
    })

    it("expands nicknames", () => {
        const result = parseCron("@weekly")
        expect(result.ok).toBe(true)
        expect(result.expression).toBe("0 0 * * 0")
    })

    it.each([
        ["60 * * * *", 0],
        ["* 24 * * *", 1],
        ["* * 0 * *", 2],
        ["* * * 13 *", 3],
        ["* * * * 8", 4],
        ["5-1 * * * *", 0],
        ["*/0 * * * *", 0],
        ["? * * * *", 0],
        ["0 0 ? * MON", 2],
        ["0 0 * * ?", 4],
        ["0 0 1,L * *", 2],
        ["0 0 L-0 * *", 2],
        ["0 0 L-31 * *", 2],
        ["0 0 LW * *", 2],
        ["0 0 * * L", 4],
        ["0 0 * * 5#3", 4],
        ["*/60 * * * *", 0],
        ["0 */24 * * *", 1],
        ["0 0 */32 * *", 2],
        ["0 0 * */13 *", 3],
        ["0 0 * * */8", 4],
        ["0 0 * * SUN-TUE", 4],
    ])("rejects %s in field %i", (expression, field) => {
        const result = parseCron(expression)
        expect(result.ok).toBe(false)
        expect(result.errorField).toBe(field)
    })

    it("accepts L and L-n in day of month", () => {
        expect(parse("0 0 L * *").dayOfMonth.lastOffset).toBe(0)
        expect(parse("0 0 l-3 * *").dayOfMonth.lastOffset).toBe(3)
    })

    it("explains a six-field expression", () => {
        expect(parseCron("0 0 12 * * ?").error).toMatch(/seconds field/)
    })
})

describe("describeCron", () => {
    it.each([
        ["* * * * *", "Every minute."],
        ["*/5 * * * *", "Every 5 minutes."],
        ["0 * * * *", "Every hour, on the hour."],
        ["0 22 * * 1-5", "At 22:00, on Monday through Friday."],
        ["30 6 * * *", "At 06:30."],
        ["0 9,17 * * *", "At 09:00 and 17:00."],
        ["0 0 1 * *", "At 00:00, on the 1st of the month."],
        ["*/15 9-17 * * *", "Every 15 minutes, between 09:00 and 17:59."],
        ["0 9-17 * * 1-5", "At minute 0 of every hour from 09:00 through 17:00, on Monday through Friday."],
        ["0 */2 * * *", "Every 2 hours, at minute 0."],
        ["0 0 1 */3 *", "At 00:00, on the 1st of the month, every 3 months (January, April, July and October)."],
        ["0 0 1,15 * 1", "At 00:00, on the 1st and 15th of the month, or on Monday."],
        ["0 8 * * SAT,SUN", "At 08:00, on Saturday and Sunday."],
        ["0 0 * * 0-7", "At 00:00, on every day of the week."],
        ["0 0 L * *", "At 00:00, on the last day of the month."],
        ["0 0 L-2 * *", "At 00:00, on the 3rd-to-last day of the month."],
        ["0 0 */2 * 1", "At 00:00, on every 2nd day of the month, or on Monday."],
    ])("%s", (expression, text) => {
        expect(describeCron(parse(expression))).toBe(text)
    })
})

describe("nextRuns", () => {
    const from = new Date("2026-12-01T10:00:00Z") // a Tuesday

    it("lists weekday runs in UTC", () => {
        expect(iso(nextRuns(parse("0 22 * * 1-5"), from, 4, "UTC"))).toEqual([
            "2026-12-01T22:00:00.000Z",
            "2026-12-02T22:00:00.000Z",
            "2026-12-03T22:00:00.000Z",
            "2026-12-04T22:00:00.000Z",
        ])
    })

    it("evaluates the expression in the chosen time zone", () => {
        // 09:00 in Paris is 08:00 UTC in winter.
        expect(iso(nextRuns(parse("0 9 * * *"), from, 1, "Europe/Paris"))).toEqual(["2026-12-02T08:00:00.000Z"])
    })

    it("uses OR when both day fields are restricted", () => {
        const runs = iso(nextRuns(parse("0 0 1 * 5"), from, 3, "UTC"))
        // Friday 4 Dec, Friday 11 Dec, Friday 18 Dec (1 Dec 00:00 is already past).
        expect(runs).toEqual(["2026-12-04T00:00:00.000Z", "2026-12-11T00:00:00.000Z", "2026-12-18T00:00:00.000Z"])
    })

    it("uses OR when a restricted day field starts with *", () => {
        // Odd days of the month, and Mondays (14 December).
        expect(iso(nextRuns(parse("0 0 */2 * 1"), from, 7, "UTC"))).toEqual([
            "2026-12-03T00:00:00.000Z",
            "2026-12-05T00:00:00.000Z",
            "2026-12-07T00:00:00.000Z",
            "2026-12-09T00:00:00.000Z",
            "2026-12-11T00:00:00.000Z",
            "2026-12-13T00:00:00.000Z",
            "2026-12-14T00:00:00.000Z",
        ])
    })

    it("runs on the last day of the month with L", () => {
        expect(iso(nextRuns(parse("0 0 L * *"), from, 3, "UTC"))).toEqual([
            "2026-12-31T00:00:00.000Z",
            "2027-01-31T00:00:00.000Z",
            "2027-02-28T00:00:00.000Z",
        ])
        expect(iso(nextRuns(parse("0 0 L-2 * *"), from, 3, "UTC"))).toEqual([
            "2026-12-29T00:00:00.000Z",
            "2027-01-29T00:00:00.000Z",
            "2027-02-26T00:00:00.000Z",
        ])
    })

    it("finds the next 29 February", () => {
        expect(iso(nextRuns(parse("0 0 29 2 *"), from, 1, "UTC"))).toEqual(["2028-02-29T00:00:00.000Z"])
    })

    it("returns nothing for a date that never exists", () => {
        expect(nextRuns(parse("0 0 30 2 *"), from, 1, "UTC")).toEqual([])
    })

    it("moves a time skipped by daylight saving forward by the gap", () => {
        // 29 March 2026: Paris clocks jump from 02:00 to 03:00, so 02:30 runs at 03:30 CEST.
        const runs = iso(nextRuns(parse("30 2 * * *"), new Date("2026-03-28T12:00:00Z"), 2, "Europe/Paris"))
        expect(runs).toEqual(["2026-03-29T01:30:00.000Z", "2026-03-30T00:30:00.000Z"])
    })

    it("runs once for several matches in a skipped hour", () => {
        const runs = iso(nextRuns(parse("*/15 2 * * *"), new Date("2026-03-28T12:00:00Z"), 2, "Europe/Paris"))
        expect(runs).toEqual(["2026-03-29T01:00:00.000Z", "2026-03-30T00:00:00.000Z"])
    })

    it("adds no run when the moved time is already a regular run", () => {
        const runs = iso(nextRuns(parse("0 * * * *"), new Date("2026-03-29T00:30:00Z"), 2, "Europe/Paris"))
        // 02:00 does not exist and moves to 03:00, which the schedule already has.
        expect(runs).toEqual(["2026-03-29T01:00:00.000Z", "2026-03-29T02:00:00.000Z"])
    })

    it("runs a daily schedule once in a repeated hour", () => {
        // 25 October 2026: Paris clocks go back from 03:00 to 02:00.
        const runs = iso(nextRuns(parse("30 2 * * *"), new Date("2026-10-24T12:00:00Z"), 2, "Europe/Paris"))
        expect(runs).toEqual(["2026-10-25T00:30:00.000Z", "2026-10-26T01:30:00.000Z"])
    })

    it("runs at each occurrence of a repeated hour when several minutes match", () => {
        const runs = iso(nextRuns(parse("*/30 2 * * *"), new Date("2026-10-24T12:00:00Z"), 4, "Europe/Paris"))
        expect(runs).toEqual([
            "2026-10-25T00:00:00.000Z",
            "2026-10-25T00:30:00.000Z",
            "2026-10-25T01:00:00.000Z",
            "2026-10-25T01:30:00.000Z",
        ])
    })

    it("runs at each occurrence of a repeated hour when the next hour also matches", () => {
        const runs = iso(nextRuns(parse("15 1-3 * * *"), new Date("2026-10-24T12:00:00Z"), 4, "Europe/Paris"))
        expect(runs).toEqual([
            "2026-10-24T23:15:00.000Z",
            "2026-10-25T00:15:00.000Z",
            "2026-10-25T01:15:00.000Z",
            "2026-10-25T02:15:00.000Z",
        ])
    })

    it("runs once in a repeated hour when the next hour does not match", () => {
        const runs = iso(nextRuns(parse("0 */2 * * *"), new Date("2026-10-24T23:30:00Z"), 2, "Europe/Paris"))
        expect(runs).toEqual(["2026-10-25T00:00:00.000Z", "2026-10-25T03:00:00.000Z"])
    })

    it("runs an hourly schedule at each occurrence of a repeated hour", () => {
        const runs = iso(nextRuns(parse("0 * * * *"), new Date("2026-10-24T23:30:00Z"), 3, "Europe/Paris"))
        // 02:00 CEST, 02:00 CET, 03:00 CET.
        expect(runs).toEqual(["2026-10-25T00:00:00.000Z", "2026-10-25T01:00:00.000Z", "2026-10-25T02:00:00.000Z"])
    })
})

describe("resolveWallTime", () => {
    it("returns both instants of a repeated time", () => {
        const resolved = resolveWallTime({ year: 2026, month: 10, day: 25, hour: 2, minute: 30 }, "Europe/Paris")
        expect(resolved).toEqual({ kind: "repeated", epochs: [Date.parse("2026-10-25T00:30:00Z"), Date.parse("2026-10-25T01:30:00Z")] })
    })

    it("flags a skipped time", () => {
        const resolved = resolveWallTime({ year: 2026, month: 3, day: 29, hour: 2, minute: 30 }, "Europe/Paris")
        expect(resolved).toEqual({ kind: "gap", epoch: Date.parse("2026-03-29T01:30:00Z") })
    })
})

describe("dialects", () => {
    it("converts to Quartz with a ? day field and named weekdays", () => {
        expect(toQuartz(parse("0 22 * * 1-5")).expression).toBe("0 0 22 ? * MON-FRI")
        expect(toQuartz(parse("*/5 * * * *")).expression).toBe("0 */5 * * * ?")
        expect(toQuartz(parse("0 0 1 * *")).expression).toBe("0 0 0 1 * ?")
        expect(toQuartz(parse("0 8 * * 0,6")).expression).toBe("0 0 8 ? * SUN,SAT")
    })

    it("converts to AWS EventBridge", () => {
        expect(toAws(parse("0 22 * * 1-5")).expression).toBe("cron(0 22 ? * MON-FRI *)")
    })

    it("refuses both day fields for Quartz and AWS", () => {
        expect(toQuartz(parse("0 0 1 * 1")).ok).toBe(false)
        expect(toAws(parse("0 0 1 * 1")).ok).toBe(false)
    })

    it("keeps L for Quartz and AWS", () => {
        expect(toQuartz(parse("0 0 L * *")).expression).toBe("0 0 0 L * ?")
        expect(toAws(parse("0 0 L * *")).expression).toBe("cron(0 0 L * ? *)")
    })

    it("explains L instead of a snippet where it is not supported", () => {
        const formats = buildFormats("0 0 L * *", parse("0 0 L * *"), "UTC")
        for (const id of ["crontab", "kubernetes", "github"]) {
            const format = formats.find((f) => f.id === id)
            expect(format?.code).toBeUndefined()
            expect(format?.note).toMatch(/does not support L/)
        }
        expect(formats.find((f) => f.id === "kestra")?.code).toContain('cron: "0 0 L * *"')
    })

    it("adds a seconds field for Spring", () => {
        expect(toSpring(parse("0 22 * * 1-5")).expression).toBe("0 0 22 * * 1-5")
    })
})
