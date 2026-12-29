// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, open, ringAt, run,
  spring, stepS, mk, pointer, put, register, disposer, solid,
} = HL;

const DW = 44, DH = 58, DT = 1.6, SX = 14, SY = 22, SB = 13, SBH = 8, NR = 4, NH = 12, KR = 9, KH = 7, LIFT = 30;
const PIX = [[300, 147], [223, 224], [377, 224], [146, 301], [300, 301], [454, 301]];
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function logo(P, s, z) {
  const w = (u, v) => { const du = (u - 300) * s, dv = (v - 300) * s; return [SX + (du + dv) / Math.SQRT2, SY + (dv - du) / Math.SQRT2]; };
  const h = 34 * s, [dx, dy] = w(300, 462);
  const pix = PIX.map(([u, v]) => { const [x, y] = w(u, v); return poly(rrect(x - h, y - h, x + h, y + h, h * 0.45, 3).map((q) => P(q.u, q.v, z))); }).join("");
  return { pix, dot: poly(circ(44 * s, 16).map((q) => P(q.u + dx, q.v + dy, z))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let R = value, over = null;

  const C = Cam(45, 0.5, 2.3);
  const top = LIFT + DT + SBH + NH + KH;
  fit(C, [[-DW, -DH, 0], [DW, DH, 0], [DW, -DH, 0], [-DW, DH, 0], [SX - SB, SY - SB, top], [SX + SB, SY + SB, top]], 200, 160);
  const P = proj(C), front = facing(C);

  const g = mk("g", {}, svg);
  const [dr, di] = rings(-DW, -DH, DW, DH, 3, 1);
  const sheet = solid(g);
  put(sheet, prism(P, front, dr, di, 0, DT));
  const lines = [];
  for (let k = 0; k < 6; k++) {
    const x = -DW + 10 + k * 8, y1 = k === 0 ? -DH + 40 : DH - 10;
    lines.push(seg(P(x, -DH + 10, DT), P(x, k < 2 ? y1 : -4, DT)));
  }
  mk("path", { d: lines.join(""), class: "nf lo" }, g);
  const seal = mk("path", { d: poly(ringAt(P, at(circ(SB - 3, 32), SX, SY), DT)) + poly(ringAt(P, at(circ(SB - 6, 32), SX, SY), DT)), class: "nf lo" }, g);
  const guideD = poly(ringAt(P, at(rrect(-SB, -SB, SB, SB, 4, 4), SX, SY), DT));
  const guide = mk("path", { d: guideD, class: "nf dash" }, g);

  const [br, bi] = rings(SX - SB, SY - SB, SX + SB, SY + SB, 4, 1.2);
  const nr = at(circ(NR, 24), SX, SY), ni = at(circ(NR - 0.8, 24), SX, SY);
  const kr = at(circ(KR, 32), SX, SY), ki = at(circ(KR - 1.4, 32), SX, SY);
  const base = solid(g), die = mk("path", { class: "nf lo" }, base.g), neck = solid(g), knob = solid(g);
  const pixEl = mk("path", { class: "dot" }, g), dotEl = mk("path", { class: "dot kpink" }, g);

  const sp = spring(0, { eps: 0.002 });
  let drawn = NaN;
  function draw() {
    const o = clamp(sp.x, 0, 1);
    if (o === drawn) return;
    drawn = o;
    const z = DT + LIFT * (1 - o);
    put(base, prism(P, front, br, bi, z, z + SBH));
    die.setAttribute("d", open(ringAt(P, run(br, front), z + 2.2)));
    put(neck, prism(P, front, nr, ni, z + SBH, z + SBH + NH));
    put(knob, prism(P, front, kr, ki, z + SBH + NH, z + SBH + NH + KH));
    const lg = logo(P, 0.034, z + SBH + NH + KH);
    pixEl.setAttribute("d", lg.pix);
    dotEl.setAttribute("d", lg.dot);
    const down = o > 0.92;
    sheet.sil.classList.toggle("hi", down);
    pixEl.setAttribute("class", down ? "dot m" : "dot");
    seal.setAttribute("class", down ? "nf" : "nf lo");
    guide.setAttribute("d", o > 0.6 ? "" : guideD);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const aim = P(SX, SY, DT + LIFT / 2);
  function retarget() {
    if (!over) { sp.t = 0; read.textContent = "rest"; B.wake(); return; }
    const d = Math.hypot(over[0] - aim[0], over[1] - aim[1]);
    sp.t = clamp((R - d) / (R * 0.6), 0, 1);
    read.textContent = sp.t > 0.92 ? "sealed" : sp.t > 0.05 ? "pressing" : "open";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => { over = p; retarget(); }, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  draw();

  return { set: (v) => { R = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "stamp",
  means: "A document under a seal stamp marked with Kestra: bring the pointer near and the stamp presses down to seal it.",
  rules: [1, 3, 4, 5],
  range: [70, 110, 160],
  tour: [[320, 80], [260, 140], [230, 150], null],
  mount,
});
}
