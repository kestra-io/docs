/**
 * Demote every heading in an HTML string by `offset` levels (h1 -> h2 with
 * offset 1), capped at h6. Used when rendered markdown is embedded under a
 * page that already owns its <h1>, so the embedded content does not add a
 * second one. Code blocks are safe: their "<" is escaped as "&lt;".
 */
export function shiftHeadings(html: string, offset: number): string {
    if (!offset) return html
    return html.replace(
        /<(\/?)h([1-6])(?=[\s>])/gi,
        (_, slash: string, level: string) =>
            `<${slash}h${Math.min(6, Number(level) + offset)}`,
    )
}
