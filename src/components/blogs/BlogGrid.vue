<template>
    <section class="band">
        <div class="container-xl">
            <div class="rails">
                <div class="tabs-band">
                    <Tabs
                        v-model="activeCategory"
                        :categories="allBlogCategories"
                        root-href="/blogs"
                    />
                </div>

                <a v-if="featured" :href="featured.path" class="featured">
                    <div class="featured-image">
                        <div class="frame">
                            <img
                                :src="featured.image"
                                :alt="featured.title"
                                width="1600"
                                height="900"
                                loading="eager"
                                decoding="async"
                            />
                        </div>
                    </div>
                    <div class="featured-text">
                        <small class="meta">
                            {{ featured.category }} •
                            {{ formatDate(featured.date) }}
                        </small>
                        <h2 class="featured-title">{{ featured.title }}</h2>
                        <span class="more">
                            <span>Read article</span>
                            <ArrowRight />
                        </span>
                    </div>
                </a>

                <ul class="cells">
                    <li v-for="blog in visibleBlogs" :key="blog.path">
                        <BlogCard :blog="blog" />
                    </li>
                </ul>

                <div v-if="overflowBlogs.length" class="show-more">
                    <button @click="showMore" class="btn-ghost compact">
                        Show more
                    </button>
                </div>

                <!-- The cards stop at visibleCount, so these keep every post one hop
                     from /blogs for crawlers without shipping 200 card subtrees. -->
                <ul
                    v-if="overflowBlogs.length"
                    class="overflow-links"
                    aria-hidden="true"
                >
                    <li v-for="blog in overflowBlogs" :key="blog.path">
                        <a :href="blog.path" tabindex="-1">{{ blog.title }}</a>
                    </li>
                </ul>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { ref, computed, watch } from 'vue'
    import ArrowRight from "vue-material-design-icons/ArrowRight.vue"
    import Tabs from '~/components/common/Tabs.vue'
    import BlogCard from './BlogCard.vue'
    import { allBlogCategories, ALL_NEWS, categoryMap } from "~/components/blogs/categories"
    import type { BlogCardEntry } from "~/components/blogs/types"

    const props = defineProps<{
        blogs: BlogCardEntry[]
        slug: string
    }>()

    const activeCategory = ref(props.slug || ALL_NEWS)
    const visibleCount = ref(9)

    const normalizedBlogs = computed(() => {
        return props.blogs.map(blog => ({
            ...blog,
            normalizedCategory: categoryMap[blog.category] || blog.category
        }))
    })

    const filteredBlogs = computed(() => {
        if (activeCategory.value === ALL_NEWS) {
            return normalizedBlogs.value
        }
        return normalizedBlogs.value.filter(blog => blog.normalizedCategory === allBlogCategories.get(activeCategory.value))
    })

    // Cap what is rendered: hiding the overflow with CSS instead still ships
    // ~200 card subtrees in the HTML, for Vue to hydrate on first paint.
    const featured = computed(() => filteredBlogs.value[0])
    const visibleBlogs = computed(() =>
        filteredBlogs.value.slice(1, visibleCount.value + 1),
    )
    const overflowBlogs = computed(() =>
        filteredBlogs.value.slice(visibleCount.value + 1),
    )

    watch(() => props.slug, (newSlug) => {
        activeCategory.value = newSlug || ALL_NEWS
    })

    watch(activeCategory, () => {
        // update the URL without reloading the page
        window.history.pushState(null, '', `/blogs/${activeCategory.value}`)
    })

    const showMore = () => {
        visibleCount.value += 9
    }

    const formatDate = (date: Date) =>
        new Intl.DateTimeFormat("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
        })
            .format(new Date(date))
            .replace(",", "")
</script>

<style lang="scss" scoped>
    @use "/src/components/about/style/section" as *;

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

    .featured {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
        color: inherit;
        text-decoration: none;
        border-bottom: 1px solid var(--ks-border-primary);
        transition: background-color 0.2s ease;

        @include media-breakpoint-down(lg) {
            grid-template-columns: minmax(0, 1fr);
        }

        &:hover {
            background: var(--ks-background-secondary);

            img {
                transform: scale(1.05);
            }

            .more {
                @include arrow-link-active(".material-design-icon");
            }
        }
    }

    .featured-image {
        padding: var(--cell);

        @include media-breakpoint-down(lg) {
            padding-bottom: 0;
        }

        .frame {
            overflow: hidden;
            border: 1px solid var(--ks-border-primary);
            border-radius: 0.5rem;
        }

        img {
            display: block;
            width: 100%;
            height: auto;
            aspect-ratio: 16 / 9;
            object-fit: cover;
            transition: transform 0.3s ease;
        }
    }

    .featured-text {
        display: flex;
        flex-direction: column;
        justify-content: center;
        align-items: flex-start;
        padding: var(--cell) var(--gutter);

        @include media-breakpoint-down(lg) {
            padding: var(--cell);
        }

        .meta {
            margin-bottom: 0.75rem;
        }

        .more {
            @include arrow-link(".material-design-icon");
            margin-top: 1.5rem;
            font-size: $font-size-sm;
        }
    }

    .featured-title {
        margin: 0;
        font-size: clamp(1.75rem, 2.4vw, 2.5rem);
        font-weight: 600;
        line-height: 1.12;
        letter-spacing: -0.03em;
        text-wrap: balance;
        color: var(--ks-content-primary);
    }

    .featured .meta {
        font-size: $font-size-xs;
        color: var(--ks-content-tertiary);
    }

    .show-more {
        display: flex;
        justify-content: center;
        padding: var(--cell);
        border-top: 1px solid var(--ks-border-primary);
    }

    // Crawlable, not rendered: `display: none` costs no layout, and the same
    // posts become real cards as soon as "Show more" is pressed.
    .overflow-links {
        display: none;
    }
</style>
