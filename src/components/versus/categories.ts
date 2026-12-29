export const ALL_TOOLS = "all"

export const vsCategories = [
    "Infrastructure Automation",
    "Data Orchestration",
    "Business Automation",
] as const

export type VsCategory = (typeof vsCategories)[number]

export const vsTabs = new Map<string, string>([
    [ALL_TOOLS, "All tools"],
    ...vsCategories.map((label): [string, string] => [
        label.toLowerCase().replaceAll(" ", "-"),
        label,
    ]),
])
