import YAML from "yaml"
import { apiOperations } from "~/utils/docMarkdownComponents"
import { hashString } from "~/utils/incrementalCacheKey"

export const API_SPEC_FILES = { oss: "public/kestra.yml", ee: "public/kestra-ee.yml" } as const

export type ApiEdition = keyof typeof API_SPEC_FILES

const sources = new Map<ApiEdition, Promise<string>>()
const specs = new Map<ApiEdition, Promise<unknown>>()

async function readSpecFile(edition: ApiEdition): Promise<string> {
    const [{ readFile }, { resolve }] = await Promise.all([
        import("node:fs/promises"),
        import("node:path"),
    ])
    return readFile(resolve(process.cwd(), API_SPEC_FILES[edition]), "utf8")
}

function readApiSpec(edition: ApiEdition): Promise<string> {
    let source = sources.get(edition)
    if (!source) {
        source = readSpecFile(edition)
        sources.set(edition, source)
    }
    return source
}

export function parseApiSpec(source: string, file: string): unknown {
    let spec: unknown
    try {
        spec = YAML.parse(source)
    } catch (error) {
        throw new Error(`${file} is not valid YAML: ${error}`, { cause: error })
    }
    if (apiOperations(spec).length === 0) {
        throw new Error(`${file} has no operations: the API reference would list no endpoint`)
    }
    return spec
}

export function loadApiSpec(edition: ApiEdition): Promise<unknown> {
    let spec = specs.get(edition)
    if (!spec) {
        spec = readApiSpec(edition).then((source) => parseApiSpec(source, API_SPEC_FILES[edition]))
        specs.set(edition, spec)
    }
    return spec
}

export async function apiSpecDigest(edition: ApiEdition): Promise<string> {
    return hashString(await readApiSpec(edition))
}
