<template>
    <article class="video" @click="emit('click')">
        <div class="thumbnail">
            <NuxtImg
                class="thumbnail-img"
                :src="thumbnailUrl"
                :alt="video.title"
                loading="lazy"
                densities="1x"
                sizes="sm:100vw md:50vw lg:33vw"
                @error="handleImageError"
            />
            <span class="play-icon" aria-hidden="true"></span>
        </div>
        <div class="content">
            <small class="meta">{{ meta }}</small>
            <h3 class="title">{{ video.title }}</h3>
        </div>
    </article>
</template>

<script setup lang="ts">
    import { computed, ref } from "vue"
    import { useYoutube } from "~/utils/useYoutube"

    interface VideoData {
        title: string
        category: string
        thumbnail?: string
        publicationDate?: string
        author: string
        youtubeUrl?: string
        videoId?: string
    }

    const props = defineProps<{
        video: VideoData
    }>()

    const emit = defineEmits<{
        (e: "click"): void
    }>()

    const { getThumbnailUrl, extractVideoId, isValidVideoId } = useYoutube()

    const hasImageFailed = ref(false)
    const DEFAULT_THUMBNAIL = "/logo.png"

    const videoId = computed(() => {
        const urlOrId = props.video.youtubeUrl || props.video.videoId
        if (!urlOrId) return null
        return isValidVideoId(urlOrId) ? urlOrId : extractVideoId(urlOrId)
    })

    const thumbnailUrl = computed(() =>
        hasImageFailed.value || !videoId.value
            ? DEFAULT_THUMBNAIL
            : getThumbnailUrl(videoId.value) || DEFAULT_THUMBNAIL,
    )

    const formattedDate = computed(() => {
        if (!props.video.publicationDate) return ""
        try {
            return new Intl.DateTimeFormat("en-US", {
                month: "long",
                day: "numeric",
                year: "numeric",
            })
                .format(new Date(props.video.publicationDate))
                .replace(",", "")
        } catch (e) {
            return props.video.publicationDate
        }
    })

    const meta = computed(() =>
        [props.video.category, formattedDate.value, props.video.author]
            .filter(Boolean)
            .join(" • "),
    )

    const handleImageError = () => (hasImageFailed.value = true)
</script>

<style lang="scss" scoped>
    .video {
        display: flex;
        flex-direction: column;
        cursor: pointer;

        .thumbnail {
            position: relative;
            width: 100%;
            aspect-ratio: 16 / 9;
            overflow: hidden;
            border: 1px solid var(--ks-border-primary);
            border-radius: 0.5rem;
            background-color: var(--ks-background-secondary);

            &-img {
                display: block;
                width: 100%;
                height: 100%;
                object-fit: cover;
                transition: transform 0.3s ease;
            }
        }

        &:hover {
            .thumbnail-img {
                transform: scale(1.05);
            }

            .play-icon {
                transform: translate(-50%, -50%) scale(1.08);
            }
        }

        .content {
            padding-top: 1rem;
        }

        .meta {
            display: block;
            margin: 0 0 0.375rem;
            font-size: $font-size-xs;
            color: var(--ks-content-tertiary);
        }

        .title {
            margin: 0;
            font-size: 1.125rem;
            font-weight: 600;
            line-height: 1.35;
            letter-spacing: -0.01em;
            text-wrap: pretty;
            color: var(--ks-content-primary);
        }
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
        pointer-events: none;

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
</style>
