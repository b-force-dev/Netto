// De reparatie en de finale. Alles wat hier staat hangt aan het rekenteken, niet aan een puzzel.
import * as THREE from 'three';
import { puppyGeo, toyDogGeo, dogMaterial, concordeGeo, boltGeo, cloudGeo, makeEarth, makeHalo, makeStars, toon } from './models.js';
import { Glows, V, clamp, ease, back, rnd, lights, calm, COATS } from './worlds.js';
import * as snd from './sound.js';

const UP = V(0, 1, 0), O = new THREE.Object3D(), M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const X = V(), Y = V(), Z = V(), T = V(), T2 = V(), C = new THREE.Color(), S1 = V(), io = t => t * t * (3 - 2 * t);
function stand(m, pos, up, fwd, s) { Y.copy(up).normalize(); X.crossVectors(Y, fwd).normalize(); Z.crossVectors(X, Y); return m.makeBasis(X, Y, Z).scale(S1.setScalar(s)).setPosition(pos); }
const coat = i => COATS[Math.floor(rnd(i * 1.3) * COATS.length)];

// Dingen die je kunt tellen. Een nieuwe puzzel voegt hier hooguit een vorm toe.
export const THINGS = {
  bolt: { geo: boltGeo, mat: () => new THREE.MeshBasicMaterial({ vertexColors: true }), tint: () => '#ffffff', voice: () => snd.zap(Math.random()) },
  puppy: { geo: () => puppyGeo(false), mat: t => dogMaterial(t, { value: calm() ? 0 : .8 }), tint: coat, voice: () => snd.squeak(), size: .98, lift: 0 },
  toydog: { geo: () => toyDogGeo(false), mat: t => dogMaterial(t, { value: calm() ? 0 : .8 }), tint: coat, voice: () => snd.squeak(), size: .98, lift: 0 },
  jet: { geo: () => concordeGeo(false), mat: () => toon(), tint: () => '#ffffff', voice: () => snd.whoosh(.7), size: .43, lift: .35 },
};

/* ---------- kloppend maken met aantallen ----------
   Een wolk met precies zoveel plekken als het totaal. Het ene getal vult van voren, het andere van achteren.
   Te weinig: op de lege plekken staat een lichte omtrek van wat er ontbreekt. Te veel: de rest staat rood achter de wolk. */
const CAPT = 700, CELL = 1.36, CZ = 1.72;
export class TrayWorld {
  constructor(stage, { total, first, second }) {
    this.stage = stage; const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#141a72'); s.fog = new THREE.Fog('#141a72', 30, 60); this.shake = 0; this.things = [THINGS[first], THINGS[second]];
    lights(s, '#cdd6ff', '#3a3f9c', 2.4);
    const inst = (t, n) => { const m = new THREE.InstancedMesh(t.geo(), t.mat(stage.time), n); m.frustumCulled = false; m.count = 0; for (let i = 0; i < n; i++) m.setColorAt(i, C.set('#fff')); s.add(m); return m; };
    this.bolts = inst(THINGS[total], CAPT); this.m = this.things.map(t => inst(t, CAPT)); this.glow = new Glows(s, 120);
    this.miss = new THREE.InstancedMesh(this.things[1].geo(), new THREE.MeshBasicMaterial({ color: '#ffd84d', transparent: true, opacity: .4, depthWrite: false }), 400); this.miss.frustumCulled = false; this.miss.count = 0; s.add(this.miss);
    this.cloud = new THREE.InstancedMesh(cloudGeo(), toon({ vertexColors: false, color: '#5561c9' }), 160); this.cloud.frustumCulled = false; s.add(this.cloud);
    s.add(makeStars()); this.it = [0, 1].map(() => Array.from({ length: CAPT }, () => ({ x: 0, y: 0, z: 0, s: 0, lit: -1 }))); this.n = [0, 0]; this.pulse = -9; this.q = 0;
  }
  reset() { this.t = 0; this.n = [0, 0]; this.it.flat().forEach(o => { o.s = 0; o.lit = -1; }); this.okAt = null; }
  total(t) { // zoveel plekken heeft de wolk
    if (t === this.t && this.asp === this.stage.rect.h) return; this.t = t; this.asp = this.stage.rect.h; const n = Math.min(t, 400); const q = this.stage.rect; this.cols = clamp(Math.round(Math.sqrt(n * clamp(q.w / q.h, .6, 1.8) * .92)), 2, 24); this.rows = Math.ceil(n / this.cols);
    const w = this.cols * CELL, d = this.rows * CZ; let k = 0, nx = Math.max(2, Math.round(w / 2.1)), nz = Math.max(2, Math.round(d / 2.1));
    for (let a = 0; a <= nx; a++) for (let b = 0; b <= nz && k < 160; b++) { O.position.set((a / nx - .5) * w, -1.12 - rnd(k) * .25, (b / nz - .5) * d); O.rotation.set(0, k * 1.7, 0); O.scale.set(1.25, .95, 1.1); O.updateMatrix(); this.cloud.setMatrixAt(k++, O.matrix); }
    this.cloud.count = k; this.cloud.instanceMatrix.needsUpdate = true;
  }
  cell(i, o) { const r = Math.floor(i / this.cols), last = r === this.rows - 1 ? this.t - r * this.cols : this.cols; o.x = (i % this.cols - (last - 1) / 2) * CELL; o.z = ((this.rows - 1) / 2 - r) * CZ; }
  queue(k, o) { const c = this.cols + 2, r = Math.floor(k / c); o.x = (k % c - (c - 1) / 2) * 1.22; o.z = -(this.rows / 2) * CZ - 1.6 - r * 1.4; }
  set([t, a, b]) { const more = [a > this.n[0], b > this.n[1]]; this.total(t); more.forEach((m, i) => m && this.things[i].voice()); if (a < this.n[0] || b < this.n[1]) snd.pop(); this.n = [a, b]; this.okAt = a + b === t ? this.okAt ?? this.now ?? 0 : null; }
  click() { this.pulse = this.now; }
  update(now, dt, cam) {
    this.now = now; if (!this.t) return; const [a, b] = this.n, k = calm() ? 1 : 1 - Math.exp(-dt * 13), hop = clamp((now - this.pulse) / .9), inA = Math.min(a, this.t), inB = Math.min(b, this.t - inA), G = { x: 0, z: 0 }; let nb = 0;
    for (const w of [0, 1]) { const L = this.it[w], n = Math.min(this.n[w], CAPT), th = this.things[w], m = this.m[w]; let top = 0;
      for (let i = 0; i < CAPT; i++) { const o = L[i], on = i < n; if (!on && o.s < .01) { if (i > n + 60) break; o.s = 0; m.setMatrixAt(i, ZERO); continue; } top = i + 1;
        const lit = w ? i < inB : i < inA; if (on) lit ? this.cell(w ? this.t - 1 - i : i, G) : this.queue(w ? Math.max(0, a - inA) + i - inB : i - inA, G);
        if (on && o.s < .01) { o.x = G.x; o.z = G.z; o.y = w ? 3.5 : 2.6; o.s = .02; }
        if (on) { o.x += (G.x - o.x) * k; o.z += (G.z - o.z) * k; } o.y += (0 - o.y) * k; o.s += ((on ? 1 : 0) - o.s) * (on ? k : Math.min(1, k * 1.5));
        const j = hop < 1 ? Math.abs(Math.sin(hop * Math.PI * 2)) * (1 - hop) * .9 : 0, bob = calm() ? 0 : Math.sin(now * 2 + i * 1.7) * .05;
        O.position.set(o.x, o.y + th.lift + j + (w ? bob : 0), o.z); O.rotation.set(w ? .5 : 0, w ? 0 : (rnd(i) - .5) * .7, 0); O.scale.setScalar(th.size * o.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
        if (o.lit !== +lit) { o.lit = +lit; m.setColorAt(i, C.set(lit ? th.tint(i) : '#ff5a4a')); m.instanceColor.needsUpdate = true; }
        if (!w && lit && on && nb < CAPT) { M.copy(O.matrix); O.position.set(.52, .74, .9); O.rotation.set(0, 0, Math.PI / 2); O.scale.setScalar(.72); O.updateMatrix(); this.bolts.setMatrixAt(nb++, M.multiply(O.matrix)); } }
      m.count = top; m.instanceMatrix.needsUpdate = true; }
    let nm = 0; const th = this.things[1]; this.miss.material.opacity = calm() ? .8 : .74 + Math.sin(now * 6) * .22;
    for (let i = inA; i < Math.min(this.t - inB, 400); i++) { this.cell(i, G); O.position.set(G.x, th.lift, G.z); O.rotation.set(.5, 0, 0); O.scale.setScalar(th.size * (calm() ? 1 : 1 + Math.sin(now * 6) * .06)); O.updateMatrix(); this.miss.setMatrixAt(nm++, O.matrix); }
    this.miss.count = nm; this.miss.instanceMatrix.needsUpdate = true; this.bolts.count = nb; this.bolts.instanceMatrix.needsUpdate = true; this.glow.update(now, cam);
    this.q += (Math.min(5, Math.ceil(Math.max(0, a + b - this.t) / (this.cols + 2))) - this.q) * (calm() ? 1 : .08);
    const far = cam.position.length(); this.scene.fog.near = far * 1.05; this.scene.fog.far = far * 1.55;
  }
  view() { const d = this.rows * CZ, qd = this.q * 1.4; return { look: V(0, 0, -qd * .55), dir: V(0, 1.05, 1), fitH: (d + qd) * .74 + 2.6, fitW: this.cols * CELL + 2.3 + (this.q > .5 ? .9 : 0), snap: 5 }; }
}

/* ---------- finale voor − : het tweede pakt het eerste weg, de rest wordt het derde ---------- */
const R = 3, CAPF = 400;
export class FetchFinale {
  constructor(stage, { total, first, second }) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0c1156'); this.shake = 0; const time = stage.time;
    lights(s, '#c6cfff', '#3a3f9c', 2.5); this.earth = makeEarth(R); this.earth.rotation.set(.3, -.35, 0); s.add(this.earth, makeHalo(R), makeStars());
    const big = k => { const t = THINGS[k], i = new THREE.InstancedMesh(t.geo(), t.mat(time), CAPF); i.frustumCulled = false; i.count = 0; for (let j = 0; j < CAPF; j++) i.setColorAt(j, C.set(t.tint(j))); s.add(i); return i; };
    this.bolts = big(total); this.pups = big(first); this.jets = big(second); this.glow = new Glows(s, 200);
    this.trail = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .005, 2.6, 6).rotateX(Math.PI / 2).translate(0, -.05, -3.1), new THREE.MeshBasicMaterial({ color: '#dfe6ff', transparent: true, opacity: .55 }), CAPF); this.trail.frustumCulled = false; s.add(this.trail);
  }
  reset() { this.spots = null; }
  // on(gebeurtenis, aantal). mine = wat de speler zei: daar stokt het tellen even.
  play([a, b, c], mine, on) {
    Object.assign(this, { a, b, c, on, t0: null, ev: 0, caught: 0, turned: 0, up: calm() });
    const cap = (i, n, spread, lean) => { const t = Math.acos(1 - (i + .5) / n * (1 - Math.cos(spread))), p = i * 2.399963; return V(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)).applyAxisAngle(V(1, 0, 0), -lean); };
    this.spots = Array.from({ length: a }, (_, i) => cap(i, a, 1.16, .5));
    const order = [...Array(a).keys()].sort((x, y) => rnd(x * 5.1 + 2) - rnd(y * 5.1 + 2)); this.mine = order.slice(0, b); this.rest = order.slice(b);
    this.home = Array.from({ length: b }, (_, i) => cap(i, b, b < 4 ? .32 : .98, .84));
    this.bs = clamp(3.6 / Math.sqrt(a), .16, .8); this.ps = clamp(3.5 / Math.sqrt(b), .16, .95);
    this.rings = clamp(Math.ceil(c / 11), 1, 8); this.js = clamp(25 / Math.ceil(c / this.rings) / 4.6, .07, .45);
    const gap = Math.min(.13, 3 / b), stall = mine[1] < b ? 2 : 0; this.T1 = 1.5; this.say = mine[1];
    this.at = Array.from({ length: b }, (_, i) => this.T1 + i * gap + (i >= mine[1] ? stall : 0));
    this.T2 = this.at[b - 1] + (stall ? 1.1 : 1.9); this.T3 = this.T2 + 1.15; this.spread = Math.min(1.7, c * .12); this.T4 = this.T3 + 1.15 + this.spread;
    if (calm()) { this.at.fill(0); this.T1 = this.T2 = this.T3 = this.T4 = 0; }
  }
  orbit(i, t, out, ahead = 0) {
    const k = i % this.rings, per = Math.ceil(this.c / this.rings), a = Math.floor(i / this.rings) / per * Math.PI * 2 + (calm() ? 0 : t * .42) + k * .2 + ahead, r = R * 1.33 + k * (this.rings > 3 ? .3 : .85);
    out.set(Math.cos(a) * r, Math.sin(a * 2) * .12, Math.sin(a) * r); return out.applyAxisAngle(V(1, 0, 0), .1).applyAxisAngle(V(0, 0, 1), -.3);
  }
  update(now, dt, cam) {
    if (!this.spots) return; this.t0 ??= now; const t = now - this.t0 + (calm() ? 20 : 0), { bolts, pups, jets } = this; let nb = 0, np = 0, nj = 0;
    const fire = (k, at, f) => { if (this.ev === k && t >= at) { this.ev++; f(); } };
    fire(0, .15, () => { this.on('a', this.a); snd.thunder(1); }); fire(1, this.T3, () => { this.up = true; this.on('lift'); snd.thunder(.7); });
    fire(2, this.T4 + .1, () => { this.on('done'); snd.boom(); this.shake = .22; });
    const boltAt = (i, k) => { const d = this.spots[i]; Y.copy(d).multiplyScalar(.75).add(UP).normalize(); X.crossVectors(Y, Z.set(0, 0, 1)).normalize(); Z.crossVectors(X, Y); return M.makeBasis(X, Y, Z).scale(S1.setScalar(this.bs * back(k))).setPosition(T.copy(d).multiplyScalar(R)); };
    let caught = 0;
    for (let i = 0; i < this.b; i++) {
      const id = this.mine[i], spot = this.spots[id], age = calm() ? 9 : t - this.at[i], inn = calm() ? 1 : clamp((t - .1 - id / this.a * .8) / .3), land = .5, grab = land + .3, side = T2.crossVectors(spot, UP).normalize().multiplyScalar(i % 2 ? .75 : -.75);
      if (age < grab && inn > 0) bolts.setMatrixAt(nb++, boltAt(id, inn)); if (age < 0) continue;
      const pos = V(), up = V(), fwd = V();
      if (age < grab) {
        const k = clamp((age - land) / (grab - land)); up.copy(spot).multiplyScalar(R).addScaledVector(side, 1 - k).normalize(); fwd.copy(side).negate();
        const h = age < land ? (1 - (age / land) ** 2) * 7 : Math.abs(Math.sin(k * Math.PI * 2)) * .22; pos.copy(up).multiplyScalar(R); if (age < land) { pos.y += h; pos.x += h * .12 * (i % 2 ? 1 : -1); fwd.applyAxisAngle(up, (1 - age / land) * 5); } else pos.addScaledVector(up, h);
      } else {
        caught++; const k = calm() ? 1 : io(clamp((t - this.T2 - i * .01) / .9)), home = this.home[i]; up.copy(spot).lerp(home, k).normalize(); fwd.subVectors(home, spot); if (k <= .02) fwd.copy(side).negate();
        fwd.lerp(Z.set((rnd(i) > .5 ? 1 : -1) * (home.z * 1.15 + .1), 0, .9), k < 1 ? clamp(k * 1.6 - .6) : 1);
        const hop = k > 0 && k < 1 ? Math.abs(Math.sin(k * Math.PI * 5)) * .25 : k === 0 ? Math.max(0, Math.sin((age - grab) * 9)) * .3 * Math.exp(-(age - grab) * 1.5) : 0; pos.copy(up).multiplyScalar(R + hop);
      }
      up.multiplyScalar(.7).add(T.set(0, .6, 0)); stand(M, pos, up, fwd, this.ps); pups.setMatrixAt(np++, M);
      if (age >= grab) { O.position.set(.62 * this.bs / this.ps * .9, .74, .86); O.rotation.set(0, 0, Math.PI / 2); O.scale.setScalar(this.bs / this.ps * .9); O.updateMatrix(); bolts.setMatrixAt(nb++, M.multiply(O.matrix)); }
    }
    if (caught > this.caught) { snd.squeak(rnd(caught)); this.caught = caught; this.on('b', caught); }
    let turned = 0;
    for (let j = 0; j < this.c; j++) {
      const id = this.rest[j]; if (id === undefined) continue; const inn = calm() ? 1 : clamp((t - .1 - id / this.a * .8) / .3); if (!inn) continue; const own = this.T3 + j / this.c * this.spread, k = calm() ? 1 : clamp((t - own) / 1.05);
      if (k < 1) { boltAt(id, inn); if (k > 0) { const e = io(k); T.copy(this.spots[id]).multiplyScalar(R + e * .4).lerp(this.orbit(j, t, T2), e); O.position.copy(T); O.rotation.set(0, e * 9, e * 2); O.scale.setScalar(this.bs * (1 + Math.sin(k * Math.PI) * .5)); O.updateMatrix(); M.copy(O.matrix); } bolts.setMatrixAt(nb++, M); }
      else { turned++; this.orbit(j, t, T); this.orbit(j, t, T2, .025).sub(T); const pop = calm() ? 1 : back(clamp((t - own - 1.05) / .4)); stand(M, T, V(0, .75, .8), T2.clone(), this.js * Math.max(.01, pop)); jets.setMatrixAt(nj, M); this.trail.setMatrixAt(nj++, M); if (j >= this.turned) { this.glow.add(T, 1.5, .55, '#fff0b0', .8); snd.zap(rnd(j)); snd.whoosh(.5); } }
    }
    if (turned > this.turned) { this.turned = turned; this.on('c', turned); }
    for (const [m, n] of [[bolts, nb], [pups, np], [jets, nj], [this.trail, nj]]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    if (!calm()) this.earth.rotation.y += dt * .02; this.glow.update(now, cam);
  }
  view() { return { look: V(0, .15, 0), dir: V(0, .72, 1), R: this.up ? 4.3 + ((this.rings || 1) - 1) * (this.rings > 3 ? .3 : .62) : 3.45, tall: 1.05, snap: 2.2 }; }
}
