<template>
    <section class="resource-hero">
        <div class="container-xl">
            <div class="hero-inner">
                <div class="copy">
                    <h1>{{ section.heading }}</h1>
                    <p>{{ section.subtitle }}</p>
                </div>
                <label class="search">
                    <Magnify class="search-icon" />
                    <input
                        type="search"
                        v-model="query"
                        placeholder="Search resources…"
                        aria-label="Search resources"
                    />
                </label>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue"
    import Magnify from "vue-material-design-icons/Magnify.vue"

    type HeroCopy = { heading: string; subtitle: string }

    const props = defineProps<{
        sections: Record<string, HeroCopy>
        tag: string
    }>()

    const query = ref("")
    const activeTag = ref(props.tag)

    const section = computed(
        () => props.sections[activeTag.value] ?? props.sections[props.tag],
    )

    watch(query, (value) => {
        window.dispatchEvent(
            new CustomEvent("resources-search", { detail: value }),
        )
    })

    const handleTag = (e: Event) => {
        activeTag.value = (e as CustomEvent<string>).detail
    }

    onMounted(() => {
        const initial = new URL(window.location.href).searchParams.get("q")
        if (initial) query.value = initial
        window.addEventListener("resources-tag", handleTag)
    })

    onBeforeUnmount(() => {
        window.removeEventListener("resources-tag", handleTag)
    })
</script>

<style lang="scss" scoped>
    @use "/src/components/about/style/section" as *;

    .resource-hero {
        --gutter: clamp(1.5rem, 4vw, 3.5rem);
        --hero-inset: max(
            0px,
            calc(var(--gutter) - max(0px, (100vw - 1520px) / 2))
        );

        border-bottom: 1px solid var(--ks-border-primary);

        @include media-breakpoint-down(xl) {
            .container-xl {
                padding-inline: 0;
            }
        }
    }

    .hero-inner {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: end;
        gap: 1.5rem 3rem;
        padding: clamp(2.5rem, 4.5vw, 4rem) var(--hero-inset);

        @include media-breakpoint-down(xl) {
            padding-inline: var(--gutter);
        }

        @include media-breakpoint-down(lg) {
            grid-template-columns: minmax(0, 1fr);
        }
    }

    .copy {
        max-width: 46rem;
    }

    h1 {
        @include title;
        font-size: clamp(2.25rem, 3.6vw, 3rem);
        letter-spacing: -0.03em;
        color: var(--ks-content-primary);

        &::after {
            content: "";
            display: inline-block;
            width: 0.15em;
            height: 0.15em;
            margin-left: 0.05em;
            background: #fe0071;
        }
    }

    p {
        @include lead;
        margin-top: 1rem;
        font-size: $font-size-md;
    }

    .search {
        position: relative;
        display: flex;
        align-items: center;
        width: 22rem;
        max-width: 100%;
        height: 3rem;
        margin: 0;
        padding: 0 0.875rem 0 2.5rem;
        border: 1px solid var(--ks-border-primary);
        border-radius: 0.5rem;
        background: var(--ks-background-input);
        transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease;

        @include media-breakpoint-down(lg) {
            width: min(100%, 30rem);
        }

        &:focus-within {
            border-color: var(--ks-content-link);
            box-shadow: 0 0 0 3px rgba(94, 110, 212, 0.16);
        }

        .search-icon {
            position: absolute;
            left: 0.75rem;
            top: 50%;
            transform: translateY(-50%);
            color: var(--ks-content-tertiary);
            font-size: 1.25rem;
            pointer-events: none;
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

            &::-webkit-search-cancel-button {
                cursor: pointer;
            }
        }
    }
</style>
