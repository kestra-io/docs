// Extensions of the files this site actually ships (public/, dist/client and
// the .md / .txt / .xml endpoints). Requests for them skip the HTML
// middlewares and the edge cache in worker.ts.
//
// Deliberately an allowlist: a generic "ends with .something" test also
// matches pages. Plugin element pages end with a fully qualified class name
// (`/plugins/core/flow/io.kestra.plugin.core.flow.subflow`) and release pages
// with a version (`/docs/changelog/v1.3.39`), so that test sent ~2 000 SSR
// pages around the CSP/security headers and the edge cache, with a full render
// on every hit.
const STATIC_ASSET_EXTENSIONS = new Set([
    // scripts & styles
    "js",
    "css",
    // text & data
    "json",
    "xml",
    "txt",
    "md",
    "yml",
    "webmanifest",
    "pdf",
    "zip",
    // images
    "svg",
    "png",
    "jpg",
    "jpeg",
    "gif",
    "webp",
    "avif",
    "ico",
    // fonts
    "woff2",
    "ttf",
    // media
    "mp4",
    "m4v",
    "webm",
])

export function isStaticAssetPath(pathname: string): boolean {
    if (pathname.startsWith("/plugins/") && !pathname.endsWith(".md")) {
        return false
    }
    const match = /\.([a-zA-Z0-9]+)$/.exec(pathname)
    return match !== null && STATIC_ASSET_EXTENSIONS.has(match[1].toLowerCase())
}
