// Tijd. Een getal is hier een aantal tikken (seconden, jaren); iets levends maakt ze een voor een mee.
// Alles in dit bestand hangt aan "time" in de puzzel: { lap, rate, unit, speed } en aan de spelers in ACTORS.
import * as THREE from 'three';
import { makeElephant, person } from './animals.js';
import { makeFlyer, paper, camcorder } from './craft.js';
import { watch, needle, tile, puffs, terrain, wave, shadows } from './scenery.js';
import { matte, daylight, halo, sky, blot } from './studio.js';
import { makeStars } from './models.js';
import { Glows, V, clamp, ease, back, rnd, lights, calm } from './worlds.js';
import { fmt } from './taal.js';

const O = new THREE.Object3D(), C = new THREE.Color(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0), TAU = Math.PI * 2, io = t => t * t * (3 - 2 * t);
const mesh = (g, m = matte()) => new THREE.Mesh(g, m), flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const boxes = (s, n, m = flat('#fff'), g = new THREE.BoxGeometry(1, 1, 1)) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.count = 0; for (let k = 0; k < n; k++) i.setColorAt(k, C.set('#fff')); s.add(i); return i; };

/* ---------- wie beleeft de tijd? ----------
   g = groep (neus naar +z), h = zweefhoogte, w = breedte op een balk, pose(t, bezig, nu), prop = wat er midden op de klok staat,
   rest = plek en draai zolang er nog niets is ingevuld, near = wat de camera dan van dichtbij laat zien */
export const ACTORS = {
  elephant: () => { const e = makeElephant(); return { g: e.g, h: 0, w: 1.9, foot: [1.0, 1.35], colors: ['#ffc83d', '#ffae1c'], soft: '#c9b8f2', pose: (t, on, now, joy = 0) => e.pose(t * 2, on, joy, now),
    prop: () => { const m = mesh(camcorder()); m.scale.setScalar(.98); return m; }, aim: a => Math.PI - a, rest: { p: V(.35, .06, -2.75), yaw: .95, s: 1.42 }, near: { look: V(.12, 1.18, -2.1), dir: V(0, .5, 1), fitH: 4.7, fitW: 5.5 }, film: V(.5, 1.42, -2.6) }; },
  flyer: () => { const f = makeFlyer(), m = f.body; m.scale.setScalar(.21); return { g: f.g, h: 1, w: 2.5, foot: [1.25, .8], colors: ['#ff8a5e', '#f26a42'], soft: '#f2c4ad', pose: (t, on, now) => { m.rotation.set(on * -.05, 0, on * Math.sin(now * 2.3) * .1); m.position.y = on * Math.sin(now * 3.1) * .07; f.spin(now * (4 + on * 22)); },
    rest: { p: V(0, .95, -.35), yaw: .62, s: 2.05 }, near: { look: V(.1, 1.25, -.3), dir: V(0, .6, 1), fitH: 3.9, fitW: 5.9 } }; },
  paper: () => { const g = new THREE.Group(), m = mesh(paper()); m.scale.setScalar(.95); m.position.y = .3; g.add(m); return { g, h: 1.7, w: 2, foot: [.75, 1], colors: ['#5fb0ff', '#3d93f0'], soft: '#c4dcf7', pose: (t, on, now) => { m.rotation.set(on * Math.sin(now * 1.3) * .16, 0, on * (Math.sin(now * .9) * .22 - .12)); m.position.y = .3 + on * Math.sin(now * 1.3 + 1.2) * .22; },
    prop: () => { const m = mesh(person('throw')); m.scale.setScalar(2.55); return m; }, aim: () => .55, rest: { p: V(.78, 2.46, .1), yaw: .95, s: .92 }, near: { look: V(.32, 1.45, 0), dir: V(0, .5, 1), fitH: 4.1, fitW: 4 } }; },
};

/* ---------- vragen: een reuzenstopwatch ----------
   Elke tik is een tegel. Een rondje is `lap` tikken; daarna loopt de baan als een wenteltrap omhoog. */
// Het kader van een zoeker met een rood opnamelampje: zo zie je meteen dat het om een video gaat.
function viewfinder() {
  const g = new THREE.Group(), w = 1.95, h = 1.5, white = flat('#ffffff', { transparent: true, fog: false, depthTest: false }), red = flat('#ff3b30', { transparent: true, depthTest: false }), bar = (x, y, a, b) => { const m = mesh(new THREE.PlaneGeometry(a, b), white); m.position.set(x, y, 0); m.renderOrder = 5; g.add(m); };
  for (const x of [-1, 1]) for (const y of [-1, 1]) { bar(x * (w - .24), y * h, .55, .07); bar(x * w, y * (h - .24), .07, .55); }
  const lamp = mesh(new THREE.CircleGeometry(.1, 28), red); lamp.position.set(-w + .34, h - .32, 0); lamp.renderOrder = 5; g.add(lamp);
  return { g, show(k, on) { white.opacity = k * .92; red.opacity = on ? k : 0; } };
}
const CAPN = 5000, R = 3.05;
const GLOW = { elephant: '#a98bff', flyer: '#ff9a5c', paper: '#6fc0ff' };
export class DialWorld {
  constructor(stage, kind, { lap = 60, rate = 1 }, bg) {
    this.lap = lap; this.rate = rate; const s = this.scene = new THREE.Scene(); halo(stage, s, bg, GLOW[kind], .46); daylight(s, { ground: '#8f86c4' }); this.shake = 0; this.labels = [];
    s.add(mesh(watch())); const under = blot(s, 5.3, 5.1, '#0b0620', .5, -.7); under.position.z = .35;
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = cv.height = 1024;
    const face = mesh(new THREE.PlaneGeometry(5.2, 5.2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8 })); face.position.y = .012; face.renderOrder = 1; s.add(face);
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; face.material.map = tx;
    const write = () => { x.clearRect(0, 0, 1024, 1024); x.font = '700 112px "Space Grotesk","Segoe UI",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#2a2f5c'; for (let i = 1; i <= 4; i++) { const b = i / 4 * TAU; if (lap % 4 === 0) x.fillText(fmt(i * lap / 4), 512 + Math.sin(b) * 366, 518 - Math.cos(b) * 366); } tx.needsUpdate = true; stage.dirty = true; };
    write(); document.fonts?.load('700 112px "Space Grotesk"').then(write, () => {});
    this.tw = TAU / lap * R * .86; this.tiles = boxes(s, CAPN, new THREE.MeshStandardMaterial({ roughness: .62 }), tile(this.tw, .13, .8, .8)); this.act = ACTORS[kind](); s.add(this.act.g); this.prop = this.act.prop?.(); if (this.prop) { s.add(this.prop); blot(this.prop, .5, .42, '#1c1238', .5, .012); }
    this.hand = mesh(needle()); this.hub = mesh(new THREE.CylinderGeometry(.13, .15, .07, 28), new THREE.MeshPhongMaterial({ color: '#262a55', shininess: 60 })); this.hub.position.y = .075; s.add(this.hand, this.hub); this.shadow = blot(s, 1, 1, '#1c1238', .55); this.glow = new Glows(s, 40); if (this.act.film) { this.film = viewfinder(); s.add(this.film.g); } this.reset();
  }
  reset() { this.n = 0; this.r = null; this.gh = 0; this.el = 0; this.ended = null; this.lit = -1; this.shown = 0; this.away = 0; }
  set(n) { if (this.el >= n || this.ended !== null) { this.el = 0; this.ended = null; } this.n = n; this.lit = -1; }
  freeze() { this.gh = this.n; this.n = 0; this.r = 0; this.el = 0; this.ended = null; this.lit = -1; }
  add(i) { this.r = i + 1; }
  poof() { this.gh = 0; this.lit = -1; }
  y(i) { return .12 + Math.max(0, i / this.lap - .3) * (this.pitch || 1.75); }
  at(i, r, out) { const a = i / this.lap * TAU; return out.set(Math.sin(a) * r, this.y(i), -Math.cos(a) * r); }
  update(now, dt, cam) {
    this.now = now; const real = this.r !== null, goal = real ? this.r : this.n, act = this.act;
    if (calm()) this.el = goal; else if (real) this.el += (this.r - this.el) * (1 - Math.exp(-dt * 12)); else if (goal && this.ended === null) this.el = Math.min(goal, this.el + dt * this.rate);
    if (!real && goal && this.el >= goal && this.ended === null) { this.ended = now; this.glow.add(this.at(goal, R, V()).add(V(0, .8, 0)), 3, .6, '#fff0b0', .6); }
    if (this.ended !== null && !calm() && now - this.ended > 2.6) { this.ended = null; this.el = 0; this.lit = -1; }
    const whole = Math.floor(this.el + (real ? .35 : .001));
    // tegels: gehad = fel, nog te gaan = licht, gok van de speler bij de onthulling = donker
    const N = Math.min(CAPN, Math.max(goal, this.gh)), key = `${N}/${whole}/${this.gh}`, laps = N / this.lap, pitch = 1.75 * Math.min(1, Math.sqrt(5 / Math.max(laps, .1))); if (pitch !== this.pitch) { this.pitch = pitch; this.shown = 0; } if (this.lit !== key) { for (let i = 0; i < N; i++) { if (i >= this.shown || this.shownKey !== this.lap) { const a = (i + .5) / this.lap * TAU; this.at(i + .5, R, O.position); O.rotation.set(0, -a, 0); O.scale.set(1, 1, 1); O.updateMatrix(); this.tiles.setMatrixAt(i, O.matrix); }
        this.tiles.setColorAt(i, C.set(i < whole ? act.colors[Math.floor(i / 5) % 2] : real ? '#6d5fa8' : act.soft)); } this.shown = Math.max(this.shown, N); this.shownKey = this.lap; this.tiles.count = N; this.tiles.instanceMatrix.needsUpdate = this.tiles.instanceColor.needsUpdate = true; this.lit = key; }
    // de speler loopt met de klok mee
    const e = Math.min(this.el, CAPN), a = e / this.lap * TAU, joy = this.ended !== null || (real && this.r > 0 && this.el > this.r - .05) ? 1 : 0, busy = goal && !joy ? 1 : 0; this.joy = (this.joy || 0) + (joy - (this.joy || 0)) * Math.min(1, dt * 8); this.go = (this.go || 0) + (busy - (this.go || 0)) * Math.min(1, dt * 9);
    this.at(e, R, act.g.position); act.g.position.y += .07 + act.h * (goal ? io(clamp(Math.min(e, goal - e) / 1.6)) : 0) + (joy && act.h === 0 ? Math.abs(Math.sin(now * 7)) * .18 * this.joy : 0); act.g.rotation.y = Math.PI / 2 - a; if (act.h) act.g.rotation.z = 0; act.g.scale.setScalar(1.22); act.pose(calm() ? 0 : e, calm() ? 0 : this.go, now, this.joy);
    // zolang het vakje leeg is staat de speler mooi vooraan; bij het eerste cijfer gaat hij naar de baan
    this.away = calm() ? +!!(goal || real) : this.away + ((goal || real ? 1 : 0) - this.away) * (1 - Math.exp(-dt * 7)); const k = io(this.away), rest = act.rest; act.g.position.lerp(rest.p, 1 - k); act.g.rotation.y += (rest.yaw - Math.PI / 2) * (1 - k); act.g.scale.setScalar(1.22 + (rest.s - 1.22) * (1 - k)); if (act.h && !goal && !calm()) act.g.position.y += Math.sin(now * 1.4) * .06 * (1 - k);
    this.at(e, R, this.shadow.position); this.shadow.position.lerp(V(rest.p.x, 0, rest.p.z), 1 - k); this.shadow.position.y = this.y(e) * k + .02 + .06 * k; this.shadow.rotation.y = act.g.rotation.y; const high = 1 + Math.max(0, act.g.position.y - this.shadow.position.y) * .16; this.shadow.scale.set(act.foot[0] * high * act.g.scale.x / 1.22, 1, act.foot[1] * high * act.g.scale.x / 1.22); this.shadow.material.opacity = (act.h > 1 ? .4 : .55) / high ** 2; this.hand.position.set(0, .075, 0); this.hand.rotation.y = Math.PI - a; this.hand.scale.set(1.7, 1, 2.2); if (this.prop) { this.prop.position.set(0, .02, 0); if (act.h === 0) this.prop.position.set(-1.45 * (1 - k), .02, -.35 * (1 - k)); this.prop.rotation.y = act.aim(a) - (act.h === 0 ? .62 * (1 - k) : 0); }
    if (this.film) { const g = this.film.g; g.visible = k < .98; g.position.copy(act.film); g.quaternion.copy(cam.quaternion); g.scale.setScalar(1 + k * .5); this.film.show(1 - k, calm() || now % 1.2 < .75); }
    this.labels = [];
    if (goal) this.labels.push({ p: act.g.position.clone().add(V(0, act.h ? 1.15 : 2.15, 0)), t: `${fmt(whole)}`, c: 'pill' }); this.glow.update(now, cam);
  }
  view() {
    if (!this.n && this.r === null) return { ...this.act.near, snap: 5 };
    const y = this.y(Math.min(CAPN, Math.max(this.n, this.gh, this.r || 0))), t = y > .9 ? y : .5;
    return { look: V(0, t * .5 + .4, .08), dir: V(0, y > 6 ? .45 : 1.02, 1),
      fitH: 8.7 + t * (y > 6 ? .95 : .75), fitW: 9.7 + (y > 20 ? y * .1 : 0), snap: 4.5 };
  }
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
  set([a, b, c]) { this.v = [a, b, c]; this.ok = a + b === c; }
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
  const m = puffs(s, col, n), at = Array.from({ length: n }, (_, i) => ({ x: (i / n - .5) * 44 + rnd(i) * 3, y: 1 + rnd(i + 3) * 9, z: far - rnd(i + 7) * 8, s: .8 + rnd(i + 11) * .9 }));
  return { m, drift(now, dt, cx = 0) { at.forEach((c, i) => { if (!calm()) c.x -= dt * .2; while (c.x < cx - 24) c.x += 48; while (c.x > cx + 24) c.x -= 48; O.position.set(c.x, c.y, c.z); O.rotation.set(0, i, 0); O.scale.setScalar(c.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}

/* ---------- finale voor + : estafette. a en dan b leggen het hele stuk af, c doet het in een keer, erboven ---------- */
export class RelayFinale {
  constructor(stage, { acts, time = {} }) {
    this.stage = stage; this.time = time; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#5a3fc0', 26, 62); this.shake = 0; this.labels = [];
    sky(s, [[0, '#7a5be0'], [.42, '#5c3fc4'], [.75, '#33208f'], [1, '#1d1263']], { at: [.72, .52], size: .9, power: .38, color: '#c79bff' }); daylight(s, { ground: '#6b55c8', key: 2.7 }); this.stars = makeStars(); this.stars.material.fog = false; s.add(this.stars);
    const loop = (x, z, f) => { const u = (x + 32) / 64; return wave(x, z, f) * (1 - u) + wave(x - 64, z, f) * u; }; // het einde lijkt precies op het begin
    // twee stroken heuvels die om en om opschuiven, zodat het landschap eindeloos doorloopt
    this.land = [0, 1].map(() => terrain(s, { x: 32, near: 14, far: -34, cols: 72, rows: 34, skin: 'plain', height: (x, z) => { const back = clamp((-z - 6) / 16); return -.24 + back * back * (.3 + loop(x, z, .13) * 6.4); }, color: (c, x, y, z) => c.set('#4e36b4').lerp(C.set('#7a63dc'), clamp(y / 4)).lerp(C.set('#432ba0'), clamp((-z - 2) / 9) * clamp(1 - y / 1.6) * .7) }));
    this.tiles = boxes(s, 260, new THREE.MeshStandardMaterial({ roughness: .62 }), tile(1, .16, 1, 1, .02)); this.cl = clouds(s, 9, '#cdbcff');
    this.acts = acts.map(k => ACTORS[k]()); this.acts.forEach(a => s.add(a.g)); this.sh = this.acts.map(() => blot(s, 1, 1, '#120a3c', .6)); this.baton = mesh(new THREE.CapsuleGeometry(.09, .5, 6, 18).rotateZ(Math.PI / 2), new THREE.MeshPhongMaterial({ color: '#ffd84d', shininess: 70 })); s.add(this.baton); this.glow = new Glows(s, 80);
    const gold = new THREE.MeshPhongMaterial({ color: '#ffc83d', shininess: 60 }); this.gate = [0, 1, 2].map(i => mesh(i ? new THREE.CylinderGeometry(1, 1, 1, 18) : new THREE.BoxGeometry(1, 1, 1), gold)); s.add(...this.gate);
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
    if (!this.k0 && now > this.t0 - 1) { this.k0 = 1; this.on('a', a); }
    const n = Math.floor(t + 1e-6); if (n > this.nc) { this.nc = n; this.on('c', n); if (n > a) { this.nb = n - a; this.on('b', n - a); } }
    if (!this.passed && t >= a) { this.passed = 1; this.passAt = now; this.on('lift'); this.glow.add(V(a * U, 1.4, 1), 4, .6, '#fff0b0', .8); }
    const x = t * U, xa = a * U, xe = c * U, walkA = Math.min(x, xa); if (over && this.done === null) { this.done = now; this.on('done'); this.shake = .12; this.glow.add(V(xe, .8, 1.5), 7, .8, '#fff0b0', .7); }
    // a loopt zijn stuk en geeft het stokje door; na de landing komt hij erbij staan
    if (this.done !== null) this.trot = calm() ? 1 : Math.min(1, this.trot + dt / 1.7); const tr = this.trot, home = xe - 4.6, ax = tr ? Math.max(home - 7 * (1 - ease(tr)), walkA) : walkA, joy = over && tr >= 1 ? 1 : clamp(1 - Math.abs(now - (this.passAt ?? -9) - .35) / .5);
    A.g.position.set(ax, .06, .9); A.g.rotation.y = tr >= 1 ? .75 : Math.PI / 2 - .12; A.g.scale.setScalar(1.12); A.pose(calm() ? 0 : tr && tr < 1 ? now * 2.4 : t * .8, calm() ? 0 : (t > 0 && t < a) || (tr && tr < 1) ? 1 : 0, now, joy);
    // b wacht en neemt over
    const fly = calm() ? 0 : clamp((t - a) / (b * .16)) * clamp((c - t) / (b * .16)), bx = t < a ? xa + 1.5 : Math.max(xa + 1.5, x) - 1.9 * io(clamp((t - a) / (b * .8))); B.g.position.set(bx, .1 + io(fly) * (B.h ? 1.15 : 0), -.1); B.g.rotation.y = tr >= 1 ? .9 : Math.PI / 2 - .35; B.g.scale.setScalar(1.4); B.pose(t, B.h ? io(fly) : +(t > a && !over), now, 0);
    const up = over ? 0 : this.alt(t), dy = up - (this.py ?? up); this.py = up; D.g.position.set(x + .6, .12 + up, 1.5); D.g.rotation.set(0, over ? .9 : Math.PI / 2 - .2, 0); D.g.scale.setScalar(1.25); D.pose(t, over ? 0 : 1, now, 0); if (!over && dt) D.g.rotation.x = clamp(-dy / dt * .05, -.45, .45);
    [A, B, D].forEach((o, i) => { const m = this.sh[i]; m.position.set(o.g.position.x, .095 + i * .004, o.g.position.z); const q = o.g.scale.x * (1 + o.g.position.y * .12); m.scale.set(o.foot[0] * q, 1, o.foot[1] * q); m.rotation.y = o.g.rotation.y; m.material.opacity = .6 / (1 + Math.max(0, o.g.position.y) * .3); });
    const bk = clamp((now - (this.passAt ?? now)) / .35); this.baton.visible = !over && bk < 1; this.baton.position.set(t < a ? ax + 1.35 : ax + 1.35 + bk * (bx - ax - 1.35), t < a ? 1.15 : 1.15 + Math.sin(bk * Math.PI) * 1.1, 1.5); this.baton.rotation.z = now * (t > 0 ? 3 : 0);
    // de baan: wat geweest is kleurt
    const vis = Math.min(260, Math.ceil(60 / U)), from = Math.max(0, Math.floor(x / U) - vis / 2); let m = 0; // de baan loopt door, zodat je het einde niet ziet aankomen
    for (let i = from; m < vis; i++) { O.position.set((i + .5) * U, 0, .8); O.rotation.set(0, 0, 0); O.scale.set(U * .93, 1, 3.5); O.updateMatrix(); this.tiles.setMatrixAt(m, O.matrix); this.tiles.setColorAt(m++, C.set(i < t ? (i < a ? A : B).colors[Math.floor(i / 5) % 2] : '#9583ea')); } this.tiles.count = m; this.tiles.instanceMatrix.needsUpdate = this.tiles.instanceColor.needsUpdate = true;
    this.gate.forEach((g, i) => { g.visible = t >= a || calm(); g.position.set(xa, i ? .9 : 1.8, i ? (i === 1 ? -1 : 2.6) : .8); i ? g.scale.set(.07, 1.8, .07) : g.scale.set(.16, .16, 3.9); });
    this.cx = this.cx === null || calm() ? x : this.cx + (x + (over ? -.9 : t > 0 ? .7 : .4) - this.cx) * (1 - Math.exp(-dt * 7)); const X = this.cx; this.cl.drift(now, dt, X); this.stars.position.x = X; this.land.forEach((m, i) => { m.position.x = (Math.round((X - i * 64) / 128) * 128) + i * 64; });
    const u = this.time.unit || ''; if (!this.end) { this.labels.push({ p: D.g.position.clone().add(V(0, 1.15, 0)), t: `${fmt(n)}${u}`, c: 'pill' }); if (this.time.speed !== false && !over && this.speed > 1) this.labels.push({ p: V(X, -2.15, 1), t: `${this.speed}× speed`, c: 'pill dim' }); }
    if (this.end && !calm()) { const w = (now - this.end) * .8, e = ease(clamp((now - this.end) / 1.2)); D.g.position.set(X + Math.cos(w) * 2.6 * e + (1 - e) * (xe + .5 - X), .2 + 3.5 * e + Math.sin(w * 2) * .25, Math.sin(w) * 1.6 + .6); D.g.rotation.set(0, -w, 0); D.g.children[0].rotation.z = -.35 * e; this.sh[2].position.x = D.g.position.x; this.sh[2].position.z = D.g.position.z; }
    this.glow.update(now, cam);
  }
  view() {
    const H = this.H || 5, X = this.cx || 0;
    if (this.end) return { look: V(X - (calm() ? 2.1 : .38), 2, 0), dir: V(0, .16, 1), fitH: 6.7, fitW: 10.3, snap: 3 };
    return { look: V(X, H / 2 + .55, 0), dir: V(0, .16, 1), fitH: H + 5.2, fitW: 8.4, snap: 30 };
  }
}
