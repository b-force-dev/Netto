// De reparatie en de finale. Alles wat hier staat hangt aan het rekenteken, niet aan een puzzel.
import * as THREE from 'three';
import { boltGeo, makeStars } from './models.js';
import { puppy, pom, dogMatte } from './animals.js';
import { concorde } from './craft.js';
import { matte } from './studio.js';
import { makeGlobe } from './globe.js';
import { Glows, V, clamp, back, rnd, lights, calm, COATS } from './worlds.js';

const UP = V(0, 1, 0), O = new THREE.Object3D(), M = new THREE.Matrix4();
const X = V(), Y = V(), Z = V(), T = V(), T2 = V(), C = new THREE.Color(), S1 = V(), io = t => t * t * (3 - 2 * t);
function stand(m, pos, up, fwd, s) { Y.copy(up).normalize(); X.crossVectors(Y, fwd).normalize(); Z.crossVectors(X, Y); return m.makeBasis(X, Y, Z).scale(S1.setScalar(s)).setPosition(pos); }
const coat = i => COATS[Math.floor(rnd(i * 1.3) * COATS.length)];

// Dingen die je kunt tellen. Een nieuwe puzzel voegt hier hooguit een vorm toe.
export const THINGS = {
  bolt: { geo: boltGeo, mat: () => new THREE.MeshBasicMaterial({ vertexColors: true }), tint: () => '#ffffff' },
  puppy: { geo: () => puppy(1), mat: t => dogMatte(t, { value: calm() ? 0 : .8 }), tint: coat, size: .98, lift: 0 },
  toydog: { geo: () => pom(1), mat: t => dogMatte(t, { value: calm() ? 0 : .8 }), tint: coat, size: .98, lift: 0 },
  jet: { geo: () => concorde(1), mat: () => matte(), tint: () => '#ffffff', size: .43, lift: .35 },
};

/* ---------- finale voor − : het tweede pakt het eerste weg, de rest wordt het derde ---------- */
const R = 3, CAPF = 400;
export class FetchFinale {
  constructor(stage, { total, first, second }) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0c1156'); this.shake = 0; const time = stage.time;
    lights(s, '#c6cfff', '#3a3f9c', 2.5); const warm = new THREE.DirectionalLight('#ffe2b8', 1.1); warm.position.set(-5, 4, 9); s.add(warm); this.globe = makeGlobe(R); this.globe.group.rotation.x = .3; this.earth = this.globe.turn; this.earth.rotation.y = -.35; s.add(this.globe.group, makeStars());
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
    fire(0, .15, () => { this.on('a', this.a); }); fire(1, this.T3, () => { this.up = true; this.on('lift'); });
    fire(2, this.T4 + .1, () => { this.on('done'); this.shake = .22; });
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
      if (age >= grab) { O.position.set(.62 * this.bs / this.ps * .9, .72, .76); O.rotation.set(0, 0, Math.PI / 2); O.scale.setScalar(this.bs / this.ps * .9); O.updateMatrix(); bolts.setMatrixAt(nb++, M.multiply(O.matrix)); }
    }
    if (caught > this.caught) { this.caught = caught; this.on('b', caught); }
    let turned = 0;
    for (let j = 0; j < this.c; j++) {
      const id = this.rest[j]; if (id === undefined) continue; const inn = calm() ? 1 : clamp((t - .1 - id / this.a * .8) / .3); if (!inn) continue; const own = this.T3 + j / this.c * this.spread, k = calm() ? 1 : clamp((t - own) / 1.05);
      if (k < 1) { boltAt(id, inn); if (k > 0) { const e = io(k); T.copy(this.spots[id]).multiplyScalar(R + e * .4).lerp(this.orbit(j, t, T2), e); O.position.copy(T); O.rotation.set(0, e * 9, e * 2); O.scale.setScalar(this.bs * (1 + Math.sin(k * Math.PI) * .5)); O.updateMatrix(); M.copy(O.matrix); } bolts.setMatrixAt(nb++, M); }
      else { turned++; this.orbit(j, t, T); this.orbit(j, t, T2, .025).sub(T); const pop = calm() ? 1 : back(clamp((t - own - 1.05) / .4)); stand(M, T, V(0, .75, .8), T2.clone(), this.js * Math.max(.01, pop)); jets.setMatrixAt(nj, M); this.trail.setMatrixAt(nj++, M); if (j >= this.turned) { this.glow.add(T, 1.5, .55, '#fff0b0', .8); } }
    }
    if (turned > this.turned) { this.turned = turned; this.on('c', turned); }
    for (const [m, n] of [[bolts, nb], [pups, np], [jets, nj], [this.trail, nj]]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    if (!calm()) this.earth.rotation.y += dt * .02; this.glow.update(now, cam);
  }
  view() {
    // De buitenste vleugel en de baan aan de voorkant liggen dichter bij de camera.
    const radius = 4.7 + ((this.rings || 1) - 1) * (this.rings > 3 ? .3 : .7);
    return { look: V(0, this.up ? -.25 : .16, 0), dir: V(0, .72, 1), R: this.up ? radius : 4, snap: 2.7 };
  }
}
