import type { APIRoute } from "astro"
import {
    CHARACTER_ROWS,
    DESCRIPTION,
    EXAMPLES,
    FAQ,
    FIELD_ROWS,
    FORMAT_ROWS,
    KESTRA_EXAMPLE,
    KESTRA_POINTS,
    NICKNAMES,
    PAGE_PATH,
    STEPS,
} from "~/components/cron-generator/content"
import { fence, table } from "~/components/migration/markdown"

const toMd = (html: string) =>
    html
        .replace(/<\/?p>/g, "")
        .replace(/<code>(.*?)<\/code>/g, "`$1`")
        .replace(/<strong>(.*?)<\/strong>/g, "**$1**")
        .replace(/<a href="([^"]+)">(.*?)<\/a>/g, "[$2]($1)")
        .trim()

/**
 * The generator's markdown variant. Its resources entry sets `href`, which
 * excludes it from the per-topic endpoint, so it needs its own.
 */
export const GET: APIRoute = ({ site }) => {
    const link = (path: string) => new URL(path, site).href

    const body = [
        "# Cron Expression Generator",
        DESCRIPTION,
        `_Interactive: the generator at ${link(PAGE_PATH)} explains an expression, lists its next run times in a time zone and converts it for each scheduler._`,
        `## How to use the cron expression generator\n\n${STEPS.map((s, i) => `${i + 1}. **${s.title}.** ${toMd(s.text)}`).join("\n")}`,
        `## Cron syntax\n\n${table(
            ["Field", "Allowed values", "Example", "Matches"],
            FIELD_ROWS.map((r) => [r.field, r.values, `\`${r.example}\``, r.meaning]),
        )}`,
        `### Special characters\n\n${table(
            ["Character", "Meaning", "Example"],
            CHARACTER_ROWS.map((r) => [`\`${r.character}\``, r.meaning, toMd(r.example)]),
        )}`,
        `### Nicknames\n\n${NICKNAMES.map((n) => `- \`${n.nickname}\` equals \`${n.equals}\``).join("\n")}`,
        "### Two rules that catch people out\n\n- **Day of month and day of week combine with OR.** When both are restricted, a day matches if either one does: `0 9 1 * 1` runs on the 1st and on every Monday. Kestra applies this rule whenever neither field is `*`. Classic crontab (Vixie cron) also requires both to match when a field starts with `*`, as in `*/2`.\n- **Steps restart at each boundary.** `*/45` in the minute field fires at :00 and :45, so the gap alternates between 45 and 15 minutes.",
        `## Cron formats by scheduler\n\n${table(
            ["Scheduler", "Fields", "What changes"],
            FORMAT_ROWS.map((r) => [toMd(r.scheduler), toMd(r.fields), toMd(r.differences)]),
        )}`,
        `## Common cron expression examples\n\n${table(
            ["Expression", "Runs"],
            EXAMPLES.map((e) => [`\`${e.cron}\``, e.runs]),
        )}`,
        `## Run your cron schedule in Kestra\n\n${KESTRA_POINTS.map((p) => `- **${p.title}** ${toMd(p.text)}`).join("\n")}\n\n${fence("yaml", KESTRA_EXAMPLE)}`,
        `## Cron expression FAQ\n\n${FAQ.map((f) => `**${f.question}**\n\n${toMd(f.answer)}`).join("\n\n")}`,
    ].join("\n\n")

    return new Response(`${body}\n`, {
        status: 200,
        headers: { "Content-Type": "text/markdown; charset=utf-8" },
    })
}
