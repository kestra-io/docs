<template>
    <section class="band league-board">
        <div class="container-xl">
            <div class="rails">
                <div class="tabs-band">
                    <Tabs
                        v-model="period"
                        :categories="PERIODS"
                        root-href="/community/league#"
                    />
                    <div class="band-actions">
                        <label class="search">
                            <Magnify class="search-icon" />
                            <input
                                v-model="query"
                                type="search"
                                placeholder="Find a GitHub handle"
                                aria-label="Find a GitHub handle"
                            />
                        </label>
                    </div>
                </div>

                <div class="board">
                    <div class="table-col">
                        <div class="league-chips" role="group" aria-label="Filter by league">
                            <button
                                type="button"
                                class="chip"
                                :class="{ active: !league }"
                                :aria-pressed="!league"
                                @click="league = null"
                            >
                                All
                            </button>
                            <button
                                v-for="tier in tiers"
                                :key="tier.name"
                                type="button"
                                class="chip"
                                :class="{ active: league === tier.name }"
                                :aria-pressed="league === tier.name"
                                @click="
                                    league =
                                        league === tier.name ? null : tier.name
                                "
                            >
                                <LeagueIcon :league="tier.name" :size="18" />
                                {{ tier.name }}
                                <span class="chip-count">{{
                                    formatNumber(counts[tier.name] ?? 0)
                                }}</span>
                            </button>
                        </div>
                        <div class="table-meta">
                            <span
                                >{{ formatNumber(rows.length) }}
                                {{
                                    rows.length === 1
                                        ? "contributor"
                                        : "contributors"
                                }}</span
                            >
                            <span>{{ periodNote }}</span>
                        </div>
                        <div v-if="shown.length" class="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th class="rank">#</th>
                                        <th class="contributor">
                                            <button
                                                type="button"
                                                class="sort"
                                                :class="{
                                                    on: sortKey === 'login',
                                                }"
                                                @click="sortBy('login')"
                                            >
                                                Contributor<span class="arr">{{
                                                    arrow("login")
                                                }}</span>
                                            </button>
                                        </th>
                                        <th class="hide-md">League</th>
                                        <th class="num hide-sm">
                                            <button
                                                type="button"
                                                class="sort"
                                                :class="{
                                                    on: sortKey === 'merged',
                                                }"
                                                @click="sortBy('merged')"
                                            >
                                                Merged<span class="arr">{{
                                                    arrow("merged")
                                                }}</span>
                                            </button>
                                        </th>
                                        <th
                                            v-if="period !== 'season'"
                                            class="num hide-lg"
                                        >
                                            <button
                                                type="button"
                                                class="sort"
                                                :class="{
                                                    on: sortKey === 'rate',
                                                }"
                                                @click="sortBy('rate')"
                                            >
                                                Merge rate<span class="arr">{{
                                                    arrow("rate")
                                                }}</span>
                                            </button>
                                        </th>
                                        <th class="num hide-lg">
                                            <button
                                                type="button"
                                                class="sort"
                                                :class="{
                                                    on: sortKey === 'repos',
                                                }"
                                                @click="sortBy('repos')"
                                            >
                                                Repos<span class="arr">{{
                                                    arrow("repos")
                                                }}</span>
                                            </button>
                                        </th>
                                        <th class="num">
                                            <button
                                                type="button"
                                                class="sort"
                                                :class="{
                                                    on: sortKey === 'xp',
                                                }"
                                                @click="sortBy('xp')"
                                            >
                                                XP<span class="arr">{{
                                                    arrow("xp")
                                                }}</span>
                                            </button>
                                            <button
                                                type="button"
                                                class="xp-help"
                                                data-open-xp
                                                aria-label="How XP works"
                                            >
                                                ?
                                            </button>
                                        </th>
                                        <th
                                            v-if="period === 'month'"
                                            class="num hide-md"
                                        >
                                            Trend
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="row in shown"
                                        :key="row.login"
                                        @click="openProfile($event, row.login)"
                                    >
                                        <td
                                            class="rank"
                                            :class="{ top: position(row) <= 3 }"
                                        >
                                            {{ position(row) }}
                                        </td>
                                        <td class="contributor">
                                            <a
                                                class="who"
                                                :href="profileHref(row.login)"
                                            >
                                                <img
                                                    class="avatar"
                                                    :src="`https://avatars.githubusercontent.com/${row.login}?s=64`"
                                                    alt=""
                                                    loading="lazy"
                                                    width="32"
                                                    height="32"
                                                />
                                                <span class="who-text">
                                                    <span class="handle">{{
                                                        row.login
                                                    }}</span>
                                                    <span class="area">{{
                                                        AREAS[row.area] ??
                                                        "tools"
                                                    }}</span>
                                                </span>
                                            </a>
                                        </td>
                                        <td class="hide-md">
                                            <span
                                                class="league"
                                                :class="{
                                                    legend:
                                                        row.league === 'Legend',
                                                }"
                                            >
                                                <LeagueIcon
                                                    :league="row.league"
                                                    :size="18"
                                                />
                                                {{ row.league }}
                                            </span>
                                        </td>
                                        <td class="num hide-sm">
                                            {{ formatNumber(row.merged) }}
                                        </td>
                                        <td
                                            v-if="period !== 'season'"
                                            class="num hide-lg"
                                        >
                                            <span
                                                class="rate"
                                                :class="{
                                                    low:
                                                        row.rate != null &&
                                                        row.rate <
                                                            data.quality.floor,
                                                }"
                                            >
                                                {{
                                                    row.rate == null
                                                        ? "–"
                                                        : `${Math.round(row.rate * 100)}%`
                                                }}
                                            </span>
                                        </td>
                                        <td class="num hide-lg">
                                            {{ formatNumber(row.repos) }}
                                        </td>
                                        <td class="num xp">
                                            <PixelText
                                                :text="formatNumber(row.xp)"
                                            />
                                        </td>
                                        <td
                                            v-if="period === 'month'"
                                            class="num hide-md"
                                        >
                                            <NewTag v-if="trend(row).cls === 'new'" />
                                            <span
                                                v-else
                                                class="trend"
                                                :class="trend(row).cls"
                                                >{{ trend(row).label }}</span
                                            >
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p v-else class="empty">
                            {{
                                query
                                    ? `No contributor matches “${query}” in this view.`
                                    : "Nobody in this league has scored yet."
                            }}
                        </p>
                        <div class="table-foot">
                            <button
                                v-if="rows.length > limit"
                                type="button"
                                class="more"
                                @click="limit += PAGE"
                            >
                                Show
                                {{ Math.min(PAGE, rows.length - limit) }} more
                            </button>
                            <span
                                >Merged work only · Data as of
                                {{ shortDate(data.generated_for) }}, updated
                                twice a day</span
                            >
                        </div>
                    </div>

                    <aside class="rail">
                        <div class="rail-sticky">
                            <div class="rail-block rail-leagues">
                                <div class="rail-head">
                                    <h2>Leagues</h2>
                                    <button
                                        v-if="league"
                                        type="button"
                                        class="reset"
                                        @click="league = null"
                                    >
                                        Show all
                                    </button>
                                </div>
                                <ul class="trophies">
                                    <li v-for="tier in tiers" :key="tier.name">
                                        <button
                                            type="button"
                                            class="trophy"
                                            :class="{
                                                active: league === tier.name,
                                                legend: tier.name === 'Legend',
                                            }"
                                            :aria-pressed="league === tier.name"
                                            @click="
                                                league =
                                                    league === tier.name
                                                        ? null
                                                        : tier.name
                                            "
                                        >
                                            <LeagueIcon
                                                :league="tier.name"
                                                :size="
                                                    tier.name === 'Legend'
                                                        ? 44
                                                        : 36
                                                "
                                            />
                                            <span class="trophy-text">
                                                <b>{{ tier.name }}</b>
                                                <small>{{
                                                    tier.min
                                                        ? `${tier.min} XP and up`
                                                        : "First merged work"
                                                }}</small>
                                            </span>
                                            <span class="count">{{
                                                formatNumber(
                                                    counts[tier.name] ?? 0,
                                                )
                                            }}</span>
                                        </button>
                                    </li>
                                </ul>
                                <p class="rail-note">
                                    Your league is set by your XP over the last
                                    12 months.
                                </p>
                                <button
                                    type="button"
                                    class="xp-btn"
                                    data-open-xp
                                >
                                    <PixelText text="XP" />
                                    How XP works
                                </button>
                                <a
                                    class="xp-btn slack-btn"
                                    href="https://kestra.io/slack"
                                    target="_blank"
                                    rel="noopener"
                                >
                                    <Slack title="" />
                                    Questions? Join our Slack
                                </a>
                            </div>
                            <div v-if="data.promoted.length" class="rail-block">
                                <div class="rail-head">
                                    <h2>Promoted in the last 30 days</h2>
                                </div>
                                <ul class="promoted">
                                    <li
                                        v-for="p in data.promoted.slice(0, 8)"
                                        :key="p.login"
                                    >
                                        <span class="promo-avatar">
                                            <img
                                                :src="`https://avatars.githubusercontent.com/${p.login}?s=64`"
                                                alt=""
                                                width="28"
                                                height="28"
                                                loading="lazy"
                                            />
                                            <LeagueIcon
                                                :league="p.league"
                                                :size="16"
                                            />
                                        </span>
                                        <a
                                            :href="profileHref(p.login)"
                                            >{{ p.login }}</a
                                        >
                                        <small>to {{ p.league }}</small>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { computed, onMounted, ref, watch } from "vue"
    import Magnify from "vue-material-design-icons/Magnify.vue"
    import Slack from "vue-material-design-icons/Slack.vue"
    import Tabs from "~/components/common/Tabs.vue"
    import LeagueIcon from "./LeagueIcon.vue"
    import PixelText from "./PixelText.vue"
    import NewTag from "~/components/common/NewTag.vue"
    import {
        formatNumber,
        profileHref,
        shortDate,
        type LeagueData,
        type LeagueName,
        type Period,
        type Standing,
    } from "./types"

    const props = defineProps<{ data: LeagueData }>()

    const PAGE = 25
    const PERIODS = new Map<Period, string>([
        ["month", "Last 30 days"],
        ["season", "Season"],
        ["all", "12 months"],
    ])
    const AREAS: Record<string, string> = {
        core: "core",
        plugin: "plugins",
        blueprint: "blueprints",
        docs: "docs",
        community: "community",
    }

    type SortKey = "login" | "merged" | "rate" | "repos" | "xp"

    const period = ref<Period>("month")
    const league = ref<LeagueName | null>(null)
    const query = ref("")
    const sortKey = ref<SortKey>("xp")
    const sortDir = ref<"asc" | "desc">("desc")
    const limit = ref(PAGE)

    const tiers = computed(() => props.data.leagues.slice().reverse())

    const counts = computed(() =>
        props.data.standings[period.value].reduce(
            (acc, row) => ({ ...acc, [row.league]: (acc[row.league] ?? 0) + 1 }),
            {} as Partial<Record<LeagueName, number>>,
        ),
    )

    const rows = computed(() => {
        const q = query.value.trim().toLowerCase()
        const dir = sortDir.value === "asc" ? 1 : -1
        const key =
            period.value === "season" && sortKey.value === "rate"
                ? "xp"
                : sortKey.value
        return props.data.standings[period.value]
            .filter(
                (r) =>
                    (!league.value || r.league === league.value) &&
                    (!q || r.login.toLowerCase().includes(q)),
            )
            .sort((a, b) => {
                if (key === "login")
                    return (
                        dir *
                        a.login.localeCompare(b.login, "en", {
                            sensitivity: "base",
                        })
                    )
                const va = a[key]
                const vb = b[key]
                if (va == null || vb == null)
                    return va == null ? (vb == null ? a.rank - b.rank : 1) : -1
                return va === vb ? a.rank - b.rank : dir * (va - vb)
            })
    })

    const shown = computed(() => rows.value.slice(0, limit.value))

    const periodNote = computed(() => {
        const { month, season } = props.data
        if (period.value === "month")
            return `${shortDate(month.start)} – ${shortDate(month.end)}, compared with the 30 days before`
        if (period.value === "season")
            return `Season ${season.id} · ${shortDate(season.start)} – ${shortDate(season.end)}`
        return "Rolling 12 months, which also sets your league"
    })

    const openProfile = (event: MouseEvent, login: string) => {
        if ((event.target as HTMLElement).closest("a, button")) return
        if (getSelection()?.toString()) return
        const href = profileHref(login)
        if (event.metaKey || event.ctrlKey) window.open(href, "_blank")
        else window.location.assign(href)
    }

    const position = (row: Standing) =>
        league.value ? row.league_rank : row.rank

    const trend = (row: Standing) => {
        const prev = league.value ? row.prev_league_rank : row.prev_rank
        const pos = position(row)
        if (prev == null) return { cls: "new", label: "new" }
        if (prev > pos)
            return {
                cls: "up",
                label: `▲ ${Math.min(prev - pos, 99)}${prev - pos > 99 ? "+" : ""}`,
            }
        if (prev < pos) return { cls: "down", label: `▼ ${pos - prev}` }
        return { cls: "same", label: "=" }
    }

    const sortBy = (key: SortKey) => {
        if (sortKey.value === key)
            sortDir.value = sortDir.value === "asc" ? "desc" : "asc"
        else {
            sortKey.value = key
            sortDir.value = key === "login" ? "asc" : "desc"
        }
    }

    const arrow = (key: SortKey) =>
        sortKey.value !== key ? "↕" : sortDir.value === "asc" ? "↑" : "↓"

    watch([period, league, query], () => {
        limit.value = PAGE
    })

    onMounted(() => {
        const hash = window.location.hash.replace(/^#\/?/, "") as Period
        if (PERIODS.has(hash)) period.value = hash
    })
</script>

<style lang="scss" scoped>
    .league-board {
        --cell: 2rem;

        @include media-breakpoint-down(md) {
            --cell: 1.25rem;
        }

        border-block: 1px solid var(--ks-border-primary);
    }

    .rails {
        position: relative;
        border-inline: 1px solid var(--ks-border-primary);

        @include media-breakpoint-down(xl) {
            border-inline: 0;
        }
    }

    .tabs-band {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 1rem var(--cell);
        border-bottom: 1px solid var(--ks-border-primary);

        :deep(.container) {
            max-width: none;
            width: auto;
            margin: 0;
            padding: 0;

            @include media-breakpoint-down(md) {
                width: 100%;
            }
        }
    }

    .search {
        position: relative;
        display: flex;
        align-items: center;
        width: min(100%, 18rem);
        height: 2.5rem;
        padding: 0 0.75rem 0 2.25rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        background: var(--ks-background-input);
        transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease;

        &:focus-within {
            border-color: var(--ks-content-link);
            box-shadow: 0 0 0 3px rgba(94, 110, 212, 0.16);
        }

        :deep(.search-icon) {
            position: absolute;
            left: 0.625rem;
            width: 1.125rem;
            height: 1.125rem;
            display: flex;
            color: var(--ks-content-tertiary);
            pointer-events: none;

            svg {
                width: 100%;
                height: 100%;
            }
        }

        input {
            flex: 1;
            min-width: 0;
            height: 100%;
            border: 0;
            outline: 0;
            background: transparent;
            color: var(--ks-content-primary);
            font-size: $font-size-sm;

            &::placeholder {
                color: var(--ks-content-tertiary);
            }
        }

        @include media-breakpoint-down(md) {
            flex: 1;
            width: auto;
            min-width: 0;
        }
    }

    .board {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 22rem;

        @include media-breakpoint-down(lg) {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    .table-col {
        min-width: 0;
    }

    .table-meta,
    .table-foot {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem 1rem;
        padding: 1rem var(--cell);
        font-size: $font-size-sm;
        color: var(--ks-content-tertiary);
    }

    .table-meta {
        border-bottom: 1px solid var(--ks-border-primary);
    }

    .table-foot {
        border-top: 1px solid var(--ks-border-primary);
        margin-top: -1px;

        a {
            color: var(--ks-content-link);
        }
    }

    .more {
        padding: 0.375rem 0.875rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.375rem;
        background: var(--ks-background-body);
        color: var(--ks-content-primary);
        font-size: $font-size-sm;
        font-weight: 600;

        &:hover {
            border-color: var(--ks-border-secondary);
        }
    }

    .table-scroll {
        overflow-x: auto;
    }

    table {
        width: 100%;
        border-collapse: collapse;
        font-variant-numeric: tabular-nums;
    }

    th,
    td {
        padding: 0.875rem 1rem;
        border-bottom: 1px solid var(--ks-border-primary);
        white-space: nowrap;
        text-align: left;

        &:first-child {
            padding-left: var(--cell);
        }

        &:last-child {
            padding-right: var(--cell);
        }
    }

    th {
        font-size: 0.8125rem;
        font-weight: 500;
        color: var(--ks-content-tertiary);
    }

    td {
        font-size: 0.9375rem;
        color: var(--ks-content-primary);
    }

    tbody tr {
        cursor: pointer;
        transition: background-color 0.2s ease;

        &:hover {
            background: var(--ks-background-secondary);
        }
    }

    .num {
        text-align: right;
    }

    .sort {
        all: unset;
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
        cursor: pointer;

        &:hover,
        &.on {
            color: var(--ks-content-primary);
        }

        &:focus-visible {
            outline: 2px solid var(--ks-content-link);
            outline-offset: 2px;
            border-radius: 2px;
        }

        .arr {
            font-size: 0.75rem;
            opacity: 0.45;
        }

        &.on .arr {
            opacity: 1;
            color: var(--ks-content-link);
        }
    }

    .rank {
        width: 3.5rem;
        font-family: $font-family-monospace;
        color: var(--ks-content-tertiary);

        &.top {
            color: var(--ks-content-primary);
            font-weight: 600;
        }
    }

    .who {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        text-decoration: none;

        &:hover .handle {
            text-decoration: underline;
            text-underline-offset: 0.2em;
        }
    }

    .avatar {
        width: 2rem;
        height: 2rem;
        border-radius: 50%;
        background: var(--ks-background-tertiary);
        flex-shrink: 0;
    }

    .who-text {
        display: grid;
        min-width: 0;
        line-height: 1.3;
    }

    .handle {
        @include media-breakpoint-down(sm) {
            overflow: hidden;
            text-overflow: ellipsis;
        }

        font-weight: 600;
        color: var(--ks-content-primary);
    }

    .contributor {
        @include media-breakpoint-down(sm) {
            width: 100%;
            max-width: 0;
        }
    }

    .area {
        font-size: 0.8125rem;
        color: var(--ks-content-tertiary);
    }

    .league {
        display: inline-flex;
        align-items: center;
        gap: 0.5rem;
        color: var(--ks-content-secondary);

        &.legend {
            font-weight: 700;
            background: linear-gradient(90deg, #2fa8ff, #a950ff, #f62e76);
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
        }
    }

    .rate {
        display: inline-block;
        min-width: 3rem;
        padding: 0.125rem 0.375rem;
        border-radius: 0.25rem;
        font-size: 0.8125rem;
        color: var(--ks-content-tag-success);
        background: var(--ks-background-tag-success);

        &.low {
            color: var(--ks-content-alert-danger);
            background: var(--ks-background-alert-danger);
        }
    }

    .xp {
        font-weight: 600;
        color: var(--ks-content-link);
    }

    .trend {
        font-family: $font-family-monospace;
        font-size: 0.8125rem;

        &.up {
            color: var(--ks-content-alert-success);
        }

        &.down {
            color: var(--ks-content-alert-danger);
        }

        &.same {
            color: var(--ks-content-tertiary);
        }
    }

    .empty {
        margin: 0;
        padding: 4rem var(--cell);
        text-align: center;
        font-size: $font-size-sm;
        color: var(--ks-content-secondary);
    }

    .rail {
        border-left: 1px solid var(--ks-border-primary);

        @include media-breakpoint-down(lg) {
            border-left: 0;
            border-top: 1px solid var(--ks-border-primary);
        }
    }

    .rail-sticky {
        position: sticky;
        top: 4.5rem;

        @include media-breakpoint-down(lg) {
            position: static;
        }
    }

    .rail-block {
        padding: 1.5rem var(--cell);

        & + & {
            border-top: 1px solid var(--ks-border-primary);
        }
    }

    .rail-head {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 1rem;

        h2 {
            margin: 0;
            font-family: $font-family-monospace;
            font-size: 0.75rem;
            font-weight: 500;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            color: var(--ks-content-tertiary);
        }
    }

    .reset {
        border: 0;
        padding: 0;
        background: none;
        font-size: $font-size-sm;
        font-weight: 600;
        color: var(--ks-content-link);
    }

    .trophies,
    .promoted {
        display: grid;
        gap: 0.5rem;
        margin: 0;
        padding: 0;
        list-style: none;
    }

    .promoted {
        gap: 0.75rem;
    }

    .trophy {
        display: grid;
        grid-template-columns: 3rem minmax(0, 1fr) auto;
        align-items: center;
        gap: 0.75rem;
        width: 100%;
        padding: 0.75rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        background: var(--ks-background-body);
        color: var(--ks-content-primary);
        text-align: left;
        transition:
            border-color 0.2s ease,
            background-color 0.2s ease;

        :deep(.league-icon) {
            justify-self: center;
        }

        &:hover {
            border-color: var(--ks-border-secondary);
        }

        &.legend {
            background:
                linear-gradient(
                    100deg,
                    rgba(127, 216, 255, 0.12),
                    rgba(169, 80, 255, 0.14),
                    rgba(246, 46, 118, 0.12)
                ),
                var(--ks-background-body);
        }

        &.active {
            border-color: var(--ks-content-link);
            box-shadow: 0 0 0 3px rgba(94, 110, 212, 0.16);
        }

        &:focus-visible {
            outline: 2px solid var(--ks-content-link);
            outline-offset: 2px;
        }
    }

    .trophy-text {
        display: grid;
        line-height: 1.3;

        b {
            font-weight: 600;
        }

        small {
            font-size: 0.8125rem;
            color: var(--ks-content-tertiary);
        }
    }

    .count {
        font-family: $font-family-monospace;
        font-size: $font-size-sm;
        color: var(--ks-content-secondary);
    }

    .rail-note {
        margin: 1rem 0 0;
        font-size: 0.8125rem;
        color: var(--ks-content-tertiary);

        ~ .xp-btn {
            justify-content: center;
            width: 100%;
            margin-top: 0.75rem;
        }

        ~ .slack-btn {
            margin-top: 0.5rem;
            text-decoration: none;

            :deep(.material-design-icon) {
                display: flex;
                color: var(--ks-content-tertiary);
            }
        }
    }

    .band-actions {
        display: flex;
        align-items: center;
        gap: 0.75rem;

        @include media-breakpoint-down(md) {
            width: 100%;

            .search {
                width: 100%;
            }
        }
    }

    .xp-btn {
        display: inline-flex;
        align-items: center;
        gap: 0.625rem;
        height: 2.5rem;
        padding: 0 0.875rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        background: var(--ks-background-body);
        color: var(--ks-content-primary);
        font-size: $font-size-sm;
        font-weight: 600;
        white-space: nowrap;
        transition: border-color 0.2s ease;

        :deep(.pixel-text) {
            color: var(--ks-content-link);
        }

        &:hover {
            border-color: var(--ks-border-secondary);
        }
    }

    .xp-help {
        display: inline-grid;
        place-items: center;
        width: 1.125rem;
        height: 1.125rem;
        margin-left: 0.375rem;
        padding: 0;
        border: 1px solid var(--ks-border-secondary);
        border-radius: 50%;
        background: transparent;
        color: var(--ks-content-tertiary);
        font-size: 0.6875rem;
        font-weight: 700;
        line-height: 1;
        vertical-align: middle;

        &:hover {
            border-color: var(--ks-content-link);
            color: var(--ks-content-link);
        }
    }

    .promoted li {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        font-size: $font-size-sm;

        .promo-avatar {
            position: relative;
            flex: none;
            width: 1.75rem;
            height: 1.75rem;

            img {
                display: block;
                width: 100%;
                height: 100%;
                border-radius: 50%;
                border: 1px solid var(--ks-border-primary);
            }

            :deep(.league-icon) {
                position: absolute;
                right: -0.375rem;
                bottom: -0.25rem;
            }
        }

        a {
            font-weight: 600;
            color: var(--ks-content-primary);
        }

        small {
            margin-left: auto;
            color: var(--ks-content-tertiary);
        }
    }

    .hide-md {
        @include media-breakpoint-down(md) {
            display: none;
        }
    }

    .league-chips {
        display: none;

        @include media-breakpoint-down(lg) {
            display: flex;
            gap: 0.5rem;
            overflow-x: auto;
            padding: 0.875rem var(--cell);
            border-bottom: 1px solid var(--ks-border-primary);
            scrollbar-width: none;
        }
    }

    .chip {
        display: inline-flex;
        flex-shrink: 0;
        align-items: center;
        gap: 0.375rem;
        height: 2.25rem;
        padding: 0 0.75rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 99px;
        background: var(--ks-background-body);
        font-size: $font-size-sm;
        font-weight: 600;
        color: var(--ks-content-primary);

        &.active {
            border-color: var(--ks-content-link);
            background: var(--ks-background-secondary);
        }
    }

    .chip-count {
        font-weight: 400;
        font-variant-numeric: tabular-nums;
        color: var(--ks-content-tertiary);
    }

    .rail-leagues {
        @include media-breakpoint-down(lg) {
            display: none;
        }
    }

    .hide-lg {
        @include media-breakpoint-down(lg) {
            display: none;
        }
    }

    .hide-sm {
        @include media-breakpoint-down(sm) {
            display: none;
        }
    }
</style>
