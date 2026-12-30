<template>
    <article class="story-card" @click="onCardClick">
        <div class="card-face">
            <div class="card-header">
                <div
                    class="card-logo"
                    :style="story.logoBackground ? { background: story.logoBackground } : undefined"
                >
                    <img
                        v-if="story.logoIcon || story.logo"
                        :src="story.logoIcon ?? story.logo"
                        :alt="displayName"
                        loading="lazy"
                    />
                    <span v-else class="card-initial">{{ initial }}</span>
                </div>
                <div class="card-info">
                    <a
                        ref="link"
                        :href="`/stories/${story.slug}`"
                        class="card-company stretched-link"
                    >
                        {{ displayName }}
                    </a>
                    <p v-if="shortDesc" class="card-short-desc">{{ shortDesc }}</p>
                </div>
            </div>

            <div class="card-bottom">
                <dl v-if="kpi" class="card-kpi">
                    <dt class="card-kpi-value" v-html="kpi.value"></dt>
                    <dd class="card-kpi-label">{{ kpi.label }}</dd>
                </dl>

                <div v-if="story.tasks?.length" class="card-tasks">
                    <div
                        v-for="task in story.tasks.slice(0, MAX_TASKS)"
                        :key="task"
                        class="task-icon-wrap"
                    >
                        <TaskIcon :cls="task" />
                    </div>
                    <span v-if="story.tasks.length > MAX_TASKS" class="task-more">
                        +{{ story.tasks.length - MAX_TASKS }}
                    </span>
                </div>
            </div>

            <div class="card-footer">
                <div class="card-industries">
                    <span class="card-industry">{{ story.industry }}</span>
                    <span v-if="story.industry2" class="card-industry">{{ story.industry2 }}</span>
                </div>
                <span class="card-read" aria-hidden="true">
                    Read story <span class="arrow">→</span>
                </span>
            </div>
        </div>
    </article>
</template>

<script setup lang="ts">
    import { computed, ref } from "vue"
    import TaskIcon from "~/components/common/TaskIcon.vue"
    import { parseKpi } from "~/utils/stories"

    const MAX_TASKS = 3

    const props = defineProps<{
        story: Story
    }>()

    const displayName = computed(() => props.story.companyName || props.story.title)
    const shortDesc = computed(() => props.story.tagline || props.story.excerpt)

    const initial = computed(() => {
        const name = props.story.companyName || props.story.title
        return name.charAt(0).toUpperCase()
    })

    const kpi = computed(() => parseKpi(props.story.kpi1))

    const link = ref<HTMLAnchorElement | null>(null)

    // The company name is the card's only link and its stretched overlay
    // covers the card, except the plugin icons (kept above it for their
    // tooltips). Forward those clicks to the link, modifiers included, so
    // the whole card keeps navigating as the old <a> root did.
    function onCardClick(event: MouseEvent) {
        const anchor = link.value
        if (!anchor || event.defaultPrevented) return
        if (event.target instanceof Node && anchor.contains(event.target)) return
        anchor.dispatchEvent(
            new MouseEvent("click", {
                cancelable: true,
                button: event.button,
                ctrlKey: event.ctrlKey,
                metaKey: event.metaKey,
                shiftKey: event.shiftKey,
                altKey: event.altKey,
            }),
        )
    }
</script>

<style scoped lang="scss">
    @use "/src/assets/styles/color-palette" as *;

    $card-radius: 0.5rem;

    .story-card {
        display: block;
        position: relative;
        height: 100%;
        border-radius: $card-radius;
        cursor: pointer;
        transition: transform 0.2s;

        &:has(.stretched-link:focus-visible) {
            outline: 2px solid var(--ks-border-active);
            outline-offset: 4px;
        }

        .card-face {
            transition:
                border-color 0.2s,
                box-shadow 0.2s;
        }

        &:hover,
        &:has(.stretched-link:focus-visible) {
            transform: translateY(-2px);

            .card-face {
                border-color: var(--ks-border-active);
                box-shadow: 0 8px 28px rgba($base-primary-500, 0.12);
            }
        }

        @media (prefers-reduced-motion: reduce) {
            transition: none;
        }
    }

    .stretched-link:focus-visible {
        outline: none;
    }

    .card-industries {
        display: flex;
        flex-wrap: wrap;
        gap: 0.25rem;
    }

    .card-industry {
        font-size: 0.75rem;
        font-weight: 600;
        line-height: 1rem;
        border-radius: 2.5rem;
        padding: 0.125rem 0.5rem;
        white-space: nowrap;
    }

    .card-face {
        position: relative;
        height: 100%;
        border-radius: $card-radius;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
        padding: 1.5rem;
        background: var(--ks-background-primary);
        border: 1px solid var(--ks-border-secondary);
        box-shadow: 2px 3px 16px rgba($base-primary-500, 0.1);
        color: var(--ks-content-primary);

        .card-industry {
            color: var(--ks-content-link);
            background: var(--ks-background-purple-light);
        }
    }

    .card-header {
        display: flex;
        gap: 1rem;
        align-items: center;
        padding: 0;
        background: none;
        border: 0;
    }

    .card-logo {
        width: 5rem;
        height: 5rem;
        border-radius: $card-radius;
        background: $base-grey-800;
        border: 1px solid var(--ks-border-secondary);
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        overflow: hidden;

        img {
            width: 100%;
            height: 100%;
            object-fit: contain;
            padding: 6px;
        }
    }

    .card-initial {
        font-size: 1.5rem;
        font-weight: 700;
        color: $base-primary-400;
        line-height: 1;
    }

    .card-info {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 0.25rem;
    }

    .card-company {
        font-size: 1.25rem;
        font-weight: 700;
        letter-spacing: -0.1px;
        line-height: 1.5rem;
        color: var(--ks-content-primary);
        text-decoration: none;
    }

    .card-short-desc {
        font-size: 0.875rem;
        line-height: 1.25rem;
        color: var(--ks-content-secondary);
        margin: 0;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }

    .card-bottom {
        margin-top: auto;
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1rem;
        padding-top: 1.25rem;
        border-top: 1px solid var(--ks-border-primary);
    }

    // A description list, so value and label stay separate lines once the
    // page is converted to Markdown (adjacent inline spans concatenate).
    .card-kpi {
        min-width: 0;
        margin: 0;
    }

    .card-kpi-value {
        font-size: 1.5rem;
        font-weight: 500;
        line-height: 2rem;
        letter-spacing: -0.02em;
        color: var(--ks-content-primary);
    }

    .card-kpi-label {
        min-height: 2.5rem;
        margin: 0;
        font-size: 0.875rem;
        line-height: 1.25rem;
        color: var(--ks-content-secondary);
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }

    .card-tasks {
        display: flex;
        flex-shrink: 0;
        gap: 0.5rem;
        align-items: center;
        position: relative;
        z-index: 2;
    }

    .task-icon-wrap {
        width: 1.25rem;
        height: 1.25rem;

        :deep(.icon-wrapper),
        :deep(.icon) {
            width: 100%;
            height: 100%;
        }

        :deep(img) {
            width: 100%;
            height: 100%;
            object-fit: contain;
        }
    }

    .task-more {
        font-size: 0.75rem;
        font-weight: 600;
        color: var(--ks-content-tertiary);
    }

    .card-footer {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        padding: 0;
        background: none;
        border: 0;
    }

    .card-read {
        font-size: 0.875rem;
        font-weight: 600;
        white-space: nowrap;
        color: var(--ks-content-primary);
        text-decoration: underline;
        text-decoration-color: transparent;
        text-underline-offset: 0.25em;
        transition: text-decoration-color 0.2s ease;

        .arrow {
            display: inline-block;
            transition: transform 0.2s ease;
        }

        .story-card:hover &,
        .story-card:has(.stretched-link:focus-visible) & {
            text-decoration-color: var(--ks-content-link);

            .arrow {
                transform: translateX(0.25em);
            }
        }
    }
</style>
