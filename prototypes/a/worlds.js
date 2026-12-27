import * as THREE from 'three';
import { puppyGeo, dogMaterial, makeTia, concordeGeo, boltGeo, glowTexture, makeEarth, makeHalo, makeStars, toon, cloudGeo } from './models.js';
import * as snd from './sound.js';

export const CAP = 5000;          // zoveel dingen tekenen we echt; daarboven zeggen we het eerlijk
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => CALM.matches;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const ease = t => 1 - (1 - t) ** 3, io = t => t * t * (3 - 2 * t);
const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const UP = V(0, 1, 0), O = new THREE.Object3D(), M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const X = V(), Y = V(), Z = V(), T = V(), T2 = V(), C = new THREE.Color(), S1 = V();

function lights(scene, sky, ground, key = 2.4) {
  scene.add(new THREE.HemisphereLight(sky, ground, 1.5));
  const d = new THREE.DirectionalLight('#fff4de', key); d.position.set(-4, 9, 7); scene.add(d);
}
// Zet iets op een bol: omhoog langs de normaal, met de neus in de richting van fwd.
function stand(m, pos, up, fwd, s) {
  Y.copy(up).normalize(); X.crossVectors(Y, fwd).normalize(); Z.crossVectors(X, Y);
  return m.makeBasis(X, Y, Z).scale(S1.setScalar(s)).setPosition(pos);
}

/* ---------- toneel ---------- */
export class Stage {
  constructor(canvas) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.cam = new THREE.PerspectiveCamera(36, 1, .1, 900);
    this.rect = { x: 0, y: 0, w: 1, h: 1 }; this.cur = null; this.now = 0; this.speed = 1; this.timers = [];
    this.pr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.time = { value: 0 };
    addEventListener('resize', () => this.resize()); this.resize();
    let last = performance.now();
    const loop = t => {
      requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t;
      this.slow = raw > .034 ? this.slow + 1 : Math.max(0, this.slow - 2);
      if (this.slow > 45 && this.pr > 1) { this.pr = Math.max(1, this.pr - .35); this.slow = 0; this.resize(); }
      this.step(Math.min(raw, .1));
    };
    requestAnimationFrame(loop);
  }
  resize() { this.W = innerWidth; this.H = innerHeight; this.r.setPixelRatio(this.pr); this.r.setSize(this.W, this.H, false); this.cam.aspect = this.W / this.H; }
  show(world) { this.world = world; this.cur = null; }
  wait(s) { return new Promise(r => this.timers.push([this.now + s, r])); }
  clearTimers() { this.timers = []; }
  step(dt) {
    const d = dt * this.speed; this.now += d; this.time.value = this.now;
    const due = this.timers.filter(t => t[0] <= this.now);
    if (due.length) { this.timers = this.timers.filter(t => t[0] > this.now); due.forEach(t => t[1]()); }
    const w = this.world; if (!w) return; w.high = this.rect.h > this.rect.w * .95;
    w.update(this.now, d, this.cam);
    const v = w.view(), g = this.rect, H = this.H, tan = Math.tan(this.cam.fov * Math.PI / 360);
    const goal = { look: v.look, dir: v.dir, d: v.R / (tan * Math.min(g.w, g.h * (v.tall || 1)) / H), cx: g.x + g.w / 2, cy: g.y + g.h / 2 };
    if (!this.cur) this.cur = { look: goal.look.clone(), dir: goal.dir.clone(), d: goal.d * (calm() ? 1 : 1.35), cx: goal.cx, cy: goal.cy };
    const k = calm() ? 1 : 1 - Math.exp(-dt * (v.snap || 3.2)), c = this.cur;
    c.look.lerp(goal.look, k); c.dir.lerp(goal.dir, k); for (const p of ['d', 'cx', 'cy']) c[p] += (goal[p] - c[p]) * k;
    this.cam.position.copy(c.look).addScaledVector(T.copy(c.dir).normalize(), c.d);
    if (w.shake > .001 && !calm()) { this.cam.position.x += Math.sin(this.now * 71) * w.shake; this.cam.position.y += Math.cos(this.now * 83) * w.shake; w.shake *= Math.exp(-dt * 4); }
    this.cam.far = Math.max(300, c.d * 6); this.cam.lookAt(c.look);
    this.cam.setViewOffset(this.W, H, this.W / 2 - c.cx, H / 2 - c.cy, this.W, H); // midden van het vrije stuk scherm
    this.r.render(w.scene, this.cam);
  }
}

/* ---------- lichtvlekken ---------- */
class Glows {
  constructor(scene, cap = 500) {
    this.m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTexture(), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }), cap);
    this.m.frustumCulled = false; this.a = Array(cap).fill(null); this.i = 0; this.cap = cap;
    for (let i = 0; i < cap; i++) { this.m.setMatrixAt(i, ZERO); this.m.setColorAt(i, C.set(0)); } scene.add(this.m);
  }
  add(p, size, life, color = '#ffe27a', amp = 1) { this.a[this.i] = { p: p.clone(), size, life, born: null, color, amp }; this.i = (this.i + 1) % this.cap; }
  update(now, cam) {
    this.a.forEach((g, i) => { if (!g) return; g.born ??= now; const k = (now - g.born) / g.life;
      if (k >= 1) { this.a[i] = null; this.m.setMatrixAt(i, ZERO); return; }
      O.position.copy(g.p); O.quaternion.copy(cam.quaternion); O.scale.setScalar(g.size * (.55 + .45 * ease(k))); O.updateMatrix(); this.m.setMatrixAt(i, O.matrix);
      this.m.setColorAt(i, C.set(g.color).multiplyScalar(g.amp * (1 - k) ** 1.6)); });
    this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true;
  }
}

/* ---------- 1. bliksem op aarde ---------- */
const R = 3;
export class EarthWorld {
  constructor() {
    this.scene = new THREE.Scene(); this.scene.background = C.set('#0c1156').clone(); this.shake = 0;
    lights(this.scene, '#b9c4ff', '#2a2f8a');
    this.earth = makeEarth(R); this.earth.rotation.set(.18, -1.35, 0); this.scene.add(this.earth, makeHalo(R), this.stars = makeStars());
    this.bolts = new THREE.InstancedMesh(boltGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), 3000);
    this.bolts.frustumCulled = false; this.bolts.count = 0; this.scene.add(this.bolts);
    this.glow = new Glows(this.scene); this.list = []; this.stuck = []; this.rate = 0; this.acc = 0; this.seq = 0; this.total = 0; this.frozen = false;
  }
  reset() { this.list = []; this.stuck = []; this.rate = 0; this.acc = 0; this.total = 0; this.frozen = false; }
  set(n) {
    if (calm()) { this.stuck = Array.from({ length: Math.min(n, 1500) }, (_, i) => ({ dir: this.dir((i + .5) / Math.min(n, 1500), i * .381966, 1.2), size: clamp(1.25 * n ** -.19, .24, 1.25), life: 1e9, born: -9, tilt: (rnd(i) - .5) * .7 })); return; } // zonder geknipper
    if (n && !this.rate) this.acc = .99; this.rate = n;
  }
  // punt op de kant van de aarde die je ziet
  dir(a, b, spread = 1.12) { const t = Math.acos(1 - a * (1 - Math.cos(spread))), p = b * Math.PI * 2; return V(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p) + .12, Math.cos(t)).normalize(); }
  strike(dir, size, life, now, amp = 1) {
    const b = { dir, size, life, born: now, tilt: (rnd(this.seq * 3.3) - .5) * .7 }; this.seq++;
    this.glow.add(T.copy(dir).multiplyScalar(R + .1), size * 2.6, calm() ? 1.2 : .5, '#ffd64a', amp * (calm() ? .5 : 1)); return b;
  }
  stick(i, n) { const order = (i * 17) % n; this.stuck.push(this.strike(this.dir((order + .5) / n, order * .381966, 1.2), .62, 1e9, this.now)); snd.zap(rnd(i)); if (i % 5 === 0) snd.thunder(.45); }
  update(now, dt, cam) {
    this.now = now; if (!this.frozen && !calm()) this.earth.rotation.y += dt * .035;
    const n = this.rate;
    if (n) {
      this.acc += n * dt; const size = clamp(1.25 * n ** -.19, .24, 1.25), life = n > 900 ? .32 : n > 6 ? .42 : .8;
      let k = Math.floor(this.acc); this.acc -= k; this.total += k; k = Math.min(k, 260);
      for (let i = 0; i < k; i++) this.list.push(this.strike(this.dir(Math.random(), Math.random()), size, life, now - Math.random() * Math.min(dt, .03), clamp(7 / n ** .55, .05, 1)));
      if (k) { snd.zap(Math.random()); if (n < 8 || Math.random() < .12) snd.thunder(n < 8 ? .8 : .5); }
    }
    this.list = this.list.filter(b => now - b.born < b.life);
    let j = 0;
    for (const b of [...this.stuck, ...this.list]) {
      if (j >= 3000) break; const age = now - b.born, inn = clamp(age / .09), out = b.life > 1e8 ? 1 : clamp((b.life - age) / .16);
      Y.copy(b.dir).multiplyScalar(.75).add(UP).normalize(); X.crossVectors(Y, Z.set(0, 0, 1)).normalize(); Z.crossVectors(X, Y);
      M.makeBasis(X, Y, Z); O.rotation.set(0, 0, b.tilt * .5); O.position.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); M.multiply(O.matrix);
      const s = b.size * (1 + .35 * Math.max(0, 1 - age / .22)) * out;
      M.scale(T2.set(s, s * (.4 + .6 * inn), s)); T.copy(b.dir).multiplyScalar(R + .02 + (1 - inn) * 1.4); M.setPosition(T); this.bolts.setMatrixAt(j++, M);
    }
    this.bolts.count = j; this.bolts.instanceMatrix.needsUpdate = true; this.glow.update(now, cam); this.stars.rotation.y = now * .004;
  }
  view() { return { look: V(0, .12, 0), dir: V(0, .1, 1), R: 3.75 }; }
}

/* ---------- menigte: puppy's of vliegtuigen, tot 5000 ---------- */
class Crowd {
  constructor(scene, hi, lo, mat, tint, place, shade) {
    if (shade) { this.sh = new THREE.InstancedMesh(new THREE.CircleGeometry(.62, 18).rotateX(-Math.PI / 2), shade, CAP); this.sh.frustumCulled = false; this.sh.count = 0; scene.add(this.sh); }
    this.tint = tint; this.place = place; this.n = 0; this.max = 0; this.now = 0; this.hiMax = 260;
    this.hi = new THREE.InstancedMesh(hi, mat, this.hiMax); this.lo = new THREE.InstancedMesh(lo, mat, CAP);
    for (const m of [this.hi, this.lo]) { m.frustumCulled = false; m.count = 0; for (let i = 0; i < m.instanceMatrix.count; i++) m.setColorAt(i, tint(i)); scene.add(m); }
    this.born = new Float32Array(CAP); this.died = new Float32Array(CAP).fill(-1); this.done = new Uint8Array(CAP);
  }
  set(n, spread = .5) {
    n = Math.min(n, CAP); const add = n - this.n;
    for (let i = this.n; i < n; i++) { this.born[i] = this.now + (add > 1 ? spread * (i - this.n) / add + rnd(i) * .12 : 0); this.died[i] = -1; this.done[i] = 0; }
    for (let i = n; i < this.n; i++) { this.died[i] = this.now + rnd(i) * spread * .6; this.done[i] = 0; }
    this.max = Math.max(this.max, this.n, n); this.n = n;
  }
  clear() { this.n = this.max = 0; this.hi.count = this.lo.count = 0; if (this.sh) this.sh.count = 0; }
  dirty() { this.done.fill(0); }
  update(now) {
    this.now = now; const low = this.max > this.hiMax, m = low ? this.lo : this.hi;
    if (low !== this.wasLow) { this.dirty(); this.wasLow = low; (low ? this.hi : this.lo).count = 0; }
    let top = 0, touched = false;
    for (let i = 0; i < this.max; i++) {
      if (this.done[i]) { if (this.done[i] === 1) top = i + 1; continue; }
      touched = true; let s = 1; const age = now - this.born[i];
      if (this.died[i] >= 0) { s = 1 - clamp((now - this.died[i]) / .22); if (s === 0) { this.done[i] = 2; m.setMatrixAt(i, ZERO); this.sh?.setMatrixAt(i, ZERO); continue; } s *= 1.12; }
      if (age < 0) { m.setMatrixAt(i, ZERO); this.sh?.setMatrixAt(i, ZERO); top = i + 1; continue; }
      if (this.place(i, age, O) && this.died[i] < 0) this.done[i] = 1;
      O.scale.multiplyScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); top = i + 1;
      if (this.sh) { const k = s / (1 + O.position.y * .35); O.position.y = .025 + i * 1e-6; O.rotation.x = 0; O.scale.set(k * .85, 1, k * 1.05); O.updateMatrix(); this.sh.setMatrixAt(i, O.matrix); }
    }
    this.max = Math.max(top, this.n); m.count = this.max; if (touched) m.instanceMatrix.needsUpdate = true;
    if (this.sh) { this.sh.count = this.max; if (touched) this.sh.instanceMatrix.needsUpdate = true; }
  }
}

/* ---------- 2. het nest ---------- */
const COATS = ['#8391ab', '#9b5638', '#d39a5c', '#4d4f63', '#b8765a', '#a3aec2'];
const pup = (() => { // plekken rond de moeder, in een zonnebloemspiraal
  const a = new Float32Array(CAP * 3); let i = 0, j = 0;
  while (i < CAP) { const r = Math.sqrt(8.6 + j * .5), t = j * 2.399963 + 1.15; j++; const x = Math.sin(t) * r, z = Math.cos(t) * r;
    if (z < 1 && z > -7 && Math.abs(x) < 2.1) continue; a.set([x, z + .3, (rnd(i) - .5) * 1.5 - x * .035], i * 3); i++; }
  return a;
})();
const pupR = n => n ? Math.hypot(pup[(Math.min(n, CAP) - 1) * 3], pup[(Math.min(n, CAP) - 1) * 3 + 1]) : 2.4;

export class PuppyWorld {
  constructor(time) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#ffd23f'); s.fog = new THREE.Fog('#ffd23f', 60, 220); this.shake = 0;
    lights(s, '#ffffff', '#e89a2e', 2.1);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, .3, 56), toon({ vertexColors: false, color: '#ff6a4d' })); floor.position.set(0, -.13, -.35); floor.scale.set(.8, 1, .86); s.add(floor);
    this.tia = makeTia(); this.tia.group.position.set(0, .02, -.2); s.add(this.tia.group);
    const mat = this.mat = dogMaterial(time, this.lively = { value: calm() ? 0 : 1 }), hi = puppyGeo(false), lo = puppyGeo(true), tint = i => C.set(COATS[Math.floor(rnd(i * 1.3) * COATS.length)]);
    const put = (i, o) => { o.position.set(pup[i * 3], 0, pup[i * 3 + 1]); o.rotation.set(0, pup[i * 3 + 2], 0); o.scale.setScalar(.92 + rnd(i * 7) * .2); };
    const shade = new THREE.MeshBasicMaterial({ color: '#e3a81c' }), ts = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ee5b40' })); ts.position.set(0, .03, -.2); ts.scale.set(1.5, 1, 2.35); s.add(ts);
    // gok: uit de lucht gevallen. Echt: een voor een onder moeder vandaan getuimeld.
    this.guess = new Crowd(s, hi, lo, mat, tint, (i, t, o) => { put(i, o); if (calm() || t > .85) return true;
      const k = t / .42, y = k < 1 ? (1 - k * k) * 9 : Math.abs(Math.sin((t - .42) / .43 * Math.PI)) * .7; o.position.y = y; if (k >= 1) o.scale.y *= 1 - .25 * Math.max(0, 1 - (k - 1) * 5); return false; }, shade);
    this.real = new Crowd(s, hi, lo, mat, tint, (i, t, o) => { put(i, o); if (calm() || t > .95) return true;
      const k = clamp(t / .62), e = k; o.position.x *= e; o.position.z = -1.2 + (o.position.z + 1.2) * e; o.position.y = k < 1 ? 1.2 * (1 - k) + Math.sin(k * Math.PI) * 3.1 : Math.sin((t - .62) / .33 * Math.PI) * .45; if (k < 1) o.rotation.x = k * Math.PI * 2; o.scale.multiplyScalar(.45 + .55 * k); return false; }, shade);
    this.ghost = new Crowd(s, hi, lo, toon(), () => C.set('#c98f00'), (i, t, o) => { put(i, o); return true; });
    this.ghost.hi.material = this.ghost.lo.material = new THREE.MeshBasicMaterial({ color: '#e0a400' });
    this.shock = 0;
  }
  reset() { this.guess.clear(); this.real.clear(); this.ghost.clear(); this.mode = 'guess'; this.gone = false; }
  set(n) { const o = this.guess.n; this.guess.set(n, clamp(n / 60, .15, 1.2)); if (n > o) { const k = Math.min(n - o, 9); for (let i = 0; i < k; i++) setTimeout(() => snd.squeak(), 330 + i * 70); } else if (n < o) snd.poof(); }
  freeze() { const n = this.guess.n; this.guess.set(0, .3); this.ghost.set(n, 0); this.mode = 'real'; }
  add(i) { this.real.set(i + 1); if (i < this.ghost.n) { this.ghost.died[i] = this.now + .5; this.ghost.done[i] = 0; } snd.squeak(rnd(i)); this.bump = this.now; }
  poof() { if (this.ghost.max > this.real.n) snd.poof(); for (let i = 0; i < this.ghost.max; i++) if (this.ghost.done[i] !== 2 && this.ghost.died[i] < 0) { this.ghost.died[i] = this.now + rnd(i) * .7; this.ghost.done[i] = 0; } this.ghost.n = 0; this.gone = true; }
  update(now, dt, cam) {
    this.now = now; this.lively.value = calm() ? 0 : 1; for (const c of [this.guess, this.real, this.ghost]) c.update(now);
    const n = this.mode === 'real' ? this.real.n : this.guess.n, w = clamp(Math.log10(n + 1) / 2.2); this.shock += (w - this.shock) * .06;
    const far = cam.position.length(); this.scene.fog.near = far * 1.02; this.scene.fog.far = far * 1.55 + 4;
    const t = this.tia; t.lids.forEach(l => l.rotation.x = .95 - 1.75 * this.shock);
    if (!calm()) { t.head.rotation.y = Math.sin(now * .6) * .22; t.head.rotation.z = Math.sin(now * .43) * .06; t.head.rotation.x = .1 - this.shock * .16 + Math.sin(now * 1.3) * .03;
      const b = clamp((now - (this.bump ?? -9)) / .3); t.group.scale.set(1 + .05 * Math.sin(b * Math.PI), 1 - .07 * Math.sin(b * Math.PI), 1); }
  }
  view() {
    const n = this.mode === 'real' ? Math.max(this.real.n, this.gone ? 0 : Math.min(this.ghost.n, 60)) : this.guess.n, full = Math.max(2.9, pupR(n) + .75), r = full < 11 ? full : 11 + (full - 11) * .3, sea = clamp((full - 11) / 25);
    return { look: V(0, r < 6 ? .75 : .2, r < 6 ? .2 : 0), dir: V(0, (r < 6 ? .5 : .72) + (this.high ? (r < 4 ? .12 : .42) * (1 - sea) : 0) - sea * .3, 1), R: r * (this.high ? .97 : 1), tall: this.high ? 1 : 1.35 };
  }
}

/* ---------- 3. de vloot ---------- */
const jet = (() => { // V-formatie, van het midden naar buiten gevuld
  const a = new Float32Array(CAP * 3); let row = 0, k = 0;
  for (let i = 0; i < CAP; i++) { const odd = row % 2 === 0, c = odd ? Math.ceil(k / 2) * (k % 2 ? 1 : -1) : (Math.floor(k / 2) + .5) * (k % 2 ? -1 : 1);
    a.set([c * 2.15, row * .16 - Math.abs(c) * .03, -row * 2.75], i * 3); if (++k > row) { row++; k = 0; } }
  return a;
})();
export const jetRows = n => Math.ceil((Math.sqrt(8 * Math.min(n, CAP) + 1) - 1) / 2);

export class JetWorld {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#a8385f', 90, 420); this.shake = 0;
    lights(s, '#ffe3d0', '#c65a8a', 2.6);
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false,
      vertexShader: 'varying float h; void main(){ h = position.y*.5+.5; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: 'varying float h; void main(){ vec3 a = vec3(.98,.52,.36), b = vec3(.80,.24,.36), c = vec3(.27,.12,.42); gl_FragColor = vec4(h < .5 ? mix(a,b,h*2.) : mix(b,c,h*2.-1.), 1.); }' }));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1; s.add(this.sky);
    this.clouds = new THREE.InstancedMesh(cloudGeo(), toon({ vertexColors: false, color: '#ec7a68' }), 90); this.clouds.frustumCulled = false; s.add(this.clouds);
    const mat = this.mat = toon(), hi = concordeGeo(false), lo = concordeGeo(true), put = (i, o) => { const t = this.split ? io(clamp((this.now - this.split - rnd(i) * .3) / 1.6)) : 0;
      let x = jet[i * 3], y = jet[i * 3 + 1], z = jet[i * 3 + 2];
      if (t) { const [a, b, c] = this.parts(i); x += (a - x) * t; y += (b - y) * t; z += (c - z) * t; }
      o.position.set(x, y + (calm() ? 0 : Math.sin(this.now * 1.6 + i * 1.7) * .07), z); o.rotation.set(-.03, 0, calm() ? 0 : Math.sin(this.now * 1.1 + i * 2.1) * .05); o.scale.setScalar(1); };
    const fly = (i, t, o) => { put(i, o); if (calm()) return !this.split; const k = clamp(t / 1.1), e = ease(k); o.position.z -= (1 - e) * 55; o.position.y -= (1 - e) * 5; o.position.x += Math.sin(e * Math.PI) * (i % 2 ? 3 : -3) * (1 - e); o.rotation.z += Math.sin(k * Math.PI) * (i % 2 ? -.8 : .8); return i > 300 && k >= 1; };
    const white = () => C.set('#ffffff');
    this.guess = new Crowd(s, hi, lo, mat, white, fly); this.real = new Crowd(s, hi, lo, mat, white, fly);
    this.ghost = new Crowd(s, hi, lo, mat, white, (i, t, o) => { put(i, o); return true; });
    this.ghost.hi.material = this.ghost.lo.material = new THREE.MeshBasicMaterial({ color: '#8d2a5c' });
    this.cl = Array.from({ length: 90 }, (_, i) => ({ x: (rnd(i) - .5) * 150, z: rnd(i + 500) * 200, s: 1.2 + rnd(i + 900) * 1.9 })); this.warm = 0;
  }
  // 7 links, 7 rechts, en 6 die nooit in dienst kwamen achteraan
  parts(i) { if (i < 14) { const j = i % 7, side = i < 7 ? -1 : 1, c = Math.ceil(j / 2) * (j % 2 ? 1 : -1); return [side * 5.1 + c * 1.35, 0, -Math.abs(c) * 2.3]; } const j = i - 14; return [(j - 2.5) * 2.1, -.2, -13]; }
  reset() { this.guess.clear(); this.real.clear(); this.ghost.clear(); this.mode = 'guess'; this.split = 0; this.gone = false; for (let i = 0; i < 20; i++) this.real.hi.setColorAt(i, C.set('#fff')); this.real.hi.instanceColor.needsUpdate = true; }
  set(n) { const o = this.guess.n; this.guess.set(n, clamp(n / 40, .1, 1.3)); if (n > o) snd.whoosh(1); else if (n < o) snd.poof(); }
  freeze() { const n = this.guess.n; this.guess.set(0, .3); this.ghost.set(n, 0); this.mode = 'real'; }
  add(i) { this.real.set(i + 1); if (i < this.ghost.n) { this.ghost.died[i] = this.now + .55; this.ghost.done[i] = 0; } snd.whoosh(.8); }
  poof() { PuppyWorld.prototype.poof.call(this); }
  service() { this.split = this.now; this.real.dirty(); for (let i = 14; i < 20; i++) this.real.hi.setColorAt(i, C.set('#a87f9c')); this.real.hi.instanceColor.needsUpdate = true; snd.whoosh(1); }
  update(now, dt, cam) {
    this.now = now; for (const c of [this.guess, this.real, this.ghost]) c.update(now);
    const f = this.view().R, sc = Math.max(1, f / 13);
    this.cl.forEach((c, i) => { if (!calm()) c.z -= dt * 13; if (c.z < 0) c.z += 200; const q = sc * c.s * Math.min(1, c.z / 14, (200 - c.z) / 14); O.position.set(c.x * sc, (-13 - c.s) * sc, (c.z - 168) * sc); O.rotation.set(0, i, 0); O.scale.set(q * 1.5, q, q * 1.5); O.updateMatrix(); this.clouds.setMatrixAt(i, O.matrix); });
    this.clouds.instanceMatrix.needsUpdate = true; this.scene.fog.near = 30 + f * 4; this.scene.fog.far = 130 + f * 12;
  }
  view() {
    if (this.split) return { look: V(0, 0, -5.4), dir: V(0, .82, 1), R: 10.6, tall: 1.5 };
    const n = this.mode === 'real' ? Math.max(this.real.n, this.gone ? 0 : Math.min(this.ghost.n, 45)) : this.guess.n, r = Math.max(1, jetRows(n)), d = (r - 1) * 2.75;
    const full = Math.max(2, (r - 1) * 1.075 + 1.5), R = full < 16 ? full : 16 + (full - 16) * .16, sea = clamp((full - 16) / 50);
    return { look: V(0, 0, full < 16 ? -d * .52 : -Math.min(d * .52, R * 1.25)), dir: r === 1 ? V(-.75, .5, 1) : V(0, .78 - sea * .28, 1), R, tall: 1.3 };
  }
}

/* ---------- 4. de som, uitgevoerd door de dingen zelf ---------- */
export class FinaleWorld {
  constructor(time) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0c1156'); this.shake = 0; this.time = time;
    lights(s, '#c6cfff', '#3a3f9c', 2.5); this.earth = makeEarth(R); this.earth.rotation.set(.3, -.35, 0); s.add(this.earth, makeHalo(R), makeStars());
    const CAPF = this.cap = 600, big = (g, m) => { const i = new THREE.InstancedMesh(g, m, CAPF); i.frustumCulled = false; i.count = 0; s.add(i); return i; };
    this.bolts = big(boltGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }));
    this.pups = big(puppyGeo(false), dogMaterial(time, { value: calm() ? 0 : .8 })); for (let i = 0; i < CAPF; i++) this.pups.setColorAt(i, C.set(COATS[Math.floor(rnd(i * 1.3) * COATS.length)]));
    this.jets = big(concordeGeo(false), toon()); this.trail = big(new THREE.CylinderGeometry(.035, .005, 2.6, 6).rotateX(Math.PI / 2).translate(0, -.05, -3.1), new THREE.MeshBasicMaterial({ color: '#dfe6ff', transparent: true, opacity: .55 })); this.glow = new Glows(s, 200);
  }
  play(a, b, c, on) {
    Object.assign(this, { a, b, c, on, t0: null, ev: 0, caught: 0, done: false, turned: 0, up: calm() });
    const cap = (i, n, spread, lean) => { const t = Math.acos(1 - (i + .5) / n * (1 - Math.cos(spread))), p = i * 2.399963; return V(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t)).applyAxisAngle(V(1, 0, 0), -lean); };
    this.spots = Array.from({ length: a }, (_, i) => cap(i, a, 1.16, .5));
    const order = [...Array(a).keys()].sort((x, y) => rnd(x * 5.1 + 2) - rnd(y * 5.1 + 2)); this.mine = order.slice(0, b); this.rest = order.slice(b);
    // eindplekken voor de puppy's: bovenop en voorop de planeet
    this.home = Array.from({ length: b }, (_, i) => cap(i, b, b < 4 ? .32 : .98, .84));
    this.bs = clamp(3.6 / Math.sqrt(a), .16, .8); this.ps = clamp(3.5 / Math.sqrt(b), .16, .95);
    this.rings = clamp(Math.ceil(c / 11), 1, 8); this.js = clamp(25 / Math.ceil(c / this.rings) / 4.6, .07, .45); this.gap = Math.min(.11, 2.6 / b);
    this.T1 = 1.9; this.T2 = this.T1 + b * this.gap + 1.1; this.T3 = this.T2 + 1.3; this.T4 = this.T3 + 1.5; // vallen, verzamelen, opstijgen, vliegen
    if (calm()) this.T1 = this.T2 = this.T3 = this.T4 = 0;
  }
  orbit(i, t, out, ahead = 0) {
    const k = i % this.rings, per = Math.ceil(this.c / this.rings), a = Math.floor(i / this.rings) / per * Math.PI * 2 + (calm() ? 0 : t * .42) + k * .2 + ahead, r = R * 1.33 + k * (this.rings > 3 ? .3 : .85);
    out.set(Math.cos(a) * r, Math.sin(a * 2) * .12, Math.sin(a) * r); return out.applyAxisAngle(V(1, 0, 0), .1).applyAxisAngle(V(0, 0, 1), -.3);
  }
  update(now, dt, cam) {
    if (!this.spots) return; this.t0 ??= now; const t = now - this.t0 + (calm() ? 10 : 0), { bolts, pups, jets } = this; let nb = 0, np = 0, nj = 0;
    const fire = (k, at, f) => { if (this.ev === k && t >= at) { this.ev++; f(); } };
    fire(0, .2, () => this.on('a')); fire(1, this.T1, () => this.on('b')); fire(2, this.T3, () => { this.up = true; this.on('lift'); snd.thunder(.7); });
    fire(3, this.T4 + .25, () => { this.on('c'); snd.boom(); this.shake = .22; });
    const boltAt = (i, k) => { const d = this.spots[i]; Y.copy(d).multiplyScalar(.75).add(UP).normalize(); X.crossVectors(Y, Z.set(0, 0, 1)).normalize(); Z.crossVectors(X, Y); M.makeBasis(X, Y, Z).scale(S1.setScalar(this.bs * back(k))).setPosition(T.copy(d).multiplyScalar(R)); return M; };
    let caught = 0;
    for (let i = 0; i < this.b; i++) {
      const id = this.mine[i], spot = this.spots[id], at = this.T1 + i * this.gap, age = calm() ? 9 : t - at, inn = clamp((t - .2 - id / this.a * 1.1) / .3);
      const land = .55, grab = land + .32, side = T2.crossVectors(spot, UP).normalize().multiplyScalar(i % 2 ? .75 : -.75);
      if (age < grab) { if (inn > 0) bolts.setMatrixAt(nb++, boltAt(id, calm() ? 1 : inn)); }
      if (age < 0) continue;
      const pos = V(), up = V(), fwd = V();
      if (age < grab) {
        const k = clamp((age - land) / (grab - land)); up.copy(spot).multiplyScalar(R).addScaledVector(side, 1 - k).normalize(); fwd.copy(side).negate();
        const h = age < land ? (1 - (age / land) ** 2) * 7 : Math.abs(Math.sin(k * Math.PI * 2)) * .22; pos.copy(up).multiplyScalar(R); if (age < land) { pos.y += h; pos.x += h * .12 * (i % 2 ? 1 : -1); } else pos.addScaledVector(up, h);
        if (age < land) fwd.applyAxisAngle(up, (1 - age / land) * 5);
      } else {
        caught++; const k = calm() ? 1 : io(clamp((t - this.T2 - i * .012) / 1)), home = this.home[i]; up.copy(spot).lerp(home, k).normalize();
        fwd.subVectors(home, spot); if (k <= .02) fwd.copy(side).negate(); fwd.lerp(Z.set((rnd(i) > .5 ? 1 : -1) * (home.z * 1.15 + .1), 0, .9), k < 1 ? clamp(k * 1.6 - .6) : 1);
        const hop = k > 0 && k < 1 ? Math.abs(Math.sin(k * Math.PI * 5)) * .25 : k === 0 ? Math.max(0, Math.sin((age - grab) * 9)) * .3 * Math.exp(-(age - grab) * 1.5) : 0; pos.copy(up).multiplyScalar(R + hop);
      }
      up.multiplyScalar(.7).add(T.set(0, .6, 0)); stand(M, pos, up, fwd, this.ps); pups.setMatrixAt(np++, M);
      if (age >= grab) { // de flits dwars in de bek, als een stok
        O.position.set(.62 * this.bs / this.ps * .9, .74, .86); O.rotation.set(0, 0, Math.PI / 2); O.scale.setScalar(this.bs / this.ps * .9); O.updateMatrix(); bolts.setMatrixAt(nb++, M.multiply(O.matrix)); }
    }
    if (caught > this.caught) { snd.squeak(rnd(caught)); this.on('caught', caught); this.caught = caught; }
    let turned = 0;
    for (let j = 0; j < this.c; j++) {
      const id = this.rest[j]; if (id === undefined) continue; const inn = clamp((t - .2 - id / this.a * 1.1) / .3); if (!inn) continue;
      const own = this.T3 + j / this.c * .35, k = calm() ? 1 : clamp((t - own) / 1.15);
      if (k < 1) { boltAt(id, inn); if (k > 0) { const e = io(k); T.copy(this.spots[id]).multiplyScalar(R + e * .4).lerp(this.orbit(j, t, T2), e); O.position.copy(T); O.rotation.set(0, e * 9, e * 2); O.scale.setScalar(this.bs * (1 + Math.sin(k * Math.PI) * .5)); O.updateMatrix(); M.copy(O.matrix); } bolts.setMatrixAt(nb++, M); }
      else { turned++; this.orbit(j, t, T); this.orbit(j, t, T2, .025).sub(T); const pop = calm() ? 1 : back(clamp((t - own - 1.15) / .4)); stand(M, T, V(0, .75, .8), T2.clone(), this.js * Math.max(.01, pop)); jets.setMatrixAt(nj, M); this.trail.setMatrixAt(nj++, M);
        if (j >= this.turned) { this.glow.add(T, 1.5, .55, '#fff0b0', .8); snd.zap(rnd(j)); this.on('turned', turned); } }
    }
    this.turned = Math.max(this.turned, turned);
    for (const [m, n] of [[bolts, nb], [pups, np], [jets, nj], [this.trail, nj]]) { m.count = n; m.instanceMatrix.needsUpdate = true; }
    if (!calm()) this.earth.rotation.y += dt * .02; this.glow.update(now, cam);
  }
  view() { return { look: V(0, .15, 0), dir: V(0, .72, 1), R: this.up ? 4.3 + (this.rings - 1) * (this.rings > 3 ? .3 : .62) : 3.45, tall: 1.05, snap: 2.2 }; }
}
