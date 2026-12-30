<template>
    <div
        :key="content"
        class="markdown-renderer"
        v-html="htmlContent"
        @click="handleCopyClick"
    />
</template>

<script lang="ts">
    import { warmHighlighter } from "~/markdown/marked-shiki"

    // Module scope, not setup: starts the Shiki fetch when this island's
    // chunk is evaluated, so its round trips overlap hydration.
    warmHighlighter()
</script>

<script lang="ts" setup>
    import { ref, watch } from "vue"
    import { getMarked } from "~/markdown/marked-shiki"
    import { handleCopyClick, injectCopyButtons } from "~/utils/code-copy"
    import { shiftHeadings } from "~/utils/shiftHeadings"

    const props = defineProps<{
        content: string
        copyable?: boolean
        // Level of the highest heading in the output, e.g. 2 when the markdown
        // is embedded under a page that already has its own <h1>. Headings
        // keep the levels of the markdown when unset.
        topHeadingLevel?: number
    }>()

    const htmlContent = ref<string>("")

    async function parseContent() {
        if (!props.content) {
            htmlContent.value = ""
            return
        }
        const parsed = await getMarked().parse(props.content)
        const html = props.topHeadingLevel
            ? shiftHeadings(parsed, props.topHeadingLevel)
            : parsed
        htmlContent.value = props.copyable ? injectCopyButtons(html) : html
    }

    watch(
        () => props.content,
        async () => {
            await parseContent()
        },
    )

    // Unlike MarkdownRenderer.vue — which parses in onMounted and shows a
    // skeleton until the client catches up — parse before the first render, on
    // the server as well as during hydration. The markdown is then part of the
    // server HTML and the hydrated vdom matches it, so the content neither
    // pops in late nor collapses to a skeleton (the main CLS source on plugin
    // pages). Top-level await makes this an async component: it must be
    // rendered under a <Suspense> boundary.
    await parseContent()
</script>

<style scoped lang="scss">
    @use "/src/assets/styles/markdown-renderer" as markdown;

    .markdown-renderer {
        @include markdown.markdown-renderer;
    }
</style>
