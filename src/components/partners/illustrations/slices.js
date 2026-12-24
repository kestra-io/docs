// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const N = 7, W = 30, D = 22, T = 2, GAP = 6, FIND = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value, chosen = -1;
  const C = Cam(45, 0.5, 2.6);
  const top = (N - 1) * GAP + T;
  fit(C, [[-W, -D, 0], [W + 22, D, 0], [-W, D, top], [W + 22, -D, top]], 200, 166);
  const P = proj(C), front = facing(C);
  const [ring, inner] = rings(-W, -D, W, D, 5, 1.4);
  const g = mk("g", {}, svg);
  const slices = Array.from({ length: N }, (_, i) => {
    const s = solid(g);
    return { s, z: i * GAP, tw: tween(i === FIND ? out * 0.5 : 0), drawn: NaN };
  });
  const finding = mk("path", { class: "dot" }, g);
  slices[FIND].s.g.after(finding);
  const dotRing = circ(2.4, 12);

  function draw(sl, x) {
    if (x === sl.drawn) return;
    sl.drawn = x;
    const moved = ring.map((q) => ({ ...q, u: q.u + x }));
    const movedIn = inner.map((q) => ({ ...q, u: q.u + x }));
    put(sl.s, prism(P, front, moved, movedIn, sl.z, sl.z + T));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    slices.forEach((sl, i) => {
      const x = tval(sl.tw, now);
      draw(sl, x);
      if (i === FIND) finding.setAttribute("d", poly(dotRing.map((q) => P(W + x * 0.55 + q.u, 4 + q.v, sl.z + T))));
      if (!tdone(sl.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    slices.forEach((sl, i) => {
      const to = a < 0 ? (i === FIND ? out * 0.5 : 0) : i === a ? out : clamp(out * (0.3 - 0.12 * Math.abs(i - a)), 0, out);
      tset(sl.tw, to, now, a < 0 ? 0 : Math.abs(i - a) * 40);
      sl.s.sil.classList.toggle("hi", i === a);
    });
    finding.setAttribute("class", a < 0 ? "dot" : "dot m");
    read.textContent = a < 0 ? "rest" : `slice ${a + 1}`;
    B.wake();
  }

  function pick([, y]) {
    let best = -1, dist = 18;
    slices.forEach((sl, i) => {
      const d = Math.abs(P(0, 0, sl.z + T)[1] - y);
      if (d < dist) { dist = d; best = i; }
    });
    if (best !== chosen) choose(best);
  }

  bag.add(pointer(stage, { move: pick, leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  choose(-1);

  return {
    set: (v) => { out = v; choose(chosen); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "slices",
  means: "A scan volume as a stack of slices: point at a height and that slice slides out of the stack.",
  rules: [1, 2, 4, 5],
  range: [10, 16, 22],
  tour: [[200, 230], [200, 160], [200, 110], null],
  mount,
});
}
