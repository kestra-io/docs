import { describe, expect, it, vi } from "vitest"

vi.mock("astro:content", () => ({ getCollection: vi.fn() }))
vi.mock("astro:env/client", () => ({ API_URL: "https://api.test/v1" }))

const { latestDocComponentsScope } = await import("./latestDocComponents")

describe("latestDocComponentsScope", () => {
    const scope = (source: string) => latestDocComponentsScope(source, "siblings", "1500", "aspecs")

    it.each(["<ApiDoc />", "<ApiDocEE />"])("keys a page rendering %s on the API specs", (tag) => {
        expect(scope(`Intro\n\n${tag}`)).toEqual(["aspecs"])
    })

    it("leaves the API specs out of every other page's key", () => {
        expect(scope("Plain page")).toEqual([])
        expect(scope("<PluginCount />")).toEqual(["p1500"])
        expect(scope("`<ApiDocs />`")).toEqual([])
    })
})
