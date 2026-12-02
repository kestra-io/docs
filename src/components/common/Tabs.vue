<template>
    <div class="container">
        <ul ref="list" class="tabs">
            <li
                v-for="[slug, category] in categories"
                :key="slug"
            >
                <a
                    class="tab"
                    :class="{ active: modelValue === slug }"
                    @click="select($event, slug)"
                    :href="`${rootHref}/${slug}`"
                    :role="navigate ? undefined : 'presentation'"
                >
                    {{ category }}
                </a>
            </li>
        </ul>
    </div>
</template>

<script setup lang="ts">
    import { nextTick, onMounted, ref, watch } from "vue"

    const props = withDefaults(
        defineProps<{
            modelValue: string
            categories: Map<string, string>
            rootHref: string
            // Follow the tab's href instead of filtering in place. Needed when the
            // target page ships its own copy (h1, subtitle, title, canonical):
            // a client-side swap would leave those pointing at the current tab.
            navigate?: boolean
        }>(),
        { navigate: false },
    )

    const emit = defineEmits<{
        (e: "update:modelValue", value: string): void
    }>()

    const select = (event: MouseEvent, slug: string) => {
        if (props.navigate) return
        event.preventDefault()
        emit("update:modelValue", slug)
    }

    const list = ref<HTMLUListElement | null>(null)

    const revealActive = () => {
        const el = list.value
        const active = el?.querySelector<HTMLElement>(".tab.active")
        if (!el || !active || el.scrollWidth <= el.clientWidth) return
        const padding = parseFloat(getComputedStyle(el).paddingLeft)
        const box = el.getBoundingClientRect()
        const tab = active.getBoundingClientRect()
        const left = tab.left - box.left
        const right = tab.right - box.right
        if (left < padding) el.scrollLeft += left - padding
        else if (right > -padding) el.scrollLeft += right + padding
    }

    onMounted(revealActive)
    watch(
        () => props.modelValue,
        () => nextTick(revealActive),
    )
</script>

<style lang="scss" scoped>
    .container {
        display: flex;
        justify-content: flex-start;
        margin-bottom: 1rem;

        @include media-breakpoint-down(md) {
            max-width: none;
        }
    }

    .tabs {
        display: flex;
        gap: 0.25rem;
        flex-wrap: wrap;
        list-style: none;
        padding: 0;
        margin: 0;

        @include media-breakpoint-down(md) {
            flex-wrap: nowrap;
            overflow-x: auto;
            scrollbar-width: none;
            scroll-snap-type: x proximity;
            scroll-padding-inline: 1rem;
            margin: -0.25rem calc(50% - 50vw) -0.75rem;
            padding: 0.25rem 1rem 0.75rem;
            mask-image: linear-gradient(
                to right,
                #000 calc(100% - 1rem),
                transparent
            );

            &::-webkit-scrollbar {
                display: none;
            }

            li {
                flex: none;
                scroll-snap-align: start;
            }
        }
    }

    .tab {
        display: inline-block;
        background: transparent;
        padding: 0.5rem 1.25rem;
        border-radius: 0.5rem;
        font-size: $font-size-sm;
        color: var(--ks-content-secondary);
        white-space: nowrap;
        transition: all 0.2s ease;
        border: 1px solid transparent;

        &:hover {
            color: var(--ks-content-primary);
        }

        &.active {
            background: var(--ks-background-body);
            color: var(--ks-content-primary);
            border: $block-border;
            box-shadow: 0 4px 10px #5E6ED429;
        }
    }
</style>
