<template>
    <span class="new-tag"><slot>New</slot></span>
</template>

<style lang="scss" scoped>
    .new-tag {
        position: relative;
        display: inline-block;
        padding: 1px 7px;
        font-family: $font-family-monospace;
        font-size: 0.6875rem;
        font-weight: 500;
        line-height: 1.5;
        letter-spacing: 0.08em;
        text-transform: uppercase;
        white-space: nowrap;
        color: var(--ks-content-primary);

        &::before {
            content: "";
            position: absolute;
            inset: 0;
            padding: 1px;
            border-radius: 6px;
            background: linear-gradient(90deg, #f62e76, #8405ff 55%, #2bc6ff);
            mask:
                linear-gradient(#000 0 0) content-box,
                linear-gradient(#000 0 0);
            mask-composite: exclude;
            pointer-events: none;
        }
    }
</style>
