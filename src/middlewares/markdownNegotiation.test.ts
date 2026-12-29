import { describe, expect, it } from "vitest"
import {
    isNegotiatedPath,
    markdownTwinPath,
    markdownTwinResponse,
    prefersMarkdown,
    withVaryAccept,
} from "./markdownNegotiation"

describe("prefersMarkdown", () => {
    it("accepts an explicit Markdown request", () => {
        expect(prefersMarkdown("text/markdown")).toBe(true)
        expect(prefersMarkdown("text/markdown, text/html;q=0.9")).toBe(true)
        expect(prefersMarkdown("text/markdown, text/html")).toBe(true)
        expect(prefersMarkdown("text/html;q=0.5, TEXT/MARKDOWN")).toBe(true)
    })

    it("keeps HTML for browsers and generic clients", () => {
        expect(prefersMarkdown(null)).toBe(false)
        expect(prefersMarkdown("")).toBe(false)
        expect(prefersMarkdown("*/*")).toBe(false)
        expect(prefersMarkdown("text/*")).toBe(false)
        expect(
            prefersMarkdown(
                "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
            ),
        ).toBe(false)
    })

    it("keeps HTML when HTML is ranked higher or Markdown is refused", () => {
        expect(prefersMarkdown("text/html, text/markdown;q=0.5")).toBe(false)
        expect(prefersMarkdown("text/markdown;q=0")).toBe(false)
    })
})

describe("markdownTwinPath", () => {
    it("maps pages of the negotiated sections to their .md twin", () => {
        expect(markdownTwinPath("/docs")).toBe("/docs.md")
        expect(markdownTwinPath("/docs/workflow-components/outputs")).toBe(
            "/docs/workflow-components/outputs.md",
        )
        expect(markdownTwinPath("/docs/1.3/quickstart")).toBe("/docs/1.3/quickstart.md")
        // A version home looks like a file name (`1.3`) but is a docs page.
        expect(markdownTwinPath("/docs/1.3")).toBe("/docs/1.3.md")
        // Release pages end in a version number such as v2.0.0.
        expect(markdownTwinPath("/docs/migration-guide/v2.0.0")).toBe(
            "/docs/migration-guide/v2.0.0.md",
        )
        expect(markdownTwinPath("/docs/releases/changelog/v2.1.0")).toBe(
            "/docs/releases/changelog/v2.1.0.md",
        )
        expect(markdownTwinPath("/docs/1.3/migration-guide/v0.20.0")).toBe(
            "/docs/1.3/migration-guide/v0.20.0.md",
        )
        expect(markdownTwinPath("/docs/workflow-components/")).toBe(
            "/docs/workflow-components.md",
        )
        expect(markdownTwinPath("/blogs/release-2-1")).toBe("/blogs/release-2-1.md")
        expect(markdownTwinPath("/resources/ai/mcp-orchestration")).toBe(
            "/resources/ai/mcp-orchestration.md",
        )
        expect(markdownTwinPath("/orchestration/data-orchestration")).toBe(
            "/orchestration/data-orchestration.md",
        )
    })

    it("leaves other pages, files and .md URLs alone", () => {
        expect(markdownTwinPath("/")).toBeNull()
        expect(markdownTwinPath("/pricing")).toBeNull()
        expect(markdownTwinPath("/plugins/plugin-aws")).toBeNull()
        expect(markdownTwinPath("/docsearch")).toBeNull()
        expect(markdownTwinPath("/docs/quickstart.md")).toBeNull()
        expect(markdownTwinPath("/docs/logo.svg")).toBeNull()
        expect(markdownTwinPath("/docs/1.3/quickstart.md")).toBeNull()
        expect(isNegotiatedPath("/pricing")).toBe(false)
        expect(isNegotiatedPath("/docs/quickstart")).toBe(true)
    })
})

describe("withVaryAccept", () => {
    it("adds Accept to Vary", () => {
        expect(withVaryAccept(new Response("x")).headers.get("vary")).toBe("Accept")
        const res = new Response("x", { headers: { vary: "Accept-Encoding" } })
        expect(withVaryAccept(res).headers.get("vary")).toBe("Accept-Encoding, Accept")
    })

    it("does not repeat Accept", () => {
        const res = new Response("x", { headers: { vary: "accept-encoding, accept" } })
        expect(withVaryAccept(res).headers.get("vary")).toBe("accept-encoding, accept")
    })
})

describe("markdownTwinResponse", () => {
    it("sets the UTF-8 charset, Content-Location and Vary", () => {
        const twin = new Response("# Outputs", { headers: { "content-type": "text/markdown" } })
        const res = markdownTwinResponse(twin, "/docs/workflow-components/outputs.md")
        expect(res.headers.get("content-type")).toBe("text/markdown; charset=utf-8")
        expect(res.headers.get("content-location")).toBe("/docs/workflow-components/outputs.md")
        expect(res.headers.get("vary")).toBe("Accept")
    })
})
