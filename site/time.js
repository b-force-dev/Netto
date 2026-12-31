// Tijd. Een getal is hier een aantal tikken (seconden, jaren); iets levends maakt ze een voor een mee.
// Alles in dit bestand hangt aan "time" in de puzzel: { lap, rate, unit, speed } en aan de spelers in ACTORS.
import * as THREE from 'three';
import { person } from './animals.js';
import { makeTusker } from './elephant.js';
import { makeFlyer, paper } from './craft.js';
import { watch, needle, tile, puffs, terrain, wave } from './scenery.js';
import { matte, daylight, halo, sky, blot } from './studio.js';
import { makeStars } from './models.js';
import { Glows, V, clamp, ease, back, rnd, calm } from './worlds.js';
import { fmt } from './taal.js';

const O = new THREE.Object3D(), C = new THREE.Color(), TAU = Math.PI * 2, io = t => t * t * (3 - 2 * t);
const mesh = (g, m = matte()) => new THREE.Mesh(g, m), flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color: c, ...o });
const boxes = (s, n, m = flat('#fff'), g = new THREE.BoxGeometry(1, 1, 1)) => { const i = new THREE.InstancedMesh(g, m, n); i.frustumCulled = false; i.count = 0; for (let k = 0; k < n; k++) i.setColorAt(k, C.set('#fff')); s.add(i); return i; };

/* ---------- wie beleeft de tijd? ----------
   g = groep (neus naar +z), h = zweefhoogte, w = breedte op een balk, pose(t, bezig, nu), prop = wat er midden op de klok staat,
   rest = plek en draai zolang er nog niets is ingevuld, near = wat de camera dan van dichtbij laat zien */
export const ACTORS = {
  elephant: () => { const e = makeTusker(), g = new THREE.Group(); e.g.scale.setScalar(.57); g.add(e.g); return { g, h: 0, w: 1.9, foot: [1.0, 1.35], colors: ['#ffc83d', '#ffae1c'], pose: (t, on, now, joy = 0) => e.pose(t * 2, on, Math.max(joy, .3), now), hold: v => g.localToWorld(v.copy(e.trunk.tip.position).multiplyScalar(.57)) }; },
  flyer: () => { const f = makeFlyer(), m = f.body; m.scale.setScalar(.21); return { g: f.g, h: 1, w: 2.5, foot: [1.25, .8], colors: ['#ff8a5e', '#f26a42'], soft: '#f2c4ad', pose: (t, on, now) => { m.rotation.set(on * -.05, 0, on * Math.sin(now * 2.3) * .1); m.position.y = on * Math.sin(now * 3.1) * .07; f.spin(now * (4 + on * 22)); },
    rest: { p: V(0, .95, -.35), yaw: .62, s: 2.05 }, near: { look: V(.1, 1.25, -.3), dir: V(0, .6, 1), fitH: 3.9, fitW: 5.9 } }; },
  paper: () => { const g = new THREE.Group(), m = mesh(paper()); m.scale.setScalar(.95); m.position.y = .3; g.add(m); return { g, h: 1.7, w: 2, foot: [.75, 1], colors: ['#5fb0ff', '#3d93f0'], soft: '#c4dcf7', pose: (t, on, now) => { m.rotation.set(on * Math.sin(now * 1.3) * .16, 0, on * (Math.sin(now * .9) * .22 - .12)); m.position.y = .3 + on * Math.sin(now * 1.3 + 1.2) * .22; },
    prop: () => { const m = mesh(person('throw')); m.scale.setScalar(2.55); return m; }, aim: () => .55, rest: { p: V(.78, 2.46, .1), yaw: .95, s: .92 }, near: { look: V(.32, 1.45, 0), dir: V(0, .5, 1), fitH: 4.1, fitW: 4 } }; },
};

/* ---------- vragen: een reuzenstopwatch ----------
   Elke tik is een tegel. Een rondje is `lap` tikken; daarna loopt de baan als een wenteltrap omhoog. */
const CAPN = 5000, R = 3.05;
const GLOW = { flyer: '#ff9a5c', paper: '#6fc0ff' };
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
    this.hand = mesh(needle()); this.hub = mesh(new THREE.CylinderGeometry(.13, .15, .07, 28), new THREE.MeshPhongMaterial({ color: '#262a55', shininess: 60 })); this.hub.position.y = .075; s.add(this.hand, this.hub); this.shadow = blot(s, 1, 1, '#1c1238', .55); this.glow = new Glows(s, 40); this.reset();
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

function clouds(s, n, col = '#8f7be8', far = -7) {
  const m = puffs(s, col, n), at = Array.from({ length: n }, (_, i) => ({ x: (i / n - .5) * 44 + rnd(i) * 3, y: 1 + rnd(i + 3) * 9, z: far - rnd(i + 7) * 8, s: .8 + rnd(i + 11) * .9 }));
  return { m, drift(now, dt, cx = 0) { at.forEach((c, i) => { if (!calm()) c.x -= dt * .2; while (c.x < cx - 24) c.x += 48; while (c.x > cx + 24) c.x -= 48; O.position.set(c.x, c.y, c.z); O.rotation.set(0, i, 0); O.scale.setScalar(c.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.instanceMatrix.needsUpdate = true; } };
}
