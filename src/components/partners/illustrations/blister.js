// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, ringAt, unproj, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const CX = 32, CY = 17, CT = 2, PH = 4, REST = 5;
const XS = [-21, -7, 7, 21], YS = [-7, 7];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value, chosen = -1;
  const C = Cam(45, 0.5, 3.9);
  fit(C, [[-CX, -CY, 0], [CX, CY, 0], [-CX, CY, 0], [CX, -CY, CT + PH + 22]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-CX, -CY, CX, CY, 4, 1.3);
  put(solid(g), prism(P, front, cr, ci, 0, CT));
  const pills = [];
  YS.forEach((y) => XS.forEach((x) => pills.push({ x, y })));
  pills.sort((a, b) => a.x + a.y - (b.x + b.y));
  pills.forEach((p) => {
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(p.x - 6, p.y - 4, p.x + 6, p.y + 4, 4, 4), CT)) }, g);
  });
  pills.forEach((p, i) => {
    p.s = solid(g);
    p.tw = tween(i === REST ? lift * 0.6 : 0);
    p.drawn = NaN;
    [p.ring, p.inner] = rings(p.x - 5, p.y - 3.2, p.x + 5, p.y + 3.2, 3.2, 1);
  });

  function draw(p, z) {
    if (z === p.drawn) return;
    p.drawn = z;
    put(p.s, prism(P, front, p.ring, p.inner, CT + z, CT + z + PH));
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    pills.forEach((p) => {
      draw(p, tval(p.tw, now));
      if (!tdone(p.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    const lit = a < 0 ? REST : a;
    pills.forEach((p, i) => {
      const d = a < 0 ? 0 : Math.hypot(p.x - pills[a].x, p.y - pills[a].y) / 14;
      const to = a < 0 ? (i === REST ? lift * 0.6 : 0) : i === a ? lift : clamp(lift * (0.3 - 0.1 * d), 0, lift);
      tset(p.tw, to, now, d * 40);
      p.s.sil.classList.toggle("hi", i === lit);
    });
    read.textContent = a < 0 ? "rest" : `pill ${a + 1}`;
    B.wake();
  }

  function pick([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, CT + PH);
    let best = -1, dist = 8;
    pills.forEach((p, i) => {
      const d = Math.hypot(p.x - x, (p.y - y) * 1.4);
      if (d < dist) { dist = d; best = i; }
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
  name: "blister",
  means: "A blister card of capsules: point at a pocket and its capsule pops up out of the card.",
  rules: [1, 2, 4, 5],
  range: [10, 16, 22],
  tour: [[150, 170], [250, 200], [220, 150], null],
  mount,
});
}
