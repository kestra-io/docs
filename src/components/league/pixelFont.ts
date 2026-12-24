const GLYPHS: Record<string, string[]> = {
    "0": [".###.", "#...#", "#..##", "#.#.#", "##..#", "#...#", ".###."],
    "1": ["..#..", ".##..", "..#..", "..#..", "..#..", "..#..", ".###."],
    "2": [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"],
    "3": ["#####", "...#.", "..#..", "...#.", "....#", "#...#", ".###."],
    "4": ["...#.", "..##.", ".#.#.", "#..#.", "#####", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "....#", "....#", "#...#", ".###."],
    "6": ["..##.", ".#...", "#....", "####.", "#...#", "#...#", ".###."],
    "7": ["#####", "....#", "...#.", "..#..", ".#...", ".#...", ".#..."],
    "8": [".###.", "#...#", "#...#", ".###.", "#...#", "#...#", ".###."],
    "9": [".###.", "#...#", "#...#", ".####", "....#", "...#.", ".##.."],
    X: ["#...#", "#...#", ".#.#.", "..#..", ".#.#.", "#...#", "#...#"],
    P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
    "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
    "%": ["##..#", "##..#", "...#.", "..#..", ".#...", "#..##", "#..##"],
    ",": ["..", "..", "..", "..", "..", ".#", "#."],
    "-": ["...", "...", "...", "###", "...", "...", "..."],
    "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
}

export const pixelLayout = (text: string) => {
    const cells: [number, number][] = []
    let x = 0
    for (const char of text.toUpperCase()) {
        const glyph = GLYPHS[char]
        if (!glyph) continue
        glyph.forEach((row, y) => {
            ;[...row].forEach((dot, dx) => {
                if (dot === "#") cells.push([x + dx, y])
            })
        })
        x += glyph[0].length + 1
    }
    return { cells, width: Math.max(1, x - 1) }
}

export const pixelPath = (cells: [number, number][]) => {
    const rows = new Map<number, number[]>()
    for (const [x, y] of cells) rows.set(y, [...(rows.get(y) ?? []), x])
    let d = ""
    for (const [y, xs] of rows) {
        xs.sort((a, b) => a - b)
        for (let i = 0; i < xs.length; ) {
            let run = 1
            while (xs[i + run] === xs[i] + run) run++
            d += `M${xs[i]} ${y}h${run}v1h-${run}z`
            i += run
        }
    }
    return d
}

export const pixelSvg = (text: string, color: string) => {
    const { cells, width } = pixelLayout(text)
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 7" width="${width}" height="7" shape-rendering="crispEdges" fill="${color}"><path d="${pixelPath(cells)}"/></svg>`
}
