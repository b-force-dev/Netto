// Het slot van de lengtes: elke hond vliegt één stuk, samen precies zo lang als de maanraket. Zelfde ochtend als in launchpad.js.
import * as THREE from 'three';
import { pom, dogMatte } from './animals.js';
import { flyer } from './craft.js';
import { moonGeo } from './scenery.js';
import { matte } from './studio.js';
import { heaven, wetland, Water, beams, mist, HAZE } from './daybreak.js';
import { launchSet, floodlight, coldAir, GROUND, TALL } from './launchpad.js';
import { Glows, V, clamp, ease, io, rnd, calm } from './worlds.js';

const O = new THREE.Object3D(), M = new THREE.Matrix4(), C = new THREE.Color();
const RIB = ['#ffd84d', '#ff7a59', '#8fe3c4', '#f7a8d8'], SEG = 60, FOOT = .15;
const LIFT = 1.32; // zo hoog staat de voet van de raket boven het water; daar beginnen ook de stukken
const toward = (a, b, k) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * k);
const box = c => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color:c }));

/* a stukken van b meter, naast iets van c meter */
export class StackFinale {
  constructor(stage) {
    this.stage = stage; this.labels = []; this.shake = 0;
    const s = this.scene = new THREE.Scene(), act = this.act = new THREE.Group(); s.fog = new THREE.Fog(HAZE, 19, 105); act.position.y = LIFT; s.add(act);
    this.sky = heaven(s); this.sky.moon.value.set(0, -.5, 1).normalize(); this.water = new Water(s); wetland(s);
    this.floods = floodlight(s); this.power = this.floods.map(l => l.intensity);
    this.pad = launchSet(s); this.rocket = this.pad.rocket; s.add(this.rocket); this.cold = coldAir(this.pad.all);
    this.beams = beams(s, [{ at:[-8.6, .2, -5], to:[6.5, 13, -8], wide:1, long:22, dim:.2 }, { at:[-5.2, .2, -7.5], to:[.4, 13, -10], wide:.8, long:20, dim:.12 }, { at:[9.6, .2, -5.4], to:[-1.4, 13, -8], wide:1, long:22, dim:.18 }]);
    const inst = (g, m) => { const x = new THREE.InstancedMesh(g, m, SEG); x.frustumCulled = false; x.count = 0; act.add(x); return x; };
    this.rib = inst(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness:.6 })); for (let i = 0; i < SEG; i++) this.rib.setColorAt(i, C.set(RIB[i % RIB.length]).multiplyScalar(1.3));
    this.fly = inst(flyer({ detail:1, pilot:false }), matte()); this.dogs = inst(pom(0), dogMatte(stage.time, { value:calm() ? 0 : .5 }));
    ['#d5843c', '#efe2cc', '#5f5a68'].forEach((c, i) => { for (let j = i; j < SEG; j += 3) this.dogs.setColorAt(j, C.set(c)); });
    this.top = box('#ffd84d'); act.add(this.top); this.glow = new Glows(act, 60);
    this.moon = new THREE.Mesh(moonGeo(), new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1, emissive:'#6a6454', fog:false })); this.moon.position.set(0, 9.2, -9); act.add(this.moon);
    // Uitlaatdamp die over het platform wegrolt.
    this.smoke = mist(act, Array.from({ length:44 }, (_, i) => { const a = i * 2.39996; return { from:[Math.cos(a) * .3, -.5, Math.sin(a) * .3], go:[Math.cos(a) * (2.6 + 2 * rnd(i)), .5 * rnd(i + 9), Math.sin(a) * 1.7], size:[.5, 1.7], pace:.3 + .2 * rnd(i), soft:.75 }; }), { color:'#ffe9cf', shade:'#8c7694' });
    // Vlam met een witte kern en een oranje rand, die naar onderen oplost.
    this.fire = new THREE.Mesh(new THREE.CylinderGeometry(.34, .06, 2.6, 24, 12, true).translate(0, -1.3, 0), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, uniforms:{ t:stage.time },
      vertexShader:'varying vec3 n; varying vec3 v; varying float h; uniform float t; void main(){ h = -position.y / 2.6; vec3 p = position; p.xz *= 1. + .22 * sin(h * 14. - t * 38.) * h; n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(p, 1.); v = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader:'varying vec3 n; varying vec3 v; varying float h; void main(){ float k = pow(abs(dot(normalize(n), normalize(v))), 1.4) * pow(1. - h, 1.1); gl_FragColor = vec4(mix(vec3(1., .38, .06), vec3(1., .93, .7), k * (1. - h)) * k * 1.5, 1.); }' })); act.add(this.fire);
    this.reset();
  }
  reset() { this.V = 0; this.p = null; this.end = 0; }
  // Eindbeeld: rondjes om de maan. Wie het slot overslaat, ziet de raket daar meteen staan.
  after() {
    this.end = this.now;
    if (this.now - this.t0 < this.T.go) { this.t0 = this.now - this.T.land - 6; this.ev = 3; }
  }
  warm(r, cam) { return this.water.warm(r, cam); }
  play([a, b, c], mine, on) {
    this.p = { a, b, c }; this.on = on; this.t0 = null; this.ev = 0; this.V = 0; this.nb = this.nc = this.na = 0;
    const m = mine[1] < b ? mine[1] : 0, T = this.T = {}; this.stop = m;
    T.fly = 1; T.rate = b / 2; T.end = T.fly + 2 + (m ? 1.8 : 0); T.swing = T.end + .35; T.climb = T.swing + .8; T.each = Math.min(1.15, 4 / Math.max(1, a - 1)); T.top = T.climb + T.each * (a - 1); T.lit = T.top + .25; T.go = T.lit + 1; T.land = T.go + 2.1;
    if (calm()) for (const k in T) if (k !== 'rate' && k !== 'each') T[k] = 0;
  }
  // Hondje boven op een vliegtuigje: neus omhoog, bovenkant naar de speler (rz draait naar opzij).
  pilot(i, x, y, s, hop = 0, rz = 0, z = 0, tip = 1) {
    O.position.set(0, 0, 0); O.rotation.set(-Math.PI / 2 - tip, 0, Math.PI); O.scale.setScalar(s); O.updateMatrix(); M.makeRotationZ(rz); M.setPosition(x, y, z + .12); this.fly.setMatrixAt(i, O.matrix.premultiply(M));
    const up = 2.45 * s, lift = Math.sin(tip) * up; O.position.set(x - Math.sin(rz) * lift, y + Math.cos(rz) * lift + hop - s * .5, z + .12 + Math.cos(tip) * up + s * .4); O.rotation.set(0, 0, 0); O.scale.setScalar(s * 3.7); O.updateMatrix(); this.dogs.setMatrixAt(i, O.matrix);
  }
  strip(i, x, y, w, h, turn = 0) { O.rotation.set(0, 0, turn); O.position.set(x, y, -.1); O.scale.set(w, Math.max(.001, h), .12); O.updateMatrix(); this.rib.setMatrixAt(i, O.matrix); }
  update(now, dt, cam) {
    if (!this.p) return;
    this.now = now; this.t0 ??= now;
    const g = this.stage.rect, W = clamp(g.w / Math.min(g.h / 12.6, g.w / 5.6), 5.6, 19), t = now - this.t0 + (calm() ? 9 : 0), { a, b, c } = this.p, T = this.T, clock = calm() ? 3 : now; this.labels = [];
    let d = 0; if (t > T.fly) { const e = (t - T.fly) * T.rate; d = calm() ? b : !this.stop ? Math.min(b, e) : e < this.stop ? e : Math.max(this.stop, Math.min(b, e - 1.8 * T.rate)); }
    const sw = calm() ? 1 : io(clamp((t - T.swing) / .7)), cl = calm() ? a - 1 : clamp((t - T.climb) / T.each, 0, a - 1), top = sw < 1 ? 0 : b * (1 + cl), lit = calm() || t > T.lit;
    const goal = Math.max(2.3, sw < .5 ? b * 10 / (.66 * W) : c * 1.14); this.V = this.V ? toward(this.V, goal, calm() ? 1 : 1 - Math.exp(-dt * 4.5)) : goal;
    const s = 10 / this.V, xs = -.24 * W, xr = .2 * W, f = clamp(b * s / 7, .05, .125);
    const at = (k, when, fn) => { if (this.ev === k && t >= when) { this.ev++; fn(); } };
    const na = calm() ? a : Math.min(a, Math.max(0, Math.floor((t - .1) / .25) + 1)); if (na > this.na) { this.na = na; this.on('a', na); }
    const nb = d >= b ? b : Math.floor(d); if (nb > this.nb) { this.nb = nb; this.on('b', nb); }
    const nc = top >= c ? c : Math.floor(top); if (nc > this.nc && sw === 1) { this.nc = nc; this.on('c', nc); }
    at(0, T.lit, () => { this.on('done'); this.pulse = now; this.glow.add(V(xr, 5, 1), 7, .7, '#fff0b0', .5); }); at(1, T.go, () => { if (!calm()) this.shake = .12; }); at(2, T.land, () => { this.boop = now; this.glow.add(V(xr, 10.5, -8), 4, .6, '#fff0b0', .6); });
    // Linten en piloten.
    const r = d * s, ang = sw * Math.PI / 2; let k = 0; O.rotation.set(0, 0, ang); O.position.set(xs + Math.cos(ang) * r / 2, Math.sin(ang) * r / 2, -.1); O.scale.set(Math.max(.001, r), sw > .5 ? .5 : .3 + sw * .2, .12); O.updateMatrix(); this.rib.setMatrixAt(k++, O.matrix);
    for (let i = 1; i < Math.min(a, SEG); i++) { const q = clamp(cl - i + 1); if (q <= 0) break; this.strip(k++, xs, b * s * (i + q / 2), .5, b * s * q - .05); }
    this.rib.count = k;
    const hop = clamp((now - this.pulse) / .9), j = hop < 1 ? Math.abs(Math.sin(hop * Math.PI * 2)) * (1 - hop) * .5 : 0, m = Math.min(a, SEG);
    for (let i = 0; i < m; i++) {
      if (i >= na) { this.fly.setMatrixAt(i, M.makeScale(0, 0, 0)); this.dogs.setMatrixAt(i, M); continue; }
      if (!i) { const lift = d > 0 && sw < .05 ? .55 : .3 * (1 - sw); this.pilot(0, xs + Math.cos(ang) * r - (sw > .5 ? 0 : .1), Math.sin(ang) * r + lift - (sw > .5 ? .5 : 0) + j, f, j, sw < 1 ? -(1 - sw) * Math.PI / 2 : 0); continue; }
      const q = clamp(cl - i + 1), wait = (i - 1) * Math.min(1, 2.4 / a);
      if (q > 0) this.pilot(i, xs, b * s * (i + q) - .47 + j, f * (.6 + .4 * clamp(q * 4)), j); else this.pilot(i, -W / 2 + .5 + wait * (1 - sw) * .92, sw ? .4 : .4 + (i % 2) * .5, f * .6, calm() ? 0 : Math.abs(Math.sin(now * 5 + i)) * .1);
    }
    if (this.end) for (let i = 0; i < m; i++) { const w = i / m * 6.283 + (calm() ? .5 : (now - this.end) * .55), into = calm() ? 1 : ease(clamp((now - this.end) / 1.4 - i * .12)); this.pilot(i, xr + Math.cos(w) * 2.5, 9.3 + Math.sin(w) * 1.75 - (1 - into) * 7, .165, 0, Math.atan2(Math.cos(w) * 1.75, -Math.sin(w) * 2.5) - Math.PI / 2, -7.6); }
    this.fly.count = this.dogs.count = m; for (const q of [this.rib, this.fly, this.dogs]) q.instanceMatrix.needsUpdate = true;
    if (a <= 6 && sw === 1) for (let i = 0; i < a; i++) if (cl >= i) this.labels.push({ p:V(xs, LIFT + b * s * (i + .5) - .15, .1), t:`${b} m`, c:'pill' });
    // De raket staat er al, in het donker. Klopt de som, dan gaan de schijnwerpers aan.
    const go = calm() ? (this.end ? 9 : 0) : Math.max(0, t - T.go), e = clamp(go / 2.1), q = io(e ** 1.25), big = c * s * (calm() ? 1 : ease(clamp((t - T.swing - .2) / .5)) || .001), there = sw > .3, { all } = this.pad;
    this.light = calm() ? 1 : (this.light ?? 0) + ((lit ? 1 : 0) - (this.light ?? 0)) * (1 - Math.exp(-dt * 9)); this.floods.forEach((l, i) => { l.intensity = this.power[i] * (.4 + .6 * this.light); }); const gone = this.end ? clamp((now - this.end) / .9) : 0; this.beams.power.value = this.light * (1 - gone); this.beams.mesh.visible = this.beams.power.value > .01; this.beams.aim(clock);
    this.rocket.visible = there; all.visible = there && (gone < 1 || !this.end); all.scale.setScalar(big / TALL); const foot = FOOT + GROUND * big / TALL; all.position.set(xr, foot - gone * gone * 12, 0); // aan het eind zakt de toren uit beeld
    this.rocket.scale.setScalar(big + (1.3 - big) * q); this.rocket.position.set(xr + Math.sin(e * Math.PI) * .5 + (go && e < .4 ? Math.sin(now * 60) * .03 : 0), foot + (10.2 + LIFT - foot) * q, -9 * q);
    const fs = this.rocket.scale.x / 9; this.fire.visible = go > .1 && e < 1; this.fire.position.copy(this.rocket.position); this.fire.position.y -= LIFT; this.fire.scale.set(fs, fs * (.8 + Math.sin(now * 50) * .2), fs);
    const bo = clamp((now - (this.boop ?? -9)) / .5); this.moon.scale.set(1 + Math.sin(bo * Math.PI) * .06, 1 - Math.sin(bo * Math.PI) * .08, 1).multiplyScalar(1.25); this.moon.rotation.y = calm() ? 0 : now * .05; this.moon.position.x = this.mx = xr;
    const steam = calm() ? 0 : clamp(go / .3) * clamp((5.5 - go) / 2.5); this.smoke.mesh.visible = steam > .01; this.smoke.uniforms.power.value = steam; this.smoke.mesh.position.x = xr; this.smoke.mesh.scale.setScalar(.25 + .75 * ease(clamp(go / 1.6)));
    this.cold.uniforms.time.value = this.smoke.uniforms.time.value = this.sky.time.value = this.water.uniforms.time.value = clock; this.cold.uniforms.power.value = (1 - e) * this.light;
    this.top.visible = lit && e < .02 && !this.end; this.top.position.set((xs + xr) / 2, c * s + .02, .2); this.top.scale.set(xr - xs + 1.7, .09, .05);
    this.glow.update(now, cam);
  }
  view() {
    // Richt de camera op de baan van de piloten, voor de maan.
    if (this.end) return { look:V(this.mx, LIFT + 9.24, -7.6), dir:V(0, -.3, 1), fitH:6.4, fitW:7.6, snap:2.6 };
    return { look:V(0, 5.2, 0), dir:V(0, -.07, 1), fitH:12.6, fitW:5.6, snap:9 };
  }
}
