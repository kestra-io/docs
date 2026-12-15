/** Copy for /resources/infrastructure/cron-expression-generator. FAQ answers are HTML (rendered with v-html and stripped for the FAQPage schema). */

export const PAGE_PATH = "/resources/infrastructure/cron-expression-generator"

export const TITLE = "Free Cron Expression Generator & Crontab Builder"
export const DESCRIPTION =
    "Build and validate cron expressions, read them in plain English, see the next run times in any time zone, and copy them for Kestra, crontab, Kubernetes, Quartz or AWS."

/** Fragment that loads an expression into the generator, e.g. #cron=0+22+*+*+1-5 */
export const cronHash = (cron: string, timeZone?: string) => {
    const params = new URLSearchParams({ cron })
    if (timeZone) params.set("tz", timeZone)
    return `#${params.toString().replace(/%2F/gi, "/").replace(/%2C/gi, ",").replace(/%40/gi, "@")}`
}

export const STEPS = [
    {
        title: "Enter a schedule",
        text: "Type an expression, pick a common schedule, or set a frequency in the builder. The field under your cursor is highlighted, and an invalid value is flagged with the reason.",
    },
    {
        title: "Check when it runs",
        text: "Read the plain-English description, then the next run times in the time zone your scheduler uses. Daylight-saving changes show up here before they show up in production.",
    },
    {
        title: "Copy the snippet",
        text: "Pick your scheduler and copy a ready-to-paste snippet; dialects with a seconds field or a <code>?</code> are rewritten for you. The URL keeps the expression and time zone, so you can share the schedule.",
    },
]

export const FIELD_ROWS = [
    { field: "Minute", values: "0-59", example: "30", meaning: "At minute 30" },
    { field: "Hour", values: "0-23", example: "9-17", meaning: "Every hour from 09:00 through 17:00" },
    { field: "Day of month", values: "1-31", example: "1,15", meaning: "The 1st and the 15th" },
    { field: "Month", values: "1-12 or JAN-DEC", example: "*/3", meaning: "January, April, July and October" },
    { field: "Day of week", values: "0-7 or SUN-SAT (0 and 7 are Sunday)", example: "MON-FRI", meaning: "Monday through Friday" },
]

export const CHARACTER_ROWS = [
    { character: "*", meaning: "Every value of the field", example: "<code>*</code> in hour: every hour" },
    { character: ",", meaning: "A list of values", example: "<code>0,30</code> in minute: on the hour and at half past" },
    { character: "-", meaning: "A range, both ends included", example: "<code>1-5</code> in day of week: Monday through Friday" },
    {
        character: "/",
        meaning: "A step, counted from the start of the range",
        example: "<code>*/15</code> in minute: 0, 15, 30, 45. <code>5/15</code>: 5, 20, 35, 50",
    },
    {
        character: "L",
        meaning: "The last day of the month, in day of month only. Kestra, Quartz, Spring and AWS accept it, crontab does not",
        example: "<code>L</code>: the last day. <code>L-2</code>: two days before it",
    },
]

export const NICKNAMES = [
    { nickname: "@hourly", equals: "0 * * * *" },
    { nickname: "@daily, @midnight", equals: "0 0 * * *" },
    { nickname: "@weekly", equals: "0 0 * * 0" },
    { nickname: "@monthly", equals: "0 0 1 * *" },
    { nickname: "@yearly, @annually", equals: "0 0 1 1 *" },
]

export const FORMAT_ROWS = [
    {
        scheduler: "Kestra Schedule trigger",
        fields: "5, or 6 with <code>withSeconds: true</code> (seconds first)",
        differences: "A <code>timezone</code> per trigger, nicknames, <code>L</code> for the last day of the month, and a <code>when</code> condition for rules cron cannot express.",
    },
    {
        scheduler: "crontab (Linux, macOS)",
        fields: "5",
        differences: "Runs in the host's time zone. Some implementations read a <code>CRON_TZ</code> variable.",
    },
    {
        scheduler: "Kubernetes CronJob",
        fields: "5",
        differences: "<code>spec.timeZone</code> takes an IANA zone name.",
    },
    {
        scheduler: "GitHub Actions",
        fields: "5",
        differences: "Schedules are evaluated in UTC by default.",
    },
    {
        scheduler: "Quartz",
        fields: "6 or 7: seconds first, optional year last",
        differences: "<code>?</code> in one day field, weekdays numbered 1-7 from Sunday, plus <code>L</code>, <code>W</code> and <code>#</code>.",
    },
    {
        scheduler: "Spring <code>@Scheduled</code>",
        fields: "6: seconds first",
        differences: "Unix weekday numbers, and a <code>zone</code> attribute for the time zone.",
    },
    {
        scheduler: "AWS EventBridge",
        fields: "6: year last, inside <code>cron()</code>",
        differences: "<code>?</code> in one day field and weekdays numbered 1-7 from Sunday. Rules run in UTC; EventBridge Scheduler takes a time zone.",
    },
]

export const EXAMPLES = [
    { cron: "* * * * *", runs: "Every minute" },
    { cron: "*/5 * * * *", runs: "Every 5 minutes" },
    { cron: "*/15 * * * *", runs: "Every 15 minutes" },
    { cron: "*/30 * * * *", runs: "Every 30 minutes" },
    { cron: "0 * * * *", runs: "Every hour, on the hour" },
    { cron: "0 */2 * * *", runs: "Every 2 hours" },
    { cron: "0 0 * * *", runs: "Every day at midnight" },
    { cron: "0 9 * * *", runs: "Every day at 09:00" },
    { cron: "0 22 * * 1-5", runs: "Monday through Friday at 22:00" },
    { cron: "*/15 9-17 * * 1-5", runs: "Every 15 minutes from 09:00 to 17:45, on weekdays" },
    { cron: "0 8 * * 1", runs: "Every Monday at 08:00" },
    { cron: "0 10 * * 6,0", runs: "Saturday and Sunday at 10:00" },
    { cron: "0 0 1 * *", runs: "The 1st of every month at midnight" },
    { cron: "0 0 1 */3 *", runs: "The first day of each quarter at midnight" },
    { cron: "0 0 1 1 *", runs: "Once a year, on 1 January at midnight" },
]

export const KESTRA_POINTS = [
    {
        title: "A time zone per schedule.",
        text: "The <code>timezone</code> property pins the expression to a zone, whatever the server runs in.",
    },
    {
        title: "Missed runs.",
        text: "After downtime, <code>recoverMissedSchedules</code> runs every missed date, only the last one, or none. A backfill replays any past date range from the UI.",
    },
    {
        title: "Failures.",
        text: "Tasks can retry, a failed run can send an alert, and <code>stopAfter</code> pauses the schedule after a failure until someone looks at it.",
    },
    {
        title: "Rules cron cannot express.",
        text: "<code>when</code> checks a condition at trigger time, such as the last working day of the month:",
    },
]

export const KESTRA_EXAMPLE = `id: month_end_report
namespace: company.team

tasks:
  - id: report
    type: io.kestra.plugin.core.log.Log
    message: "Closing the books for {{ trigger.date | date('yyyy-MM') }}"

triggers:
  - id: last_working_day
    type: io.kestra.plugin.core.trigger.Schedule
    cron: "0 18 * * MON-FRI"
    timezone: Europe/Paris
    when: "{{ isLastWorkingDay(trigger.date) }}"
    recoverMissedSchedules: LAST`

export const FAQ = [
    {
        question: "What is a cron expression?",
        answer: "<p>A cron expression is a string of five fields (minute, hour, day of month, month and day of week) that tells a scheduler when to run a job. <code>0 22 * * 1-5</code> reads “at 22:00, Monday through Friday”. The format comes from the Unix cron daemon and is used by crontab, Kubernetes CronJobs, CI schedulers and Kestra.</p>",
    },
    {
        question: "How do I validate a cron expression?",
        answer: "<p>Paste it into the generator above. It checks the syntax and range of each field, names the field that is wrong, and lists the next run times so you can confirm the schedule does what you meant.</p>",
    },
    {
        question: "What does */5 mean in cron?",
        answer: "<p>The slash is a step. <code>*/5</code> in the minute field means every fifth minute starting at 0: 0, 5, 10 and so on to 55. A step restarts at each hour, so <code>*/45</code> fires at :00 and :45, 15 minutes apart across the hour.</p>",
    },
    {
        question: "Why does my cron job run on days I did not expect?",
        answer: "<p>When both day of month and day of week are restricted, cron runs on a day that matches either one. <code>0 9 1 * 1</code> runs on the 1st of the month and on every Monday, not only on Mondays that fall on the 1st. Kestra applies this rule whenever neither field is <code>*</code>; classic crontab (Vixie cron) also requires both to match when a field starts with <code>*</code>, as in <code>*/2</code>.</p>",
    },
    {
        question: "What time zone does a cron expression use?",
        answer: "<p>The expression has none: the scheduler decides. crontab uses the host's system time zone, GitHub Actions uses UTC by default, and Kestra uses the trigger's <code>timezone</code> property, or the server's zone when it is not set. Check the next run times around daylight-saving changes, when a local time can be skipped or repeated.</p>",
    },
    {
        question: "How do I run a cron job every 30 seconds?",
        answer: "<p>Standard cron stops at one minute. Schedulers with a seconds field go further: in Kestra, set <code>withSeconds: true</code> on the Schedule trigger and use <code>*/30 * * * * *</code>, with seconds as the first field. Quartz and Spring also put seconds first.</p>",
    },
    {
        question: "What is the difference between cron and crontab?",
        answer: "<p>cron is the daemon that runs scheduled jobs on Unix-like systems. A crontab is the table of jobs it reads, one cron expression and command per line, and <code>crontab -e</code> is the command that edits it.</p>",
    },
    {
        question: "Can a cron expression run on the last working day of the month?",
        answer: "<p>Not in standard five-field cron. Quartz adds <code>LW</code> for the last weekday of the month. In Kestra, keep a weekday expression and add <code>when: \"{{ isLastWorkingDay(trigger.date) }}\"</code> to the Schedule trigger, as in the example above.</p>",
    },
]
