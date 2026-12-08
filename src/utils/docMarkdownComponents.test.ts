import { describe, expect, it } from "vitest"
import {
    buttonLinks,
    codeTabsMarkdown,
    linkListMarkdown,
    releaseRows,
    releaseTableMarkdown,
    staticDocComponents,
    type Release,
} from "./docMarkdownComponents"

const absolute = (href: string) => (href.startsWith("/") ? `https://kestra.io${href}` : href)

describe("linkListMarkdown", () => {
    it("writes one bullet per link, with its description on one line", () => {
        expect(
            linkListMarkdown([
                { title: "Tasks", url: "https://kestra.io/docs/tasks", description: "Run a   unit\nof work." },
                { title: "Flow [beta]", url: "https://kestra.io/docs/flow" },
            ]),
        ).toBe(
            [
                "- [Tasks](https://kestra.io/docs/tasks): Run a unit of work.",
                "- [Flow \\[beta\\]](https://kestra.io/docs/flow)",
            ].join("\n"),
        )
    })

    it("nests children one level and heads the list with a title", () => {
        expect(
            linkListMarkdown(
                [{ title: "A", url: "a", children: [{ title: "B", url: "b" }] }, { title: "C", url: "c" }],
                "Guides",
            ),
        ).toBe("## Guides\n\n- [A](a)\n  - [B](b)\n- [C](c)")
    })

    it("is empty without links, title or not", () => {
        expect(linkListMarkdown([], "Guides")).toBe("")
    })
})

describe("codeTabsMarkdown", () => {
    it("writes each tab as a labelled fence, defaulting to bash", () => {
        expect(
            codeTabsMarkdown({
                tabs: [
                    { label: "Claude Code", code: "claude mcp add kestra\nclaude mcp list" },
                    { label: "Cursor", lang: "json", code: '{\n  "a": 1\n}' },
                ],
            }),
        ).toBe(
            [
                "**Claude Code**",
                "",
                "```bash",
                "claude mcp add kestra",
                "claude mcp list",
                "```",
                "",
                "**Cursor**",
                "",
                "```json",
                "{",
                '  "a": 1',
                "}",
                "```",
            ].join("\n"),
        )
    })

    it("uses the group language and a fence longer than any backtick run in the code", () => {
        expect(codeTabsMarkdown({ lang: "md", tabs: [{ label: "A", code: "```\nx\n```" }] })).toBe(
            "**A**\n\n````md\n```\nx\n```\n````",
        )
    })

    it("skips malformed tabs", () => {
        expect(codeTabsMarkdown({ tabs: ["x", { label: "no code" }] })).toBe("")
        expect(codeTabsMarkdown({})).toBe("")
    })
})

describe("buttonLinks", () => {
    it("keeps buttons that have a label and an href, resolving the href", () => {
        expect(
            buttonLinks(
                { buttons: [{ label: "Quickstart →", href: "/docs/quickstart#step-1" }, { label: "x" }] },
                absolute,
            ),
        ).toEqual([{ title: "Quickstart →", url: "https://kestra.io/docs/quickstart#step-1" }])
    })
})

describe("releaseRows", () => {
    const releases: Release[] = [
        { version: "1.0", type: "LTS", released: "2025-09-09" },
        { version: "2.1", type: "Feature", released: "2026-12-01" },
        { version: "1.2", type: "Feature", released: "2026-01-13" },
        { version: "1.3", type: "LTS", released: "2026-03-03" },
        { version: "2.0", type: "LTS", released: "2026-09-08" },
    ]

    it("supports an LTS for a year and a feature release until the next one ships", () => {
        const supported = releaseRows(releases, "supported", "2026-12-03")
        expect(supported.map((row) => [row.version, row.ends, row.latest])).toEqual([
            ["2.1", undefined, true],
            ["2.0", "2027-09-08", false],
            ["1.3", "2027-03-03", false],
        ])
        expect(releaseRows(releases, "ended", "2026-12-03").map((row) => [row.version, row.ends])).toEqual([
            ["1.2", "2026-03-03"],
            ["1.0", "2026-09-09"],
        ])
    })

    it("ends support on the end date itself", () => {
        const versions = (today: string) =>
            releaseRows(releases, "supported", today).map((row) => row.version)
        expect(versions("2026-09-08")).toContain("1.0")
        expect(versions("2026-09-09")).not.toContain("1.0")
    })

    it("lets supportEnds override the computed date", () => {
        const rows = releaseRows(
            [{ version: "1.0", type: "LTS", released: "2025-09-09", supportEnds: "2027-01-01" }],
            "supported",
            "2026-12-03",
        )
        expect(rows.map((row) => row.ends)).toEqual(["2027-01-01"])
    })
})

describe("releaseTableMarkdown", () => {
    const releases = [
        { version: "2.1", type: "Feature", released: "2026-12-01" },
        { version: "2.0", type: "LTS", released: "2026-09-08" },
        { version: "1.2", type: "Feature", released: "2026-01-13" },
        { version: "broken" },
    ]

    it("writes the supported table", () => {
        expect(releaseTableMarkdown({ releases, show: "supported" }, "2026-12-03")).toBe(
            [
                "| Version | Type | Status | Released | Support ends | Release notes |",
                "| --- | --- | --- | --- | --- | --- |",
                "| **2.1** | Feature | ✅ Supported (latest) | 2026-12-01 | Until the next release | [GitHub release](https://github.com/kestra-io/kestra/releases/tag/v2.1.0) |",
                "| **2.0** | LTS | ✅ Supported | 2026-09-08 | 2027-09 | [GitHub release](https://github.com/kestra-io/kestra/releases/tag/v2.0.0) |",
            ].join("\n"),
        )
    })

    it("writes the end-of-life table with its own column title", () => {
        expect(releaseTableMarkdown({ releases, show: "ended" }, "2026-12-03")).toBe(
            [
                "| Version | Type | Status | Released | Support ended | Release notes |",
                "| --- | --- | --- | --- | --- | --- |",
                "| **1.2** | Feature | ⛔ End of life | 2026-01-13 | 2026-09 | [GitHub release](https://github.com/kestra-io/kestra/releases/tag/v1.2.0) |",
            ].join("\n"),
        )
    })

    it("says so when there is nothing to list", () => {
        expect(releaseTableMarkdown({ show: "ended" }, "2026-12-03")).toBe("No end-of-life releases.")
        expect(releaseTableMarkdown({}, "2026-12-03")).toBe("No supported releases.")
    })
})

describe("staticDocComponents", () => {
    const components = staticDocComponents(absolute, "2026-12-03")

    it("lists the home page buttons and the support links", () => {
        expect(
            components.HomePageButtons({ buttons: [{ label: "Why Kestra?", href: "/docs/why-kestra" }] }),
        ).toBe("- [Why Kestra?](https://kestra.io/docs/why-kestra)")
        expect(components.SupportLinks({ title: "Support" })).toBe(
            [
                "## Support",
                "",
                "- [Community Slack](https://kestra.io/slack): Discuss topics with other users and kestra Team",
                "- [GitHub](https://github.com/kestra-io/kestra): Give our open-source project a star",
                "- [Help Center](https://kestra.io/demo): Contact support for help with your Enterprise account",
            ].join("\n"),
        )
    })

    it("links the logo pack and drops what has no text form", () => {
        expect(components.DownloadLogoPack({})).toBe(
            "[Download Logo Pack](https://kestra.io/kestra-logo-kit.zip)",
        )
        expect(components.CardLogos({})).toBe("")
        expect(components.LegacyAnchorRedirect({ anchors: { a: "/docs/x#a" } })).toBe("")
    })
})
