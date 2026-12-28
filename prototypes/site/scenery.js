// Decor: wolken, heuvels, duinen, maan, hondenmand en stopwatch. Alles in code, elk stuk één tekenopdracht.
import * as THREE from 'three';
import { Clay, join, orb, place, noise } from './clay.js';
import { bake, shine } from './craft.js';
import { matte, blotGeo, blotMaterial } from './studio.js';

const cache = new Map(), tau = Math.PI * 2;
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- wolken ---------- */
export const puff = () => once('puff', () => {
  const c = new Clay('#ffffff', .2);
  for (const [x, y, z, r] of [[0, .12, 0, 1.02], [1.05, -.02, .15, .74], [-1.1, -.04, .1, .8], [.45, .5, -.1, .68], [-.5, .42, .15, .62], [.3, -.05, .75, .66], [-.5, -.08, -.65, .7], [1.85, -.16, 0, .44], [-1.9, -.16, -.1, .5]]) c.ball([x, y, z], [r, r * .78, r * .9]);
  // Kleine bollen bovenop geven de bloemkoolvorm van een echte stapelwolk.
  for (let i = 0; i < 34; i++) { const a = i * 2.39996, d = Math.sqrt((i + .5) / 34), x = Math.cos(a) * d * 1.95, z = Math.sin(a) * d * 1, top = .82 * (1 - d * d) + .12 + (noise(i * 1.7, 3, 8) - .5) * .3; c.ball([x, top, z], .24 + noise(i * 2.3, 9, 1) * .24, { k:.26 }); }
  c.rough((x, y, z) => (noise(x * 3.4 + 9, y * 3.4 + 5, z * 3.4) - .5) * .07);
  const g = c.build({ cell:.14, box:[-2.7, -1.1, -1.7, 2.6, 1.5, 1.8], shade:.2 }), P = g.attributes.position, K = g.attributes.color;
  // Onderkant in de schaduw en iets paarser.
  for (let i = 0; i < P.count; i++) { const t = smooth(-.75, .55, P.getY(i)); K.setXYZ(i, K.getX(i) * (.7 + .3 * t), K.getY(i) * (.66 + .34 * t), K.getZ(i) * (.8 + .2 * t)); }
  return join([[g]]);
});
// Wolkenverf: naar de rand toe lost de wolk op in de lucht.
export function vapour(options) {
  const c = new THREE.Color(options.color), m = matte({ roughness:1, transparent:true, ...options, color:c.clone().multiplyScalar(.62), emissive:c.clone().multiplyScalar(.4) }), before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { before.call(m, s, r); s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a *= smoothstep(0., .22, abs(dot(normalize(vNormal), normalize(vViewPosition))));\n#include <opaque_fragment>'); };
  m.customProgramCacheKey = () => 'damp';
  return m;
}
export function puffs(scene, color, n, options = {}) {
  const m = new THREE.InstancedMesh(puff(), vapour({ color, ...options }), n);
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

/* ---------- landschap ----------
   Een rooster van heuvels. height en color krijgen een plek en geven hoogte en kleur terug. */
export function terrain(scene, { x = 70, near = 10, far = -80, cols = 90, rows = 56, height, color, skin = 'grass' }) {
  const g = new THREE.PlaneGeometry(1, 1, cols, rows), P = g.attributes.position, K = new Float32Array(P.count * 3), c = new THREE.Color();
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i) * 2, v = .5 - P.getY(i); // v: 0 = ver, 1 = dichtbij; dichtbij fijner
    const X = u * x, Z = far + (near - far) * Math.pow(v, .62);
    P.setXYZ(i, X, height(X, Z), Z);
  }
  // De helling komt uit de hoogte zelf, zodat twee stroken naadloos op elkaar aansluiten.
  const N = g.attributes.normal, n = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) { const X = P.getX(i), Y = P.getY(i), Z = P.getZ(i); n.set(Y - height(X + .4, Z), .4, Y - height(X, Z + .4)).normalize(); N.setXYZ(i, n.x, n.y, n.z); }
  for (let i = 0; i < P.count; i++) { color(c, P.getX(i), P.getY(i), P.getZ(i), N.getY(i)); c.toArray(K, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  const mat = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1 });
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position.xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vLand;\n' + LAND).replace('#include <color_fragment>', '#include <color_fragment>\n' + SKIN[skin]);
  };
  mat.customProgramCacheKey = () => 'land-' + skin;
  const m = new THREE.Mesh(g, mat);
  scene.add(m);
  return m;
}
// Fijne structuur van de grond. Ze dooft uit zodra ze kleiner dan een beeldpunt wordt, anders gaat ze flikkeren.
const LAND = `float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y); }
  float fine(float f){ return clamp(1.4 - length(fwidth(vLand)) * f * 2.2, 0., 1.); }`;
const SKIN = {
  plain:'',
  grass:`diffuseColor.rgb *= 1. + (n2(vLand * .7) - .5) * .3 + (n2(vLand * vec2(3., 1.6)) - .5) * .22 * fine(3.) + (n2(vLand * vec2(26., 9.)) - .5) * .3 * fine(26.);`,
  sand:`{ float bend = n2(vLand * .55) * 7. + n2(vLand * 1.7) * 2.; float r = sin(vLand.y * 15. + vLand.x * 3.2 + bend);
    diffuseColor.rgb *= 1. + (r * .085 + pow(max(r, 0.), 4.) * .07) * fine(3.4) * smoothstep(.12, .55, n2(vLand * .4 + 9.)) + (n2(vLand * .9) - .5) * .16 + (h2(floor(vLand * 70.)) - .5) * .07 * fine(40.); }`,
};
export const wave = (x, z, s) => noise(x * s + 31, 7, z * s + 17) * .65 + noise(x * s * 2.3 + 5, 3, z * s * 2.3 + 41) * .35;

// Pollen helmgras op de duinen.
export function grass(scene, spots, color = '#a9a25c') {
  const blade = [];
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, lean = .12 + noise(i, 1, 1) * .5, h = .55 + noise(i, 4, 2) * .6, x = Math.sin(a), z = Math.cos(a);
    const g = new THREE.ConeGeometry(.032, h, 3).translate(0, h / 2, 0), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) { const y = P.getY(k); P.setX(k, P.getX(k) + x * (.05 + lean * y * y)); P.setZ(k, P.getZ(k) + z * (.05 + lean * y * y)); }
    blade.push([g, i % 3 ? [1, 1, 1] : [.72, .78, .7]]);
  }
  const m = new THREE.InstancedMesh(join(blade), matte({ color, side:THREE.DoubleSide }), spots.length), o = new THREE.Object3D();
  spots.forEach(([x, y, z, s], i) => { o.position.set(x, y, z); o.rotation.y = i; o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false;
  scene.add(m);
  return m;
}

/* ---------- maan ---------- */
export const moonGeo = () => once('moon', () => {
  const g = new THREE.SphereGeometry(1, 110, 72), P = g.attributes.position, K = new Float32Array(P.count * 3), v = new THREE.Vector3(), pits = [];
  for (let i = 0; i < 46; i++) {
    const y = 1 - 2 * (i + .5) / 46, a = i * 2.39996 + noise(i, 2, 5) * 1.3, r = Math.sqrt(1 - y * y);
    pits.push([new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r), .07 + noise(i * 3.1, 1, 9) ** 2 * .3]);
  }
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i).normalize();
    let h = (noise(v.x * 5 + 9, v.y * 5 + 9, v.z * 5 + 9) - .5) * .018, dark = 0;
    for (const [p, r] of pits) {
      const d = v.distanceTo(p) / r;
      if (d > 1.5) continue;
      h += r * (d < 1 ? -.09 + .135 * d * d : .045 * (1 - smooth(1, 1.5, d)));
      dark = Math.max(dark, 1 - smooth(.55, 1, d));
    }
    const sea = smooth(.5, .66, noise(v.x * 1.9 + 4, v.y * 1.9 + 8, v.z * 1.9 + 2)), k = 1 - .17 * dark - .22 * sea;
    K.set([.96 * k, .92 * k, .8 * (k + .03 * sea)], i * 3);
    v.multiplyScalar(1 + h);
    P.setXYZ(i, v.x, v.y, v.z);
  }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3));
  g.computeVertexNormals();
  return g;
});

/* ---------- hondenmand: gestikte rand, vooraan laag zodat de poten erover kunnen ---------- */
export const basket = () => once('basket', () => {
  const c = new Clay('#e2543f', .1), rx = 2.2, rz = 2.35;
  c.add((x, y, z) => {
    z += .35;
    const q = Math.hypot(x / rx, z / rz), front = smooth(.45, 1.15, z / rz + .12 - Math.abs(x) * .05), r = .36 - .17 * front;
    const a = Math.atan2(x, z), seam = Math.pow(Math.abs(Math.sin(a * 13)), .35) * .035;
    return Math.hypot((q - 1) * (rx + rz) / 2 * .98, (y - .13 + .16 * front) * .95) - r - seam + .035;
  }, [0, 0, -.35, 3], { edge:.03 });
  c.ball([0, -.2, -.35], [2.12, .26, 2.28], { c:'#ffdca8', k:.05, edge:.03 });
  return join([[c.build({ cell:.082, box:[-2.8, -.5, -3.2, 2.8, .7, 2.6], shade:.95 })]]);
});

/* ---------- geruit kussen met koord en knopen, voor de kleine honden ---------- */
export function plaid() {
  const c = document.createElement('canvas'), n = c.width = c.height = 512, x = c.getContext('2d');
  x.fillStyle = '#b83a35';
  x.fillRect(0, 0, n, n);
  const bands = [[.0, .14, '#1d3f4a', .72], [.5, .14, '#1d3f4a', .72], [.25, .03, '#f6dfa6', .85], [.31, .012, '#f6dfa6', .7], [.75, .03, '#f6dfa6', .85], [.81, .012, '#f6dfa6', .7], [.07, .012, '#f6dfa6', .55], [.57, .012, '#f6dfa6', .55]];
  for (const [at, w, color, alpha] of bands) {
    x.fillStyle = color;
    x.globalAlpha = alpha * .72;
    x.fillRect(at * n, 0, w * n, n);
    x.fillRect(0, at * n, n, w * n);
  }
  // weefsel
  x.globalAlpha = .1;
  for (let i = 0; i < n; i += 4) { x.fillStyle = i % 8 ? '#000' : '#fff'; x.fillRect(0, i, n, 2); x.fillRect(i, 0, 2, n); }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function cushion() {
  const g = new THREE.Group(), R = 2.82, rings = 34, seg = 96, pos = [], uv = [], idx = [], clr = [];
  const knobs = [[0, 0], ...Array.from({ length:6 }, (_, i) => [Math.sin(i / 6 * tau) * 1.6, Math.cos(i / 6 * tau) * 1.6])];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    // boven bijna plat, dan een bolle zijkant tot onder
    const t = j / rings, a = i / seg * tau, side = Math.max(0, (t - .72) / .28), b = side * Math.PI * .86, r = t < .72 ? t / .72 * (R - .26) : R - .26 + Math.sin(b) * .26;
    const wob = 1 + .012 * Math.sin(a * 4 + 1), x = Math.sin(a) * r * wob, z = Math.cos(a) * r * wob;
    let y = t < .72 ? 0 : -.26 + Math.cos(b) * .26, dark = 1;
    for (const [kx, kz] of knobs) { const d = Math.hypot(x - kx, z - kz); if (t < .8) { y -= .085 * Math.exp(-d * d * 9); dark -= .3 * Math.exp(-d * d * 14); } }
    pos.push(x, y - .012, z);
    uv.push(x * .3 + .5, z * .3 + .5 + (y < -.03 ? y * .3 : 0));
    const k = dark * (1 - .42 * side * side);
    clr.push(k, k, k);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  top.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  top.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  top.setIndex(idx);
  top.computeVertexNormals();
  g.add(new THREE.Mesh(top, new THREE.MeshStandardMaterial({ map:plaid(), vertexColors:true, roughness:.95 })));
  const rim = [];
  for (let i = 0; i < 84; i++) { const a = i / 84 * tau; rim.push([place(new THREE.CapsuleGeometry(.042, .13, 3, 8), Math.sin(a) * (R + .005), -.26, Math.cos(a) * (R + .005), 1, 1, 1, [0, a, 1.05]), '#f1cf83']); }
  for (const [x, z] of knobs) rim.push([orb(x, -.075, z, .062, .03, .062), '#f1cf83', { gloss:.3 }]);
  g.add(new THREE.Mesh(join(rim), matte()));
  return g;
}

// Reiskoffer uit 1912 met riemen, hoekstukken en een riem voor de hond erop.
export const suitcase = () => once('suitcase', () => bake((g, { box, group, disc, curve, ring, rod }) => {
  const hide = '#9a5b34', strap = '#5b2f20', brass = '#e4b04a', s = group(g, 0, .72, 0);
  box(s, hide, 0, 0, 0, 2.5, 1.44, .72, .1);
  box(s, '#c98a50', 0, 0, .006, 2.36, 1.3, .73, .07);
  box(s, hide, 0, .0, .0, 2.2, 1.14, .745, .05);
  box(s, strap, 0, 0, 0, 2.53, 1.47, .05, .02);
  for (const x of [-.68, .68]) {
    box(s, strap, x, 0, 0, .15, 1.5, .78, .03);
    shine(box(s, brass, x, .24, .4, .21, .16, .035, .012), .6);
    box(s, strap, x, .24, .415, .1, .07, .03);
  }
  for (const x of [-1, 1]) for (const y of [-1, 1]) shine(box(s, brass, x * 1.17, y * .64, 0, .2, .2, .75, .05), .45);
  shine(box(s, brass, 0, .5, .385, .2, .17, .03, .012), .6);
  curve(s, strap, [[-.27, .73, 0], [-.22, .9, 0], [.22, .9, 0], [.27, .73, 0]], .045);
  // stickers zonder tekst
  const tag = (c1, c2, x, y, r) => { disc(s, c1, x, y, .375, r, .012, r, 28).rotation.x = Math.PI / 2; disc(s, c2, x, y, .382, r * .74, .012, r * .74, 28).rotation.x = Math.PI / 2; };
  tag('#f6e6c2', '#2e6f86', -.22, -.24, .2);
  box(s, '#f6e6c2', .22, -.32, .378, .36, .25, .012).rotation.z = .16;
  box(s, '#d3573d', .22, -.32, .384, .3, .06, .012).rotation.z = .16;
  // opgerolde lijn
  for (let i = 0; i < 3; i++) ring(s, i % 2 ? '#2f7f7b' : '#3a9590', .72, .79 + i * .045, .02, .25 - i * .012, .032).rotation.x = Math.PI / 2;
  curve(s, '#3a9590', [[.95, .86, .1], [1.12, .82, .3], [1.16, .5, .42], [1.12, .2, .42], [1.15, -.05, .43]], .03);
  ring(s, '#3a9590', 1.15, -.19, .43, .13, .028);
}));

/* ---------- tegels van een baan, met schuine randjes ---------- */
export function tile(w, h, d, taper = 1, r = .022) {
  const ring = (y, m) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [a * (w / 2 * (b > 0 ? taper : 1) - m), y, b * (d / 2 - m)]);
  const rows = [ring(-h / 2, 0), ring(h / 2 - r, 0), ring(h / 2, r)], pos = [];
  const quad = (a, b, c, e) => pos.push(...a, ...b, ...c, ...a, ...c, ...e);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) quad(rows[i][(j + 1) % 4], rows[i][j], rows[i + 1][j], rows[i + 1][(j + 1) % 4]);
  quad(rows[2][3], rows[2][2], rows[2][1], rows[2][0]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/* ---------- liggende stopwatch: 0 staat achteraan ---------- */
export const watch = () => once('watch', () => {
  const line = p => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), 96), gold = '#f0ae3c', navy = '#262a55', cream = '#fbeed0', L = [];
  L.push([line([[0, -.62], [3.7, -.62], [4.02, -.5], [4.14, -.3], [4.12, -.12], [4.0, .0]]), navy, { gloss:.45 }]);
  L.push([line([[4.08, -.12], [4.17, -.04], [4.17, .04], [4.07, .115], [3.94, .1], [3.86, .0]]), gold, { gloss:.65 }], [line([[4.145, -.36], [4.19, -.31], [4.145, -.26]]), gold, { gloss:.6 }]);
  // wijzerplaat, met een baan voor de tegels en een verdiept midden
  L.push([line([[3.88, .0], [3.54, .0]]), '#e9d3a4'], [line([[3.54, .0], [3.52, -.035], [2.58, -.035], [2.56, .0]]), '#e3cd9f'], [line([[2.56, .0], [1.45, .0], [1.43, -.02], [0, -.02]]), cream]);
  for (const [a, b, c] of [[1.46, 1.5, '#d9b878'], [2.54, 2.565, '#c9a765'], [3.535, 3.56, '#c9a765']]) L.push([new THREE.RingGeometry(a, b, 96).rotateX(-Math.PI / 2).translate(0, .004, 0), c]);
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * tau, big = i % 5 === 0;
    L.push([place(new THREE.BoxGeometry(big ? .085 : .032, .02, big ? .3 : .15), Math.sin(a) * (big ? 2.36 : 2.435), .008, -Math.cos(a) * (big ? 2.36 : 2.435), 1, 1, 1, [0, -a, 0]), big ? navy : '#8b8aa0']);
    L.push([orb(Math.sin(a) * 3.71, .005, -Math.cos(a) * 3.71, big ? .055 : .024, .02, big ? .055 : .024, [0, 0, 0], big ? 12 : 6), big ? '#d9503f' : '#a58d5c']);
  }
  // kroon met beugel en twee drukkers
  L.push([bake((g, { group, disc, ring, box }) => {
    const crown = group(g, 0, -.22, -4.1);
    crown.rotation.x = -Math.PI / 2;
    shine(disc(crown, navy, 0, .14, 0, .3, .34, .27, 28), .4);
    shine(disc(crown, gold, 0, .46, 0, .4, .36, .37, 32), .6);
    for (let i = 0; i < 26; i++) { const a = i / 26 * tau; box(crown, '#c98a24', Math.sin(a) * .39, .46, Math.cos(a) * .39, .035, .3, .035).rotation.y = a; }
    shine(ring(crown, gold, 0, .98, 0, .42, .075), .6);
    for (const s of [-1, 1]) {
      const push = group(g, Math.sin(s * .72) * 4.05, -.24, -Math.cos(s * .72) * 4.05);
      push.rotation.set(-Math.PI / 2, 0, -s * .72);
      disc(push, '#9aa3bd', 0, .12, 0, .13, .32, .13, 20);
      shine(disc(push, s > 0 ? '#e34b3e' : gold, 0, .34, 0, .23, .22, .21, 28), .55);
    }
  })]);
  return join(L);
});
// Rode wijzer: spitse naald met een naaf, lengte 1 naar +z.
export const needle = () => once('needle', () => {
  const s = new THREE.Shape([[-.028, -.2], [.028, -.2], [.02, .9], [0, 1], [-.02, .9]].map(p => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, { depth:.035, bevelEnabled:true, bevelSize:.006, bevelThickness:.008, bevelSegments:1 }).rotateX(Math.PI / 2);
  return join([[g, '#e8432f', { gloss:.35 }]]);
});

/* ---------- lanceerplatform en modelvoet ---------- */
export const pad = () => once('pad', () => bake((g, { box, disc, rod }) => {
  disc(g, '#8e97a6', 0, -.02, 0, 1.18, .14, 1.12, 48);
  disc(g, '#c9d0da', 0, .055, 0, 1.08, .05, 1.05, 48);
  for (let i = 0; i < 24; i++) { const a = i / 24 * tau; box(g, i % 2 ? '#f3c33c' : '#2a3044', Math.sin(a) * .97, .083, Math.cos(a) * .97, .25, .008, .1).rotation.y = a; }
  disc(g, '#4c5464', 0, .084, 0, .62, .008, .62, 40);
  for (let i = 0; i < 4; i++) { const a = i / 4 * tau + tau / 8; box(g, '#d8483a', Math.sin(a) * .74, .15, Math.cos(a) * .74, .1, .16, .1, .02); rod(g, '#e9edf3', [Math.sin(a) * .74, .22, Math.cos(a) * .74], [Math.sin(a) * .56, .3, Math.cos(a) * .56], .025); }
}));
export const stand = () => once('stand', () => bake((g, { box, disc }) => {
  disc(g, '#5c3220', 0, .07, 0, 1.2, .14, 1.16, 48);
  shine(disc(g, '#8a4f2e', 0, .2, 0, 1.08, .14, 1.02, 48), .3);
  shine(disc(g, '#e9b348', 0, .285, 0, .74, .04, .72, 40), .6);
  shine(box(g, '#e9b348', 0, .2, 1.05, .56, .1, .05, .015), .6);
}));

export const shadows = (scene, n, color, opacity) => {
  const m = new THREE.InstancedMesh(blotGeo(), blotMaterial(color, opacity), n);
  m.frustumCulled = false;
  m.count = 0;
  m.renderOrder = 1;
  scene.add(m);
  return m;
};
