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

// Revision 6 of the flow, the one that ran in the captures. The copy shown
// on the page leaves out the lab-only Docker network, shortens the
// user: root comment to fit the panel and closes up a doubled blank line.
export const KESTRA_FLOW = trim(flow)
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .filter((line) => !line.includes("networkMode: lab-net"))
    .map((line) => line.replace(/(user: root) # .*$/, "$1 # AWX EE has no writable home"))
    .join("\n")

export const KESTRA_APP = trim(app)
export const LAUNCH_FLOW = trim(launchFlow)
export const INVENTORY_TERMINAL = trim(inventory)

// The task that calls the controller, lifted from the launch flow. The flow's
// next task, wait_for_job, polls the job until it finishes.
const launchLines = LAUNCH_FLOW.split("\n")
const launchStart = launchLines.findIndex((line) => line.startsWith("  - id: launch"))
if (launchStart < 0) throw new Error("launch task not found in the launch flow")
const launchEnd = launchLines.findIndex((line, i) => i > launchStart && line.trim() === "")
export const LAUNCH_TASK = [
    "# From the launch_awx_template flow, which then polls the job until it finishes",
    ...launchLines.slice(launchStart, launchEnd).map((line) => line.slice(2)),
].join("\n")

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
