// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, clamp, facing, fit, open, prism, proj, rad, rings, seg, spring, stepS,
  mk, pointer, put, register, disposer, solid,
} = HL;

const H = 80, R = 11, Z0 = 8, PAIRS = 11, REST = 6, K = (2.5 * Math.PI) / H, SR = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let twist = value, chosen = -1, drawn = NaN, lit = -2;
  const phase = spring(rad(20));
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-SR, -SR, 0], [SR, SR, 0], [-SR, SR, 0], [SR, -SR, 0], [0, 0, Z0 + H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const disc = circ(SR, 28), discIn = circ(SR - 1.6, 28);
  put(solid(g), prism(P, front, disc, discIn, 0, 3));
  const post = mk("path", { class: "nf lo" }, g);
  post.setAttribute("d", seg(P(0, 0, 3), P(0, 0, Z0)));
  const back = mk("path", { class: "nf lo" }, g);
  const rungs = mk("path", { class: "nf" }, g);
  const pair = mk("path", { class: "nf hi" }, g);
  const fore = mk("path", { class: "nf sil" }, g);
  const zs = Array.from({ length: PAIRS }, (_, i) => Z0 + 3 + (i * (H - 6)) / (PAIRS - 1));
  const pt = (z, th) => [R * Math.cos(th), R * Math.sin(th), z];

  function draw(ph, a) {
    if (ph === drawn && a === lit) return;
    drawn = ph;
    lit = a;
    let b = "", f = "";
    [0, Math.PI].forEach((off) => {
      let run = [], isFront = null;
      const flush = () => {
        if (run.length < 2) return;
        if (isFront) f += open(run);
        else b += open(run);
      };
      for (let z = Z0; z <= Z0 + H + 0.01; z += 0.75) {
        const q = pt(z, (z - Z0) * K + ph + off);
        const fr = q[0] + q[1] > 0;
        if (fr !== isFront) {
          flush();
          run = run.length ? [run[run.length - 1]] : [];
          isFront = fr;
        }
        run.push(P(...q));
      }
      flush();
    });
    back.setAttribute("d", b);
    fore.setAttribute("d", f);
    let r = "", h = "";
    zs.forEach((z, i) => {
      const th = (z - Z0) * K + ph;
      const s = seg(P(...pt(z, th)), P(...pt(z, th + Math.PI)));
      if (i === a) h += s;
      else r += s;
    });
    rungs.setAttribute("d", r);
    pair.setAttribute("d", h);
  }

  const B = register(stage, (dt) => {
    const moving = stepS(phase, dt);
    draw(phase.x, chosen < 0 ? REST : chosen);
    return moving;
  });
  bag.add(B.unregister);

  function aim(p) {
    if (p === null) {
      chosen = -1;
      phase.t = rad(20);
      read.textContent = "rest";
    } else {
      const [sx, sy] = p;
      let best = 0, dist = Infinity;
      zs.forEach((z, i) => {
        const d = Math.abs(P(0, 0, z)[1] - sy);
        if (d < dist) { dist = d; best = i; }
      });
      chosen = best;
      phase.t = rad(20) + rad(clamp((sx - 120) / 160, -1, 1) * twist);
      read.textContent = `bp ${best + 1}`;
    }
    B.wake();
  }

  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);

  return {
    set: (v) => { twist = v; },
    destroy: bag.dispose,
  };
}

hairline({
  name: "helix",
  means: "A strand of DNA on a stand: move across it and it twists, lighting the base pair at your height.",
  rules: [1, 4, 5, 8],
  range: [60, 120, 180],
  tour: [[150, 210], [260, 150], [220, 100], null],
  mount,
});
}
