import type { APIRoute } from "astro"
import { getEntry } from "astro:content"
import { mdxToMarkdown } from "~/components/vra-migration-guide/mdxToMarkdown"
import {
    AAP,
    COMPARE_MORE,
    COMPARE_ROWS,
    HERO,
    HOW,
    LEAVE,
    MAPPING,
    MAPPING_LEAD,
    PATTERNS,
    PITFALLS,
    PLAN_TITLE,
    STARTS,
    STATUS,
    STEPS,
    SURVEY,
    runEditions,
} from "~/components/awx-migration-guide/guide"
import { RESTART_CURL } from "~/components/awx-migration-guide/code"
import { fence, groupedTable, table } from "~/components/migration/markdown"

// Screenshots, code and terminal output still to come from the lab.
const SCREENSHOT = "[screenshot to come]"
const CODE = "[code to come]"

const toMd = (html: string) =>
    mdxToMarkdown(html.replace(/<code>(.*?)<\/code>/g, "`$1`")).trimEnd()

const cards = (items: readonly { title: string; text: string }[]) =>
    items.map((item) => `- **${item.title}.** ${toMd(item.text)}`).join("\n")

const numbered = (items: readonly string[]) =>
    items.map((item, i) => `${i + 1}. ${item}`).join("\n")

const terminal = (lines: { cmd?: string; out?: string[]; note?: string }[]) =>
    fence(
        "",
        lines
            .flatMap((line) =>
                line.cmd
                    ? [`$ ${line.cmd}`]
                    : [...(line.out ?? []), ...(line.note ? [`# ${line.note}`] : [])],
            )
            .join("\n"),
    )

export const GET: APIRoute = async ({ site }) => {
    const post = await getEntry("resources", "awx-migration-guide")
    if (!post) return new Response("Not found", { status: 404 })
    const link = (path: string) => new URL(path, site).href
    const faq = (post.data.faq ?? [])
        .map(({ question, answer }) => `**${question}**\n\n${toMd(answer)}`)
        .join("\n\n")

    const plan = STEPS.map((step) => {
        const side = step.visual.side
        const visual =
            side?.kind === "terminal" ? terminal(side.lines) : side ? CODE : ""
        return [
            `### ${step.title}`,
            step.text,
            step.ctas.map((cta) => `[${cta.label}](${cta.href})`).join(" · "),
            visual,
            numbered(step.visual.checks),
        ]
            .filter(Boolean)
            .join("\n\n")
    }).join("\n\n")

    const body = [
        `# ${HERO.title}`,
        HERO.byline,
        `**${HERO.subhead}** ${HERO.lead}`,
        `## ${STATUS.title}\n\n${cards(STATUS.items)}\n\n${STATUS.after} [${STATUS.link.label}](${STATUS.link.href})`,
        `## Why Teams Leave AWX and AAP\n\n${cards(LEAVE)}\n\n> We use Ansible for the heavy lifting, and we're developing a lot more API integrations in Python. (Principal Hosting, Fortune 500 industrial company: ${link("/stories/fortune-500-company")})`,
        `## AWX and AAP vs Kestra\n\n${table(["", "AWX / AAP", "Kestra"], COMPARE_ROWS.map((r) => [r.label, ...r.values]))}\n\n[${COMPARE_MORE.label}](${COMPARE_MORE.href})`,
        `## ${STARTS.title}\n\n${STARTS.lead}\n\n${cards(STARTS.items)}\n\n${STARTS.after}`,
        `## ${AAP.title}\n\n${AAP.lead}\n\n${table(AAP.components.columns, AAP.components.rows.map((r) => r.cells))}\n\n### ${AAP.plan.label}\n\n${table(AAP.plan.columns, AAP.plan.rows.map((r) => r.cells))}\n\n${AAP.after}\n\n[${COMPARE_MORE.label}](${COMPARE_MORE.href})`,
        `## ${HOW.title}\n\n${numbered(HOW.steps.map((s) => `**${s.title}.** ${s.text}`))}\n\n${CODE}\n\n${numbered(HOW.callouts)}\n\n${CODE}\n\n${SCREENSHOT}\n\n[${HOW.foot.label}](${HOW.foot.href})`,
        `## ${SURVEY.title}\n\n${SURVEY.lead}\n\n${SCREENSHOT}\n\n${CODE}\n\n${fence("", RESTART_CURL)}\n\n${numbered(SURVEY.callouts)}\n\n[${SURVEY.link.label}](${SURVEY.link.href})`,
        `## ${PLAN_TITLE}\n\n${plan}`,
        `## ${PATTERNS.title}\n\n${toMd(PATTERNS.lead)}\n\n${cards(PATTERNS.items)}`,
        `## AWX to Kestra Mapping\n\n${MAPPING_LEAD}\n\n### Concepts\n\n${groupedTable(["AWX / AAP", "Kestra", "In the flow YAML"], MAPPING)}\n\n### Pitfalls\n\n${numbered(PITFALLS[0].rows.map((r) => `**${r.cells[0]}.** ${r.cells[1]}`))}`,
        `## Where to Run the Flows\n\nThe same flows run on all three editions.\n\n${runEditions()
            .map((e) => `- **${e.title}.** ${e.text} [${e.cta.label}](${e.cta.href})`)
            .join("\n")}`,
        ...(faq ? [`## Questions from AWX and AAP Teams\n\n${faq}`] : []),
    ].join("\n\n")

    return new Response(`${body.replaceAll("](/", `](${link("/")}`)}\n`, {
        status: 200,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
}
