import { describe, expect, it } from "vitest"
import { pixelLayout, pixelPath } from "./pixelFont"

describe("pixelPath", () => {
    it("merges each row's touching pixels into one run", () => {
        expect(pixelPath([[0, 0], [1, 0], [2, 0], [4, 0], [1, 1]])).toBe(
            "M0 0h3v1h-3zM4 0h1v1h-1zM1 1h1v1h-1z",
        )
    })

    it("covers every lit pixel of a glyph", () => {
        const { cells } = pixelLayout("8")
        const covered = pixelPath(cells)
            .split("M")
            .filter(Boolean)
            .reduce((sum, run) => sum + Number(run.match(/h(\d+)/)![1]), 0)
        expect(covered).toBe(cells.length)
    })
})
