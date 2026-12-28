export const prerender = false

import type { APIRoute } from "astro"

const SITE = "https://kestra.io"

const catalog = {
    specVersion: "1.0",
    host: {
        displayName: "Kestra",
        identifier: "did:web:kestra.io",
    },
    entries: [
        {
            identifier: "urn:air:kestra.io:server:docs",
            displayName: "Kestra Docs MCP Server",
            type: "application/mcp-server-card+json",
            url: `${SITE}/.well-known/mcp/server-card.json`,
            representativeQueries: [
                "find the Kestra plugin for Slack notifications",
                "what properties does the Kestra Python script task accept",
                "validate a Kestra flow YAML",
                "find a Kestra blueprint that loads data into BigQuery",
            ],
        },
        {
            identifier: "urn:air:kestra.io:skills:agent-skills",
            displayName: "Kestra Agent Skills",
            type: "application/json",
            url: `${SITE}/.well-known/agent-skills/index.json`,
            representativeQueries: [
                "how do I write a valid Kestra flow",
                "set up CI/CD for Kestra flows",
                "migrate Airflow DAGs to Kestra",
                "upgrade a Kestra instance",
            ],
        },
        {
            identifier: "urn:air:kestra.io:api:rest-open-source",
            displayName: "Kestra Open Source REST API",
            type: "application/vnd.oai.openapi",
            url: `${SITE}/kestra.yml`,
            representativeQueries: [
                "trigger a Kestra execution through the API",
                "list Kestra flows with the REST API",
                "OpenAPI specification for Kestra",
            ],
        },
        {
            identifier: "urn:air:kestra.io:api:rest-enterprise",
            displayName: "Kestra Enterprise REST API",
            type: "application/vnd.oai.openapi",
            url: `${SITE}/kestra-ee.yml`,
            representativeQueries: [
                "manage Kestra Enterprise tenants through the API",
                "create a Kestra Enterprise user or role with the REST API",
                "OpenAPI specification for Kestra Enterprise",
            ],
        },
        {
            identifier: "urn:air:kestra.io:api:catalog",
            displayName: "Kestra API Catalog",
            type: "application/linkset+json",
            url: `${SITE}/.well-known/api-catalog`,
            representativeQueries: [
                "which APIs does Kestra publish",
                "where is the Kestra API documentation",
            ],
        },
    ],
}

export const GET: APIRoute = async () =>
    new Response(JSON.stringify(catalog), {
        headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
            "Cache-Control": "public, max-age=3600",
        },
    })
