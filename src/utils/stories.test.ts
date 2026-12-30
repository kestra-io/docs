import { describe, expect, it } from "vitest"
import { parseKpi } from "./stories"

describe("parseKpi", () => {
    it("keeps the third line out of the label", () => {
        expect(
            parseKpi("Every analyst action\nruns as a Kestra flow\nthe analyst tool only displays the data\n"),
        ).toEqual({
            value: "Every analyst action",
            label: "runs as a Kestra flow",
            context: "the analyst tool only displays the data",
        })
    })

    it("strips the heading marker and blank lines", () => {
        expect(parseKpi("##### 10x\n\n  faster delivery\n\n")).toEqual({
            value: "10x",
            label: "faster delivery",
            context: undefined,
        })
    })

    it("returns an empty label when only the value is set", () => {
        expect(parseKpi("99.5%")).toEqual({ value: "99.5%", label: "", context: undefined })
    })

    it.each([undefined, "", "  \n "])("returns null for %j", (raw) => {
        expect(parseKpi(raw)).toBeNull()
    })
})
