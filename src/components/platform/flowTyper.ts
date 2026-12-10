const TYPE_MS = 22
const LINE_MS = 90

interface Hint {
    line: number
    after: string
    pick: number
}

interface Typo {
    line: number
    after: string
    wrong: string
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function makeTyper(box: HTMLElement, area: HTMLElement) {
    const pop = box.querySelector<HTMLElement>(".suggest")!
    const list = pop.querySelector("ul")!
    const hints = JSON.parse(box.dataset.suggest!) as Hint[]
    const typo = JSON.parse(box.dataset.typo!) as Typo
    const status = box.querySelector<HTMLElement>("[data-status]")!
    const slip = document.createElement("span")
    slip.className = "typo"
    const rows = [...box.querySelectorAll<HTMLElement>(".line")].map((line) => {
        const txt = document.createElement("span")
        txt.className = "txt"
        const nodes = [...line.childNodes].slice(1)
        if (nodes.at(-1)?.textContent === "\n") nodes.pop()!.remove()
        for (const node of nodes) txt.appendChild(node)
        line.appendChild(txt)
        return { line, txt, text: txt.textContent ?? "" }
    })
    let token = 0

    const fill = (hint: Hint, active: number) => {
        if (!list.children.length || list.dataset.hint !== String(hint.line)) {
            const template = box.querySelector<HTMLTemplateElement>(
                `template[data-hint="${hint.line}"]`,
            )!
            list.replaceChildren(template.content.cloneNode(true))
            list.dataset.hint = String(hint.line)
        }
        ;[...list.children].forEach((item, i) =>
            item.classList.toggle("on", i === active),
        )
    }

    const place = (txt: HTMLElement) => {
        const base = box.getBoundingClientRect()
        const caret = txt.getBoundingClientRect()
        const left = Math.min(
            caret.right - base.left,
            base.width - pop.offsetWidth - 8,
        )
        const room = area.getBoundingClientRect()
        const below = caret.bottom - base.top + 4
        const top =
            caret.bottom + 4 + pop.offsetHeight > room.bottom
                ? caret.top - base.top - pop.offsetHeight - 4
                : below
        pop.style.transform = `translate(${Math.max(8, left)}px, ${top}px)`
    }

    const suggest = async (hint: Hint, txt: HTMLElement, id: number) => {
        fill(hint, 0)
        place(txt)
        pop.classList.add("open")
        await wait(550)
        for (let i = 1; i <= hint.pick && id === token; i++) {
            fill(hint, i)
            await wait(260)
        }
        await wait(450)
        pop.classList.remove("open")
    }

    const mistype = async (row: { line: HTMLElement }, id: number) => {
        slip.textContent = ""
        row.line.appendChild(slip)
        for (const char of typo.wrong) {
            slip.textContent += char
            await wait(TYPE_MS * 2)
        }
        await wait(300)
        if (id !== token) return
        status.dataset.status = "warn"
        await wait(1300)
        while (slip.textContent && id === token) {
            slip.textContent = slip.textContent.slice(0, -1)
            await wait(110)
        }
        slip.remove()
        if (id !== token) return
        status.dataset.status = "valid"
        await wait(250)
    }

    const reset = () => {
        slip.remove()
        status.dataset.status = "valid"
        pop.classList.remove("open")
        for (const row of rows) {
            row.txt.style.width = ""
            row.line.classList.remove("seen", "typing")
        }
    }

    const run = async () => {
        const id = ++token
        reset()
        for (const row of rows) row.txt.style.width = "0ch"
        box.classList.add("running")
        for (const [i, row] of rows.entries()) {
            row.line.classList.add("seen", "typing")
            row.txt.style.width = "0ch"
            const hint = hints.find((h) => h.line === i + 1)
            const stop = hint
                ? row.text.indexOf(hint.after) + hint.after.length
                : -1
            const slipAt =
                typo.line === i + 1
                    ? row.text.indexOf(typo.after) + typo.after.length
                    : -1
            for (let c = 1; c <= row.text.length; c++) {
                row.txt.style.width = `${c}ch`
                if (c === slipAt) {
                    await mistype(row, id)
                    if (id !== token) return
                }
                if (hint && c === stop) {
                    await suggest(hint, row.txt, id)
                    if (id !== token) return
                    row.txt.style.width = `${row.text.length}ch`
                    break
                }
                await wait(TYPE_MS)
                if (id !== token) return
            }
            await wait(LINE_MS)
            if (id !== token) return
            if (i < rows.length - 1) row.line.classList.remove("typing")
        }
    }

    const stop = () => {
        token++
        reset()
        box.classList.remove("running")
    }

    return { run, stop }
}
