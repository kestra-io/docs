// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const PX = 26, PY = 22, RH = 3.2, DT = 1.6, BW = 11, BD = 9, BH = 11, Z0 = RH + DT;
const STACKS = [
  { x: -12, y: -10, n: 2 },
  { x: 12, y: -10, n: 1 },
  { x: -12, y: 10, n: 3 },
  { x: 12, y: 10, n: 2 },
];
const REST = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, chosen = -1;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-PX, -PY, 0], [PX, PY, 0], [-PX, PY, 0], [PX, -PY, 0], [-12, 10, Z0 + 3 * BH + 26], [-12, -10, Z0 + 2 * BH + 26]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  [-PY + 3, 0, PY - 3].forEach((y) => {
    const [r, i] = rings(-PX, y - 3, PX, y + 3, 1.6, 0.8);
    put(solid(g), prism(P, front, r, i, 0, RH));
  });
  const [dr, di] = rings(-PX, -PY, PX, PY, 2, 0.8);
  put(solid(g), prism(P, front, dr, di, RH, Z0));
  mk("path", { class: "nf lo", d: [-12, 0, 12].map((x) => seg(P(x, -PY + 1, Z0), P(x, PY - 1, Z0))).join("") }, g);

  const order = STACKS.map((s, k) => ({ ...s, k })).sort((a, b) => a.x + a.y - (b.x + b.y));
  const tops = [];
  order.forEach((s) => {
    const [r, i] = rings(s.x - BW, s.y - BD, s.x + BW, s.y + BD, 1.8, 1);
    for (let l = 0; l < s.n; l++) {
      const b = solid(g);
      const z = Z0 + l * BH;
      if (l < s.n - 1) {
        put(b, prism(P, front, r, i, z, z + BH - 0.4));
        mk("path", { class: "nf lo", d: seg(P(s.x - BW + 1.5, s.y, z + BH - 0.4), P(s.x + BW - 1.5, s.y, z + BH - 0.4)) }, b.g);
      } else {
        const tape = mk("path", { class: "nf lo" }, b.g);
        tops[s.k] = { ...s, b, tape, r, i, z, tw: tween(s.k === REST ? lift * 0.5 : 0), drawn: NaN };
      }
    }
  });

  function draw(t, dz) {
    if (dz === t.drawn) return;
    t.drawn = dz;
    const z = t.z + dz;
    put(t.b, prism(P, front, t.r, t.i, z, z + BH - 0.4));
    t.tape.setAttribute("d", seg(P(t.x - BW + 1.5, t.y, z + BH - 0.4), P(t.x + BW - 1.5, t.y, z + BH - 0.4)));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    tops.forEach((t) => {
      draw(t, tval(t.tw, now));
      if (!tdone(t.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    const lit = a < 0 ? REST : a;
    tops.forEach((t, k) => {
      const d = a < 0 ? 0 : Math.hypot(t.x - tops[a].x, t.y - tops[a].y) / 22;
      const to = a < 0 ? (k === REST ? lift * 0.5 : 0) : k === a ? lift : clamp(lift * (0.28 - 0.1 * d), 0, lift);
      tset(t.tw, to, now, d * 50);
      t.b.sil.classList.toggle("hi", k === lit);
    });
    read.textContent = a < 0 ? "rest" : `stack ${a + 1}`;
    B.wake();
  }

  function pick([sx, sy]) {
    let best = -1, dist = Infinity;
    tops.forEach((t, k) => {
      const [x, y] = unproj(C, sx, sy, t.z + BH);
      const dx = Math.abs(x - t.x), dy = Math.abs(y - t.y);
      if (dx > BW + 1 || dy > BD + 1) return;
      const d = Math.hypot(dx / BW, dy / BD);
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
  name: "pallet",
  means: "Taped cartons stacked on a pallet: point at a stack and its top carton lifts off to be picked.",
  rules: [1, 2, 4, 5],
  range: [10, 16, 22],
  tour: [[150, 120], [250, 140], [200, 190], null],
  mount,
});
}
