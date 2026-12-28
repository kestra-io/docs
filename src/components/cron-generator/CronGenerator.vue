<template>
    <div ref="rootEl" class="cron-tool">
        <div class="editor" :class="{ invalid: !result.ok }">
            <label class="visually-hidden" for="cron-input">Cron expression</label>
            <input
                id="cron-input"
                ref="inputEl"
                v-model="input"
                class="expression"
                type="text"
                spellcheck="false"
                autocomplete="off"
                autocapitalize="off"
                aria-describedby="cron-description"
                @keyup="trackCursor"
                @click="trackCursor"
                @select="trackCursor"
                @focus="trackCursor"
                @blur="activeField = -1"
            />
            <ol class="field-legend" aria-hidden="true">
                <li
                    v-for="(field, index) in FIELDS"
                    :key="field.key"
                    :class="{
                        active: activeField === index,
                        error: result.errorField === index,
                    }"
                >
                    <span class="token">{{ tokens[index] ?? "" }}</span>
                    <span class="name">{{ field.label }}</span>
                </li>
            </ol>
        </div>

        <p id="cron-description" class="description" aria-live="polite">
            <template v-if="result.ok">“{{ description }}”</template>
            <template v-else><span class="error-text">{{ result.error }}</span></template>
        </p>

        <div class="presets" role="group" aria-label="Common schedules">
            <button
                v-for="preset in PRESETS"
                :key="preset.cron"
                type="button"
                :class="{ selected: input.trim() === preset.cron }"
                @click="setExpression(preset.cron)"
            >
                {{ preset.label }}
            </button>
        </div>

        <fieldset class="builder">
            <legend>Build from a frequency</legend>
            <div class="builder-row">
                <label>
                    <span>Run</span>
                    <select v-model="builder.mode" @change="applyBuilder">
                        <option value="minutes">every N minutes</option>
                        <option value="hourly">every hour</option>
                        <option value="daily">every day</option>
                        <option value="weekly">on days of the week</option>
                        <option value="monthly">every month</option>
                    </select>
                </label>
                <label v-if="builder.mode === 'minutes'">
                    <span>Every</span>
                    <select v-model.number="builder.interval" @change="applyBuilder">
                        <option v-for="n in [1, 2, 3, 5, 10, 15, 20, 30]" :key="n" :value="n">{{ n }} min</option>
                    </select>
                </label>
                <label v-if="builder.mode === 'hourly'">
                    <span>At minute</span>
                    <input v-model.number="builder.minute" type="number" min="0" max="59" @input="applyBuilder" />
                </label>
                <label v-if="builder.mode === 'monthly'">
                    <span>On day</span>
                    <input v-model.number="builder.dayOfMonth" type="number" min="1" max="31" @input="applyBuilder" />
                </label>
                <label v-if="['daily', 'weekly', 'monthly'].includes(builder.mode)">
                    <span>At</span>
                    <input v-model="builder.time" type="time" @input="applyBuilder" />
                </label>
            </div>
            <div v-if="builder.mode === 'weekly'" class="days" role="group" aria-label="Days of the week">
                <label v-for="(day, index) in WEEKDAYS" :key="day" :class="{ checked: builder.days.includes(index) }">
                    <input
                        v-model="builder.days"
                        type="checkbox"
                        :value="index"
                        :disabled="builder.days.length === 1 && builder.days.includes(index)"
                        @change="applyBuilder"
                    />
                    {{ day }}
                </label>
            </div>
        </fieldset>

        <div class="panels">
            <section class="panel runs" aria-labelledby="cron-runs-title">
                <header>
                    <p id="cron-runs-title" class="panel-title">Next runs</p>
                    <label class="zone">
                        <span class="visually-hidden">Time zone</span>
                        <select v-model="timeZone">
                            <option v-for="zone in zones" :key="zone" :value="zone">{{ zone }}</option>
                        </select>
                    </label>
                </header>
                <p v-if="!mounted" class="muted">Loading the next run times…</p>
                <ol v-else-if="result.ok && runs.length">
                    <li v-for="run in runs" :key="run.getTime()">
                        <time :datetime="run.toISOString()">{{ formatRun(run) }}</time>
                        <span class="relative">{{ relative(run) }}</span>
                    </li>
                </ol>
                <p v-else-if="result.ok" class="muted">This schedule never runs: the date it describes does not exist.</p>
                <p v-else class="muted">Fix the expression to see its next runs.</p>
                <p class="muted small">Daylight-saving changes are applied the way Kestra's Schedule trigger handles them (Kestra 2.1 and later).</p>
            </section>

            <section class="panel output" aria-labelledby="cron-output-title">
                <header>
                    <p id="cron-output-title" class="panel-title">Copy for your scheduler</p>
                </header>
                <div class="tabs" role="tablist" aria-label="Scheduler format" @keydown="onTabKeydown">
                    <button
                        v-for="format in formats"
                        :id="`cron-tab-${format.id}`"
                        :key="format.id"
                        type="button"
                        role="tab"
                        aria-controls="cron-tabpanel"
                        :aria-selected="format.id === activeFormat"
                        :tabindex="format.id === activeFormat ? 0 : -1"
                        @click="activeFormat = format.id"
                    >
                        {{ format.label }}
                    </button>
                </div>
                <div
                    v-if="current"
                    id="cron-tabpanel"
                    role="tabpanel"
                    :aria-labelledby="`cron-tab-${current.id}`"
                >
                    <div v-if="current.code" class="code">
                        <pre><code>{{ current.code }}</code></pre>
                        <button type="button" class="copy" @click="copy(current)">{{ copied === current.id ? "Copied" : "Copy" }}</button>
                    </div>
                    <p v-if="current.note" class="muted small">{{ current.note }}</p>
                </div>
                <p v-else class="muted">Fix the expression to get the snippets.</p>
            </section>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue"
    import { FIELDS, describeCron, nextRuns, parseCron } from "./cron"
    import { buildFormats, type FormatOutput } from "./formats"
    import { cronHash } from "./content"

    const DEFAULT = "0 22 * * 1-5"
    const RUN_COUNT = 8

    const PRESETS = [
        { label: "Every minute", cron: "* * * * *" },
        { label: "Every 5 minutes", cron: "*/5 * * * *" },
        { label: "Every 15 minutes", cron: "*/15 * * * *" },
        { label: "Every hour", cron: "0 * * * *" },
        { label: "Every day at midnight", cron: "0 0 * * *" },
        { label: "Weekdays at 09:00", cron: "0 9 * * 1-5" },
        { label: "Every Monday at 08:00", cron: "0 8 * * 1" },
        { label: "1st of the month", cron: "0 0 1 * *" },
    ]
    const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

    const input = ref(DEFAULT)
    const inputEl = ref<HTMLInputElement | null>(null)
    const rootEl = ref<HTMLElement | null>(null)
    const activeField = ref(-1)
    const timeZone = ref("UTC")
    const zones = ref<string[]>(["UTC"])
    const now = ref(new Date())
    const activeFormat = ref("kestra")
    const copied = ref("")
    /* Run times depend on the visitor's clock and zone, so they render client-side only. */
    const mounted = ref(false)

    const builder = reactive({
        mode: "weekly",
        interval: 5,
        minute: 0,
        dayOfMonth: 1,
        time: "22:00",
        days: [1, 2, 3, 4, 5] as number[],
    })

    const result = computed(() => parseCron(input.value))
    const tokens = computed(() => input.value.trim().split(/\s+/))
    const description = computed(() => (result.value.fields ? describeCron(result.value.fields) : ""))
    const runs = computed(() =>
        result.value.fields ? nextRuns(result.value.fields, now.value, RUN_COUNT, timeZone.value) : [],
    )
    const formats = computed(() => {
        const { fields, nickname } = result.value
        if (!fields) return []
        return buildFormats(nickname ?? input.value.trim().replace(/\s+/g, " "), fields, timeZone.value, nickname)
    })
    const current = computed(() => formats.value.find((format) => format.id === activeFormat.value))

    const onTabKeydown = (event: KeyboardEvent) => {
        const ids = formats.value.map((format) => format.id)
        const i = ids.indexOf(activeFormat.value)
        const n = ids.length
        const moves: Record<string, number> = {
            ArrowRight: (i + 1) % n,
            ArrowLeft: (i - 1 + n) % n,
            Home: 0,
            End: n - 1,
        }
        const next = moves[event.key]
        if (next === undefined) return
        event.preventDefault()
        activeFormat.value = ids[next]
        document.getElementById(`cron-tab-${ids[next]}`)?.focus()
    }

    const setExpression = (cron: string) => {
        input.value = cron
        inputEl.value?.focus()
    }

    const trackCursor = () => {
        const el = inputEl.value
        if (!el) return
        const before = el.value.slice(0, el.selectionStart ?? 0)
        activeField.value = before.trimStart().split(/\s+/).length - 1
    }

    /* Mirror the expression in the builder when it fits one of its modes. */
    const single = (raw: string, min: number, max: number) =>
        /^\d+$/.test(raw) && Number(raw) >= min && Number(raw) <= max ? Number(raw) : null

    const syncBuilder = () => {
        const fields = result.value.fields
        if (!fields) return
        const { minute, hour, dayOfMonth, month, dayOfWeek } = fields
        if (!month.any) return
        const m = single(minute.raw, 0, 59)
        const h = single(hour.raw, 0, 23)
        const time = m !== null && h !== null ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}` : null
        const step = /^\*\/(\d+)$/.exec(minute.raw)
        if (hour.any && dayOfMonth.any && dayOfWeek.any) {
            if (minute.any || (step && [2, 3, 5, 10, 15, 20, 30].includes(Number(step[1])))) {
                builder.mode = "minutes"
                builder.interval = minute.any ? 1 : Number(step![1])
            } else if (m !== null) {
                builder.mode = "hourly"
                builder.minute = m
            }
            return
        }
        if (!time) return
        if (dayOfMonth.any && dayOfWeek.any) {
            builder.mode = "daily"
            builder.time = time
        } else if (dayOfMonth.any) {
            builder.mode = "weekly"
            builder.time = time
            builder.days = [...dayOfWeek.values].sort((a, b) => a - b)
        } else if (dayOfWeek.any && single(dayOfMonth.raw, 1, 31) !== null) {
            builder.mode = "monthly"
            builder.time = time
            builder.dayOfMonth = Number(dayOfMonth.raw)
        }
    }

    const applyBuilder = () => {
        const [hour, minute] = (builder.time || "00:00").split(":").map(Number)
        const clampMinute = Math.min(59, Math.max(0, Number(builder.minute) || 0))
        const clampDay = Math.min(31, Math.max(1, Number(builder.dayOfMonth) || 1))
        switch (builder.mode) {
            case "minutes":
                input.value = builder.interval === 1 ? "* * * * *" : `*/${builder.interval} * * * *`
                break
            case "hourly":
                input.value = `${clampMinute} * * * *`
                break
            case "daily":
                input.value = `${minute} ${hour} * * *`
                break
            case "weekly": {
                const days = [...builder.days].sort((a, b) => a - b)
                input.value = `${minute} ${hour} * * ${days.length ? compressDays(days) : "*"}`
                break
            }
            case "monthly":
                input.value = `${minute} ${hour} ${clampDay} * *`
                break
        }
    }

    /** [1,2,3,4,5] -> "1-5", [0,6] -> "0,6" */
    const compressDays = (days: number[]) => {
        const parts: string[] = []
        let i = 0
        while (i < days.length) {
            let j = i
            while (j + 1 < days.length && days[j + 1] === days[j] + 1) j++
            parts.push(j - i >= 2 ? `${days[i]}-${days[j]}` : days.slice(i, j + 1).join(","))
            i = j + 1
        }
        return parts.join(",")
    }

    const runFormatter = computed(
        () =>
            new Intl.DateTimeFormat("en-US", {
                timeZone: timeZone.value,
                weekday: "short",
                year: "numeric",
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hourCycle: "h23",
                timeZoneName: "short",
            }),
    )
    const formatRun = (date: Date) => runFormatter.value.format(date)

    const relativeFormatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" })
    const relative = (date: Date) => {
        const minutes = Math.round((date.getTime() - now.value.getTime()) / 60000)
        if (Math.abs(minutes) < 60) return relativeFormatter.format(minutes, "minute")
        const hours = Math.round(minutes / 60)
        if (Math.abs(hours) < 48) return relativeFormatter.format(hours, "hour")
        return relativeFormatter.format(Math.round(hours / 24), "day")
    }

    const copy = async (format: FormatOutput) => {
        if (!format.code) return
        try {
            await navigator.clipboard.writeText(format.code)
            copied.value = format.id
            setTimeout(() => {
                if (copied.value === format.id) copied.value = ""
            }, 1500)
        } catch {
            /* Clipboard blocked: the code stays selectable. */
        }
        const w = window as typeof window & { dataLayer?: object[] }
        w.dataLayer = w.dataLayer || []
        w.dataLayer.push({ event: "cron_tool_copy", cron_format: format.id })
    }

    /* State lives in the URL hash so a schedule can be shared: #cron=0+22+*+*+1-5&tz=Europe/Paris */
    const readHash = () => {
        const params = new URLSearchParams(window.location.hash.slice(1))
        const cron = params.get("cron")
        if (cron) input.value = cron
        const tz = params.get("tz")
        if (tz && zones.value.includes(tz)) timeZone.value = tz
    }

    /* Example links on the page only change the hash: load the expression and bring the tool into view. */
    const onHashChange = () => {
        readHash()
        rootEl.value?.scrollIntoView({ behavior: "smooth", block: "start" })
    }

    const writeHash = () => {
        const hash = cronHash(input.value.trim(), timeZone.value)
        if (window.location.hash !== hash) history.replaceState(history.state, "", hash)
    }

    let timer: ReturnType<typeof setInterval> | undefined

    onMounted(() => {
        const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
        const local = Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
        const list = intl.supportedValuesOf?.("timeZone") ?? []
        zones.value = ["UTC", ...list.filter((zone) => zone !== "UTC")]
        if (!zones.value.includes(local)) zones.value.push(local)
        timeZone.value = local
        readHash()
        window.addEventListener("hashchange", onHashChange)
        watch([input, timeZone], writeHash)
        watch(input, syncBuilder, { immediate: true })
        now.value = new Date()
        timer = setInterval(() => (now.value = new Date()), 30000)
        mounted.value = true
    })

    onBeforeUnmount(() => {
        window.removeEventListener("hashchange", onHashChange)
        clearInterval(timer)
    })
</script>

<style scoped lang="scss">
    .cron-tool {
        scroll-margin-top: 6rem;
        display: flex;
        flex-direction: column;
        gap: 1.25rem;
        text-align: left;
    }

    .visually-hidden {
        position: absolute;
        width: 1px;
        height: 1px;
        overflow: hidden;
        clip: rect(0 0 0 0);
        white-space: nowrap;
    }

    .editor {
        padding: 1.25rem 1.25rem 0.75rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.75rem;
        background: var(--ks-background-input, var(--ks-background-primary));
        transition: border-color 0.15s;

        &:focus-within {
            border-color: var(--ks-border-active);
        }

        &.invalid {
            border-color: var(--ks-border-alert-danger);
        }
    }

    .expression {
        width: 100%;
        padding: 0;
        border: 0;
        outline: none;
        background: transparent;
        color: var(--ks-content-primary);
        font-family: var(--ks-font-monospace), monospace;
        font-size: clamp(1.75rem, 6vw, 3rem);
        letter-spacing: 0.04em;
        text-align: center;
    }

    .field-legend {
        display: grid;
        grid-template-columns: repeat(5, 1fr);
        gap: 0.25rem;
        margin: 0.75rem 0 0;
        padding: 0;
        list-style: none;

        li {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0.125rem;
            padding: 0.375rem 0.25rem;
            border-radius: 0.5rem;
            color: var(--ks-content-tertiary);
            font-size: 0.75rem;
            text-align: center;
            transition: background 0.15s, color 0.15s;

            &.active {
                background: var(--ks-background-secondary);
                color: var(--ks-content-primary);
            }

            &.error {
                color: var(--ks-content-alert-danger);
            }
        }

        .token {
            max-width: 100%;
            overflow: hidden;
            font-family: var(--ks-font-monospace), monospace;
            font-size: 0.875rem;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
    }

    .description {
        max-width: none;
        min-height: 2.5rem;
        margin: 0;
        color: var(--ks-content-primary);
        font-size: 1.375rem;
        font-weight: 600;
        text-align: center;

        .error-text {
            color: var(--ks-content-alert-danger);
            font-size: 1rem;
            font-weight: 500;
        }
    }

    .presets {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 0.5rem;

        button {
            padding: 0.375rem 0.875rem;
            border: 1px solid var(--ks-border-primary);
            border-radius: 999px;
            background: var(--ks-background-primary);
            color: var(--ks-content-secondary);
            font-size: 0.875rem;
            cursor: pointer;

            &:hover,
            &.selected {
                border-color: var(--ks-border-active);
                color: var(--ks-content-primary);
            }
        }
    }

    .builder {
        margin: 0;
        padding: 0.875rem 1rem 1rem;
        border: 1px solid var(--ks-border-secondary);
        border-radius: 0.75rem;

        legend {
            float: none;
            width: auto;
            margin: 0;
            padding: 0 0.375rem;
            color: var(--ks-content-secondary);
            font-size: 0.8125rem;
            font-weight: 600;
        }
    }

    .builder-row {
        display: flex;
        flex-wrap: wrap;
        align-items: flex-end;
        gap: 0.75rem 1rem;

        label {
            display: flex;
            flex-direction: column;
            gap: 0.25rem;
            color: var(--ks-content-tertiary);
            font-size: 0.75rem;
        }
    }

    select,
    input[type="number"],
    input[type="time"] {
        min-height: 2.25rem;
        padding: 0.25rem 0.5rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        background: var(--ks-background-input, var(--ks-background-primary));
        color: var(--ks-content-primary);
        font-size: 0.875rem;
        color-scheme: light dark;
    }

    input[type="number"] {
        width: 5rem;
    }

    .days {
        display: flex;
        flex-wrap: wrap;
        gap: 0.375rem;
        margin-top: 0.75rem;

        label {
            padding: 0.25rem 0.625rem;
            border: 1px solid var(--ks-border-primary);
            border-radius: 0.5rem;
            color: var(--ks-content-secondary);
            font-size: 0.8125rem;
            cursor: pointer;
            user-select: none;

            &.checked {
                border-color: var(--ks-border-active);
                background: var(--ks-background-secondary);
                color: var(--ks-content-primary);
            }

            &:has(input:focus-visible) {
                outline: 2px solid var(--ks-border-active);
                outline-offset: 2px;
            }

            &:has(input:disabled) {
                cursor: default;
            }
        }

        input {
            position: absolute;
            opacity: 0;
            pointer-events: none;
        }
    }

    .panels {
        display: grid;
        grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
        gap: 1rem;

        @media (max-width: 991.98px) {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    .panel {
        padding: 1rem 1.125rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.75rem;
        background: var(--ks-background-primary);

        header {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 0.5rem;
            margin-bottom: 0.75rem;
        }

        .panel-title {
            margin: 0;
            color: var(--ks-content-primary);
            font-size: 1rem;
            font-weight: 600;
        }
    }

    .zone select {
        max-width: 13rem;
    }

    .runs ol {
        margin: 0;
        padding: 0;
        list-style: none;

        li {
            display: flex;
            justify-content: space-between;
            gap: 0.75rem;
            padding: 0.375rem 0;
            border-bottom: 1px solid var(--ks-border-secondary);
            font-size: 0.875rem;

            &:last-child {
                border-bottom: 0;
            }
        }

        time {
            color: var(--ks-content-primary);
            font-family: var(--ks-font-monospace), monospace;
            font-size: 0.8125rem;
        }

        .relative {
            flex-shrink: 0;
            color: var(--ks-content-tertiary);
        }
    }

    .tabs {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem;
        margin-bottom: 0.75rem;

        button {
            padding: 0.25rem 0.625rem;
            border: 1px solid transparent;
            border-radius: 0.5rem;
            background: transparent;
            color: var(--ks-content-secondary);
            font-size: 0.8125rem;
            cursor: pointer;

            &[aria-selected="true"] {
                border-color: var(--ks-border-active);
                background: var(--ks-background-secondary);
                color: var(--ks-content-primary);
            }
        }
    }

    .code {
        position: relative;

        pre {
            margin: 0;
            padding: 0.875rem 1rem;
            overflow-x: auto;
            border-radius: 0.5rem;
            background: var(--ks-background-secondary);
            color: var(--ks-content-primary);
            font-family: var(--ks-font-monospace), monospace;
            font-size: 0.8125rem;
            line-height: 1.5;
        }

        .copy {
            position: absolute;
            top: 0.5rem;
            right: 0.5rem;
            padding: 0.25rem 0.625rem;
            border: 1px solid var(--ks-border-primary);
            border-radius: 0.375rem;
            background: var(--ks-background-primary);
            color: var(--ks-content-primary);
            font-size: 0.75rem;
            cursor: pointer;
        }
    }

    .muted {
        margin: 0.75rem 0 0;
        color: var(--ks-content-secondary);
        font-size: 0.875rem;

        &.small {
            font-size: 0.8125rem;
        }
    }
</style>
