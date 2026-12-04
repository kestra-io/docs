import { describe, expect, it } from "vitest"
import { shiftHeadings } from "./shiftHeadings"

describe("shiftHeadings", () => {
    it("demotes headings by the given offset", () => {
        expect(shiftHeadings("<h1>How to use</h1><h2 id=\"auth\">Auth</h2>", 1)).toBe(
            "<h2>How to use</h2><h3 id=\"auth\">Auth</h3>",
        )
    })

    it("caps headings at h6", () => {
        expect(shiftHeadings("<h6>Deep</h6>", 1)).toBe("<h6>Deep</h6>")
    })

    it("leaves html unchanged without an offset", () => {
        expect(shiftHeadings("<h1>Title</h1>", 0)).toBe("<h1>Title</h1>")
    })

    it("does not touch escaped headings in code blocks or other tags", () => {
        const html = "<pre><code>&lt;h1&gt;x&lt;/h1&gt;</code></pre><hr><header>x</header>"
        expect(shiftHeadings(html, 1)).toBe(html)
    })
})
