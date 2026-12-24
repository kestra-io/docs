export function initTabs() {
    for (const root of document.querySelectorAll<HTMLElement>(
        "[data-uc-tabs]:not([data-ready])",
    )) {
        root.dataset.ready = "true"
        const tabs = [
            ...root.querySelectorAll<HTMLButtonElement>('[role="tab"]'),
        ]
        const select = (index: number, focus = false) => {
            tabs.forEach((tab, idx) => {
                const active = idx === index
                tab.setAttribute("aria-selected", String(active))
                tab.tabIndex = active ? 0 : -1
                const panel = document.getElementById(
                    tab.getAttribute("aria-controls") ?? "",
                )
                if (panel) panel.hidden = !active
            })
            if (focus) tabs[index].focus()
        }
        tabs.forEach((tab, idx) => {
            tab.addEventListener("click", () => select(idx))
            tab.addEventListener("keydown", (event) => {
                const last = tabs.length - 1
                const next = {
                    ArrowRight: idx === last ? 0 : idx + 1,
                    ArrowDown: idx === last ? 0 : idx + 1,
                    ArrowLeft: idx === 0 ? last : idx - 1,
                    ArrowUp: idx === 0 ? last : idx - 1,
                    Home: 0,
                    End: last,
                }[event.key]
                if (next === undefined) return
                event.preventDefault()
                select(next, true)
            })
        })
    }
}
