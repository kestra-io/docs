import type { APIRoute, GetStaticPaths } from "astro"
import { fetchLeague } from "~/components/league/api"
import { renderShareCard } from "~/components/league/shareCard"
import { CARD_RANKS, type Standing } from "~/components/league/types"

export const prerender = true

export const getStaticPaths = (async () => {
    const data = await fetchLeague(undefined, {}, CARD_RANKS)
    return data.standings.map((standing) => ({
        params: { login: standing.login.toLowerCase() },
        props: { standing, season: data.season.id },
    }))
}) satisfies GetStaticPaths

export const GET: APIRoute = async ({ props }) => {
    const { standing, season } = props as { standing: Standing; season: string }
    const png = await renderShareCard(standing, season)
    return new Response(new Uint8Array(png), {
        headers: { "Content-Type": "image/png" },
    })
}
