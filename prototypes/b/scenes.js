// The world: sky, rain, Tia, and two stages (the hill and the towers).
(function () {
  const cv = document.getElementById("world"), c = cv.getContext("2d");
  const RM = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const speed = Math.max(1, +new URLSearchParams(location.search).get("speed") || 1); // for testing
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const W = { t: 0, w: 0, h: 0, dpr: 1, clear: 0, clearT: 0, shake: 0, wind: 0, windT: 0, panelH: 200, topH: 160, L: {}, RM,
    mum: { look: [0, 0], lid: .55, lidT: .55, mouth: 0, mouthT: 0, poke: 0, blink: 3 }, aim: null };
  let bgS, bgC, clouds = [], rain = [], parts = [], bolts = [], waits = [], skip = false, cine = false, scene = null, glow = 0;

  // ---------- time ----------
  W.sleep = ms => new Promise(r => waits.push({ at: W.t + ms / 1000, r }));
  W.cinema = on => { cine = on; skip = false; };
  W.skip = () => { if (cine) skip = true; };
  W.run = (sec, fn) => new Promise(r => { const t0 = W.t; const f = () => { const k = clamp((W.t - t0) / sec, 0, 1); fn(k); if (k >= 1) { ticks.delete(f); r(); } }; ticks.add(f); });
  const ticks = new Set();

  // ---------- layout ----------
  W.layout = () => {
    W.w = innerWidth; W.h = innerHeight; W.dpr = Math.min(2, devicePixelRatio || 1);
    const pw = Math.round(W.w * W.dpr), ph = Math.round(W.h * W.dpr);
    const hy = Math.round(clamp(W.h * .4, 210, 380));
    if (cv.width !== pw || cv.height !== ph || !bgS) {
      cv.width = pw; cv.height = ph;
      bgS = Art.backdrop(W.w, W.h, hy, "storm"); bgC = Art.backdrop(W.w, W.h, hy, "clear");
      const n = Math.ceil(W.w / 230) + 1;
      clouds = Array.from({ length: n }, (_, i) => ({ x: i * 230 - 60, y: rnd(-46, -14), v: rnd(3, 7), img: Art.cloud(300, 130, 11 + i * 7, "#3a516c", "#1b2b47") }));
      rain = Array.from({ length: RM ? 0 : Math.round(clamp(W.w / 6, 60, 130)) }, () => ({ x: Math.random(), y: Math.random(), z: rnd(.5, 1) }));
    }
    const sw = Math.min(W.w, 640), x0 = (W.w - sw) / 2, ms0 = clamp(W.h / 844, .62, 1) * (sw > 500 ? 1.12 : .86);
    const small = W.compact && sw <= 500, ms = small ? ms0 * .7 : ms0; // she sits further back while you repair
    const bw = sw > 500 ? Math.min(W.w - 60, 860) : sw - 24, my = hy + 128 * ms0 / .86 * .5 - (small ? ms0 * .3 * 212 : 0);
    W.L = { hy, sw, x0, ms, mx: x0 + sw - 100 * ms - (sw > 500 ? 30 : 6), my, board: { x: (W.w - bw) / 2, y: my + 8, w: bw, h: Math.max(80, W.h - W.panelH - my - 16) } };
    if (scene) scene.layout();
  };

  // ---------- effects ----------
  W.poof = (x, y, n, col, v) => { if (RM) return; for (let i = 0; i < n; i++) parts.push({ x, y, vx: rnd(-1, 1) * (v || 60), vy: rnd(-1, .3) * (v || 60), r: rnd(2, 6), l: rnd(.35, .8), t: 0, col: col || "#fff3d6" }); if (parts.length > 420) parts.splice(0, parts.length - 420); };
  let lastBolt = 0;
  // Bolts are thin lines and never light up the whole screen (photosensitivity).
  W.bolt = (x, y) => {
    if (RM || W.t - lastBolt < .1) return; lastBolt = W.t;
    let px = clamp(x + rnd(-90, 90), 20, W.w - 20), py = 44; const pts = [[px, py]], n = 8;
    for (let i = 1; i <= n; i++) pts.push([px + (x - px) * i / n + (i < n ? rnd(-15, 15) : 0), py + (y - py) * i / n]);
    bolts.push({ pts, t: 0 }); glow = Math.min(1, glow + .25);
  };
  W.quake = n => { if (!RM) W.shake = Math.max(W.shake, n); };

  // ---------- actors ----------
  class Actor {
    constructor(kind, x, y) { this.kind = kind; this.x = this.tx = x; this.y = this.ty = y; this.s = 0; this.ts = 30; this.a = 1; this.rot = 0; this.hop = Math.random() * 9; this.v = Math.floor(Math.random() * 4); this.wait = 0; this.r = 9; }
    step(dt) {
      if (this.wait > 0) { this.wait -= dt; return; }
      if (this.fly) return;
      const k = RM ? 1 : 1 - Math.exp(-dt * this.r); this.x += (this.tx - this.x) * k; this.y += (this.ty - this.y) * k; this.s += (this.ts - this.s) * (RM ? 1 : 1 - Math.exp(-dt * 11));
    }
    draw() {
      if (this.wait > 0 || this.s < .5) return;
      let y = this.y, rot = this.rot; const far = Math.abs(this.tx - this.x) + Math.abs(this.ty - this.y);
      if (this.pup && !RM) {
        if (far > 5) { y -= Math.abs(Math.sin(W.t * 17 + this.hop)) * this.s * .28; rot += Math.sin(W.t * 17 + this.hop) * .16; }
        else if (this.jump > 0) y -= Math.sin(this.jump * Math.PI) * this.s * .7;
        else if (this.kind === "howl") rot += Math.sin(W.t * 5 + this.hop) * .07;
      }
      if (this.loose && !RM) { y += Math.sin(W.t * 13 + this.hop) * 3; rot += Math.sin(W.t * 11 + this.hop) * .25; }
      c.save(); c.translate(this.x, y); if (rot) c.rotate(rot); c.globalAlpha = this.a;
      if (this.pup || this.ground) Art.ell(c, 0, this.s * .44, this.s * .36, this.s * .09, "#0a122455");
      c.drawImage(Art.sprite(this.kind, this.pup ? this.v : 0), -this.s / 2, -this.s / 2, this.s, this.s);
      if (this.loose) { c.globalAlpha = .9; c.strokeStyle = "#ff7352"; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, this.s * .5, 0, TAU); c.stroke(); }
      c.restore();
    }
  }
  const nice = n => { let k = 1; for (const m of [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000]) { k = m; if (n / m <= 260) break; } return k; };
  // Rows of groups that fill a box with cells as large as possible.
  function pack(groups, R, max) {
    const gs = groups.filter(g => g > 0); let s = max || (W.w > 760 ? 72 : 58);
    for (; s > 5; s -= 1) { const cols = Math.floor(R.w / s), rows = gs.reduce((q, g) => q + Math.ceil(g / cols), 0); if (rows * s * .84 + (gs.length - 1) * s * .28 + s * .3 <= R.h) break; }
    const cols = Math.max(1, Math.floor(R.w / s)), rows = gs.reduce((q, g) => q + Math.ceil(g / cols), 0), tall = rows * s * .84 + (gs.length - 1) * s * .28;
    const out = []; let y = R.y + (R.h - tall) / 2 + s * .42;
    groups.forEach(g => { for (let i = 0; i < g; i += cols) { const n = Math.min(cols, g - i); for (let j = 0; j < n; j++) out.push([R.x + R.w / 2 + (j - (n - 1) / 2) * s, y]); y += s * .84; } if (g) y += s * .28; });
    return { s, out };
  }

  // Shared: a grid of actors per fact, kept in step with a number.
  class Crowd {
    constructor(kinds) { this.kinds = kinds; this.l = kinds.map(() => []); this.k = 1; this.gone = []; }
    set(i, n, spawn) {
      const l = this.l[i];
      while (l.length > n) { const a = l.pop(); a.ts = 0; a.ty -= 14; this.gone.push(a); if (n < 80) W.poof(a.x, a.y, 2, "#cfd9e4", 30); }
      while (l.length < n) { const a = new Actor(this.kinds[i], 0, 0); if (this.kinds[i] === "pup" || this.kinds[i] === "belt") a.pup = true; if (this.kinds[i] === "plane") a.ground = true; spawn(a, l.length); l.push(a); }
    }
    all() { return this.l.flat(); }
    step(dt) { this.gone = this.gone.filter(a => { a.step(dt); return a.s > 1; }); this.all().forEach(a => { a.step(dt); if (a.jump > 0) a.jump -= dt * 2.4; }); }
    draw() { this.gone.forEach(a => a.draw()); this.l.forEach(l => l.forEach(a => a.draw())); }
  }
  const fromMum = (a, spread) => { a.x = W.L.mx - 40 + rnd(-20, 20); a.y = W.L.my - 10; a.wait = spread || 0; };
  function label(txt, x, y, al, col) { c.font = "800 15px Figtree,sans-serif"; c.textAlign = al || "center"; c.lineWidth = 4; c.strokeStyle = "#0f1a30cc"; c.strokeText(txt, x, y); c.fillStyle = col || "#fff3d6"; c.fillText(txt, x, y); }

  // ---------- stage 1: the hill ----------
  class Hill {
    constructor() { this.cr = new Crowd(["spark", "pup", "plane"]); this.mode = "solo"; this.v = [0, 0, 0]; this.i = 0; }
    solo(i, n) { this.mode = "solo"; this.i = i; const v = [0, 0, 0]; v[i] = n; this.v = v; this.sync(); }
    sum(v, ok) { const first = this.mode !== "sum"; this.mode = "sum"; this.v = v.slice(); this.ok = ok; this.sync(first); }
    clear() { this.solo(0, 0); }
    sync(slow) {
      const v = this.v, cr = this.cr, k = cr.k = nice(this.mode === "sum" ? Math.max(v[0], v[1] + v[2]) : v[this.i]);
      const n = v.map(q => q ? Math.max(1, Math.round(q / k)) : 0); if (this.mode === "sum" && v[0] === v[1] + v[2]) n[0] = n[1] + n[2];
      const R = W.L.board, step = slow ? .012 : 0;
      cr.set(0, n[0], (a, i) => { a.x = a.tx = rnd(R.x, R.x + R.w); a.y = 40; a.r = 14; a.wait = i * step; a.bolt = true; });
      cr.set(1, n[1], (a, i) => { fromMum(a, i * step); a.r = 6; });
      cr.set(2, n[2], (a, i) => { a.x = R.x + R.w + 40; a.y = R.y + R.h * .4; a.r = 6; a.wait = i * step; });
      this.layout();
    }
    layout() {
      const cr = this.cr, [S, P, C] = cr.l, B = W.L.board, R = cr.k > 1 ? { ...B, h: B.h - 20 } : B;
      if (this.mode === "solo") {
        const l = cr.l[this.i], g = pack([l.length], R); l.forEach((a, i) => { a.tx = g.out[i][0]; a.ty = g.out[i][1]; a.ts = g.s * .96; a.loose = false; if (a.pup) a.kind = "pup"; if (a.ground) a.kind = "plane"; });
      } else {
        const b = P.length, d = C.length, loose = Math.max(0, S.length - b - d), g = pack([b, d, loose], R), s = g.s;
        P.forEach((a, i) => { [a.tx, a.ty] = g.out[i]; a.ts = s * .96; a.kind = i < S.length ? "glad" : "howl"; });
        C.forEach((a, i) => { [a.tx, a.ty] = g.out[b + i]; a.ts = s * .94; a.kind = b + i < S.length ? "plane" : "dark"; });
        S.forEach((a, i) => { const q = g.out[i]; if (!q) return; a.loose = i >= b + d; a.tx = q[0] + (a.loose ? 0 : s * (i < b ? .3 : 0)); a.ty = q[1] + (a.loose ? 0 : s * (i < b ? .2 : .36)); a.ts = a.loose ? s * .9 : s * (i < b ? .46 : .4); });
      }
      if (S[0]) S.forEach(a => { if (a.bolt) { a.bolt = false; if (!a.wait) W.bolt(a.tx, a.ty); a.x = a.tx; a.y = a.ty; a.s = 1; } });
    }
    step(dt) { this.cr.step(dt); }
    draw() { this.cr.draw(); if (this.cr.k > 1) label("each one stands for " + this.cr.k, W.L.board.x + W.L.board.w / 2, W.L.board.y + W.L.board.h + 6); }
    tap(x, y) { let hit = null; this.cr.l[1].forEach(a => { if (Math.hypot(a.x - x, a.y - y) < Math.max(20, a.s * .5)) hit = a; }); if (hit) { hit.jump = 1; return true; } }

    async finale(io) {
      const [A, B, C] = io.truth, cr = this.cr; this.clear(); this.mode = "finale"; cr.l = [[], [], []]; cr.k = 1;
      const R = W.L.board, g = pack([B, C], R), [S, P, J] = cr.l;
      // 1. the storm
      await io.count(0, A, 2.8, n => { while (S.length < n) { const i = S.length, q = g.out[(i * 17) % A], a = new Actor("spark", q[0], q[1]); a.cell = (i * 17) % A; a.ts = g.s * .8; S.push(a); W.bolt(a.x, a.y); } });
      S.sort((a, b) => a.cell - b.cell); await W.sleep(550);
      // 2. the puppies: each one eats a flash
      await io.count(1, B, 3.2, n => { while (P.length < n) { const i = P.length, q = g.out[i], a = new Actor("pup", 0, 0); a.pup = true; a.v = i % 4; a.x = i % 3 ? (i % 2 ? -30 : W.w + 30) : W.L.mx; a.y = i % 3 ? q[1] + 40 : W.L.my; a.r = 7; [a.tx, a.ty] = q; a.ts = g.s * .96; P.push(a); W.sleep(330).then(() => { a.kind = "glad"; a.jump = 1; const s = S[i]; if (s) { s.ts = 0; W.poof(a.tx, a.ty, 5, "#ffd93b", 70); } }); } });
      await W.sleep(650);
      // 3. what is left over
      await io.count(2, C, 1.8, n => { while (J.length < n) { const i = J.length, q = g.out[B + i], a = new Actor("plane", q[0], q[1] + 60); a.ground = true; a.r = 7; [a.tx, a.ty] = q; a.ts = g.s * .98; J.push(a); const s = S[B + i]; if (s) { s.tx = q[0]; s.ty = q[1] + g.s * .36; s.ts = g.s * .42; } } });
      await W.sleep(500);
      // 4. take-off
      io.launch(); W.windT = 1; W.clearT = 1; const y0 = J.map(a => a.ty), x0 = J.map(a => a.tx), cx = W.w / 2;
      S.forEach(a => a.ts = 0);
      await W.run(RM ? 2 : 4.4, k => {
        const t = k * 4.4; W.quake(t < 3 ? 5 : 2);
        J.forEach((a, i) => { a.fly = true; a.ground = false; const u = Math.max(0, t - .9 - i * .055), d = 40 * u + 230 * u * u; a.y = y0[i] - d; a.x = x0[i] + (x0[i] - cx) * Math.min(.5, u * .18) + (t < .9 ? rnd(-1.5, 1.5) * !RM : 0); a.s = g.s * (1 + Math.min(1.1, u * .7)); a.burn = 1;
          if (!RM && a.y > -80 && Math.random() < .5) parts.push({ x: a.x + rnd(-4, 4), y: a.y + a.s * .5, vx: rnd(-14, 14), vy: rnd(40, 120), r: rnd(4, 9), l: rnd(.4, .9), t: 0, col: Math.random() < .3 ? "#ffd93b" : Math.random() < .5 ? "#ffad5c" : "#fff3d6" }); });
        if (parts.length > 420) parts.splice(0, parts.length - 420);
        if (t > .9) P.forEach((a, i) => { if (!(a.jump > 0) && Math.random() < .02) a.jump = 1; });
      });
      W.windT = 0; J.length = 0;
    }
  }

  // ---------- stage 2: the towers (one length against equal pieces) ----------
  class Towers {
    constructor() { this.cr = new Crowd(["belt"]); this.mode = "solo"; this.i = 0; this.v = [0, 0, 0]; this.sv = [0, 0, 0]; this.sc = 1; this.up = 0; }
    solo(i, n) { if (this.mode !== "solo" || this.i !== i) { this.sv = [0, 0, 0]; this.sc = 0; } this.mode = "solo"; this.i = i; this.v = [0, 0, 0]; this.v[i] = n; const m = i ? 0 : n, k = this.cr.k = nice(m); this.cr.set(0, m ? Math.max(1, Math.round(m / k)) : 0, a => { fromMum(a); a.r = 6; }); this.layout(); }
    sum(v, ok) { if (this.mode !== "sum") { this.cr.set(0, 0); this.sv = [v[0], 0, 0]; } this.mode = "sum"; this.v = v.slice(); this.ok = ok; }
    clear() { this.solo(0, 0); this.up = 0; }
    layout() { const l = this.cr.l[0], g = pack([l.length], W.L.board, 74); l.forEach((a, i) => { [a.tx, a.ty] = g.out[i]; a.ts = g.s * .96; }); }
    step(dt) { this.cr.step(dt); this.q = 1 - Math.exp(-dt * 9); const k = RM ? 1 : 1 - Math.exp(-dt * 10); this.v.forEach((q, i) => { this.sv[i] += (q - this.sv[i]) * k; if (Math.abs(q - this.sv[i]) < .02) this.sv[i] = q; }); }
    ease(t) { if (!this.sc || RM) this.sc = t; else this.sc += (t - this.sc) * this.q; return this.sc; }
    draw() {
      const L = W.L, [a, b, h] = this.sv;
      this.cr.draw(); if (this.cr.k > 1) label("each one stands for " + this.cr.k, L.board.x + L.board.w / 2, L.board.y + L.board.h + 6);
      if (this.mode === "solo" && this.i === 1 && b > 0) this.flight(b);
      if (this.mode === "solo" && this.i === 2 && h > 0) {
        const B = L.board, sc = this.ease((B.h - 6) / Math.max(24, h * 1.1)), x = B.x + B.w * .5, y = B.y + B.h; this.ruler(x - 54, y, sc, h); Art.rocket(c, x, y, h * sc);
        c.drawImage(Art.sprite("pup", 0), x + 26, y - 24, 26, 26);
      }
      if (this.mode === "sum") this.towers(this.v[0], a, b, h);
    }
    ruler(x, y, sc, top) { const st = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find(s => s * sc > 34) || 1e5; c.strokeStyle = "#fff3d6"; c.lineWidth = 2; for (let m = 0; m <= top; m += st) { c.beginPath(); c.moveTo(x, y - m * sc); c.lineTo(x + 14, y - m * sc); c.stroke(); label(Netto.fmt(m) + (m ? "" : " m"), x - 6, y - m * sc + 5, "right"); } }
    flight(b) {
      const B = W.L.board, x0 = B.x + 14, w = B.w - 70, sc = this.ease(w / Math.max(12, b * 1.12)), y = B.y + B.h * .62, x = x0 + b * sc;
      c.fillStyle = "#d8b27e"; c.fillRect(0, y + 20, W.w, 7);
      const st = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000].find(s => s * sc > 50) || 1e5;
      for (let m = 0; m <= b; m += st) { c.fillStyle = "#fff3d6"; c.fillRect(x0 + m * sc - 1, y + 20, 3, 16); label(Netto.fmt(m) + (m ? "" : " m"), x0 + m * sc, y + 54); }
      c.setLineDash([7, 7]); c.strokeStyle = "#ffd93b"; c.lineWidth = 3; c.beginPath(); c.moveTo(x0, y + 12); c.quadraticCurveTo(x0 + 20, y - 20, Math.max(x0 + 24, x - 20), y - 20); c.stroke(); c.setLineDash([]);
      const s = 92; c.save(); c.translate(x, y - 26 + (RM ? 0 : Math.sin(W.t * 6) * 4)); c.scale(-1, 1); c.drawImage(Art.sprite("flyer"), -s / 2, -s / 2, s, s); c.restore();
    }
    towers(n, a, b, h) {
      const L = W.L, y = W.h - W.panelH - 22, top = W.topH + 34, H = y - top, right = L.mx - 86 * L.ms, x1 = L.x0 + 24, w = right - x1, xr = x1 + w * .26, xs = x1 + w * .72, sum = a * b;
      const sc = this.ease(H / Math.max(this.v[0] * this.v[1], this.v[2], 1)), hr = h * sc, hs = sum * sc, tw = clamp(w * .3, 40, 74), up = this.up;
      Art.ell(c, xr, y, 46, 7, "#0a122466"); Art.ell(c, xs, y, tw * .72, 7, "#0a122466");
      if (!this.ok && !this.show) { const lo = Math.min(hr, hs), hi = Math.max(hr, hs), xg = hr < hs ? xr : xs; if (hi - lo > 2) { c.save(); c.beginPath(); c.rect(xg - tw / 2, y - hi, tw, hi - lo); c.clip(); c.strokeStyle = "#ff7352"; c.lineWidth = 4; for (let q = -tw; q < hi - lo + tw; q += 13) { c.beginPath(); c.moveTo(xg - tw / 2, y - hi + q + tw); c.lineTo(xg + tw / 2, y - hi + q); c.stroke(); } c.restore(); c.strokeRect(xg - tw / 2, y - hi, tw, hi - lo); } }
      // the stacked flights
      const seg = b * sc, full = Math.min(Math.ceil(a - .001), 400);
      for (let i = 0; i < full; i++) {
        const part = Math.min(1, a - i), y1 = y - i * seg; if (seg < 3 && i % Math.ceil(3 / Math.max(seg, .02))) { c.fillStyle = "#c98f5d"; c.fillRect(xs - tw / 2, y1 - seg * part, tw, seg * part + .5); continue; }
        c.fillStyle = i % 2 ? "#d99b52" : "#ffd98a"; c.fillRect(xs - tw / 2, y1 - seg * part, tw, seg * part + .5);
        if (seg > 30) { c.setLineDash([5, 6]); c.strokeStyle = "#0f1a3090"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(xs, y1 - 4); c.lineTo(xs, y1 - seg * part + 4); c.stroke(); c.setLineDash([]); const s = Math.min(seg * .9, tw * .92, 62); if (part > .3) c.drawImage(Art.sprite("flyer"), xs - s / 2, y1 - seg * part + 2, s, s); }
      }
      if (h > 0) Art.rocket(c, xr, y - up, hr);
      if (this.ok || (this.show && Math.abs(hr - hs) < 2 && hr > 5)) { c.strokeStyle = "#ffd93b"; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.moveTo(xr - 26, y - hs); c.lineTo(xs + tw / 2 + 10, y - hs); c.stroke(); c.setLineDash([]); }
      this.rx = xr; this.ry = y - up;
    }
    tap(x, y) { let hit = null; this.cr.l[0].forEach(a => { if (Math.hypot(a.x - x, a.y - y) < Math.max(20, a.s * .5)) hit = a; }); if (hit) { hit.jump = 1; return true; } }
    async finale(io) {
      const [A, B, C] = io.truth; this.clear(); this.up = 0;
      await io.count(0, A, 1.8, n => { this.solo(0, n); }); this.cr.l[0].forEach(a => { a.kind = "beltglad"; a.jump = 1; }); await W.sleep(650);
      this.cr.set(0, 0); this.mode = "sum"; this.show = true; this.ok = false; this.sv = [0, B, 0]; this.v = [0, B, 0]; this.sc = 0;
      const H = W.h - W.panelH - 22 - W.topH - 34, sc = H / C; this.ease = () => sc;
      await io.count(1, B, 2.4, n => { this.sv[0] = this.v[0] = n / B; }); await W.sleep(300);
      for (let i = 2; i <= A; i++) { await W.run(.55, k => { this.sv[0] = this.v[0] = i - 1 + k; }); io.beat(i); await W.sleep(150); }
      await W.sleep(250);
      await io.count(2, C, 3, n => { this.sv[2] = this.v[2] = n; }); await W.sleep(700);
      io.launch(); W.windT = 1; W.clearT = 1;
      await W.run(RM ? 2 : 4.8, k => {
        const t = k * 4.8, u = Math.max(0, t - 1.3); W.quake(t < 3.6 ? 6 : 2); this.up = 14 * u + 95 * u * u;
        if (!RM) for (let i = 0; i < 4; i++) parts.push({ x: this.rx + rnd(-9, 9), y: Math.min(this.ry, W.h), vx: rnd(-1, 1) * (u ? 40 : 170), vy: rnd(20, 120), r: rnd(6, 15), l: rnd(.5, 1.1), t: 0, col: ["#ffd93b", "#ffad5c", "#fff3d6", "#cfd9e4"][i] });
        if (parts.length > 420) parts.splice(0, parts.length - 420);
      });
      W.windT = 0; delete this.ease; this.v[2] = this.sv[2] = 0;
    }
  }

  // ---------- frame ----------
  W.use = name => { scene = new (name === "hill" ? Hill : Towers)(); W.scene = scene; parts = []; W.layout(); };
  let last = 0;
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.1, (now - last) / 1000 || 0) * speed * (skip ? 7 : 1); last = now; W.t += dt;
    const due = waits.filter(q => q.at <= W.t); if (due.length) { waits = waits.filter(q => q.at > W.t); due.forEach(q => q.r()); }
    [...ticks].forEach(f => f());
    const L = W.L, m = W.mum, e = 1 - Math.exp(-dt * 7);
    W.clear += (W.clearT - W.clear) * (1 - Math.exp(-dt * 1.3)); W.wind += (W.windT - W.wind) * (1 - Math.exp(-dt * 3)); W.shake *= Math.exp(-dt * 6); glow *= Math.exp(-dt * 2.2);
    m.blink -= dt; if (m.blink < -.13) m.blink = rnd(2.2, 5.5);
    m.lid += ((m.blink < 0 ? 0 : m.lidT) - m.lid) * Math.min(1, dt * 22); m.mouth += (m.mouthT - m.mouth) * Math.min(1, dt * 14); m.poke = Math.max(0, m.poke - dt * 1.2);
    const aim = W.aim || [W.w / 2, L.board.y + L.board.h / 2], dx = clamp((aim[0] - L.mx) / 160, -1, 1), dy = clamp((aim[1] - (L.my - 160 * L.ms)) / 200, -1, 1); m.look[0] += (dx - m.look[0]) * e; m.look[1] += (dy - m.look[1]) * e;
    scene && scene.step(dt);

    c.setTransform(W.dpr, 0, 0, W.dpr, 0, 0);
    if (W.shake > .3) c.translate(rnd(-1, 1) * W.shake, rnd(-1, 1) * W.shake);
    if (W.clear < .99) c.drawImage(bgS, 0, 0, W.w, W.h);
    if (W.clear > .01) { c.globalAlpha = Math.min(1, W.clear); c.drawImage(bgC, 0, 0, W.w, W.h); c.globalAlpha = 1; }
    if (glow > .02) { const g = c.createLinearGradient(0, 0, 0, L.hy); g.addColorStop(0, "#9fc3e8"); g.addColorStop(1, "#9fc3e800"); c.globalAlpha = glow * .16; c.fillStyle = g; c.fillRect(0, 0, W.w, L.hy); c.globalAlpha = 1; }
    if (W.clear < .97) { c.globalAlpha = 1 - W.clear; const span = clouds.length * 230; clouds.forEach(q => { if (!RM) q.x += q.v * dt; if (q.x > W.w + 40) q.x -= span + 60; c.drawImage(q.img, q.x, q.y - W.clear * 90); }); c.globalAlpha = 1; }
    bolts = bolts.filter(b => (b.t += dt) < .32);
    bolts.forEach(b => { c.globalAlpha = 1 - b.t / .32; c.lineJoin = "round"; for (const [w, col] of [[8, "#ffd93b44"], [2.6, "#fff6c9"]]) { c.lineWidth = w; c.strokeStyle = col; c.beginPath(); b.pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.stroke(); } });
    c.globalAlpha = 1;
    const at = m.at || (m.at = [L.mx, L.my, L.ms]), q = RM ? 1 : e; at[0] += (L.mx - at[0]) * q; at[1] += (L.my - at[1]) * q; at[2] += (L.ms - at[2]) * q;
    c.save(); c.translate(at[0], at[1]); c.scale(at[2], at[2]); Art.mum(c, W.t, { look: m.look, lid: m.lid, mouth: m.mouth, wind: RM ? 0 : W.wind, poke: RM ? 0 : m.poke }); c.restore();
    scene && scene.draw();
    parts = parts.filter(p => (p.t += dt) < p.l);
    parts.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; c.globalAlpha = (1 - p.t / p.l) * .85; Art.ell(c, p.x, p.y, p.r * (1 + p.t), p.r * (1 + p.t), p.col); }); c.globalAlpha = 1;
    if (rain.length && W.clear < .8) { c.strokeStyle = "#cfe3ef"; c.globalAlpha = .3 * (1 - W.clear / .8); c.lineWidth = 1.3; c.beginPath(); rain.forEach(r => { r.y += dt * 1.15 * r.z; if (r.y > 1) { r.y = -.05; r.x = Math.random() * 1.1; } const x = r.x * W.w - r.y * 50, y = r.y * W.h; c.moveTo(x, y); c.lineTo(x - 2.4 * r.z, y + 17 * r.z); }); c.stroke(); c.globalAlpha = 1; }
  }
  W.hitMum = (x, y) => Math.abs(x - W.L.mx) < 90 * W.L.ms && y < W.L.my && y > W.L.my - 215 * W.L.ms;
  W.start = () => requestAnimationFrame(frame);
  window.World = W;
})();
