// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, facing, fit, prism, proj, rings, rrect, seg, unproj, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const PX = 36, PY = 30, PT = 3, NR = 3.4, NH = 6;
const LAYERS = [[-22, [-16, 0, 16]], [0, [-21, -7, 7, 21]], [22, [-9, 9]]];
const REST = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, chosen = -1;
  const C = Cam(45, 0.5, 3.2);
  fit(C, [[-PX, -PY, 0], [PX, PY, 0], [-PX, PY, 0], [PX, -PY, 0], [0, -21, PT + NH + 22], [-22, -16, PT + NH + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PX, -PY, PX, PY, 6, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, PT));

  const nodes = [];
  LAYERS.forEach(([x, ys], l) => ys.forEach((y) => nodes.push({ x, y, l })));
  const edges = [];
  nodes.forEach((a, i) => nodes.forEach((b, j) => { if (b.l === a.l + 1) edges.push([i, j]); }));
  const dim = mk("path", { class: "nf lo" }, g);
  const lit = mk("path", { class: "nf hi" }, g);
  const wire = ([i, j]) => seg(P(nodes[i].x, nodes[i].y, PT), P(nodes[j].x, nodes[j].y, PT));

  const order = nodes.map((n, k) => ({ n, k })).sort((a, b) => a.n.x + a.n.y - (b.n.x + b.n.y));
  order.forEach(({ n, k }) => {
    n.s = solid(g);
    n.ring = rrect(n.x - NR, n.y - NR, n.x + NR, n.y + NR, NR, 6);
    n.inner = rrect(n.x - NR + 0.8, n.y - NR + 0.8, n.x + NR - 0.8, n.y + NR - 0.8, NR - 0.8, 6);
    n.tw = tween(k === REST ? lift * 0.5 : 0);
    n.drawn = NaN;
  });

  function draw(n, z) {
    if (z === n.drawn) return;
    n.drawn = z;
    put(n.s, prism(P, front, n.ring, n.inner, PT, PT + NH + z));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    nodes.forEach((n) => {
      draw(n, tval(n.tw, now));
      if (!tdone(n.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    const on = a < 0 ? REST : a;
    nodes.forEach((n, k) => {
      const d = a < 0 ? 0 : Math.hypot(n.x - nodes[a].x, n.y - nodes[a].y) / 20;
      const to = a < 0 ? (k === REST ? lift * 0.5 : 0) : k === a ? lift : clamp(lift * (0.3 - 0.1 * d), 0, lift);
      tset(n.tw, to, now, d * 45);
      n.s.sil.classList.toggle("hi", k === on);
    });
    const mine = edges.filter(([i, j]) => i === on || j === on);
    dim.setAttribute("d", edges.filter((e) => !mine.includes(e)).map(wire).join(""));
    lit.setAttribute("d", mine.map(wire).join(""));
    read.textContent = a < 0 ? "rest" : `node ${nodes[a].l + 1}·${nodes.filter((n) => n.l === nodes[a].l).indexOf(nodes[a]) + 1}`;
    B.wake();
  }

  function pick([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, PT);
    let best = -1, dist = Math.abs(x) > PX + 2 || Math.abs(y) > PY + 2 ? 0 : Infinity;
    nodes.forEach((n, k) => {
      const d = Math.hypot(n.x - x, n.y - y);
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
  name: "neural",
  means: "A small neural network on a plate: point at a node and it rises, its wires to the next layers lit.",
  rules: [1, 2, 4, 5],
  range: [8, 14, 20],
  tour: [[150, 120], [250, 170], [200, 200], null],
  mount,
});
}
