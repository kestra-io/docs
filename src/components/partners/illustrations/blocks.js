// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, fit, flatDot, place, proj, prism, rings, facing, unproj,
  tween, tset, tval, mk, pointer, put, register, disposer, solid, reducedMotion,
} = HL;

const PL = 50, PB = 5, CELL = 30, HALF = 11.5, LIFT = 9;
const CYCLE = 8.4, STAGES = [[0, 0], [1.6, 1], [3.2, 2], [6.8, 0]];
const COUNT = [1, 3, 9];

const CUBES = [];
for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
  const d = Math.abs(i) + Math.abs(j);
  const stage = d === 0 ? 0 : j === 0 ? 1 : 2;
  const h = d === 0 ? 21 : 16 - (i + j) * 3.5;
  CUBES.push({ x: i * CELL, y: j * CELL, d, stage, h });
}
CUBES.sort((a, b) => a.x + a.y - (b.x + b.y));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-PL, -PL, -PB], [PL, PL, -PB], [PL, -PL, -PB], [-PL, PL, -PB], [0, 0, 21 + LIFT], [-CELL, -CELL, 23 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PL, -PL, PL, PL, 12, 2.2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));

  const cubes = CUBES.map((c) => {
    const dot = flatDot(g, C, 1.3, "dot off");
    place(dot, P(c.x, c.y, 0));
    return { ...c, dot, tw: tween(c.stage === 0 ? 1 : 0), up: tween(0), drawn: "" };
  });
  cubes.forEach((c) => {
    c.s = solid(g);
    if (c.d === 0) c.s.sil.classList.add("hi");
  });

  function drawCube(c, v, lift) {
    const key = `${Math.round(v * 400)}:${Math.round(lift * 40)}`;
    if (key === c.drawn) return;
    c.drawn = key;
    if (v < 0.03) {
      c.s.sil.setAttribute("d", "");
      c.s.cr.setAttribute("d", "");
      return;
    }
    const half = HALF * (0.35 + 0.65 * v);
    const [ring, inner] = rings(c.x - half, c.y - half, c.x + half, c.y + half, 4 * v + 1, clamp(1.6 * v, 0.5, 1.6));
    put(c.s, prism(P, front, ring, inner, lift, c.h * v + lift));
  }

  let clock = 0, shown = 0, over = false, pick = -1;

  function hit([sx, sy]) {
    let best = -1;
    cubes.forEach((c, k) => {
      const [wx, wy] = unproj(C, sx, sy, c.h);
      if (Math.abs(wx - c.x) <= HALF + 3 && Math.abs(wy - c.y) <= HALF + 3) best = k;
    });
    return best;
  }

  function choose(k) {
    if (k === pick) return;
    const now = performance.now();
    pick = k;
    cubes.forEach((c, i) => {
      tset(c.up, i === k ? LIFT : 0, now, 0);
      c.s.sil.classList.toggle("hi", k < 0 ? c.d === 0 : i === k);
    });
  }
  function show(level, now) {
    if (level === shown) return;
    const grow = level > shown;
    shown = level;
    cubes.forEach((c) => {
      const on = c.stage <= level;
      const delay = grow ? c.d * step : (2 - c.d) * step;
      tset(c.tw, on ? 1 : 0, now, delay);
    });
  }

  const B = register(stage, (dt, now) => {
    if (reducedMotion()) {
      show(2, now);
    } else {
      clock = (clock + dt) % CYCLE;
      let level = 0;
      for (const [t, l] of STAGES) if (clock >= t) level = l;
      show(over ? 2 : level, now);
    }
    read.textContent = !over ? "rest" : pick < 0 ? `${COUNT[shown]} flows` : `flow ${pick + 1}`;
    cubes.forEach((c) => drawCube(c, clamp(tval(c.tw, now), 0, 1), tval(c.up, now)));
    return !reducedMotion();
  });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: (p) => { over = true; choose(hit(p)); B.wake(); },
    leave: () => { over = false; choose(-1); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  cubes.forEach((c) => drawCube(c, c.stage === 0 ? 1 : 0, 0));
  B.wake();

  return {
    set: (v) => { step = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "blocks",
  means: "One block on a tray, then three, then a grid of nine rising out from it; the pointer lifts the block under it.",
  rules: [2, 5, 7, 9],
  range: [60, 110, 170],
  tour: [[200, 140], [140, 150], [250, 200], null],
  mount,
});
}
