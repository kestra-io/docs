// @ts-nocheck
/* eslint-disable */
export default function define(HL, hairline) {
const {
  Cam, clamp, circ, facing, fillet, fit, poly, proj, prism, rings, rrect, seg,
  spring, stepS, mk, pointer, put, register, disposer, solid, reducedMotion,
} = HL;

const PL = 64, PB = 5;
const NC = 10, RC = 22, HC = 16;
const NS = 6, RS = 13.2, HS = 6;
const TH = 2.4, REST = 44, MESH = (RC + RS) / Math.SQRT2;
const DIRS = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
const PIX = [[300, 147], [223, 224], [377, 224], [146, 301], [300, 301], [454, 301]];
const SPIN = 0.9, CYCLE = 8, JOIN = 1, PART = 6.2;

function outline(n, r) {
  const pts = [], hp = Math.PI / n;
  for (let k = 0; k < n; k++) {
    const c = k * 2 * hp;
    for (const [da, rr] of [[-0.6, r - TH], [-0.4, r + TH], [0.4, r + TH], [0.6, r - TH], [1, r - TH]])
      pts.push([rr * Math.cos(c + da * hp), rr * Math.sin(c + da * hp)]);
  }
  return fillet(pts, pts.map(() => 1.6), 2);
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-PL, -PL, -PB], [PL, PL, -PB], [PL, -PL, -PB], [-PL, PL, -PB], [0, 0, HC]], 200, 160);
  const P = proj(C), front = facing(C);
  let clock = 0, over = false;

  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-PL, -PL, PL, PL, 12, 2.2);
  put(solid(g), prism(P, front, pr, pi, -PB, 0));

  const gear = (n, r, h, extra) => {
    const gg = mk("g", {}, g);
    const base = outline(n, r);
    const back = mk("path", {}, gg);
    const slots = base.map(() => ({ f: mk("path", { class: "fo" }, gg), l: mk("path", { class: "nf" }, gg) }));
    const top = mk("path", { class: "sil" }, gg);
    return { gg, base, back, slots, top, h, ...extra(gg) };
  };

  const sats = DIRS.map((d, i) => gear(NS, RS, HS, (gg) => ({
    d, i, rest: 0.35 + i * 0.5, hub: mk("path", { class: "nf lo" }, gg),
  })));
  const hubC = (gg) => ({ pix: mk("path", { class: "dot" }, gg), dot: mk("path", { class: "dot kpink" }, gg) });
  const centre = gear(NC, RC, HC, hubC);
  const order = [sats[0], sats[1], sats[2], centre, sats[3]];
  order.forEach((x) => g.appendChild(x.gg));

  function drawGear(G, cx, cy, ang) {
    const c = Math.cos(ang), s = Math.sin(ang), h = G.h;
    const pts = G.base.map(([u, v]) => [cx + u * c - v * s, cy + u * s + v * c]);
    const lo = pts.map(([u, v]) => P(u, v, 0)), hi = pts.map(([u, v]) => P(u, v, h)), n = pts.length;
    const shown = pts.map((p, i) => {
      const q = pts[(i + 1) % n], du = q[0] - p[0], dv = q[1] - p[1], l = Math.hypot(du, dv) || 1;
      return front({ nu: dv / l, nv: -du / l });
    });
    const walls = [];
    for (let i = 0; i < n; i++) {
      if (!shown[i]) continue;
      const j = (i + 1) % n;
      let line = seg(lo[i], lo[j]);
      if (!shown[(i + n - 1) % n]) line += seg(lo[i], hi[i]);
      if (!shown[j]) line += seg(lo[j], hi[j]);
      walls.push({ depth: pts[i][0] + pts[i][1] + pts[j][0] + pts[j][1], face: poly([lo[i], lo[j], hi[j], hi[i]]), line });
    }
    walls.sort((a, b) => a.depth - b.depth);
    G.slots.forEach((slot, k) => {
      const w = walls[k];
      slot.f.setAttribute("d", w ? w.face : "");
      slot.l.setAttribute("d", w ? w.line : "");
    });
    G.back.setAttribute("d", poly(lo));
    G.top.setAttribute("d", poly(hi));
  }

  function drawMark(G, ang) {
    const sc = 0.045, z = G.h;
    const at = (u, v) => {
      const du = (u - 300) * sc, dv = (v - 300) * sc;
      return [(du + dv) / Math.SQRT2, (dv - du) / Math.SQRT2];
    };
    const hh = 34 * sc;
    G.pix.setAttribute("d", PIX.map(([u, v]) => {
      const [x, y] = at(u, v);
      return poly(rrect(x - hh, y - hh, x + hh, y + hh, hh * 0.45, 3).map((q) => P(q.u, q.v, z)));
    }).join(""));
    const [dx, dy] = at(300, 462);
    G.dot.setAttribute("d", poly(circ(44 * sc, 16).map((q) => P(q.u + dx, q.v + dy, z))));
  }

  const sp = spring(0, { eps: 0.002 });
  let drawn = "", spin = 0;
  const ease = (t) => t * t * (3 - 2 * t);
  function draw() {
    const o = clamp(sp.x, 0, 1);
    const key = `${o.toFixed(4)}:${spin.toFixed(4)}`;
    if (key === drawn) return;
    drawn = key;
    drawGear(centre, 0, 0, spin);
    sats.forEach((S) => {
      const p = ease(clamp((o - S.i * 0.08) / 0.76, 0, 1));
      const dist = REST + (MESH - REST) * p;
      const cx = S.d[0] * dist, cy = S.d[1] * dist;
      const phi = Math.atan2(S.d[1], S.d[0]);
      const meshed = -(RC / RS) * (spin - phi) + phi + Math.PI + Math.PI / NS;
      drawGear(S, cx, cy, S.rest + (meshed - S.rest) * p);
      S.hub.setAttribute("d", poly(circ(3.2, 14).map((q) => P(cx + q.u, cy + q.v, HS))));
    });
  }
  drawMark(centre, 0);

  const B = register(stage, (dt) => {
    if (reducedMotion()) {
      sp.t = 1;
      stepS(sp, dt);
      read.textContent = over ? "1 engine" : "rest";
      draw();
      return false;
    }
    clock = (clock + dt) % CYCLE;
    sp.t = over || (clock >= JOIN && clock < PART) ? 1 : 0;
    stepS(sp, dt);
    if (sp.x > 0.97) spin += dt * SPIN;
    read.textContent = over ? "1 engine" : "rest";
    draw();
    return true;
  });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: () => { over = true; if (clock >= PART) clock = JOIN; B.wake(); },
    leave: () => { over = false; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  B.wake();

  return {
    set: () => {},
    destroy: bag.dispose,
  };
}

hairline({
  name: "gears",
  means: "Four gears lie apart on a tray, then slide in, mesh with the Kestra gear and turn as one, again and again.",
  rules: [2, 3, 5, 7],
  range: [80, 120, 170],
  tour: [[110, 120], [180, 150], [200, 160], null],
  mount,
});
}
