// WebMCP is an experimental browser API: browsers without it skip registration.
type ModelContext = {
    registerTool(tool: {
        name: string
        description: string
        inputSchema: object
        execute: (input: { query: string }) => Promise<unknown>
    }): Promise<unknown>
}

const modelContext = (document as Document & { modelContext?: ModelContext })
    .modelContext

modelContext?.registerTool({
    name: "search_kestra",
    description:
        "Search Kestra documentation, blog posts, blueprints and plugins. Returns Markdown with matching pages and excerpts.",
    inputSchema: {
        type: "object",
        properties: {
            query: { type: "string", description: "Search keywords or a question" },
        },
        required: ["query"],
    },
    async execute({ query }) {
        const response = await fetch(
            `/.well-known/search?q=${encodeURIComponent(query)}`,
        )
        return { content: [{ type: "text", text: await response.text() }] }
    },
})
