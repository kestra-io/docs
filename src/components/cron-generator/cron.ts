/**
 * Cron expression engine for the cron expression generator page.
 *
 * Parses a standard 5-field Unix cron expression (plus the @yearly-style
 * nicknames), describes it in English, lists its next run times in any IANA
 * time zone, and rewrites it for the schedulers that use other dialects
 * (Quartz, Spring, AWS EventBridge).
 *
 * Semantics follow Kestra's Schedule trigger (cron-utils): day-of-week 0 and
 * 7 are both Sunday, names (JAN, MON) are allowed, `L` and `L-n` in day of
 * month count back from the last day, and when neither day field is `*` a day
 * matches if EITHER field matches.
 */

export type FieldKey = "minute" | "hour" | "dayOfMonth" | "month" | "dayOfWeek"

interface FieldSpec {
    key: FieldKey
    label: string
    min: number
    max: number
    names?: string[]
}

export const FIELDS: FieldSpec[] = [
    { key: "minute", label: "minute", min: 0, max: 59 },
    { key: "hour", label: "hour", min: 0, max: 23 },
    { key: "dayOfMonth", label: "day (month)", min: 1, max: 31 },
    {
        key: "month",
        label: "month",
        min: 1,
        max: 12,
        names: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
    },
    {
        key: "dayOfWeek",
        label: "day (week)",
        min: 0,
        max: 7,
        names: ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"],
    },
]

export const NICKNAMES: Record<string, string> = {
    "@yearly": "0 0 1 1 *",
    "@annually": "0 0 1 1 *",
    "@monthly": "0 0 1 * *",
    "@weekly": "0 0 * * 0",
    "@daily": "0 0 * * *",
    "@midnight": "0 0 * * *",
    "@hourly": "0 * * * *",
}

const MONTH_NAMES = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
]
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]

/** One comma-separated item of a field: `5`, `1-5`, `*`, `*\/15`, `10-50/10`. */
interface Part {
    start: number
    end: number
    step: number
    /** The item was `*` or `*\/n` (covers the whole field range). */
    all: boolean
}

export interface ParsedField {
    raw: string
    parts: Part[]
    values: Set<number>
    /** The field is `*`: no restriction at all. */
    any: boolean
    lastOffset?: number
}

export type ParsedCron = Record<FieldKey, ParsedField>

export interface CronResult {
    ok: boolean
    /** The 5-field expression the input resolves to (nicknames expanded). */
    expression: string
    nickname?: string
    fields?: ParsedCron
    error?: string
    /** Index (0-4) of the field the error is in, when known. */
    errorField?: number
}

const resolveValue = (token: string, spec: FieldSpec): number => {
    const upper = token.toUpperCase()
    if (spec.names) {
        const index = spec.names.indexOf(upper)
        if (index !== -1) return spec.key === "month" ? index + 1 : index
    }
    if (/[LW#]/i.test(token) && /\d|^L$/i.test(token)) {
        throw new Error(`"${token}": L, W and # are Quartz extensions, not standard cron`)
    }
    if (!/^\d+$/.test(token)) {
        throw new Error(`"${token}" is not a valid ${spec.label} value`)
    }
    const value = Number(token)
    if (value < spec.min || value > spec.max) {
        throw new Error(`${spec.label} must be between ${spec.min} and ${spec.max}, got ${value}`)
    }
    return value
}

const parseLast = (raw: string): ParsedField | null => {
    const match = /^L(?:-(\d+))?$/i.exec(raw)
    if (!match) {
        if (/L/i.test(raw) && !/[W#]/i.test(raw)) {
            throw new Error(`"L" must stand alone in the day (month) field, as L or L-3`)
        }
        return null
    }
    const offset = match[1] === undefined ? 0 : Number(match[1])
    if (match[1] !== undefined && (offset < 1 || offset > 30)) {
        throw new Error(`"${raw}": the offset after L- must be between 1 and 30`)
    }
    return { raw, parts: [], values: new Set(), any: false, lastOffset: offset }
}

const parseField = (raw: string, spec: FieldSpec): ParsedField => {
    if (spec.key === "dayOfMonth") {
        const last = parseLast(raw)
        if (last) return last
    }
    const parts: Part[] = []
    const values = new Set<number>()
    // Day-of-week 7 is Sunday; the value range stops at 6 once normalised.
    const top = spec.key === "dayOfWeek" ? 6 : spec.max

    for (const item of raw.split(",")) {
        if (item === "") throw new Error(`empty item in the ${spec.label} field`)
        const [rangePart, stepPart, extra] = item.split("/")
        if (extra !== undefined) throw new Error(`"${item}" has more than one "/"`)

        let step = 1
        if (stepPart !== undefined) {
            if (!/^\d+$/.test(stepPart) || Number(stepPart) === 0) {
                throw new Error(`"/${stepPart}" is not a valid step in the ${spec.label} field`)
            }
            if (Number(stepPart) > spec.max) {
                throw new Error(`the step "/${stepPart}" is larger than the ${spec.label} field allows (${spec.max})`)
            }
            step = Number(stepPart)
        }

        let start: number
        let end: number
        let all = false
        if (rangePart === "?") {
            throw new Error(`"?" is a Quartz and AWS extension, use * instead`)
        }
        if (rangePart === "*") {
            start = spec.min
            end = top
            all = true
        } else if (rangePart.includes("-")) {
            const [a, b, more] = rangePart.split("-")
            if (more !== undefined || a === "" || b === "") throw new Error(`"${rangePart}" is not a valid range`)
            const rangeValue = (token: string) =>
                spec.key === "dayOfWeek" && token.toUpperCase() === "SUN" ? 7 : resolveValue(token, spec)
            start = rangeValue(a)
            end = rangeValue(b)
            if (start > end) {
                const hint = spec.key === "dayOfWeek" && a.toUpperCase() === "SUN" ? ": SUN counts as 7 in a range, use 0" : ""
                throw new Error(`range "${rangePart}" goes backwards in the ${spec.label} field${hint}`)
            }
        } else {
            start = resolveValue(rangePart, spec)
            // `5/15` means "from 5 to the end of the range, every 15".
            end = stepPart !== undefined ? top : start
        }

        parts.push({ start, end, step, all })
        for (let v = start; v <= end; v += step) values.add(spec.key === "dayOfWeek" && v === 7 ? 0 : v)
    }

    return { raw, parts, values, any: raw === "*" }
}

export const parseCron = (input: string): CronResult => {
    const trimmed = input.trim().replace(/\s+/g, " ")
    if (trimmed === "") return { ok: false, expression: "", error: "Type a cron expression" }

    let expression = trimmed
    let nickname: string | undefined
    if (trimmed.startsWith("@")) {
        const lower = trimmed.toLowerCase()
        if (lower === "@reboot") {
            return { ok: false, expression: trimmed, error: "@reboot runs once at startup, it has no schedule to compute" }
        }
        if (!NICKNAMES[lower]) return { ok: false, expression: trimmed, error: `Unknown nickname "${trimmed}"` }
        nickname = lower
        expression = NICKNAMES[lower]
    }

    const tokens = expression.split(" ")
    if (tokens.length !== 5) {
        const hint =
            tokens.length === 6
                ? " Six fields usually means a seconds field (Quartz, Spring) or a year field (AWS): remove it."
                : ""
        return {
            ok: false,
            expression,
            error: `A cron expression has 5 fields, this one has ${tokens.length}.${hint}`,
        }
    }

    const fields = {} as ParsedCron
    for (let i = 0; i < FIELDS.length; i++) {
        try {
            fields[FIELDS[i].key] = parseField(tokens[i], FIELDS[i])
        } catch (error) {
            return { ok: false, expression, error: capitalise((error as Error).message), errorField: i }
        }
    }
    return { ok: true, expression, nickname, fields }
}

/* -------------------------------------------------------------------------- */
/* Matching and next run times                                                */
/* -------------------------------------------------------------------------- */

const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate()

const matchesDay = (fields: ParsedCron, year: number, month: number, dayOfMonth: number, dayOfWeek: number): boolean => {
    if (!fields.month.values.has(month)) return false
    const { lastOffset } = fields.dayOfMonth
    const domMatch =
        lastOffset === undefined
            ? fields.dayOfMonth.values.has(dayOfMonth)
            : dayOfMonth === daysInMonth(year, month) - lastOffset
    const dowMatch = fields.dayOfWeek.values.has(dayOfWeek)
    if (fields.dayOfMonth.any || fields.dayOfWeek.any) return domMatch && dowMatch
    return domMatch || dowMatch
}

interface WallTime {
    year: number
    month: number
    day: number
    hour: number
    minute: number
}

const formatterCache = new Map<string, Intl.DateTimeFormat>()
const zoneFormatter = (timeZone: string) => {
    let formatter = formatterCache.get(timeZone)
    if (!formatter) {
        formatter = new Intl.DateTimeFormat("en-US", {
            timeZone,
            hourCycle: "h23",
            year: "numeric",
            month: "numeric",
            day: "numeric",
            hour: "numeric",
            minute: "numeric",
            second: "numeric",
        })
        formatterCache.set(timeZone, formatter)
    }
    return formatter
}

const wallTimeAt = (epoch: number, timeZone: string): WallTime & { second: number } => {
    const parts: Record<string, number> = {}
    for (const part of zoneFormatter(timeZone).formatToParts(new Date(epoch))) {
        if (part.type !== "literal") parts[part.type] = Number(part.value)
    }
    return {
        year: parts.year,
        month: parts.month,
        day: parts.day,
        hour: parts.hour === 24 ? 0 : parts.hour,
        minute: parts.minute,
        second: parts.second,
    }
}

const offsetAt = (epoch: number, timeZone: string) => {
    const w = wallTimeAt(epoch, timeZone)
    return Date.UTC(w.year, w.month - 1, w.day, w.hour, w.minute, w.second) - Math.floor(epoch / 1000) * 1000
}

export type ResolvedTime =
    | { kind: "normal"; epoch: number }
    /** The wall time falls in the hour skipped when clocks go forward. `epoch` is the time moved forward by the gap. */
    | { kind: "gap"; epoch: number }
    /** The wall time happens twice when clocks go back. `epochs` holds both, earliest first. */
    | { kind: "repeated"; epochs: [number, number] }

const naiveEpoch = (wall: WallTime) => Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute)

const sameWallTime = (epoch: number, wall: WallTime, timeZone: string) => {
    const w = wallTimeAt(epoch, timeZone)
    return (
        w.year === wall.year && w.month === wall.month && w.day === wall.day &&
        w.hour === wall.hour && w.minute === wall.minute
    )
}

/** Converts a wall-clock time in `timeZone` to the instant(s) it denotes. */
export const resolveWallTime = (wall: WallTime, timeZone: string): ResolvedTime => {
    const naive = naiveEpoch(wall)
    const candidates = new Set<number>()
    for (const probe of [naive - 864e5 / 2, naive, naive + 864e5 / 2]) {
        candidates.add(naive - offsetAt(probe, timeZone))
    }
    const valid = [...candidates].filter((epoch) => sameWallTime(epoch, wall, timeZone)).sort((a, b) => a - b)
    if (valid.length >= 2) return { kind: "repeated", epochs: [valid[0], valid[valid.length - 1]] }
    if (valid.length === 1) return { kind: "normal", epoch: valid[0] }
    // Skipped time: keep the offset in force before the jump, which moves it forward by the gap.
    return { kind: "gap", epoch: naive - offsetAt(naive - 864e5 / 2, timeZone) }
}

/**
 * Next `count` run times strictly after `from`, evaluated in `timeZone`.
 *
 * Daylight-saving transitions follow Kestra's Schedule trigger: matches in a
 * skipped hour run once, moved forward by the gap (and not at all if that
 * lands on a regular run); in a repeated hour, matches run at both
 * occurrences when several minutes match inside the repeated span or the
 * hour field also has the next hour, and once otherwise.
 */
export const nextRuns = (fields: ParsedCron, from: Date, count: number, timeZone: string): Date[] => {
    const runs: Date[] = []
    let last = from.getTime()
    const start = wallTimeAt(last, timeZone)
    const hours = [...fields.hour.values].sort((a, b) => a - b)
    const minutes = [...fields.minute.values].sort((a, b) => a - b)

    // Walk calendar days in the target zone. 28 years covers every
    // day-of-week / leap-day combination, so a schedule that never fires
    // (e.g. 30 February) ends the loop instead of spinning forever.
    const cursor = new Date(Date.UTC(start.year, start.month - 1, start.day))
    const limit = cursor.getTime() + 28 * 366 * 864e5
    while (runs.length < count && cursor.getTime() <= limit) {
        const year = cursor.getUTCFullYear()
        const month = cursor.getUTCMonth() + 1
        const day = cursor.getUTCDate()
        if (matchesDay(fields, year, month, day, cursor.getUTCDay())) {
            const midnight = cursor.getTime()
            // Same offset a day before and a day and a half after local
            // midnight: no transition today, so skip the per-time checks.
            const offset = offsetAt(midnight - 864e5, timeZone)
            const steady = offset === offsetAt(midnight + 1.5 * 864e5, timeZone)
            const epochs: number[] = []
            let gapUsed = false
            for (const hour of hours) {
                for (const minute of minutes) {
                    const wall = { year, month, day, hour, minute }
                    if (steady) {
                        epochs.push(naiveEpoch(wall) - offset)
                        continue
                    }
                    const resolved = resolveWallTime(wall, timeZone)
                    if (resolved.kind === "normal") epochs.push(resolved.epoch)
                    else if (resolved.kind === "gap") {
                        if (!gapUsed) epochs.push(resolved.epoch)
                        gapUsed = true
                    } else {
                        epochs.push(resolved.epochs[0])
                        const [first, second] = resolved.epochs
                        const windowStart = 60 - (second - first) / 6e4
                        const repeatedMinutes = minutes.filter((m) => m >= windowStart).length
                        if (repeatedMinutes > 1 || fields.hour.values.has((hour + 1) % 24)) epochs.push(second)
                    }
                }
            }
            epochs.sort((a, b) => a - b)
            for (const epoch of epochs) {
                if (epoch <= last) continue
                runs.push(new Date(epoch))
                last = epoch
                if (runs.length === count) return runs
            }
        }
        cursor.setUTCDate(cursor.getUTCDate() + 1)
    }
    return runs
}

/* -------------------------------------------------------------------------- */
/* Plain-English description                                                  */
/* -------------------------------------------------------------------------- */

const pad = (n: number) => String(n).padStart(2, "0")

const ordinal = (n: number) => {
    const rest = n % 100
    if (rest >= 11 && rest <= 13) return `${n}th`
    return `${n}${["th", "st", "nd", "rd"][n % 10] ?? "th"}`
}

const joinList = (items: string[], conjunction = "and") => {
    if (items.length <= 1) return items.join("")
    return `${items.slice(0, -1).join(", ")} ${conjunction} ${items[items.length - 1]}`
}

const clock = (hour: number, minute: number) => `${pad(hour)}:${pad(minute)}`

const isSingle = (field: ParsedField) =>
    field.parts.length === 1 && !field.parts[0].all && field.parts[0].start === field.parts[0].end
const isSingleList = (field: ParsedField) =>
    field.parts.every((part) => !part.all && part.start === part.end)
const isEvery = (field: ParsedField) =>
    field.parts.length === 1 && field.parts[0].all && field.parts[0].step > 1 ? field.parts[0].step : 0

const unitPhrase = (
    field: ParsedField,
    unit: string,
    label: (n: number) => string,
): string => {
    if (field.any) return `every ${unit}`
    const items = field.parts.map((part) => {
        if (part.all) return `every ${ordinal(part.step)} ${unit}`
        if (part.start === part.end && part.step === 1) return label(part.start)
        if (part.step === 1) return `every ${unit} from ${label(part.start)} through ${label(part.end)}`
        const last = part.end === part.start ? "" : ` through ${label(part.end)}`
        return `every ${ordinal(part.step)} ${unit} from ${label(part.start)}${last}`
    })
    return joinList(items)
}

const minutePhrase = (field: ParsedField) => {
    const step = isEvery(field)
    if (step) return `every ${step} minutes`
    if (isSingleList(field)) {
        const values = field.parts.map((part) => String(part.start))
        return `minute ${joinList(values)}`
    }
    return unitPhrase(field, "minute", String)
}

/** The hour field is a single plain range such as `9-17`. */
const hourRange = (field: ParsedField) =>
    field.parts.length === 1 && !field.parts[0].all && field.parts[0].step === 1 ? field.parts[0] : null

const hourPhrase = (field: ParsedField) => {
    const step = isEvery(field)
    if (step) return `every ${step} hours`
    const range = hourRange(field)
    if (range) return `between ${clock(range.start, 0)} and ${clock(range.end, 59)}`
    if (isSingleList(field)) {
        return `during the ${joinList(field.parts.map((part) => clock(part.start, 0)))} hour${field.parts.length > 1 ? "s" : ""}`
    }
    return unitPhrase(field, "hour", (h) => `hour ${h}`)
}

const timePhrase = (fields: ParsedCron) => {
    const { minute, hour } = fields
    if (minute.any && hour.any) return "Every minute"
    if (isSingleList(minute) && isSingleList(hour)) {
        const times: string[] = []
        for (const h of [...hour.values].sort((a, b) => a - b))
            for (const m of [...minute.values].sort((a, b) => a - b)) times.push(clock(h, m))
        if (times.length <= 6) return `At ${joinList(times)}`
    }
    if (isSingle(minute) && hour.any) {
        return minute.parts[0].start === 0 ? "Every hour, on the hour" : `At minute ${minute.parts[0].start} of every hour`
    }
    if (isSingle(minute) && isEvery(hour)) {
        return `Every ${isEvery(hour)} hours, at minute ${minute.parts[0].start}`
    }
    const range = hourRange(hour)
    if (isSingle(minute) && range && range.start !== range.end) {
        const m = minute.parts[0].start
        return `At minute ${m} of every hour from ${clock(range.start, m)} through ${clock(range.end, m)}`
    }
    if (hour.any) return capitalise(minutePhrase(minute))
    return `${capitalise(minutePhrase(minute))}, ${hourPhrase(hour)}`
}

const capitalise = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

const dayOfMonthPhrase = (field: ParsedField) => {
    if (field.lastOffset === 0) return "on the last day of the month"
    if (field.lastOffset !== undefined) {
        return `on the ${ordinal(field.lastOffset + 1)}-to-last day of the month`
    }
    const step = isEvery(field)
    if (step) return `on every ${ordinal(step)} day of the month`
    if (isSingleList(field)) return `on the ${joinList(field.parts.map((part) => ordinal(part.start)))} of the month`
    return `on ${unitPhrase(field, "day", ordinal)} of the month`
}

const dayOfWeekPhrase = (field: ParsedField) => {
    const name = (n: number) => DAY_NAMES[n % 7]
    const step = isEvery(field)
    if (step) return `on every ${ordinal(step)} day of the week`
    const items = field.parts.map((part) => {
        if (part.all) return `every ${ordinal(part.step)} day of the week`
        if (part.start === part.end) return name(part.start)
        if (part.step === 1) {
            if (part.start === 0 && part.end >= 6) return "every day of the week"
            if (part.start === 1 && part.end >= 7) return "every day of the week"
            if (part.start === 1 && part.end === 5) return "Monday through Friday"
            return `${name(part.start)} through ${name(part.end)}`
        }
        return `every ${ordinal(part.step)} day from ${name(part.start)} through ${name(part.end)}`
    })
    return `on ${joinList(items)}`
}

const monthPhrase = (field: ParsedField) => {
    const name = (n: number) => MONTH_NAMES[n - 1]
    const step = isEvery(field)
    if (step) {
        const months = [...field.values].sort((a, b) => a - b).map(name)
        return `every ${step} months (${joinList(months)})`
    }
    const items = field.parts.map((part) => {
        if (part.start === part.end) return name(part.start)
        if (part.step === 1) return `${name(part.start)} through ${name(part.end)}`
        return `every ${ordinal(part.step)} month from ${name(part.start)} through ${name(part.end)}`
    })
    return `in ${joinList(items)}`
}

export const describeCron = (fields: ParsedCron): string => {
    const pieces = [timePhrase(fields)]
    const dom = fields.dayOfMonth
    const dow = fields.dayOfWeek
    if (!dom.any && !dow.any) {
        pieces.push(`${dayOfMonthPhrase(dom)}, or ${dayOfWeekPhrase(dow)}`)
    } else {
        if (!dom.any) pieces.push(dayOfMonthPhrase(dom))
        if (!dow.any) pieces.push(dayOfWeekPhrase(dow))
    }
    if (!fields.month.any) pieces.push(monthPhrase(fields.month))
    return `${pieces.join(", ")}.`
}

/* -------------------------------------------------------------------------- */
/* Other cron dialects                                                        */
/* -------------------------------------------------------------------------- */

const SHORT_DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

/** Day-of-week as names (MON-FRI): Quartz and AWS number days 1-7 from Sunday, names avoid the off-by-one. */
const dayOfWeekAsNames = (field: ParsedField) => {
    const days = [...field.values].sort((a, b) => a - b)
    const runs: string[] = []
    let i = 0
    while (i < days.length) {
        let j = i
        while (j + 1 < days.length && days[j + 1] === days[j] + 1) j++
        runs.push(j - i >= 2 ? `${SHORT_DAYS[days[i]]}-${SHORT_DAYS[days[j]]}` : days.slice(i, j + 1).map((d) => SHORT_DAYS[d]).join(","))
        i = j + 1
    }
    return runs.join(",")
}

export interface Dialect {
    ok: boolean
    expression?: string
    note?: string
}

/**
 * Quartz and AWS EventBridge need "?" in one of the two day fields and cannot
 * express Unix cron's "day-of-month OR day-of-week" rule.
 */
const questionMarkDays = (fields: ParsedCron): { dom: string; dow: string } | null => {
    const dom = fields.dayOfMonth
    const dow = fields.dayOfWeek
    // Only one of the two day fields can carry a restriction.
    if (!dom.any && !dow.any) return null
    if (!dow.any) return { dom: "?", dow: dayOfWeekAsNames(dow) }
    return { dom: dom.raw, dow: "?" }
}

const OR_NOTE =
    "This expression sets both day of month and day of week. This dialect accepts only one of the two: split the schedule into two expressions."

export const toQuartz = (fields: ParsedCron): Dialect => {
    const days = questionMarkDays(fields)
    if (!days) return { ok: false, note: OR_NOTE }
    return {
        ok: true,
        expression: `0 ${fields.minute.raw} ${fields.hour.raw} ${days.dom} ${fields.month.raw} ${days.dow}`,
    }
}

export const toAws = (fields: ParsedCron): Dialect => {
    const days = questionMarkDays(fields)
    if (!days) return { ok: false, note: OR_NOTE }
    return {
        ok: true,
        expression: `cron(${fields.minute.raw} ${fields.hour.raw} ${days.dom} ${fields.month.raw} ${days.dow} *)`,
    }
}

/** Spring's CronExpression takes Unix day numbers and adds a leading seconds field. */
export const toSpring = (fields: ParsedCron): Dialect => ({
    ok: true,
    expression: `0 ${FIELDS.map((spec) => fields[spec.key].raw).join(" ")}`,
})
