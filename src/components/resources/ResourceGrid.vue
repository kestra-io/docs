<template>
    <section class="band">
        <div class="container-xl">
            <div class="rails">
                <div class="tabs-band">
                    <Tabs
                        :model-value="activeTag"
                        @update:model-value="selectTag"
                        :categories="resourceTabs"
                        root-href="/resources"
                        :navigate="navigate"
                    />
                </div>

                <ul v-if="visibleResources.length" class="cells">
                    <li v-for="resource in visibleResources" :key="resource.path">
                        <ResourceCard :resource="resource" />
                    </li>
                </ul>
                <p v-else class="empty">No resources match your search.</p>

                <div v-if="overflowResources.length" class="show-more">
                    <button @click="showMore" class="btn-ghost compact">
                        Show more
                    </button>
                </div>

                <ul
                    v-if="overflowResources.length"
                    class="overflow-links"
                    aria-hidden="true"
                >
                    <li v-for="resource in overflowResources" :key="resource.path">
                        <a :href="resource.path" tabindex="-1">{{ resource.title }}</a>
                    </li>
                </ul>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue"
    import Tabs from "~/components/common/Tabs.vue"
    import ResourceCard from "./ResourceCard.vue"
    import { ALL_RESOURCES, resourceTabs, type ResourceTag } from "./tags"

    const PAGE_SIZE = 12

    const props = withDefaults(
        defineProps<{
            resources: {
                path: string
                title: string
                description?: string
                tag: ResourceTag
                image?: string
                date?: string
            }[]
            slug: string
            metaTitles?: Record<string, string>
            hubTags?: string[]
            navigate?: boolean
        }>(),
        { metaTitles: () => ({}), hubTags: () => [], navigate: false },
    )

    const activeTag = ref(props.slug || ALL_RESOURCES)
    const visibleCount = ref(PAGE_SIZE)
    const searchQuery = ref("")
    let fromHistory = false

    const matchesSearch = (resource: (typeof props.resources)[number]) => {
        const q = searchQuery.value.trim().toLowerCase()
        if (!q) return true
        return (
            resource.title.toLowerCase().includes(q) ||
            (resource.description?.toLowerCase().includes(q) ?? false) ||
            resource.tag.toLowerCase().includes(q)
        )
    }

    const filteredResources = computed(() => {
        const byTag =
            activeTag.value === ALL_RESOURCES
                ? props.resources
                : props.resources.filter((r) => r.tag === activeTag.value)
        return byTag.filter(matchesSearch)
    })

    const visibleResources = computed(() =>
        filteredResources.value.slice(0, visibleCount.value),
    )
    const overflowResources = computed(() =>
        filteredResources.value.slice(visibleCount.value),
    )

    const tagPath = (tag: string) =>
        tag === ALL_RESOURCES ? "/resources" : `/resources/${tag}`

    const syncHead = (tag: string) => {
        const metaTitle = props.metaTitles[tag]
        if (metaTitle) document.title = `${metaTitle} | Kestra`
        const canonical = document.querySelector<HTMLLinkElement>(
            'link[rel="canonical"]',
        )
        if (canonical) {
            canonical.href = new URL(tagPath(tag), canonical.href).href
        }
    }

    const selectTag = (tag: string) => {
        if (props.hubTags.includes(tag)) {
            window.location.assign(tagPath(tag))
            return
        }
        activeTag.value = tag
    }

    watch(activeTag, (tag) => {
        if (props.navigate) return
        visibleCount.value = PAGE_SIZE
        if (!fromHistory) {
            window.history.pushState(null, "", tagPath(tag))
        }
        fromHistory = false
        window.dispatchEvent(new CustomEvent("resources-tag", { detail: tag }))
        syncHead(tag)
    })

    const showMore = () => {
        visibleCount.value += PAGE_SIZE
    }

    const handleSearch = (e: Event) => {
        searchQuery.value = (e as CustomEvent<string>).detail ?? ""
    }

    const handlePopState = () => {
        const tag = decodeURIComponent(
            window.location.pathname.split("/").filter(Boolean)[1] ?? "",
        )
        const next = resourceTabs.has(tag) ? tag : ALL_RESOURCES
        if (next === activeTag.value) return
        fromHistory = true
        activeTag.value = next
    }

    onMounted(() => {
        const initial = new URL(window.location.href).searchParams.get("q")
        if (initial) searchQuery.value = initial
        window.addEventListener("resources-search", handleSearch)
        window.addEventListener("popstate", handlePopState)
    })

    onBeforeUnmount(() => {
        window.removeEventListener("resources-search", handleSearch)
        window.removeEventListener("popstate", handlePopState)
    })
</script>

<style lang="scss" scoped>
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

    .empty {
        margin: 0;
        padding: 4rem var(--cell);
        text-align: center;
        font-size: $font-size-sm;
        color: var(--ks-content-secondary);
        border-bottom: 1px solid var(--ks-border-primary);
    }

    .show-more {
        display: flex;
        justify-content: center;
        padding: var(--cell);
        border-top: 1px solid var(--ks-border-primary);
    }

    .overflow-links {
        display: none;
    }
</style>
