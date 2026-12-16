<template>
    <img
        class="league-icon"
        :src="ART[league]"
        :width="size"
        :height="size"
        alt=""
        aria-hidden="true"
    />
</template>

<script setup lang="ts">
    import rookie from "./assets/leagues/rookie.svg?url"
    import pro from "./assets/leagues/pro.svg?url"
    import expert from "./assets/leagues/expert.svg?url"
    import legend from "./assets/leagues/legend.svg?url"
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
    }
</style>
