import { describe, expect, it } from "vitest"
import { API_SPEC_FILES, apiSpecDigest, loadApiSpec, parseApiSpec } from "./apiReferenceSpec"
import { apiOperations, apiReferenceMarkdown } from "./docMarkdownComponents"

describe("parseApiSpec", () => {
    it("returns the parsed spec", () => {
        expect(parseApiSpec("paths:\n  /a:\n    get: {}\n", "spec.yml")).toEqual({
            paths: { "/a": { get: {} } },
        })
    })

    it("names the file when the YAML is invalid", () => {
        expect(() => parseApiSpec("paths: [", "spec.yml")).toThrow("spec.yml is not valid YAML")
    })

    it.each([
        "",
        "openapi: 3.0.1",
        "paths: {}",
        "paths: none",
        "paths:\n  /a:\n    $ref: '#/x'\n",
        "paths:\n  /a:\n    parameters: []\n",
    ])("rejects a spec without operations: %j", (source) => {
        expect(() => parseApiSpec(source, "spec.yml")).toThrow("spec.yml has no operations")
    })
})

describe.each(Object.keys(API_SPEC_FILES) as (keyof typeof API_SPEC_FILES)[])(
    "the published %s spec",
    (edition) => {
        it("lists operations that all have a method and a path", async () => {
            const operations = apiOperations(await loadApiSpec(edition))
            expect(operations.length).toBeGreaterThan(100)
            for (const operation of operations) {
                expect(operation.method).toMatch(/^[A-Z]+$/)
                expect(operation.path).toMatch(/^\//)
            }
        })

        it("renders one line per operation and tag", async () => {
            const spec = await loadApiSpec(edition)
            const lines = apiReferenceMarkdown("https://kestra.io/spec.yml", spec)
                .split("\n")
                .filter((line) => line.startsWith("- `"))
            const perTag = apiOperations(spec).reduce(
                (total, operation) => total + Math.max(operation.tags.length, 1),
                0,
            )
            expect(lines).toHaveLength(perTag)
        })

        it("has a stable digest", async () => {
            expect(await apiSpecDigest(edition)).toMatch(/^[0-9a-f]{16}$/)
            expect(await apiSpecDigest(edition)).toBe(await apiSpecDigest(edition))
        })
    },
)
