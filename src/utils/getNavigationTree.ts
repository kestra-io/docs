import type { CollectionEntry } from "astro:content";
import type { NavigationItem } from "~/components/docs/RecursiveNavSidebar.vue"
export type { NavigationItem } from "~/components/docs/RecursiveNavSidebar.vue"

export const navigationTree = {
    "Get Started with Kestra": [
        "Quickstart",
        "Claude Code Quickstart",
        "Installation Guide",
        "Tutorial",
        "Architecture",
        "Contribute to Kestra",
        "UI & No Code",
        // "Video Tutorials"
    ],
    "Build with Kestra": [
        "Workflow Components",
        "Concepts",
        "Multi-Language Script Tasks",
        "AI Orchestration",
        "Incident Response",
        "Security Automation",
        "Version Control & CI/CD",
        "IDE Extensions",
        "Develop with AI",
        // Split into AI Orchestration and Develop with AI; kept so older
        // versioned docs, which fall back to this map, still group their page.
        "AI Tools",
        "Plugin Developer Guide",
        // Removed from the latest docs (use cases live on the website); kept so older
        // versioned docs, which fall back to this map, still group their pages.
        "Use Cases",
        "How-to Guides",
    ],
    "Scale with Kestra": [
        "Cloud & Enterprise Edition",
        "Task Runners in Kestra: Offload & Isolate Compute",
        // "Worker Groups",
        "Best Practices",
    ],
    // Enterprise Edition only. Entries are page sidebarTitles under kestra-for-infra/:
    // the landing page hides its sub-menus so the pages aren't listed twice.
    "Kestra Infra": [
        "Infrastructure Tenant",
        "Set Up an Infrastructure Tenant",
        "Home",
        "Catalog and Requests",
        "Deployments",
        "Inventory",
        "App Templates",
        "Roles",
        "Build Your Catalog",
    ],
    "Manage Kestra": ["Administrator Guide", "Migration Guide", "Performance", "Security"],
    "Reference Docs": [
        "Releases & LTS Policy",
        "Configuration",
        "Expressions",
        "Terraform Provider",
        "API Reference",
        "Kestra CLI",
        "Glossary",
    ],
}

export function getNavigationTree(
    docsPages: CollectionEntry<"docs">[],
) {
    // Sort docs by filePath to ensure consistent ordering
    docsPages.sort((a, b) => {
        if (a.filePath && b.filePath) {
            return a.filePath.localeCompare(b.filePath)
        }
        return a.id.localeCompare(b.id)
    })

    // build the initial tree structure by finding each title in the navigationTree
    // then build the navigation tree
    const navigationTreeResult: NavigationItem[] = []
    for (const [section, titles] of Object.entries(navigationTree)) {
        const sectionPage = docsPages.find(
            (page) => section === page.data.title || section === page.data.sidebarTitle,
        )
        const sectionNode: NavigationItem = {
            title: section,
            isSection: true,
            path: sectionPage ? `/docs/${sectionPage.id}` : "#",
            sidebarTitle: sectionPage?.data?.sidebarTitle,
            children: titles
                .map((title) => {
                    const page = docsPages.find(
                        (page) => title === page.data.sidebarTitle || title === page.data.title,
                    )
                    return page
                        ? {
                              title: page.data.title,
                              sidebarTitle: page.data.sidebarTitle,
                              path: `/docs/${page.id}`,
                              children: recursivelyBuildChildren(page.id, docsPages),
                              hideSubMenus: Boolean(page.data.hideSubMenus),
                              hideSidebar: Boolean(page.data.hideSidebar),
                          }
                        : undefined
                })
                .filter((a) => a !== undefined),
        }
        navigationTreeResult.push(sectionNode)
    }

    return navigationTreeResult
}

function recursivelyBuildChildren(
    parentId: string,
    docsPages: CollectionEntry<"docs">[],
): NavigationItem[] | undefined {
    const parentPath = parentId.endsWith("/") ? parentId : parentId + "/"
    const children = docsPages.filter((page) => {
        return (
            page.id.startsWith(parentPath) &&
            page.id !== parentId &&
            !page.id.slice(parentPath.length).includes("/")
        )
    })

    if (children.length === 0) {
        return undefined
    }

    if (parentId === "migration-guide") {
        children.reverse()
    }

    return children.map((child) => ({
        title: child.data.title,
        sidebarTitle: child.data.sidebarTitle,
        path: `/docs/${child.id}`,
        children: recursivelyBuildChildren(child.id, docsPages),
    }))
}
