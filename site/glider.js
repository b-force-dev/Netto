// Hoe lang bleef het in de lucht? Een gevouwen blaadje zweeft door een oude gymzaal. Meer seconden: hoger, en meer rondjes van het lint.
import * as THREE from 'three';
import { makePaper, makeTrail } from './paperplane.js';
import { Hall, SUN, sunAt } from './paperhall.js';
import { Aloft, WINDOW, aloftPieces } from './paperaloft.js';
import { V, clamp, calm } from './worlds.js';
import { gently } from './slow.js';

const mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2, OUT = Math.log(300); // daarna is het door een raam naar buiten
const CX = 1.1, CZ = -3.1, A = -.5; // midden van de cirkels, en waar het vliegtuigje nu is
const lift = h => .55 + 7 * smooth(-.6, 1, h / OUT) ** 1.15, turns = n => 13 * n / (n + 85);
const T = V(), U = V(), F = V(), R = V(), Y = V(), M = new THREE.Matrix4(), QB = new THREE.Quaternion();

export class PaperWorld {
  constructor(stage) {
    this.stage = stage; this.shake = 0; this.labels = [];
    const s = this.scene = this.inside = new THREE.Scene(); s.background = new THREE.Color('#2b4a78');
    this.hall = new Hall(s);
    this.plane = makePaper(); s.add(this.plane.mesh); this.plane.mesh.scale.setScalar(1.3); this.hall.under.size.value = 1.3; this.plane.uniforms.sun.value.copy(SUN);
    this.hall.dip(this.plane.mesh);
    this.trail = makeTrail(s);
    // Een zachte flits van zonlicht op het moment dat het door het raam gaat.
    this.flash = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent:true, depthTest:false, depthWrite:false, uniforms:{ a:{ value:0 } }, vertexShader:'void main(){ gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader:'uniform float a; void main(){ gl_FragColor = vec4(1., .87, .68, a); }' }));
    this.flash.frustumCulled = false; this.flash.renderOrder = 20; s.add(this.flash);
    this.look = V();
    this.reset();
  }
  reset() { this.n = 0; this.h = 0; this.life = 0; }
  set(n) { this.n = n; }
  warm(r, cam) { return this.hall.warm(r, cam); }
  // Binnen en buiten zijn twee beelden. Buiten wordt in stilte klaargezet zodra de zaal er staat.
  async later(stage) {
    if (this.asked) return;
    this.asked = true;
    await gently(aloftPieces);
    const aloft = this.aloft = new Aloft();
    this.outside = { scene:aloft.scene, update:t => aloft.update(3, t) };
    stage.rehearse(this.outside);
  }
  swap(out) {
    if (out) { this.stage.hurry = true; this.later(this.stage); }
    out &&= !!this.outside?.drawn; // nog niet klaar: dan wacht het vliegtuigje even onder de kap
    const to = out ? this.aloft.scene : this.inside; if (to === this.scene) return;
    this.scene = to; to.add(this.plane.mesh, this.trail.mesh, this.flash); this.jump = true; this.flash.material.uniforms.a.value = calm() ? 0 : .7;
  }
  // Buiten: uit het open raam van de zaal, en dan in ruime rondjes omhoog.
  climb(v, out) {
    const o = this.aloft, u = (1 - v) / .7, far = u * TAU * 3.1, a = A + far, r = 1.6 + .25 * Math.sin(far * .4), k = smooth(-.04, .62, v);
    out.set((Math.sin(a) * r - Math.sin(A) * 1.6) * 1.1 - .3 - .5 * Math.sin(far * .19), -3.9 * u, (Math.cos(A) * 1.6 - Math.cos(a) * r) * .9);
    return out.lerp(R.set(WINDOW.x, WINDOW.y, WINDOW.z).multiplyScalar(o.size).setY(WINDOW.y * o.size - o.deep), 1 - k);
  }
  // Plek op de baan. v = 0: net los uit de hand, v = 1: nu.
  route(h, v, out) {
    const n = Math.exp(h), far = turns(n) * TAU * (1 - v), a = A + far, top = lift(h);
    const r = 2.75 + .5 * Math.sin(far * .37 + .6) - .3 * Math.sin(.6), y = mix(1.5, top, v ** .92) + Math.sin(far * .83) * .22 * (1 - v);
    out.set(CX + Math.sin(a) * r * 1.12 + .35 * Math.sin(far * .21) + .5 * Math.sin(far * .13), Math.max(.4, y), CZ - Math.cos(a) * r + .45 * Math.sin(far * .17));
    const drop = smooth(1.25, .5, h);
    if (drop) { // meteen weer op de grond: een korte boog
      const x = mix(4.2, .5, v), z = mix(-5.6, -3.6, v), b = mix(1.9, .3, v * v) + Math.sin(v * Math.PI) * .75;
      out.lerp(R.set(x, b, z), drop);
    }
    return out;
  }
  update(now, dt) {
    const still = calm(), t = still ? 4 : now, k = rate => still || !dt ? 1 : 1 - Math.exp(-dt * rate), n = this.n;
    const goal = n ? Math.log(n) : 0; this.trail.uniforms.wide.value = mix(.08, .13, this.slim());
    if (n && this.life < .02) this.h = still ? goal : Math.min(goal, 1.2);
    this.h += (goal - this.h) * k(7); this.life += ((n ? 1 : 0) - this.life) * k(5);
    this.flash.material.uniforms.a.value *= still ? 0 : Math.exp(-dt * 8); this.flash.visible = this.flash.material.uniforms.a.value > .01;
    this.swap(n > 0 && this.h > OUT - .02 && goal >= OUT - .001);
    if (this.scene !== this.inside) return this.fly(t, k);
    const h = Math.min(this.h, OUT), life = this.life, hurt = smooth(1.25, .15, this.h) * life, land = smooth(1.25, .5, this.h) * life;
    this.hall.time.value = t;
    // Waar het vliegtuigje is, en waarheen het kijkt.
    const p = this.route(h, 1, U), q = this.route(h, .985, T); F.copy(p).sub(q).normalize();
    F.y = F.y * .5 + .02; F.normalize();
    const air = 1 - land, bob = still ? 0 : air;
    p.y += Math.sin(t * 1.1) * .07 * bob; p.x += Math.sin(t * .53) * .1 * bob;
    let bank = -.66 + Math.sin(t * .8) * .06 * bob;
    // Niets ingevuld: groot vooraan, recht in het licht.
    p.lerp(R.set(.3 + Math.sin(t * .5) * .08, 3.5 + Math.sin(t * .9) * .07, -5.4), 1 - life);
    F.lerp(R.set(-.78, .06, .62), 1 - life).normalize(); bank = mix(-.62 + Math.sin(t * .7) * .05, bank, life);
    if (land) { F.lerp(R.set(-.8, -.03, .6), land).normalize(); bank = mix(bank, -.3, land); p.y = mix(p.y, .24, land); }
    const m = this.plane.mesh; R.crossVectors(Y.set(0, 1, 0), F).normalize(); Y.crossVectors(F, R);
    m.quaternion.setFromRotationMatrix(M.makeBasis(R, Y, F)).multiply(QB.setFromAxisAngle(V(0, 0, 1), bank)); m.position.copy(p);
    this.plane.hurt(hurt);
    this.plane.uniforms.lit.value = mix(mix(.7, 1.25, sunAt(p)), mix(2, 2.5, sunAt(p)), life);
    const u = this.hall.under; u.plane.value.copy(p); u.way.value.set(F.x, F.z).normalize();
    // Het lint: alleen opnieuw rekenen als er iets beweegt.
    const tr = this.trail; tr.mesh.visible = life > .02; tr.uniforms.power.value = life;
    if (tr.mesh.visible) { const off = V().copy(p).sub(this.route(h, 1, T)).addScaledVector(F, -.95); tr.draw((v, o) => { this.route(h, v, o).addScaledVector(off, v ** 12); }, 60 + turns(Math.exp(h)) * 46); }
  }
  fly(t) {
    const o = this.aloft, m = this.plane.mesh, still = calm() ? 0 : 1; o.update(Math.max(OUT, this.h) / Math.LN10, t);
    m.position.set(Math.sin(t * .5) * .1 * still, Math.sin(t * .9) * .08 * still, 0);
    F.set(-.74, .1 + Math.sin(t * .6) * .03 * still, .66).normalize(); R.crossVectors(Y.set(0, 1, 0), F).normalize(); Y.crossVectors(F, R);
    m.quaternion.setFromRotationMatrix(M.makeBasis(R, Y, F)).multiply(QB.setFromAxisAngle(V(0, 0, 1), -.4 + Math.sin(t * .7) * .06 * still));
    this.plane.hurt(0); this.plane.uniforms.lit.value = 1.5;
    const tr = this.trail; tr.mesh.visible = true; tr.uniforms.power.value = 1; const off = V().copy(m.position).addScaledVector(F, -.95);
    tr.draw((v, q) => { this.climb(v, q).addScaledVector(off, v ** 10); }, 420);
  }
  // Bij het resultaat staat dit in een smalle strook: dan dichterbij, met een dikker lint.
  slim() { const { w, h } = this.stage.rect; return smooth(.85, .62, w / h); }
  view() {
    const thin = this.slim();
    const snap = this.jump ? 1e4 : 3.4; this.jump = false;
    if (this.scene !== this.inside) return { look:this.look.set(.1, -1.15, 0), dir:V(-.06, .2, 1), fitH:6.2, fitW:mix(4.6, 3.6, thin), snap };
    const h = this.n ? Math.min(Math.log(this.n), OUT) : 0, tall = this.high ? 1 : 0;
    if (!this.n) return { look:this.look.set(.2, 3.35, -5.4), dir:V(-.1, .16, 1), fitH:3.7, fitW:3.05, snap };
    const low = smooth(1.6, .5, h), y = lift(h), k = clamp(h / OUT);
    const x = mix(.9, 1, low);
    return { look:this.look.set(mix(x, .25, thin * (1 - low)), mix(mix(y - .4, y - 1.9, k), mix(.55, .75, tall), low), mix(CZ, -3.6, low)), dir:V(mix(.24, -.1, low), mix(mix(.3, .25, k), .62, low), 1), fitH:mix(mix(mix(5.4, 7.4, k), 4.2, low), 5, thin), fitW:mix(mix(mix(6, 7.2, k), 4.2, low), 3.7, thin), snap };
  }
}
