<script lang="ts" setup>
    import { computed, ref } from "vue"
    import newsletterSubmit from "~/utils/newsletterSubmit.js"

    const valid = ref(false)
    const message = ref<string | null>(null)
    const newsletter = ref(null)

    const messageText = computed(() =>
        message.value
            ? new DOMParser()
                  .parseFromString(message.value, "text/html")
                  .body.textContent?.trim()
            : "",
    )

    function checkForm(e: Event) {
        newsletterSubmit({ newsletter, valid, message }, e)
    }
</script>

<template>
    <div class="next-edition">
        <h2 id="next-edition">Get the next edition</h2>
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
            <button type="submit" class="btn-solid compact">Notify me</button>
        </form>
        <p
            v-if="messageText"
            class="message"
            :class="valid ? 'text-success' : 'text-danger'"
        >
            {{ messageText }}
        </p>
    </div>
</template>

<style lang="scss" scoped>
    .next-edition {
        width: 100%;
        max-width: 30rem;

        h2 {
            margin: 0 0 1.5rem;
            font-size: clamp(1.75rem, 2.5vw, 2.25rem);
            font-weight: 600;
            line-height: 1.15;
            letter-spacing: -0.02em;
            color: var(--ks-content-primary);
        }
    }

    .subscription-box {
        display: flex;
        align-items: center;
        gap: 0.5rem;
        padding: 0.375rem 0.375rem 0.375rem 1rem;
        border-radius: 0.625rem;
        background: var(--ks-background-input);
        border: 1px solid var(--ks-border-secondary);
        transition: border-color 0.15s ease;

        &:focus-within {
            border-color: var(--ks-border-active);
        }

        input {
            flex-grow: 1;
            min-width: 0;
            padding: 0;
            border: none;
            background: transparent;
            font-size: $font-size-base;
            color: var(--ks-content-primary);
            outline: none;

            &::placeholder {
                color: var(--ks-content-tertiary);
            }

            &:-webkit-autofill {
                -webkit-text-fill-color: var(--ks-content-primary);
                caret-color: var(--ks-content-primary);
                transition: background-color 600000s 0s;
            }
        }

        button {
            border: none;
        }
    }

    .message {
        margin: 0.75rem 0 0;
        font-size: $font-size-sm;
    }
</style>
