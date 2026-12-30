<template>
    <section class="band">
        <div class="container-xl">
            <div class="rails">
                <div class="band-head">
                    <h2>Video Tutorials</h2>
                    <a href="/videos" class="more">
                        <span>More Videos</span>
                        <ArrowRight />
                    </a>
                </div>

                <ul class="cells plain">
                    <li
                        v-for="video in videos"
                        :key="video.url"
                        class="video"
                        @click="openModal(video.youtubeUrl || video.url)"
                    >
                        <div class="img">
                            <img
                                :src="
                                    getThumbnailUrl(
                                        video.youtubeUrl || video.url,
                                    ) || '/logo.png'
                                "
                                :alt="video.title"
                            />
                            <span class="play-icon" aria-hidden="true"></span>
                        </div>
                        <div class="content">
                            <small class="meta">
                                {{ video.category }} •
                                {{ formatDate(video.publicationDate) }} •
                                {{ video.author }}
                            </small>
                            <h6 class="title">{{ video.title }}</h6>
                        </div>
                    </li>
                </ul>
            </div>
        </div>

        <div
            v-if="modalOpen"
            class="modal open"
            aria-hidden="false"
            @click.self="closeModal"
        >
            <div class="modal-overlay" @click="closeModal"></div>
            <div class="modal-content">
                <button
                    class="close-modal"
                    aria-label="Close modal"
                    @click="closeModal"
                >
                    ×
                </button>
                <div class="video-container">
                    <iframe
                        :src="currentVideoUrl"
                        title="Video Player"
                        frameborder="0"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowfullscreen
                    ></iframe>
                </div>
            </div>
        </div>
    </section>
</template>

<script setup lang="ts">
    import { ref, onMounted, onUnmounted } from "vue"
    import ArrowRight from "vue-material-design-icons/ArrowRight.vue"
    import { useYoutube } from "~/utils/useYoutube"

    const props = defineProps<{
        videos: any[]
    }>()

    const modalOpen = ref(false)
    const currentVideoUrl = ref("")
    const { getThumbnailUrl, extractVideoId } = useYoutube()

    const getEmbedUrl = (url: string) => {
        const videoId = extractVideoId(url)
        return videoId
            ? `https://www.youtube.com/embed/${videoId}?autoplay=1`
            : ""
    }

    const formatDate = (date: any) =>
        new Intl.DateTimeFormat("en-US", {
            month: "long",
            day: "numeric",
            year: "numeric",
        })
            .format(new Date(date))
            .replace(",", "")

    const openModal = (url: string) => {
        const embedUrl = getEmbedUrl(url)
        if (embedUrl) {
            currentVideoUrl.value = embedUrl
            modalOpen.value = true
            document.body.style.overflow = "hidden"
        }
    }

    const closeModal = () => {
        modalOpen.value = false
        currentVideoUrl.value = ""
        document.body.style.overflow = ""
    }

    const handleKeydown = (e: KeyboardEvent) => {
        if (e.key === "Escape" && modalOpen.value) {
            closeModal()
        }
    }

    onMounted(() => {
        document.addEventListener("keydown", handleKeydown)
    })

    onUnmounted(() => {
        document.removeEventListener("keydown", handleKeydown)
    })
</script>

<style lang="scss" scoped>
    @use "/src/components/about/style/section" as *;

    .more {
        @include arrow-link(".material-design-icon");
        font-size: $font-size-sm;
    }

    .band {
        .video {
            display: flex;
            flex-direction: column;
            cursor: pointer;

            .img {
                width: 100%;
                aspect-ratio: 16/9;
                border: $block-border;
                border-radius: 8px;
                overflow: hidden;
                position: relative;

                img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                    transition: transform 0.3s ease;
                }

                .play-icon {
                    position: absolute;
                    top: 50%;
                    left: 50%;
                    width: 3.5rem;
                    height: 3.5rem;
                    border-radius: 50%;
                    background: rgba(10, 11, 13, 0.75);
                    transform: translate(-50%, -50%);
                    transition: transform 0.3s ease;

                    &::before {
                        content: "";
                        position: absolute;
                        top: 50%;
                        left: 54%;
                        width: 1.125rem;
                        height: 1.25rem;
                        background: #ffffff;
                        clip-path: polygon(0 0, 100% 50%, 0 100%);
                        transform: translate(-50%, -50%);
                    }
                }
            }

            &:hover .img {
                img {
                    transform: scale(1.05);
                }

                .play-icon {
                    transform: translate(-50%, -50%) scale(1.08);
                }
            }

            .content {
                display: flex;
                flex-direction: column;

                .meta {
                    color: var(--ks-content-tertiary);
                    font-size: $font-size-xs;
                    margin-bottom: 0.25rem;
                }

                .title {
                    color: var(--ks-content-primary);
                    margin: 0;
                    transition: color 0.3s ease;
                }
            }

        }
    }

    .modal {
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        z-index: 1000;
        display: flex;
        align-items: center;
        justify-content: center;
        opacity: 0;
        pointer-events: none;
        transition: opacity 0.3s ease;

        &.open {
            opacity: 1;
            pointer-events: auto;
        }

        .modal-overlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            backdrop-filter: blur(4px);
        }

        .modal-content {
            position: relative;
            width: 90%;
            max-width: 900px;
            background: var(--ks-background-secondary);
            border-radius: 8px;
            padding: 1rem;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            z-index: 1001;

            .close-modal {
                position: absolute;
                top: -40px;
                right: -10px;
                background: none;
                border: none;
                color: $white;
                font-size: 2rem;
                cursor: pointer;
                line-height: 1;

                @include media-breakpoint-up(md) {
                    top: -40px;
                    right: -40px;
                }
            }
        }
    }
</style>
