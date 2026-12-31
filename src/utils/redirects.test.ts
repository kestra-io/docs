import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import YAML from "yaml"
import { type RedirectRule, resolveRedirect } from "~/utils/redirects"

const redirectsDir = fileURLToPath(
    new URL("../contents/redirects", import.meta.url),
)

const loadRules = (file: string): RedirectRule[] =>
    YAML.parse(readFileSync(`${redirectsDir}/${file}.yml`, "utf8")) ?? []

const docsRules = loadRules("docs")
const blogsRules = loadRules("blogs")
const indexRules = loadRules("index")
const resourcesRules = loadRules("resources")
const featuresRules = loadRules("features")
const customersRules = loadRules("customers")
const storiesRules = loadRules("stories")

describe("docs redirects", () => {
    // Every case below was a live 404 or a multi-hop chain ending in one.
    it.each([
        // Glued together by the unanchored "/docs/developer-guide/" prefix rule,
        // then bounced through two more rules into a 404.
        ["/docs/developer-guide/namespace-files", "/docs/concepts/namespace-files"],
        ["/docs/developer-guide/git-sync", "/docs/version-control-cicd/git"],
        ["/docs/developer-guide/triggers", "/docs/workflow-components/triggers"],
        // Targets that were themselves 404s.
        ["/docs/concepts/expression/basic-usage", "/docs/expressions"],
        ["/docs/developer-guide/variables", "/docs/expressions"],
        ["/docs/tutorial/docker", "/docs/scripts"],
        // Targets that were themselves redirected (chains).
        ["/docs/administrator-guide/server-cli", "/docs/kestra-cli"],
        ["/docs/user-interface-guide/blueprints", "/docs/concepts/blueprints"],
        // Linked from plugin property descriptions and blueprint markdown, i.e.
        // generated outside this repo, so only a redirect can fix them here.
        [
            "/docs/configuration-guide/plugins",
            "/docs/configuration/plugins-and-execution",
        ],
        ["/docs/workflow-components/task-runners", "/docs/task-runners"],
        [
            "/docs/workflow-components/tasks/flow/pause",
            "/docs/how-to-guides/pause-resume",
        ],
        ["/docs/concepts/expression", "/docs/expressions"],
        ["/docs/enterprise/api-tokens", "/docs/enterprise/auth/api-tokens"],
        [
            "/docs/enterprise/auditing/audit-logs",
            "/docs/enterprise/governance/audit-logs",
        ],
        [
            "/docs/concepts/plugin-defaults",
            "/docs/migration-guide/v2.0.0/plugin-defaults-removed",
        ],
        [
            "/docs/concepts/plugin-defaults/foo",
            "/docs/migration-guide/v2.0.0/plugin-defaults-removed",
        ],
        // Still linked from the dashboard editor in released Kestra versions
        // (kestra-io/docs#6034).
        ["/docs/ui/dashboards", "/docs/ui/dashboard"],
        ["/docs/ui/dashboards/foo", "/docs/ui/dashboard"],
        // Reported as broken in docs analytics: the .md variants of moved pages,
        // and old routes still linked from outside the site (go.kestra.io).
        [
            "/docs/concepts/backfill.md",
            "/docs/workflow-components/triggers/schedule-trigger.md",
        ],
        ["/docs/concepts/replay.md", "/docs/how-to-guides/replay.md"],
        [
            "/docs/enterprise/cloud-getting-started.md",
            "/docs/enterprise/cloud/getting-started.md",
        ],
        ["/docs/enterprise/ee-faq.md", "/docs/enterprise/auth/authentication.md"],
        ["/docs/quickstart/quickstart", "/docs/quickstart"],
        ["/docs/quickstart/quickstart.md", "/docs/quickstart.md"],
        [
            "/docs/configuration-guide/setup",
            "/docs/configuration/configuration-basics",
        ],
        ["/docs/expression", "/docs/expressions"],
        ["/docs/expression.md", "/docs/expressions.md"],
        ["/docs/configuration-guide", "/docs/configuration"],
        ["/docs/api-guide", "/docs/api-reference"],
        ["/docs/workflow-components/flows", "/docs/workflow-components/flow"],
        [
            "/docs/workflow-components/flowable-tasks",
            "/docs/workflow-components/tasks/flowable-tasks",
        ],
        ["/docs/concepts/executions", "/docs/workflow-components/execution"],
        ["/docs/tutorials/slack-webhook", "/docs/how-to-guides/slack-webhook"],
        ["/docs/01.quickstart/index.md", "/docs/quickstart.md"],
        ["/docs/plugins", "/plugins"],
        [
            "/docs/how-to-guides/minio.md",
            "/docs/configuration/runtime-and-storage.md",
        ],
        ["/docs/changelog/v1.3.34.md", "/docs/changelog/v1.3.34"],
        [
            "/docs/changelog/v1.2.9",
            "https://github.com/kestra-io/kestra/releases/tag/v1.2.9",
        ],
    ])("%s resolves to %s", (from, to) => {
        expect(resolveRedirect(from, docsRules)).toBe(to)
    })

    it("sends unmatched developer-guide children to the section root without gluing the child onto it", () => {
        expect(resolveRedirect("/docs/developer-guide/anything", docsRules)).toBe(
            "/docs/plugin-developer-guide",
        )
        expect(resolveRedirect("/docs/developer-guide", docsRules)).toBe(
            "/docs/plugin-developer-guide",
        )
    })

    it("keeps the anchored /docs/concepts/expression rule from shadowing its children", () => {
        expect(
            resolveRedirect("/docs/concepts/expression/filter/date", docsRules),
        ).toBe("/docs/expressions")
    })
})

describe("docs redirect rule set", () => {
    // A target that is itself matched by a rule in the same file is a redirect
    // chain, and a dead end when the second hop mangles the path — which is how
    // /docs/developer-guide/<child> ended up on /docs/workflow-components/plugins<child>.
    // Rules with a backreference in `to` build their target from the request, so
    // there is no single static target to check.
    //
    // Scoped to docs.yml: the same check does not hold yet for index.yml and
    // plugins.yml, whose unanchored rules match their own targets. Those are
    // latent (the targets are live pages, so the 404-only middleware never fires
    // on them) and left for a follow-up.
    it("has no target matched by another rule", () => {
        const chains = docsRules
            .filter((rule) => !rule.to.includes("$"))
            .map((rule) => ({
                rule: rule.regexp,
                to: rule.to,
                next: resolveRedirect(rule.to.split("#")[0], docsRules),
            }))
            .filter((entry) => entry.next !== null && entry.next !== entry.to)

        expect(chains).toEqual([])
    })
})

describe("blogs redirects", () => {
    // Category tabs used to route under a "$" prefix (kestra-io/docs#5380).
    it.each([
        ["/blogs/$all", "/blogs"],
        ["/blogs/$company-news", "/blogs/company-news"],
        ["/blogs/$news-products-updates", "/blogs/news-products-updates"],
        ["/blogs/$solutions", "/blogs/solutions"],
    ])("%s resolves to %s", (from, to) => {
        expect(resolveRedirect(from, blogsRules)).toBe(to)
    })

    it("leaves the clean category paths alone", () => {
        expect(resolveRedirect("/blogs/company-news", blogsRules)).toBeNull()
        expect(resolveRedirect("/blogs/solutions", blogsRules)).toBeNull()
    })
})

describe("index redirects", () => {
    it.each([
        ["/blog", "/blogs"],
        ["/write-for-us", "/community"],
        ["/write-for-us/", "/community"],
        ["/academy", "https://academy.kestra.io/"],
        ["/trust", "https://trust.kestra.io"],
        ["/trust/", "https://trust.kestra.io"],
    ])("%s resolves to %s", (from, to) => {
        expect(resolveRedirect(from, indexRules)).toBe(to)
    })

    it.each([
        ["/blogs.md"],
        ["/blogss.md"],
        ["/write-for-usx"],
        ["/academyx"],
        ["/academy/courses"],
        ["/trust.md"],
        ["/trustcenter"],
    ])("%s resolves to null", (from) => {
        expect(resolveRedirect(from, indexRules)).toBeNull()
    })
})

describe("resources redirects", () => {
    it.each([
        ["/resources/data/data-pipeline", "/resources/data/create-data-pipeline"],
        ["/resources/data/automate-data-pipeline/", "/resources/data/create-data-pipeline"],
        ["/resources/infrastructure/gitops-for-operations", "/resources/infrastructure/gitops"],
        ["/resources/infrastructure/workflow-governance", "/resources/ai/ai-governance-workflows"],
        ["/resources/infrastructure/orchestration-problems-complexity", "/resources/orchestration"],
        ["/resources/infrastructure/orchestration-problems-complexity/", "/resources/orchestration"],
    ])("%s resolves to %s", (from, to) => {
        expect(resolveRedirect(from, resourcesRules)).toBe(to)
    })

    it("leaves the consolidation targets alone", () => {
        expect(resolveRedirect("/resources/data/create-data-pipeline", resourcesRules)).toBeNull()
        expect(resolveRedirect("/resources/infrastructure/gitops", resourcesRules)).toBeNull()
        expect(resolveRedirect("/resources/data/data-pipeline-monitoring", resourcesRules)).toBeNull()
        expect(resolveRedirect("/resources/orchestration", resourcesRules)).toBeNull()
    })
})

describe("features redirects", () => {
    it.each([
        ["/features/declarative-data-orchestration", "/overview"],
        ["/features/declarative-data-orchestration/", "/overview"],
    ])("%s resolves to %s", (from, to) => {
        expect(resolveRedirect(from, featuresRules)).toBe(to)
    })

    it.each([
        ["/features/declarative-data-orchestrationx"],
        ["/features/declarative-data-orchestration/foo"],
    ])("%s resolves to null", (from) => {
        expect(resolveRedirect(from, featuresRules)).toBeNull()
    })
})

describe("customer story redirects", () => {
    it.each([
        ["/customers", "/stories"],
        ["/customers/jpmorgan", "/stories/jpmorgan-chase"],
        ["/customers/jpmorgan/", "/stories/jpmorgan-chase"],
        ["/customers/jpmorgan-chase", "/stories/jpmorgan-chase"],
        ["/customers/amdocs", "/stories/amdocs"],
    ])("%s resolves to %s", (from, to) => {
        expect(resolveRedirect(from, customersRules)).toBe(to)
    })

    it.each([
        ["/stories/government-soc-team", "/stories/dataport"],
        [
            "/stories/governed-self-service-cloud-automation-in-regulated-environments-with-kestra",
            "/stories/software-provider",
        ],
        [
            "/stories/securing-hybrid-cloud-automation-across-it-and-ot-with-kestra",
            "/stories/fortune-500-company",
        ],
        ["/stories/jpmorgan", "/stories/jpmorgan-chase"],
    ])("%s resolves to %s", (from, to) => {
        expect(resolveRedirect(from, storiesRules)).toBe(to)
    })

    it("leaves the current story pages alone", () => {
        expect(resolveRedirect("/stories/jpmorgan-chase", storiesRules)).toBeNull()
        expect(resolveRedirect("/stories/dataport", storiesRules)).toBeNull()
    })
})
