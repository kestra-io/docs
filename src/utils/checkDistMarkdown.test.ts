import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
    checkMarkdown,
    findHeadingsInHeader,
    headingsInHeader,
    RULES,
    toMarkdown,
} from "../../scripts/check-dist-markdown.mjs"

const run = (name: string, md: string, mode?: "dist" | "url") => {
    const rules = RULES.filter((rule) => rule.name === name)
    expect(rules).toHaveLength(1)
    return checkMarkdown(md, rules, mode)
}

const table = (...rows: string[]) =>
    ["| Feature | Core | Cloud | Enterprise |", "| --- | --- | --- | --- |", ...rows].join("\n")

const stories = (...slugs: string[]) =>
    slugs.map((slug) => `> A quote. [Read the story ](/stories/${slug})`).join("\n\n")

describe("pricing-cells", () => {
    it("passes on filled rows, group titles and an empty corner cell", () => {
        const md = `${table("| Platform | | | |", "| SSO | Not included | Included | Included |")}\n\n|  | Core | Cloud |\n| --- | --- | --- |\n| Who operates | You | Kestra |`
        expect(run("pricing-cells", md)).toEqual([])
    })

    it("fails on a partly empty row", () => {
        expect(run("pricing-cells", table("| SSO | | Included | Included |"))).toEqual([
            "[pricing-cells] empty plan cell: SSO",
        ])
    })

    it("fails when every plan cell is empty", () => {
        const md = table("| Platform | | | |", "| SSO | | | |", "| SCIM | | | |")
        expect(run("pricing-cells", md)).toHaveLength(3)
    })

    it("fails on a fully empty feature row between filled rows", () => {
        const md = table(
            "| SSO [Learn more](/docs/sso) | | | |",
            "| SCIM | Not included | Included | Included |",
        )
        expect(run("pricing-cells", md)).toHaveLength(1)
    })

    it("fails when the table is gone", () => {
        expect(run("pricing-cells", "# Pricing")).toHaveLength(1)
    })
})

describe("plugin-count", () => {
    it.each(["3,100+ Plugins", "[**3,100+** plugins](/plugins)", "100+ plugins"])("passes on %s", (md) => {
        expect(run("plugin-count", md)).toEqual([])
    })

    it.each(["- 0+ Plugins", "[**0+** plugins](/plugins)"])("fails on %s", (md) => {
        expect(run("plugin-count", md)).toHaveLength(1)
    })
})

describe("home-stories", () => {
    it("passes when all four stories are present", () => {
        expect(run("home-stories", stories("apple", "jpmorgan-chase", "amdocs", "fila"))).toEqual([])
    })

    it("does not count repeats or the logo links", () => {
        const md = `${stories("apple", "apple")}\n[![FILA](/fila.svg) Read story →](/stories/fila)`
        expect(run("home-stories", md)).toEqual(["[home-stories] 1 of 4 customer stories present"])
    })
})

describe("line-length", () => {
    it("passes at the limit and ignores JSON-LD", () => {
        const jsonLd = `\`\`\`json\n{"@context":"https://schema.org","x":"${"a".repeat(3000)}"}\n\`\`\``
        expect(run("line-length", `${"a".repeat(2000)}\n\n${jsonLd}`)).toEqual([])
    })

    it("fails above the limit", () => {
        expect(run("line-length", "a".repeat(2001))).toHaveLength(1)
    })
})

describe("h1-near-top", () => {
    it("passes when the H1 follows the frontmatter", () => {
        const frontmatter = `---\n${"key: value\n".repeat(20)}---\n`
        expect(run("h1-near-top", `${frontmatter}\n# Title`)).toEqual([])
    })

    it("fails when the H1 comes too late or only an H2 is present", () => {
        expect(run("h1-near-top", `${"text\n".repeat(15)}# Title`)).toHaveLength(1)
        expect(run("h1-near-top", "## Kestra Core")).toHaveLength(1)
    })

    it("fails when the page wraps its H1 in a <header>", () => {
        expect(run("h1-near-top", toMarkdown("<main><div><h1>Pricing</h1></div></main>"))).toEqual([])
        expect(run("h1-near-top", toMarkdown("<main><header><h1>Pricing</h1></header></main>"))).toHaveLength(1)
    })
})

describe("size", () => {
    it("applies a lower limit to local output than to production", () => {
        expect(run("size", "a".repeat(21_000))).toEqual([])
        expect(run("size", "a".repeat(21_001))).toHaveLength(1)
        expect(run("size", "a".repeat(25_000), "url")).toEqual([])
        expect(run("size", "a".repeat(25_001), "url")).toHaveLength(1)
    })
})

describe("headingsInHeader", () => {
    it("passes on headings outside a <header> and on a header without headings", () => {
        const html = `<header class="site"><a href="/">Kestra</a></header><main><div class="head"><h2>Plans</h2></div></main>`
        expect(headingsInHeader(html)).toEqual([])
    })

    it("finds H1 to H3 in any <header>, without their markup", () => {
        const html = `<header><h1 id="a">Three <em>ways</em></h1></header><h2>Kept</h2><header class="head"><p>x</p><h3>Lost</h3><h4>Minor</h4></header>`
        expect(headingsInHeader(html)).toEqual(["<h1> Three ways", "<h3> Lost"])
    })

    it("ignores <thead>, code samples and scripts", () => {
        const html = `<table><thead><tr><th><h2>Cell</h2></th></tr></thead></table><button data-code="<header><h1>x</h1></header>"></button><code>&lt;header&gt;&lt;h1&gt;</code><script>const a = "<header><h1>x</h1></header>"</script>`
        expect(headingsInHeader(html)).toEqual([])
    })

    it("groups the pages of a build by heading", () => {
        const dist = fs.mkdtempSync(path.join(os.tmpdir(), "dist-"))
        try {
            fs.mkdirSync(path.join(dist, "vs/airflow"), { recursive: true })
            fs.writeFileSync(path.join(dist, "index.html"), "<header><h2>Shared</h2></header>")
            fs.writeFileSync(path.join(dist, "vs/airflow/index.html"), "<header><h2>Shared</h2></header>")
            fs.writeFileSync(path.join(dist, "about.html"), "<h1>Fine</h1>")
            const found = findHeadingsInHeader(dist)
            expect([...found.keys()]).toEqual(["<h2> Shared"])
            expect(found.get("<h2> Shared")).toHaveLength(2)
        } finally {
            fs.rmSync(dist, { recursive: true, force: true })
        }
    })
})
