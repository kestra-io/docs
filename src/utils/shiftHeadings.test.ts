import { describe, expect, it } from "vitest"
import { shiftHeadings } from "./shiftHeadings"

describe("shiftHeadings", () => {
    it("demotes #-first content to the target level", () => {
        expect(shiftHeadings("<h1>How to use</h1><h2 id=\"auth\">Auth</h2>", 2)).toBe(
            "<h2>How to use</h2><h3 id=\"auth\">Auth</h3>",
        )
    })

    it("leaves ##-first content unchanged", () => {
        const html = "<h2>Requirements</h2><h3>Auth</h3><h2>Tasks</h2>"
        expect(shiftHeadings(html, 2)).toBe(html)
    })

    it("promotes ####-first content to the target level", () => {
        expect(shiftHeadings("<h4>Connect</h4><h5>Auth</h5><h4>Query</h4>", 2)).toBe(
            "<h2>Connect</h2><h3>Auth</h3><h2>Query</h2>",
        )
    })

    it("uses the highest heading, not the first one", () => {
        expect(shiftHeadings("<h3>Note</h3><h1>Title</h1>", 2)).toBe(
            "<h4>Note</h4><h2>Title</h2>",
        )
    })

    it("caps headings at h6", () => {
        expect(shiftHeadings("<h1>Title</h1><h6>Deep</h6>", 2)).toBe(
            "<h2>Title</h2><h6>Deep</h6>",
        )
    })

    it("leaves html without headings unchanged", () => {
        expect(shiftHeadings("<p>No heading</p>", 2)).toBe("<p>No heading</p>")
    })

    it("does not touch escaped headings in code blocks or other tags", () => {
        const html = "<pre><code>&lt;h1&gt;x&lt;/h1&gt;</code></pre><hr><header>x</header>"
        expect(shiftHeadings(html, 2)).toBe(html)
    })
})
