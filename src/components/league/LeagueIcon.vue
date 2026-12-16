<template>
    <svg
        class="league-icon"
        :class="metal"
        viewBox="0 0 40 40"
        :width="size"
        :height="size"
        aria-hidden="true"
    >
        <defs>
            <linearGradient :id="`lg-${metal}`" x1="0" y1="0" x2="1" y2="1">
                <stop
                    v-for="(color, i) in STOPS[metal]"
                    :key="i"
                    :offset="i / (STOPS[metal].length - 1)"
                    :stop-color="color"
                />
            </linearGradient>
        </defs>
        <path
            :d="HEX"
            :fill="`url(#lg-${metal})`"
            :stroke="EDGES[metal]"
            stroke-width="1.6"
            stroke-linejoin="round"
        />
        <path d="M20 4.5 L34 12.6 V19 H6 V12.6 Z" fill="#fff" opacity=".25" />
        <rect
            v-for="(cell, i) in CELLS"
            :key="i"
            :x="cell[0] - 3"
            :y="cell[1] - 3"
            width="6"
            height="6"
            rx="1.3"
            :transform="`rotate(45 ${cell[0]} ${cell[1]})`"
            :fill="i < pips ? '#fff' : EDGES[metal]"
            :fill-opacity="i < pips ? 1 : 0.28"
            :stroke="EDGES[metal]"
            :stroke-width="i < pips ? 0.8 : 0"
        />
    </svg>
</template>

<script setup lang="ts">
    import { computed } from "vue"
    import type { LeagueName } from "./types"

    const props = withDefaults(
        defineProps<{ league: LeagueName; size?: number }>(),
        {
            size: 16,
        },
    )

    const HEX = "M20 1.5 L36.5 11 V29 L20 38.5 L3.5 29 V11 Z"
    const CELLS = [
        [20, 20],
        [20, 6],
        [9, 13],
        [31, 13],
        [6, 20],
        [34, 20],
        [20, 34],
    ].map(([x, y]) => [20 + (x - 20) * 0.62, 20 + (y - 20) * 0.62])
    const METALS = {
        Rookie: "bronze",
        Pro: "silver",
        Expert: "gold",
        Legend: "diamond",
    } as const
    const PIPS = { Rookie: 1, Pro: 3, Expert: 5, Legend: 7 }
    const EDGES = {
        bronze: "#6b3a14",
        silver: "#5f6774",
        gold: "#8f6208",
        diamond: "#5a14d8",
    }
    const STOPS = {
        bronze: ["#ffd2a1", "#c27a3e", "#7a4419"],
        silver: ["#ffffff", "#c3c9d2", "#7d8693"],
        gold: ["#fff6c2", "#f5c242", "#a8730a"],
        diamond: ["#e6fcff", "#7fd8ff", "#a950ff", "#f62e76"],
    }

    const metal = computed(() => METALS[props.league])
    const pips = computed(() => PIPS[props.league])
</script>

<style lang="scss" scoped>
    .league-icon {
        display: block;
        flex-shrink: 0;
        overflow: visible;

        &.diamond {
            filter: drop-shadow(0 0 3px rgba(169, 80, 255, 0.6));
        }
    }
</style>
