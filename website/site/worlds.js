import * as THREE from 'three';
import { boltGeo, glowTexture, makeStars } from './models.js';
import { puppy, pom, dogMatte, makeTia } from './animals.js';
import { concorde } from './craft.js';
import { basket, cushion, suitcase, puffs, shadows } from './scenery.js';
import { matte, daylight, halo, sky, blot } from './studio.js';
import { makeGlobe, stormClouds } from './globe.js';
import { label } from './taal.js';
import { frameDogs } from './framing.js';
import { steps } from './slow.js';

export const CAP = 5000;          // zoveel dingen tekenen we echt; daarboven zeggen we het eerlijk
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
export const calm = () => CALM.matches || document.documentElement.dataset.motion === 'off';
export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const ease = t => 1 - (1 - t) ** 3, io = t => t * t * (3 - 2 * t);
export const back = t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2;
export const rnd = i => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const UP = V(0, 1, 0), O = new THREE.Object3D(), M = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const X = V(), Y = V(), Z = V(), T = V(), T2 = V(), C = new THREE.Color();
const FLIP = { [THREE.FrontSide]:THREE.BackSide, [THREE.BackSide]:THREE.FrontSide, [THREE.DoubleSide]:THREE.DoubleSide };

export function lights(scene, sky, ground, key = 2.4) {
  scene.add(new THREE.HemisphereLight(sky, ground, 1.5));
  const d = new THREE.DirectionalLight('#fff4de', key); d.position.set(-4, 9, 7); scene.add(d);
}

/* ---------- toneel ---------- */
export class Stage {
  constructor(canvas, fps = 60) {
    this.r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.r.debug.checkShaderErrors = false; // het foutenlogboek van elke shader opvragen houdt de pagina honderden milliseconden op
    this.r.capabilities.getMaxAnisotropy(); // wie dit pas tijdens het compileren vraagt, wacht op alle shaders
    this.cam = new THREE.PerspectiveCamera(36, 1, .1, 900);
    this.rect = { x: 0, y: 0, w: 1, h: 1 }; this.cur = null; this.now = 0; this.shown = 0; this.speed = 1; this.timers = []; this.chores = [];
    this.side = canvas.closest('#tomorrow') ? null : document.querySelector('#board, .intro-day'); // hier staat de tekst; het beeld krijgt de rest
    this.pr = Math.min(devicePixelRatio || 1, 2); this.slow = 0; this.time = { value: 0 };
    this.resize();
    const resize = new ResizeObserver(() => { if (canvas.isConnected) this.resize(); });
    resize.observe(canvas.parentElement);
    if (this.side) resize.observe(this.side);
    const interval = 1000 / fps;
    let last = performance.now() - interval;
    const loop = t => {
      if (!canvas.isConnected || canvas.hidden) {
        resize.disconnect();
        this.clearTimers();
        this.over = true;
        // Pas opruimen als er echt niets meer compileert: er kan onderweg nog werk bij komen.
        const tidy = async () => { for (let work; work !== this.busy;) await (work = this.busy); this.r.dispose(); };
        tidy();
        return;
      }
      requestAnimationFrame(loop);
      if (canvas.dataset.away) { last = t; return; } // uit beeld geschoven
      if ('still' in document.documentElement.dataset && this.now > this.shown + 2) { last = t; return; } // achter het paneel; een nieuw beeld mag eerst even op zijn plek komen
      if (!this.dirty && t - last < interval - 1) return;
      // Een stil model hoeft zonder beweging pas na nieuwe invoer weer te tekenen.
      if (!this.dirty && this.world?.still && !this.timers.length && calm()) { last = t; return; }
      const raw = Math.max(0, (t - last) / 1000);
      last = t;
      this.dirty = false;
      this.slow = raw > Math.max(.034, interval * .0014) ? this.slow + clamp(Math.round(raw * 1000 / interval), 1, 3) : Math.max(0, this.slow - 2); // hoe trager, hoe eerder het beeld iets grover wordt
      if (this.slow > 45 && this.pr > 1) { this.pr = Math.max(1, this.pr - .35); this.slow = 0; this.resize(); }
      this.step(Math.min(raw, .1));
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const parent = this.r.domElement.parentElement;
    const width = Math.max(50, parent.clientWidth), height = Math.max(50, parent.clientHeight);
    const pad = Math.min(18, height * .05);
    const beside = this.side && matchMedia('(min-width:860px)').matches, side = this.side?.getBoundingClientRect();
    const left = beside ? Math.round(side.right) : 0;
    // Op het startscherm blijft het beeld ook vrij van de kop en van de spellen onderaan.
    const home = this.side && this.side.id !== 'board', top = home ? side.top - parent.getBoundingClientRect().top : 0;
    const foot = home && beside ? height - top - side.height : 0;
    if (this.W === width && this.H === height && this.rect.x === left + pad && this.r.getPixelRatio() === this.pr) return;
    this.rect = { x:left + pad, y:top + pad, w:width - left - 2 * pad, h:height - top - foot - 2 * pad };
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
  show(world) {
    this.world = world; this.cur = null; this.dirty = true; this.shown = this.now;
    // Alle beelden delen één camera. Wat het vorige beeld eraan veranderde, mag het volgende niet leeg of scheef maken.
    const { cam } = this;
    Object.assign(cam, { fov:36, near:.1, far:900, zoom:1 }); cam.up.set(0, 1, 0); cam.layers.set(0); cam.clearViewOffset();
    // De achtergrond volgt de kleur van de pagina, zodat paneel en beeld altijd in elkaar overlopen.
    world.scene?.userData.paper?.(getComputedStyle(document.body).getPropertyValue('--bg').trim());
    const all = world.parts ? world.parts.map(part => part.world) : [world], { classList } = this.r.domElement;
    this.ready = all.every(w => w.compiled && w.drawn);
    classList.toggle('wait', !this.ready);
    const early = world.split || world.first; // dit beeld staat er al voordat alles klaar is
    return Promise.all(all.map(w => early ? this.premiere(w) : this.prepare(w))).then(async () => {
      if (this.world !== world) return;
      if (!this.ready && !early) {
        // Het eerste beeld is het traagst: dan gaan alle vormen en plaatjes naar de videokaart. Dat gebeurt nog onzichtbaar.
        if (!world.draw) this.debut(world.scene);
        this.ready = true; this.step(1e-4); this.ready = false;
        await this.settled();
        for (const w of all) w.drawn = true;
        if (this.world !== world) return;
      }
      this.ready = this.dirty = true;
      classList.remove('wait');
      if (world.later) (window.requestIdleCallback || setTimeout)(() => world.later(this));
    });
  }
  // Wat nog verstopt is, komt vaak bij het eerste getal tevoorschijn en zou dan haperen. Hier tekent alles één keer mee in één beeldpunt.
  // Met only tekenen alleen die onderdelen, met alle lampen aan.
  debut(scene, cam = this.cam, only = null) {
    const { r } = this, undo = [], lit = new Set(), { shadowMap } = r;
    const put = (o, key, value) => { const was = o[key]; if (was !== value) { o[key] = value; undo.push(() => { o[key] = was; }); } };
    scene.traverse(o => {
      if (!o.isLight) return;
      if (only) put(o.layers, 'mask', o.layers.mask | cam.layers.mask);
      for (let p = o; p; p = p.parent) lit.add(p); // een lamp erbij zou alle shaders veranderen
    });
    for (const o of only || []) put(o.layers, 'mask', o.layers.mask | cam.layers.mask);
    scene.traverse(o => {
      if (lit.has(o)) return;
      put(o, 'visible', true); put(o, 'frustumCulled', false);
      if (o.isInstancedMesh && !o.count) put(o, 'count', 1);
    });
    r.setScissorTest(true); r.setScissor(0, 0, 1, 1); r.render(scene, cam); r.setScissorTest(false);
    undo.forEach(back => back());
    if (!shadowMap.autoUpdate) shadowMap.needsUpdate = true;
    scene.traverse(o => { if (o.shadow && !o.shadow.autoUpdate) o.shadow.needsUpdate = true; });
  }
  // Een beeld dat straks nodig is, oefent alvast: bij elk beeldje tekent één onderdeel mee, onder het gewone beeld. Zo hapert het wisselen niet.
  async rehearse(world) {
    await this.prepare(world);
    const things = [], cam = this.cam.clone(), busy = () => world.drawn || this.world === world;
    cam.layers.set(30);
    world.scene.traverse(o => { if (o.material) things.push(o); });
    for (const thing of things) {
      if (busy()) return;
      await new Promise(done => { this.chores.push(() => { if (!busy()) this.debut(world.scene, cam, [thing]); done(); }); this.dirty = true; });
    }
    await this.settled();
    world.drawn = true;
  }
  /* Een beeld met split staat er eerder: eerst alleen wat je zonder getal ziet, daarna in stilte de rest. De rest doet pas mee als alles klaar is.
     start() maakt de vormen die meteen in beeld zijn terwijl de shaders al compileren, more() maakt wat nog verstopt zit.
     Geeft more() onderweg een getal, dan oefent eerst alles wat er al is, en hoeven gokken tot dat getal niet op de rest te wachten. */
  premiere(world) {
    if (world.first) return world.first;
    const { r } = this, { scene, start, more } = world, on = new Set(), off = new Map(), list = all => ({ traverse:f => all.forEach(f) });
    world.split = false;
    this.shadows(world);
    this.advance(world, 0);
    scene.traverseVisible(o => { if (o.material && o.count !== 0 && o.geometry?.instanceCount !== 0) on.add(o); });
    const hide = () => scene.traverse(o => { if (o.material && !on.has(o) && !off.has(o)) { off.set(o, o.layers.mask); o.layers.mask = 0; } });
    hide();
    world.hold = true;
    world.reach = 0;
    world.first = Promise.all([world.warm?.(r, this.cam), r.compileAsync(list(on), this.cam, scene), this.shades(world, list(on)), steps(start?.())]).then(async () => {
      scene.traverse(o => { if (o.material && !off.has(o)) on.add(o); }); // wat start() erbij zette, hoort bij het eerste beeld
      if (this.world !== world) return;
      this.ready = true; this.step(1e-4); this.ready = false;
      await this.settled();
    });
    this.busy = Promise.all([this.busy, world.first]);
    const cam = this.cam.clone();
    cam.layers.set(30);
    const rehearsal = async () => {
      // In bundels: per beeldje hooguit één nieuwe stof en niet te veel punten. Wacht er al een getal (rush), dan mag het in grotere happen.
      const queue = [...off.keys()], size = o => o.geometry?.attributes.position?.count || 0;
      while (queue.length) await new Promise(done => {
        this.chores.push(() => {
          const set = [], stuff = new Set(), many = world.rush ? 3 : 1;
          let points = 0;
          while (queue.length) {
            const o = queue[0];
            stuff.add(o.material);
            points += size(o);
            if (set.length && (stuff.size > many || points > 3e4 * many)) break;
            set.push(queue.shift());
          }
          this.debut(scene, cam, set);
          done();
        });
        this.dirty = true;
      });
      await this.settled();
      for (const [o, mask] of off) { o.layers.mask = mask; on.add(o); }
      off.clear();
    };
    world.compiling = world.first.then(async () => {
      const job = more?.();
      for (let reach = 0; reach !== undefined;) {
        reach = await steps(job, 12, hide); // wat er net bij kwam, doet nog niet mee
        if (this.over) return;
        hide();
        const late = list([...off.keys()]), made = Promise.all([r.compileAsync(late, this.cam, scene), this.shades(world, late)]);
        this.busy = Promise.all([this.busy, made]);
        await made;
        await rehearsal();
        if (reach === undefined) { world.compiled = world.drawn = true; world.hold = false; } else world.reach = reach;
        world.release?.();
        this.dirty = true;
      }
    });
    return world.first;
  }
  shadows(world) {
    const { shadowMap } = this.r;
    if (world.scene.userData.shadows) { shadowMap.enabled = true; shadowMap.type = world.scene.userData.shadows; }
  }
  // Shaders compileren duurt soms seconden. De videokaart doet dat naast de pagina, zodat typen gewoon doorgaat.
  prepare(world) {
    if (!world.compiling) {
      this.shadows(world);
      this.advance(world, 0);
      world.compiling = Promise.all([world.warm?.(this.r, this.cam), this.r.compileAsync(world.scene, this.cam), this.shades(world)]).then(() => this.settled()).then(() => { world.compiled = true; });
      this.busy = Promise.all([this.busy, world.compiling]);
    }
    return world.compiling;
  }
  // De schaduwkaart tekent met eigen shaders. Three maakt die pas in het eerste beeld en houdt dan alles op; zo staan ze klaar.
  shades(world, root = world.scene) {
    const { r } = this, known = new Set(), kit = new THREE.Group();
    if (r.shadowMap.enabled) root.traverse(m => {
      const q = m.material;
      if (!m.castShadow || !q || Array.isArray(q)) return;
      const own = m.customDepthMaterial, cut = q.alphaToCoverage ? .5 : q.alphaTest, side = q.shadowSide ?? FLIP[q.side];
      const key = [own?.uuid, side, cut, cut && q.map?.uuid, m.isSkinnedMesh, m.isInstancedMesh, !!m.instanceColor, !!m.morphTargetInfluences].join();
      if (known.has(key)) return;
      known.add(key);
      const material = own || new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking });
      Object.assign(material, { side, alphaMap:q.alphaMap, alphaTest:cut, map:q.map });
      kit.children.push(Object.assign(Object.create(m), { material, children:[] }));
    });
    if (!kit.children.length) return;
    (world.shades ??= []).push(kit); // vasthouden, anders gooit three de shaders weer weg
    const old = r.getRenderTarget(), other = new THREE.WebGLRenderTarget(1, 1);
    r.setRenderTarget(other);
    const done = r.compileAsync(kit, this.cam, world.scene);
    r.setRenderTarget(old);
    return done.finally(() => other.dispose());
  }
  // Wacht tot de videokaart klaar is, zonder de pagina op te houden.
  settled() {
    const gl = this.r.getContext(), mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    return new Promise(done => {
      let k = 0;
      const ask = () => { if (!mark || ++k > 150 || gl.isContextLost() || gl.getSyncParameter(mark, gl.SYNC_STATUS) === gl.SIGNALED) { gl.deleteSync(mark); done(); } else setTimeout(ask, 16); };
      setTimeout(ask, 8);
    });
  }
  advance(world, dt) {
    world.high = this.rect.h > this.rect.w * .95;
    world.update(this.now, dt, this.cam);
  }
  wait(s) { return new Promise(r => this.timers.push([this.now + s, r])); }
  clearTimers() { this.timers = []; }
  step(dt) {
    const d = dt * this.speed; this.now += d; this.time.value = this.now;
    const due = this.timers.filter(t => t[0] <= this.now);
    if (due.length) { this.timers = this.timers.filter(t => t[0] > this.now); due.forEach(t => t[1]()); }
    const w = this.world; if (!w || !this.ready) { if (w?.parts) this.chores.shift()?.(); return; } // de uitslag wacht soms op de rest van een beeld
    if (this.hurry || !this.timers.length || this.world?.hold) this.chores.shift()?.(); // tijdens de onthulling wacht het oefenen, tenzij het beeld nu nodig is
    if (w.draw) return w.draw(this, d); // meerdere beelden naast elkaar
    this.advance(w, d);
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
const R = 3, boltSize = n => clamp(1.2 * n ** -.30, .078, 1.05); // hoe meer flitsen, hoe kleiner: zo blijven ze te tellen
export class EarthWorld {
  constructor(stage) {
    this.kind = 'rate'; this.scene = new THREE.Scene(); this.scene.background = C.set('#0c1156').clone(); this.shake = 0;
    lights(this.scene, '#b9c4ff', '#2a2f8a');
    const globe = makeGlobe(R); globe.group.rotation.x = .18; this.earth = globe.turn; this.earth.rotation.y = -1.35; this.scene.add(globe.group, this.stars = makeStars()); this.clouds = stormClouds(R); this.earth.add(this.clouds.mesh);
    this.bolts = new THREE.InstancedMesh(boltGeo(), new THREE.MeshBasicMaterial({ vertexColors: true }), 3000);
    this.bolts.frustumCulled = false; this.bolts.count = 0; this.scene.add(this.bolts);
    this.ghosts = new THREE.InstancedMesh(boltGeo(), new THREE.MeshBasicMaterial({ color: '#4a5fe8' }), 1200); this.ghosts.frustumCulled = false; this.ghosts.count = 0; this.scene.add(this.ghosts); this.ghost = { n: 0 };
    this.glow = new Glows(this.scene); this.list = []; this.stuck = []; this.rate = 0; this.acc = 0; this.seq = 0; this.total = 0; this.frozen = false;
  }
  reset() { this.ghost.n = 0; this.list = []; this.stuck = []; this.rate = 0; this.acc = 0; this.total = 0; this.frozen = false; }
  set(n) {
    if (calm()) { this.stuck = Array.from({ length: Math.min(n, 1500) }, (_, i) => ({ dir: this.dir((i + .5) / Math.min(n, 1500), i * .381966, 1.0), size: boltSize(n), life: 1e9, born: -9, tilt: (rnd(i) - .5) * .7 })); return; } // zonder geknipper
    if (n && !this.rate) this.acc = .99; this.rate = n;
  }
  // punt op de kant van de aarde die je ziet
  dir(a, b, spread = 1.0) { const t = Math.acos(1 - a * (1 - Math.cos(spread))), p = b * Math.PI * 2; return V(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p) + .12, Math.cos(t)).normalize(); }
  strike(dir, size, life, now, amp = 1) {
    const b = { dir, size, life, born: now, tilt: (rnd(this.seq * 3.3) - .5) * .7 }; this.seq++;
    this.glow.add(T.copy(dir).multiplyScalar(R + .1), size * 2.6, calm() ? 1.2 : .5, '#ffd64a', amp * (calm() ? .5 : 1)); return b;
  }
  spot(i) { return this.dir((i * .7548777 + .37) % 1, (i * .5698403 + .2) % 1); } // vaste plek per nummer
  freeze() { const n = this.rate || this.stuck.length; this.reset(); this.frozen = true; this.ghost.n = Math.min(n, 1200); this.gsize = boltSize(n); }
  add(i) { this.stuck.push(this.strike(this.spot(i), .62, 1e9, this.now)); }
  poof() { this.ghost.n = 0; }
  update(now, dt, cam) {
    this.now = now; if (!this.frozen && !calm()) this.earth.rotation.y += dt * .035;
    const n = this.rate;
    if (n) {
      this.acc += n * dt; const size = boltSize(n), life = n > 900 ? .32 : n > 6 ? .42 : .8;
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
      M.scale(T2.set(s, s * (.4 + .6 * inn), s)); T.copy(b.dir).multiplyScalar(R + .02 + (1 - inn) * s * .6); M.setPosition(T); b.ghost ? this.ghosts.setMatrixAt(gj++, M) : this.bolts.setMatrixAt(j++, M);
    }
    this.ghosts.count = gj; this.ghosts.instanceMatrix.needsUpdate = true; this.bolts.count = j; this.bolts.instanceMatrix.needsUpdate = true; this.glow.update(now, cam); this.stars.rotation.y = now * .004;
    const storm = clamp(Math.log10(Math.max(1, n || this.stuck.length)) / 9), sky = this.clouds.uniforms; sky.storm.value += (storm - sky.storm.value) * (calm() ? 1 : 1 - Math.exp(-dt * 6)); sky.time.value = calm() ? 3 : now;
  }
  view() { return { look: V(0, .12, 0), dir: V(0, .1, 1), R: 3.5 }; }
}

/* ---------- menigte: puppy's of vliegtuigen, tot 5000 ----------
   steps: [[tot zoveel stuks, vorm], ...] van gedetailleerd naar eenvoudig. Elke vorm wordt pas gemaakt als hij nodig is. */
class Crowd {
  constructor(scene, steps, mat, tint, place, shade) {
    this.scene = scene; this.steps = steps; this.mat = mat; this.tint = tint; this.place = place;
    this.level = -1; this.meshes = []; this.n = 0; this.max = 0; this.now = 0;
    if (shade) { this.sh = shadows(scene, CAP, ...shade.look); this.foot = shade.size; }
    this.born = new Float32Array(CAP); this.died = new Float32Array(CAP).fill(-1); this.done = new Uint8Array(CAP);
  }
  mesh(level) {
    if (!this.meshes[level]) {
      const [cap, make] = this.steps[level], m = this.meshes[level] = new THREE.InstancedMesh(make(), this.mat, cap);
      m.frustumCulled = false; m.count = 0;
      for (let i = 0; i < cap; i++) m.setColorAt(i, this.tint(i));
      this.scene.add(m);
    }
    return this.meshes[level];
  }
  set(n, spread = .5) {
    n = Math.min(n, CAP); const add = n - this.n;
    for (let i = this.n; i < n; i++) { this.born[i] = this.now + (add > 1 ? spread * (i - this.n) / add + rnd(i) * .12 : 0); this.died[i] = -1; this.done[i] = 0; }
    for (let i = n; i < this.n; i++) { this.died[i] = this.now + rnd(i) * spread * .6; this.done[i] = 0; }
    this.max = Math.max(this.max, this.n, n); this.n = n;
  }
  clear() { this.n = this.max = 0; for (const m of this.meshes) if (m) m.count = 0; if (this.sh) this.sh.count = 0; }
  dirty() { this.done.fill(0); }
  update(now) {
    this.now = now;
    if (!this.max) { if (this.level >= 0) { this.mesh(this.level).count = 0; if (this.sh) this.sh.count = 0; } return; }
    const level = this.steps.findIndex(s => this.max <= s[0]);
    if (level !== this.level) { if (this.level >= 0) this.mesh(this.level).count = 0; this.level = level; this.dirty(); }
    const m = this.mesh(level); let top = 0, touched = false;
    for (let i = 0; i < this.max; i++) {
      if (this.done[i]) { if (this.done[i] === 1) top = i + 1; else if (m.count <= i) m.setMatrixAt(i, ZERO); continue; }
      touched = true; let s = 1; const age = now - this.born[i];
      if (this.died[i] >= 0) { s = 1 - clamp((now - this.died[i]) / .22); if (s === 0) { this.done[i] = 2; m.setMatrixAt(i, ZERO); this.sh?.setMatrixAt(i, ZERO); continue; } s *= 1.12; }
      if (age < 0) { m.setMatrixAt(i, ZERO); this.sh?.setMatrixAt(i, ZERO); top = i + 1; continue; }
      if (this.place(i, age, O) && this.died[i] < 0) this.done[i] = 1;
      O.scale.multiplyScalar(s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); top = i + 1;
      if (this.sh) { const k = s / (1 + O.position.y * .35), yaw = O.rotation.y; O.position.y = .025 + i * 1e-6; O.rotation.set(0, yaw, 0); O.scale.set(k * this.foot[0], 1, k * this.foot[1]); O.updateMatrix(); this.sh.setMatrixAt(i, O.matrix); }
    }
    this.max = Math.max(top, this.n); m.count = this.max; if (touched) m.instanceMatrix.needsUpdate = true;
    if (this.sh) { this.sh.count = this.max; if (touched) this.sh.instanceMatrix.needsUpdate = true; }
  }
}
// Maak de eenvoudige vormen alvast klaar op een rustig moment, zodat typen soepel blijft.
const ahead = steps => { const idle = window.requestIdleCallback || (f => setTimeout(f, 400)); steps.reduce((p, [, make]) => p.then(() => new Promise(r => idle(() => { make(); r(); }))), Promise.resolve()); };

/* ---------- 2. het nest ---------- */
const TOYS = ['#d5843c', '#efe2cc', '#5f5a68', '#a9643c', '#cfae82'];
export const COATS = ['#8792ac', '#8f5233', '#cf9458', '#5b5e74', '#b06f4e', '#a7b0c4'];
const nest = (() => { // plekken rond de moeder, in een zonnebloemspiraal
  const a = new Float32Array(CAP * 3); let i = 0, j = 0;
  while (i < CAP) { const r = Math.sqrt(8.6 + j * .5), t = j * 2.399963 + 1.15; j++; const x = Math.sin(t) * r, z = Math.cos(t) * r;
    if (z < 1 && z > -7 && Math.abs(x) < 2.1) continue; const loose = Math.min(.24, i * .006); a.set([x + (rnd(i * 3.7) - .5) * 2 * loose, z + .3 + (rnd(i * 5.9) - .5) * 2 * loose, (rnd(i) - .5) * 1.5 - x * .035], i * 3); i++; }
  return a;
})();
const pack = (() => {
  const slots = new Float32Array(CAP * 3);
  // De eerste honden staan naast elkaar, ook als je van voren kijkt.
  const front = [[0,.82],[-1.28,-.48],[1.28,-.48],[-1.68,1.08],[1.68,1.08],[0,-1.69]];
  for (let i = 0; i < CAP; i++) {
    const r = Math.sqrt(i * .82 + 1.4), t = i * 2.399963 + 1.7;
    const [x,z] = front[i] || [Math.sin(t) * r, Math.cos(t) * r];
    const loose = i < 6 ? 0 : Math.min(.26, i * .008);
    slots.set([x + (rnd(i * 3.7) - .5) * 2 * loose, z + (rnd(i * 5.9) - .5) * 2 * loose, (rnd(i) - .5) * 1.1 - x * .03], i * 3);
  }
  return slots;
})();

export class PuppyWorld {
  constructor(stage, o = {}) {
    this.stage = stage;
    this.o = o; const time = stage.time, bg = o.bg || '#ffd23f', mum = !o.toy;
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(bg, 60, 220); this.shake = 0;
    halo(stage, s, bg, mum ? '#0a93b4' : '#6fe0d0', mum ? .55 : .34);
    if (mum) daylight(s, { sky:'#fff8ea', ground:'#d9923a', key:2.7, rim:'#fff0cf', edge:1.9 });
    else daylight(s, { ground:'#4d8f92', key:2.8, rim:'#b9fff2', edge:2.1 });
    const mat = this.mat = dogMatte(time, this.lively = { value: calm() ? 0 : 1 });
    if (mum) {
      const bed = new THREE.Mesh(basket(), matte()); s.add(bed); blot(s, 3.9, 4.1, '#7a3c00', .75, -.36).position.z = -.05;
      this.tia = makeTia(); this.tia.group.position.set(0, .02, -.3); s.add(this.tia.group);
    } else {
      const bed = cushion(); bed.position.z = -.2; s.add(bed); blot(s, 3.75, 3.75, '#06292c', .55, -.5).position.z = -.1;
      this.ball = new THREE.Mesh(new THREE.SphereGeometry(.36, 32, 24), new THREE.MeshPhongMaterial({ color: '#f2b632', shininess: 60, specular: '#8a7a52' })); s.add(this.ball);
      this.ballSpot = blot(s, .5, .4, '#1c0d10', .4);
      this.trunk = new THREE.Mesh(suitcase(), matte()); s.add(this.trunk); this.trunkSpot = blot(s, 1.7, .8, '#1c0d10', .45);
    }
    const make = mum ? puppy : pom, steps = [[16, () => make(0)], [260, () => make(1)], [CAP, () => make(2)]], coats = mum ? COATS : TOYS, tint = i => C.set(coats[mum ? Math.floor(rnd(i * 1.3) * coats.length) : i % coats.length]), pup = mum ? nest : pack; this.slots = pup; ahead(steps);
    const put = (i, o) => { o.position.set(pup[i * 3], 0, pup[i * 3 + 1]); o.rotation.set(0, pup[i * 3 + 2], 0); o.scale.setScalar(1.02 + rnd(i * 7) * .18); };
    const shade = { look: mum ? ['#7a3c00', .8] : ['#12090e', .62], size: [.86, 1.02] };
    // gok: uit de lucht gevallen. Echt: een voor een onder moeder vandaan getuimeld.
    this.guess = new Crowd(s, steps, mat, tint, (i, t, o) => { put(i, o); if (calm() || t > .85) return true; if (!mum) { const e = ease(clamp(t / .7)); o.position.x *= 1 + (1 - e) * 1.4; o.position.z += (1 - e) * 2; o.position.y = Math.abs(Math.sin(t * 13)) * .22 * (1 - e); o.scale.multiplyScalar(clamp(t * 5)); return false; }
      const k = t / .42, y = k < 1 ? (1 - k * k) * 9 : Math.abs(Math.sin((t - .42) / .43 * Math.PI)) * .7; o.position.y = y; if (k >= 1) o.scale.y *= 1 - .25 * Math.max(0, 1 - (k - 1) * 5); return false; }, shade);
    this.real = new Crowd(s, steps, mat, tint, (i, t, o) => { put(i, o); if (calm() || t > .95) return true; if (!mum) { const e = ease(clamp(t / .8)); o.position.x *= 1 + (1 - e) * 2; o.position.z += (1 - e) * 3; o.position.y = Math.abs(Math.sin(t * 13)) * .25 * (1 - e); o.scale.multiplyScalar(clamp(t * 5)); return false; }
      const k = clamp(t / .62), e = k; o.position.x *= e; o.position.z = -1.2 + (o.position.z + 1.2) * e; o.position.y = k < 1 ? 1.2 * (1 - k) + Math.sin(k * Math.PI) * 3.1 : Math.sin((t - .62) / .33 * Math.PI) * .45; if (k < 1) o.rotation.x = k * Math.PI * 2; o.scale.multiplyScalar(.45 + .55 * k); return false; }, shade);
    this.ghost = new Crowd(s, steps.slice(1), new THREE.MeshBasicMaterial({ color: mum ? '#e0a400' : '#0a5a5e' }), () => C.set('#ffffff'), (i, t, o) => { put(i, o); return true; });
    this.shock = 0;
  }
  reset() { this.guess.clear(); this.real.clear(); this.ghost.clear(); this.mode = 'guess'; this.gone = false; }
  // Bij een leeg vakje zit er alvast één hond met een bal op het kussen. Dat zegt niets over het antwoord.
  set(n) { this.asked = n; this.guess.set(this.tia ? n : Math.max(1, n), clamp(n / 60, .15, 1.2)); }
  freeze() { const n = this.guess.n; this.guess.set(0, .3); this.ghost.set(n, 0); this.mode = 'real'; }
  add(i) { this.real.set(i + 1); if (i < this.ghost.n) { this.ghost.died[i] = this.now + .5; this.ghost.done[i] = 0; } this.bump = this.now; }
  poof() { for (let i = 0; i < this.ghost.max; i++) if (this.ghost.done[i] !== 2 && this.ghost.died[i] < 0) { this.ghost.died[i] = this.now + rnd(i) * .7; this.ghost.done[i] = 0; } this.ghost.n = 0; this.gone = true; }
  update(now, dt, cam) {
    this.now = now; this.lively.value = calm() ? 0 : 1; for (const c of [this.guess, this.real, this.ghost]) c.update(now);
    const n = this.mode === 'real' ? this.real.n : this.guess.n, w = clamp(Math.log10(n + 1) / 2.2); this.shock += (w - this.shock) * (calm() ? 1 : .06);
    const far = cam.position.length(); this.scene.fog.near = far * 1.02; this.scene.fog.far = far * 1.55 + 4;
    if (this.ball) {
      const ease1 = (o, on) => { o.k = calm() ? on : (o.k ?? on) + (on - (o.k ?? on)) * Math.min(1, dt * 12); o.visible = o.k > .02; o.scale.setScalar(Math.max(o.k, .01)); return o.k; };
      const b = this.ball, hop = calm() ? 0 : Math.abs(Math.sin(now * 2.1)) * .34, k = ease1(b, this.asked || this.mode === 'real' ? 0 : 1);
      b.position.set(1.12, .36 * k + hop, 1.2); b.rotation.set(now * .9, now * .5, 0); this.ballSpot.visible = b.visible; this.ballSpot.position.set(1.12, .02, 1.24); this.ballSpot.scale.set(.5 * k / (1 + hop), 1, .42 * k / (1 + hop));
      const q = ease1(this.trunk, n < 6 && this.ghost.max < 6 ? 1 : 0); this.trunk.position.set(-.95, 0, -2.1); this.trunk.rotation.y = -.16; this.trunk.scale.multiplyScalar(.86); this.trunkSpot.visible = this.trunk.visible; this.trunkSpot.position.set(-.95, .02, -2.0); this.trunkSpot.scale.set(1.75 * q, 1, .85 * q);
    }
    const t = this.tia; if (!t) return; t.lids.forEach(l => l.rotation.x = -.3 - this.shock * .7);
    if (!calm()) { t.head.rotation.y = Math.sin(now * .6) * .22; t.head.rotation.z = Math.sin(now * .43) * .06; t.head.rotation.x = .1 - this.shock * .16 + Math.sin(now * 1.3) * .03;
      const b = clamp((now - (this.bump ?? -9)) / .3); t.group.scale.set(1 + .05 * Math.sin(b * Math.PI), 1 - .07 * Math.sin(b * Math.PI), 1); }
  }
  view() {
    if (!this.tia && !this.asked && this.mode !== 'real') return { look:V(.32, .8, -.1), dir:V(0, .4, 1), fitH:2.9, fitW:3.7, snap:5 }; // leeg vakje: één hond van dichtbij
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
    this.stage = stage; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#c9566c', 90, 420); this.shake = 0;
    sky(s, [[0, '#ffb37e'], [.3, '#f0706a'], [.62, '#93357a'], [1, '#371a5c']], { at:[.86, .4], size:.75, power:.5, color:'#ffcf8c' });
    daylight(s, { sky:'#fdf0f4', ground:'#f0a08a', key:2.9, warm:'#fff0da', rim:'#ffb0c8', edge:2.4, from:[-5, 8, 6] });
    this.clouds = puffs(s, '#ffc6cc', 130);
    const mat = this.mat = matte(), steps = [[30, () => concorde(0)], [260, () => concorde(1)], [CAP, () => concorde(2)]], put = (i, o) => {
      let x = jet[i * 3], y = jet[i * 3 + 1], z = jet[i * 3 + 2];
      o.position.set(x, y + (calm() ? 0 : Math.sin(this.now * 1.6 + i * 1.7) * .07), z); o.rotation.set(-.03, 0, calm() ? 0 : Math.sin(this.now * 1.1 + i * 2.1) * .05); o.scale.setScalar(1); };
    const fly = (i, t, o) => { put(i, o); if (calm()) return true; if (!i && this.lead) return false; const k = clamp(t / 1.1), e = ease(k); o.position.z -= (1 - e) * 55; o.position.y -= (1 - e) * 5; o.position.x += Math.sin(e * Math.PI) * (i % 2 ? 3 : -3) * (1 - e); o.rotation.z += Math.sin(k * Math.PI) * (i % 2 ? -.8 : .8); return i > 300 && k >= 1; };
    const white = () => C.set('#ffffff'); ahead(steps);
    this.guess = new Crowd(s, steps, mat, white, fly); this.real = new Crowd(s, steps, mat, white, fly);
    this.ghost = new Crowd(s, steps.slice(1), new THREE.MeshBasicMaterial({ color: '#8d2a5c' }), white, (i, t, o) => { put(i, o); return true; });
    this.cl = Array.from({ length: 130 }, (_, i) => ({ x: (rnd(i) - .5) * 170, z: rnd(i + 500) * 200, s: .8 + rnd(i + 900) ** 2 * 2.1 }));
  }
  reset() { this.guess.clear(); this.real.clear(); this.ghost.clear(); this.mode = 'guess'; this.gone = false; }
  // Eén Concorde vliegt altijd voorop, ook als er nog niets is ingevuld.
  set(n) { this.asked = n; this.lead = true; this.guess.set(Math.max(1, n), clamp(n / 40, .1, 1.3)); }
  freeze() { const n = this.guess.n; this.lead = false; this.guess.set(0, .3); this.ghost.set(n, 0); this.mode = 'real'; }
  add(i) { this.real.set(i + 1); if (i < this.ghost.n) { this.ghost.died[i] = this.now + .55; this.ghost.done[i] = 0; } }
  poof() { PuppyWorld.prototype.poof.call(this); }
  update(now, dt, cam) {
    this.now = now; for (const c of [this.guess, this.real, this.ghost]) c.update(now);
    const f = this.view().R, sc = Math.max(1, f / 13);
    this.cl.forEach((c, i) => { if (!calm()) c.z -= dt * 13; if (c.z < 0) c.z += 200; const q = sc * c.s * Math.min(1, c.z / 14, (200 - c.z) / 14); O.position.set(c.x * sc, (-17 - c.s * 2) * sc, (c.z - 168) * sc); O.rotation.set(0, i, 0); O.scale.set(q * 1.5, q * .85, q * 1.3); O.updateMatrix(); this.clouds.setMatrixAt(i, O.matrix); });
    this.clouds.instanceMatrix.needsUpdate = true; this.scene.fog.near = 30 + f * 4; this.scene.fog.far = 130 + f * 12;
  }
  view() {
    const n = this.mode === 'real' ? Math.max(this.real.n, this.gone ? 0 : Math.min(this.ghost.n, 45)) : this.guess.n, r = Math.max(1, jetRows(n)), d = (r - 1) * 2.75;
    const R = Math.max(2, (r - 1) * 1.075 + 1.5), sea = clamp((R - 16) / 50);
    if (!this.asked && this.mode !== 'real') { // leeg vakje: dichtbij, met een langzaam draaiende camera
      const t = calm() ? 0 : this.now * .16;
      return { look: V(0, .02, .05), dir: V(-.95 + Math.sin(t) * .22, .34 + Math.sin(t * .7) * .1, .9), R: 1.82, tall: 1.3 };
    }
    if (r === 1) return { look: V(0, 0, 0), dir: V(-.75, .5, 1), R, tall: 1.3 };
    // De voorste Concorde staat altijd heel in beeld: reken uit hoe ver de camera moet staan zodat neus en laatste rij net passen.
    const g = this.stage.rect, H = this.stage.H, tan = Math.tan(this.stage.cam.fov * Math.PI / 360) * .91, tv = tan * g.h / H, tw = tan * g.w / H;
    const up = .78 - sea * .28, s = up / Math.hypot(up, 1), c = 1 / Math.hypot(up, 1), len = d + 4.4 + (d * .06 + 1.3) / up;
    const share = (s - tv * c) / (2 * s), far = len / (tv * (1 / (s + tv * c) + 1 / (s - tv * c))), wide = R / tw - len * (1 - share) * c;
    return { look: V(0, 0, 2.3 - len * share), dir: V(0, up, 1), R, d: Math.max(far, wide), snap:6 };
  }
}

