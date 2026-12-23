export const prerender = false

import type { APIRoute } from "astro"

const SITE = "https://kestra.io"

const api = (
    edition: "open-source" | "enterprise",
    name: string,
    spec: string,
) => ({
    anchor: `${SITE}/docs/api-reference/${edition}`,
    "service-desc": [
        {
            href: `${SITE}/${spec}`,
            type: "application/yaml",
            title: `OpenAPI specification of the Kestra ${name} REST API`,
        },
    ],
    "service-doc": [
        {
            href: `${SITE}/docs/api-reference/${edition}`,
            type: "text/html",
            title: `Kestra ${name} API reference`,
        },
    ],
})

export const GET: APIRoute = async () =>
    new Response(
        JSON.stringify({
            linkset: [
                api("open-source", "Open Source", "kestra.yml"),
                api("enterprise", "Enterprise", "kestra-ee.yml"),
            ],
        }),
        {
            headers: {
                "Content-Type":
                    'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
                "Cache-Control": "public, max-age=3600",
            },
        },
    )
