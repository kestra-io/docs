// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, ringAt, run, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const BW = 20, BD = 9, BH = 38, HR = 8, HH = 15, IZ = 2, REST = 1;
const ITEMS = [
  { x: -11, w: 6, d: 5, h: 41, r: 1.4 },
  { x: 0, w: 4.6, d: 4.6, h: 46, r: 4.6 },
  { x: 11, w: 6, d: 4.5, h: 39, r: 1.2 },
];

function handle(P, y) {
  const pts = [];
  for (let k = 0; k <= 16; k++) {
    const t = k / 16;
    pts.push(P(-HR * Math.cos(Math.PI * t), y, BH + HH * Math.sin(Math.PI * t)));
  }
  return open(pts);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, chosen = -1;
  const C = Cam(45, 0.5, 3.4);
  fit(C, [[-BW, -BD, 0], [BW, BD, 0], [-BW, BD, 0], [BW, -BD, 0], [0, 0, IZ + 46 + 26], [-11, 0, IZ + 41 + 26]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-BW, -BD, BW, BD, 2, 1);
  put(solid(g), prism(P, front, br, bi, 0, BH));
  mk("path", { class: "nf", d: handle(P, -BD + 1.5) }, g);

  const items = ITEMS.map((it, k) => {
    const s = solid(g);
    const [r, i] = rings(it.x - it.w, -it.d, it.x + it.w, it.d, it.r, 0.9);
    return { ...it, k, s, r, i, tw: tween(k === REST ? lift * 0.5 : 0), drawn: NaN };
  });

  const fr = run(br, front);
  const wall = ringAt(P, fr, 0).concat(ringAt(P, fr, BH).reverse());
  mk("path", { class: "sil", d: poly(wall) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, fr, BH - 3)) }, g);
  mk("path", { class: "nf", d: handle(P, BD - 1.5) }, g);

  function draw(it, z) {
    if (z === it.drawn) return;
    it.drawn = z;
    put(it.s, prism(P, front, it.r, it.i, IZ + z, IZ + z + it.h));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    items.forEach((it) => {
      draw(it, tval(it.tw, now));
      if (!tdone(it.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    const lit = a < 0 ? REST : a;
    items.forEach((it, k) => {
      const d = a < 0 ? 0 : Math.abs(k - a);
      const to = a < 0 ? (k === REST ? lift * 0.5 : 0) : k === a ? lift : clamp(lift * (0.3 - 0.12 * d), 0, lift);
      tset(it.tw, to, now, d * 50);
      it.s.sil.classList.toggle("hi", k === lit);
    });
    read.textContent = a < 0 ? "rest" : `item ${a + 1}`;
    B.wake();
  }

  const xs = items.map((it) => P(it.x, 0, IZ + it.h)[0]);
  const [left] = P(-BW, BD, BH), [right] = P(BW, -BD, BH);
  const top = P(0, 0, IZ + 46 + 26)[1], bottom = P(BW, BD, 0)[1];
  function pick([sx, sy]) {
    let best = -1;
    if (sx > left - 6 && sx < right + 6 && sy > top - 10 && sy < bottom + 6) {
      let dist = Infinity;
      xs.forEach((x, k) => {
        const d = Math.abs(sx - x);
        if (d < dist) { dist = d; best = k; }
      });
    }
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
  name: "bag",
  means: "A shopping bag with three items inside: point at an item and it lifts up out of the bag, its neighbours rising after it.",
  rules: [1, 2, 4, 5],
  range: [10, 18, 26],
  tour: [[150, 130], [250, 150], [200, 110], null],
  mount,
});
}
