export const AGENT_SEARCH = {
    instructions:
        "Use this search API to find relevant content across this site with keywords or natural-language queries, instead of crawling individual pages. Results are returned in Markdown.",
    endpoint: "https://kestra.io/.well-known/search?q={query}",
    method: "GET",
    documentation: "https://kestra.io/docs/develop-with-ai/docs-for-agents",
}
