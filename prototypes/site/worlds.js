import * as THREE from 'three';
import { puppyGeo, dogMaterial, makeTia, concordeGeo, boltGeo, glowTexture, makeEarth, makeHalo, makeStars, toon, cloudGeo, toyDogGeo } from './models.js';
import { makeGlobe } from './globe.js';
import { label } from './taal.js';
import { frameDogs } from './framing.js';

export const CAP = 5000;          // zoveel dingen tekenen we echt; daarboven zeggen we het eerlijk
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => CALM.matches || document.documentElement.dataset.motion === 'off';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = t => 1 - (1 - t) ** 3, io = t => t * t * (3 - 2 * t);
export const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const UP = V(0, 1, 0), O = new THREE.Object3D(), M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const X = V(), Y = V(), Z = V(), T = V(), T2 = V(), C = new THREE.Color(), S1 = V();

export function lights(scene, sky, ground, key = 2.4) {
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
  constructor(canvas, fps = 60) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.cam = new THREE.PerspectiveCamera(36, 1, .1, 900);
    this.rect = { x: 0, y: 0, w: 1, h: 1 }; this.cur = null; this.now = 0; this.speed = 1; this.timers = [];
    this.pr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.time = { value: 0 };
    this.resize();
    const resize = new ResizeObserver(() => { if (canvas.isConnected) this.resize(); });
    resize.observe(canvas.parentElement);
    resize.observe(document.querySelector('#board'));
    const interval = 1000 / fps;
    let last = performance.now() - interval;
    const loop = t => {
      if (!canvas.isConnected || canvas.hidden) {
        resize.disconnect();
        this.clearTimers();
        this.r.dispose();
        return;
      }
      requestAnimationFrame(loop);
      if (!this.dirty && t - last < interval - 1) return;
      // Een stil model hoeft zonder beweging pas na nieuwe invoer weer te tekenen.
      if (!this.dirty && this.world?.still && !this.timers.length && calm()) { last = t; return; }
      const raw = Math.max(0, (t - last) / 1000);
      last = t;
      this.dirty = false;
      this.slow = raw > Math.max(.034, interval * .0014) ? this.slow + 1 : Math.max(0, this.slow - 2);
      if (this.slow > 45 && this.pr > 1) { this.pr = Math.max(1, this.pr - .35); this.slow = 0; this.resize(); }
      this.step(Math.min(raw, .1));
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const parent = this.r.domElement.parentElement;
    const width = Math.max(50, parent.clientWidth), height = Math.max(50, parent.clientHeight);
    const pad = Math.min(18, height * .05);
    const left = matchMedia('(min-width:860px)').matches ? document.querySelector('#board').offsetWidth : 0;
    if (this.W === width && this.H === height && this.rect.x === left + pad && this.r.getPixelRatio() === this.pr) return;
    this.rect = { x:left + pad, y:pad, w:width - left - 2 * pad, h:height - 2 * pad };
    if (this.r.getPixelRatio() !== this.pr) this.r.setPixelRatio(this.pr);
    if (this.W !== width || this.H !== height) this.r.setSize(width, height, false);
    this.W = width;
    this.H = height;
    this.cam.aspect = width / height;
    this.dirty = true;
    this.box?.querySelectorAll('span').forEach(el => { delete el.dataset.t; });
  }
  names(list) { // naambordjes in gewone tekst, vastgeklemd binnen het vrije stuk scherm
    const box = this.box ??= document.querySelector('#labels'), g = this.rect;
    while (box.children.length < list.length) box.append(document.createElement('span'));
    [...box.children].forEach((e, i) => { const l = list[i]; if (!l) { e.hidden = true; return; }
      if (e.dataset.t !== l.t || e.className !== (l.c || '')) {
        e.className = l.c || '';
        e.dataset.t = l.t;
        e.innerHTML = label(l.t);
        e.hidden = false;
        e._w = e.offsetWidth;
        e._h = e.offsetHeight;
      }
      T.copy(l.p).project(this.cam); const x = (T.x + 1) / 2 * this.W, y = (1 - T.y) / 2 * this.H, ax = l.side ? 0 : .5; e.hidden = l.side ? false : x < g.x - 30 || x > g.x + g.w + 30 || y < g.y - 60;
      e._x = clamp(x - e._w * ax, g.x + 2, g.x + g.w - e._w - 2); e._y = clamp(y - e._h * (l.side ? .5 : 1) - (l.side ? 0 : 5), g.y + 2, g.y + g.h - e._h); e.style.transform = `translate(${e._x}px,${e._y}px)`; });
    const hit = (t, b) => t._x < b._x + b._w + 3 && b._x < t._x + t._w + 3 && t._y < b._y + b._h && b._y < t._y + t._h;
    const on = [...box.children].filter(e => !e.hidden), big = on.filter(e => e.className !== 'tick'); // een maatgetal wijkt voor een naam
    for (const t of on) if (t.className === 'tick' && big.some(b => hit(t, b))) t.hidden = true;
    const kept = []; for (const t of on) if (t.className === 'tick' && !t.hidden) { if (kept.some(b => hit(t, b))) t.hidden = true; else kept.push(t); } // maatgetallen ook niet over elkaar
  }
  show(world) { this.world = world; this.cur = null; this.dirty = true; }
  wait(s) { return new Promise(r => this.timers.push([this.now + s, r])); }
  clearTimers() { this.timers = []; }
  step(dt) {
    const d = dt * this.speed; this.now += d; this.time.value = this.now;
    const due = this.timers.filter(t => t[0] <= this.now);
    if (due.length) { this.timers = this.timers.filter(t => t[0] > this.now); due.forEach(t => t[1]()); }
    const w = this.world; if (!w) return; w.high = this.rect.h > this.rect.w * .95;
    w.update(this.now, d, this.cam);
    const v = w.view(), g = this.rect, H = this.H, tan = Math.tan(this.cam.fov * Math.PI / 360);
    const goal = { look: v.look, dir: v.dir, d: v.d ? v.d : v.fitH ? Math.max(v.fitH / (2 * tan * g.h / H), v.fitW / (2 * tan * g.w / H)) : v.R / (tan * Math.min(g.w, g.h * (v.tall || 1)) / H), cx: g.x + g.w / 2, cy: g.y + g.h / 2 };
    if (!this.cur) this.cur = { look: goal.look.clone(), dir: goal.dir.clone(), d: goal.d * (calm() ? 1 : 1.35), cx: goal.cx, cy: goal.cy };
    const k = calm() ? 1 : 1 - Math.exp(-dt * (v.snap || 3.2)), c = this.cur;
    c.look.lerp(goal.look, k); c.dir.lerp(goal.dir, k); for (const p of ['d', 'cx', 'cy']) c[p] += (goal[p] - c[p]) * k;
    this.cam.position.copy(c.look).addScaledVector(T.copy(c.dir).normalize(), c.d);
    if (w.shake > .001 && !calm()) { this.cam.position.x += Math.sin(this.now * 71) * w.shake; this.cam.position.y += Math.cos(this.now * 83) * w.shake; w.shake *= Math.exp(-dt * 4); }
    this.cam.far = Math.max(300, c.d * 6); this.cam.lookAt(c.look);
    this.cam.setViewOffset(this.W, H, this.W / 2 - c.cx, H / 2 - c.cy, this.W, H); // midden van het vrije stuk scherm
    this.r.render(w.scene, this.cam); this.names(w.labels || []);
  }
}

/* ---------- lichtvlekken ---------- */
export class Glows {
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
  constructor(stage) {
    this.kind = 'rate'; this.scene = new THREE.Scene(); this.scene.background = C.set('#0c1156').clone(); this.shake = 0;
    lights(this.scene, '#b9c4ff', '#2a2f8a');
    const globe = makeGlobe(R); globe.group.rotation.x = .18; this.earth = globe.turn; this.earth.rotation.y = -1.35; this.scene.add(globe.group, this.stars = makeStars());
    this.bolts = new THREE.InstancedMesh(boltGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), 3000);
    this.bolts.frustumCulled = false; this.bolts.count = 0; this.scene.add(this.bolts);
    this.ghosts = new THREE.InstancedMesh(boltGeo(), new THREE.MeshBasicMaterial({ color: '#4a5fe8' }), 1200); this.ghosts.frustumCulled = false; this.ghosts.count = 0; this.scene.add(this.ghosts); this.ghost = { n: 0 };
    this.glow = new Glows(this.scene); this.list = []; this.stuck = []; this.rate = 0; this.acc = 0; this.seq = 0; this.total = 0; this.frozen = false;
  }
  reset() { this.ghost.n = 0; this.list = []; this.stuck = []; this.rate = 0; this.acc = 0; this.total = 0; this.frozen = false; }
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
  spot(i) { return this.dir((i * .7548777 + .37) % 1, (i * .5698403 + .2) % 1, 1.2); } // vaste plek per nummer
  freeze() { const n = this.rate || this.stuck.length; this.reset(); this.frozen = true; this.ghost.n = Math.min(n, 1200); this.gsize = clamp(1.6 * n ** -.27, .2, .62); }
  add(i) { this.stuck.push(this.strike(this.spot(i), .62, 1e9, this.now)); }
  poof() { this.ghost.n = 0; }
  update(now, dt, cam) {
    this.now = now; if (!this.frozen && !calm()) this.earth.rotation.y += dt * .035;
    const n = this.rate;
    if (n) {
      this.acc += n * dt; const size = clamp(1.25 * n ** -.19, .24, 1.25), life = n > 900 ? .32 : n > 6 ? .42 : .8;
      let k = Math.floor(this.acc); this.acc -= k; this.total += k; k = Math.min(k, 260);
      for (let i = 0; i < k; i++) this.list.push(this.strike(this.dir(Math.random(), Math.random()), size, life, now - Math.random() * Math.min(dt, .03), clamp(7 / n ** .55, .05, 1)));
    }
    // Zonder getal zie je af en toe één flits, zodat het onderwerp er al staat.
    if (!n && !this.frozen && !calm() && !this.stuck.length && now > (this.hint || 0)) { this.hint = now + 1.7; this.list.push(this.strike(this.dir(Math.random() * .6, Math.random()), 1.25, .8, now)); }
    this.list = this.list.filter(b => now - b.born < b.life);
    let j = 0, gj = 0; const gg = []; for (let i = this.stuck.length; i < this.ghost.n; i++) gg.push({ dir: this.spot(i), size: this.gsize, tilt: (rnd(i * 3.3) - .5) * .7, ghost: 1 });
    for (const b of [...this.stuck, ...this.list, ...gg]) {
      if (j >= 3000) break; const age = b.ghost ? 9 : now - b.born, inn = clamp(age / .09), out = b.ghost || b.life > 1e8 ? 1 : clamp((b.life - age) / .16);
      Y.copy(b.dir).multiplyScalar(.75).add(UP).normalize(); X.crossVectors(Y, Z.set(0, 0, 1)).normalize(); Z.crossVectors(X, Y);
      M.makeBasis(X, Y, Z); O.rotation.set(0, 0, b.tilt * .5); O.position.set(0, 0, 0); O.scale.set(1, 1, 1); O.updateMatrix(); M.multiply(O.matrix);
      const s = b.size * (1 + .35 * Math.max(0, 1 - age / .22)) * out;
      M.scale(T2.set(s, s * (.4 + .6 * inn), s)); T.copy(b.dir).multiplyScalar(R + .02 + (1 - inn) * 1.4); M.setPosition(T); b.ghost ? this.ghosts.setMatrixAt(gj++, M) : this.bolts.setMatrixAt(j++, M);
    }
    this.ghosts.count = gj; this.ghosts.instanceMatrix.needsUpdate = true; this.bolts.count = j; this.bolts.instanceMatrix.needsUpdate = true; this.glow.update(now, cam); this.stars.rotation.y = now * .004;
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
const TOYS = ['#d98a3d', '#efe6d6', '#5b5562', '#b9764a', '#c9b08e'];
export const COATS = ['#8391ab', '#9b5638', '#d39a5c', '#4d4f63', '#b8765a', '#a3aec2'];
const nest = (() => { // plekken rond de moeder, in een zonnebloemspiraal
  const a = new Float32Array(CAP * 3); let i = 0, j = 0;
  while (i < CAP) { const r = Math.sqrt(8.6 + j * .5), t = j * 2.399963 + 1.15; j++; const x = Math.sin(t) * r, z = Math.cos(t) * r;
    if (z < 1 && z > -7 && Math.abs(x) < 2.1) continue; a.set([x, z + .3, (rnd(i) - .5) * 1.5 - x * .035], i * 3); i++; }
  return a;
})();
const pack = (() => {
  const slots = new Float32Array(CAP * 3);
  // De eerste honden staan naast elkaar, ook als je van voren kijkt.
  const front = [[0,.82],[-1.28,-.48],[1.28,-.48],[-1.68,1.08],[1.68,1.08],[0,-1.69]];
  for (let i = 0; i < CAP; i++) {
    const r = Math.sqrt(i * .82 + 1.4), t = i * 2.399963 + 1.7;
    const [x,z] = front[i] || [Math.sin(t) * r, Math.cos(t) * r];
    slots.set([x, z, (rnd(i) - .5) * 1.1 - x * .03], i * 3);
  }
  return slots;
})();

export class PuppyWorld {
  constructor(stage, o = {}) {
    this.stage = stage;
    this.o = o; const time = stage.time, bg = o.bg || '#ffd23f', mum = !o.toy;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(bg); s.fog = new THREE.Fog(bg, 60, 220); this.shake = 0;
    lights(s, '#ffffff', mum ? '#e89a2e' : '#5fa7a0', 2.1);
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 3.3, .3, 56), toon({ vertexColors: false, color: mum ? '#ff6a4d' : '#f4e3c0' })); floor.position.set(0, -.13, -.35); floor.scale.set(.8, 1, .86); s.add(floor);
    if (mum) { this.tia = makeTia(); this.tia.group.position.set(0, .02, -.2); s.add(this.tia.group); } else { floor.scale.set(.93, 1, .93); this.ball = new THREE.Mesh(new THREE.SphereGeometry(.42, 28, 20), toon({ vertexColors: false, color: '#ff6a4d' })); s.add(this.ball); }
    const mat = this.mat = dogMaterial(time, this.lively = { value: calm() ? 0 : 1 }), hi = mum ? puppyGeo(false) : toyDogGeo(false), lo = mum ? puppyGeo(true) : toyDogGeo(true), coats = mum ? COATS : TOYS, tint = i => C.set(coats[mum ? Math.floor(rnd(i * 1.3) * coats.length) : i % coats.length]), pup = mum ? nest : pack; this.slots = pup;
    const put = (i, o) => { o.position.set(pup[i * 3], 0, pup[i * 3 + 1]); o.rotation.set(0, pup[i * 3 + 2], 0); o.scale.setScalar(.92 + rnd(i * 7) * .2); };
    const shade = new THREE.MeshBasicMaterial(mum ? { color:'#e3a81c' } : { color:'#472819', transparent:true, opacity:.23, depthWrite:false });
    const ts = new THREE.Mesh(new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ee5b40' })); ts.position.set(0, .03, -.2); ts.scale.set(1.5, 1, 2.35); if (mum) s.add(ts);
    // gok: uit de lucht gevallen. Echt: een voor een onder moeder vandaan getuimeld.
    this.guess = new Crowd(s, hi, lo, mat, tint, (i, t, o) => { put(i, o); if (calm() || t > .85) return true; if (!mum) { const e = ease(clamp(t / .7)); o.position.x *= 1 + (1 - e) * 1.4; o.position.z += (1 - e) * 2; o.position.y = Math.abs(Math.sin(t * 13)) * .22 * (1 - e); o.scale.multiplyScalar(clamp(t * 5)); return false; }
      const k = t / .42, y = k < 1 ? (1 - k * k) * 9 : Math.abs(Math.sin((t - .42) / .43 * Math.PI)) * .7; o.position.y = y; if (k >= 1) o.scale.y *= 1 - .25 * Math.max(0, 1 - (k - 1) * 5); return false; }, shade);
    this.real = new Crowd(s, hi, lo, mat, tint, (i, t, o) => { put(i, o); if (calm() || t > .95) return true; if (!mum) { const e = ease(clamp(t / .8)); o.position.x *= 1 + (1 - e) * 2; o.position.z += (1 - e) * 3; o.position.y = Math.abs(Math.sin(t * 13)) * .25 * (1 - e); o.scale.multiplyScalar(clamp(t * 5)); return false; }
      const k = clamp(t / .62), e = k; o.position.x *= e; o.position.z = -1.2 + (o.position.z + 1.2) * e; o.position.y = k < 1 ? 1.2 * (1 - k) + Math.sin(k * Math.PI) * 3.1 : Math.sin((t - .62) / .33 * Math.PI) * .45; if (k < 1) o.rotation.x = k * Math.PI * 2; o.scale.multiplyScalar(.45 + .55 * k); return false; }, shade);
    this.ghost = new Crowd(s, hi, lo, toon(), () => C.set(mum ? '#c98f00' : '#ffffff'), (i, t, o) => { put(i, o); return true; });
    this.ghost.hi.material = this.ghost.lo.material = new THREE.MeshBasicMaterial({ color: mum ? '#e0a400' : '#0a5a5e' });
    this.shock = 0;
  }
  reset() { this.guess.clear(); this.real.clear(); this.ghost.clear(); this.mode = 'guess'; this.gone = false; }
  set(n) { this.guess.set(n, clamp(n / 60, .15, 1.2)); }
  freeze() { const n = this.guess.n; this.guess.set(0, .3); this.ghost.set(n, 0); this.mode = 'real'; }
  add(i) { this.real.set(i + 1); if (i < this.ghost.n) { this.ghost.died[i] = this.now + .5; this.ghost.done[i] = 0; } this.bump = this.now; }
  poof() { for (let i = 0; i < this.ghost.max; i++) if (this.ghost.done[i] !== 2 && this.ghost.died[i] < 0) { this.ghost.died[i] = this.now + rnd(i) * .7; this.ghost.done[i] = 0; } this.ghost.n = 0; this.gone = true; }
  update(now, dt, cam) {
    this.now = now; this.lively.value = calm() ? 0 : 1; for (const c of [this.guess, this.real, this.ghost]) c.update(now);
    const n = this.mode === 'real' ? this.real.n : this.guess.n, w = clamp(Math.log10(n + 1) / 2.2); this.shock += (w - this.shock) * .06;
    const far = cam.position.length(); this.scene.fog.near = far * 1.02; this.scene.fog.far = far * 1.55 + 4;
    if (this.ball) { const b = this.ball, k = b.k = (b.k ?? 1) + ((n || this.mode === 'real' ? 0 : 1) - (b.k ?? 1)) * Math.min(1, dt * 12); b.visible = k > .02; b.scale.setScalar(Math.max(k, .01)); b.position.set(0, .44 + (calm() ? 0 : Math.abs(Math.sin(now * 2.6)) * .8), .3); }
    const t = this.tia; if (!t) return; t.lids.forEach(l => l.rotation.x = .95 - 1.75 * this.shock);
    if (!calm()) { t.head.rotation.y = Math.sin(now * .6) * .22; t.head.rotation.z = Math.sin(now * .43) * .06; t.head.rotation.x = .1 - this.shock * .16 + Math.sin(now * 1.3) * .03;
      const b = clamp((now - (this.bump ?? -9)) / .3); t.group.scale.set(1 + .05 * Math.sin(b * Math.PI), 1 - .07 * Math.sin(b * Math.PI), 1); }
  }
  view() {
    const n = this.mode === 'real' ? Math.max(this.real.n, this.gone ? 0 : this.ghost.n) : this.guess.n;
    const { rect, H, cam } = this.stage;
    if (this.frame?.rect !== rect || this.frame.n !== n) {
      const tan = Math.tan(cam.fov * Math.PI / 360) * .94 / H;
      const { y, z, slope, d } = frameDogs(this.slots, n, !!this.tia, tan * rect.w, tan * rect.h);
      this.frame = { rect, n, look:V(0, y, z), dir:V(0, slope, 1), d, snap:6 };
    }
    return this.frame;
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
  constructor(stage) {
    this.stage = stage; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#a8385f', 90, 420); this.shake = 0;
    lights(s, '#ffe3d0', '#c65a8a', 2.6);
    this.sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite: false, depthTest: false,
      vertexShader: 'varying float h; void main(){ h = position.y*.5+.5; gl_Position = vec4(position.xy, 1., 1.); }',
      fragmentShader: 'varying float h; void main(){ vec3 a = vec3(.98,.52,.36), b = vec3(.80,.24,.36), c = vec3(.27,.12,.42); gl_FragColor = vec4(h < .5 ? mix(a,b,h*2.) : mix(b,c,h*2.-1.), 1.); }' }));
    this.sky.frustumCulled = false;
    this.sky.renderOrder = -1; s.add(this.sky);
    this.clouds = new THREE.InstancedMesh(cloudGeo(), toon({ vertexColors: false, color: '#ec7a68' }), 90); this.clouds.frustumCulled = false; s.add(this.clouds);
    const mat = this.mat = toon(), hi = concordeGeo(false), lo = concordeGeo(true), put = (i, o) => {
      let x = jet[i * 3], y = jet[i * 3 + 1], z = jet[i * 3 + 2];
      o.position.set(x, y + (calm() ? 0 : Math.sin(this.now * 1.6 + i * 1.7) * .07), z); o.rotation.set(-.03, 0, calm() ? 0 : Math.sin(this.now * 1.1 + i * 2.1) * .05); o.scale.setScalar(1); };
    const fly = (i, t, o) => { put(i, o); if (calm()) return true; const k = clamp(t / 1.1), e = ease(k); o.position.z -= (1 - e) * 55; o.position.y -= (1 - e) * 5; o.position.x += Math.sin(e * Math.PI) * (i % 2 ? 3 : -3) * (1 - e); o.rotation.z += Math.sin(k * Math.PI) * (i % 2 ? -.8 : .8); return i > 300 && k >= 1; };
    const white = () => C.set('#ffffff');
    this.guess = new Crowd(s, hi, lo, mat, white, fly); this.real = new Crowd(s, hi, lo, mat, white, fly);
    this.ghost = new Crowd(s, hi, lo, mat, white, (i, t, o) => { put(i, o); return true; });
    this.ghost.hi.material = this.ghost.lo.material = new THREE.MeshBasicMaterial({ color: '#8d2a5c' });
    this.cl = Array.from({ length: 90 }, (_, i) => ({ x: (rnd(i) - .5) * 150, z: rnd(i + 500) * 200, s: 1.2 + rnd(i + 900) * 1.9 })); this.warm = 0;
  }
  reset() { this.guess.clear(); this.real.clear(); this.ghost.clear(); this.mode = 'guess'; this.gone = false; }
  set(n) { this.guess.set(n, clamp(n / 40, .1, 1.3)); }
  freeze() { const n = this.guess.n; this.guess.set(0, .3); this.ghost.set(n, 0); this.mode = 'real'; }
  add(i) { this.real.set(i + 1); if (i < this.ghost.n) { this.ghost.died[i] = this.now + .55; this.ghost.done[i] = 0; } }
  poof() { PuppyWorld.prototype.poof.call(this); }
  update(now, dt, cam) {
    this.now = now; for (const c of [this.guess, this.real, this.ghost]) c.update(now);
    const f = this.view().R, sc = Math.max(1, f / 13);
    this.cl.forEach((c, i) => { if (!calm()) c.z -= dt * 13; if (c.z < 0) c.z += 200; const q = sc * c.s * Math.min(1, c.z / 14, (200 - c.z) / 14); O.position.set(c.x * sc, (-13 - c.s) * sc, (c.z - 168) * sc); O.rotation.set(0, i, 0); O.scale.set(q * 1.5, q, q * 1.5); O.updateMatrix(); this.clouds.setMatrixAt(i, O.matrix); });
    this.clouds.instanceMatrix.needsUpdate = true; this.scene.fog.near = 30 + f * 4; this.scene.fog.far = 130 + f * 12;
  }
  view() {
    const n = this.mode === 'real' ? Math.max(this.real.n, this.gone ? 0 : Math.min(this.ghost.n, 45)) : this.guess.n, r = Math.max(1, jetRows(n)), d = (r - 1) * 2.75;
    const R = Math.max(2, (r - 1) * 1.075 + 1.5), sea = clamp((R - 16) / 50);
    if (r === 1) return { look: V(0, 0, 0), dir: V(-.75, .5, 1), R, tall: 1.3 };
    // De voorste Concorde staat altijd heel in beeld: reken uit hoe ver de camera moet staan zodat neus en laatste rij net passen.
    const g = this.stage.rect, H = this.stage.H, tan = Math.tan(this.stage.cam.fov * Math.PI / 360) * .91, tv = tan * g.h / H, tw = tan * g.w / H;
    const up = .78 - sea * .28, s = up / Math.hypot(up, 1), c = 1 / Math.hypot(up, 1), len = d + 4.4 + (d * .06 + 1.3) / up;
    const share = (s - tv * c) / (2 * s), far = len / (tv * (1 / (s + tv * c) + 1 / (s - tv * c))), wide = R / tw - len * (1 - share) * c;
    return { look: V(0, 0, 2.3 - len * share), dir: V(0, up, 1), R, d: Math.max(far, wide), snap:6 };
  }
}

