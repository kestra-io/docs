import type { APIRoute, GetStaticPaths } from "astro"
import league from "~/components/league/data/league.json"
import { profiles } from "~/components/league/profiles"
import { renderShareCard } from "~/components/league/shareCard"
import type { LeagueData, Profile } from "~/components/league/types"

export const prerender = true

export const getStaticPaths = (() =>
    profiles.map((profile) => ({
        params: { login: profile.login.toLowerCase() },
        props: { profile },
    }))) satisfies GetStaticPaths

export const GET: APIRoute = async ({ props }) => {
    const png = await renderShareCard((props as { profile: Profile }).profile, league as LeagueData)
    return new Response(new Uint8Array(png), {
        headers: { "Content-Type": "image/png" },
    })
}
