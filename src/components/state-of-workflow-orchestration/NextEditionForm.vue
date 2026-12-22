<script lang="ts" setup>
    import { ref } from "vue"
    import newsletterSubmit from "~/utils/newsletterSubmit.js"

    const valid = ref(false)
    const message = ref(null)
    const newsletter = ref(null)

    function checkForm(e: Event) {
        newsletterSubmit({ newsletter, valid, message }, e)
    }
</script>

<template>
    <div class="next-edition">
        <h3 id="next-edition">Get the next edition</h3>
        <form
            ref="newsletter"
            class="subscription-box"
            aria-labelledby="next-edition"
            @submit.prevent="checkForm"
            novalidate
        >
            <input
                name="email"
                type="email"
                placeholder="you@company.com"
                aria-label="Email"
                required
            />
            <button type="submit" class="btn btn-sm btn-primary">
                Notify me
            </button>
        </form>
        <p
            v-if="message"
            class="message"
            :class="valid ? 'text-success' : 'text-danger'"
            v-html="message"
        />
    </div>
</template>

<style lang="scss" scoped>
    .next-edition {
        max-width: 32rem;

        h3 {
            margin: 0 0 0.75rem;
            font-size: $font-size-base;
            font-weight: 700;
            text-box: none;
        }
    }

    .subscription-box {
        display: flex;
        align-items: center;
        height: 48px;
        padding: 4px 5px 4px 14px;
        border-radius: 8px;
        background: var(--ks-background-input);
        border: 1px solid var(--ks-border-secondary);

        input {
            flex-grow: 1;
            min-width: 0;
            height: 100%;
            border: none;
            background: transparent;
            font-size: $font-size-sm;
            color: var(--ks-content-primary);
            outline: none;

            &::placeholder {
                color: var(--ks-content-tertiary);
            }
        }

        .btn {
            height: 100%;
            padding: 0 1.25rem;
            border-radius: 6px;
            font-weight: 600;
            display: flex;
            align-items: center;
        }
    }

    .message {
        margin: 0.5rem 0 0;
        font-size: $font-size-sm;
    }
</style>
