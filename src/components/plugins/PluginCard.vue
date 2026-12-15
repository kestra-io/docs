<script setup lang="ts">
    import { computed } from "vue"
    import { slugify } from "~/utils/slugify"
    import { formatCategoryName } from "~/utils/plugins/pluginUtils"
    import ChevronRight from "vue-material-design-icons/ChevronRight.vue"

    const props = defineProps<{
        plugin: PluginInformation
    }>()

    const formatNumber = new Intl.NumberFormat("en-US").format

    const iconSrc = computed(() => {
        if (props.plugin.className) {
            return `/icons/${props.plugin.className}.svg`
        }
        return "/icon.svg"
    })

    const href = computed(() => {
        // Resolved by the page when it has the whole plugin list: a subgroup segment only
        // belongs in the URL when the plugin exposes more than one, otherwise it redirects.
        if (props.plugin.href) {
            return props.plugin.href
        }
        const base = `/plugins/${props.plugin.name}`
        if (props.plugin.subGroup === undefined || !props.plugin.subGroupTitle) {
            return base
        }
        return `${base}/${slugify(props.plugin.subGroupTitle)}`
    })
</script>

<template>
    <a :href="href">
        <div class="plugin">
            <div class="top-row">
                <div class="icon-content">
                    <img :src="iconSrc" :alt="props.plugin.title" loading="lazy" width="45" height="45" />
                </div>
                <div class="content">
                    <div class="title-row">
                        <h6>
                            {{ props.plugin.title?.replace(/\s*\(EE\)\s*$/i, "") }}
                        </h6>
                        <span
                            v-if="props.plugin.isEnterprise"
                            class="enterprise-badge"
                        >
                            Enterprise
                        </span>
                    </div>
                    <p v-if="props.plugin.description" class="description">
                        {{ props.plugin.description }}
                    </p>
                </div>
            </div>
            <div v-if="props.plugin.categories?.length" class="categories">
                <span
                    v-for="category in props.plugin.categories"
                    :key="category"
                    class="category-tag"
                >
                    {{ formatCategoryName(category) }}
                </span>
            </div>
            <div class="footer">
                <hr />
                <div class="bottom-row">
                    <div class="left">
                        <p v-if="props.plugin.elementCounts">
                            {{ props.plugin.elementCounts }} <span>tasks</span>
                        </p>
                        <p v-if="props.plugin.blueprints">
                            {{ formatNumber(props.plugin.blueprints) }}
                            <span>blueprints</span>
                        </p>
                    </div>
                    <ChevronRight />
                </div>
            </div>
        </div>
    </a>
</template>

<style scoped lang="scss">
    .plugin {
        height: 188px;
        border-radius: 12px;
        border: 1px solid var(--ks-border-secondary);
        padding: $rem-1;
        padding-bottom: 2px;
        background: var(--ks-background-primary);
        display: flex;
        flex-direction: column;
        gap: 0;
        box-shadow: 2px 3px 16px 0px var(--ks-shadows-light);
        transition: transform 0.4s ease-out;
        &:hover {
            border-color: var(--ks-border-active);
            transform: scale(1.01);
        }
        .top-row {
            display: flex;
            flex-direction: row;
            gap: $rem-1;
            margin-bottom: 1rem;
        }
        .icon-content {
            width: 60px;
            height: 60px;
            background: $white;
            border-radius: 8px;
            border: $block-border;
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            img {
                width: 45px;
                height: 45px;
            }
        }
        .content {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
            min-width: 0;
        }
        h6 {
            color: var(--ks-content-primary);
            font-size: $font-size-md;
            font-weight: 700;
            margin: 0;
            margin-right: 1rem;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }
        .categories {
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            width: 100%;
            margin-bottom: 0.5rem;
            .category-tag {
                display: inline-block;
                margin-right: 0.25rem;
                background: var(--ks-background-tag-category);
                color: var(--ks-content-tag-category);
                padding: 0.125rem 0.5rem;
                border-radius: 40px;
                font-size: $font-size-xs;
                font-weight: 600;
                white-space: nowrap;
                overflow: hidden;
                text-overflow: ellipsis;
            }
        }
        .description {
            color: var(--ks-content-secondary);
            font-size: $font-size-xs !important;
            line-height: $rem-1;
            margin: 0;
            overflow: hidden;
            display: -webkit-box;
            line-clamp: 2;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
        }
        hr {
            border: 1px solid var(--ks-border-secondary);
            margin: 0;
        }
        .footer {
            margin-top: auto;
            display: flex;
            flex-direction: column;
            gap: 0;
        }
        .bottom-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            color: var(--ks-background-secondary);
            height: 45px;
            .left {
                display: flex;
                gap: $rem-1;
                align-items: center;
                p {
                    margin: 0;
                    font-weight: 700;
                    font-size: $font-size-xs !important;
                    color: var(--ks-content-primary);
                }
                span {
                    color: var(--ks-content-primary);
                    margin-left: 2px;
                    font-weight: normal;
                }
            }
            :deep(svg) {
                font-size: $rem-1;
                color: var(--ks-content-link);
            }
        }
    }

    .title-row {
        display: flex;
        justify-content: space-between;
        align-items: center;
        .enterprise-badge {
            border-radius: 40px;
            font-size: $font-size-xs;
            background: var(--ks-background-tag-EE);
            color: var(--ks-content-tag-EE);
            padding: 0.15rem 0.5rem;
            font-weight: 600;
        }
    }
</style>

