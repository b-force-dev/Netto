// Tijd. Een getal is hier een aantal tikken (seconden, jaren); iets levends maakt ze een voor een mee.
// Alles in dit bestand hangt aan "time" in de puzzel: { lap, rate, unit, speed } en aan de spelers in ACTORS.
import * as THREE from 'three';
import { makeElephant, paperGeo, cameraGeo, flyerGeo, refGeo, cloudGeo, toon } from './models.js';
import { Glows, V, clamp, ease, back, rnd, lights, calm } from './worlds.js';
import * as snd from './sound.js';

const O = new THREE.Object3D(), C = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), TAU = Math.PI * 2, io = t => t * t * (3 - 2 * t), fmt = n => n.toLocaleString('en-US');
const mesh = (g, m = toon()) => new THREE.Mesh(g, m), flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const boxes = (s, n, m = flat('#fff')) => { const i = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), m, n); i.frustumCulled = false; i.count = 0; for (let k = 0; k < n; k++) i.setColorAt(k, C.set('#fff')); s.add(i); return i; };

/* ---------- wie beleeft de tijd? ----------
   g = groep (neus naar +z), h = zweefhoogte, w = breedte op een balk, pose(t, bezig, nu), tick(i) en end() maken geluid, prop = wat er midden op de klok staat */
export const ACTORS = {
  elephant: () => { const e = makeElephant(); return { g: e.g, h: 0, w: 1.9, colors: ['#ffc83d', '#ffb01f'], pose: (t, on, now, joy = 0) => e.pose(t * 2, on, joy, now), tick: () => snd.stomp(), end: () => snd.trumpet(), prop: () => { const m = mesh(cameraGeo()); m.scale.setScalar(.95); return m; } }; },
  flyer: () => { const g = new THREE.Group(), m = mesh(flyerGeo(false)); m.scale.setScalar(.2); g.add(m); return { g, h: 1, w: 2.5, colors: ['#ff7d5c', '#f2603d'], pose: (t, on, now) => { m.rotation.set(on * -.05, 0, on * Math.sin(now * 2.3) * .1); m.position.y = on * Math.sin(now * 3.1) * .07; }, tick: i => snd.flap(rnd(i)), end: () => snd.stomp() }; },
  paper: () => { const g = new THREE.Group(), m = mesh(paperGeo(), toon({ side: THREE.DoubleSide })); m.scale.setScalar(.95); m.position.y = .3; g.add(m); return { g, h: 1.7, w: 2, colors: ['#9fd0ff', '#7dbbfb'], pose: (t, on, now) => { m.rotation.set(on * Math.sin(now * 1.3) * .16, 0, on * (Math.sin(now * .9) * .22 - .12)); m.position.y = .3 + on * Math.sin(now * 1.3 + 1.2) * .22; }, tick: () => {}, end: () => snd.pop(), prop: () => { const m = mesh(refGeo('you')); m.scale.setScalar(1.9); return m; } }; },
};

/* ---------- vragen: een reuzenstopwatch ----------
   Elke tik is een tegel. Een rondje is `lap` tikken; daarna loopt de baan als een wenteltrap omhoog. */
const CAPN = 5000, R = 3.05;
export class DialWorld {
  constructor(stage, kind, { lap = 60, rate = 1 }, bg) {
    this.lap = lap; this.rate = rate; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(bg); lights(s, '#ffffff', '#b9a7e8', 2.1); this.shake = 0; this.labels = [];
    const disc = (r, y, h, c) => { const m = mesh(new THREE.CylinderGeometry(r, r, h, 72), toon({ vertexColors: false, color: c })); m.position.y = y; s.add(m); return m; };
    disc(4.05, -.3, .5, '#2a1c5e'); disc(3.8, -.14, .3, '#fff7e4'); const knob = mesh(new THREE.CylinderGeometry(.42, .42, .5, 24).rotateX(Math.PI / 2), toon({ vertexColors: false, color: '#2a1c5e' })); knob.position.set(0, -.25, -4.35); s.add(knob);
    this.marks = boxes(s, 60, flat('#c9b998')); for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, big = i % 5 === 0; O.position.set(Math.sin(a) * 2.3, .02, -Math.cos(a) * 2.3); O.rotation.set(0, -a, 0); O.scale.set(big ? .09 : .04, .02, big ? .34 : .16); O.updateMatrix(); this.marks.setMatrixAt(i, O.matrix); } this.marks.count = 60;
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = 512; x.font = '900 62px "Segoe UI",Roboto,Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#a8946a'; for (let i = 1; i <= 4; i++) { const b = i / 4 * TAU; if (lap % 4 === 0) x.fillText(fmt(i * lap / 4), 256 + Math.sin(b) * 168, 256 - Math.cos(b) * 168); }
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const face = mesh(new THREE.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2), flat('#fff', { map: tx, transparent: true, depthWrite: false })); face.position.y = .025; s.add(face);
    this.tiles = boxes(s, CAPN); this.act = ACTORS[kind](); this.act.g.scale.setScalar(1.22); s.add(this.act.g); this.prop = this.act.prop?.(); if (this.prop) s.add(this.prop);
    this.hand = mesh(new THREE.BoxGeometry(.07, .05, 1).translate(0, 0, .5), flat('#ff5a4a')); s.add(this.hand); this.shadow = mesh(new THREE.CircleGeometry(.55, 24).rotateX(-Math.PI / 2), flat('#000', { transparent: true, opacity: .2, depthWrite: false })); s.add(this.shadow); this.glow = new Glows(s, 40); this.reset();
  }
  reset() { this.n = 0; this.r = null; this.gh = 0; this.el = 0; this.last = 0; this.ended = null; this.loops = 0; this.lit = -1; this.shown = 0; }
  set(n) { if (this.el >= n || this.ended !== null) { this.el = 0; this.last = 0; this.ended = null; } if (n > this.n) snd.tick(clamp(n / 60)); else if (n < this.n) snd.pop(); this.n = n; this.loops = 0; this.lit = -1; }
  freeze() { this.gh = this.n; this.n = 0; this.r = 0; this.el = 0; this.last = 0; this.ended = null; this.lit = -1; }
  add(i) { this.r = i + 1; }
  poof() { this.gh = 0; this.lit = -1; snd.poof(); }
  y(i) { return .12 + Math.max(0, i / this.lap - .3) * (this.pitch || 1.75); }
  at(i, r, out) { const a = i / this.lap * TAU; return out.set(Math.sin(a) * r, this.y(i), -Math.cos(a) * r); }
  update(now, dt, cam) {
    this.now = now; const real = this.r !== null, goal = real ? this.r : this.n, act = this.act;
    if (calm()) this.el = goal; else if (real) this.el += (this.r - this.el) * (1 - Math.exp(-dt * 12)); else if (goal && this.ended === null) this.el = Math.min(goal, this.el + dt * this.rate);
    if (!real && goal && this.el >= goal && this.ended === null) { this.ended = now; if (!this.loops) act.end(); this.glow.add(this.at(goal, R, V()).add(V(0, .8, 0)), 3, .6, '#fff0b0', .6); }
    if (this.ended !== null && !calm() && now - this.ended > 2.6) { this.ended = null; this.el = 0; this.last = 0; this.loops++; this.lit = -1; }
    const whole = Math.floor(this.el + (real ? .35 : .001)); if (whole > this.last) { this.last = whole; if (!this.loops) { snd.tock(whole); act.tick(whole); } } else if (whole < this.last) this.last = whole;
    // tegels: gehad = fel, nog te gaan = licht, gok van de speler bij de onthulling = donker
    const N = Math.min(CAPN, Math.max(goal, this.gh)), key = `${N}/${whole}/${this.gh}`, laps = N / this.lap, pitch = 1.75 * Math.min(1, Math.sqrt(5 / Math.max(laps, .1))); if (pitch !== this.pitch) { this.pitch = pitch; this.shown = 0; } if (this.lit !== key) { const w = TAU / this.lap * R; for (let i = 0; i < N; i++) { if (i >= this.shown || this.shownKey !== this.lap) { const a = (i + .5) / this.lap * TAU; this.at(i + .5, R, O.position); O.rotation.set(0, -a, 0); O.scale.set(w * .84, .12, .78); O.updateMatrix(); this.tiles.setMatrixAt(i, O.matrix); }
        this.tiles.setColorAt(i, C.set(i < whole ? act.colors[Math.floor(i / 5) % 2] : real ? '#6d5fa8' : '#d8cdf2')); } this.shown = Math.max(this.shown, N); this.shownKey = this.lap; this.tiles.count = N; this.tiles.instanceMatrix.needsUpdate = this.tiles.instanceColor.needsUpdate = true; this.lit = key; }
    // de speler loopt met de klok mee
    const e = Math.min(this.el, CAPN), a = e / this.lap * TAU, joy = this.ended !== null || (real && this.r > 0 && this.el > this.r - .05) ? 1 : 0, busy = goal && !joy ? 1 : 0; this.joy = (this.joy || 0) + (joy - (this.joy || 0)) * Math.min(1, dt * 8); this.go = (this.go || 0) + (busy - (this.go || 0)) * Math.min(1, dt * 9);
    this.at(e, R, act.g.position); act.g.position.y += .06 + act.h * (goal ? io(clamp(Math.min(e, goal - e) / 1.6)) : 0) + (joy && act.h === 0 ? Math.abs(Math.sin(now * 7)) * .18 * this.joy : 0); act.g.rotation.y = Math.PI / 2 - a; if (act.h) act.g.rotation.z = 0; act.pose(calm() ? 0 : e, calm() ? 0 : this.go, now, this.joy);
    this.at(e, R, this.shadow.position); this.shadow.position.y += .075; this.hand.position.set(0, .06, 0); this.hand.rotation.y = Math.PI - a; this.hand.scale.set(1, 1, 2.05); if (this.prop) { this.prop.position.set(0, .02, 0); this.prop.rotation.y = act.colors[0] === '#ffc83d' ? Math.PI - a : .1; }
    this.labels = [];
    if (goal) this.labels.push({ p: act.g.position.clone().add(V(0, act.h ? 1.15 : 2.15, 0)), t: `${fmt(whole)}`, c: 'pill' }); this.glow.update(now, cam);
  }
  view() { const y = this.y(Math.min(CAPN, Math.max(this.n, this.gh, this.r || 0))), t = y > .9 ? y : .5; return { look: V(0, t * .5 + .55, -.1), dir: V(0, y > 6 ? .45 : 1.02, 1), fitH: 7.7 + t * (y > 6 ? .95 : .75), fitW: 9.2 + (y > 20 ? y * .1 : 0), snap: 4.5 }; }
}

/* ---------- kloppend maken met tijd: a en dan b op de grond, c in een keer in de lucht ---------- */
const CAPB = 420; let X0 = -4.6, W = 9.2; // op een breed scherm langere banen
export class LaneWorld {
  constructor(stage, { acts, time = {} }) {
    this.stage = stage; this.time = time; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#3d2a9c'); s.fog = new THREE.Fog('#3d2a9c', 40, 90); lights(s, '#ffffff', '#7a63d8', 2.3); this.shake = 0; this.labels = [];
    const g = mesh(new THREE.PlaneGeometry(200, 60).rotateX(-Math.PI / 2), flat('#5138bf')); g.position.set(0, -.62, 6); s.add(g); this.tiles = boxes(s, CAPB * 3); this.acts = acts.map(k => ACTORS[k]()); this.acts.forEach(a => s.add(a.g));
    this.miss = mesh(new THREE.BoxGeometry(1, 1, 1), flat('#ffd84d', { transparent: true, opacity: .9, depthWrite: false })); this.post = [0, 1].map(() => mesh(new THREE.BoxGeometry(1, 1, 1), flat('#fff'))); this.head = mesh(new THREE.BoxGeometry(.05, 1, .05), flat('#ffffff', { transparent: true, opacity: .55 })); s.add(this.miss, ...this.post, this.head); this.glow = new Glows(s, 20); this.pulse = -9; this.v = [0, 0, 0]; this.cl = clouds(s, 9);
  }
  reset() { this.v = [0, 0, 0]; this.cur = null; this.ok = false; }
  set([a, b, c]) { const o = this.v; if (b > o[1] || c > o[2]) snd.tock(b + c); else if (b < o[1] || c < o[2]) snd.pop(); this.v = [a, b, c]; this.ok = a + b === c; }
  click() { this.pulse = this.now; }
  update(now, dt, cam) {
    const R = this.stage.rect; W = R.w > R.h * 2.4 ? 20 : 9.2; X0 = -W / 2; this.now = now; const [a, b, c] = this.v; if (!a) return; const k = calm() ? 1 : 1 - Math.exp(-dt * 14); this.cur ??= { a, b, c, s: W / Math.max(a + b, c) }; const q = this.cur; q.a = a; q.b += (b - q.b) * k; q.c += (c - q.c) * k; q.s = W / Math.max(q.a + q.b, q.c); const s = q.s, H = this.H = clamp(this.stage.rect.h / this.stage.rect.w * 10.6 - 5.4, 2.9, 4.6); this.labels = [];
    let m = 0; const bar = (x, y, len, n, col, tint) => { if (len < .004) return; const cut = n <= CAPB && len / n > .055 ? Math.ceil(len / s - .001) : 1; for (let i = 0; i < cut && m < CAPB * 3; i++) { const w = cut > 1 ? Math.min(s, len - i * s) : len; if (w <= .002) break; O.position.set(x + (cut > 1 ? i * s : 0) + w / 2, y, 0); O.rotation.set(0, 0, 0); O.scale.set(Math.max(.004, w - (cut > 1 ? Math.min(.05, s * .16) : 0)), .5, 1.25); O.updateMatrix(); this.tiles.setMatrixAt(m, O.matrix); this.tiles.setColorAt(m++, C.set(tint || col[Math.floor(i / 5) % 2])); } };
    const [A, B, D] = this.acts, xa = X0 + q.a * s, xb = xa + q.b * s, xc = X0 + q.c * s; bar(X0, 0, q.a * s, a, A.colors); bar(xa + .04, 0, Math.max(.01, q.b * s - .04), b, B.colors); const fit = Math.min(q.c, q.a + q.b); bar(X0, H, fit * s, c, D.colors); if (q.c > q.a + q.b + .01) bar(xb, H, xc - xb, c - a - b, D.colors, '#ff5a4a');
    this.tiles.count = m; this.tiles.instanceMatrix.needsUpdate = this.tiles.instanceColor.needsUpdate = true;
    const short = xb - xc; this.miss.visible = !this.ok && short > .01; this.miss.material.opacity = calm() ? .9 : .78 + Math.sin(now * 7) * .2; this.miss.position.set((xb + xc) / 2, H, 0); this.miss.scale.set(Math.max(.01, short), .5, 1.25);
    // de tijd loopt: een streepje gaat steeds van links naar rechts, en wie aan de beurt is beweegt
    const T = Math.max(a + b, c), dur = clamp(T / 6, 2.6, 6), p = calm() ? T : clamp((now % (dur + .7)) / dur) * T, px = X0 + p * s; this.head.position.set(px, H / 2, .75); this.head.scale.y = H + 1.4; this.head.visible = !calm() && p < T;
    const hop = clamp((now - this.pulse) / .9), j = hop < 1 ? Math.abs(Math.sin(hop * TAU)) * (1 - hop) * .8 : 0;
    const stand = (o, x, len, y, from, to) => { const w = Math.max(.01, len), z = clamp(w / o.w, .34, 1.4), on = p > from && p < to ? 1 : 0; o.on = (o.on || 0) + (on - (o.on || 0)) * Math.min(1, dt * 9); o.g.scale.setScalar(z); o.g.position.set(clamp(x, X0 + .5, X0 + W - .5), y + .28 + j + (o.h ? .15 + o.on * .35 : 0), .1); o.g.rotation.y = .95; o.pose(calm() ? 0 : p, calm() ? 0 : o.on, now, hop < 1 ? 1 : 0); };
    stand(A, X0 + q.a * s * .5, q.a * s, 0, 0, a); stand(B, (xa + xb) / 2, q.b * s, 0, a, a + b); stand(D, X0 + q.c * s * .5, q.c * s, H, 0, c);
    const u = this.time.unit || ''; [[X0 + q.a * s / 2, 0, a, q.a], [(xa + xb) / 2, 0, b, q.b], [X0 + q.c * s / 2, H, c, q.c]].forEach(([x, y, n, w]) => this.labels.push({ p: V(x, y - .98, .6), t: `${fmt(n)}${w * s > 1.5 ? u : ''}`, c: 'pill' }));
    this.post.forEach((o, i) => { const x = i ? xc : xb; o.position.set(x, H / 2, .66); o.scale.set(this.ok ? .11 : .05, H + .9, .05); o.material.color.set(this.ok ? '#ffd84d' : '#ffffff'); o.visible = !this.ok || !i; }); this.cl.drift(now, dt); this.glow.update(now, cam);
  }
  view() { return { look: V(0, (this.H || 3) / 2 + .55, 0), dir: V(0, .2, 1), fitH: (this.H || 3) + 4.6, fitW: W + 1.2, snap: 7 }; }
}
function clouds(s, n, col = '#8f7be8', far = -7) {
  const m = new THREE.InstancedMesh(cloudGeo(), toon({ vertexColors: false, color: col }), n); m.frustumCulled = false; s.add(m); const at = Array.from({ length: n }, (_, i) => ({ x: (i / n - .5) * 44 + rnd(i) * 3, y: 1 + rnd(i + 3) * 9, z: far - rnd(i + 7) * 8, s: .8 + rnd(i + 11) * .9 }));
  return { m, drift(now, dt, cx = 0) { at.forEach((c, i) => { if (!calm()) c.x -= dt * .2; while (c.x < cx - 24) c.x += 48; while (c.x > cx + 24) c.x -= 48; O.position.set(c.x, c.y, c.z); O.rotation.set(0, i, 0); O.scale.setScalar(c.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}

/* ---------- finale voor + : estafette. a en dan b leggen het hele stuk af, c doet het in een keer, erboven ---------- */
export class RelayFinale {
  constructor(stage, { acts, time = {} }) {
    this.stage = stage; this.time = time; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#33208f'); s.fog = new THREE.Fog('#33208f', 34, 70); lights(s, '#ffffff', '#7a63d8', 2.3); this.shake = 0; this.labels = [];
    this.ground = mesh(new THREE.PlaneGeometry(400, 60).rotateX(-Math.PI / 2), flat('#4a30b5')); this.ground.position.y = -.2; s.add(this.ground); this.tiles = boxes(s, 260); this.cl = clouds(s, 14, '#7f69dd'); this.hills = Array.from({ length: 7 }, (_, i) => { const h = mesh(new THREE.SphereGeometry(1, 28, 14), flat(i % 2 ? '#4229a8' : '#3b249c')); h.scale.set(7, 2.2 + rnd(i) * 1.6, 3); s.add(h); return h; });
    this.acts = acts.map(k => ACTORS[k]()); this.acts.forEach(a => s.add(a.g)); this.sh = this.acts.map(() => { const m = mesh(new THREE.CircleGeometry(.6, 24).rotateX(-Math.PI / 2), flat('#1c0f5c', { transparent: true, opacity: .45, depthWrite: false })); s.add(m); return m; }); this.baton = mesh(new THREE.CapsuleGeometry(.09, .5, 4, 12).rotateZ(Math.PI / 2), flat('#ffe25c')); s.add(this.baton); this.glow = new Glows(s, 80);
    this.gate = [0, 1, 2].map(() => mesh(new THREE.BoxGeometry(1, 1, 1), flat('#ffd84d'))); s.add(...this.gate);
  }
  reset() { this.p = null; this.end = 0; this.cx = null; }
  after() { this.end = this.now; }
  play([a, b, c], mine, on) {
    this.p = { a, b, c }; this.on = on; this.t0 = null; this.nc = this.nb = 0; this.done = null; this.k0 = this.passed = 0;
    this.speed = this.time.speed === false ? c / 9 : Math.max(1, Math.round(c / 9.5)); this.trot = 0; this.U = 4.7 / this.speed; // zo lang is een tik: iedereen loopt altijd even hard, ook bij 165 jaar
    // schijnlandingen: waar de speler dacht dat het ophield, en ergens onderweg
    const ok = []; for (const x of [mine[2], Math.round(a * .55), a + b * .35]) if (x > 3 && x < c - c * .16 && ok.every(y => Math.abs(y - x) > c * .2) && ok.length < 2) ok.push(x); this.dips = ok;
  }
  // hoogte van c op tik t: zweeft, zakt een paar keer bijna tot de grond, en landt precies op c
  alt(t) { const c = this.p.c, H = this.H || 5, w = c * .055; let k = 1; for (const d of this.dips) k = Math.min(k, 1 - .84 * Math.exp(-(((t - d) / w) ** 2))); return H * k * io(clamp((c - t) / (c * .13))) + Math.sin(t / c * 38) * .18 * clamp((c - t) / c * 5); }
  update(now, dt, cam) {
    this.now = now; if (!this.p) return; const { a, b, c } = this.p, U = this.U, [A, B, D] = this.acts; this.t0 ??= now + 1.1; const t = calm() ? c : clamp((now - this.t0) * this.speed, 0, c), over = t >= c; this.H = clamp(this.stage.rect.h / this.stage.rect.w * 8.6 - 5.2, 3.2, 6.4); this.labels = [];
    if (!this.k0 && now > this.t0 - 1) { this.k0 = 1; this.on('a', a); if (!calm()) snd.whoosh(1); }
    const n = Math.floor(t + 1e-6); if (n > this.nc) { this.nc = n; snd.tock(n); (n <= a ? A : B).tick(n); this.on('c', n); if (n > a) { this.nb = n - a; this.on('b', n - a); } }
    if (!this.passed && t >= a) { this.passed = 1; this.passAt = now; this.on('lift'); A.end(); this.glow.add(V(a * U, 1.4, 1), 4, .6, '#fff0b0', .8); }
    const x = t * U, xa = a * U, xe = c * U, walkA = Math.min(x, xa); if (over && this.done === null) { this.done = now; this.on('done'); snd.clunk(); this.shake = .12; this.glow.add(V(xe, .8, 1.5), 7, .8, '#fff0b0', .7); }
    // a loopt zijn stuk en geeft het stokje door; na de landing komt hij erbij staan
    if (this.done !== null) this.trot = calm() ? 1 : Math.min(1, this.trot + dt / 1.7); const tr = this.trot, home = xe - 4.6, ax = tr ? Math.max(home - 7 * (1 - ease(tr)), walkA) : walkA, joy = over && tr >= 1 ? 1 : clamp(1 - Math.abs(now - (this.passAt ?? -9) - .35) / .5);
    A.g.position.set(ax, .06, .9); A.g.rotation.y = tr >= 1 ? .75 : Math.PI / 2 - .12; A.g.scale.setScalar(1.12); A.pose(calm() ? 0 : tr && tr < 1 ? now * 2.4 : t * .8, calm() ? 0 : (t > 0 && t < a) || (tr && tr < 1) ? 1 : 0, now, joy);
    // b wacht en neemt over
    const fly = calm() ? 0 : clamp((t - a) / (b * .16)) * clamp((c - t) / (b * .16)), bx = t < a ? xa + 1.5 : Math.max(xa + 1.5, x) - 1.9 * io(clamp((t - a) / (b * .8))); B.g.position.set(bx, .1 + io(fly) * (B.h ? 1.15 : 0), -.1); B.g.rotation.y = tr >= 1 ? .9 : Math.PI / 2 - .35; B.g.scale.setScalar(1.4); B.pose(t, B.h ? io(fly) : +(t > a && !over), now, 0);
    const up = over ? 0 : this.alt(t), dy = up - (this.py ?? up); this.py = up; D.g.position.set(x + .6, .12 + up, 1.5); D.g.rotation.set(0, over ? .9 : Math.PI / 2 - .2, 0); D.g.scale.setScalar(1.25); D.pose(t, over ? 0 : 1, now, 0); if (!over && dt) D.g.rotation.x = clamp(-dy / dt * .05, -.45, .45);
    [A, B, D].forEach((o, i) => { const m = this.sh[i]; m.position.set(o.g.position.x, .075 + i * .004, o.g.position.z); m.scale.setScalar((i === 1 ? 1.6 : 1.15) / (1 + (o.g.position.y) * .18)); });
    const bk = clamp((now - (this.passAt ?? now)) / .35); this.baton.visible = !over && bk < 1; this.baton.position.set(t < a ? ax + 1.35 : ax + 1.35 + bk * (bx - ax - 1.35), t < a ? 1.15 : 1.15 + Math.sin(bk * Math.PI) * 1.1, 1.5); this.baton.rotation.z = now * (t > 0 ? 3 : 0);
    // de baan: wat geweest is kleurt
    const vis = Math.min(260, Math.ceil(60 / U)), from = Math.max(0, Math.floor(x / U) - vis / 2); let m = 0; // de baan loopt door, zodat je het einde niet ziet aankomen
    for (let i = from; m < vis; i++) { O.position.set((i + .5) * U, 0, .8); O.rotation.set(0, 0, 0); O.scale.set(U * .9, .12, 3.5); O.updateMatrix(); this.tiles.setMatrixAt(m, O.matrix); this.tiles.setColorAt(m++, C.set(i < t ? (i < a ? A : B).colors[Math.floor(i / 5) % 2] : '#6d52d6')); } this.tiles.count = m; this.tiles.instanceMatrix.needsUpdate = this.tiles.instanceColor.needsUpdate = true;
    this.gate.forEach((g, i) => { g.visible = t >= a || calm(); g.position.set(xa, i ? .9 : 1.8, i ? (i === 1 ? -1 : 2.6) : .8); g.scale.set(.1, i ? 1.8 : .1, i ? .1 : 3.7); });
    this.cx = this.cx === null || calm() ? x : this.cx + (x + (over ? -.9 : t > 0 ? .7 : .4) - this.cx) * (1 - Math.exp(-dt * 7)); const X = this.cx; this.ground.position.x = X; this.cl.drift(now, dt, X); this.hills.forEach((h, i) => { const base = i * 9; let hx = base + X * .55; hx += Math.round((X - hx) / 63) * 63; h.position.set(hx, -.6, -13); });
    const u = this.time.unit || ''; if (!this.end) { this.labels.push({ p: D.g.position.clone().add(V(0, 1.15, 0)), t: `${fmt(n)}${u}`, c: 'pill' }); if (this.time.speed !== false && !over && this.speed > 1) this.labels.push({ p: V(X, -2.15, 1), t: `${this.speed}× speed`, c: 'pill dim' }); }
    if (this.end && !calm()) { const w = (now - this.end) * .8, e = ease(clamp((now - this.end) / 1.2)); D.g.position.set(X + Math.cos(w) * 2.6 * e + (1 - e) * (xe + .5 - X), .2 + 3.5 * e + Math.sin(w * 2) * .25, Math.sin(w) * 1.6 + .6); D.g.rotation.set(0, -w, 0); D.g.children[0].rotation.z = -.35 * e; this.sh[2].position.x = D.g.position.x; this.sh[2].position.z = D.g.position.z; }
    this.glow.update(now, cam);
  }
  view() { const H = this.H || 5, X = this.cx || 0; return this.end ? { look: V(X, 2, 0), dir: V(0, .16, 1), fitH: 6.2, fitW: 8.2, snap: 3 } : { look: V(X, H / 2 + .55, 0), dir: V(0, .16, 1), fitH: H + 5.2, fitW: 8.4, snap: 30 }; }
}
