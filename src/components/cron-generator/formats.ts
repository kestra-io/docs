import { type ParsedCron, toAws, toQuartz, toSpring } from "./cron"

export interface FormatOutput {
    id: string
    label: string
    language: string
    code?: string
    note?: string
}

const isUtc = (timeZone: string) => ["UTC", "Etc/UTC", "Etc/GMT", "GMT"].includes(timeZone)

const NO_LAST_DAY = ["crontab", "kubernetes", "github"]

/**
 * Snippets that put the expression to work in each scheduler. `expression` is
 * what the visitor typed (a nickname stays a nickname where it is supported).
 */
export const buildFormats = (
    expression: string,
    fields: ParsedCron,
    timeZone: string,
    nickname?: string,
): FormatOutput[] => {
    const fiveFields = Object.values(fields).map((field) => field.raw).join(" ")
    const quartz = toQuartz(fields)
    const aws = toAws(fields)
    const spring = toSpring(fields)

    const formats: FormatOutput[] = [
        {
            id: "kestra",
            label: "Kestra",
            language: "yaml",
            code: [
                "id: scheduled_flow",
                "namespace: company.team",
                "",
                "tasks:",
                "  - id: hello",
                "    type: io.kestra.plugin.core.log.Log",
                '    message: "Scheduled run for {{ trigger.date }}"',
                "",
                "triggers:",
                "  - id: schedule",
                "    type: io.kestra.plugin.core.trigger.Schedule",
                `    cron: "${expression}"`,
                `    timezone: ${timeZone}`,
            ].join("\n"),
            note: "Paste the flow in the Kestra editor. Missed runs are recovered after downtime, and the Backfill button replays past dates.",
        },
        {
            id: "crontab",
            label: "crontab",
            language: "bash",
            code: [
                "# crontab -e",
                "# The host's system time zone applies unless your cron supports CRON_TZ.",
                `${nickname ?? fiveFields} /path/to/script.sh`,
            ].join("\n"),
        },
        {
            id: "kubernetes",
            label: "Kubernetes",
            language: "yaml",
            code: [
                "apiVersion: batch/v1",
                "kind: CronJob",
                "metadata:",
                "  name: scheduled-job",
                "spec:",
                `  schedule: "${nickname ?? fiveFields}"`,
                `  timeZone: "${timeZone}"`,
                "  jobTemplate:",
                "    spec:",
                "      template:",
                "        spec:",
                "          containers:",
                "            - name: job",
                "              image: busybox",
                '              command: ["sh", "-c", "date"]',
                "          restartPolicy: OnFailure",
            ].join("\n"),
        },
        {
            id: "github",
            label: "GitHub Actions",
            language: "yaml",
            code: ["on:", "  schedule:", `    - cron: "${fiveFields}"`].join("\n"),
            note: isUtc(timeZone)
                ? "GitHub evaluates schedules in UTC by default."
                : `GitHub evaluates schedules in UTC by default, not ${timeZone}: shift the hour field if you keep UTC.`,
        },
        {
            id: "aws",
            label: "AWS EventBridge",
            language: "text",
            code: aws.expression,
            note: aws.ok
                ? "EventBridge uses six fields (year last) and needs ? in one day field. Scheduler schedules take a time zone, rules run in UTC."
                : aws.note,
        },
        {
            id: "quartz",
            label: "Quartz",
            language: "text",
            code: quartz.expression,
            note: quartz.ok
                ? "Quartz adds a seconds field first, needs ? in one day field and numbers weekdays 1-7 from Sunday, so weekdays are written as names."
                : quartz.note,
        },
        {
            id: "spring",
            label: "Spring",
            language: "java",
            code: `@Scheduled(cron = "${spring.expression}", zone = "${timeZone}")`,
            note: "Spring's cron has a leading seconds field and keeps the Unix weekday numbers.",
        },
    ]
    if (fields.dayOfMonth.lastOffset === undefined) return formats
    return formats.map((format) =>
        NO_LAST_DAY.includes(format.id)
            ? {
                  ...format,
                  code: undefined,
                  note: `${format.label} does not support L in the day-of-month field. Use 28-31 and check for the last day in the job, or schedule it in Kestra.`,
              }
            : format,
    )
}
