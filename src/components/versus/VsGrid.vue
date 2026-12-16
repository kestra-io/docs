<template>
    <section class="band vs-list">
        <div class="container-xl">
            <div class="rails">
                <div class="tabs-band">
                    <Tabs
                        v-model="activeCategory"
                        :categories="vsTabs"
                        root-href="/vs#"
                    />
                </div>

                <ul v-if="filtered.length" class="cells">
                    <li v-for="entry in filtered" :key="entry.path">
                        <a :href="entry.path" class="vs-card">
                            <div class="pictos">
                                <div class="picto ks">
                                    <img :src="kestraIcon" alt="" />
                                </div>
                                <img class="vs-badge" :src="vsBadge" alt="" />
                                <div class="picto">
                                    <img :src="entry.monogram" alt="" loading="lazy" />
                                </div>
                            </div>
                            <p class="meta">{{ entry.category }}</p>
                            <h2 class="name">Kestra vs. {{ entry.competitorName }}</h2>
                            <p class="desc">{{ entry.shortDescription }}</p>
                            <span class="read">
                                Read comparison <span class="arrow">→</span>
                            </span>
                        </a>
                    </li>
                </ul>
                <p v-else class="empty">No tools match your search.</p>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue"
    import Tabs from "~/components/common/Tabs.vue"
    import { ALL_TOOLS, vsTabs, type VsCategory } from "./categories"

    const props = defineProps<{
        entries: {
            path: string
            competitorName: string
            category: VsCategory
            monogram: string
            shortDescription: string
        }[]
        kestraIcon: string
        vsBadge: string
    }>()

    const activeCategory = ref(ALL_TOOLS)
    const searchQuery = ref("")

    const filtered = computed(() => {
        const label = vsTabs.get(activeCategory.value)
        const q = searchQuery.value.trim().toLowerCase()
        return props.entries.filter(
            (entry) =>
                (activeCategory.value === ALL_TOOLS || entry.category === label) &&
                (!q || entry.competitorName.toLowerCase().includes(q)),
        )
    })

    const handleSearch = (e: Event) => {
        searchQuery.value = (e as CustomEvent<string>).detail ?? ""
    }

    watch(activeCategory, (slug) => {
        const { pathname, search } = window.location
        window.history.replaceState(
            window.history.state,
            "",
            slug === ALL_TOOLS ? pathname + search : `#/${slug}`,
        )
    })

    onMounted(() => {
        const hash = window.location.hash.replace(/^#\/?/, "")
        if (vsTabs.has(hash)) activeCategory.value = hash
        searchQuery.value =
            document.querySelector<HTMLInputElement>("[data-vs-search]")
                ?.value ?? ""
        window.addEventListener("vs-search", handleSearch)
    })

    onBeforeUnmount(() => {
        window.removeEventListener("vs-search", handleSearch)
    })
</script>

<style lang="scss" scoped>
    .vs-list {
        --cell: 2rem;

        @include media-breakpoint-down(md) {
            --cell: 1.5rem;
        }

        border-bottom: 1px solid var(--ks-border-primary);
    }

    .rails {
        position: relative;
        overflow: hidden;
        border-inline: 1px solid var(--ks-border-primary);

        @include media-breakpoint-down(xl) {
            border-inline: 0;
        }
    }

    .tabs-band {
        padding: 1rem var(--cell);
        border-bottom: 1px solid var(--ks-border-primary);

        :deep(.container) {
            max-width: none;
            margin: 0;
            padding: 0;
        }

        :deep(.tabs) {
            @include media-breakpoint-down(md) {
                padding-inline: var(--cell);
                scroll-padding-inline: var(--cell);
            }
        }
    }

    .cells {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        margin: 0 0 -1px;
        padding: 0;
        list-style: none;

        @include media-breakpoint-down(lg) {
            grid-template-columns: repeat(2, minmax(0, 1fr));
        }

        @include media-breakpoint-down(md) {
            grid-template-columns: minmax(0, 1fr);
        }

        > li {
            min-width: 0;
            border-bottom: 1px solid var(--ks-border-primary);
            transition: background-color 0.2s ease;

            &:hover {
                background: var(--ks-background-secondary);
            }

            @include media-breakpoint-up(md) {
                border-left: 1px solid var(--ks-border-primary);
            }

            &:nth-child(3n + 1) {
                @include media-breakpoint-up(lg) {
                    border-left: 0;
                }
            }

            &:nth-child(2n + 1) {
                @include media-breakpoint-between(md, lg) {
                    border-left: 0;
                }
            }
        }
    }

    .vs-card {
        display: flex;
        flex-direction: column;
        gap: 0.625rem;
        height: 100%;
        padding: 3.5rem var(--cell);
        text-decoration: none;

        @include media-breakpoint-down(md) {
            padding-block: 2rem;
        }
    }

    .pictos {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        margin-bottom: 1rem;
    }

    .picto {
        width: 3.5rem;
        height: 3.5rem;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        padding: 0.5rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        background: $white;

        img {
            display: block;
            max-width: 100%;
            max-height: 100%;
        }

        &.ks {
            padding: 0.25rem;
            overflow: hidden;

            img {
                width: 100%;
                height: 100%;
            }
        }
    }

    .vs-badge {
        display: block;
        width: 1.75rem;
        height: auto;
    }

    .name {
        margin: 0;
        font-size: 1.125rem;
        font-weight: 600;
        line-height: 1.35;
        color: var(--ks-content-primary);
    }

    .meta {
        margin: 0;
        font-family: $font-family-monospace;
        font-size: 0.75rem;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        color: var(--ks-content-tertiary);
    }

    .desc {
        margin: 0.25rem 0 0;
        font-size: $font-size-sm;
        line-height: 1.5;
        color: var(--ks-content-secondary);
        display: -webkit-box;
        -webkit-line-clamp: 3;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }

    .read {
        align-self: flex-start;
        margin-top: auto;
        padding-top: 1rem;
        font-size: 0.9375rem;
        font-weight: 600;
        color: var(--ks-content-primary);
        text-decoration: underline;
        text-decoration-color: transparent;
        text-underline-offset: 0.25em;
        transition: text-decoration-color 0.2s ease;

        .arrow {
            display: inline-block;
            transition: transform 0.2s ease;
        }

        .vs-card:hover &,
        .vs-card:focus-visible & {
            text-decoration-color: var(--ks-content-link);

            .arrow {
                transform: translateX(0.25em);
            }
        }
    }

    .empty {
        margin: 0;
        padding: 4rem var(--cell);
        text-align: center;
        font-size: $font-size-sm;
        color: var(--ks-content-secondary);
        border-bottom: 1px solid var(--ks-border-primary);
    }
</style>
