<template>
    <span
        class="league-icon"
        :style="{ width: `${size}px`, height: `${size}px` }"
        aria-hidden="true"
        v-html="ART[league]"
    />
</template>

<script setup lang="ts">
    import rookie from "./assets/leagues/rookie.svg?raw"
    import pro from "./assets/leagues/pro.svg?raw"
    import expert from "./assets/leagues/expert.svg?raw"
    import legend from "./assets/leagues/legend.svg?raw"
    import type { LeagueName } from "./types"

    withDefaults(defineProps<{ league: LeagueName; size?: number }>(), {
        size: 16,
    })

    const ART: Record<LeagueName, string> = {
        Rookie: rookie,
        Pro: pro,
        Expert: expert,
        Legend: legend,
    }
</script>

<style lang="scss" scoped>
    .league-icon {
        display: block;
        flex-shrink: 0;

        :deep(svg) {
            display: block;
            width: 100%;
            height: 100%;
        }
    }
</style>
