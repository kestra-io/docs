<template>
    <section class="stories-filters">
        <div class="container-xl">
            <div class="rails">
                <div class="filter-bar">
                    <span class="stories-count">
                        {{ filteredStories.length }}
                        {{ filteredStories.length === 1 ? "story" : "stories" }}
                    </span>
                    <button
                        type="button"
                        class="filter-toggle"
                        :aria-expanded="filtersOpen"
                        aria-controls="story-filters"
                        @click="filtersOpen = !filtersOpen"
                    >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                            <path d="M4 7h16M7 12h10M10 17h4" />
                        </svg>
                        Filters
                        <span v-if="activeFilterCount" class="filter-badge">{{ activeFilterCount }}</span>
                    </button>
                    <div id="story-filters" class="filters" :class="{ 'is-open': filtersOpen }">
                        <select
                            v-model="activeIndustry"
                            class="filter-select"
                            :class="{ 'is-active': activeIndustry }"
                            aria-label="Filter by industry"
                        >
                            <option value="">Industries</option>
                            <option v-for="ind in industries" :key="ind" :value="ind">{{ ind }}</option>
                        </select>
                        <select
                            v-model="activeUseCase"
                            class="filter-select"
                            :class="{ 'is-active': activeUseCase }"
                            aria-label="Filter by use case"
                        >
                            <option value="">Use case</option>
                            <option v-for="uc in useCases" :key="uc" :value="uc">{{ uc }}</option>
                        </select>
                        <select
                            v-model="activeRegion"
                            class="filter-select"
                            :class="{ 'is-active': activeRegion }"
                            aria-label="Filter by region"
                        >
                            <option value="">Region</option>
                            <option v-for="reg in regions" :key="reg" :value="reg">{{ reg }}</option>
                        </select>
                        <select
                            v-model="activeCompanySize"
                            class="filter-select"
                            :class="{ 'is-active': activeCompanySize }"
                            aria-label="Filter by company size"
                        >
                            <option value="">Company size</option>
                            <option value="1–50">1–50</option>
                            <option value="51–500">51–500</option>
                            <option value="501–5,000">501–5,000</option>
                            <option value="5,000+">5,000+</option>
                        </select>
                        <button
                            v-if="hasActiveFilter"
                            type="button"
                            class="filter-clear"
                            @click="clearFilters"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                stroke-width="2.5"
                                stroke-linecap="round"
                                aria-hidden="true"
                            >
                                <path d="M18 6 6 18M6 6l12 12" />
                            </svg>
                            Clear all
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <section class="stories-section">
        <div class="container-xl">
            <div class="rails list">
                <article
                    v-for="(story, i) in filteredStories"
                    :key="story.id"
                    class="story"
                    :class="{ lead: i % 5 === 0, right: i % 5 === 2 || i % 5 === 4 }"
                >
                    <div class="body">
                        <div class="brand">
                            <span
                                class="tile"
                                :style="story.logoBackground ? { background: story.logoBackground } : undefined"
                            >
                                <img
                                    v-if="story.logoIcon || story.logo"
                                    :src="story.logoIcon ?? story.logo"
                                    alt=""
                                    loading="lazy"
                                />
                            </span>
                            {{ story.companyName || story.title }}
                        </div>
                        <p class="meta">{{ meta(story) }}</p>
                        <h2 class="headline">
                            <span v-if="kpis.get(story.id)" class="kpi">
                                <span v-html="kpis.get(story.id)!.value"></span>
                                {{ kpis.get(story.id)!.label }}.
                            </span>
                            {{ " " }}
                            <span class="title">{{ story.title }}</span>
                        </h2>
                        <a class="read stretched-link" :href="`/stories/${story.slug}`">
                            Read story <span class="arrow">→</span>
                        </a>
                    </div>
                    <div v-if="i % 5 === 0" class="media">
                        <img
                            :loading="i === 0 ? 'eager' : 'lazy'"
                            :src="story.heroImage"
                            alt=""
                            decoding="async"
                        />
                    </div>
                </article>

                <p v-if="filteredStories.length === 0" class="no-results">
                    No stories match the selected filters.
                </p>
            </div>
        </div>
    </section>
</template>

<script lang="ts" setup>
    import { ref, computed } from "vue"
    import { parseKpi } from "~/utils/stories"

    const props = defineProps<{
        stories: Story[]
    }>()

    const kpis = computed(() => new Map(props.stories.map((s) => [s.id, parseKpi(s.kpi1)])))

    const meta = (story: Story) =>
        [story.industry, story.useCaseShort].filter(Boolean).join(" / ")

    const activeIndustry = ref("")
    const activeRegion = ref("")
    const activeUseCase = ref("")
    const activeCompanySize = ref("")

    const filtersOpen = ref(false)

    const activeFilterCount = computed(
        () =>
            [activeIndustry, activeRegion, activeUseCase, activeCompanySize].filter(
                (filter) => filter.value,
            ).length,
    )

    const hasActiveFilter = computed(() => activeFilterCount.value > 0)

    function clearFilters() {
        activeIndustry.value = ""
        activeRegion.value = ""
        activeUseCase.value = ""
        activeCompanySize.value = ""
    }

    const industries = computed(() => {
        const set = new Set<string>()
        for (const s of props.stories) {
            if (s.industry) set.add(s.industry)
            if (s.industry2) set.add(s.industry2)
        }
        return Array.from(set).sort()
    })

    const regions = computed(() => {
        const set = new Set(props.stories.map((s) => s.region).filter(Boolean))
        return Array.from(set).sort()
    })

    const useCases = computed(() => {
        const set = new Set(props.stories.map((s) => s.useCaseShort).filter(Boolean))
        return Array.from(set).sort()
    })

    const filteredStories = computed(() => {
        return props.stories.filter((s) => {
            const industryMatch =
                !activeIndustry.value ||
                s.industry === activeIndustry.value ||
                s.industry2 === activeIndustry.value
            const regionMatch = !activeRegion.value || s.region === activeRegion.value
            const useCaseMatch = !activeUseCase.value || s.useCaseShort === activeUseCase.value
            const companySizeMatch =
                !activeCompanySize.value || s.companySize === activeCompanySize.value
            return industryMatch && regionMatch && useCaseMatch && companySizeMatch
        })
    })
</script>

<style scoped lang="scss">
    @use "/src/assets/styles/color-palette" as *;

    .stories-filters,
    .stories-section {
        border-bottom: 1px solid var(--ks-border-primary);
    }

    .container-xl {
        @include media-breakpoint-down(xl) {
            padding-inline: 0;
        }
    }

    .rails {
        border-inline: 1px solid var(--ks-border-primary);

        @include media-breakpoint-down(xl) {
            border-inline: 0;
        }
    }

    .filter-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem 1.5rem;
        padding: 1.25rem clamp(1.5rem, 4vw, 3.5rem);
    }

    .stories-count {
        flex-shrink: 0;
        font-size: 1.0625rem;
        font-weight: 600;
        color: var(--ks-content-primary);
    }

    .filter-toggle {
        display: none;
        align-items: center;
        gap: 0.5rem;
        padding: 0.5rem 0.875rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        background: var(--ks-background-input);
        font-size: 0.9375rem;
        font-weight: 500;
        color: var(--ks-content-primary);
        cursor: pointer;

        svg {
            width: 1rem;
            height: 1rem;
        }

        &[aria-expanded="true"],
        &:hover {
            border-color: var(--ks-content-link);
        }

        &:focus-visible {
            outline: 2px solid var(--ks-border-active);
            outline-offset: 2px;
        }

        @include media-breakpoint-down(md) {
            display: inline-flex;
        }
    }

    .filter-badge {
        display: inline-grid;
        place-items: center;
        min-width: 1.25rem;
        height: 1.25rem;
        padding-inline: 0.25rem;
        border-radius: 999px;
        background: var(--ks-content-link);
        font-size: 0.75rem;
        font-weight: 600;
        color: #ffffff;
    }

    .filters {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: flex-end;
        gap: 0.75rem;

        @include media-breakpoint-down(xl) {
            flex-basis: 100%;
            display: grid;
            grid-template-columns: repeat(4, minmax(0, 1fr));
            gap: 0.5rem;

            .filter-select {
                min-width: 0;
            }

            .filter-clear {
                grid-column: 1 / -1;
                justify-self: start;
            }
        }

        @include media-breakpoint-down(md) {
            display: none;
            grid-template-columns: repeat(2, minmax(0, 1fr));

            &.is-open {
                display: grid;
            }
        }
    }

    .filter-select {
        appearance: none;
        background: var(--ks-background-input);
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        padding: 0.6rem 2.5rem 0.6rem 1rem;
        font-size: 0.9375rem;
        font-weight: 500;
        color: var(--ks-content-primary);
        cursor: pointer;
        background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 24 24' fill='none' stroke='%2387858f' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'%3E%3C/polyline%3E%3C/svg%3E");
        background-repeat: no-repeat;
        background-position: right 0.875rem center;
        min-width: 10rem;
        transition: border-color 0.15s;

        &.is-active {
            border-color: var(--ks-border-active);
            font-weight: 600;
        }

        &:focus {
            outline: none;
            border-color: var(--ks-content-link);
        }

        &:hover {
            border-color: var(--ks-content-link);
        }
    }

    .filter-clear {
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        background: none;
        border: none;
        padding: 0.5rem 0.25rem;
        font-size: 0.9375rem;
        font-weight: 500;
        color: var(--ks-content-primary);
        text-decoration: underline;
        text-underline-offset: 3px;
        cursor: pointer;

        svg {
            width: 0.75rem;
            height: 0.75rem;
        }

        &:hover {
            color: var(--ks-content-link);
        }

        &:focus-visible {
            outline: 2px solid var(--ks-border-active);
            outline-offset: 2px;
            border-radius: 0.25rem;
        }
    }

    .list {
        display: grid;
        margin-bottom: -1px;
        grid-template-columns: repeat(2, minmax(0, 1fr));

        @include media-breakpoint-down(lg) {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    .story {
        position: relative;
        border-bottom: 1px solid var(--ks-border-primary);
        transition: background-color 0.2s;

        &.right {
            border-left: 1px solid var(--ks-border-primary);

            @include media-breakpoint-down(lg) {
                border-left: 0;
            }
        }

        &:hover,
        &:has(.stretched-link:focus-visible) {
            background: var(--ks-background-secondary);
        }

        &:has(.stretched-link:focus-visible) {
            outline: 2px solid var(--ks-border-active);
            outline-offset: -2px;
        }
    }

    .lead {
        grid-column: 1 / -1;
        display: grid;
        grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);

        @include media-breakpoint-down(lg) {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    .body {
        display: flex;
        flex-direction: column;
        gap: 1rem;
        padding: clamp(2.5rem, 5vw, 4.5rem) clamp(1.5rem, 4vw, 3.5rem);
    }

    .brand {
        display: flex;
        align-items: center;
        gap: 0.875rem;
        margin-bottom: auto;
        padding-bottom: 3rem;
        font-size: 1.25rem;
        font-weight: 700;
        color: var(--ks-content-primary);
    }

    .tile {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 3rem;
        height: 3rem;
        flex-shrink: 0;
        overflow: hidden;
        border-radius: 0.5rem;
        background: $base-grey-800;

        img {
            width: 100%;
            height: 100%;
            object-fit: contain;
            padding: 4px;
        }
    }

    .meta {
        margin: 0;
        font-family: $font-family-monospace;
        font-size: 0.75rem;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--ks-content-tertiary);
    }

    .headline {
        margin: 0;
        max-width: 34rem;
        font-size: clamp(1.5rem, 2.2vw, 2rem);
        font-weight: 600;
        line-height: 1.25;
        letter-spacing: -0.015em;
        text-wrap: pretty;

        .kpi {
            color: var(--ks-content-primary);
        }

        .title {
            color: var(--ks-content-tertiary);
        }
    }

    .read {
        align-self: flex-start;
        margin-top: 0.5rem;
        font-size: 0.9375rem;
        font-weight: 600;
        color: var(--ks-content-primary);
        text-decoration: underline;
        text-decoration-color: transparent;
        text-underline-offset: 0.25em;
        transition: text-decoration-color 0.2s ease;

        &::after {
            content: "";
            position: absolute;
            inset: 0;
        }

        &:focus-visible {
            outline: none;
        }

        .arrow {
            display: inline-block;
            transition: transform 0.2s ease;
        }

        .story:hover &,
        &:focus-visible {
            text-decoration-color: var(--ks-content-link);

            .arrow {
                transform: translateX(0.25em);
            }
        }
    }

    .media {
        align-self: center;
        padding: clamp(1.5rem, 3vw, 2.5rem);

        @include media-breakpoint-down(lg) {
            padding-top: 0;
        }

        img {
            display: block;
            width: 100%;
            aspect-ratio: 16 / 9;
            object-fit: cover;
            border-radius: 0.5rem;
        }
    }

    .no-results {
        grid-column: 1 / -1;
        margin: 0;
        padding: 4.5rem 0;
        text-align: center;
        font-size: 0.9375rem;
        color: var(--ks-content-tertiary);
    }
</style>
