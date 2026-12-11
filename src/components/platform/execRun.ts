const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function makeExec(box: HTMLElement) {
    const rows = [...box.querySelectorAll<HTMLElement>(".exec-gantt li")]
    const STEPS_MS = [700, 1100, 700, 900]
    let token = 0

    const set = (row: HTMLElement, status: string) => {
        row.classList.remove(
            "is-created",
            "is-running",
            "is-success",
            "is-failed",
        )
        row.classList.add(`is-${status}`)
    }

    const finish = () => {
        for (const row of rows) set(row, row.dataset.end!)
        box.dataset.state = "success"
    }

    const run = async () => {
        const id = ++token
        while (id === token) {
            for (const row of rows) set(row, "created")
            box.dataset.state = "running"
            await wait(500)
            for (const [i, row] of rows.entries()) {
                if (id !== token) return
                set(row, "running")
                await wait(STEPS_MS[i])
                if (id !== token) return
                set(row, row.dataset.end!)
                if (row.dataset.end === "failed") {
                    box.dataset.state = "failed"
                    await wait(1400)
                    if (id !== token) return
                    box.dataset.state = "running"
                }
            }
            box.dataset.state = "success"
            await wait(3000)
        }
    }

    const stop = () => {
        token++
        finish()
    }

    return { run, stop }
}
