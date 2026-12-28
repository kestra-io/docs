import { visit } from "unist-util-visit"
import { alert } from "./alert.mjs"
import { collapse } from "./collapse.mjs"
import { badge } from "./badge.mjs"
import { NextLink } from "./next-link.mjs"
import { resourceCta } from "./resource-cta.mjs"
import { stats } from "./stats.mjs"

// Also the registry the versioned-docs renderer dispatches through, so a
// directive registered here works on archived versions with no extra wiring.
export const componentMap = {
    alert,
    collapse,
    badge,
    "next-link": NextLink,
    "resource-cta": resourceCta,
    stats,
}

export default function () {
    return function (tree, file) {
        visit(tree, function (node, index, parent) {
            if (
                node.type == "containerDirective" ||
                node.type == "leafDirective" ||
                node.type === "textDirective"
            ) {
                const name = node.name.toLowerCase()
                if (!(name in componentMap)) {
                    // Prose such as `09:00` or `localhost:8080` parses as an
                    // inline directive and renders as an empty div.
                    if (node.type === "textDirective") {
                        const { start, end } = node.position
                        parent.children[index] = {
                            type: "text",
                            value: String(file).slice(start.offset, end.offset),
                        }
                    }
                    return
                }
                const data = node.data || (node.data = {})
                const attributes = node.attributes || {}

                componentMap[name](data, attributes, node, file)
            }
        })
    }
}
