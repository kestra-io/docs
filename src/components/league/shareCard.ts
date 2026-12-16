import { readFile } from "node:fs/promises"
import { join } from "node:path"
import satori from "satori"
import sharp from "sharp"
import kestraLogo from "./assets/kestra-logo-on-dark.svg?raw"
import rookie from "./assets/leagues/rookie.svg?raw"
import pro from "./assets/leagues/pro.svg?raw"
import expert from "./assets/leagues/expert.svg?raw"
import legend from "./assets/leagues/legend.svg?raw"
import { pixelLayout, pixelSvg } from "./pixelFont"
import { formatNumber, type LeagueData, type LeagueName, type Profile } from "./types"

export const CARD = { width: 1200, height: 630 }

const LEAGUE_ART: Record<LeagueName, string> = {
    Rookie: rookie,
    Pro: pro,
    Expert: expert,
    Legend: legend,
}

const fontFile = (name: string) => readFile(join(process.cwd(), "src/assets/fonts", name))

let fonts: Awaited<ReturnType<typeof loadFonts>> | undefined
const loadFonts = async () => [
    {
        name: "Mona Sans",
        data: await fontFile("MonaSans-Medium.ttf"),
        weight: 500 as const,
        style: "normal" as const,
    },
    {
        name: "Mona Sans",
        data: await fontFile("MonaSans-SemiBold.ttf"),
        weight: 600 as const,
        style: "normal" as const,
    },
]

const svgUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`

const avatarUri = async (login: string) => {
    try {
        const response = await fetch(`https://avatars.githubusercontent.com/${login}?s=264`, {
            signal: AbortSignal.timeout(8000),
        })
        if (!response.ok) return null
        const type = response.headers.get("content-type") ?? "image/png"
        const data = Buffer.from(await response.arrayBuffer()).toString("base64")
        return `data:${type};base64,${data}`
    } catch {
        return null
    }
}

const gridUri = (seed: number) => {
    const pitch = 30
    const size = 24
    const cols = Math.ceil(CARD.width / pitch)
    const rows = Math.ceil(CARD.height / pitch)
    let state = seed
    const next = () => (state = (state * 16807) % 2147483647) / 2147483647
    const cells: string[] = []
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            const roll = next()
            const fill =
                roll > 0.965
                    ? "rgba(132,64,255,0.55)"
                    : roll > 0.9
                      ? "rgba(92,84,255,0.22)"
                      : "rgba(255,255,255,0.035)"
            cells.push(
                `<rect x="${x * pitch + 3}" y="${y * pitch + 3}" width="${size}" height="${size}" rx="3" fill="${fill}"/>`,
            )
        }
    }
    return svgUri(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${CARD.width}" height="${CARD.height}">${cells.join("")}</svg>`,
    )
}

const seedOf = (text: string) =>
    [...text].reduce((hash, char) => (hash * 31 + char.charCodeAt(0)) % 2147483646, 7) + 1

type Node = { type: string; props: Record<string, unknown> }
const el = (type: string, style: Record<string, unknown>, children?: unknown, extra = {}): Node => ({
    type,
    props: { style, children, ...extra },
})

const pixelImage = (text: string, color: string, pixel: number) => {
    const { width } = pixelLayout(text)
    return el("img", { width: width * pixel, height: 7 * pixel }, undefined, {
        src: svgUri(pixelSvg(text, color)),
        width: width * pixel,
        height: 7 * pixel,
    })
}

const stat = (label: string, value: Node) =>
    el("div", { display: "flex", flexDirection: "column", gap: 14 }, [
        el(
            "div",
            {
                fontSize: 18,
                fontWeight: 500,
                letterSpacing: 2,
                color: "rgba(255,255,255,0.55)",
            },
            label,
        ),
        value,
    ])

export const renderShareCard = async (profile: Profile, data: LeagueData) => {
    fonts ??= await loadFonts()
    const avatar = await avatarUri(profile.login)
    const art = LEAGUE_ART[profile.league]

    const tree = el(
        "div",
        {
            position: "relative",
            display: "flex",
            width: CARD.width,
            height: CARD.height,
            background: "#0b0b0f",
            color: "#ffffff",
            fontFamily: "Mona Sans",
        },
        [
            el("img", { position: "absolute", top: 0, left: 0 }, undefined, {
                src: gridUri(seedOf(profile.login)),
                width: CARD.width,
                height: CARD.height,
            }),
            el("div", {
                position: "absolute",
                top: 0,
                left: 0,
                width: CARD.width,
                height: CARD.height,
                backgroundImage:
                    "radial-gradient(circle at 78% 45%, rgba(132,64,255,0.38) 0%, rgba(11,11,15,0) 45%), linear-gradient(90deg, rgba(11,11,15,0.92) 0%, rgba(11,11,15,0.55) 55%, rgba(11,11,15,0.2) 100%)",
            }),
            el(
                "div",
                {
                    position: "absolute",
                    top: 56,
                    left: 64,
                    right: 64,
                    bottom: 52,
                    display: "flex",
                    flexDirection: "column",
                },
                [
            el(
                "div",
                {
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                },
                [
                    el("img", {}, undefined, {
                        src: svgUri(kestraLogo),
                        width: 166,
                        height: 38,
                    }),
                    el(
                        "div",
                        {
                            fontSize: 18,
                            fontWeight: 600,
                            letterSpacing: 3,
                            color: "#b48cff",
                        },
                        `CONTRIBUTOR LEAGUE · SEASON ${data.season.id}`,
                    ),
                ],
            ),
            el(
                "div",
                {
                    display: "flex",
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "space-between",
                },
                [
                    el("div", { display: "flex", flexDirection: "column", gap: 22 }, [
                        el("div", { display: "flex", alignItems: "center", gap: 28 }, [
                            avatar
                                ? el(
                                      "img",
                                      {
                                          borderRadius: 28,
                                          border: "3px solid rgba(255,255,255,0.18)",
                                      },
                                      undefined,
                                      { src: avatar, width: 132, height: 132 },
                                  )
                                : el("div", {
                                      width: 132,
                                      height: 132,
                                      borderRadius: 28,
                                      background: "#1c1b2e",
                                  }),
                            el("div", { display: "flex", flexDirection: "column", gap: 10 }, [
                                el(
                                    "div",
                                    {
                                        fontSize: profile.login.length > 14 ? 56 : 72,
                                        fontWeight: 600,
                                        letterSpacing: -2,
                                        lineHeight: 1,
                                    },
                                    profile.login,
                                ),
                                el(
                                    "div",
                                    {
                                        fontSize: 30,
                                        fontWeight: 500,
                                        color: "rgba(255,255,255,0.78)",
                                    },
                                    `${profile.league} league`,
                                ),
                            ]),
                        ]),
                    ]),
                    el(
                        "div",
                        {
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            width: 264,
                            height: 264,
                            borderRadius: 16,
                            backgroundColor: "#0e0d12",
                            backgroundImage:
                                "radial-gradient(circle at 50% 50%, rgba(150,90,255,0.85) 0%, rgba(132,64,255,0.5) 40%, rgba(132,64,255,0.15) 60%, rgba(14,13,18,0) 72%)",
                            border: "1px solid rgba(255,255,255,0.08)",
                        },
                        el("img", {}, undefined, {
                            src: svgUri(art),
                            width: 212,
                            height: 212,
                        }),
                    ),
                ],
            ),
            el(
                "div",
                {
                    display: "flex",
                    alignItems: "flex-end",
                    justifyContent: "space-between",
                },
                [
                    el("div", { display: "flex", gap: 72 }, [
                        stat("XP", pixelImage(formatNumber(profile.league_xp), "#a796ff", 6)),
                        stat(
                            "SEASON RANK",
                            pixelImage(profile.season ? `#${profile.season.rank}` : "-", "#ffffff", 6),
                        ),
                        stat("MERGED PRS", pixelImage(formatNumber(profile.all.merged), "#ffffff", 6)),
                    ]),
                    el(
                        "div",
                        { fontSize: 20, fontWeight: 500, color: "rgba(255,255,255,0.5)" },
                        "kestra.io/community/league",
                    ),
                ],
            ),
                ],
            ),
        ],
    )

    const svg = await satori(tree as Parameters<typeof satori>[0], {
        width: CARD.width,
        height: CARD.height,
        fonts,
    })
    return sharp(Buffer.from(svg)).png().toBuffer()
}
