// Het grootste nest ooit. Moeder ligt op haar deken bij het vuur; elke pup van de gok ligt er echt, zolang je ze nog kunt tellen.
// Eén pup is een verwende pup op een kussen, tientallen worden een slapende hoop, duizenden vullen de kamer,
// en daarna staat er een zee van pups, met moeder bovenop.
import * as THREE from 'three';
import { noise } from './clay.js';
import { bake } from './craft.js';
import { matte } from './studio.js';
import { V, calm, clamp, rnd } from './worlds.js';
import { farmhouse, hill, ROOM, HEARTH, RUG, SUN } from './farmhouse.js';
import { makeMother, newborn, morsel, pelt, plump, REST } from './mastino.js';

const EXACT = 3000, FIRST = 320, LONG = .27, tau = Math.PI * 2, HOME = [.2, .46], AROUND = [.02, .34]; // HOME: het warmste plekje, tegen haar buik; AROUND: het midden van de kring om haar heen
const COATS = ['#c39a6c', '#4a4650', '#8a5f45', '#d8bd95', '#8f93a0', '#a9805a', '#5f4a42', '#e3d3b8'].map(c => new THREE.Color(c));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const O = new THREE.Object3D(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), N = V();

/* ---------- een plek voor elke pup ----------
   Een hoogtekaart van wat er al ligt. Elke pup zoekt de laagste plek dichtbij en komt daarop te liggen,
   dus elk aantal is een geldige hoop en niets steekt door iets anders heen. */
const CELL = .03, X0 = -8, Z0 = -3, NX = 560, NZ = 460;
class Heap {
  constructor(ground) { this.h = new Float32Array(NX * NZ).fill(NaN); this.ground = ground; } // de grond zelf wordt pas uitgerekend waar iemand ligt
  cell(x, z) { const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL); if (i < 0 || j < 0 || i >= NX || j >= NZ) return -1; const q = j * NX + i; if (this.h[q] !== this.h[q]) this.h[q] = this.ground(X0 + i * CELL, Z0 + j * CELL); return q; }
  at(x, z) { const q = this.cell(x, z); return q < 0 ? 99 : this.h[q]; }
  raise(x, z, y) { const q = this.cell(x, z); if (q >= 0 && this.h[q] < y) this.h[q] = y; }
  // Alles wat al in de kamer staat, zoals moeder.
  press(g, m, lift = 0) { const P = g.attributes.position, v = V(); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m); this.raise(v.x, v.z, v.y + lift); } }
  // Waar rust een pup met deze draai: hoogte en helling onder zijn lijf.
  rest(x, z, a, s) {
    const c = Math.cos(a), q = Math.sin(a); let top = -9, front = 0, rear = 0, left = 0, right = 0, sum = 0;
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const u = j * .42 * .5 * s, v = i * .5 * .44 * s, y = this.at(x + u * c + v * q, z - u * q + v * c); if (y > 50) return null; top = Math.max(top, y); sum += y; if (i > 0) front += y / 6; if (i < 0) rear += y / 6; if (j > 0) right += y / 5; if (j < 0) left += y / 5; }
    const pitch = clamp((front - rear) / (.5 * s), -.45, .45), roll = clamp((right - left) / (.42 * s), -.4, .4);
    return { y:mix(sum / 15, top, .72 + .28 * Math.min(1, (top - sum / 15) / .1)), pitch, roll };
  }
  fill(x, z, a, s, y, pitch, roll) { const c = Math.cos(a), q = Math.sin(a); for (let v = -.5; v <= .54; v += .1) for (let u = -.24; u <= .25; u += .08) { const r = 1 - (u / .27) ** 2 * .6 - Math.max(0, Math.abs(v) - .25) * .9; this.raise(x + (u * c + v * q) * s, z + (-u * q + v * c) * s, y + (.36 * r + v * pitch + u * roll) * s); } }
}
function settle(heap, count, { spread, high, floor, home = HOME, first = 0, bury = .02 }) {
  const list = [];
  for (let i = first; i < first + count; i++) {
    // De eersten kruipen tegen haar buik; daarna zoekt elke pup een vrije plek in een steeds wijdere kring om haar heen.
    const q = heap.ring ? smooth(5, 26, i) : 0, hx = home[0] + (AROUND[0] - home[0]) * q, hz = home[1] + (AROUND[1] - home[1]) * q;
    let best = null, cost = 1e9; const s = LONG * (.92 + .16 * rnd(i * 7 + 1)), tries = i < 400 ? 34 : 12;
    // Geen plek gevonden? Dan verder kijken: elke pup van de gok ligt er echt.
    for (let t = 0; t < tries || (!best && t < 600); t++) {
      const reach = spread(i) * (1 + .3 * Math.floor(t / tries));
      const b = rnd(i * 31 + t * 7.7) * tau, r = reach * Math.sqrt(rnd(i * 17 + t * 3.3)), x = hx + Math.sin(b) * r * 1.15, z = hz + Math.cos(b) * r;
      // De eersten liggen met hun kop naar haar buik; daarna ligt iedereen zoals hij viel.
      const a = i < 60 ? (rnd(i * 5 + t) - .5) * (i % 3 ? 2.6 : 1.8) + (i % 4 === 1 ? Math.PI : 0) : rnd(i * 13 + t * 1.9) * tau, p = heap.guard(x, z, i) ? null : heap.rest(x, z, a, s); if (!p || p.y > heap.lid(x, z)) continue;
      const w = Math.hypot(x - hx, z - hz) * (1 - .55 * q) + (p.y - floor(x, z)) * high + (Math.abs(p.pitch) + Math.abs(p.roll)) * .45;
      if (w < cost) { cost = w; best = { x, z, a, s, ...p }; }
    }
    if (!best) continue;
    heap.fill(best.x, best.z, best.a, best.s, best.y, best.pitch, best.roll); best.y -= bury * best.s / LONG * .5;
    list.push(best);
  }
  return list;
}
const matrixOf = p => { O.position.set(p.x, p.y, p.z); O.rotation.set(-p.pitch, p.a, p.roll, 'YXZ'); O.scale.setScalar(p.s); O.updateMatrix(); return O.matrix.toArray(); };

/* ---------- de zee van pups ----------
   Eén vast landschap dat met de gok omhoog komt, als een vloed. Wat onder de grond zou zitten, blijft op de grond liggen of is weg. */
const dune = (x, z) => { const r = Math.hypot(x, z * 1.05), far = smooth(6, 26, r); return hill(x, z) - .5 * Math.log(1 + (r / 1.9) ** 2) * (1 - .3 * smooth(20, 120, r)) + far * (2.4 * noise(x * .09 + 4, 3, z * .09 + 6) - .9) + smooth(1.6, 5, r) * .5 * (noise(x * .33 + 2, 5, z * .33) - .5) + smooth(30, 90, r) * 2.2 * (noise(x * .03 + 8, 1, z * .03 + 3) - .4); };
const tide = n => .75 + 3.55 * smooth(3.4, 8.2, Math.log10(Math.max(1, n)));

/* ---------- vacht van de pups ---------- */
function pupMatter(u, key, size) {
  return pelt({ size, key, uniforms:u, head:'attribute float aBorn; attribute float aFloor; uniform float uT, uTide, uLive;', body:`
    #ifdef USE_INSTANCING
      float ph = instanceMatrix[3].x * 37. + instanceMatrix[3].z * 91.;
      transformed.y *= 1. + uLive * .035 * sin(uT * 3.2 + ph) * smoothstep(.05, .3, position.y); // slapen: vlugge ademhaling
      transformed.x += uLive * .02 * sin(uT * 1.4 + ph * 1.3) * smoothstep(.15, .5, position.z);
      float k = clamp((uT - aBorn) * 1.9, 0., 1.), e = 1. - pow(1. - k, 3.); transformed *= mix(.02, 1., e); transformed.y += (abs(sin(k * 8.)) * .9 * (1. - k) * (1. - k) + (1. - e) * 1.2);
      // Vloedlijn: niet door de grond heen.
      float floorAt = uTide + instanceMatrix[3].y - aFloor; if (uTide > -50. && floorAt < 0.) { transformed.y += min(-floorAt, 9.) / length(instanceMatrix[1].xyz); transformed *= step(-.16, floorAt); }
    #endif` });
}
const cushion = () => bake((g, { box, ball, curve }) => {
  const red = '#8e2f3a', c = ball(g, red, 0, .055, 0, .215, .058, .17), gold = '#d8a94e'; c.geometry = c.geometry.clone();
  { const P = c.geometry.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), r = Math.hypot(x, z) || 1, a = Math.atan2(z, x), sq = 1 / Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, .2), dent = y > 0 ? 1 - .35 * Math.exp(-(r * r) * 3) : 1; P.setXYZ(i, x * sq, y * dent, z * sq); } c.geometry.computeVertexNormals(); }
  const edge = []; for (let i = 0; i < 40; i++) { const a = i / 40 * tau, sq = 1 / Math.pow(Math.abs(Math.cos(a)) ** 5 + Math.abs(Math.sin(a)) ** 5, .2); edge.push([Math.cos(a) * sq * .216, .054, Math.sin(a) * sq * .171]); } curve(g, gold, edge, .0055, true);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { ball(g, gold, x * .195, .05, z * .154, .013); for (let i = 0; i < 6; i++) curve(g, gold, [[x * .197, .048, z * .156], [x * (.215 + .006 * i), .03, z * (.19 - .005 * i)], [x * (.222 + .007 * i), .009, z * (.208 - .008 * i)]], .0028); }
});

export class LitterWorld {
  constructor(stage) {
    this.stage = stage; this.shake = 0; this.labels = [];
    const s = this.scene = new THREE.Scene(), r = stage.r; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.time = { value:0 }; this.house = farmhouse(s, this.time);
    const mum = this.mum = makeMother(); this.top = new THREE.Group(); this.top.add(mum.g); s.add(this.top); mum.g.position.y = .014; mum.g.updateMatrixWorld(true);

    // Plekken: eerst de kamer, dan het erf, met muren en haard als grens.
    const { left, back, right, front } = ROOM, shut = (x, z) => z < back + .06 || x < left + .05 || x > right - .05 || (z < back + .46 && (Math.abs(x - HEARTH) < .86 || Math.abs(x + .72) < .47)) || (Math.abs(x - HEARTH) < .8 && z < back + .72) || z > 8.4;
    const ground = (x, z) => shut(x, z) ? 99 : Math.abs(x) < 1 && Math.abs(z - RUG) < .61 ? .024 : 0;
    const heap = new Heap(ground), face = (h, y) => { for (let x = -.21; x <= .21; x += .025) for (let z = -.12; z <= .5; z += .025) h.raise(REST.x + x + z * -.1, REST.z + z, y); };
    const press = h => { for (const m of [mum.trunk, mum.skull, mum.wag]) h.press(m.geometry, m.matrixWorld); };
    press(heap); heap.guard = (x, z, i) => x > -.62 && x < .72 && z > -.42 && z < .17 && !(i % 9 === 7 && i < 90); heap.lid = (x, z) => Math.abs(x) < 1.25 && z > 0 && z < 2.2 ? .15 + .12 * smooth(-.3, .2, x) * smooth(1, .5, z) : .75; heap.ring = AROUND; face(heap, 60); // haar gezicht blijft altijd vrij
    const spread = i => .2 + .098 * Math.sqrt(i) + smooth(5, 26, i) * (.34 + .034 * Math.sqrt(i)) + 1.2 * smooth(400, 3000, i), far = [0, 0, 0];
    const more = (first, upto) => settle(heap, upto - first, { first, spread, high:5, floor:() => 0 }).map(p => { far[0] = Math.max(far[0], Math.abs(p.x) + .15); far[1] = Math.max(far[1], p.z + .16); far[2] = Math.max(far[2], p.y + .12); return { ...p, reach:[...far], m:matrixOf(p) }; }); // reach: hoe ver de hoop reikt, voor de camera
    this.pups = more(0, FIRST);
    // De rest komt op een rustig moment, of zodra de gok erom vraagt.
    this.rest_ = () => { if (this.pups.length === FIRST) this.pups.push(...more(FIRST, EXACT)); };
    this.flood = () => {
      if (this.crowd) return;
      const sea = new Heap(dune); press(sea); sea.guard = heap.guard; sea.lid = heap.lid; face(sea, 60);
      const crowd = this.crowd = settle(sea, 700, { spread:i => .3 + .1 * Math.sqrt(i), high:2.2, floor:dune });
      // Verder weg: pups op het oppervlak, dichter bij de camera meer.
      for (let i = 0; crowd.length < 2900 && i < 9000; i++) {
        const a = rnd(i * 1.7 + 4) * tau, d = 1.9 + 15 * rnd(i * 2.9 + 8) ** 1.5, x = Math.sin(a) * d, z = Math.cos(a) * d * (Math.cos(a) > 0 ? .62 : 1), e = .12, y = dune(x, z), t = rnd(i * 5) * tau, size = LONG * (.95 + .2 * rnd(i));
        if (Math.hypot(x, z) < 1.8 || (sea.at(x, z) > y + .1 && sea.at(x, z) < 50) || (x > left - .3 && x < left + .1 && z < front + .1) || (z < back + .5 && z > back - .3 && x > left && x < right)) continue;
        N.set(dune(x - e, z) - dune(x + e, z), 2 * e, dune(x, z - e) - dune(x, z + e)).normalize(); O.position.set(x, y - .01, z); O.quaternion.setFromUnitVectors(UP, N).multiply(Q.setFromAxisAngle(UP, t)); O.scale.setScalar(size); O.updateMatrix(); sea.fill(x, z, t, size, y, 0, 0); crowd.push({ x, y, z, m:O.matrix.toArray() });
      }
      for (const p of crowd) { p.m ??= matrixOf(p); p.low = Math.max(0, hill(p.x, p.z)); }
    };
    const idle = window.requestIdleCallback || (f => setTimeout(f, 500)); idle(() => { this.rest_(); idle(() => this.flood()); });

    // Vormen: van dichtbij drie houdingen, verder weg eenvoudiger, heel ver een worstje. Een klein worstje in elke pup werpt de schaduw.
    this.tide = { value:-99 }; this.live = { value:1 }; const u = { uT:this.time, uTide:this.tide, uLive:this.live }, fur = this.fur = pupMatter(u, 'pup', 2.6), rough = pupMatter(u, 'ver', 2.6);
    this.room = new THREE.Group(); s.add(this.room);
    const batch = (geo, mat, cap, cast) => { const g = geo.clone(), m = new THREE.InstancedMesh(g, mat, cap), born = new THREE.InstancedBufferAttribute(new Float32Array(cap).fill(-99), 1); const low = new THREE.InstancedBufferAttribute(new Float32Array(cap), 1); g.setAttribute('aBorn', born); g.setAttribute('aFloor', low); m.setColorAt(0, COATS[0]); m.count = 0; m.frustumCulled = false; m.castShadow = cast; m.receiveShadow = !cast; this.room.add(m); return { m, born, low, cap }; };
    this.near = [0, 1, 2].map(p => batch(newborn(p, 0), fur, 30, false)); this.mid = [0, 1, 2].map(p => batch(newborn(p, 1), fur, 280, false)); this.round = batch(plump(), fur, 800, false); this.far = batch(morsel(), rough, EXACT, false); this.cast = batch(morsel(.9), rough, 900, true);
    this.born = new Float32Array(EXACT).fill(-99);
    this.pillow = new THREE.Mesh(cushion(), matte({ roughness:.8 })); this.pillow.castShadow = this.pillow.receiveShadow = true; s.add(this.pillow); this.pillow.position.set(.27, .02, .56); this.pillow.rotation.y = -.25;
    const solo = { x:.27, y:.092, z:.555, a:.35, s:LONG, pitch:.04, roll:0 }; this.solo = { ...solo, m:matrixOf(solo) };
    this.carpet(s); this.reset();
  }
  // Het tapijt onder en achter de losse pups: één stukje vol pups, van bovenaf gefotografeerd en overal herhaald.
  carpet(scene) {
    const R = 66, S = 90, pos = [], idx = [], uv = []; for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) { const r = 175 * (i / R) ** 2.7 + i * .02, a = j / S * tau, x = Math.sin(a) * r, z = Math.cos(a) * r; pos.push(x, dune(x, z) + .035 + .05 * (noise(x * 4, 1, z * 4) - .5), z); uv.push(x / 1.7, z / 1.7); if (i < R) { const p = i * S + j, q = i * S + (j + 1) % S; idx.push(p, p + S, q, q, p + S, q + S); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    this.tile = new THREE.WebGLRenderTarget(512, 512, { type:THREE.HalfFloatType, generateMipmaps:true, minFilter:THREE.LinearMipmapLinearFilter, wrapS:THREE.RepeatWrapping, wrapT:THREE.RepeatWrapping, anisotropy:8 });
    const m = this.sheet = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map:this.tile.texture, roughness:1 })); m.receiveShadow = true; m.visible = false; m.frustumCulled = false; scene.add(m);
    m.material.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `vec2 q = vMapUv, w = mat2(.8, .6, -.6, .8) * q * .41 + .3; vec3 a = texture2D(map, q).rgb, b = texture2D(map, w).rgb; diffuseColor.rgb *= mix(a, b, smoothstep(.3, .7, .5 + .5 * sin(q.x * .37 + 2. * sin(q.y * .23))));`); };
  }
  warm(r) {
    const s = new THREE.Scene(), cam = new THREE.OrthographicCamera(-.85, .85, .85, -.85, .1, 9), w = 1.7; cam.position.y = 5; cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0);
    const mats = COATS.map(c => { const m = new THREE.MeshLambertMaterial({ vertexColors:true, color:c }); return m; }); s.background = new THREE.Color('#6e513b'); s.add(new THREE.AmbientLight('#ffffff', 1.1)); const d = new THREE.DirectionalLight('#ffffff', 2.4); d.position.set(-.5, 2, -.2); s.add(d);
    for (let i = 0; i < 120; i++) { const x = (rnd(i * 3) - .5) * w, z = (rnd(i * 5 + 2) - .5) * w, g = newborn(i % 5 === 1 ? 1 : i % 5 === 3 ? 2 : 0, 1), a = rnd(i * 7) * tau; for (const p of [-w, 0, w]) for (const q of [-w, 0, w]) { if (Math.abs(x + p) > 1.05 || Math.abs(z + q) > 1.05) continue; const m = new THREE.Mesh(g, mats[Math.floor(rnd(i * 11) * COATS.length)]); m.position.set(x + p, i * .004, z + q); m.rotation.y = a; m.scale.setScalar(LONG); s.add(m); } }
    const old = r.getRenderTarget(), shadow = r.shadowMap.autoUpdate; r.setRenderTarget(this.tile); r.clear(); r.render(s, cam); r.setRenderTarget(old); r.shadowMap.autoUpdate = shadow;
  }
  reset() { this.n = 0; this.shown = -1; this.now ??= 0; this.born?.fill(-99); this.mood = 0; this.lg = 0; this.rise = 0; this.party = 0; this.joy = -9; }
  set(n, real = false) { this.n = n; if (real) { this.joy = this.now; this.party = 1.7; } else this.party = 0; }
  rest() { this.joy = -9; }
  // Welke pup krijgt welke vorm: de dichtstbijzijnde de mooiste.
  arrange(cam) {
    const n = this.n, sea = n > EXACT, one = n === 1, list = one ? [this.solo] : sea ? this.crowd : this.pups, count = sea ? list.length : Math.min(n, list.length), now = this.now, last = this.last || 0;
    if (!sea) for (let i = 0; i < count; i++) if (i >= last || (one && last !== 1) || (last === 1 && n > 1)) this.born[i] = calm() ? -99 : now + .45 * (i - last) / Math.max(12, count - last) + .1 * rnd(i);
    if (!sea) this.last = count; else if (last <= EXACT) this.last = EXACT;
    const lift = sea ? tide(n) : 0, look = this.pose.look.clone().sub(cam).normalize(), away = list.map(q => (q.x - cam.x) ** 2 + (q.y + lift - cam.y) ** 2 + (q.z - cam.z) ** 2), top = new Map(), spot = q => Math.round(q.x / .11) * 999 + Math.round(q.z / .11);
    const g = this.stage.rect, tan = Math.tan(18 * Math.PI / 180), wide = tan * Math.max(1, g.w / g.h) * 1.25 + .1, high = tan * 1.25 + .1, side = V().crossVectors(look, UP).normalize(), over = V().crossVectors(side, look), at = V();
    const seen = q => { at.set(q.x - cam.x, q.y + lift - cam.y, q.z - cam.z); const f = at.dot(look); return f > .2 && Math.abs(at.dot(side)) < f * wide + .2 && Math.abs(at.dot(over)) < f * high + .2; };
    if (!sea && n > FIRST) for (let i = 0; i < count; i++) { const k = spot(list[i]); top.set(k, Math.max(top.get(k) ?? 0, list[i].y)); }
    const order = []; for (let i = 0; i < count; i++) if (sea ? seen(list[i]) : !(top.get(spot(list[i])) > list[i].y + .17)) order.push(i); order.sort((a, b) => away[a] - away[b]);
    const all = [...this.near, ...this.mid, this.round, this.far, this.cast]; all.forEach(b => { b.m.count = 0; });
    const put = (b, i) => { const k = b.m.count++; b.m.instanceMatrix.array.set(list[i].m, k * 16); b.m.setColorAt(k, COATS[one ? 3 : Math.floor(rnd(i * 1.37 + 3) * COATS.length)]); b.born.array[k] = sea ? -99 : this.born[i]; b.low.array[k] = sea ? list[i].low : 0; };
    const fine = sea ? 14 : count > 400 ? 16 : count > 60 ? 24 : 34, some = sea ? 200 : count > 400 ? 90 : 150;
    order.forEach((i, rank) => { const v = one ? 1 : i % 6 === 2 ? 1 : i % 6 === 4 ? 2 : 0, a = this.near[v], b = this.mid[v]; if (rank < fine && a.m.count < a.cap) put(a, i); else if (rank < fine + some && b.m.count < b.cap) put(b, i); else if (this.round.m.count < 800) put(this.round, i); else put(this.far, i); if (this.cast.m.count < (count > 400 ? 360 : 900)) put(this.cast, i); });
    all.forEach(b => { b.m.instanceMatrix.needsUpdate = b.born.needsUpdate = b.low.needsUpdate = true; if (b.m.instanceColor) b.m.instanceColor.needsUpdate = true; });
    this.tide.value = sea ? 0 : -99;
  }
  update(now, dt) {
    const still = calm(), k = r => still || !dt ? 1 : 1 - Math.exp(-dt * r), n = this.n; this.now = now; this.time.value = still ? 2 : now; this.live.value = still ? 0 : 1;
    if (still) this.born.fill(-99);
    if (this.shown !== n) { if (n > FIRST) this.rest_(); if (n > EXACT) this.flood(); this.pose = this.frame(n); this.arrange(this.pose.eye); this.shown = n; }
    const sea = n > EXACT, lg = Math.log10(n + 1); this.rise += ((sea ? tide(n) : 0) - this.rise) * k(4); if (!sea && this.rise < .002) this.rise = 0;
    this.top.position.y = this.rise; this.room.position.y = this.rise; this.tide.value = sea ? this.rise : -99; this.sheet.visible = this.rise > .3 && sea; this.sheet.position.y = this.rise;
    this.house.out.visible = sea; this.house.tall.visible = !sea; this.mum.hair.forEach(m => { m.visible = this.pose.d < 7; }); this.house.low.forEach(q => { q.visible = this.rise < 1.6; });
    const P = this.pillow, want = n === 1 ? 1 : 0; P.k = (P.k ?? 0) + (want - (P.k ?? 0)) * k(9); P.visible = P.k > .02; P.scale.setScalar(Math.max(.01, P.k));
    // Moeder: doezelt, kijkt op als er pups bij komen, en slaakt een diepe zucht bij het echte aantal.
    const m = this.mum, sigh = still ? 0 : Math.sin(clamp((now - this.joy) / 1.7) * Math.PI), t = still ? 0 : now, blink = still ? 0 : smooth(.93, .97, (t * .17) % 1) * smooth(1, .975, (t * .17) % 1);
    this.mood += ((n ? .3 - .3 * smooth(1, 3.4, lg) : .36) - this.mood) * k(3); m.breath.value = .5 + .5 * Math.sin(t * 1.25) + sigh * 1.8; m.lids(clamp(this.mood + .04 * Math.sin(t * .6) + blink - sigh * .25));
    m.face.rotation.set(REST.tilt + .012 * Math.sin(t * 1.25) - sigh * .05, REST.yaw + .03 * Math.sin(t * .33), .02 * Math.sin(t * .41), 'YXZ'); m.wag.rotation.y = still ? 0 : .1 * Math.sin(t * 1.1) + (sigh * .45 + .12 * smooth(0, 1, n)) * Math.sin(t * 9) * (sigh ? 1 : smooth(.6, .9, Math.sin(t * .5)));
    this.house.lamp.intensity = still ? 1.5 : 1.5 + .22 * Math.sin(t * 7.3) + .16 * Math.sin(t * 12.7 + 2);
    // De schaduwkaart ligt strak om wat er te zien is.
    const S = this.house.sun, box = this.pose.shade, y = this.rise; S.target.position.set(.1, y + .1, .3); S.position.copy(S.target.position).addScaledVector(SUN, 22); if (S.shadow.camera.right !== box) { Object.assign(S.shadow.camera, { left:-box, right:box, top:box, bottom:-box, near:2, far:44 }); S.shadow.camera.updateProjectionMatrix(); }
  }
  frame(n) {
    const g = this.stage.rect, slim = clamp((1.15 - g.w / g.h) / .5), sea = n > EXACT, lg = Math.log10(n + 1);
    if (sea) { const y = tide(n), d = 4.6, dir = V(.12, .3, 1).normalize(), look = V(.05, y + .52, 0); return { look, dir, d, eye:look.clone().addScaledVector(dir, d), shade:6, snap:3.4 }; }
    const [w, z, h] = n > 1 ? this.pups[Math.min(n, this.pups.length) - 1].reach : [.5, .74, .4], q = smooth(1.5, 3.3, lg);
    const W = Math.max(.9, Math.min(w, 4.2)), F = Math.max(.72, Math.min(z, 4)), T = Math.max(.5, h), up = mix(.30, .52, q) + slim * .05, dir = V(mix(.1, .22, q), up, 1).normalize();
    // Liever wat pups buiten de rand dan honden die te klein worden om te zien.
    const look = V(mix(-.01, .2, q), mix(.3, .35, q) + (T - .5) * .4, mix(.1, (F - 1.2) * .42, q)), tan = Math.tan(18 * Math.PI / 180) * .93, half = Math.max(.84, Math.min(W + .04, 1.0 + .19 * lg)), deep = (F + .5) * dir.y * .5 + T * .62;
    let dv = Math.max(half / (tan * g.w / this.stage.H), deep / (tan * g.h / this.stage.H)) + F * .62 * dir.z;
    dv = Math.min(dv, 9.5); // een smalle strook snijdt liever af
    return { look, dir, d:dv, eye:look.clone().addScaledVector(dir, dv), shade:clamp(half * 1.35, 1.5, 7), snap:3.4 };
  }
  view() { const g = this.stage.rect, key = `${this.n}/${Math.round(g.w)}/${Math.round(g.h)}`; if (this.key !== key) { this.key = key; this.pose = this.frame(this.n); } return this.pose; }
}
