import type { APIRoute } from "astro"
import { getEntry } from "astro:content"
import { mdxToMarkdown } from "~/components/vra-migration-guide/mdxToMarkdown"
import {
    COMPARE,
    DIAGRAMS,
    HERO,
    HOW,
    LEAVE,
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
import aapSurvey from "~/components/awx-migration-guide/assets/aap-survey-launch.png"
import awxSchedule from "~/components/awx-migration-guide/assets/awx-schedule.png"
import awxJobOutput from "~/components/awx-migration-guide/assets/awx-job-output.png"
import kestraApp from "~/components/awx-migration-guide/assets/kestra-app-form.png"
import kestraExecution from "~/components/awx-migration-guide/assets/kestra-execution-logs.png"
import { fence, table } from "~/components/migration/markdown"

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
            ...step.paragraphs.map((block) =>
                typeof block === "string" ? block : block.map((item) => `- ${item}`).join("\n"),
            ),
            step.note ?? "",
            step.cta ? `[${step.cta.label}](${step.cta.href})` : "",
            visual.kind === "inventory" ? fence("", INVENTORY_TERMINAL) : "",
            ...(visual.kind === "results"
                ? [
                      `**${visual.labels[0]}**`,
                      image(awxJobOutput, "AWX job output for linux-patching, ending with the PLAY RECAP"),
                      visual.awxCaption,
                      `**${visual.labels[1]}**`,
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
            ...(visual.kind === "schedule"
                ? [
                      image(awxSchedule, "AWX schedule details for weekly-patch, switched off"),
                      visual.caption,
                  ]
                : []),
        ]
            .filter(Boolean)
            .join("\n\n")
    }).join("\n\n")

    const body = [
        `# ${HERO.title}`,
        `**${HERO.subhead}**\n\n${links(HERO.ctas)}`,
        `## ${LEAVE.title}\n\n${LEAVE.lead}\n\n${columns(LEAVE.columns)}\n\n**${LEAVE.why.title}**\n\n${LEAVE.why.bullets.map((b) => `- ${b}`).join("\n")}\n\n> ${QUOTE.text} (${QUOTE.person}, ${QUOTE.company}: ${link(QUOTE.href)})`,
        `## ${DIAGRAMS.title}\n\n${DIAGRAMS.lead}\n\n${DIAGRAMS.todayAlt}\n\n${DIAGRAMS.kestraAlt}`,
        `## ${COMPARE.title}\n\n${table(["", ...COMPARE.columns], COMPARE.rows.map((r) => [r.label, ...r.values]))}\n\n${COMPARE.moreLead}: ${links(COMPARE.more)}`,
        [
            `## ${HOW.title}`,
            HOW.lead.join("  \n"),
            `${HOW.controllerTitle}:\n\n${HOW.screens
                .map((label) => `- ${label}`)
                .join("\n")}`,
            numbered([...HOW.callouts, HOW.extraCallout]),
            `${HOW.kestraTitle}:\n\n${fence("yaml", KESTRA_FLOW)}`,
        ].join("\n\n"),
        [
            `## ${SURVEY.title}`,
            SURVEY.lead.join("  \n"),
            ...SURVEY.controllers.map((item, i) =>
                [
                    `### ${item.label}`,
                    i === 0
                        ? image(awxSurvey, "AWX launch dialog for the linux-patching job template, on the Survey step")
                        : image(aapSurvey, "AAP Prompt on Launch page for the linux-patching job template, on the Survey step"),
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
                          : [
                                `${SURVEY.agent.title}:`,
                                `> ${SURVEY.agent.request}`,
                                fence("", `${SURVEY.agent.call}\n${SURVEY.agent.result}`),
                                SURVEY.agent.reply,
                                table(SURVEY.agent.table.head, SURVEY.agent.table.rows),
                            ].join("\n\n"),
                    door.caption,
                ].join("\n\n"),
            ),
            SURVEY.after,
        ].join("\n\n"),
        `## ${PLAN_TITLE}\n\n${plan}`,
        `## ${REVIEW.title}\n\n${REVIEW.items
            .map((item) => `- **${item.title}.** ${item.text} [${REVIEW.download}](${item.pdf})`)
            .join("\n")}`,
        `## ${START.title}\n\n${START.items
            .map((item) =>
                `- **${item.title}.** ${item.text} [${item.cta.label}](${item.cta.href})`,
            )
            .join("\n")}`,
        ...(faq ? [`## Questions from AWX and AAP Teams\n\n${faq}`] : []),
    ].join("\n\n")

    return new Response(`${body.replaceAll("](/", `](${link("/")}`)}\n`, {
        status: 200,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
}
