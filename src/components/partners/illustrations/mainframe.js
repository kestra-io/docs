// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  mk, pointer, put, register, disposer, solid,
} = HL;

const D = 18, W = 30, Z = 76, N = 4, BH = 14, BG = 3, B0 = 8, AJAR = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value, act = -1;

  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-D, -W, 0], [D + 24, W, 0], [D, -W, 0], [-D, W, 0], [-D, -W, Z], [D, W, Z]], 200, 166);
  const P = proj(C), front = facing(C);
  const z0 = (i) => B0 + i * (BH + BG);

  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-D, -W, D, W, 6, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, Z));
  const vents = [];
  for (let k = 0; k < 5; k++) vents.push(seg(P(-D + 8 + k * 5, W, Z - 12), P(-D + 8 + k * 5, W, Z - 22)));
  mk("path", { d: vents.join(""), class: "nf lo" }, g);

  const REST = (i) => (i === 1 ? AJAR : 0);
  const bays = Array.from({ length: N }, (_, i) => {
    const el = solid(g), handle = mk("path", { class: "nf" }, g), led = mk("path", { class: i === 1 ? "dot" : "dot off" }, g);
    return { el, handle, led, x: tween(REST(i)), drawn: NaN };
  });

  function drawBay(b, i, x) {
    if (x === b.drawn) return;
    b.drawn = x;
    const [r, n] = rings(D - 2, -W + 4, D + 1.5 + x, W - 4, 2, 0.8);
    const a = z0(i), c = a + BH;
    put(b.el, prism(P, front, r, n, a, c));
    const hx = D + 1.5 + x;
    b.handle.setAttribute("d", seg(P(hx, -9, a + BH / 2), P(hx, 9, a + BH / 2)));
    b.led.setAttribute("d", poly(circ(1.4, 10).map((q) => P(hx, W - 9 + q.u, a + BH / 2 + q.v))));
  }

  const B = register(stage, (_dt, now) => {
    bays.forEach((b, i) => drawBay(b, i, tval(b.x, now)));
    return bays.some((b) => !tdone(b.x, now));
  });
  bag.add(B.unregister);

  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bays.forEach((b, i) => {
      tset(b.x, a < 0 ? REST(i) : i === a ? out : 0, now, Math.abs(i - from) * 45);
      b.el.sil.classList.toggle("hi", i === a);
      b.led.setAttribute("class", i === a || (a < 0 && i === 1) ? "dot" : "dot off");
    });
    read.textContent = a < 0 ? "rest" : `bay ${N - a}`;
    B.wake();
  }

  const mids = bays.map((_, i) => P(D, 0, z0(i) + BH / 2));
  function hit([x, y]) {
    const top = P(D, 0, Z)[1] - 10, bot = P(D, 0, 0)[1] + 10;
    if (y < top - 30 || y > bot + 20 || x < 40 || x > 380) return -1;
    let best = 0;
    mids.forEach((m, i) => { if (Math.abs(y - m[1]) < Math.abs(y - mids[best][1])) best = i; });
    return best;
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);

  return {
    set: (v) => { out = v; if (act >= 0) { tset(bays[act].x, out, performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mainframe",
  means: "A mainframe cabinet with four bays: point at one and it slides out on its rails, its light on.",
  rules: [1, 2, 4, 5],
  range: [10, 16, 22],
  tour: [[230, 230], [230, 170], [230, 120], null],
  mount,
});
}
