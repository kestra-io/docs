// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, seg, spring, stepS,
  mk, pointer, put, register, disposer, solid,
} = HL;

const BX = 34, BY = 17, BH = 3, PX = 31, PY = 14, PT = 2.5, WR = 5.5, REST = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value, on = false, drawn = NaN;
  const h = spring(REST);

  const C = Cam(45, 0.5, 3.05);
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [-BX, BY, 0], [BX, -BY, 0], [-26, -11, 34 + 26], [26, 11, 34 + 10]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [br, bi] = rings(-BX, -BY, BX, BY, 5, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, BH));
  const button = mk("path", { d: poly(circ(1.6, 12).map((q) => P(BX - 6 + q.u, BY - 5 + q.v, BH))), class: "dot" }, g);
  const arms = mk("path", { class: "nf" }, g);
  const plate = solid(g);
  const farWheels = mk("g", {}, g), body = solid(g), cabin = solid(g), nearWheels = mk("g", {}, g);
  const wheel = (parent) => ({ tyre: mk("path", {}, parent), hub: mk("path", { class: "nf lo" }, parent) });
  const wheels = [[-16, -11, farWheels], [16, -11, farWheels], [-16, 11, nearWheels], [16, 11, nearWheels]]
    .map(([x, y, parent]) => ({ x, y, ...wheel(parent) }));
  const glass = mk("path", { class: "nf lo" }, g);

  const [pr, pi] = rings(-PX, -PY, PX, PY, 4, 1.2);
  const [cr, ci] = rings(-26, -11, 26, 11, 6, 1.5);
  const foot = rrect(-14, -10, 12, 10, 5, 6), crown = rrect(-9, -8, 7, 8, 4, 6), crease = rrect(-8, -7, 6, 7, 3, 6);

  function draw(z) {
    if (z === drawn) return;
    drawn = z;
    const pz = z + BH;
    arms.setAttribute("d", [-12, 12].map((y) => seg(P(-22, y, BH), P(22, y, pz)) + seg(P(22, y, BH), P(-22, y, pz))).join(""));
    put(plate, prism(P, front, pr, pi, pz, pz + PT));
    const cz = pz + PT;
    wheels.forEach((w) => {
      w.tyre.setAttribute("d", poly(circ(WR, 18).map((q) => P(w.x + q.u, w.y, cz + WR + q.v))));
      w.hub.setAttribute("d", poly(circ(2, 12).map((q) => P(w.x + q.u, w.y, cz + WR + q.v))));
    });
    put(body, prism(P, front, cr, ci, cz + 4, cz + 13));
    const a = cz + 13, b = cz + 21;
    put(cabin, {
      sil: poly(hull(ringAt(P, foot, a).concat(ringAt(P, crown, b)))),
      crease: open(ringAt(P, run(crease, front), b)),
    });
    glass.setAttribute("d", seg(P(-12, 10, a + 1), P(-8, 8, b - 1)) + seg(P(10, 10, a + 1), P(6, 8, b - 1)));
  }

  const B = register(stage, (dt) => {
    const moving = stepS(h, dt);
    draw(h.x);
    return moving;
  });
  bag.add(B.unregister);

  function aim(y) {
    on = y !== null;
    h.t = on ? clamp((250 - y) / 160, 0, 1) * top : REST;
    plate.sil.classList.toggle("hi", on);
    button.setAttribute("class", on ? "dot m" : "dot");
    read.textContent = on ? `lift ${Math.round(h.t)}` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: ([, y]) => aim(y), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);

  return {
    set: (v) => { top = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "carlift",
  means: "A car on a scissor lift: raise the pointer and the platform lifts the car with it.",
  rules: [3, 4, 5, 8],
  range: [18, 26, 34],
  tour: [[200, 230], [210, 140], [190, 80], null],
  mount,
});
}
