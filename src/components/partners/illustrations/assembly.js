// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  mk, pointer, put, register, disposer, solid,
} = HL;

const L = 74, BW = 13, BZ = 6, PS = 7, PH = 12, GX = 16, GY = 20, GZ = 44, AJAR = 6;
const XS = [-48, -16, 16, 48], GATE = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, act = -2;

  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-L, -GY - 4, 0], [L, GY + 4, 0], [-L, GY + 4, 0], [L, -GY - 4, 0], [GX, 0, GZ + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const post = (y) => {
    const [r, n] = rings(GX - 3, y - 3, GX + 3, y + 3, 1.5, 0.6);
    put(solid(g), prism(P, front, r, n, 0, GZ));
  };

  post(-GY);
  const [br, bi] = rings(-L, -BW, L, BW, 6, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const slats = [];
  for (let x = -L + 10; x < L - 4; x += 12) slats.push(seg(P(x, -BW + 2.5, BZ), P(x, BW - 2.5, BZ)));
  mk("path", { d: slats.join(""), class: "nf lo" }, g);

  const REST = (i) => (i === GATE ? AJAR : 0);
  const mkPart = (x, i) => ({ x, el: solid(g), z: tween(REST(i)), drawn: NaN });
  const parts = XS.slice(0, GATE + 1).map(mkPart);
  post(GY);
  const [gr, gi] = rings(GX - 3.5, -GY - 3.5, GX + 3.5, GY + 3.5, 2, 0.8);
  const bar = solid(g);
  put(bar, prism(P, front, gr, gi, GZ, GZ + 5));
  const lamp = mk("path", { d: poly(circ(1.6, 12).map((q) => P(GX + q.u, q.v, GZ + 5))), class: "dot" }, g);
  parts.push(mkPart(XS[GATE + 1], GATE + 1));

  function drawPart(p, z) {
    if (z === p.drawn) return;
    p.drawn = z;
    const [r, n] = rings(p.x - PS, -PS, p.x + PS, PS, 2.2, 0.9);
    put(p.el, prism(P, front, r, n, BZ + z, BZ + z + PH));
  }

  const B = register(stage, (_dt, now) => {
    parts.forEach((p) => drawPart(p, tval(p.z, now)));
    return parts.some((p) => !tdone(p.z, now));
  });
  bag.add(B.unregister);

  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : Math.max(act, 0);
    act = a;
    parts.forEach((p, i) => {
      tset(p.z, a < 0 ? REST(i) : i === a ? lift : 0, now, Math.abs(i - from) * 45);
      p.el.sil.classList.toggle("hi", i === a);
    });
    lamp.setAttribute("class", a < 0 ? "dot" : "dot m");
    read.textContent = a < 0 ? "rest" : `part ${a + 1}`;
    B.wake();
  }

  const mids = XS.map((x) => P(x, 0, BZ + PH / 2));
  function hit([x, y]) {
    let best = -1, bd = 1e9;
    mids.forEach(([mx, my], i) => { const d = Math.abs(x - mx); if (d < bd && Math.abs(y - my) < 70) { bd = d; best = i; } });
    return bd < 45 ? best : -1;
  }

  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  setActive(-1);

  return {
    set: (v) => { lift = v; if (act >= 0) { tset(parts[act].z, lift, performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "assembly",
  means: "A conveyor carrying parts through an inspection gate: point at a part and it lifts off the belt for its check.",
  rules: [1, 2, 4, 5],
  range: [12, 18, 24],
  tour: [[120, 120], [215, 175], [300, 225], null],
  mount,
});
}
