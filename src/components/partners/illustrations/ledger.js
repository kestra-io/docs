// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, ringAt, run, open, tdone, tset, tval, tween,
  mk, pointer, put, register, disposer, solid,
} = HL;

const N = 7, R = 15, T = 4.2, PADS = [[-30, 6], [30, -6]], REST = 5, PL = 58, PW = 34;

const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let hop = value, act = -2, nA = REST;

  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-PL, -PW, -3], [PL, PW, -3], [PL, -PW, -3], [-PL, PW, -3], [-30, 6, N * T + 30], [30, -6, N * T + 30]], 200, 170);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PL, -PW, PL, PW, 10, 1.8);
  put(solid(g), prism(P, front, pr, pi, -3, 0));
  const pads = PADS.map(([x, y]) => mk("path", { d: poly(ringAt(P, at(circ(R + 3, 32), x, y), 0)), class: "nf lo" }, g));

  const ring = circ(R, 32), inner = circ(R - 1.4, 32);
  const coins = Array.from({ length: N }, (_, i) => {
    const el = solid(g), rim = mk("path", { class: "nf lo" }, el.g);
    return { el, rim, p: tween(i < nA ? 0 : 1), drawn: NaN };
  });

  const slot = (i, side) => (side === 0 ? i : N - 1 - i);
  function pos(i, p) {
    const [ax, ay] = PADS[0], [bx, by] = PADS[1];
    const za = slot(i, 0) * T, zb = slot(i, 1) * T;
    const x = ax + (bx - ax) * p, y = ay + (by - ay) * p;
    const z = za + (zb - za) * p + Math.sin(Math.PI * p) * hop;
    return [x, y, z];
  }

  function draw(c, i, p) {
    if (p === c.drawn) return false;
    c.drawn = p;
    const [x, y, z] = pos(i, p);
    put(c.el, prism(P, front, at(ring, x, y), at(inner, x, y), z, z + T));
    c.rim.setAttribute("d", open(ringAt(P, run(at(ring, x, y), front), z + T / 2)));
    c.key = x + y + z * 0.01 + z * 2;
    return true;
  }

  function order() {
    const sorted = coins.slice().sort((a, b) => a.key - b.key);
    sorted.forEach((c) => g.append(c.el.g));
  }

  const B = register(stage, (_dt, now) => {
    let changed = false;
    coins.forEach((c, i) => { if (draw(c, i, tval(c.p, now))) changed = true; });
    if (changed) order();
    return coins.some((c) => !tdone(c.p, now));
  });
  bag.add(B.unregister);

  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), target = a < 0 ? REST : a === 0 ? N - 1 : 1;
    const first = target > nA ? nA : nA - 1;
    coins.forEach((c, i) => tset(c.p, i < target ? 0 : 1, now, Math.abs(i - first) * 90));
    nA = target;
    coins.forEach((c, i) => c.el.sil.classList.toggle("hi", a < 0 ? i === REST - 1 : a === 0 ? i === N - 2 : i === 1));
    pads.forEach((el, k) => el.setAttribute("class", k === a ? "nf" : "nf lo"));
    read.textContent = a < 0 ? "rest" : `${target} · ${N - target}`;
    B.wake();
  }

  const centres = PADS.map(([x, y]) => P(x, y, (N * T) / 2));
  function hit([x, y]) {
    const d = centres.map(([cx, cy]) => Math.hypot(x - cx, y - cy));
    const k = d[0] < d[1] ? 0 : 1;
    return d[k] < 110 ? k : -1;
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);

  return { set: (v) => { hop = v; }, destroy: bag.dispose };
}

hairline({
  name: "ledger",
  means: "Coins stacked on two accounts: point at one and the coins hop across to it, one after the other.",
  rules: [1, 2, 5, 8],
  range: [10, 18, 28],
  tour: [[130, 150], [270, 150], null],
  mount,
});
}
