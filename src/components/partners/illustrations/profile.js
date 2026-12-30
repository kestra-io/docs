// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, facing, fit, open, poly, prism, proj, ringAt, rings, run, seg, tdone, tset, tval, tween,
  mk, pointer, put, register, disposer, solid,
} = HL;

const CW = 30, CD = 21, CT = 3, DR = 11;
const DBS = [
  { name: "crm", c: [-58, -6], h: 26 },
  { name: "core", c: [-4, -58], h: 34 },
  { name: "events", c: [8, 56], h: 20 },
];
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, act = -1;

  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-70, -70, 0], [30, 68, 0], [-70, 6, 0], [8, -70, 0], [30, 21, 0], [-4, -58, 34 + 18], [-58, -6, 26 + 18]], 200, 166);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const wires = DBS.map((d) => mk("path", { d: open([P(0, 0, 0), P(d.c[0], 0, 0), P(d.c[0], d.c[1], 0)]), class: "nf dash" }, g));

  const ring = circ(DR, 28), inner = circ(DR - 1.2, 28);
  const dbs = DBS.map((d) => {
    const el = solid(g), bands = mk("path", { class: "nf lo" }, el.g);
    return { ...d, el, bands, r: at(ring, ...d.c), i: at(inner, ...d.c), z: tween(0), drawn: NaN };
  });

  const card = solid(g);
  const [cr, ci] = rings(-CW, -CD, CW, CD, 4, 1.2);
  put(card, prism(P, front, cr, ci, 0, CT));
  const face = (x, y) => P(x, y, CT);
  const head = poly(circ(4.5, 24).map((q) => face(-18 + q.u, -6 + q.v)));
  const arch = [];
  for (let k = 0; k <= 16; k++) { const a = Math.PI * (0.75 + k / 16); arch.push(face(-9 + 8 * Math.cos(a), 3 + 8 * Math.sin(a))); }
  const body = poly(arch);
  const headEl = mk("path", { d: head, class: "nf" }, g);
  mk("path", { d: body, class: "nf" }, g);
  mk("path", { d: [-8, -1, 6].map((y) => seg(face(6, y - 6), face(22, y - 6))).join(""), class: "nf lo" }, g);
  const dot = mk("path", { d: poly(circ(1.6, 12).map((q) => face(-18 + q.u, -6 + q.v))), class: "dot" }, g);
  dbs[2].el.g.parentNode.append(dbs[2].el.g);

  function drawDb(d, L) {
    if (L === d.drawn) return;
    d.drawn = L;
    put(d.el, prism(P, front, d.r, d.i, L, L + d.h));
    d.bands.setAttribute("d", [d.h / 3, (2 * d.h) / 3].map((z) => open(ringAt(P, run(d.r, front), L + z))).join(""));
  }

  const B = register(stage, (_dt, now) => {
    dbs.forEach((d) => drawDb(d, tval(d.z, now)));
    return dbs.some((d) => !tdone(d.z, now));
  });
  bag.add(B.unregister);

  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    dbs.forEach((d, i) => {
      tset(d.z, i === a ? lift : 0, now, i === a ? 0 : 60);
      d.el.sil.classList.toggle("hi", i === a);
      wires[i].classList.toggle("hi", i === a);
    });
    headEl.setAttribute("class", a < 0 ? "nf hi" : "nf");
    dot.setAttribute("class", a < 0 ? "dot" : "dot m");
    read.textContent = a < 0 ? "rest" : dbs[a].name;
    B.wake();
  }

  const mids = dbs.map((d) => P(d.c[0], d.c[1], d.h / 2));
  function hit([x, y]) {
    let best = -1, bd = 55;
    mids.forEach(([mx, my], i) => { const dd = Math.hypot(x - mx, y - my); if (dd < bd) { bd = dd; best = i; } });
    return best;
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);

  return {
    set: (v) => { lift = v; if (act >= 0) { tset(dbs[act].z, lift, performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "profile",
  means: "A customer card wired to three databases: point at one and it lifts, its wire to the card lit.",
  rules: [1, 4, 5, 8],
  range: [10, 18, 26],
  tour: [[110, 150], [205, 95], [300, 220], null],
  mount,
});
}
