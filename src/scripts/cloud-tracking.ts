import posthog from "posthog-js"

/* Clicks on /cloud, sent to PostHog and GTM (dataLayer). A link or button is
 * tracked when it has both attributes:
 *   data-cloud-action    "trial", "talk" or "login"
 *   data-cloud-location  the page section it sits in ("hero", "closing"...)
 *
 * A "talk" link to an anchor on the page leads to the Cloud form, so it also
 * sends the form event. Submits are tracked in cloud/Form.vue. */

function track(event: string, properties: Record<string, string>) {
    posthog.capture(event, properties)
    ;(window.dataLayer = window.dataLayer || []).push({
        event,
        ...properties,
        noninteraction: false,
    })
}

document.addEventListener(
    "click",
    ({ target }) => {
        if (!(target instanceof Element)) return
        const cta = target.closest<HTMLElement>(
            "[data-cloud-action][data-cloud-location]",
        )
        if (!cta) return

        const action = cta.dataset.cloudAction!
        const location = cta.dataset.cloudLocation!
        track("web.cloud-signup.clicked", { action, location })

        if (action === "talk" && cta.getAttribute("href")?.startsWith("#")) {
            track("web.cloud-form.opened", { location })
        }
    },
    { capture: true, passive: true },
)
