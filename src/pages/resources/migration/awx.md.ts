import type { APIRoute } from "astro"
import { getEntry } from "astro:content"
import { mdxToMarkdown } from "~/components/vra-migration-guide/mdxToMarkdown"
import {
    AAP,
    CLOSING,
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
    QUOTE,
    STARTS,
    STATUS,
    STEPS,
    SURVEY,
    runEditions,
} from "~/components/awx-migration-guide/guide"
import {
    AWX_EXPORT,
    KESTRA_APP,
    KESTRA_FLOW,
    PLAYBOOK,
} from "~/components/awx-migration-guide/lab"
import awxSurvey from "~/components/awx-migration-guide/assets/awx-survey-launch.png"
import awxJobOutput from "~/components/awx-migration-guide/assets/awx-job-output.png"
import kestraApp from "~/components/awx-migration-guide/assets/kestra-app-form.png"
import kestraExecution from "~/components/awx-migration-guide/assets/kestra-execution-logs.png"
import { fence, groupedTable, table } from "~/components/migration/markdown"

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
            side?.kind === "terminal"
                ? terminal(side.lines)
                : side?.kind === "code"
                  ? fence(side.lang === "yaml" ? "yaml" : "", side.code)
                  : ""
        return [
            `### ${step.title}`,
            step.text,
            step.ctas.map((cta) => `[${cta.label}](${cta.href})`).join(" · "),
            visual,
            side?.note ?? "",
            numbered(step.visual.checks),
        ]
            .filter(Boolean)
            .join("\n\n")
    }).join("\n\n")

    const image = (img: { src: string }, alt: string) => `![${alt}](${link(img.src)})`

    const body = [
        `# ${HERO.title}`,
        `**${HERO.subhead}** ${HERO.lead}`,
        `## ${STATUS.title}\n\n${cards(STATUS.items)}\n\n${STATUS.after} ${STATUS.links.map((l) => `[${l.label}](${l.href})`).join(" · ")}`,
        `## Why Teams Leave AWX and AAP\n\n${cards(LEAVE)}\n\n> ${QUOTE.text} (${QUOTE.person}, ${QUOTE.company}: ${link(QUOTE.href)})`,
        `## AWX and AAP vs Kestra\n\n${table(["", "AWX / AAP", "Kestra"], COMPARE_ROWS.map((r) => [r.label, ...r.values]))}\n\n[${COMPARE_MORE.label}](${COMPARE_MORE.href})`,
        [
            `## ${HOW.title}`,
            numbered(HOW.steps.map((s) => `**${s.title}.** ${s.text}`)),
            `The playbook, playbooks/patch.yml:\n\n${fence("yaml", PLAYBOOK)}`,
            HOW.playbookCaption,
            `${HOW.awxTitle}:\n\n${HOW.awxScreens.map((label) => `- [${label}]`).join("\n")}`,
            numbered(HOW.callouts),
            `${HOW.kestraTitle}:\n\n${fence("yaml", KESTRA_FLOW)}`,
            `${HOW.exportLabel.replace(/^See /, "The ")}:\n\n${fence("yaml", AWX_EXPORT)}`,
            image(awxJobOutput, "AWX job output for linux-patching, ending with the PLAY RECAP"),
            HOW.awxResultCaption,
            image(kestraExecution, "Kestra execution logs for linux_patching, ending with the same PLAY RECAP"),
            HOW.resultCaption,
        ].join("\n\n"),
        [
            `## ${SURVEY.title}`,
            SURVEY.lead,
            image(awxSurvey, "AWX launch dialog for the linux-patching job template, survey step"),
            SURVEY.awxCaption,
            ...SURVEY.doors.map((door) =>
                [
                    `### ${door.label}`,
                    door.placeholder
                        ? `[${door.placeholder}]`
                        : image(kestraApp, "Kestra App form for the linux_patching flow"),
                    door.placeholder ? door.caption : `${door.caption} [${SURVEY.link.label}](${SURVEY.link.href})`,
                ].join("\n\n"),
            ),
            `[${SURVEY.history.placeholder}]`,
            SURVEY.history.caption,
            `How the App is defined:\n\n${fence("yaml", KESTRA_APP)}`,
            `${SURVEY.flowRef} "${HOW.title}" above.`,
        ].join("\n\n"),
        `## ${STARTS.title}\n\n${STARTS.lead}\n\n${cards(STARTS.items)}\n\n${STARTS.after}`,
        `## ${PLAN_TITLE}\n\n${plan}`,
        `## ${AAP.title}\n\n${AAP.lead}\n\n${table(AAP.components.columns, AAP.components.rows.map((r) => r.cells))}\n\n### ${AAP.plan.label}\n\n${table(AAP.plan.columns, AAP.plan.rows.map((r) => r.cells))}\n\n${AAP.after}\n\n[${AAP.screenshot}]\n\n[${COMPARE_MORE.label}](${COMPARE_MORE.href})`,
        `## ${PATTERNS.title}\n\n${toMd(PATTERNS.lead)}\n\n${cards(PATTERNS.items)}`,
        `## AWX to Kestra Mapping\n\n${MAPPING_LEAD}\n\n### Concepts\n\n${groupedTable(["AWX / AAP", "Kestra", "In the flow YAML"], MAPPING)}\n\n### Pitfalls\n\n${numbered(PITFALLS[0].rows.map((r) => `**${r.cells[0]}.** ${r.cells[1]}`))}`,
        `## Where to Run the Flows\n\nThe same flows run on all three editions.\n\n${runEditions()
            .map((e) => `- **${e.title}.** ${e.text} [${e.cta.label}](${e.cta.href})`)
            .join("\n")}`,
        ...(faq ? [`## Questions from AWX and AAP Teams\n\n${faq}`] : []),
        `## ${CLOSING.title}\n\n${CLOSING.lead}\n\n[${CLOSING.primary.label}](${CLOSING.primary.href}) · [${CLOSING.secondary.label}](${CLOSING.secondary.href})`,
    ].join("\n\n")

    return new Response(`${body.replaceAll("](/", `](${link("/")}`)}\n`, {
        status: 200,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
}
