// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, clamp, facing, fit, fillet, poly, prism, proj, rad, rings, spring, stepS,
  mk, pointer, put, register, disposer, solid,
} = HL;

const RA = 24, NA = 12, RB = 16, NB = 8, TH = 3.2, Z0 = 7, Z1 = 10, REST = 9;
const TH0 = rad(-45), A = [-12, 12];
const Bc = [A[0] + (RA + RB) * Math.cos(TH0), A[1] + (RA + RB) * Math.sin(TH0)];

function outline(R, N, phase) {
  const p = (2 * Math.PI) / N, pts = [];
  for (let k = 0; k < N; k++) {
    const a = phase + k * p;
    pts.push([a, R - TH], [a + 0.18 * p, R + TH], [a + 0.47 * p, R + TH], [a + 0.65 * p, R - TH]);
  }
  return pts;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let sweep = value, drawn = NaN;
  const turn = spring(REST);

  const C = Cam(45, 0.5, 2.45);
  const X0 = A[0] - 34, X1 = Bc[0] + 24, Y0 = Bc[1] - 24, Y1 = A[1] + 34;
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X0, Y1, 0], [X1, Y0, 0], [A[0], A[1], 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [pr, pi] = rings(X0, Y0, X1, Y1, 8, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 4));

  const gear = (c, R) => {
    const base = mk("path", {}, g), face = mk("path", { class: "sil" }, g);
    const [hr, hi] = rings(c[0] - 4, c[1] - 4, c[0] + 4, c[1] + 4, 4, 1);
    const hub = solid(g);
    put(hub, prism(P, front, hr, hi, 4, Z1 + 3));
    return { c, R, base, face, hub };
  };
  const ga = gear(A, RA), gb = gear(Bc, RB);
  const pa = (2 * Math.PI) / NA, pb = (2 * Math.PI) / NB;
  const offA = TH0 - 0.325 * pa, offB = TH0 + Math.PI - 0.825 * pb;
  const lamp = mk("path", { d: poly(circ(1.4, 12).map((q) => P(A[0] + q.u, A[1] + q.v, Z1 + 3))), class: "dot" }, g);

  function shape(gr, N, phase, z) {
    const pts = outline(gr.R, N, phase).map(([a, r]) => P(gr.c[0] + r * Math.cos(a), gr.c[1] + r * Math.sin(a), z));
    return poly(fillet(pts, pts.map(() => 0.9), 2));
  }

  function draw(deg) {
    if (deg === drawn) return;
    drawn = deg;
    const a = rad(deg), b = (-a * NA) / NB;
    [[ga, NA, offA + a], [gb, NB, offB + b]].forEach(([gr, N, ph]) => {
      gr.base.setAttribute("d", shape(gr, N, ph, Z0));
      gr.face.setAttribute("d", shape(gr, N, ph, Z1));
    });
  }

  const B = register(stage, (dt) => {
    const moving = stepS(turn, dt);
    draw(turn.x);
    return moving;
  });
  bag.add(B.unregister);

  function aim(x) {
    const on = x !== null;
    turn.t = on ? REST + clamp((x - 60) / 280, 0, 1) * sweep : REST;
    ga.face.setAttribute("class", on ? "sil hi" : "sil");
    lamp.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `${Math.round(turn.t)}°` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: ([x]) => aim(x), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);

  return {
    set: (v) => { sweep = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "gears",
  means: "A drive gear meshed with a smaller one: sweep the pointer across and the pair turns, teeth in mesh.",
  rules: [3, 4, 5, 8],
  range: [60, 120, 180],
  tour: [[90, 170], [220, 150], [330, 190], null],
  mount,
});
}
