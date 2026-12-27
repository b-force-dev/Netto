// Groeien langs een lat. Alles staat op ware grootte ten opzichte van elkaar; de wereld zoomt mee met het getal.
import * as THREE from 'three';
import { saturnGeo, flyerGeo, toyDogGeo, refGeo, cloudGeo, dogMaterial, toon } from './models.js';
import { Glows, V, clamp, ease, back, rnd, lights, calm } from './worlds.js';
import * as snd from './sound.js';

const O = new THREE.Object3D(), M = new THREE.Matrix4(), C = new THREE.Color(), io = t => t * t * (3 - 2 * t), fmt = n => n.toLocaleString('en-US');
const nice = v => { const p = 10 ** Math.floor(Math.log10(v)), q = v / p; return Math.max(1, (q >= 5 ? 5 : q >= 2 ? 2 : 1) * p); };
// Hoogtes in meters. "you" is een volwassene van ongeveer 1,75 m.
const REFS = [['you', 1.75, 'you'], ['bus', 4.4, 'double-decker'], ['christ', 38, 'Christ the<br>Redeemer'], ['liberty', 93, 'Statue of<br>Liberty'], ['eiffel', 330, 'Eiffel Tower'], ['burj', 828, 'Burj Khalifa'], ['everest', 8849, 'Mount Everest']];
const FLAT = [['court', 23.77, 'tennis court', 24], ['liberty', 93, 'Statue of Liberty,<br>lying down'], ['eiffel', 330, 'Eiffel Tower,<br>lying down'], ['burj', 828, 'Burj Khalifa,<br>lying down'], ['everest', 8849, 'Mount Everest']];
const box = (c, o = {}) => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: c, ...o }));
const toward = (a, b, k) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * k);

class Scale { // gedeeld: schaal, lat en herkenbare dingen
  constructor(stage, bg, ground, tick) {
    this.stage = stage; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(bg); s.fog = new THREE.Fog(bg, 26, 75); this.shake = 0; lights(s, '#ffffff', ground, 2.3);
    const g = new THREE.Mesh(new THREE.CircleGeometry(120, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: ground })); s.add(g);
    this.ticks = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: tick }), 40); this.ticks.frustumCulled = false; s.add(this.ticks);
    this.refs = {}; this.V = 0; this.labels = []; this.time = stage.time; this.n = 0; this.g = 0; this.r = null;
  }
  reset() { this.n = 0; this.g = 0; this.r = null; this.h = 0; this.V = 0; }
  set(n) { const o = this.n; this.n = n; if (n > o) snd.whoosh(.9); else if (n < o) snd.pop(); }
  freeze() { this.g = this.n; this.r = 0; }
  add(i) { this.r = i + 1; }
  poof() { this.g = 0; snd.poof(); }
  haze(cam) { const d = cam ? cam.position.distanceTo(V(0, 4, 0)) : 20; this.scene.fog.near = d * 1.3; this.scene.fog.far = d * 3.6; }
  size() { return this.r === null ? this.n : Math.max(this.r, this.g); }
  ref(list, k, m, on, dt, place) { const r = this.refs[k] ??= (() => { const x = new THREE.Mesh(refGeo(k), toon()); x.k = 0; this.scene.add(x); return x; })(); r.k += ((on ? 1 : 0) - r.k) * (calm() ? 1 : 1 - Math.exp(-dt * 9)); r.visible = r.k > .02; if (r.visible) place(r, m); return r; }
}

/* ---------- staand: raket naast de Eiffeltoren ---------- */
export class TowerWorld extends Scale {
  constructor(stage) {
    super(stage, '#1b86d6', '#3f9d5c', '#d8efff'); const s = this.scene;
    this.rmat = toon(); this.rocket = new THREE.Mesh(saturnGeo(), this.rmat); this.ghost = new THREE.Mesh(this.rocket.geometry, new THREE.MeshBasicMaterial({ color: '#1569ad' })); s.add(this.rocket, this.ghost);
    this.pad = box('#c9d2dc'); s.add(this.pad); this.clouds = [0, 1, 2, 3, 4].map(i => { const c = new THREE.Mesh(this.cg ??= cloudGeo(), toon({ vertexColors: false, color: '#ffffff' })); c.position.set((rnd(i) - .5) * 24, 5 + i * 1.5, -12 - i * 2); c.scale.setScalar(.7 + rnd(i + 4) * .5); s.add(c); return c; }); this.xr = .1; this.onePerson = true;
  }
  units() { const g = this.stage.rect, ppu = Math.min(g.h / 11.4, g.w / 5.6); return this.Wu = clamp(g.w / ppu, 5.6, 19); }
  scaleTo(target, dt, speed = 7) { target = Math.max(target, 2.3); this.V = this.V ? toward(this.V, target, calm() ? 1 : 1 - Math.exp(-dt * speed)) : target; return this.s = 10 / this.V; }
  ruler(W) { const step = nice(this.V / 3.2), x = -W / 2 + .12; let k = 0; O.rotation.set(0, 0, 0); for (let i = 0; i * step / 5 <= this.V * 1.02 && k < 40; i++) { const big = i % 5 === 0; O.position.set(x + (big ? .22 : .1), i * step / 5 * this.s, 0); O.scale.set(big ? .44 : .2, .035, .03); O.updateMatrix(); this.ticks.setMatrixAt(k++, O.matrix); if (big && i) this.labels.push({ p: V(x + .5, i * step / 5 * this.s, 0), t: fmt(i / 5 * step), c: 'tick', side: 1 }); } this.ticks.count = k; this.ticks.instanceMatrix.needsUpdate = true; }
  landmarks(W, dt, xs, only) {
    const fit = REFS.filter(r => r[1] <= this.V * (r[0] === 'bus' ? .3 : .985) && (r[0] !== 'you' || !this.n)), big = fit[fit.length - 1], sec = only ? null : fit.slice(0, -1).reverse().find(r => r[1] >= this.V * .09 && r[1] < this.V * .7);
    for (const r of REFS) { const w = r === big ? 0 : r === sec ? 1 : -1, wide = r[0] === 'everest';
      this.ref(REFS, r[0], r[1], w >= 0, dt, (m, h) => { if (w >= 0) m.x = xs[w]; m.position.set(m.x * W, 0, wide ? -4.5 : -.6); m.scale.setScalar(Math.max(.001, h * this.s * m.k)); m.rotation.y = r[0] === 'bus' ? .9 : r[0] === 'eiffel' ? .35 : 0; });
      if (w >= 0) this.labels.push({ p: V(xs[w] * W, Math.max(.3, r[1] * this.s), wide ? -4.5 : -.6), t: `${r[2]}${r[1] > 5 ? `<br>${fmt(r[1])} m` : ''}` }); }
  }
  me(W, dt) { this.meMesh ??= (() => { const x = new THREE.Mesh(refGeo('you'), toon()); this.scene.add(x); return x; })(); const h = 1.75 * this.s; this.meMesh.visible = !!this.n && h < 9; this.meMesh.position.set(this.xr * W - Math.max(.75, Math.min(this.h, this.V) * this.s * .12 + .15) - h * .2, 0, .8); this.meMesh.scale.setScalar(Math.max(h, .001)); if (this.n && h > .25 && h < 9) this.labels.push({ p: V(this.xr * W - Math.max(.75, Math.min(this.h, this.V) * this.s * .12 + .15) - h * .2, h, .8), t: 'you' }); }
  update(now, dt, cam) {
    this.now = now; this.haze(cam); const W = this.units(), n = this.size(); this.h ||= .5; this.h = n ? toward(this.h, n, calm() ? 1 : 1 - Math.exp(-dt * 8)) : Math.max(.5, this.h * Math.exp(-dt * 8)); this.scaleTo(this.h * 1.07, dt, 11); this.labels = [];
    const main = this.r === null ? this.h : this.r; this.rocket.visible = main > .5 || n > 0; this.rocket.scale.setScalar(Math.max(.001, main * this.s)); this.rocket.position.set(this.xr * W, 0, 0); this.rocket.rotation.y = calm() ? .5 : now * .25;
    this.ghost.visible = this.g > 0; this.ghost.scale.setScalar(Math.max(.001, this.g * this.s)); this.ghost.position.set(this.xr * W, 0, -.8); this.pad.position.set(this.xr * W, .03, 0); this.pad.scale.set(1.5, .08, 1.5);
    this.ruler(W); this.landmarks(W, dt, [-.23, .37]); this.me(W, dt); if (!calm()) this.clouds.forEach((c, i) => { c.position.x += dt * .15; if (c.position.x > 13) c.position.x = -13; });
  }
  view() { return { look: V(0, 4.75, 0), dir: V(0, .09, 1), fitH: 11.4, fitW: 5.6, snap: 9 }; }
}

/* ---------- liggend: een vlucht over het zand ---------- */
export class FlightWorld extends Scale {
  constructor(stage) {
    super(stage, '#8fd6ee', '#f1c27c', '#c98f45'); const s = this.scene; this.flyer = new THREE.Mesh(flyerGeo(false), toon()); this.strip = box('#e5472f'); this.gs = box('#d9a45c'); this.flag = [box('#7a3b16'), box('#e5472f')]; s.add(this.flyer, this.strip, this.gs, ...this.flag);
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(.5, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#d7a35c' })); s.add(this.shadow);
    for (let i = 0; i < 7; i++) { const d = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 12), new THREE.MeshBasicMaterial({ color: i % 2 ? '#e9b76d' : '#f6cd8c' })); d.position.set((i - 3) * 6, -.5, -11 - (i % 3) * 3); d.scale.set(6, 1.7 + rnd(i), 2.5); s.add(d); }
  }
  update(now, dt, cam) {
    this.now = now; this.haze(cam); const n = this.size(), main = this.r === null ? n : this.r; this.h ||= .5; this.h = main ? toward(this.h, main, calm() ? 1 : 1 - Math.exp(-dt * 6)) : Math.max(.5, this.h * Math.exp(-dt * 8)); const goal = Math.max(n, 24); this.V = this.V ? toward(this.V, goal, calm() ? 1 : 1 - Math.exp(-dt * 7)) : goal; const s = this.s = 9.2 / this.V, x0 = -4.6; this.labels = [];
    const f = Math.max(s, .125), d = main ? Math.min(this.h, this.V * 1.02) : 0, y = Math.max(1.4 * s, .3) * (main ? 1 : .05); this.flyer.scale.setScalar(f); this.flyer.position.set(x0 + d * s - 3.4 * f * clamp(d * s / 2), y + (calm() || !main ? 0 : Math.sin(now * 2.3) * .07), 0); this.flyer.rotation.set(calm() ? 0 : Math.sin(now * 1.4) * .05, Math.PI / 2, 0, 'YXZ'); this.shadow.position.set(this.flyer.position.x, .02, 0); this.shadow.scale.set(5 * f, 1, 11 * f);
    this.strip.position.set(x0 + d * s / 2, .03, 0); this.strip.scale.set(Math.max(.001, d * s), .05, .3); this.gs.visible = this.g > 0; this.gs.position.set(x0 + this.g * s / 2, .015, 0); this.gs.scale.set(Math.max(.001, this.g * s), .03, .5);
    const e = x0 + d * s; this.flag[0].position.set(e, .45, 0); this.flag[0].scale.set(.06, .9, .06); this.flag[1].position.set(e - .24, .75, 0); this.flag[1].scale.set(.46, .28, .04); this.flag.forEach(q => q.visible = d > 0);
    const step = nice(this.V / 3.2); let k = 0; O.rotation.set(0, 0, 0); for (let i = 0; i * step / 5 <= this.V * 1.03 && k < 40; i++) { const big = i % 5 === 0; O.position.set(x0 + i * step / 5 * s, .02, .55 + (big ? .2 : .1)); O.scale.set(.05, .03, big ? .6 : .3); O.updateMatrix(); this.ticks.setMatrixAt(k++, O.matrix); if (big && i) this.labels.push({ p: V(O.position.x, .02, 1.45), t: fmt(i / 5 * step), c: 'tick' }); } this.ticks.count = k; this.ticks.instanceMatrix.needsUpdate = true;
    const fit = FLAT.filter(r => r[1] <= this.V * (r[0] === 'everest' ? .4 : .985)), big = fit[fit.length - 1], sec = fit.slice(0, -1).reverse().find(r => r[1] >= this.V * .1);
    // het grootste ding ligt achter de baan, een kleiner ding (of de tennisbaan) ervoor, zodat de lat vrij blijft
    for (const r of FLAT) { const on = r === big || r === sec, L = r[1] * s, court = r[0] === 'court', up = r[0] === 'everest', half = (court ? .24 : .16) * L, back = r === big, xs = back ? x0 : x0 + 3, z = up ? -2.6 : back ? -.6 - half : 1.9 + half;
      this.ref(FLAT, r[0], r[1], on, dt, (m, h) => { if (on) m.z = z; const q = h * s * m.k; m.position.set(up ? -.6 : xs, court || up ? .02 : (r[0] === 'liberty' ? .13 : r[0] === 'eiffel' ? .18 : .08) * q, m.z); m.scale.setScalar(Math.max(.001, q)); m.rotation.z = court || up ? 0 : -Math.PI / 2; });
      if (on) this.labels.push({ p: up ? V(-.6, L, z) : V(xs + L * (back && !court ? .62 : .5), back && !court ? half * 1.6 : 0, back ? z - half * (court ? 1.05 : .6) : z + half + 1.4), t: `${r[2]}${court || up ? '<br>' : ', '}${fmt(r[3] || r[1])} m` }); }
    this.ref(null, 'you', 1.75, 1.75 * s > .1, dt, (m, h) => { m.position.set(x0 - .4, 0, .1); m.scale.setScalar(h * s); }); if (1.75 * s > .3) this.labels.push({ p: V(x0 - .4, 1.75 * s, .1), t: 'you' });
  }
  view() { return this.stage.rect.h > this.stage.rect.w * .6 ? { look: V(0, .8, -.1), dir: V(.8, .62, 1), fitH: 6.4, fitW: 9.2, snap: 9 } : { look: V(0, .55, .7), dir: V(.12, .5, 1), fitH: 6.4, fitW: 10.4, snap: 9 }; }
}

/* ---------- kloppend maken met lengtes: a stukken van b meter, naast iets van c meter ---------- */
const RIB = ['#ffd84d', '#ff7a59', '#8fe3c4', '#f7a8d8'], SEG = 60;
export class StackWorld extends TowerWorld {
  constructor(stage) {
    super(stage); const s = this.scene, inst = (g, m, n) => { const x = new THREE.InstancedMesh(g, m, n); x.frustumCulled = false; x.count = 0; s.add(x); return x; };
    this.rib = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: '#fff' }), SEG); for (let i = 0; i < SEG; i++) this.rib.setColorAt(i, C.set(RIB[i % RIB.length]));
    this.fly = inst(flyerGeo(false), toon(), SEG); this.dogs = inst(toyDogGeo(false), dogMaterial(stage.time, { value: calm() ? 0 : .5 }), SEG); ['#d98a3d', '#efe6d6', '#6b6472'].forEach((c, i) => { for (let j = i; j < SEG; j += 3) this.dogs.setColorAt(j, C.set(c)); });
    this.gap = box('#ff4a3d', { transparent: true, opacity: .5, depthWrite: false }); this.top = [box('#fff'), box('#fff')]; s.add(this.gap, ...this.top); this.glow = new Glows(s, 60); this.meMesh = null; this.v = [0, 0, 0]; this.pulse = -9;
  }
  reset() { super.reset(); this.v = [0, 0, 0]; this.cur = null; this.ok = false; }
  set([a, b, c]) { const o = this.v; if (b > o[1] || c > o[2]) snd.flap(Math.random()); else if (b < o[1] || c < o[2]) snd.pop(); this.v = [a, b, c]; this.ok = a * b === c; }
  click() { this.pulse = this.now; }
  pilot(i, x, y, s, hop = 0, rz = 0, z = 0) { // hondje op een vliegtuigje, neus omhoog (rz draait naar opzij)
    O.position.set(x, y, z + .12); O.rotation.set(-Math.PI / 2, 0, 0); O.rotation.order = 'XYZ'; O.scale.setScalar(s); O.updateMatrix(); if (rz) { M.makeRotationZ(rz); M.setPosition(x, y, z + .12); O.position.set(0, 0, 0); O.updateMatrix(); O.matrix.premultiply(M); } this.fly.setMatrixAt(i, O.matrix);
    O.position.set(x, y - 1.5 * s + hop, z + .12 + 1.6 * s + .12); O.rotation.set(0, 0, 0); O.scale.setScalar(s * 4.6); O.updateMatrix(); this.dogs.setMatrixAt(i, O.matrix);
  }
  update(now, dt, cam) {
    this.now = now; this.haze(cam); const [a, b, c] = this.v; if (!a) return; const W = this.units(), k = calm() ? 1 : 1 - Math.exp(-dt * 14); this.cur ??= { b, c }; this.cur.b = toward(this.cur.b, b, k); this.cur.c = toward(this.cur.c, c, k); if (Math.abs(this.cur.b - b) < .02) this.cur.b = b; if (Math.abs(this.cur.c - c) < .02) this.cur.c = c;
    const h = a * this.cur.b, s = this.scaleTo(Math.max(h, this.cur.c) * 1.1, dt, 9), hop = clamp((now - this.pulse) / .9), j = hop < 1 ? Math.abs(Math.sin(hop * Math.PI * 2)) * (1 - hop) * .5 : 0; this.labels = []; this.n = 1; const xs = -.045 * W, xr = xs + 1.75, m = Math.min(a, SEG);
    this.rocket.visible = true; this.rocket.scale.setScalar(this.cur.c * s); this.rocket.position.set(xr, j * .5, 0); this.rocket.rotation.y = .5; this.ghost.visible = false; this.pad.position.set(xr, .03, 0); this.pad.scale.set(1.5, .08, 1.5);
    const seg = this.cur.b * s, f = clamp(seg / 7, .03, .1); O.rotation.set(0, 0, 0); for (let i = 0; i < m; i++) { O.rotation.set(0, 0, 0); O.position.set(xs, seg * (i + .5), -.1); O.scale.set(.5, Math.max(.01, seg - .05), .12); O.updateMatrix(); this.rib.setMatrixAt(i, O.matrix); this.pilot(i, xs, seg * (i + 1) - .28 - f * 2 + j, f, j * .4); if (a <= 6 && seg > .9) this.labels.push({ p: V(xs - (seg < 2.4 ? 1 : 0), seg * (i + .5) - (seg < 2.4 ? .2 : .15), .1), t: `${fmt(b)} m`, c: 'pill' }); }
    for (const q of [this.rib, this.fly, this.dogs]) { q.count = m; q.instanceMatrix.needsUpdate = true; }
    const y1 = h * s, y2 = this.cur.c * s, lo = Math.min(y1, y2), d = Math.abs(y1 - y2); this.gap.visible = !this.ok; this.gap.material.color.set(y2 > y1 ? '#ff4a3d' : '#ffd84d'); this.gap.material.opacity = calm() ? .5 : .42 + Math.sin(now * 7) * .12; this.gap.position.set((xs + xr) / 2, lo + d / 2, -.3); this.gap.scale.set(xr - xs + 1.5, Math.max(.03, d), .05);
    [y1, y2].forEach((y, i) => { this.top[i].position.set((xs + xr) / 2, y + .02, .2); this.top[i].scale.set(xr - xs + 1.6, this.ok ? .1 : .05, .05); this.top[i].material.color.set(this.ok ? '#ffd84d' : '#ffffff'); });
    this.ruler(W); this.landmarks(W, dt, [-.31, .4], true); this.glow.update(now, cam);
  }
}

/* ---------- finale voor × met lengtes: elk ding maakt een stuk, samen precies het derde ---------- */
export class StackFinale extends StackWorld {
  constructor(stage) {
    super(stage); const s = this.scene; s.background.set('#133a8c'); s.fog.color.set('#133a8c'); this.moon = new THREE.Mesh(new THREE.SphereGeometry(1.25, 32, 24), new THREE.MeshBasicMaterial({ color: '#fff3cf' })); this.moon.position.set(0, 9.2, -9); s.add(this.moon);
    this.smoke = new THREE.InstancedMesh(cloudGeo(), toon({ vertexColors: false, color: '#ffffff' }), 40); this.smoke.frustumCulled = false; this.smoke.count = 0; s.add(this.smoke); this.fire = new THREE.Mesh(new THREE.ConeGeometry(.3, 2.2, 14).rotateX(Math.PI).translate(0, -1.1, 0), new THREE.MeshBasicMaterial({ color: '#ffc13d' })); s.add(this.fire); this.gap.visible = false; this.p = null;
  }
  reset() { super.reset(); this.p = null; this.end = 0; }
  after() { this.end = this.now; } // eindbeeld: rondjes om de maan
  play([a, b, c], mine, on) {
    this.p = { a, b, c }; this.on = on; this.t0 = null; this.ev = 0; this.V = 0; this.nb = this.nc = this.na = 0; const m = mine[1] < b ? mine[1] : 0; this.stop = m; const T = this.T = {}; T.fly = 1; T.rate = b / 2; T.end = T.fly + 2 + (m ? 1.8 : 0); T.swing = T.end + .35; T.climb = T.swing + .8; T.each = Math.min(1.15, 4 / Math.max(1, a - 1)); T.top = T.climb + T.each * (a - 1); T.lit = T.top + .25; T.go = T.lit + 1; T.land = T.go + 2.1; if (calm()) for (const k in T) if (k !== 'rate' && k !== 'each') T[k] = 0;
  }
  update(now, dt, cam) {
    if (!this.p) return; this.now = now; this.haze(cam); this.t0 ??= now; const t = now - this.t0 + (calm() ? 9 : 0), { a, b, c } = this.p, T = this.T, W = this.units(), Wm = u => u / this.s; this.labels = []; this.n = 1;
    let d = 0; if (t > T.fly) { const e = (t - T.fly) * T.rate; d = calm() ? b : !this.stop ? Math.min(b, e) : e < this.stop ? e : Math.max(this.stop, Math.min(b, e - 1.8 * T.rate)); }
    const sw = calm() ? 1 : io(clamp((t - T.swing) / .7)), cl = calm() ? a - 1 : clamp((t - T.climb) / T.each, 0, a - 1), top = sw < 1 ? 0 : b * (1 + cl), lit = calm() || t > T.lit;
    const s = this.scaleTo(sw < .5 ? b * 10 / (.66 * W) : c * 1.14, dt, 4.5), xs = -.24 * W, xr = .2 * W, f = clamp(b * s / 7, .05, .125);
    const fire = (k, at, fn) => { if (this.ev === k && t >= at) { this.ev++; fn(); } };
    const na = calm() ? a : Math.min(a, Math.max(0, Math.floor((t - .1) / .25) + 1)); if (na > this.na) { this.na = na; this.on('a', na); snd.squeak(rnd(na)); }
    const nb = d >= b ? b : Math.floor(d); if (nb > this.nb) { this.nb = nb; snd.flap(nb / b); this.on('b', nb); } const nc = top >= c ? c : Math.floor(top); if (nc > this.nc && sw === 1) { this.nc = nc; snd.flap(nc / c); this.on('c', nc); }
    fire(0, T.lit, () => { this.on('done'); snd.clunk(); this.pulse = now; this.glow.add(V(xr, 5, 1), 7, .7, '#fff0b0', .6); }); fire(1, T.go, () => { if (!calm()) { snd.roar(); this.shake = .12; } }); fire(2, T.land, () => { snd.clunk(); this.boop = now; this.glow.add(V(xr, 10.5, -8), 4, .6, '#fff0b0', .6); });
    // linten en piloten
    const r = d * s, ang = sw * Math.PI / 2; let k = 0; O.rotation.set(0, 0, ang); O.position.set(xs + Math.cos(ang) * r / 2, .12 + Math.sin(ang) * r / 2, -.1); O.scale.set(Math.max(.001, r), sw > .5 ? .5 : .3 + sw * .2, .12); O.updateMatrix(); this.rib.setMatrixAt(k++, O.matrix);
    for (let i = 1; i < a; i++) { const q = clamp(cl - i + 1); if (q <= 0) break; O.rotation.set(0, 0, 0); O.position.set(xs, b * s * (i + q / 2) + .12, -.1); O.scale.set(.5, Math.max(.001, b * s * q - .05), .12); O.updateMatrix(); this.rib.setMatrixAt(k++, O.matrix); }
    this.rib.count = k; const hop = clamp((now - this.pulse) / .9), j = hop < 1 ? Math.abs(Math.sin(hop * Math.PI * 2)) * (1 - hop) * .5 : 0;
    for (let i = 0; i < Math.min(a, SEG); i++) { if (i >= na) { this.fly.setMatrixAt(i, M.makeScale(0, 0, 0)); this.dogs.setMatrixAt(i, M); continue; }
      if (!i) { const lift = d > 0 && sw < .05 ? .55 : .3 * (1 - sw); this.pilot(0, xs + Math.cos(ang) * r - (sw > .5 ? 0 : .1), .12 + Math.sin(ang) * r + lift - (sw > .5 ? .5 : 0) + j, f, j, sw < 1 ? -(1 - sw) * Math.PI / 2 : 0); continue; }
      const q = clamp(cl - i + 1), wait = (i - 1) * Math.min(1, 2.4 / a); if (q > 0) this.pilot(i, xs, b * s * (i + q) - .35 + j, f * (.6 + .4 * clamp(q * 4)), j); else this.pilot(i, -W / 2 + .5 + wait * (1 - sw) * .92, sw ? .5 : .5 + (i % 2) * .5, f * .6, calm() ? 0 : Math.abs(Math.sin(now * 5 + i)) * .1); }
    if (this.end) for (let i = 0, m = Math.min(a, SEG); i < m; i++) { const w = i / m * 6.283 + (calm() ? .5 : (now - this.end) * .55), into = calm() ? 1 : ease(clamp((now - this.end) / 1.4 - i * .12)); this.pilot(i, xr + Math.cos(w) * 2.5, 9.3 + Math.sin(w) * 1.75 - (1 - into) * 7, .13, 0, Math.atan2(Math.cos(w) * 1.75, -Math.sin(w) * 2.5) - Math.PI / 2, -7.6); }
    this.fly.count = this.dogs.count = Math.min(a, SEG); for (const q of [this.rib, this.fly, this.dogs]) q.instanceMatrix.needsUpdate = true;
    if (a <= 6 && sw === 1) for (let i = 0; i < a; i++) if (cl >= i) this.labels.push({ p: V(xs, b * s * (i + .5) - .15, .1), t: `${b} m`, c: 'pill' });
    // de raket staat er al, in het donker
    const go = calm() ? (this.end ? 9 : 0) : Math.max(0, t - T.go), e = clamp(go / 2.1), q = io(e ** 1.25), y = q * 10.2, big = c * s * (calm() ? 1 : ease(clamp((t - T.swing - .2) / .5)) || .001); this.rocket.visible = this.pad.visible = sw > .3; this.rocket.scale.setScalar(big + (1.3 - big) * q); this.rocket.position.set(xr + Math.sin(e * Math.PI) * .5 + (go && e < .4 ? Math.sin(now * 60) * .03 : 0), y + .1, -9 * q); this.rocket.rotation.y = .5; this.rmat.color.set(lit ? '#ffffff' : '#0a2560');
    const fs = this.rocket.scale.x / 9; this.fire.visible = go > .1 && e < 1; this.fire.position.set(this.rocket.position.x, y + .1 + .05 * fs, -9 * q); this.fire.scale.set(fs, fs * (.8 + Math.sin(now * 50) * .2), fs); const bo = clamp((now - (this.boop ?? -9)) / .5); this.moon.scale.set(1 + Math.sin(bo * Math.PI) * .06, 1 - Math.sin(bo * Math.PI) * .08, 1); this.pad.position.set(xr, .03, 0); this.pad.scale.set(1.5, .08, 1.5); this.moon.position.x = this.mx = xr;
    const ns = go ? 40 : 0; for (let i = 0; i < ns; i++) { const e = go - i * .035; if (e <= 0) { this.smoke.setMatrixAt(i, M.makeScale(0, 0, 0)); continue; } const q = rnd(i) * 6.28, l = ease(clamp(e / 2.2)); O.position.set(xr + Math.cos(q) * l * 2.6, .1 + l * .7 * rnd(i + 9), Math.sin(q) * l * 1.6 - .3); O.rotation.set(0, i, 0); O.scale.setScalar(.7 * l * clamp((4.5 - e) / 1.5)); O.updateMatrix(); this.smoke.setMatrixAt(i, O.matrix); } this.smoke.count = ns; this.smoke.instanceMatrix.needsUpdate = true;
    [0, 1].forEach(i => { this.top[i].visible = lit && y < .3 && !this.end && i === 0; this.top[i].position.set((xs + xr) / 2, c * s + .12, .2); this.top[i].scale.set(xr - xs + 1.7, .09, .05); this.top[i].material.color.set('#ffd84d'); }); this.ghost.visible = this.gap.visible = false; this.ticks.count = 0; this.glow.update(now, cam);
  }
  view() { if (this.end) return { look: V(this.mx, 9.7, -9), dir: V(0, .02, 1), fitH: 5.8, fitW: 6.8, snap: 2.6 }; return { look: V(0, 4.75, 0), dir: V(0, .09, 1), fitH: 11.4, fitW: 5.6, snap: 9 }; }
}
