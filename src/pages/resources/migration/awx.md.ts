import type { APIRoute } from "astro"
import { getEntry } from "astro:content"
import { mdxToMarkdown } from "~/components/vra-migration-guide/mdxToMarkdown"
import {
    COMPARE,
    COSTS,
    DIAGRAMS,
    HERO,
    HOW,
    LEAVE,
    MAPPING,
    MAPPING_COLUMNS,
    MAPPING_DOWNLOAD,
    MAPPING_LEAD,
    MAPPING_LEGEND,
    MAPPING_PDF,
    MAPPING_TITLE,
    PLAN_TITLE,
    QUOTE,
    REVIEW,
    START,
    STEPS,
    SURVEY,
} from "~/components/awx-migration-guide/guide"
import {
    API_CURL,
    INVENTORY_TERMINAL,
    KESTRA_FLOW,
    LAUNCH_TASK,
} from "~/components/awx-migration-guide/lab"
import awxSurvey from "~/components/awx-migration-guide/assets/awx-survey-launch.png"
import awxJobOutput from "~/components/awx-migration-guide/assets/awx-job-output.png"
import kestraApp from "~/components/awx-migration-guide/assets/kestra-app-form.png"
import kestraExecution from "~/components/awx-migration-guide/assets/kestra-execution-logs.png"
import { fence, groupedTable, table } from "~/components/migration/markdown"

const toMd = (html: string) =>
    mdxToMarkdown(html.replace(/<code>(.*?)<\/code>/g, "`$1`")).trimEnd()

// The guide's bullets and paragraphs are already inline markdown.
const columns = (items: readonly { title: string; bullets: string[] }[]) =>
    items
        .map((item) => `### ${item.title}\n\n${item.bullets.map((b) => `- ${b}`).join("\n")}`)
        .join("\n\n")

const numbered = (items: readonly string[]) =>
    items.map((item, i) => `${i + 1}. ${item}`).join("\n")

const links = (items: readonly { label: string; href: string }[]) =>
    items.map((l) => `[${l.label}](${l.href})`).join(" · ")

export const GET: APIRoute = async ({ site }) => {
    const post = await getEntry("resources", "awx-migration-guide")
    if (!post) return new Response("Not found", { status: 404 })
    const link = (path: string) => new URL(path, site).href
    const faq = (post.data.faq ?? [])
        .map(({ question, answer }) => `**${question}**\n\n${toMd(answer)}`)
        .join("\n\n")

    const image = (img: { src: string }, alt: string) => `![${alt}](${link(img.src)})`

    const plan = STEPS.map((step, i) => {
        const visual = step.visual
        return [
            `### ${i + 1}. ${step.label}`,
            ...step.paragraphs,
            step.cta ? `[${step.cta.label}](${step.cta.href})` : "",
            visual.kind === "inventory" ? fence("", INVENTORY_TERMINAL) : "",
            ...(visual.kind === "results"
                ? [
                      image(awxJobOutput, "AWX job output for linux-patching, ending with the PLAY RECAP"),
                      visual.awxCaption,
                      image(kestraExecution, "Kestra execution logs for linux_patching, ending with the same PLAY RECAP"),
                      visual.kestraCaption,
                  ]
                : []),
            ...(visual.kind === "launch"
                ? [
                      `> **${visual.callout.title}.** ${visual.callout.body}`,
                      fence("yaml", LAUNCH_TASK),
                  ]
                : []),
            visual.kind === "placeholder" ? `[${visual.placeholder}]` : "",
        ]
            .filter(Boolean)
            .join("\n\n")
    }).join("\n\n")

    const body = [
        `# ${HERO.title}`,
        `**${HERO.subhead}** ${HERO.lead}`,
        `## ${LEAVE.title}\n\n${columns(LEAVE.columns)}\n\n${LEAVE.after}\n\n> ${QUOTE.text} (${QUOTE.person}, ${QUOTE.company}: ${link(QUOTE.href)})`,
        `## ${DIAGRAMS.title}\n\n${DIAGRAMS.lead}\n\n${DIAGRAMS.todayAlt}\n\n${DIAGRAMS.kestraAlt}`,
        `## ${COMPARE.title}\n\n${table(["", ...COMPARE.columns], COMPARE.rows.map((r) => [r.label, ...r.values]))}\n\n${COMPARE.moreLead}: ${links(COMPARE.more)}`,
        [
            `## ${HOW.title}`,
            HOW.lead,
            ...HOW.controllers.map(
                (controller) =>
                    `${HOW.controllerTitle}, ${controller.label}:\n\n${[
                        ...(controller.recording ? [controller.recording] : []),
                        ...controller.screens,
                    ]
                        .map((label) => `- [${label}]`)
                        .join("\n")}`,
            ),
            numbered(HOW.callouts),
            `${HOW.kestraTitle}:\n\n${fence("yaml", KESTRA_FLOW)}`,
        ].join("\n\n"),
        [
            `## ${SURVEY.title}`,
            SURVEY.lead,
            ...SURVEY.controllers.map((item) =>
                [
                    `### ${item.label}`,
                    item.placeholder
                        ? `[${item.placeholder}]`
                        : image(awxSurvey, "AWX launch dialog for the linux-patching job template, survey step"),
                    item.caption,
                ].join("\n\n"),
            ),
            ...SURVEY.doors.map((door) =>
                [
                    `### ${door.label}`,
                    door.kind === "app"
                        ? image(kestraApp, "Kestra App form for the linux_patching flow")
                        : door.kind === "curl"
                          ? fence("", API_CURL)
                          : `[${door.placeholder}]`,
                    door.caption,
                ].join("\n\n"),
            ),
            `[${SURVEY.history.placeholder}]`,
            SURVEY.history.caption,
        ].join("\n\n"),
        `## ${PLAN_TITLE}\n\n${plan}`,
        `## ${COSTS.title}\n\n${columns(
            COSTS.columns.map((column) => ({
                ...column,
                bullets: column.bullets.map((b) =>
                    b.includes("AWS Marketplace") ? `${b} (${COSTS.priceTodo})` : b,
                ),
            })),
        )}\n\n[${COSTS.screenshot}]\n\n${COSTS.after}`,
        [
            `## ${MAPPING_TITLE}`,
            `${MAPPING_LEAD} [${MAPPING_DOWNLOAD}](${MAPPING_PDF})`,
            MAPPING_LEGEND.map((entry) => `- **${entry.term}.** ${entry.text}`).join("\n"),
            groupedTable(
                MAPPING_COLUMNS,
                MAPPING.map((group) => ({
                    ...group,
                    rows: group.rows.map((row) => ({
                        cells: [
                            "tag" in row ? `${row.cells[0]} (${row.tag})` : row.cells[0],
                            ...row.cells.slice(1),
                        ],
                    })),
                })),
            ),
        ].join("\n\n"),
        `## ${REVIEW.title}\n\n${REVIEW.items
            .map((item) =>
                [
                    `- **${item.title}.** ${item.text}`,
                    "handout" in item ? `\n  - [${item.handout}]` : "",
                ].join(""),
            )
            .join("\n")}`,
        `## ${START.title}\n\n${START.items
            .map((item) =>
                `- **${item.title}.** ${item.text} [${item.cta.label}](${item.cta.href})`,
            )
            .join("\n")}\n\n${START.after} [${START.afterLink.label}](${START.afterLink.href}).`,
        ...(faq ? [`## Questions from AWX and AAP Teams\n\n${faq}`] : []),
    ].join("\n\n")

    return new Response(`${body.replaceAll("](/", `](${link("/")}`)}\n`, {
        status: 200,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
}
