// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, facing, fit, prism, proj, rings, unproj, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const T = 9, GAP = 2.6, STEP = 2 * T + GAP * 2, E = 3 * T + 2 * GAP + 6, REST = 5;
const H0 = [[6, 11, 7], [10, 15, 9], [5, 8, 13]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, chosen = -1;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-E, -E, -3], [E, E, -3], [-E, E, -3], [E, -E, 0], [0, 0, 15 + 26], [-STEP, -STEP, 11 + 26]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-E, -E, E, E, 5, 1.4);
  put(solid(g), prism(P, front, pr, pi, -3, 0));

  const tiles = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
    const x = (i - 1) * STEP, y = (j - 1) * STEP;
    tiles.push({ i, j, x, y, h: H0[i][j] });
  }
  tiles.sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x);
  const restIdx = tiles.findIndex((t) => t.i === 2 && t.j === 1);
  tiles.forEach((t, k) => {
    t.s = solid(g);
    [t.ring, t.inner] = rings(t.x - T, t.y - T, t.x + T, t.y + T, 3, 1.1);
    t.tw = tween(k === restIdx ? lift * 0.5 : 0);
    t.drawn = NaN;
  });

  function draw(t, z) {
    if (z === t.drawn) return;
    t.drawn = z;
    put(t.s, prism(P, front, t.ring, t.inner, 0, t.h + z));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    tiles.forEach((t) => {
      draw(t, tval(t.tw, now));
      if (!tdone(t.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    const lit = a < 0 ? restIdx : a;
    tiles.forEach((t, k) => {
      const d = a < 0 ? 0 : Math.abs(t.i - tiles[a].i) + Math.abs(t.j - tiles[a].j);
      const to = a < 0 ? (k === restIdx ? lift * 0.5 : 0) : k === a ? lift : clamp(lift * (0.34 - 0.13 * d), 0, lift);
      tset(t.tw, to, now, d * 45);
      t.s.sil.classList.toggle("hi", k === lit);
    });
    read.textContent = a < 0 ? "rest" : `domain ${tiles[a].i + 1}·${tiles[a].j + 1}`;
    B.wake();
  }

  function pick([sx, sy]) {
    let best = -1, dist = Infinity;
    tiles.forEach((t, k) => {
      const [x, y] = unproj(C, sx, sy, t.h);
      const dx = Math.abs(x - t.x), dy = Math.abs(y - t.y);
      if (dx > T + GAP || dy > T + GAP) return;
      const d = Math.hypot(dx, dy) - (t.x + t.y) * 0.01;
      if (d < dist) { dist = d; best = k; }
    });
    if (best !== chosen) choose(best);
  }

  bag.add(pointer(stage, { move: pick, leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  choose(-1);

  return {
    set: (v) => { lift = v; choose(chosen); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mesh",
  means: "Nine data domains on one shared plate: point at a domain and it rises above the rest, its neighbours following.",
  rules: [1, 2, 3, 5],
  range: [10, 18, 26],
  tour: [[140, 150], [260, 150], [200, 200], null],
  mount,
});
}
