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

    const props = withDefaults(
        defineProps<{ text: string; pixel?: number }>(),
        {
            pixel: 2,
        },
    )

    const GLYPHS: Record<string, string[]> = {
        "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
        "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
        "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
        "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
        "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
        "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
        "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
        "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
        "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
        "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
        X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
        P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
        "%": ["##..#", "##..#", "...#.", "..#..", ".#...", "#..##", "#..##"],
        ",": ["..", "..", "..", "..", "..", ".#", "#."],
        "-": ["...", "...", "...", "###", "...", "...", "..."],
        "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
        " ": ["..", "..", "..", "..", "..", "..", ".."],
    }

    const layout = computed(() => {
        const cells: [number, number][] = []
        let x = 0
        for (const char of props.text.toUpperCase()) {
            const glyph = GLYPHS[char]
            if (!glyph) continue
            glyph.forEach((row, y) => {
                ;[...row].forEach((dot, dx) => {
                    if (dot === "#") cells.push([x + dx, y])
                })
            })
            x += glyph[0].length + 1
        }
        return { cells, width: Math.max(1, x - 1) }
    })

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
