import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import {
    childCardDescription,
    childCardTitle,
    childTableOfContents,
    guideCardDescription,
    latestDocComponents,
    LATEST_DOC_COMPONENTS,
    recentPosts,
    selectChildCardDocs,
    tocChildren,
    type ChildCardDoc,
    type TocItem,
} from "./docChildCards"
import { buildDocMarkdown } from "./docMarkdown"

const doc = (
    id: string,
    data: Partial<ChildCardDoc["data"]> = {},
    extra: Partial<ChildCardDoc> = {},
): ChildCardDoc => ({
    id,
    filePath: `src/contents/docs/${id}/index.md`,
    data: { title: `Title of ${id}`, ...data },
    ...extra,
})

const docs: ChildCardDoc[] = [
    doc("workflow-components"),
    doc("workflow-components/tasks", { description: "Run a unit of work." }, {
        filePath: "src/contents/docs/05.workflow-components/01.tasks/index.md",
    }),
    doc("workflow-components/flow", { sidebarTitle: "Flow" }, {
        filePath: "src/contents/docs/05.workflow-components/00.flow/index.md",
    }),
    doc("workflow-components/tasks/runnable"),
    doc("workflow-components-extra"),
    doc("installation/docker"),
]

describe("selectChildCardDocs", () => {
    it("keeps direct children only, ordered by source file", () => {
        expect(selectChildCardDocs(docs, "workflow-components").map(({ doc }) => doc.id)).toEqual([
            "workflow-components/flow",
            "workflow-components/tasks",
        ])
    })

    it("reverses the order on request", () => {
        expect(
            selectChildCardDocs(docs, "workflow-components", undefined, true).map(({ doc }) => doc.id),
        ).toEqual(["workflow-components/tasks", "workflow-components/flow"])
    })

    it("falls back to the id when a source file is unknown", () => {
        const unfiled = [
            { ...doc("a/z"), filePath: undefined },
            { ...doc("a/b"), filePath: undefined },
        ]
        expect(selectChildCardDocs(unfiled, "a").map(({ doc }) => doc.id)).toEqual(["a/b", "a/z"])
    })

    it("returns the listed items in their written order", () => {
        const items = [{ id: "installation/docker", title: "Docker" }, { id: "workflow-components" }]
        expect(selectChildCardDocs(docs, "ignored", items)).toEqual([
            { doc: docs[5], item: items[0] },
            { doc: docs[0], item: items[1] },
        ])
    })

    it("throws on an item that names no page", () => {
        expect(() => selectChildCardDocs(docs, "x", [{ id: "missing/page" }])).toThrow(
            "ChildCard could not find a documentation page with id: missing/page",
        )
    })
})

describe("childCardTitle", () => {
    it("prefers the item title, then the sidebar title, then the page title", () => {
        const page = doc("a", { sidebarTitle: "Short" })
        expect(childCardTitle(page, { id: "a", title: "Custom" })).toBe("Custom")
        expect(childCardTitle(page, { id: "a" })).toBe("Short")
        expect(childCardTitle(doc("b"))).toBe("Title of b")
    })
})

describe("childCardDescription", () => {
    it("uses the frontmatter description when there is one", () => {
        expect(childCardDescription(doc("a", { description: "From frontmatter." }, { body: "Body." }))).toBe(
            "From frontmatter.",
        )
    })

    it("falls back to the first prose line, skipping imports and headings", () => {
        const body = [
            'import ChildCard from "~/components/docs/ChildCard.astro"',
            "",
            "## Heading",
            "First prose line.",
            "Second line.",
        ].join("\n")
        expect(childCardDescription(doc("a", {}, { body }))).toBe("First prose line.")
    })

    it("resolves relative links in the fallback line against the page's directory", () => {
        const body = "Follow the [Quickstart](./01.quickstart/index.md) or [the site](https://kestra.io)."
        expect(childCardDescription(doc("getting-started/intro", {}, { body }))).toBe(
            "Follow the [Quickstart](/docs/getting-started/./quickstart) or [the site](https://kestra.io).",
        )
    })

    it("is empty when the page has neither", () => {
        expect(childCardDescription(doc("a"))).toBe("")
        expect(childCardDescription(doc("a", {}, { body: "# Only a heading\n" }))).toBe("")
    })
})

describe("guideCardDescription", () => {
    it("is the first line that is neither blank nor a heading", () => {
        expect(guideCardDescription(doc("a", {}, { body: "\n# Title\nLearn to [sync](./x.md).\nMore." }))).toBe(
            "Learn to [sync](./x.md).",
        )
        expect(guideCardDescription(doc("a"))).toBeUndefined()
    })
})

describe("childTableOfContents", () => {
    const navTree: TocItem[] = [
        {
            title: "Section",
            path: "#",
            children: [
                {
                    title: "API Reference",
                    path: "/docs/api-reference",
                    children: [
                        { title: "Enterprise", path: "/docs/api-reference/enterprise" },
                        { title: "Open Source", path: "/docs/api-reference/open-source" },
                    ],
                },
            ],
        },
    ]

    it("returns the children of the node found in the navigation tree", () => {
        expect(childTableOfContents(navTree, docs, "api-reference").map((item) => item.path)).toEqual([
            "/docs/api-reference/enterprise",
            "/docs/api-reference/open-source",
        ])
    })

    it("falls back to the direct child pages when the tree has no such node", () => {
        expect(childTableOfContents(navTree, docs, "workflow-components")).toEqual([
            {
                title: "Title of workflow-components/tasks",
                sidebarTitle: undefined,
                path: "/docs/workflow-components/tasks",
                children: [],
            },
            {
                title: "Title of workflow-components/flow",
                sidebarTitle: "Flow",
                path: "/docs/workflow-components/flow",
                children: [],
            },
        ])
    })
})

describe("tocChildren", () => {
    const child = (path: string): TocItem => ({ title: path, path })

    it("shows a second level unless max is 0", () => {
        const link = { ...child("/a"), children: [child("/a/b"), child("/a/c")] }
        expect(tocChildren(link)).toHaveLength(2)
        expect(tocChildren(link, 1)).toHaveLength(2)
        expect(tocChildren(link, 0)).toEqual([])
    })

    it("hides a lone child that is the page itself", () => {
        expect(tocChildren({ ...child("/a"), children: [child("/a")] })).toEqual([])
        expect(tocChildren({ ...child("/a"), children: [child("/a/b")] })).toHaveLength(1)
        expect(tocChildren(child("/a"))).toEqual([])
    })
})

describe("recentPosts", () => {
    it("returns the newest posts first without reordering its input", () => {
        const posts = ["2026-01-01", "2026-03-01", "2026-02-01"].map((date, index) => ({
            id: `post-${index}`,
            data: { title: `Post ${index}`, date: new Date(date) },
        }))
        expect(recentPosts(posts, 2).map((post) => post.id)).toEqual(["post-1", "post-2"])
        expect(posts.map((post) => post.id)).toEqual(["post-0", "post-1", "post-2"])
    })
})

describe("latestDocComponents", () => {
    const components = latestDocComponents({
        pagePath: "/docs/workflow-components",
        today: "2026-12-03",
        docs,
        navTree: [],
        posts: [
            { id: "old", data: { title: "Old", date: new Date("2025-01-01") } },
            { id: "release-2-1", data: { title: "Kestra 2.1", date: new Date("2026-12-01") } },
        ],
        pluginCount: "2,900",
    })

    it("lists the current page's children with absolute URLs", () => {
        expect(components.ChildCard({})).toBe(
            [
                "- [Flow](https://kestra.io/docs/workflow-components/flow)",
                "- [Title of workflow-components/tasks](https://kestra.io/docs/workflow-components/tasks): Run a unit of work.",
            ].join("\n"),
        )
    })

    it("honours directory, title, reverse and items", () => {
        expect(components.ChildCard({ directory: "/docs/installation", title: "Install" })).toBe(
            "## Install\n\n- [Title of installation/docker](https://kestra.io/docs/installation/docker)",
        )
        expect(components.ChildCard({ reverse: true }).split("\n")[1]).toBe(
            "- [Flow](https://kestra.io/docs/workflow-components/flow)",
        )
        expect(
            components.ChildCard({
                items: [{ id: "installation/docker", title: "Docker" }, "junk", { title: "no id" }],
            }),
        ).toBe("- [Docker](https://kestra.io/docs/installation/docker)")
    })

    it("lists nothing for the docs index without a directory", () => {
        expect(latestDocComponents({ pagePath: "/docs", today: "2026-12-03", docs }).ChildCard({})).toBe("")
    })

    it("lists guides with a plain-text first line", () => {
        const guides = latestDocComponents({
            pagePath: "/docs/how-to-guides",
            today: "2026-12-03",
            docs: [doc("how-to-guides/sync", {}, { body: "# Sync\nLearn to [sync](./x.md) `flows`." })],
        })
        expect(guides.GuidesChildCard({})).toBe(
            "- [Title of how-to-guides/sync](https://kestra.io/docs/how-to-guides/sync): Learn to sync flows.",
        )
    })

    it("nests the table of contents and honours pageUrl and max", () => {
        const withTree = latestDocComponents({
            pagePath: "/docs/terraform",
            today: "2026-12-03",
            docs,
            navTree: [
                {
                    title: "Terraform",
                    path: "/docs/terraform",
                    children: [
                        {
                            title: "Resources",
                            sidebarTitle: "Res",
                            path: "/docs/terraform/resources",
                            children: [
                                { title: "Flow", path: "/docs/terraform/resources/flow" },
                                { title: "KV", path: "/docs/terraform/resources/kv" },
                            ],
                        },
                    ],
                },
            ],
        })
        expect(withTree.ChildTableOfContents({})).toBe(
            [
                "- [Res](https://kestra.io/docs/terraform/resources)",
                "  - [Flow](https://kestra.io/docs/terraform/resources/flow)",
                "  - [KV](https://kestra.io/docs/terraform/resources/kv)",
            ].join("\n"),
        )
        expect(withTree.ChildTableOfContents({ max: 0 })).toBe(
            "- [Res](https://kestra.io/docs/terraform/resources)",
        )
        expect(withTree.ChildTableOfContents({ pageUrl: "/docs/terraform/resources/" })).toBe(
            [
                "- [Flow](https://kestra.io/docs/terraform/resources/flow)",
                "- [KV](https://kestra.io/docs/terraform/resources/kv)",
            ].join("\n"),
        )
    })

    it("writes the plugin count, the latest posts and the API specs", () => {
        expect(components.PluginCount({})).toBe("2,900+")
        expect(components.WhatsNew({})).toBe(
            [
                "## What's New in Kestra",
                "",
                "- [Kestra 2.1](https://kestra.io/blogs/release-2-1)",
                "- [Old](https://kestra.io/blogs/old)",
            ].join("\n"),
        )
        expect(components.ApiDoc({})).toBe("[OpenAPI specification](https://kestra.io/kestra.yml)")
        expect(components.ApiDocEE({})).toBe("[OpenAPI specification](https://kestra.io/kestra-ee.yml)")
    })

    it("lists the operations of each edition's spec when it is loaded", () => {
        const operation = (tag: string, summary: string) => ({ tags: [tag], summary })
        const withSpecs = latestDocComponents({
            pagePath: "/docs/api-reference/open-source",
            today: "2026-12-22",
            apiSpecs: {
                oss: { paths: { "/api/v1/flows": { post: operation("Flows", "Create") } } },
                ee: { paths: { "/api/v1/tenants": { get: operation("Tenants", "List tenants") } } },
            },
        })
        const oss = withSpecs.ApiDoc({})
        const ee = withSpecs.ApiDocEE({})
        expect(oss).toContain("- `POST /api/v1/flows`: Create")
        expect(oss).toContain("[OpenAPI specification](https://kestra.io/kestra.yml)")
        expect(ee).toContain("- `GET /api/v1/tenants`: List tenants")
        expect(ee).toContain("[OpenAPI specification](https://kestra.io/kestra-ee.yml)")
    })

    it("has a renderer for every listed name", () => {
        expect(Object.keys(components).sort()).toEqual([...LATEST_DOC_COMPONENTS].sort())
    })
})

describe("docs content", () => {
    const root = join(process.cwd(), "src/contents/docs")
    const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter((file) =>
        /\.mdx?$/.test(file),
    )
    const components = Object.fromEntries(LATEST_DOC_COMPONENTS.map((name) => [name, () => ""]))

    it("uses no component the Markdown twin cannot expand", () => {
        const leaks = files.flatMap((file) => {
            const source = readFileSync(join(root, file), "utf8").replace(/^---\n[\s\S]*?\n---\n/, "")
            const twin = buildDocMarkdown({ title: "T", url: "https://kestra.io/docs/t" }, source, undefined, components)
            const outsideCode = twin
                .replace(/^( *)(`{3,}|~{3,})[\s\S]*?^\1\2[ \t]*$/gm, "")
                .replace(/`[^`\n]*`/g, "")
            const tags = outsideCode.match(/<[A-Z][A-Za-z0-9]*(?=[\s/>])|<iframe\b|^import .*["']~\/|^export const /gm) ?? []
            return tags.map((tag) => `${file}: ${tag}`)
        })
        expect(leaks).toEqual([])
    })
})
