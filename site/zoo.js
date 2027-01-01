// De eerste video ooit ging over olifanten en hun heel lange slurven. Dus: hoe langer je video, hoe langer de slurf.
import * as THREE from 'three';
import { Clay, join, noise } from './clay.js';
import { baking } from './craft.js';
import { makeTusker, tuskerPieces } from './elephant.js';
import { matte } from './studio.js';
import { paddock } from './mini/paddock.js';
import { giraffe } from './mini/herd.js';
import { V, clamp, rnd, calm } from './worlds.js';
import { slow } from './slow.js';

const O = new THREE.Object3D(), C = new THREE.Color(), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const flat = (c, o = {}) => new THREE.MeshBasicMaterial({ color:c, ...o });

const IDLE = 2.2, YAW = -.8, SPOT = V(1.05, 0, -.9);
// Elke seconde een vast stukje slurf. Een gewone slurf is maar een paar seconden, dus het lege beeld lijkt niet op het antwoord.
// Al na een paar tellen ligt hij op de grond, en heel grote gokken passen altijd in de hoop.
const reach = n => n <= 0 ? IDLE : .2 + 58 * n / (n + 145);

// Een hek van ruwe palen en planken, met een paar rotsblokken ervoor. face = de plek op een paal waar een teken past.
const line = x => -4.15 + .045 * (x - 1) ** 2, POSTS = [-7.1, -5.2, -3.3, -1.4, .5, 2.4, 4.3, 6.2, 8.1];
export const face = i => { const x = POSTS[i], z = line(x), a = -Math.atan(.09 * (x - 1)); return { x:x + Math.sin(a) * .15, y:1.02, z:z + Math.cos(a) * .15, a }; };
// En een plek op de bovenste plank, midden tussen paal i en de volgende.
export const board = i => { const x = POSTS[i], X = POSTS[i + 1], z = line(x), Z = line(X); return { x:(x + X) / 2, y:.98 + (rnd(i * 5 + .98) - .5) * .05, z:(z + Z) / 2 + .03, a:-Math.atan2(Z - z, X - x) }; };
const fence = slow(() => baking((g, { box, rod, disc }) => {
  POSTS.forEach((x, i) => {
    const z = line(x), a = -Math.atan(.09 * (x - 1)), h = 1.42 + .1 * rnd(i * 3), p = box(g, ['#a77a52', '#9c7049', '#b0845b'][i % 3], x, h / 2 - .05, z, .3, h, .28, .045);
    p.rotation.set((rnd(i) - .5) * .04, a, (rnd(i + 4) - .5) * .05);
    if (i === POSTS.length - 1) return;
    const X = POSTS[i + 1], Z = line(X), len = Math.hypot(X - x, Z - z);
    for (const y of [.42, .98]) {
      const r = box(g, ['#c0936a', '#b78a60', '#c99d73'][(i + (y > .5)) % 3], (x + X) / 2, y + (rnd(i * 5 + y) - .5) * .05, (z + Z) / 2 - .02, len, .2, .1, .04);
      r.rotation.set(0, -Math.atan2(Z - z, X - x), (rnd(i * 7 + y) - .5) * .035);
    }
  });
}));
const rocks = slow(function* () {
  const c = new Clay('#b89a80', .06);
  for (const [x, z, s, i] of [[-4.5, -2.75, .72, 1], [-3.62, -2.5, .42, 2], [-5.5, -2.3, .5, 3], [4.85, -2.6, .62, 4], [5.6, -2.15, .42, 5]]) {
    c.ball([x, s * .3, z], [s * 1.05, s * .66, s * .8], { rot:[.1 * i, i, .16 * (i % 3 - 1)], c:['#b89a80', '#a98b74', '#c2a68b'][i % 3] }).ball([x + s * .4, s * .3, z + s * .2], [s * .6, s * .45, s * .6], { rot:[0, i * 2, .2] });
  }
  c.rough((x, y, z) => (noise(x * 2.4, y * 3.4, z * 2.4) - .5) * .2 + (noise(x * 7, y * 12, z * 7) - .5) * .05);
  return join([[yield* c.sculpt({ cell:.11, box:[-6.4, -.1, -3.7, 6.4, 1.05, -1.4], floor:0, shade:.8 })]]);
});

// Een berg hooi.
const heap = slow(function* () {
  const c = new Clay('#d8b25a', .1);
  c.ball([0, .02, 0], [.52, .27, .4]).ball([.2, .05, .1], [.36, .3, .3]).rough((x, y, z) => (noise(x * 9, y * 9, z * 9) - .5) * .12);
  return join([[yield* c.sculpt({ cell:.055, box:[-.8, -.05, -.7, .8, .55, .7], floor:0, shade:.8 })]]);
});
const longNeck = slow(function* () { return giraffe(); });
export const zooPieces = [...tuskerPieces, fence, rocks, heap, longNeck];

// Het kader van een zoeker met een rood opnamelampje, zoals een camera uit 2005 (4 bij 3).
function viewfinder(scene) {
  const g = new THREE.Group(), white = flat('#ffffff', { transparent:true, opacity:.82, fog:false, depthTest:false }), red = flat('#ff3b30', { transparent:true, depthTest:false }), unit = new THREE.PlaneGeometry(1, 1);
  const bars = Array.from({ length:8 }, () => { const m = new THREE.Mesh(unit, white); m.renderOrder = 5; g.add(m); return m; });
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(1, 28), red);
  lamp.renderOrder = 5;
  g.add(lamp);
  scene.add(g);
  return (stage, cam, look, on) => {
    const { rect:r, H } = stage, d = cam.position.distanceTo(look), px = 2 * d * Math.tan(cam.fov * Math.PI / 360) / H;
    let w = r.w * .97, h = Math.min(r.h * .97, w * 1.12);
    w = Math.min(w, h * 4 / 3);
    const x = w / 2 * px, y = h / 2 * px, l = clamp(Math.min(w, h) * .085, 20, 46) * px, t = clamp(w * .0045, 2, 3.4) * px;
    let i = 0;
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      bars[i].position.set(a * (x - l / 2), b * y, 0); bars[i++].scale.set(l, t, 1);
      bars[i].position.set(a * x, b * (y - l / 2 + t / 2), 0); bars[i++].scale.set(t, l, 1);
    }
    lamp.position.set(x - l * .72, y - l * .72, 0); // rechts: links staat de giraffe
    lamp.scale.setScalar(t * 2.5);
    lamp.visible = on;
    g.position.copy(look);
    g.quaternion.copy(cam.quaternion);
  };
}

export class ZooWorld {
  constructor(stage) {
    this.stage = stage; this.shake = 0; this.labels = []; this.walks = true; // de onthulling telt vanaf de gok naar het antwoord
    const s = this.scene = new THREE.Scene();
    s.background = new THREE.Color('#9fd0ee');
    stage.r.shadowMap.enabled = true;
    stage.r.shadowMap.type = THREE.PCFSoftShadowMap;
    // Midden op een heldere dag: wit zonlicht van links en blauwe lucht erboven.
    s.add(new THREE.HemisphereLight('#d9ebff', '#b08a5e', 1.35));
    const sun = new THREE.DirectionalLight('#fff1d6', 3.6), rim = new THREE.DirectionalLight('#cfe4ff', 1.5);
    sun.position.set(-3.8, 7, 7.6); rim.position.set(6, 4.5, -7);
    sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0006; sun.shadow.normalBias = .025; sun.shadow.radius = 5;
    Object.assign(sun.shadow.camera, { left:-6, right:6, top:5, bottom:-5, near:1, far:22 });
    s.add(sun, rim);

    const air = this.air = paddock({ sun:V(-3.8, 7, 7.6), top:'#3f8fd8', mid:'#86c3ee', low:'#e2eef0', hills:['#a5c6cf', '#86ab80'], cover:.53 });
    air.sky(s);
    // Zand in het perk, gras erachter.
    this.floor = air.land(s, { key:'olifantenperk', grass:['#5f9440', '#9dc05c'], bare:`float ver=smoothstep(.5,-.5,p.y+4.5-.045*(p.x-1.)*(p.x-1.)+.5*(b.r-.5)); c=mix(mix(hex(176.,136.,92.),hex(226.,190.,140.),clamp(a.r*.5+b.g*.5+(e.a-.5)*.6*fine,0.,1.)),c,ver);` });
    const solid = matte();
    this.fence = new THREE.Group(); this.fence.add(new THREE.Mesh(fence(), solid)); s.add(this.fence);
    s.add(new THREE.Mesh(rocks(), solid));
    this.hay();
    const e = this.beast = makeTusker(); e.g.position.copy(SPOT); e.g.rotation.y = YAW; s.add(e.g);
    s.traverse(m => { if (m.isMesh && m.geometry.type !== 'PlaneGeometry') { m.castShadow = m !== this.floor && !m.material.isShaderMaterial; m.receiveShadow = true; } });
    // Achter het hek de rest van de dierentuin: gras, bomen, struiken en ver weg een giraffe.
    const trees = [[-8.2, 0, -11.5, 1, .95], [9.4, 0, -12.5, 2.3, 1.05], [-14, 0, -14, 4, 1.4], [15, 0, -13, .6, 1.3], ...Array.from({ length:22 }, (_, i) => [-52 + i * 5 + 2 * rnd(i), 0, -48 - 14 * rnd(i + 5), i * 1.7, .6 + .4 * rnd(i + 2)])];
    air.trees(s, trees, { seed:6 }); air.trees(s, Array.from({ length:17 }, (_, i) => [-19 + i * 2.4, -.1, -6.6 - 1.4 * rnd(i + 1), i * 2.1, .6 + .22 * rnd(i + 4), .5 + .3 * rnd(i + 8)]), { shrub:true, tone:1.1 });
    this.herd = [[-6.6, -17, .9, 1.25]].map(([x, z, a, k]) => { const g = new THREE.Group(); g.add(new THREE.Mesh(longNeck(), solid)); g.position.set(x, 0, z); g.rotation.y = a; g.scale.setScalar(k); s.add(g); return g; });
    this.film = viewfinder(s);
    this.look = V();
    this.reset();
  }
  hay() {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(heap(), matte()));
    const n = 620, m = new THREE.InstancedMesh(new THREE.CylinderGeometry(.008, .008, 1, 4), new THREE.MeshStandardMaterial({ roughness:.8 }), n);
    for (let i = 0; i < n; i++) {
      const a = rnd(i) * 6.283, r = Math.sqrt(rnd(i + .3)) * (i % 7 ? 1 : 1.55), x = Math.sin(a) * r * .58 + .07, z = Math.cos(a) * r * .46 + .03;
      O.position.set(x, .02 + .36 * Math.max(0, 1 - r * r) + .04 * rnd(i + 7), z); O.rotation.set(1.57 + (rnd(i + 2) - .5) * (r < 1 ? 1.1 : .1), 0, rnd(i + 5) * 6.283, 'YXZ'); O.rotation.y = rnd(i + 9) * 6.283; O.scale.set(1, .24 + .26 * rnd(i + 4), 1); O.updateMatrix();
      m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(['#e8c368', '#f0d284', '#d2a64c', '#dcb65c'][i % 4]));
    }
    g.add(m); g.position.set(2.6, 0, .7); g.scale.setScalar(.9); this.scene.add(g);
  }
  reset() { this.n = 0; this.length = IDLE; this.nod = 0; this.wide = 0; }
  set(n) { this.n = n; }
  add(i) { this.n = i + 1; }
  update(now, dt, cam) {
    const goal = reach(this.n), n = this.n, k = s => calm() || !dt ? 1 : 1 - Math.exp(-dt * s);
    const most = calm() || !dt ? 1e3 : 30 * dt; // een lange slurf rolt zichtbaar uit
    this.length += clamp((goal - this.length) * k(4.5), -most, most);
    // Een stompje: hij kijkt ernaar. Een berg slurf: oren wijd.
    const stub = n ? smooth(9, 2, n) : 0, heap = smooth(5, 40, this.length);
    this.nod += (stub * .24 + heap * .05 - this.nod) * k(3); this.wide += (heap * .9 - stub * .35 - this.wide) * k(3);
    this.beast.pose(0, 0, 0, calm() ? .9 : now, { length:this.length, nod:this.nod, look:-.05 * heap, wide:this.wide });
    this.air.u.uTime.value = calm() ? 1 : now;
    this.film(this.stage, cam, this.view().look, calm() || now % 1.3 < .8);
  }
  view() {
    const long = reach(this.n), j = smooth(2.2, 3.3, long), k = smooth(3, 5, long), tall = this.high ? 1 : 0;
    return { look:this.look.set(mix(mix(.72, .36, j), .12, k), mix(1.6, 1.25, k), mix(0, .5, k)), dir:V(.02, mix(.2, .36, k), 1), fitH:mix(4.5, 5.6, k), fitW:mix(mix(5.5, 6, j), 7.2, k) - tall * mix(.7, 1, k), snap:3.4 };
  }
}
