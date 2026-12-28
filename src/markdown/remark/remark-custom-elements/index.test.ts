import { describe, expect, it } from "vitest"
import { unified } from "unified"
import remarkParse from "remark-parse"
import remarkDirective from "remark-directive"
import remarkRehype from "remark-rehype"
import rehypeStringify from "rehype-stringify"
import remarkCustomElements from "./index.mjs"

async function render(md: string) {
    const out = await unified()
        .use(remarkParse)
        .use(remarkDirective)
        .use(remarkCustomElements)
        .use(remarkRehype)
        .use(rehypeStringify)
        .process(md)
    return String(out)
}

describe("remarkCustomElements", () => {
    it.each([
        "Every 15 minutes from 09:00 to 17:45",
        "The minute field fires at :00 and :45",
        "Between 10:1 and 100:1",
        "The kestra/kestra:latest image",
        "A label:word[kept] and a set:word{a=b}",
    ])("keeps the colon in %j", async (md) => {
        expect(await render(md)).toBe(`<p>${md}</p>`)
    })

    it("keeps the colon inside a link", async () => {
        expect(await render("[localhost:8080](http://localhost:8080)")).toBe(
            '<p><a href="http://localhost:8080">localhost:8080</a></p>',
        )
    })

    it("still renders block directives", async () => {
        const html = await render(':::alert{type="info"}\nAt 09:00\n:::')
        expect(html).toContain("alert")
        expect(html).toContain("<p>At 09:00</p>")
    })
})
