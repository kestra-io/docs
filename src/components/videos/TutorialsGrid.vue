<template>
    <section class="band">
        <div class="container-xl">
            <div class="rails">
                <div class="tabs-band">
                    <Tabs
                        v-model="activeCategory"
                        :categories="categories"
                        root-href="/videos"
                    />
                </div>

                <div
                    v-if="featured"
                    class="featured"
                    @click="openVideoModal(featured)"
                >
                    <div class="featured-image">
                        <div class="frame">
                            <img
                                :src="featuredImage"
                                :alt="featured.title"
                                width="1280"
                                height="720"
                                loading="eager"
                                decoding="async"
                                @error="featuredImageFailed = true"
                            />
                            <span class="play-icon" aria-hidden="true"></span>
                        </div>
                    </div>
                    <div class="featured-text">
                        <small class="meta">
                            {{ featured.category }} •
                            {{ formatDate(featured.publicationDate) }} •
                            {{ featured.author }}
                        </small>
                        <h2 class="featured-title">{{ featured.title }}</h2>
                        <span class="more">
                            <span>Watch video</span>
                            <ArrowRight />
                        </span>
                    </div>
                </div>

                <ul class="cells">
                    <li v-for="video in visibleVideos" :key="video.url">
                        <VideosTutorialVideo
                            :video="video"
                            @click="openVideoModal(video)"
                        />
                    </li>
                </ul>

                <div v-if="hasMore" class="show-more">
                    <button @click="showMore" class="btn-ghost compact">
                        Show more
                    </button>
                </div>
            </div>
        </div>
    </section>

    <Modal v-model:show="videoVisible" class="video-modal">
        <div class="modal-header">
            <div class="video-wrapper">
                <iframe
                    v-if="videoVisible"
                    :src="`${visibleVideoData.iframeUrl}?autoplay=1`"
                    :title="visibleVideoData.title"
                    frameborder="0"
                    allow="
                        accelerometer;
                        autoplay;
                        clipboard-write;
                        encrypted-media;
                        gyroscope;
                        picture-in-picture;
                        web-share;
                    "
                    referrerpolicy="strict-origin-when-cross-origin"
                    allowfullscreen
                />
            </div>
        </div>
    </Modal>
</template>

<script setup lang="ts">
    import { computed, ref, watch } from "vue"
    import ArrowRight from "vue-material-design-icons/ArrowRight.vue"
    import { useYoutube } from "~/utils/useYoutube"
    import Tabs from "~/components/common/Tabs.vue"
    import Modal from "~/components/common/Modal.vue"
    import VideosTutorialVideo from "~/components/videos/TutorialVideo.vue"

    interface VideoData {
        title: string
        category: string
        url: string
        publicationDate?: string
        author: string
        isFeatured?: boolean
        iframeUrl?: string
        youtubeUrl?: string
        thumbnail?: string
    }

    const props = defineProps<{
        categories: Map<string, string>
        slug: string
        tutorialVideo?: { results: VideoData[] }
    }>()

    const { extractVideoId, getThumbnailUrl } = useYoutube()

    const videoVisible = ref(false)
    const visibleVideoData = ref<VideoData>({} as VideoData)
    const visibleCount = ref(9)
    const activeCategory = ref(props.slug)

    const categoryFilterMap: Record<string, string> = { Webinars: "Webinar" }

    function formatDate(date?: string): string {
        if (!date) return ""
        return new Intl.DateTimeFormat("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
        })
            .format(new Date(date))
            .replace(",", "")
    }

    function embedUrl(url: string): string {
        const videoId = extractVideoId(url)
        return videoId ? `https://www.youtube.com/embed/${videoId}` : ""
    }

    function openVideoModal(video: VideoData): void {
        videoVisible.value = true
        visibleVideoData.value = video
    }

    const videos = computed(() => {
        const label = props.categories.get(activeCategory.value) ?? ""
        const filter =
            activeCategory.value === "all"
                ? ""
                : (categoryFilterMap[label] ?? label)
        return (props.tutorialVideo?.results ?? [])
            .filter((item) => !filter || item.category === filter)
            .map((item) => ({
                ...item,
                iframeUrl: embedUrl(item.url),
                youtubeUrl: item.url,
                thumbnail: getThumbnailUrl(item.url) ?? "/logo.png",
            }))
    })

    const featured = computed(() => videos.value[0])
    const featuredImageFailed = ref(false)
    const featuredImage = computed(() => {
        const videoId = extractVideoId(featured.value?.url)
        return videoId && !featuredImageFailed.value
            ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`
            : featured.value?.thumbnail
    })
    const visibleVideos = computed(() =>
        videos.value.slice(1, visibleCount.value + 1),
    )
    const hasMore = computed(() => videos.value.length > visibleCount.value + 1)

    const showMore = () => {
        visibleCount.value += 9
    }

    watch(activeCategory, (slug) => {
        visibleCount.value = 9
        featuredImageFailed.value = false
        window.history.pushState(null, "", `/videos/${slug}`)
        document.title = `Videos: ${props.categories.get(slug)} | Kestra`
    })
</script>

<style lang="scss" scoped>
    @use "/src/components/about/style/section" as *;

    .band {
        --gutter: clamp(1.5rem, 4vw, 3.5rem);
        --cell: 1.5rem;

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

    .featured {
        display: grid;
        grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
        cursor: pointer;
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

            .play-icon {
                transform: translate(-50%, -50%) scale(1.08);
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
            position: relative;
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

    .play-icon {
        position: absolute;
        top: 50%;
        left: 50%;
        width: 4.5rem;
        height: 4.5rem;
        border-radius: 50%;
        background: rgba(10, 11, 13, 0.75);
        transform: translate(-50%, -50%);
        transition: transform 0.3s ease;

        &::before {
            content: "";
            position: absolute;
            top: 50%;
            left: 54%;
            width: 1.5rem;
            height: 1.625rem;
            background: #ffffff;
            clip-path: polygon(0 0, 100% 50%, 0 100%);
            transform: translate(-50%, -50%);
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
            font-size: $font-size-xs;
            color: var(--ks-content-tertiary);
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
            padding: var(--cell);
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

    .show-more {
        display: flex;
        justify-content: center;
        padding: var(--cell);
        border-top: 1px solid var(--ks-border-primary);
    }

    :deep(.modal-content) {
        background: transparent !important;
        box-shadow: none !important;
        width: min(92vw, 1280px) !important;
        overflow: visible !important;
    }

    .video-wrapper {
        position: relative;
        width: 100%;
        aspect-ratio: 16 / 9;
        overflow: hidden;
        box-shadow: 0 24px 64px rgba(0, 0, 0, 0.6);

        iframe {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            border: none;
            display: block;
        }
    }
</style>
