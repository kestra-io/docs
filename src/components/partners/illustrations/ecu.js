// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, facing, fit, poly, prism, proj, rings, tdone, tset, tval, tween, unproj,
  mk, pointer, put, register, disposer, solid,
} = HL;

const H = 24, PIN = 7, OFF = [-15, -5, 5, 15], AJAR = 4, REST_SIDE = 0;
const SIDES = [
  { name: "can", n: [1, 0] },
  { name: "ethernet", n: [0, 1] },
  { name: "lte", n: [-1, 0] },
  { name: "gps", n: [0, -1] },
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, act = -2;

  const C = Cam(45, 0.5, 3.1);
  const E = H + PIN + 16;
  fit(C, [[-E, -E, 0], [E, E, 0], [-E, E, 0], [E, -E, 0], [0, 0, 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const pin = (s, o) => ({ s, o, el: null, x: tween(s === REST_SIDE ? AJAR : 0), drawn: NaN });
  const pins = SIDES.map((_, s) => OFF.map((o) => pin(s, o)));
  const layer = (list) => list.forEach((p) => { p.el = solid(g); });
  layer(pins[2]); layer(pins[3]);
  const [br, bi] = rings(-H, -H, H, H, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 2, 9));
  const [dr, di] = rings(-12, -12, 12, 12, 3, 1);
  put(solid(g), prism(P, front, dr, di, 9, 12));
  const lamp = mk("path", { d: poly(circ(1.6, 12).map((q) => P(-6 + q.u, -6 + q.v, 12))), class: "dot" }, g);
  layer(pins[0]); layer(pins[1]);

  function drawPin(p, e) {
    if (e === p.drawn) return;
    p.drawn = e;
    const [nx, ny] = SIDES[p.s].n, a = H, b = H + PIN + e;
    const span = (k) => (k > 0 ? [a, b] : [-b, -a]);
    const r = nx ? rings(...[span(nx)[0], p.o - 2.5, span(nx)[1], p.o + 2.5], 1, 0.5)
      : rings(p.o - 2.5, span(ny)[0], p.o + 2.5, span(ny)[1], 1, 0.5);
    put(p.el, prism(P, front, r[0], r[1], 0, 2.5));
  }

  const all = pins.flat();
  const B = register(stage, (_dt, now) => {
    all.forEach((p) => drawPin(p, tval(p.x, now)));
    return all.some((p) => !tdone(p.x, now));
  });
  bag.add(B.unregister);

  function setActive(a, near) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    pins.forEach((side, s) => side.forEach((p, j) => {
      const to = a < 0 ? (s === REST_SIDE ? AJAR : 0) : s === a ? reach : 0;
      tset(p.x, to, now, s === a ? Math.abs(j - near) * 45 : 0);
      p.el.sil.classList.toggle("hi", s === a);
    }));
    lamp.setAttribute("class", a < 0 ? "dot" : "dot m");
    read.textContent = a < 0 ? "rest" : SIDES[a].name;
    B.wake();
  }

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (Math.max(Math.abs(x), Math.abs(y)) > E + 10) return [-1, 0];
    const s = Math.abs(x) > Math.abs(y) ? (x > 0 ? 0 : 2) : y > 0 ? 1 : 3;
    const along = s % 2 === 0 ? y : x;
    let near = 0;
    OFF.forEach((o, j) => { if (Math.abs(along - o) < Math.abs(along - OFF[near])) near = j; });
    return [s, near];
  }

  bag.add(pointer(stage, { move: (p) => setActive(...hit(p)), leave: () => setActive(-1, 0) }));
  bag.add(() => svg.replaceChildren());
  setActive(-1, 0);

  return {
    set: (v) => { reach = v; if (act >= 0) { pins[act].forEach((p) => tset(p.x, reach, performance.now(), 0)); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "ecu",
  means: "A vehicle control unit on its pins, one bus per side: point at a side and its pins reach out to the bus.",
  rules: [1, 2, 4, 5],
  range: [6, 10, 14],
  tour: [[300, 200], [110, 200], [110, 120], null],
  mount,
});
}
