// Files from the lab run (AWX 24.6.1 next to Kestra), kept verbatim so every
// name, host and value on the page comes from what actually ran.
import awxExport from "./lab/awx-export.yml?raw"
import flow from "./lab/linux-patching-flow.yml?raw"
import app from "./lab/patch-linux-hosts-app.yml?raw"
import launchFlow from "./lab/launch-awx-template-flow.yml?raw"
import inventory from "./lab/inventory-terminal.txt?raw"
// playbooks/patch.yml from github.com/fbmattos/awx-lab-playbooks, the file
// both AWX and Kestra run.
import playbook from "./lab/patch.yml?raw"

const trim = (text: string) => text.replace(/\n+$/, "")

export const AWX_EXPORT = trim(awxExport)
export const PLAYBOOK = trim(playbook)

// The copy shown on the page leaves out the lab-only Docker network and
// shortens the user: root comment to fit the panel.
export const KESTRA_FLOW = trim(flow)
    .split("\n")
    .filter((line) => !line.includes("networkMode: lab-net"))
    .map((line) => line.replace(/(user: root) # .*$/, "$1 # AWX EE has no writable home"))
    .join("\n")

export const KESTRA_APP = trim(app)
export const LAUNCH_FLOW = trim(launchFlow)
export const INVENTORY_TERMINAL = trim(inventory)

// The API call from the lab that starts the same flow.
export const API_CURL = `$ curl -s -X POST "$KESTRA/api/v1/main/executions/infra.linux/linux_patching" \\
    -H "Authorization: Bearer $KESTRA_TOKEN" \\
    -F environment=prod -F packages=jq -F ticket=OPS-4821`

// 1-based line number of the first line containing `needle`.
export const lineOf = (code: string, needle: string) => {
    const index = code.split("\n").findIndex((line) => line.includes(needle))
    if (index < 0) throw new Error(`"${needle}" not found in lab file`)
    return index + 1
}
