import { kestraDark, kestraLight } from "@kestra-io/plumage"

const command = (continuation: string) =>
    [
        `docker run --pull=always --rm -it -p 8080:8080 --user=root ${continuation}`,
        `  --name kestra ${continuation}`,
        `  -v kestra_data:/app/storage ${continuation}`,
        `  -v kestra_db:/app/data ${continuation}`,
        `  -v /var/run/docker.sock:/var/run/docker.sock ${continuation}`,
        `  -v /tmp:/tmp ${continuation}`,
        `  kestra/kestra:latest-slim server local`,
    ].join("\n")

export const dockerCommandUnix = command("\\")
export const dockerCommandWindows = command("^")

export const helmCommand = [
    "helm repo add kestra https://helm.kestra.io/",
    "helm repo update",
    "helm install my-kestra kestra/kestra -f values.yaml",
].join("\n")

export const composeCommand = [
    "curl -o docker-compose.yml \\",
    "  https://raw.githubusercontent.com/kestra-io/kestra/develop/docker-compose.yml",
    "docker compose up -d",
].join("\n")

const COMMANDS = new Set(["docker", "helm", "curl"])
const SUBCOMMANDS = new Set(["run", "server", "local", "repo", "add", "update", "install", "compose", "up"])

const kind = (word: string) => {
    if (COMMANDS.has(word)) return "sh-cmd"
    if (SUBCOMMANDS.has(word)) return "sh-sub"
    if (word.startsWith("-")) return "sh-flag"
    if (word === "\\" || word === "^") return "sh-cont"
    return "sh-val"
}

export const highlightCommand = (code: string) =>
    code.replace(/\S+/g, (word) => `<span class="${kind(word)}">${word}</span>`)

export const SHELL_SYNTAX = {
    lightCmd: kestraLight.syntax.function,
    lightSub: kestraLight.syntax.keyword,
    lightFlag: kestraLight.syntax.constant,
    lightVal: kestraLight.syntax.string,
    lightCont: kestraLight.syntax.comment,
    darkCmd: kestraDark.syntax.function,
    darkSub: kestraDark.syntax.keyword,
    darkFlag: kestraDark.syntax.constant,
    darkVal: kestraDark.syntax.string,
    darkCont: kestraDark.syntax.comment,
}
