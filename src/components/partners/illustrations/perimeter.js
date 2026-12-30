// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, ringAt, tween, tset, tval, tdone,
  mk, pointer, put, register, disposer, solid,
} = HL;

const PX = 38, PY = 20, PT = 3, DR = 8.5, DH = 5, GAP = 1.2, N = 3, REST = 1;
const XS = [-21, 0, 21];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let spread = value, chosen = -1;
  const C = Cam(45, 0.5, 3.1);
  const top = PT + N * (DH + GAP) + (N - 1) * 9;
  fit(C, [[-PX, -PY, 0], [PX, PY, 0], [-PX, PY, 0], [PX, -PY, 0], [0, 0, top], [-21, 0, top], [21, 0, top]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PX, -PY, PX, PY, 6, 1.4);
  put(solid(g), prism(P, front, pr, pi, 0, PT));
  mk("path", { class: "nf dash", d: poly(ringAt(P, rrect(-PX + 4, -PY + 4, PX - 4, PY - 4, 4, 4), PT)) }, g);

  const dbs = XS.map((x, k) => {
    const ring = rrect(x - DR, -DR, x + DR, DR, DR, 14), inner = rrect(x - DR + 1, -DR + 1, x + DR - 1, DR - 1, DR - 1, 14);
    const disks = [];
    for (let l = 0; l < N; l++) disks.push(solid(g));
    return { x, k, ring, inner, disks, tw: tween(k === REST ? spread * 0.5 : 0), drawn: NaN };
  });

  function draw(db, s) {
    if (s === db.drawn) return;
    db.drawn = s;
    db.disks.forEach((d, l) => {
      const z = PT + l * (DH + GAP + s);
      put(d, prism(P, front, db.ring, db.inner, z, z + DH));
    });
  }

  const B = register(stage, (dt, now) => {
    let moving = false;
    dbs.forEach((db) => {
      draw(db, tval(db.tw, now));
      if (!tdone(db.tw, now)) moving = true;
    });
    return moving;
  });
  bag.add(B.unregister);

  function choose(a) {
    chosen = a;
    const now = performance.now();
    const lit = a < 0 ? REST : a;
    dbs.forEach((db, k) => {
      const d = a < 0 ? 0 : Math.abs(k - a);
      const to = a < 0 ? (k === REST ? spread * 0.5 : 0) : k === a ? spread : clamp(spread * (0.3 - 0.12 * d), 0, spread);
      tset(db.tw, to, now, d * 50);
      db.disks.forEach((s) => s.sil.classList.toggle("hi", k === lit));
    });
    read.textContent = a < 0 ? "rest" : `db ${a + 1}`;
    B.wake();
  }

  const xs = dbs.map((db) => P(db.x, 0, PT)[0]);
  const [left] = P(-PX, PY, 0), [right] = P(PX, -PY, 0);
  const ytop = P(0, 0, top)[1] - 10, ybot = P(PX, PY, 0)[1] + 4;
  function pick([sx, sy]) {
    let best = -1;
    if (sx > left && sx < right && sy > ytop && sy < ybot) {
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
    set: (v) => { spread = v; choose(chosen); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "perimeter",
  means: "Three databases inside a fenced perimeter: point at one and its disks spread open, its neighbours opening after it.",
  rules: [1, 2, 4, 5],
  range: [4, 6.5, 9],
  tour: [[140, 150], [260, 170], [200, 150], null],
  mount,
});
}
