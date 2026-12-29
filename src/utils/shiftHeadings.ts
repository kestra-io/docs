/**
 * Shift every heading in an HTML string so that its highest level becomes
 * `topLevel`, keeping the hierarchy below it (capped at h6). With 2, content
 * starting at h1 is demoted, content starting at h4 is promoted, and content
 * already starting at h2 is unchanged. Used when rendered markdown is embedded
 * under a page that already owns its <h1>. Code blocks are safe: their "<" is
 * escaped as "&lt;".
 */
export function shiftHeadings(html: string, topLevel: number): string {
    const levels = [...html.matchAll(/<h([1-6])(?=[\s>])/gi)].map((match) => Number(match[1]))
    if (!levels.length) return html
    const offset = topLevel - Math.min(...levels)
    if (!offset) return html
    return html.replace(
        /<(\/?)h([1-6])(?=[\s>])/gi,
        (_, slash: string, level: string) =>
            `<${slash}h${Math.min(6, Number(level) + offset)}`,
    )
}
