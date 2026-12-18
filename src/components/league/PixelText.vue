<template>
    <svg
        class="pixel-text"
        :viewBox="`0 0 ${width} 7`"
        :width="width * pixel"
        :height="7 * pixel"
        role="img"
        :aria-label="text"
        shape-rendering="crispEdges"
    >
        <rect
            v-for="(cell, i) in cells"
            :key="i"
            :x="cell[0]"
            :y="cell[1]"
            width="1"
            height="1"
            fill="currentColor"
        />
    </svg>
</template>

<script setup lang="ts">
    import { computed } from "vue"
    import { pixelLayout } from "./pixelFont"

    const props = withDefaults(
        defineProps<{ text: string; pixel?: number }>(),
        {
            pixel: 2,
        },
    )

    const layout = computed(() => pixelLayout(props.text))

    const cells = computed(() => layout.value.cells)
    const width = computed(() => layout.value.width)
</script>

<style scoped>
    .pixel-text {
        display: inline-block;
        vertical-align: middle;
        overflow: visible;
    }
</style>
