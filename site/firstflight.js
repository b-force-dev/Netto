// De eerste vlucht, over een klein landschap op ware grootte: duinen, schuur, telefoonpalen, huisjes, dorpen en de zee.
// Alles heeft een vaste plek in meters vanaf de start; de wereld zoomt uit met de gok.
import * as THREE from 'three';
import { join, noise, place } from './clay.js';
import { bake, makeFlyer } from './craft.js';
import { person } from './animals.js';
import { puffs, shadows } from './scenery.js';
import { matte, daylight, sky, blot } from './studio.js';
import { V, clamp, rnd, calm } from './worlds.js';

const X0 = -4.6, NEAR = 46, FAR = 122000, O = new THREE.Object3D(), C = new THREE.Color(), D = new THREE.Vector3(), tau = Math.PI * 2;
const SIDE = .68; // zo ver kijkt de camera schuin van rechts
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;
const toward = (a, b, k) => Math.exp(mix(Math.log(a), Math.log(b), k));
const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

/* ---------- de grond ----------
   Kust en heuvels zijn dezelfde sommen in JS en in de shader, zodat bomen en huizen er precies op staan.
   Elke vier keer verder uitzoomen neemt een grover patroon het over; daardoor blijft er op elke afstand iets te zien. */
const sn = (x, y) => Math.sin(x * 1.1 + 1.6 * Math.sin(y * .7 + 1.3)) * Math.cos(y * .9 + 1.2 * Math.sin(x * .6 + .4));
class Land {
  constructor() { this.u = { uS:{ value:.2 }, uL:{ value:new THREE.Vector4(1, .25, 0, 17) }, uT:{ value:0 }, uC:{ value:new THREE.Vector4() }, uH:{ value:new THREE.Vector2() }, uF:{ value:new THREE.Vector3(150, 600, 0) }, uTime:{ value:0 } }; }
  set(view) {
    const { uS, uL, uT, uC, uH, uF } = this.u, s = 9.2 / view, a = Math.log(view / NEAR) / Math.log(4), i = Math.max(0, Math.floor(a)), f = Math.max(0, a - i), z = this.z = clamp(Math.log(view / NEAR) / Math.log(FAR / NEAR));
    uS.value = this.s = s; uL.value.set(4 ** f, 4 ** (f - 1), i * 17.3, i * 17.3 + 17.3); uT.value = smooth(.3, .7, f);
    uC.value.set(mix(17, 6.6, z ** .7), mix(.25, 1.5, z), mix(.7, .9, z), smooth(.36, .5, z));
    uH.value.set(Math.max(4.2, 26 * s), mix(1.35, .34, z ** .5));
    const b = Math.max(0, Math.log(.9 / (s * 150)) / Math.log(4)), j = Math.floor(b); uF.value.set(150 * 4 ** j, 600 * 4 ** j, smooth(.35, .65, b - j));
  }
  lev(x, z, f) { const l = this.u.uL.value, X = (x - X0) * f, Z = z * f; return mix(sn(X * l.x + l.z, Z * l.x + l.z), sn(X * l.y + l.w, Z * l.y + l.w), this.u.uT.value); }
  coast(x, z) { const c = this.u.uC.value; return z + c.x + c.y * (x + 2) + this.lev(x, z, .45) * c.z; }
  river(x, z) { return this.lev(x + 4, z, .3) + .22 * this.lev(x, z + 3, .85) - .04; }
  high(x, z) { const h = this.u.uH.value, up = smooth(0, 5, -z - h.x); return up ? up * smooth(.2, 3, this.coast(x, z)) * h.y * (.6 + .4 * this.lev(x, z, .6) + .16 * this.lev(x + 9, z, 1.7)) : 0; }
}
const hex = c => `vec3(${new THREE.Color(c).toArray().map(v => v.toFixed(4)).join(',')})`;
const SHAPE = `uniform float uS, uT, uTime; uniform vec4 uL, uC; uniform vec2 uH; uniform vec3 uF; varying vec2 vP;
  float sn(vec2 p){ return sin(p.x * 1.1 + 1.6 * sin(p.y * .7 + 1.3)) * cos(p.y * .9 + 1.2 * sin(p.x * .6 + .4)); }
  float lev(vec2 p, float f){ vec2 q = (p - vec2(${X0}, 0.)) * f; return mix(sn(q * uL.x + uL.z), sn(q * uL.y + uL.w), uT); }
  float coast(vec2 p){ return p.y + uC.x + uC.y * (p.x + 2.) + lev(p, .45) * uC.z; }
  float river(vec2 p){ return lev(p + vec2(4., 0.), .3) + .22 * lev(p + vec2(0., 3.), .85) - .04; }
  float high(vec2 p){ float up = smoothstep(0., 5., -p.y - uH.x); return up * smoothstep(.2, 3., coast(p)) * uH.y * (.6 + .4 * lev(p, .6) + .16 * lev(p + vec2(9., 0.), 1.7)); }`;
const PAINT = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fine(vec2 p, float f){ return clamp(1.4 - length(fwidth(p)) * f * 2.2, 0., 1.); }
  float many(vec2 p, float f){ vec2 q = (p - vec2(${X0}, 0.)) * f; return mix(n2(q * uL.x + uL.z), n2(q * uL.y + uL.w), uT); }
  // akkers: een scheef lappendeken met heggen ertussen
  vec3 field(vec2 m, float size, float seed){
    vec2 g = m / size; g += (vec2(n2(g * .5 + seed), n2(g * .5 + seed + 31.)) - .5) * .5; g = mat2(.94, .34, -.34, .94) * g; g.x *= .62;
    float row = floor(g.y); g.x += h2(vec2(row, seed)) * 3.; vec2 id = floor(g), f = fract(g); float a = h2(id + seed), b = h2(id + seed + 7.);
    vec3 c = a < .2 ? ${hex('#dcc067')} : a < .4 ? ${hex('#a7c65f')} : a < .62 ? ${hex('#7fb253')} : a < .82 ? ${hex('#93bd5a')} : ${hex('#c6cf78')};
    vec2 w = fwidth(g); float turn = b > .5 ? f.x : f.y, k = sin(turn * 75.); c *= 1. + k * .06 * clamp(1.3 - (w.x + w.y) * 34., 0., 1.) + (b - .5) * .12;
    vec2 e = min(f, 1. - f), soft = min(w, .3) * .7, line = smoothstep(vec2(.014, .02) - soft, vec2(.022, .03) + soft, e);
    return mix(${hex('#4f8a45')}, c, line.x * line.y); }`;
const COVER = `{
    float land = coast(vP); vec2 m = (vP - vec2(${X0}, 0.)) / uS, r = m * .2;
    float far = length(m * vec2(.75, 1.)) + (many(vP, 1.3) - .5) * 130., dune = 1. - smoothstep(120., 300., far), beach = 1. - smoothstep(.12, .42, land + (many(vP, 2.6) - .5) * .3), sandy = max(dune, beach);
    // zand met windribbels
    float bend = n2(r * .55) * 7. + n2(r * 1.7) * 2., rib = sin(r.y * 15. + r.x * 3.2 + bend), tone = many(vP, .7);
    vec3 sand = mix(${hex('#e2b97c')}, ${hex('#f3d6a0')}, tone);
    sand *= 1. + (rib * .07 + pow(max(rib, 0.), 4.) * .07) * fine(r, 3.4) * smoothstep(.12, .55, n2(r * .4 + 9.)) + (n2(r * .9) - .5) * .12 + (h2(floor(r * 70.)) - .5) * .06 * fine(r, 40.);
    // gras en akkers
    vec3 meadow = mix(${hex('#7db452')}, ${hex('#a9cb68')}, many(vP + 3., .9)); meadow *= 1. + (many(vP, 5.) - .5) * .16;
    vec3 acre = mix(field(m, uF.x, 3.), field(m, uF.y, 11.), uF.z);
    float hill = smoothstep(.05, .3, high(vP));
    vec3 green = mix(mix(meadow, acre, .82), mix(${hex('#6fa650')}, ${hex('#94bd63')}, many(vP, 1.5)), hill * .75);
    float edge = clamp(sandy + (many(vP, 6.) - .5) * .5 * sandy * (1. - sandy) * 4., 0., 1.);
    vec3 c = mix(green, sand, edge);
    // een rivier, zodra je hoog genoeg zit
    float water = uC.w > 0. ? abs(river(vP)) / max(.02, length(vec2(dFdx(river(vP)), dFdy(river(vP)))) / max(1e-4, length(fwidth(vP)) * .7)) : 9., bank = .075 * uC.w * (.7 + .5 * n2(vP * .8));
    if (uC.w > 0.) { c = mix(${hex('#5f9a50')}, c, smoothstep(bank, bank + .07, water) * .6 + .4); c = mix(${hex('#58b4d6')}, c, smoothstep(bank - .012, bank + .012, water)); }
    // zee met branding
    if (land < .3) {
      float t = uTime * .25, sw = n2(vec2(vP.x * 1.3 + t, vP.y * 5. - t * .6)) - .5, sw2 = n2(vec2(vP.x * 4. - t, vP.y * 15. + t)) - .5;
      vec3 sea = mix(${hex('#7fd2d0')}, ${hex('#3c9fc9')}, smoothstep(0., 2.6, -land)); sea *= 1. + sw * .16 + sw2 * .14 * fine(vP, 9.);
      float w = land + (n2(vP * 3.) - .5) * .16, foam = smoothstep(.09, .02, abs(w + .06 + .05 * sin(uTime * .7))) + .55 * smoothstep(.05, .01, abs(w + .34 + .06 * sin(uTime * .7 + 1.4)));
      c = mix(c * mix(.82, 1., smoothstep(0., .25, land)), sea, smoothstep(.015, -.015, w)); c = mix(c, vec3(1.), clamp(foam, 0., 1.) * .85);
    }
    diffuseColor.rgb = c; }`;
function ground(scene, land) {
  const g = new THREE.PlaneGeometry(1, 1, 150, 110), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const v = .5 - P.getY(i), z = -95 + 111 * v ** .5; P.setXYZ(i, P.getX(i) * 2 * mix(75, 20, v), 0, z); }
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ roughness:1, transparent:true })); m.renderOrder = -5;
  m.material.onBeforeCompile = s => {
    Object.assign(s.uniforms, land.u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + SHAPE)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = normalize(vec3(high(position.xz - vec2(.2, 0.)) - high(position.xz + vec2(.2, 0.)), .4, high(position.xz - vec2(0., .2)) - high(position.xz + vec2(0., .2))));')
      .replace('#include <begin_vertex>', 'vP = position.xz; vec3 transformed = vec3(position.x, high(position.xz), position.z);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + SHAPE + PAINT).replace('#include <color_fragment>', '#include <color_fragment>\n' + COVER)
      .replace('#include <fog_fragment>', 'gl_FragColor.a = 1. - smoothstep(fogNear, fogFar, vFogDepth);'); // in de verte lost de grond op in de lucht
  };
  m.frustumCulled = false; scene.add(m); return m;
}

/* ---------- modellen, in meters, met de voorkant naar +z ---------- */
// zadeldak met de nok langs x
const gable = (w, h, d) => { const a = w / 2, b = d / 2, g = new THREE.BufferGeometry(), q = [[-a, 0, b], [a, 0, b], [a, h, 0], [-a, h, 0], [-a, 0, -b], [a, 0, -b]];
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 5, 4, 3, 5, 3, 2, 1, 5, 2, 4, 0, 3].flatMap(i => q[i]), 3)); g.computeVertexNormals(); return g; };
const block = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
// Bladerkroon: bol met bobbels, onderaan donker.
const leaf = (x, y, z, r, c, detail = 1, flat = .86) => {
  const g = new THREE.IcosahedronGeometry(1, detail), P = g.attributes.position, K = new Float32Array(P.count * 3), base = new THREE.Color(c);
  for (let i = 0; i < P.count; i++) { const a = P.getX(i), b = P.getY(i), e = P.getZ(i), n = noise(a * 2.1 + x * 3 + 20, b * 2.1 + 9, e * 2.1 + z * 3 + 20), k = 1 + (n - .5) * .42, t = clamp(.5 + b * .5); g.attributes.normal.setXYZ(i, a, b, e); P.setXYZ(i, x + a * k * r, y + b * k * r * flat, z + e * k * r); C.copy(base).multiplyScalar(.52 + t * .56 + (n - .5) * .3).toArray(K, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3)); return [g, null];
};
const GREEN = ['#5f9d48', '#74ad4f', '#4f8d49', '#86b655'];
const MODEL = {
  tree: () => join([[new THREE.CylinderGeometry(.2, .34, 3.2, 7).translate(0, 1.4, 0), '#7a5236'], leaf(0, 4.6, 0, 2.2, GREEN[0]), leaf(1.35, 4.0, .5, 1.5, GREEN[1]), leaf(-1.3, 4.1, -.3, 1.6, GREEN[2]), leaf(.2, 5.9, -.2, 1.55, GREEN[1]), leaf(-.3, 3.8, 1.3, 1.35, GREEN[3])]),
  bush: () => join([leaf(0, .55, 0, 1.15, '#8fa060', 2, .8), leaf(1.05, .4, .35, .85, '#a3ad69', 2, .8), leaf(-.95, .42, .4, .9, '#7f9657', 2, .8), leaf(.1, .35, -.95, .95, '#8fa060', 2, .8), leaf(.15, .3, 1.05, .7, '#a3ad69', 2, .8)]),
  // bos met straal 1: van dichtbij een groepje bomen, van ver een heel woud
  wood: () => join(Array.from({ length:13 }, (_, i) => { const a = i * 2.4, d = Math.sqrt(i / 13) * .7; return leaf(Math.cos(a) * d, .2 + (1 - d) * .1, Math.sin(a) * d, .25 + rnd(i) * .08, GREEN[i % 4], 1, 1.05); })),
  pole: () => join([[new THREE.CylinderGeometry(.1, .15, 8.4, 8).translate(0, 4, 0), '#7a5336'], [block(0, 7.35, 0, .14, .16, 2.3), '#6a462c'], [block(0, 6.7, 0, .12, .14, 1.7), '#6a462c'], ...[-1, -.45, .45, 1].map(z => [new THREE.CylinderGeometry(.06, .08, .22, 6).translate(0, 7.62, z), '#dff1ee', { gloss:.7 }])]),
  wires: () => join([-1, -.45, .45, 1].map(z => [new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length:9 }, (_, i) => new THREE.Vector3(i / 8 * 50, 7.72 - 4 * 1.05 * (i / 8) * (1 - i / 8), z))), 24, .03, 3), '#4a4c58'])),
  cottage: () => bake((g, { box, rod, plate }) => {
    const W = '#f7f2e6', T = '#5c8fa8', R = '#c0563f';
    box(g, '#a58f7a', 0, -.1, 0, 8.3, .7, 6.3); box(g, W, 0, 1.75, 0, 8, 3.1, 6);
    for (let i = 0; i < 9; i++) box(g, '#e4dcca', 0, .5 + i * .33, 0, 8.05, .035, 6.05);
    for (const s of [-1, 1]) { plate(g, W, [[-3, 3.3], [0, 5.75], [3, 3.3]], .2, 0).rotation.y = Math.PI / 2; const e = g.children[g.children.length - 1]; e.position.x = s * 3.88; box(g, '#46586a', s * 4, 4.15, 0, .1, .9, .7); box(g, '#fff', s * 4.0, 4.15, 0, .07, 1.1, .9); }
    for (const s of [-1, 1]) { const r = box(g, R, 0, 4.52, s * 1.72, 9, .16, 4.35, .05); r.rotation.x = s * .684; for (let i = 0; i < 6; i++) { const q = box(g, '#a94934', 0, 4.52 + .1 + (i - 2.5) * -.42, s * (1.78 + (i - 2.5) * .515), 9.02, .05, .06); q.rotation.x = s * .684; } }
    box(g, '#a4503c', 2.3, 5.9, -.6, .8, 1.9, .8); box(g, '#8a3f30', 2.3, 6.85, -.6, 1, .2, 1);
    for (const x of [-2.6, 2.6]) { box(g, '#fff', x, 1.95, 3.02, 1.35, 1.6, .1); box(g, '#46637c', x, 1.95, 3.06, 1.1, 1.35, .08); box(g, '#fff', x, 1.95, 3.1, .07, 1.35, .06); box(g, '#fff', x, 1.95, 3.1, 1.1, .07, .06); for (const s of [-1, 1]) box(g, T, x + s * .92, 1.95, 3.05, .42, 1.6, .1); }
    box(g, '#fff', 0, 1.45, 3.02, 1.35, 2.3, .1); box(g, '#35677f', 0, 1.35, 3.07, 1.05, 2.1, .08);
    box(g, '#b99a74', 0, .2, 4.1, 8, .3, 2.2); box(g, '#cdb08a', 0, .02, 5.45, 1.8, .25, .7); const p = box(g, R, 0, 3.05, 4.15, 8.4, .14, 2.6, .04); p.rotation.x = .2;
    for (const x of [-3.8, -1.3, 1.3, 3.8]) box(g, '#fff', x, 1.6, 5, .16, 2.6, .16); for (const s of [-1, 1]) { box(g, '#fff', s * 2.55, 1.15, 5, 2.4, .09, .09); for (let i = 0; i < 6; i++) box(g, '#fff', s * (1.6 + i * .38), .75, 5, .06, .8, .06); }
  }),
  // het houten schuurtje van de gebroeders, met de deuren open
  shed: () => bake((g, { box, rod, plate }) => {
    const wood = ['#a58560', '#987754', '#b29370', '#8d6f50']; box(g, '#4a3a30', 0, 1.6, -.1, 13, 3.1, 4.4);
    for (let i = 0; i < 34; i++) { const x = -6.6 + i * .4, c = wood[Math.floor(rnd(i * 3 + 2) * 4)]; if (Math.abs(x) > 3.6) box(g, c, x, 1.6, 2.45, .37, 3.3, .1); box(g, wood[(i * 7) % 4], x, 1.6, -2.45, .37, 3.3, .1); }
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) box(g, wood[(i * 5 + s + 1) % 4], s * 6.7, 1.6 + (1 - Math.abs(i - 5.5) / 6) * .85, -2.25 + i * .41, .1, 3.3 + (1 - Math.abs(i - 5.5) / 6) * 1.7, .38);
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const r = box(g, wood[(i * 3 + s + 1) % 4], 0, 4.86 - i * .37 + .05, s * (.3 + i * .57), 14, .1, .68); r.rotation.x = s * .575; }
    box(g, '#7d6146', 0, 3.3, 2.5, 7.6, .28, .14); for (const s of [-1, 1]) { const d = box(g, '#b08c62', s * 5.45, 1.55, 2.62, 3.5, 3, .1); box(g, '#7d6146', s * 5.45, 2.6, 2.7, 3.4, .2, .06); box(g, '#7d6146', s * 5.45, .5, 2.7, 3.4, .2, .06); rod(g, '#7d6146', [s * 3.9, .55, 2.7], [s * 7, 2.55, 2.7], .08); }
  }),
  // schijfcactus: platte schijven op elkaar, met rode vruchten
  cactus: () => { const L = [], pad = (x, y, z, w, h, turn, lean, c) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, turn, lean)), new THREE.Vector3(1, 1, 1)), at = (a, b, d) => new THREE.Vector3(a, b, d).applyMatrix4(m).toArray();
      L.push([place(new THREE.SphereGeometry(1, 16, 12), 0, h * .5, 0, w * .5, h * .54, .075).applyMatrix4(m), c]);
      for (let i = 0; i < 16; i++) { const a = i * 2.4, r = Math.sqrt(i / 16) * .82; for (const s of [-1, 1]) L.push([new THREE.ConeGeometry(.007, .05, 3).rotateX(s * Math.PI / 2).translate(...[Math.cos(a) * r * w * .5, h * .5 + Math.sin(a) * r * h * .54, s * (.075 * Math.sqrt(1 - r * r) + .014)]).applyMatrix4(m), '#fbf3cf']); }
      return t => at(Math.sin(t) * w * .47, h * .5 + Math.cos(t) * h * .52, 0); };
    const fruit = p => L.push([new THREE.SphereGeometry(1, 8, 6).scale(.055, .08, .055).translate(p[0], p[1] + .05, p[2]), '#d8405a', { gloss:.35 }]);
    const a = pad(0, -.05, 0, .52, .62, .2, 0, '#5f9e58'), b = pad(...a(-.55), .42, .5, .5, .45, '#6fae62'), c = pad(...a(.5), .44, .52, -.1, -.4, '#67a75c'), d = pad(...b(-.1), .34, .4, .1, .2, '#7fba6a'), e = pad(...c(.35), .33, .4, .6, -.5, '#79b567'), h = pad(.5, -.05, .22, .42, .46, .9, -.3, '#69a85c');
    pad(-.42, -.05, .2, .38, .42, -.7, .35, '#74b064'); [d(0), d(.5), d(-.5), e(0), e(.5), c(-.3), h(.1), h(-.5), b(.7)].forEach(fruit); return join(L); },
  tuft: () => join(Array.from({ length:17 }, (_, i) => { const a = i * 2.4, lean = .15 + rnd(i) * .5, h = .55 + rnd(i + 40) * .5, g = new THREE.ConeGeometry(.024, h, 3, 3).translate(0, h / 2, 0), P = g.attributes.position; for (let k = 0; k < P.count; k++) { const y = P.getY(k), q = .06 + lean * y * y; P.setX(k, P.getX(k) + Math.sin(a) * q); P.setZ(k, P.getZ(k) + Math.cos(a) * q); } return [g, i % 3 ? '#9fae58' : '#c6bc70']; })),
  // stuk duinhek van drie meter
  fence: () => bake((g, { box, rod }) => { box(g, '#8b6a49', -1.5, .55, 0, .1, 1.5, .1); for (let i = 1; i < 14; i++) { const b = box(g, i % 3 ? '#b8926a' : '#a67f58', -1.5 + i * .215, .5 + rnd(i) * .06, .02, .06, 1.1, .03); b.rotation.z = (rnd(i + 9) - .5) * .1; } for (const y of [.35, .8]) rod(g, '#6c6a6a', [-1.5, y, 0], [1.5, y, 0], .014); }),
  tripod: () => bake((g, { box, rod, disc }) => { for (let i = 0; i < 3; i++) rod(g, '#8a5a33', [Math.sin(i * tau / 3) * .45, 0, Math.cos(i * tau / 3) * .45], [0, 1.15, 0], .025); box(g, '#6d3f28', 0, 1.32, 0, .34, .34, .2, .02); box(g, '#2c2730', 0, 1.32, .16, .24, .24, .2, .02); disc(g, '#d6a54c', 0, 1.32, .3, .07, .1, .07, 14).rotation.x = Math.PI / 2; }),
  light: () => { const L = [[new THREE.CylinderGeometry(5.6, 6, 1.6, 20).translate(0, .4, 0), '#c9b79c']]; for (let i = 0; i < 6; i++) L.push([new THREE.CylinderGeometry(4 - (i + 1) * .3, 4 - i * .3, 6.4, 24, 1, true).translate(0, 4.4 + i * 6.4, 0), i % 2 ? '#fbf5ea' : '#d9483c']);
    L.push([new THREE.CylinderGeometry(3.3, 2.9, .8, 24).translate(0, 40, 0), '#2b3358'], [new THREE.CylinderGeometry(1.7, 1.7, 4, 16).translate(0, 42.2, 0), '#ffe28a', { gloss:.8 }], [new THREE.ConeGeometry(2.6, 3, 20).translate(0, 45.7, 0), '#d9483c'], [block(9, -.5, 1, 9, 5, 7), '#f7f1e4'], [gable(10, 3.4, 8).translate(9, 4.5, 1), '#b8503f']); return join(L); },
};
const ROOF = ['#d0573d', '#c24b37', '#7c8da4', '#dc7049', '#b8503b'], WALL = ['#f8f1e2', '#efe0c4', '#f3d9c0', '#dfe6e6', '#e9c9a6'];
// Huizen om een kerk. big: hoe dicht en hoe hoog; straal ongeveer 1.
const cluster = (n, size, tall, church, green = true) => join((() => {
  const L = [], put = []; const house = (x, z, w, h, d, a, i) => { const m = new THREE.Matrix4().makeRotationY(a).setPosition(x, 0, z), r = h * .55; L.push([block(0, -.06, 0, w, h + .06, d).applyMatrix4(m), WALL[i % 5]], [gable(w * 1.1, r, d * 1.18).translate(0, h, 0).applyMatrix4(m), ROOF[Math.floor(rnd(i * 5 + 1) * 5)]]); };
  const c = church; L.push([block(0, -.06, 0, c * 1.7, c * .8 + .06, c * .8), '#f7f1e4'], [gable(c * 1.8, c * .6, c * .95).translate(0, c * .8, 0), '#7a8596'], [block(-c * 1.05, -.06, 0, c * .55, c * 1.7 + .06, c * .55), '#fbf6ea'], [new THREE.ConeGeometry(c * .42, c * 1.5, 4).rotateY(Math.PI / 4).translate(-c * 1.05, c * 2.45, 0), '#5e6d84']); put.push([0, 0, c * 1.5]);
  for (let i = 0; put.length < n && i < n * 14; i++) { const d = Math.sqrt(rnd(i * 2.7 + n)) * .96, a = i * 2.39996, x = Math.cos(a) * d, z = Math.sin(a) * d * .9, k = size * (.8 + rnd(i + 5) * .5), w = k * 1.25, r = Math.hypot(w * 1.1, k * 1.18) / 2;
    if (put.some(([p, q, t]) => Math.hypot(p - x, q - z) < t + r + size * .12)) continue; put.push([x, z, r]); house(x, z, w, k * tall * (1 + (1 - d) * tall * .5), k, a + (rnd(i) > .5 ? 0 : Math.PI / 2), i); }
  for (let i = 0; green && i < n * 5; i++) { const a = i * 1.9 + .7, d = .25 + rnd(i * 3.3) * .85, x = Math.cos(a) * d, z = Math.sin(a) * d, r = size * (.3 + rnd(i + 3) * .2); if (put.some(([p, q, t]) => Math.hypot(p - x, q - z) < t + r * 1.1)) continue; put.push([x, z, r]); L.push(leaf(x, r * .95, z, r, GREEN[i % 4], 0, 1.1)); if (L.length > n * 3.4) break; }
  return L; })());
// hoe ver een model in werkelijkheid uitsteekt, in zijn eigen maat
const reach = k => once('reach' + k, () => { const P = once(k, MODEL[k]).attributes.position; let r = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > .02) r = Math.max(r, Math.hypot(P.getX(i), P.getZ(i))); return r; });
Object.assign(MODEL, { hamlet:() => cluster(15, .15, .62, .13), town:() => cluster(26, .125, .75, .12), city:() => cluster(24, .15, 1.05, .13, false) });
const mountain = () => { const n = 26, pos = [], clr = [], p = (i, j) => { const x = i / n * 2 - 1, z = j / n * 2 - 1, r = Math.hypot(x, z), rough = noise(x * 3 + 7, 2, z * 3 + 7) * .5 + noise(x * 8 + 3, 5, z * 8 + 3) * .22, h = Math.max(0, 1 - r) ** 1.15 * (.55 + rough * .95) + Math.max(0, 1 - Math.hypot(x - .42, z - .1) * 2) * .24 + Math.max(0, 1 - Math.hypot(x + .46, z + .1) * 2.1) * .3; return [x, r > .97 ? -.05 : h, z]; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = p(i, j), b = p(i + 1, j), c = p(i, j + 1), d = p(i + 1, j + 1); for (const t of (i + j) % 2 ? [[a, c, b], [b, c, d]] : [[a, c, d], [a, d, b]]) { const y = (t[0][1] + t[1][1] + t[2][1]) / 3, w = noise(t[0][0] * 9 + 4, 1, t[0][2] * 9 + 4) * .2; C.set(y > .5 + w - .1 ? '#fbfdff' : y > .2 + w ? '#8d93a6' : '#6f9b62'); for (const q of t) { pos.push(...q); clr.push(C.r, C.g, C.b); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.computeVertexNormals(); return join([[g]]); };
MODEL.mountain = mountain;

/* ---------- wat waar staat ----------
   r en h in meters. min en max: hoe groot het in beeld mag zijn (straal) voordat het krimpt of plaatsmaakt voor iets groters. */
const FIXED = [
  ['shed', -12.5, -27, 7.4, 5.2, .05], ['cottage', 36.5, -31, 5.6, 6.8, .3], ['tree', 25, -27, 2.9, 7.4, 1, 1], ['tree', 50, -31, 2.9, 7.4, 2.4, .9], ['cottage', 96, 21, 5.6, 6.8, .25], ['cottage', 128, -30, 5.6, 6.8, -.2], ['tree', 84, 24, 2.9, 7.4, .4, 1.1], ['light', 60, -610, 15, 47, .3], ['hamlet', 285, -175, 85, 34, .3],
  ['tripod', 6.6, 8.3, .6, 1.5, -2.6], ['cactus', 9, -11.5, .8, 1.2, .3, 1.25], ['cactus', 24.5, 9.6, .8, 1.2, 2.1, 1.1], ['cactus', -1.5, 12, .8, 1.2, .5, 1],
];
const FENCE = Array.from({ length:12 }, (_, i) => [3 + i * 2.98, 14.2 + Math.sin(i * .7) * .5, -Math.cos(i * .7) * .11]);
const LAYERS = [ // van groot naar klein, zodat het kleine wijkt
  { k:'mountain', unit:true, r:9000, h:4600, cell:16500, p:1, min:.2, max:3, seed:5, only:(x, z) => z < -4.6 && x > -7 },
  { k:'city', unit:true, r:3900, h:1500, cell:19000, p:.62, min:.13, max:.7, seed:21 }, { k:'town', unit:true, r:800, h:270, cell:4600, p:.72, min:.13, max:1.6, seed:33 }, { k:'hamlet', unit:true, r:85, h:34, cell:560, p:.45, min:.066, max:1.6, seed:47 }, { k:'cottage', r:5.6, h:6.8, cell:95, p:.5, min:.05, max:.6, seed:51, wild:true },
  ...[3400, 850, 212, 53, 13].map((r, i) => ({ k:'wood', unit:true, r, h:r * .55, cell:r * 3.1, p:.6, min:.085, max:.44, seed:60 + i, groups:true })),
  { k:'bush', r:2.1, h:2, cell:11, p:.24, min:.035, max:9, seed:77, dunes:true, groups:true },
  { k:'tree', r:2.9, h:7.4, cell:15, p:.42, min:.038, max:.5, seed:71, wild:true, groups:true }, { k:'cactus', r:.8, h:1.2, cell:7.5, p:.3, min:.05, max:9, seed:81, dunes:true }, { k:'tuft', r:.45, h:.85, cell:1.9, p:.42, min:.055, max:9, seed:91, dunes:true, groups:true, slope:true },
];
const CAP = { tuft:3200, bush:900, wood:1500, tree:1400, cactus:260, cottage:300, hamlet:480, town:160, city:120, mountain:60, pole:70, wires:70, fence:12, shed:1, tripod:1, light:1 };
const SPOTTED = 2200;

export class FlightWorld {
  constructor(stage) {
    this.stage = stage; this.time = stage.time; const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#bde6f3', 26, 75); this.shake = 0; this.labels = [];
    daylight(s, { sky:'#eef8ff', ground:'#a8946c', key:2.75, warm:'#fff1d6', rim:'#d5f2ff', edge:1.5, from:[-5, 9, 6] });
    this.air = sky(s, [[0, '#bde6f3'], [.62, '#bde6f3'], [.82, '#a6dff1'], [1, '#8fd6ee']]);
    this.land = new Land(); this.floor = ground(s, this.land);
    const mat = matte(), leafy = matte({ side:THREE.DoubleSide });
    this.kit = {}; for (const k in CAP) { const m = new THREE.InstancedMesh(once(k, MODEL[k]), k === 'tuft' ? leafy : mat, CAP[k]); m.frustumCulled = false; m.count = 0; s.add(m); this.kit[k] = m; if (k !== 'wires' && k !== 'light' && k !== 'shed') m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CAP[k] * 3).fill(1), 3); }
    this.spots = shadows(s, SPOTTED, '#2c3a26', .34);
    const brothers = { stand:{ coat:'#3a4258', legs:'#4a4350', shoe:'#241d1c', shirt:'#f3ead6', cap:'#4b3f39' }, wave:{ coat:'#8c5a3a', legs:'#39343c', shoe:'#241d1c', shirt:'#f3ead6', cap:'#6b5237' } };
    this.folk = [['stand', -1.5, -9.4, .4], ['wave', 2.2, 8.9, .9], ['wave', 34.5, -9.6, .1]].map(([pose, x, z, turn]) => { const m = new THREE.Mesh(person(pose, brothers[pose]), mat); s.add(m); return { m, x, z, turn }; });
    this.clouds = puffs(s, '#ffffff', 8, { fog:false });
    this.plane = makeFlyer(); this.flyer = this.plane.g; this.shadow = blot(s, 1, 1, '#4a3312', .5);
    const lay = c => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color:c, roughness:.8 })); this.strip = lay('#e0452f'); this.ghost = lay('#8a5a33'); this.ghost.material.transparent = true; this.ghost.material.opacity = .38; this.goal = lay('#fff8ea');
    const g = bake((q, { box }) => { box(q, '#9a6a3e', -9, .1, 0, 18.3, .1, .12); for (let i = 0; i < 10; i++) box(q, '#7d5230', -17.6 + i * 1.92, .035, 0, .2, .08, 1.1); }); this.rail = new THREE.Mesh(g, mat);
    s.add(this.flyer, this.strip, this.ghost, this.goal, this.rail); this.reset();
  }
  reset() { this.n = 0; this.g = 0; this.r = null; this.h = 0; this.V = NEAR; this.built = 0; }
  set(n) { this.n = n; }
  freeze() { this.g = this.n; this.r = 0; }
  add(i) { this.r = i + 1; }
  poof() { this.g = 0; }
  size() { return this.r === null ? this.n : Math.max(this.r, this.g); }

  /* Zet het decor neer voor deze schaal. Alleen nodig als de schaal of het beeld verandert. */
  build(s, f, lift) {
    const land = this.land, count = {}, taken = s < .15 ? [[2.5, -.7, 1.05]] : [], wide = Math.max(1, this.stage.rect.w / Math.max(1, this.stage.rect.h)); let spots = 0; for (const k in CAP) count[k] = 0;
    const put = (k, x, z, size, turn, tint, y = 0) => { const m = this.kit[k]; if (count[k] >= CAP[k] || size <= 0) return false; O.position.set(x, y, z); O.rotation.set(0, turn, 0); O.scale.setScalar(size); O.updateMatrix(); m.setMatrixAt(count[k], O.matrix); if (m.instanceColor) m.setColorAt(count[k], C.setRGB(tint, tint, tint)); count[k]++; return true; };
    const shade = (x, z, r, y) => { if (spots >= SPOTTED || r < .012) return; O.position.set(x + r * .22, y + .008, z - r * .1); O.rotation.set(0, 0, 0); O.scale.set(r * 1.5, 1, r * 1.25); O.updateMatrix(); this.spots.setMatrixAt(spots++, O.matrix); };
    // vrij van de baan, niet voor de baan, en onder de vleugels alleen laag spul
    const wings = 6.5 * f + .06, clear = (z, r, h) => { const low = h < lift * .55; return z < 0 ? -z - r > (low ? .24 : wings) : z - r > Math.max(low ? .24 : wings, h * 3.4 + .2); };
    const free = (x, z, r) => { for (const t of taken) { const a = t[0] - x, b = t[1] - z, d = t[2] + r; if (a * a + b * b < d * d) return false; } return true; };
    for (const [k, mx, mz, r, h, turn, grow = 1] of FIXED) { const R = r * s * grow, x = X0 + mx * s, z = mz * s, fade = smooth(k === 'cactus' ? .05 : .03, k === 'cactus' ? .08 : .05, R) * (k === 'light' ? smooth(-13, -9, z) : 1); if (!fade || R > 2 || !clear(z, R, h * s)) continue; taken.push([x, z, reach(k) * (k === 'hamlet' ? R : s * grow)]); const y = land.high(x, z); put(k, x, z, (k === 'hamlet' ? R : s * grow) * fade, turn, 1, y); shade(x, z, R * fade, y); }
    if (s > .02) { const k = smooth(.02, .035, s); for (const [mx, mz, turn] of FENCE) { const x = X0 + mx * s, z = mz * s; put('fence', x, z, s * k, turn, 1); taken.push([x, z, 1.6 * s]); } taken.push([X0 - 7 * s, 11 * s, 3 * s]); }
    const poles = smooth(.0055, .009, s); if (poles) { const z = -Math.max(17.5 * s, .3), a = Math.floor(-14 / (50 * s)), b = Math.ceil(17 / (50 * s)); for (let i = a; i <= b; i++) { const x = X0 + i * 50 * s; put('pole', x, z, s * poles, 0, 1); if (s > .035) put('wires', x, z, s, 0, 1); if (s * 50 > .6) shade(x, z, .32 * s, 0); taken.push([x, z, .5 * s]); } }
    for (const f of this.folk) taken.push([X0 + f.x * s, f.z * s, .7 * s]);
    for (const L of LAYERS) {
      const R = L.r * s; if (R < L.min * .8 || R > L.max) continue;
      const fade = smooth(L.min * .8, L.min * 1.15, R) * (1 - smooth(L.max * .8, L.max, R)); if (fade < .06) continue; const cell = L.cell * s, deep = L.k === 'mountain' ? 22 : L.k === 'tuft' ? 12 : 17;
      for (let j = Math.floor(-deep / cell); j <= 4.8 / cell; j++) {
        const zc = (j + .5) * cell, mid = Math.min(0, zc) * SIDE - .3, half = (6 + Math.max(0, -zc) * .36) * wide, a = Math.floor((mid - half - 1.5 - X0) / cell), b = Math.ceil((mid + half - X0) / cell);
        for (let i = a; i <= b; i++) {
          const id = i * 157.31 + j * 311.77 + L.seed, q = rnd(id), mass = L.groups ? .5 + .75 * sn(i * .38 + L.seed, j * .38) : .5; if (q > L.p * (L.groups ? smooth(.35, .8, mass) * 1.6 : 1)) continue;
          const mx = (i + .15 + rnd(id + 1.7) * .7) * L.cell, mz = (j + .15 + rnd(id + 3.1) * .7) * L.cell, x = X0 + mx * s, z = mz * s, near = Math.hypot(mx * .75, mz), grow = (.78 + rnd(id + 5.3) * .44) * (L.k === 'tuft' ? 1.15 : 1);
          if (L.k === 'tuft' && mx > -10 && mx < 9 && Math.abs(mz) < 7.4) continue; // hier staat de Flyer laag
          if (L.dunes ? near > 220 : near < (L.wild ? 120 : 230) + L.r) continue;
          const unit = L.unit ? R * grow : s * grow, r = reach(L.k) * unit, h = L.h * s * grow; if (L.only && !L.only(x, z)) continue; if (land.coast(x, z) < r + .3 || land.u.uC.value.w && Math.abs(land.river(x, z)) < (r + .14) * .42 || !clear(z, r, h) || !free(x, z, r)) continue;
          const y = land.high(x, z); if (L.k !== 'tuft') taken.push([x, z, r]); const there = put(L.k, x, z, unit * fade, L.k === 'cottage' || L.k === 'cactus' ? (rnd(id + 7) - .5) * 1.2 + .3 : q * 40, .86 + rnd(id + 9) * .26, y - (L.k === 'tuft' ? .02 : 0));
          if (there && L.k !== 'mountain' && (L.k !== 'tuft' || z > -4)) shade(x, z, r * fade * (L.k === 'tuft' ? .8 : 1), y);
        }
      }
    }
    for (const k in CAP) { const m = this.kit[k]; m.count = count[k]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } this.spots.count = spots; this.spots.instanceMatrix.needsUpdate = true; this.count = count;
  }
  update(now, dt, cam) {
    const n = this.size(), main = this.r === null ? n : this.r, still = calm(); this.empty = !n && this.r === null;
    this.h = main ? this.h > .5 ? toward(this.h, main, still ? 1 : 1 - Math.exp(-dt * 6)) : still ? main : Math.min(main, .6) : still ? 0 : this.h * Math.exp(-dt * 8);
    const goal = Math.max(NEAR, n * 1.22); this.V = toward(this.V, goal, still ? 1 : 1 - Math.exp(-dt * 7)); if (Math.abs(this.V / goal - 1) < .0015) this.V = goal;
    const s = this.s = 9.2 / this.V, d = Math.min(this.h, this.V) * s, f = Math.max(s, .1), up = smooth(.2, 6, this.h), lift = this.lift = Math.max(1.9 * s, .4) * up; this.land.set(this.V); this.land.u.uTime.value = still ? 0 : now;
    const key = `${this.V.toFixed(4)}/${this.stage.rect.w | 0}/${this.stage.rect.h | 0}`; if (key !== this.built) { this.built = key; this.build(s, f, Math.max(1.9 * s, .4)); }
    const dist = cam ? Math.max(15, cam.position.distanceTo(V(0, 1, 0))) : 18; this.scene.fog.near = dist * 1.25; this.scene.fog.far = dist * 3.3;
    if (cam) { cam.getWorldDirection(D); D.y = 0; D.normalize().multiplyScalar(this.scene.fog.far).add(cam.position).y = 0; const y = D.project(cam).y * .5 + .5; this.air.h.value = [0, y - .02, y + .05, y + .2]; }
    // de neus van de Flyer staat precies op de afstand
    this.flyer.scale.setScalar(f); this.flyer.position.set(X0 + d - 3.44 * f, .11 * s + lift + (still ? 0 : Math.sin(now * 2.3) * .05 * up), 0); this.flyer.rotation.set(up * -.03, Math.PI / 2, still ? 0 : Math.sin(now * 1.4) * .045 * up, 'YXZ'); this.plane.spin(still ? 0 : now * (main ? 26 : 5));
    this.shadow.position.set(this.flyer.position.x + lift * .2, .034, -lift * .1); this.shadow.scale.set(3.3 * f, 1, 7.4 * f); this.shadow.material.opacity = .52 - Math.min(.2, lift * .3);
    this.rail.visible = s > .03; this.rail.scale.setScalar(s); this.rail.position.set(X0, 0, 0);
    const w = Math.max(.1, .9 * s); this.strip.visible = d > .01; this.strip.position.set(X0 + d / 2, .014, 0); this.strip.scale.set(Math.max(.001, d), .02, w); this.goal.visible = d > .12; this.goal.position.set(X0 + d, .016, 0); this.goal.scale.set(.05, .028, w * 2.2);
    this.ghost.visible = this.g > 0; this.ghost.position.set(X0 + this.g * s / 2, .008, 0); this.ghost.scale.set(Math.max(.001, this.g * s), .012, w * 1.7);
    const man = smooth(.02, .035, s); for (const p of this.folk) { p.m.visible = man > 0; p.m.position.set(X0 + p.x * s, 0, p.z * s); p.m.rotation.y = p.turn; p.m.scale.setScalar(Math.max(.001, 1.75 * s * man)); }
    for (let i = 0; i < 8; i++) { const x = ((i * 8.3 + (still ? 0 : now * .12)) % 66) - 56; O.position.set(x, 4.6 + rnd(i + 5) * 2.2, -38 - rnd(i) * 9); O.rotation.set(0, i * 2, 0); O.scale.setScalar(.55 + rnd(i + 2) * .6); O.updateMatrix(); this.clouds.setMatrixAt(i, O.matrix); } this.clouds.instanceMatrix.needsUpdate = true;
  }
  view() {
    if (this.empty) return { look:V(-5.25, .3, 0), dir:V(.95, .3, 1), fitH:2.2, fitW:3.3, snap:5 };
    const z = this.land.z; return { look:V(.15, .75, -.2), dir:V(SIDE, mix(.34, .52, smooth(.1, 1, z)), 1), fitH:6.4, fitW:9.4, snap:8 };
  }
}
