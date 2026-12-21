export const prerender = false

import type { APIRoute } from "astro"
import { GITHUB_TOKEN } from "astro:env/server"
import YAML from "yaml"

const REPO = "kestra-io/agent-skills"
const CF_CACHE = { cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit

async function skillNames() {
    const headers: Record<string, string> = {
        "User-Agent": "kestra.io",
        Accept: "application/vnd.github+json",
    }
    if (GITHUB_TOKEN) headers.Authorization = `Bearer ${GITHUB_TOKEN}`
    const response = await fetch(`https://api.github.com/repos/${REPO}/contents/skills`, {
        ...CF_CACHE,
        headers,
    })
    if (!response.ok) throw new Error(`GitHub ${response.status}`)
    const entries: { name: string; type: string }[] = await response.json()
    return entries.filter((entry) => entry.type === "dir").map((entry) => entry.name)
}

const sha256 = async (text: string) => {
    const hash = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
    return [...new Uint8Array(hash)].map((byte) => byte.toString(16).padStart(2, "0")).join("")
}

async function describe(name: string) {
    const url = `https://raw.githubusercontent.com/${REPO}/main/skills/${name}/SKILL.md`
    const response = await fetch(url, CF_CACHE)
    if (!response.ok) return undefined

    // The digest must match the bytes at `url`, so it is computed from what is served.
    const body = await response.text()
    const frontmatter = /^---\r?\n([\s\S]*?)\r?\n---/.exec(body)?.[1]
    const description = frontmatter ? YAML.parse(frontmatter)?.description : undefined
    if (typeof description !== "string") return undefined

    return { name, type: "skill-md", description, url, digest: `sha256:${await sha256(body)}` }
}

export const GET: APIRoute = async () => {
    const names = await skillNames().catch(() => [])
    const skills = (await Promise.all(names.map((name) => describe(name).catch(() => undefined)))).filter(
        (skill) => skill !== undefined,
    )
    if (!skills.length) {
        return new Response(JSON.stringify({ error: "Skills are temporarily unavailable" }), {
            status: 503,
            headers: { "Content-Type": "application/json", "Retry-After": "60" },
        })
    }

    return new Response(
        JSON.stringify({ $schema: "https://schemas.agentskills.io/discovery/0.2.0/schema.json", skills }),
        { headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=3600" } },
    )
}
