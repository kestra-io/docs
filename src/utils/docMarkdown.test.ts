import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import YAML from "yaml"
import {
    buildDocMarkdown,
    embedLink,
    expandComponents,
    parseComponentProps,
    parseDocFrontmatter,
    parseLiteral,
    renderDocBody,
    rewriteEmbeds,
    rewriteRelativeLinks,
    splitLinkTarget,
    stripMdxScaffolding,
    usedComponents,
    type ComponentProps,
} from "./docMarkdown"

const frontmatterOf = (markdown: string): Record<string, unknown> => {
    const match = /^---\n([\s\S]*?)\n---\n/.exec(markdown)
    expect(match).not.toBeNull()
    return YAML.parse(match![1])
}

describe("buildDocMarkdown", () => {
    const meta = {
        title: "Build a Hello World Flow in Kestra",
        h1: "Create Your First Hello World Flow",
        description: "Build your first Hello World flow in Kestra.",
        url: "https://kestra.io/docs/tutorial/fundamentals",
    }

    it("emits frontmatter, the page's real H1, then the body", () => {
        expect(buildDocMarkdown(meta, "Start by building a simple flow.\n")).toBe(
            [
                "---",
                "title: Build a Hello World Flow in Kestra",
                "description: Build your first Hello World flow in Kestra.",
                "url: https://kestra.io/docs/tutorial/fundamentals",
                "---",
                "",
                "# Create Your First Hello World Flow",
                "",
                "Start by building a simple flow.",
                "",
            ].join("\n"),
        )
    })

    it("heads the document with the SEO title only when the page has no h1", () => {
        const markdown = buildDocMarkdown({ ...meta, h1: undefined }, "body")
        expect(markdown).toContain("\n# Build a Hello World Flow in Kestra\n")
        expect(markdown).not.toContain("# Create Your First Hello World Flow")
        expect(markdown.match(/^# /gm)).toHaveLength(1)
    })

    it("keeps the SEO title in frontmatter, never as a second heading", () => {
        const markdown = buildDocMarkdown(meta, "body")
        expect(frontmatterOf(markdown).title).toBe(meta.title)
        expect(markdown.match(/^# /gm)).toEqual(["# "])
        expect(markdown).not.toContain("# Build a Hello World Flow in Kestra")
    })

    it("omits an absent description rather than writing null", () => {
        const markdown = buildDocMarkdown({ ...meta, description: undefined }, "body")
        expect(markdown).not.toContain("description")
        expect(frontmatterOf(markdown)).toEqual({ title: meta.title, url: meta.url })
    })

    it("serializes colons, quotes, unicode, hashes and multi-line values as valid YAML", () => {
        const tricky = {
            title: 'Kestra Docs: Your "Infinitely-Scalable" Orchestration Platform',
            h1: "Welcome to Kestra",
            description: "Línea uno — #not a comment\nline two: with colon\n",
            url: "https://kestra.io/docs?x=1#top",
        }
        const parsed = frontmatterOf(buildDocMarkdown(tricky, "body"))
        expect(parsed).toEqual({
            title: tricky.title,
            description: tricky.description,
            url: tricky.url,
        })
    })

    it("does not fold a long description across lines", () => {
        const description = "word ".repeat(40).trim()
        const markdown = buildDocMarkdown({ ...meta, description }, "body")
        expect(markdown).toContain(`\ndescription: ${description}\n`)
    })

    it("keeps a value that looks like a frontmatter delimiter inside the block", () => {
        const markdown = buildDocMarkdown({ ...meta, title: "---", h1: undefined }, "body")
        expect(frontmatterOf(markdown).title).toBe("---")
        expect(markdown.split("\n---\n")).toHaveLength(2)
    })

    it("drops blank lines a stripped source leaves ahead of its body", () => {
        const markdown = buildDocMarkdown(meta, "\n\nStart here.\n", (t) => t)
        expect(markdown).toContain("# Create Your First Hello World Flow\n\nStart here.\n")
        expect(buildDocMarkdown(meta, " \r\n\nStart here.")).toContain("Flow\n\nStart here.")
    })

    it("leaves the body untouched without a resolver", () => {
        const body = "See [x](../01.x/index.md) and ![y](./y.png)\n"
        expect(buildDocMarkdown(meta, body)).toContain(body)
    })

    it("resolves the body's relative links through the resolver", () => {
        const markdown = buildDocMarkdown(meta, "See [x](../01.x/index.md)", (t) => `R(${t})`)
        expect(markdown).toContain("See [x](R(../01.x/index.md))")
    })
})

describe("rewriteRelativeLinks", () => {
    const upper = (target: string) => `https://kestra.io/${target.toUpperCase()}`

    it("rewrites ./ and ../ link and image destinations only", () => {
        const body = [
            "[a](./a.md) [b](../b/index.mdx) ![c](./c.png)",
            "[root](/docs/x) [anchor](#here) [abs](https://example.com/../x) [mail](mailto:a@b.c)",
            "[bare](plugins/a.md) [empty]()",
        ].join("\n")
        expect(rewriteRelativeLinks(body, upper)).toBe(
            [
                "[a](https://kestra.io/./A.MD) [b](https://kestra.io/../B/INDEX.MDX) ![c](https://kestra.io/./C.PNG)",
                "[root](/docs/x) [anchor](#here) [abs](https://example.com/../x) [mail](mailto:a@b.c)",
                "[bare](plugins/a.md) [empty]()",
            ].join("\n"),
        )
    })

    it("keeps a link title", () => {
        expect(
            rewriteRelativeLinks('![Tenants](./tenants-select.png "Tenant switcher")', upper),
        ).toBe('![Tenants](https://kestra.io/./TENANTS-SELECT.PNG "Tenant switcher")')
    })

    it("hands the whole target, anchor and query included, to the resolver", () => {
        const seen: string[] = []
        rewriteRelativeLinks("[a](../x/index.md#part) [b](./y.md?v=2)", (t) => {
            seen.push(t)
            return t
        })
        expect(seen).toEqual(["../x/index.md#part", "./y.md?v=2"])
    })

    it("leaves a target as written when the resolver declines", () => {
        expect(rewriteRelativeLinks("[a](./a.md) ![b](./b.mp4)", (t) => (t.endsWith(".md") ? "X" : undefined))).toBe(
            "[a](X) ![b](./b.mp4)",
        )
    })

    it("does not touch fenced code blocks, backtick or tilde, with or without a language", () => {
        const body = [
            "[a](./a.md)",
            "```yaml",
            "# a comment with [a](./a.md)",
            "```",
            "[b](./b.md)",
            "~~~",
            "[c](./c.md)",
            "~~~",
            "   ```",
            "[d](./d.md)",
            "   ```",
            "[e](./e.md)",
        ].join("\n")
        const out = rewriteRelativeLinks(body, upper)
        expect(out.split("\n").filter((l) => l.includes("kestra.io"))).toEqual([
            "[a](https://kestra.io/./A.MD)",
            "[b](https://kestra.io/./B.MD)",
            "[e](https://kestra.io/./E.MD)",
        ])
    })

    it("only closes a fence with the same character at least as long", () => {
        const body = ["````md", "```", "[a](./a.md)", "```", "````", "[b](./b.md)"].join("\n")
        const out = rewriteRelativeLinks(body, upper)
        expect(out).toContain("[a](./a.md)")
        expect(out).toContain("[b](https://kestra.io/./B.MD)")
    })

    it("closes a list-item fence whose closer is indented past the opener", () => {
        const body = [
            "1. Step:",
            "   ```yaml",
            "   [a](./a.md)",
            "      ```",
            "- [b](./b.md)",
            "    ```json",
            "    [c](./c.md)",
            "    ```",
            "- [d](./d.md)",
        ].join("\n")
        const out = rewriteRelativeLinks(body, upper)
        expect(out.split("\n").filter((l) => l.includes("kestra.io"))).toEqual([
            "- [b](https://kestra.io/./B.MD)",
            "- [d](https://kestra.io/./D.MD)",
        ])
    })

    it("does not close a fence on a line with an info string", () => {
        const body = ["```md", "```yaml", "[a](./a.md)", "```", "[b](./b.md)"].join("\n")
        const out = rewriteRelativeLinks(body, upper)
        expect(out).toContain("[a](./a.md)")
        expect(out).toContain("[b](https://kestra.io/./B.MD)")
    })

    it("rewrites several links on one line", () => {
        expect(rewriteRelativeLinks("[a](./a.md), [b](../b.md).", upper)).toBe(
            "[a](https://kestra.io/./A.MD), [b](https://kestra.io/../B.MD).",
        )
    })
})

describe("parseDocFrontmatter", () => {
    it("reads title, h1 and description, unquoting and keeping block scalars", () => {
        const md = [
            "---",
            'title: "Kestra Docs: Your Platform"',
            "h1: Welcome to Kestra",
            "description: >",
            "  Folded over",
            "  two lines.",
            "icon: /x.svg",
            "---",
            "",
            "# Body",
        ].join("\n")
        expect(parseDocFrontmatter(md)).toEqual({
            title: "Kestra Docs: Your Platform",
            h1: "Welcome to Kestra",
            description: "Folded over two lines.",
        })
    })

    it("keeps a literal block's line breaks and strips the trailing one", () => {
        const md = "---\ntitle: T\ndescription: |\n  line one\n  line two\n---\n"
        expect(parseDocFrontmatter(md).description).toBe("line one\nline two")
    })

    it("omits keys that are absent or empty", () => {
        expect(parseDocFrontmatter("---\ntitle: T\nh1: ''\n---\nbody")).toEqual({ title: "T" })
        expect(parseDocFrontmatter("# No frontmatter\n")).toEqual({})
    })

    it("falls back to the line-based reader when the block isn't valid YAML", () => {
        const md = "---\ntitle: Broken: [unclosed\nh1: Still Here\n---\n"
        expect(parseDocFrontmatter(md)).toEqual({ title: "Broken: [unclosed", h1: "Still Here" })
    })

    it("falls back per key when a value isn't a plain string", () => {
        const md = "---\ntitle: 2.0\nh1: Kestra 2.0\n---\n"
        expect(parseDocFrontmatter(md)).toEqual({ title: "2.0", h1: "Kestra 2.0" })
    })

    it("handles CRLF frontmatter", () => {
        expect(parseDocFrontmatter("---\r\ntitle: CRLF\r\n---\r\n# Body")).toEqual({ title: "CRLF" })
    })
})

describe("splitLinkTarget", () => {
    it("separates the path from its query and hash", () => {
        expect(splitLinkTarget("../x/index.md#part")).toEqual(["../x/index.md", "#part"])
        expect(splitLinkTarget("./y.png?v=2#f")).toEqual(["./y.png", "?v=2#f"])
        expect(splitLinkTarget("./plain.md")).toEqual(["./plain.md", ""])
    })
})

describe("stripMdxScaffolding", () => {
    it("drops component imports through the ~/ alias, either quote style", () => {
        const body = [
            'import ChildCard from "~/components/docs/ChildCard.astro"',
            "import CardLogos from '~/components/content/CardLogos.vue';",
            "",
            "Intro.",
        ].join("\n")
        expect(stripMdxScaffolding(body).body).toBe("\nIntro.")
    })

    it("keeps package imports and anything inside a code fence", () => {
        const body = [
            'import * as Flows from "@kestra-io/kestra-sdk/flows";',
            "```ts",
            'import ChildCard from "~/components/docs/ChildCard.astro"',
            "export const releases = []",
            "{/* note */}",
            "```",
        ].join("\n")
        expect(stripMdxScaffolding(body)).toEqual({ body, scope: {} })
    })

    it("lifts exported literals into the scope and drops JSX comments", () => {
        const body = [
            "{/*",
            "  Add each new minor release here.",
            "*/}",
            "export const releases = [",
            '    { version: "2.1", type: "Feature", released: "2026-12-01" },',
            '    { version: "2.0", type: "LTS", released: "2026-09-08" },',
            "]",
            "",
            "Track releases.",
        ].join("\n")
        expect(stripMdxScaffolding(body)).toEqual({
            body: "\nTrack releases.",
            scope: {
                releases: [
                    { version: "2.1", type: "Feature", released: "2026-12-01" },
                    { version: "2.0", type: "LTS", released: "2026-09-08" },
                ],
            },
        })
    })

    it("leaves an export it cannot read as written", () => {
        const body = "export const releases = loadReleases()\n\nText."
        expect(stripMdxScaffolding(body)).toEqual({ body, scope: {} })
    })
})

describe("parseLiteral", () => {
    it("reads nested arrays and objects with unquoted keys and trailing commas", () => {
        expect(parseLiteral(`[{ id: "a", "b-c": 1, 3: null, }, [true, -2.5,],]`)?.value).toEqual([
            { id: "a", "b-c": 1, 3: null },
            [true, -2.5],
        ])
    })

    it("reads every quote style and unescapes like JavaScript", () => {
        expect(parseLiteral(String.raw`"a\nb"`)?.value).toBe("a\nb")
        expect(parseLiteral(String.raw`'{\n  "url": "x"\n}'`)?.value).toBe('{\n  "url": "x"\n}')
        expect(parseLiteral(String.raw`'curl \\\n  -o "f"'`)?.value).toBe('curl \\\n  -o "f"')
        expect(parseLiteral("`tick's`")?.value).toBe("tick's")
        expect(parseLiteral(String.raw`"é\t\'"`)?.value).toBe("é\t'")
    })

    it("skips comments and resolves names from the scope", () => {
        expect(parseLiteral("/* a */ [ // b\n releases ]", { releases: [1] })?.value).toEqual([[1]])
    })

    it("declines calls, unknown names, interpolation and unterminated input", () => {
        expect(parseLiteral("load()")).toBeUndefined()
        expect(parseLiteral("[1, missing]")).toBeUndefined()
        expect(parseLiteral("`a ${b}`")).toBeUndefined()
        expect(parseLiteral('{ a: "x"')).toBeUndefined()
        expect(parseLiteral('"open')).toBeUndefined()
    })

    it("reports where the value ends", () => {
        expect(parseLiteral('[1] + "x"')).toEqual({ value: [1], end: 3 })
    })
})

describe("parseComponentProps", () => {
    it("reads quoted strings, expressions and bare attributes", () => {
        expect(
            parseComponentProps(
                ` client:load directory="/docs/use-cases" title='What’s possible' reverse={true} max={1} `,
            ),
        ).toEqual({
            "client:load": true,
            directory: "/docs/use-cases",
            title: "What’s possible",
            reverse: true,
            max: 1,
        })
    })

    it("reads a multi-line items literal", () => {
        const source = `
    items={[
        { id: "installation/docker", title: "Docker, single: container" },
        {
            id: "installation/podman-compose",
        },
    ]}
`
        expect(parseComponentProps(source)).toEqual({
            items: [
                { id: "installation/docker", title: "Docker, single: container" },
                { id: "installation/podman-compose" },
            ],
        })
    })

    it("resolves a name from the scope", () => {
        expect(parseComponentProps(`releases={releases} show="ended"`, { releases: [1] })).toEqual({
            releases: [1],
            show: "ended",
        })
    })

    it("skips an expression it cannot read and keeps the rest", () => {
        expect(parseComponentProps(`items={load()} title="Guides"`)).toEqual({ title: "Guides" })
    })
})

describe("usedComponents", () => {
    it("lists the names a body uses, JSX or MDC", () => {
        const names = ["ChildCard", "CodeTabs", "PluginCount"]
        expect(usedComponents("<ChildCard />\n\nAll <PluginCount/> plugins", names)).toEqual([
            "ChildCard",
            "PluginCount",
        ])
        expect(usedComponents(":::ChildCard\n:::", names)).toEqual(["ChildCard"])
        expect(usedComponents("<ChildCardGrid /> <CodeTabs-x />", names)).toEqual([])
        expect(usedComponents(undefined, names)).toEqual([])
    })
})

describe("expandComponents", () => {
    const list = "- [Tasks](https://kestra.io/docs/tasks)\n- [Flow](https://kestra.io/docs/flow)"
    const recording = () => {
        const seen: ComponentProps[] = []
        const render = (props: ComponentProps) => {
            seen.push(props)
            return list
        }
        return { seen, render }
    }

    it("replaces a tag on its own line with the rendered block", () => {
        expect(
            expandComponents("Intro.\n\n<ChildCard />\n\nOutro.", { ChildCard: () => list }),
        ).toBe(`Intro.\n\n${list}\n\nOutro.`)
    })

    it("hands the tag's props to its renderer", () => {
        const { seen, render } = recording()
        expandComponents('<ChildCard directory="/docs/use-cases" reverse={true} />', {
            ChildCard: render,
        })
        expect(seen).toEqual([{ directory: "/docs/use-cases", reverse: true }])
    })

    it("expands a tag written across several lines, with > inside its strings", () => {
        const { seen, render } = recording()
        const body = [
            "## Step 1",
            "",
            '<CodeTabs client:load storageKey="cli" tabs={[',
            String.raw`  { label: "curl", code: 'curl "http://x" \\\n  -o out.zip > log' },`,
            "]} />",
            "",
            "## Step 2",
        ].join("\n")
        expect(expandComponents(body, { CodeTabs: render })).toBe(
            `## Step 1\n\n${list}\n\n## Step 2`,
        )
        expect(seen).toEqual([
            {
                "client:load": true,
                storageKey: "cli",
                tabs: [{ label: "curl", code: 'curl "http://x" \\\n  -o out.zip > log' }],
            },
        ])
    })

    it("keeps an indented block nested under its list item", () => {
        const body = "- [Resources](https://x)\n    <ChildTableOfContents pageUrl=\"/docs/t/\" />\n- Next"
        expect(expandComponents(body, { ChildTableOfContents: () => "- [A](a)\n  - [B](b)" })).toBe(
            "- [Resources](https://x)\n    - [A](a)\n      - [B](b)\n- Next",
        )
    })

    it("replaces an inline tag in place", () => {
        expect(
            expandComponents("Thanks to <PluginCount /> plugins.", { PluginCount: () => "2,900+" }),
        ).toBe("Thanks to 2,900+ plugins.")
    })

    it("drops a block that renders nothing, with the blank line after it", () => {
        const body = "## Logos\n\n<CardLogos/>\n\nClick below."
        expect(expandComponents(body, { CardLogos: () => "" })).toBe("## Logos\n\nClick below.")
    })

    it("expands the MDC directive older versions use, with or without attributes", () => {
        const { seen, render } = recording()
        const body = [
            ":::ChildCard",
            ":::",
            "",
            '::ChildCard{pageUrl="/docs/administrator-guide/"}',
            "::",
            "",
            ':::BigChildCards{directory="/docs/use-cases" title="Use cases"}',
            ":::",
        ].join("\n")
        const out = expandComponents(body, { ChildCard: render, BigChildCards: render })
        expect(seen).toEqual([
            {},
            { pageUrl: "/docs/administrator-guide/" },
            { directory: "/docs/use-cases", title: "Use cases" },
        ])
        expect(out).toBe(`${list}\n\n${list}\n\n${list}`)
    })

    it("reads an MDC attribute whose value holds braces", () => {
        const { seen, render } = recording()
        const body = `:::HomePageButtons{ :buttons='[{"label": "Why Kestra?","href": "/docs/why-kestra"}]'}\n:::`
        expect(expandComponents(body, { HomePageButtons: render })).toBe(list)
        expect(seen).toEqual([{ ":buttons": '[{"label": "Why Kestra?","href": "/docs/why-kestra"}]' }])
    })

    it("leaves code fences, inline code, unknown and non-self-closing tags alone", () => {
        const body = [
            "```mdx",
            "<ChildCard />",
            "```",
            "",
            "Use `<ChildCard />` on index pages.",
            "",
            "<Unknown />",
            "",
            "<ChildCard>",
            "</ChildCard>",
        ].join("\n")
        expect(expandComponents(body, { ChildCard: () => list })).toBe(body)
    })

    it("resolves props from the scope", () => {
        const { seen, render } = recording()
        expandComponents('<ReleaseTable releases={releases} show="ended" />', { ReleaseTable: render }, {
            releases: [{ version: "1.0" }],
        })
        expect(seen).toEqual([{ releases: [{ version: "1.0" }], show: "ended" }])
    })
})

describe("buildDocMarkdown with components", () => {
    it("strips the MDX scaffolding, resolves links, then expands components", () => {
        const body = [
            'import ReleaseTable from "~/components/docs/ReleaseTable.astro"',
            "",
            'export const releases = [{ version: "2.1" }]',
            "",
            "See [Concepts](../concepts/index.md).",
            "",
            "<ReleaseTable releases={releases} />",
        ].join("\n")
        const out = buildDocMarkdown(
            { title: "Releases", url: "https://kestra.io/docs/releases" },
            body,
            (target) => `https://kestra.io/resolved?from=${target}`,
            { ReleaseTable: (props) => `rows: ${JSON.stringify(props.releases)}` },
        )
        expect(out.split("---\n\n")[1]).toBe(
            [
                "# Releases",
                "",
                "See [Concepts](https://kestra.io/resolved?from=../concepts/index.md).",
                "",
                'rows: [{"version":"2.1"}]',
            ].join("\n"),
        )
    })

    it("still strips the scaffolding when no components are given", () => {
        const body = 'import ChildCard from "~/components/docs/ChildCard.astro"\n\nIntro.'
        const out = buildDocMarkdown({ title: "T", url: "https://kestra.io/docs/t" }, body)
        expect(out.endsWith("# T\n\nIntro.")).toBe(true)
    })
})

describe("renderDocBody", () => {
    const body = [
        "",
        'import PluginCount from "~/components/content/PluginCount.astro"',
        "",
        "Thanks to <PluginCount /> plugins, see [Concepts](../concepts/index.md).",
        "",
        "```mdx",
        "<PluginCount />",
        "```",
    ].join("\n")
    const resolveLink = (target: string) => `https://kestra.io/resolved?from=${target}`
    const components = { PluginCount: () => "3,000+" }

    it("resolves the plugin count, its import and links, leaving code untouched", () => {
        expect(renderDocBody(body, resolveLink, components)).toBe(
            [
                "Thanks to 3,000+ plugins, see [Concepts](https://kestra.io/resolved?from=../concepts/index.md).",
                "",
                "```mdx",
                "<PluginCount />",
                "```",
            ].join("\n"),
        )
    })

    it("is the body buildDocMarkdown puts under the heading", () => {
        const out = buildDocMarkdown(
            { title: "T", url: "https://kestra.io/docs/t" },
            body,
            resolveLink,
            components,
        )
        expect(out.endsWith(`# T\n\n${renderDocBody(body, resolveLink, components)}`)).toBe(true)
    })

    it("only strips the scaffolding without a resolver or components", () => {
        expect(renderDocBody(body)).toBe(
            [
                "Thanks to <PluginCount /> plugins, see [Concepts](../concepts/index.md).",
                "",
                "```mdx",
                "<PluginCount />",
                "```",
            ].join("\n"),
        )
    })
})

describe("embedLink", () => {
    it("points a YouTube embed at its watch page and drops the tracking parameter", () => {
        expect(embedLink("https://www.youtube.com/embed/0jxLQEOWbZ4?si=wzg3Vnt56MMK5i2K")).toEqual({
            label: "Watch the video on YouTube",
            url: "https://www.youtube.com/watch?v=0jxLQEOWbZ4",
        })
    })

    it("keeps a playlist and a start time", () => {
        expect(
            embedLink("https://www.youtube.com/embed/abc123DEF45?si=x&list=PLEK3&start=42").url,
        ).toBe("https://www.youtube.com/watch?v=abc123DEF45&list=PLEK3&t=42")
        expect(embedLink("https://www.youtube.com/embed/videoseries?si=x&list=PLEK3")).toEqual({
            label: "Watch the playlist on YouTube",
            url: "https://www.youtube.com/playlist?list=PLEK3",
        })
    })

    it("names the video when the title says more than the player default", () => {
        expect(embedLink("https://www.youtube.com/embed/abc", "YouTube video player").label).toBe(
            "Watch the video on YouTube",
        )
        expect(embedLink("https://www.youtube-nocookie.com/embed/abc", "Kestra 1.2 Overview")).toEqual({
            label: "Video: Kestra 1.2 Overview",
            url: "https://www.youtube.com/watch?v=abc",
        })
    })

    it("points an Arcade embed at its share page", () => {
        const src =
            "https://demo.arcade.software/ts2ZMkTWIBQTH0MyQ8V9?embed&embed_mobile=tab&embed_desktop=inline&show_copy_link=true"
        expect(embedLink(src, "AI Copilot | Kestra")).toEqual({
            label: "Interactive demo: AI Copilot | Kestra",
            url: "https://app.arcade.software/share/ts2ZMkTWIBQTH0MyQ8V9",
        })
        expect(embedLink(src).label).toBe("Open the interactive demo")
    })

    it("names a Google Slides embed a presentation and keeps its source", () => {
        const src = "https://docs.google.com/presentation/d/1y_qp/embed?start=false&loop=false"
        expect(embedLink(src)).toEqual({ label: "Open the presentation", url: src })
        expect(embedLink(src, "Seed deck")).toEqual({ label: "Presentation: Seed deck", url: src })
    })

    it("keeps any other source as written", () => {
        const src = "https://example.com/widget?x=1"
        expect(embedLink(src)).toEqual({ label: "Open the embedded content", url: src })
        expect(embedLink(src, "Cost calculator")).toEqual({ label: "Cost calculator", url: src })
        expect(embedLink("/demo/embed.html").url).toBe("/demo/embed.html")
    })
})

describe("rewriteEmbeds", () => {
    const youtube = (attrs: string) => `<iframe ${attrs}></iframe>`

    it("replaces a wrapped embed, wrapper included, with a link", () => {
        const body = [
            "## Watch the quickstart video",
            "",
            '<div class="video-container">',
            '    <iframe src="https://www.youtube.com/embed/0jxLQEOWbZ4?si=wzg3" title="YouTube video player" frameborder="0" allow="accelerometer; autoplay" allowfullscreen></iframe>',
            "</div>",
            "",
            "## Prerequisites",
        ].join("\n")
        expect(rewriteEmbeds(body)).toBe(
            [
                "## Watch the quickstart video",
                "",
                "[Watch the video on YouTube](https://www.youtube.com/watch?v=0jxLQEOWbZ4)",
                "",
                "## Prerequisites",
            ].join("\n"),
        )
    })

    it("reads attributes written across lines, in any order, with entities", () => {
        const body = [
            '<div class="video-container">',
            "    <iframe",
            '        title="Workflow &amp; components"',
            '        src="https://www.youtube.com/embed/videoseries?si=whmY&amp;list=PLEK3"',
            "        allowfullscreen",
            "    ></iframe>",
            "</div>",
        ].join("\n")
        expect(rewriteEmbeds(body)).toBe(
            "[Playlist: Workflow & components](https://www.youtube.com/playlist?list=PLEK3)",
        )
    })

    it("unwraps the inline-styled Arcade wrapper", () => {
        const body =
            'Intro.\n\n<div style="position: relative; padding-bottom: calc(48.9583% + 41px); height: 0px; width: 100%;"><iframe src="https://demo.arcade.software/ts2Z?embed&embed_mobile=tab" title="AI Copilot | Kestra" frameborder="0" loading="lazy" style="position: absolute; top: 0;"></iframe></div>\n\nOutro.'
        expect(rewriteEmbeds(body)).toBe(
            "Intro.\n\n[Interactive demo: AI Copilot | Kestra](https://app.arcade.software/share/ts2Z)\n\nOutro.",
        )
    })

    it("replaces a bare embed and keeps a wrapper that holds more than the embed", () => {
        expect(rewriteEmbeds(`See ${youtube('src="https://www.youtube.com/embed/abc"')} above.`)).toBe(
            "See [Watch the video on YouTube](https://www.youtube.com/watch?v=abc) above.",
        )
        expect(
            rewriteEmbeds(`<div>\n${youtube('src="https://www.youtube.com/embed/abc"')}\n<p>Caption</p>\n</div>`),
        ).toBe(
            "<div>\n[Watch the video on YouTube](https://www.youtube.com/watch?v=abc)\n<p>Caption</p>\n</div>",
        )
    })

    it("keeps the indent of an embed nested in a list", () => {
        const body = `- Step one\n\n    <div class="video-container">\n      ${youtube('src="https://www.youtube.com/embed/abc"')}\n    </div>`
        expect(rewriteEmbeds(body)).toBe(
            "- Step one\n\n    [Watch the video on YouTube](https://www.youtube.com/watch?v=abc)",
        )
    })

    it("escapes brackets in the title and parentheses in the URL", () => {
        expect(
            rewriteEmbeds(youtube('src="https://example.com/embed (1)" title="Demo [beta]"')),
        ).toBe("[Demo \\[beta\\]](https://example.com/embed%20%281%29)")
    })

    it("leaves code fences, data-src and source-less frames alone", () => {
        const body = [
            "```html",
            youtube('src="https://www.youtube.com/embed/abc"'),
            "```",
            "",
            youtube('data-src="https://www.youtube.com/embed/abc"'),
            "",
            youtube('title="No source"'),
        ].join("\n")
        expect(rewriteEmbeds(body)).toBe(body)
    })
})

describe("buildDocMarkdown with embeds", () => {
    it("rewrites embeds in the body", () => {
        const out = buildDocMarkdown(
            { title: "Quickstart", url: "https://kestra.io/docs/quickstart" },
            '<div class="video-container">\n<iframe src="https://www.youtube.com/embed/abc" title="YouTube video player"></iframe>\n</div>',
        )
        expect(out.endsWith("# Quickstart\n\n[Watch the video on YouTube](https://www.youtube.com/watch?v=abc)")).toBe(true)
    })
})

describe("site content", () => {
    it.each(["docs", "blogs", "resources"])("leaves no embed outside code in %s", (collection) => {
        const root = join(process.cwd(), "src/contents", collection)
        const left = readdirSync(root, { recursive: true, encoding: "utf8" })
            .filter((file) => /\.mdx?$/.test(file))
            .filter((file) => {
                const outsideCode = rewriteEmbeds(readFileSync(join(root, file), "utf8"))
                    .replace(/^( *)(`{3,}|~{3,})[\s\S]*?^\1\2[ \t]*$/gm, "")
                    .replace(/`[^`\n]*`/g, "")
                return outsideCode.includes("<iframe")
            })
        expect(left).toEqual([])
    })
})
