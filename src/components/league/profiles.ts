import type { Profile } from "./types"

const shards = import.meta.glob<Record<string, Profile>>("./data/profiles/*.json", {
    eager: true,
    import: "default",
})

export const profiles: Profile[] = Object.values(shards).flatMap((shard) =>
    Object.values(shard),
)
