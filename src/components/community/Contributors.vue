<template>
    <section class="contributors-wall">
        <div class="container-xl">
            <div ref="topOfSection" class="grid">
                <header class="head">
                    <h2>Our contributors</h2>
                </header>
                <ul>
                    <li
                        v-for="contributor in displayedContributors"
                        :key="contributor.name"
                    >
                        <a v-bind="linkFor(contributor.name)">
                            <span class="avatar">
                                <img
                                    width="64"
                                    height="64"
                                    loading="lazy"
                                    decoding="async"
                                    :src="avatarUrl(contributor.avatar)"
                                    alt=""
                                />
                                <LeagueIcon
                                    v-if="leagueOf(contributor.name)"
                                    :league="leagueOf(contributor.name)"
                                    :size="22"
                                    class="league"
                                />
                            </span>
                            <span class="name">{{ contributor.name }}</span>
                        </a>
                    </li>
                </ul>
                <div v-if="remaining > 0 || isExpanded" class="actions">
                    <button
                        v-if="remaining > 0"
                        type="button"
                        class="btn-ghost"
                        :disabled="isLoading"
                        @click="showMore"
                    >
                        {{ formatNumber(remaining) }} more contributors
                    </button>
                    <button
                        v-if="isExpanded"
                        type="button"
                        class="btn-ghost"
                        @click="collapse"
                    >
                        Show less
                    </button>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { computed, ref } from "vue"
    import { $fetchApiCached } from "~/utils/fetch"
    import type { Contributor } from "~/components/community/types"
    import { orderContributors } from "~/components/community/contributors"
    import LeagueIcon from "~/components/league/LeagueIcon.vue"
    import { profileHref, type LeagueName } from "~/components/league/types"

    const props = defineProps<{
        initial: Contributor[]
        total: number
        seed?: number
        leagues: Record<string, LeagueName>
    }>()

    // Each click reveals one more page, the size of the server-rendered set,
    // rather than the whole list of thousands at once.
    const pageSize = props.initial.length
    const all = ref<Contributor[]>()
    const shown = ref(pageSize)
    const isLoading = ref(false)
    const topOfSection = ref<HTMLElement>()

    const formatNumber = new Intl.NumberFormat("en-US").format

    const avatarUrl = (avatar: string) => {
        try {
            const url = new URL(avatar)
            url.searchParams.set("s", "128")
            return url.toString()
        } catch {
            return avatar
        }
    }

    const leagueOf = (name: string) => props.leagues[name.toLowerCase()]

    const linkFor = (name: string) =>
        leagueOf(name)
            ? { href: profileHref(name) }
            : {
                  href: `https://github.com/${name}`,
                  target: "_blank",
                  rel: "noopener",
              }

    const displayedContributors = computed(() =>
        (all.value ?? props.initial).slice(0, shown.value),
    )
    const remaining = computed(() =>
        Math.max((all.value?.length ?? props.total) - shown.value, 0),
    )
    const isExpanded = computed(() => shown.value > pageSize)

    const showMore = async () => {
        if (!all.value) {
            isLoading.value = true
            try {
                const data = await $fetchApiCached<Contributor[]>(
                    "/communities/github/contributors",
                )
                all.value = orderContributors(data, props.seed)
            } catch (error) {
                console.error("Could not load the full contributor list:", error)
                return
            } finally {
                isLoading.value = false
            }
        }
        shown.value += pageSize
    }

    const collapse = () => {
        shown.value = pageSize
        topOfSection.value?.scrollIntoView({
            behavior: "smooth",
            block: "start",
        })
    }
</script>

<style lang="scss" scoped>
    .contributors-wall {
        border-top: 1px solid var(--ks-border-primary);
        background: var(--ks-background-body);
    }

    .grid {
        --rule: 1px solid var(--ks-border-primary);
        --inset: clamp(1.5rem, 4vw, 3.5rem);

        border-inline: var(--rule);
        scroll-margin-top: 5rem;

        @include media-breakpoint-down(xl) {
            border-inline: 0;
        }
    }

    .head {
        padding: 7rem var(--inset) 4rem;

        @include media-breakpoint-down(md) {
            padding-block: 4.5rem 3rem;
        }

        h2 {
            margin: 0;
            font-size: clamp(2rem, 3.6vw, 3rem);
            font-weight: 600;
            letter-spacing: -0.02em;
            line-height: 1.1;
            color: var(--ks-content-primary);
        }
    }

    ul {
        position: relative;
        display: grid;
        grid-template-columns: repeat(9, minmax(0, 1fr));
        margin: 0;
        padding: 0;
        overflow: hidden;
        border-block: var(--rule);
        list-style: none;

        @include media-breakpoint-down(xl) {
            grid-template-columns: repeat(6, minmax(0, 1fr));
        }

        @include media-breakpoint-down(md) {
            grid-template-columns: repeat(4, minmax(0, 1fr));
        }

        @include media-breakpoint-down(sm) {
            grid-template-columns: repeat(3, minmax(0, 1fr));
        }
    }

    li {
        box-shadow:
            1px 0 0 var(--ks-border-primary),
            0 1px 0 var(--ks-border-primary);
    }

    a {
        position: relative;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.875rem;
        height: 100%;
        padding: 1.75rem 0.75rem 1.5rem;
        color: var(--ks-content-primary);
        text-decoration: none;
        transition: background-color 0.3s ease;

        &::before {
            content: "";
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            height: 2px;
            background: var(--ks-content-primary);
            transform: scaleX(0);
            transform-origin: left;
            transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1);
        }

        &:hover {
            background: var(--ks-background-secondary);

            &::before {
                transform: none;
            }
        }

        @include media-breakpoint-down(md) {
            gap: 0.625rem;
            padding-block: 1.25rem 1rem;
        }
    }

    .avatar {
        position: relative;
        display: block;

        img:not(.league-icon) {
            display: block;
            width: 4rem;
            height: 4rem;
            border-radius: 50%;
            background: var(--ks-background-tertiary);

            @include media-breakpoint-down(md) {
                width: 3.25rem;
                height: 3.25rem;
            }
        }

        .league {
            position: absolute;
            right: -0.25rem;
            bottom: -0.25rem;
        }
    }

    .name {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
        font-size: $font-size-sm;
        font-weight: 500;
    }

    .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: center;
        gap: 0.75rem;
        padding: 3rem var(--inset) 7rem;

        @include media-breakpoint-down(md) {
            padding-block: 2.5rem 4.5rem;
        }
    }
</style>
