<template>
    <section class="band league-board">
        <div class="container-xl">
            <div class="rails">
                <div class="tabs-band">
                    <Tabs
                        :model-value="view"
                        :categories="VIEWS"
                        root-href="/community/league"
                        :hrefs="viewHrefs"
                        navigate
                    />
                    <form class="band-actions" method="get" action="/community/league">
                        <input
                            v-for="[name, value] in kept"
                            :key="name"
                            type="hidden"
                            :name="name"
                            :value="value"
                        />
                        <label class="search">
                            <Magnify class="search-icon" />
                            <input
                                name="q"
                                :value="query.q"
                                type="search"
                                maxlength="39"
                                pattern="[A-Za-z0-9\-]*"
                                placeholder="Find a GitHub handle"
                                aria-label="Find a GitHub handle"
                            />
                        </label>
                    </form>
                </div>

                <div class="board">
                    <div class="table-col">
                        <div class="league-chips" role="group" aria-label="Filter by league">
                            <a
                                class="chip"
                                :class="{ active: !query.league }"
                                :href="href({ league: undefined })"
                            >
                                All
                            </a>
                            <a
                                v-for="tier in tiers"
                                :key="tier.name"
                                class="chip"
                                :class="{ active: query.league === tier.name }"
                                :href="leagueHref(tier.name)"
                            >
                                <LeagueIcon :league="tier.name" :size="18" />
                                {{ tier.name }}
                                <span class="chip-count">{{
                                    formatNumber(counts[tier.name] ?? 0)
                                }}</span>
                            </a>
                        </div>
                        <div class="table-meta">
                            <span>{{ countNote }}</span>
                            <span>{{ periodNote }}</span>
                        </div>
                        <div v-if="data.standings.length" class="table-scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th class="rank">#</th>
                                        <template
                                            v-for="column in COLUMNS"
                                            :key="column.label"
                                        >
                                            <th
                                                v-if="!column.key"
                                                :class="column.cls"
                                            >
                                                {{ column.label }}
                                            </th>
                                            <th v-else :class="column.cls">
                                                <a
                                                    class="sort"
                                                    :class="{
                                                        on: sort === column.key,
                                                    }"
                                                    :href="sortHref(column.key)"
                                                    rel="nofollow"
                                                >
                                                    {{ column.label
                                                    }}<span class="arr">{{
                                                        arrow(column.key)
                                                    }}</span>
                                                </a>
                                            </th>
                                        </template>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="row in data.standings"
                                        :key="row.login"
                                        @click="openProfile($event, row.login)"
                                    >
                                        <td
                                            class="rank"
                                            :class="{ top: (position(row) ?? 99) <= 3 }"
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
                                                <span class="handle">{{
                                                    row.login
                                                }}</span>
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
                                        <td class="num hide-lg">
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
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p v-else class="empty">
                            {{
                                query.q
                                    ? `No contributor matches “${query.q}” in this view.`
                                    : "Nobody in this league has scored yet."
                            }}
                        </p>
                        <div class="table-foot">
                            <nav v-if="pages > 1" class="pager" aria-label="Pages">
                                <a
                                    v-if="page > 1"
                                    class="more"
                                    rel="prev"
                                    :href="href({ page: page - 1 })"
                                    >Previous</a
                                >
                                <span>Page {{ page }} of {{ pages }}</span>
                                <a
                                    v-if="page < pages"
                                    class="more"
                                    rel="next"
                                    :href="href({ page: page + 1 })"
                                    >Next</a
                                >
                            </nav>
                            <span
                                >Merged work only · Data as of
                                {{ shortDate(data.generatedFor) }}, updated
                                twice a day</span
                            >
                        </div>
                    </div>

                    <aside class="rail">
                        <div class="rail-sticky">
                            <div class="rail-block rail-leagues">
                                <div class="rail-head">
                                    <h2>Leagues</h2>
                                    <a
                                        v-if="query.league"
                                        class="reset"
                                        :href="href({ league: undefined })"
                                    >
                                        Show all
                                    </a>
                                </div>
                                <ul class="trophies">
                                    <li v-for="tier in tiers" :key="tier.name">
                                        <a
                                            class="trophy"
                                            :class="{
                                                active: query.league === tier.name,
                                                legend: tier.name === 'Legend',
                                            }"
                                            :href="leagueHref(tier.name)"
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
                                        </a>
                                    </li>
                                </ul>
                                <p class="rail-note">
                                    Your league is set by your XP over the
                                    last 12 months.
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
                        </div>
                    </aside>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { computed } from "vue"
    import Magnify from "vue-material-design-icons/Magnify.vue"
    import Slack from "vue-material-design-icons/Slack.vue"
    import Tabs from "~/components/common/Tabs.vue"
    import LeagueIcon from "./LeagueIcon.vue"
    import PixelText from "./PixelText.vue"
    import {
        boardHref,
        boardQueryParams,
        contributorCount,
        defaultDir,
        formatNumber,
        isRolling,
        PAGE_SIZE,
        profileHref,
        ROLLING_PERIODS,
        shortDate,
        type BoardQuery,
        type LeagueData,
        type LeagueName,
        type SortKey,
        type Standing,
    } from "./types"

    const props = defineProps<{
        data: LeagueData
        // The current season, like Q4 2026, named in its tab
        seasonId: string
        // season, 30d or 12m
        view: string
        // Filter, search, sort and page: the API applies them, the URL carries them
        query: BoardQuery
    }>()

    const COLUMNS: { key: SortKey | null; label: string; cls: string }[] = [
        { key: "login", label: "Contributor", cls: "contributor" },
        { key: null, label: "League", cls: "hide-md" },
        { key: "merged", label: "Merged", cls: "num hide-sm" },
        { key: "rate", label: "Merge rate", cls: "num hide-lg" },
        { key: "repos", label: "Repos", cls: "num hide-lg" },
        { key: "xp", label: "XP", cls: "num" },
    ]

    const rolling = isRolling(props.view)
    const VIEWS = new Map([
        ["season", props.seasonId],
        ["30d", ROLLING_PERIODS.get("30d")!],
        ["12m", ROLLING_PERIODS.get("12m")!],
    ])

    const viewHrefs = computed(
        () =>
            new Map(
                [...VIEWS.keys()].map((id) => [
                    id,
                    boardHref(id, { league: props.query.league }),
                ]),
            ),
    )

    const tiers = computed(() => props.data.leagues.slice().reverse())

    const counts = computed(() => props.data.leagueCounts)

    const sort = computed<SortKey>(() => props.query.sort ?? "xp")
    const dir = computed(() => props.query.dir ?? defaultDir(sort.value))
    const page = computed(() => props.query.page ?? 1)
    const pages = computed(() => Math.ceil(props.data.total / PAGE_SIZE))

    // The board's own parameters, kept when the search form is sent
    const kept = computed(() =>
        Object.entries(boardQueryParams(props.view, { ...props.query, q: undefined, page: undefined })),
    )

    // A link to this board with something changed; a new filter starts again from the first page
    const href = (change: BoardQuery) =>
        boardHref(props.view, { ...props.query, page: undefined, ...change })

    const leagueHref = (name: LeagueName) =>
        href({ league: props.query.league === name ? undefined : name })

    const sortHref = (key: SortKey) =>
        href(
            key === sort.value
                ? { sort: key, dir: dir.value === "asc" ? "desc" : "asc" }
                : { sort: key, dir: defaultDir(key) },
        )

    const arrow = (key: SortKey) =>
        sort.value !== key ? "↕" : dir.value === "asc" ? "↑" : "↓"

    const countNote = computed(() => {
        const { total, kpis } = props.data
        const filtered = props.query.league || props.query.q
        return contributorCount(total, filtered ? undefined : kpis.contributors)
    })

    const periodNote = computed(() => {
        const { season } = props.data
        const dates = `${shortDate(season.start)} – ${shortDate(season.end)}`
        return rolling ? `${season.id} · ${dates}` : `Season ${season.id} · ${dates}`
    })

    const openProfile = (event: MouseEvent, login: string) => {
        if ((event.target as HTMLElement).closest("a, button")) return
        if (getSelection()?.toString()) return
        const target = profileHref(login)
        if (event.metaKey || event.ctrlKey) window.open(target, "_blank")
        else window.location.assign(target)
    }

    const position = (row: Standing) =>
        props.query.league ? row.leagueRank : row.rank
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

    .pager {
        display: flex;
        align-items: center;
        gap: 0.75rem;
    }

    .chip,
    .trophy,
    .more,
    .reset {
        text-decoration: none;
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


    .handle {
        min-width: 0;

        @include media-breakpoint-down(sm) {
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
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
        text-align: center;
        padding: 0.125rem 0.375rem;
        border-radius: 0.25rem;
        font-size: 0.8125rem;
        color: var(--ks-content-tag-success);
        background: var(--ks-background-tag-success);

        &.low {
            color: var(--red-500);
            background: var(--ks-background-alert-danger);
        }

        html.dark &.low {
            color: var(--ks-content-alert-danger);
        }
    }

    .xp {
        font-weight: 600;
        color: var(--ks-content-link);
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

    .trophies {
        display: grid;
        gap: 0.5rem;
        margin: 0;
        padding: 0;
        list-style: none;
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
