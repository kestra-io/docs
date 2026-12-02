import { $fetchApiCached } from "~/utils/fetch"

export async function fetchFullCatalog(): Promise<Blueprint[]> {
    try {
        const PAGE = 200
        const first = await $fetchApiCached<{
            results: Blueprint[]
            total: number
        }>(`/blueprints/versions/latest?size=${PAGE}&page=1&sort=A-Z`)
        // Copy: the memoized payload is shared with every other caller.
        const results = [...(first?.results ?? [])]
        const total = first?.total ?? results.length
        const pages = Math.min(Math.ceil(total / PAGE), 5)
        if (pages > 1) {
            const rest = await Promise.all(
                Array.from({ length: pages - 1 }, (_, i) =>
                    $fetchApiCached<{ results: Blueprint[] }>(
                        `/blueprints/versions/latest?size=${PAGE}&page=${i + 2}&sort=A-Z`,
                    ).catch(() => null),
                ),
            )
            for (const r of rest) results.push(...(r?.results ?? []))
        }
        const seen = new Set<string>()
        return results.filter((b) => {
            const key = String(b.id)
            if (seen.has(key)) return false
            seen.add(key)
            return true
        })
    } catch {
        return []
    }
}

// The whole library in one request. The API has no stable sort, so stitching
// pages together (as fetchFullCatalog does) can skip or repeat blueprints from
// one request to the next. /blueprints-search lists, counts, and sorts the
// complete library, so it needs every blueprint exactly once. The sitemap
// loads the list the same way.
export async function fetchCompleteCatalog(): Promise<Blueprint[]> {
    try {
        const data = await $fetchApiCached<{ results: Blueprint[] }>(
            `/blueprints/versions/latest?size=10000&page=1`,
        )
        const seen = new Set<string>()
        return (data?.results ?? []).filter((b) => {
            const key = String(b.id)
            if (seen.has(key)) return false
            seen.add(key)
            return true
        })
    } catch {
        return []
    }
}
