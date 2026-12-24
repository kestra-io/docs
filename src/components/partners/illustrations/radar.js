// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, ringAt, seg, unproj, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const R = 40, DT = 3, PR = 3.4, PH = 5;
const PEGS = [[14, 40], [27, 115], [33, 200], [20, 250], [34, 310], [24, 345]].map(([r, a]) => ({
  x: r * Math.cos((a * Math.PI) / 180),
  y: r * Math.sin((a * Math.PI) / 180),
}));
const REST = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, chosen = -1;
  const C = Cam(45, 0.5, 3.6);
  fit(C, [[-R, -R, 0], [R, R, 0], [-R, R, 0], [R, -R, 0], [0, 0, DT + PH + 20]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = rrect(-R, -R, R, R, R, 14), inner = rrect(-R + 1.6, -R + 1.6, R - 1.6, R - 1.6, R - 1.6, 14);
  put(solid(g), prism(P, front, disc, inner, 0, DT));
  const grooves = [13, 26].map((r) => poly(ringAt(P, rrect(-r, -r, r, r, r, 14), DT))).join("");
  mk("path", { class: "nf lo", d: grooves + seg(P(-R + 3, 0, DT), P(R - 3, 0, DT)) + seg(P(0, -R + 3, DT), P(0, R - 3, DT)) }, g);
  const arm = mk("path", { class: "nf" }, g);

  const pegs = PEGS.map((p, k) => ({ ...p, k })).sort((a, b) => a.x + a.y - (b.x + b.y));
  const byK = [];
  pegs.forEach((p) => {
    p.s = solid(g);
    [p.ring, p.inner] = rings(p.x - PR, p.y - PR, p.x + PR, p.y + PR, PR, 0.7);
    p.tw = tween(p.k === REST ? lift * 0.5 : 0);
    p.drawn = NaN;
    byK[p.k] = p;
  });

  function draw(p, z) {
    if (z === p.drawn) return;
    p.drawn = z;
    put(p.s, prism(P, front, p.ring, p.inner, DT, DT + PH + z));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    pegs.forEach((p) => {
      draw(p, tval(p.tw, now));
      if (!tdone(p.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    const lit = a < 0 ? REST : a;
    byK.forEach((p, k) => {
      const d = a < 0 ? 0 : Math.hypot(p.x - byK[a].x, p.y - byK[a].y) / 20;
      const to = a < 0 ? (k === REST ? lift * 0.5 : 0) : k === a ? lift : clamp(lift * (0.3 - 0.1 * d), 0, lift);
      tset(p.tw, to, now, d * 45);
      p.s.sil.classList.toggle("hi", k === lit);
    });
    const t = byK[lit], n = Math.hypot(t.x, t.y);
    arm.setAttribute("d", seg(P(0, 0, DT), P((t.x / n) * (R - 4), (t.y / n) * (R - 4), DT)));
    read.textContent = a < 0 ? "rest" : `alert ${a + 1}`;
    B.wake();
  }

  function pick([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, DT);
    let best = -1, dist = Math.hypot(x, y) > R + 4 ? 0 : Infinity;
    byK.forEach((p, k) => {
      const d = Math.hypot(p.x - x, p.y - y);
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
  name: "radar",
  means: "A radar scope with alert pegs on its rings: point at a peg and it rises, the sweep arm swinging onto it.",
  rules: [1, 2, 4, 5],
  range: [8, 14, 20],
  tour: [[150, 150], [250, 140], [200, 200], null],
  mount,
});
}
