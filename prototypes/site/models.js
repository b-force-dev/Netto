// Alle vormen worden hier in code gemaakt. Geen plaatjes, geen gedownloade modellen.
import * as THREE from 'three';
import { LAND } from './land.js';

const col = h => new THREE.Color(h);

// Voegt losse vormen samen tot een vorm, met kleur en "deel" (staart, kop) per punt.
export function merge(list) {
  const pos = [], nor = [], clr = [], part = [], idx = [];
  for (const [g, color, p = 0] of list) {
    const base = pos.length / 3, P = g.attributes.position, N = g.attributes.normal;
    const c = Array.isArray(color) ? color : col(color).toArray();
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i));
      clr.push(c[0], c[1], c[2]); part.push(p);
    }
    if (g.index) for (const i of g.index.array) idx.push(base + i);
    else for (let i = 0; i < P.count; i++) idx.push(base + i);
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  out.setAttribute('aPart', new THREE.Float32BufferAttribute(part, 1));
  out.setIndex(idx);
  return out;
}

const E = new THREE.Euler(), Q = new THREE.Quaternion(), M = new THREE.Matrix4();
function put(g, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) {
  M.compose(new THREE.Vector3(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  return g.applyMatrix4(M);
}

const steps = new THREE.DataTexture(new Uint8Array([120, 190, 255, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;
export const toon = (o = {}) => new THREE.MeshToonMaterial({ gradientMap: steps, vertexColors: true, ...o });

/* ---------- honden ---------- */
const COAT = [1, 1, 1], DARK = [.62, .6, .62], LIGHT = [1.45, 1.4, 1.35], INK = [.03, .025, .04], WHITE = [2.6, 2.6, 2.6];

export function puppyGeo(low) {
  const s = (r) => low ? (r > .25 ? new THREE.SphereGeometry(r, 7, 5) : new THREE.OctahedronGeometry(r * 1.1)) : new THREE.SphereGeometry(r, 16, 12);
  const leg = () => low ? new THREE.BoxGeometry(.18, .34, .2) : new THREE.CapsuleGeometry(.105, .16, 3, 10);
  const L = [
    [put(s(.5), 0, .46, -.08, .72, .68, 1.02), COAT],
    [put(s(.36), 0, .9, .4, 1, .95, .95), COAT, 2],
    [put(s(.2), 0, .78, .67, 1.15, .8, 1), LIGHT, 2],
    [put(s(.07), 0, .87, .86, 1.25, .9, .9), INK, 2],
    [put(s(.056), -.145, .96, .7), INK, 2], [put(s(.056), .145, .96, .7), INK, 2],
    [put(s(.17), -.35, .86, .36, .42, 1.25, .85, 0, 0, -.22), DARK, 2],
    [put(s(.17), .35, .86, .36, .42, 1.25, .85, 0, 0, .22), DARK, 2],
    [put(leg(), -.2, .17, .24), COAT], [put(leg(), .2, .17, .24), COAT],
    [put(leg(), -.21, .17, -.36), COAT], [put(leg(), .21, .17, -.36), COAT],
    [put(low ? new THREE.BoxGeometry(.09, .4, .09) : new THREE.CapsuleGeometry(.05, .32, 3, 8), 0, .78, -.62, 1, 1, 1, -.55), COAT, 1],
  ];
  if (!low) L.push(
    [put(s(.24), 0, .42, .3, 1, 1.1, .7), LIGHT],
    [put(s(.11), -.1, .71, .72, 1, .95, .9), LIGHT, 2], [put(s(.11), .1, .71, .72, 1, .95, .9), LIGHT, 2],
    [put(s(.05), 0, .635, .79, 1, .5, 1.3), '#ff6f8b', 2],
    [put(s(.019), -.127, .985, .748), WHITE, 2], [put(s(.019), .163, .985, .748), WHITE, 2],
  );
  return merge(L);
}

// Laat staarten kwispelen, koppen bewegen en af en toe eentje springen; alles op de videokaart.
export function dogMaterial(time, lively) {
  const m = toon();
  m.onBeforeCompile = sh => {
    sh.uniforms.uT = time; sh.uniforms.uL = lively;
    sh.vertexShader = 'attribute float aPart; uniform float uT; uniform float uL;\n' + sh.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      float ph = float(gl_InstanceID) * 2.399;
      if (aPart > .5 && aPart < 1.5) transformed.x += sin(uT * 17. + ph) * (transformed.y - .55) * .75 * uL;
      if (aPart > 1.5) { float a = sin(uT * 1.7 + ph) * .28 * uL; vec2 p = transformed.xz - vec2(0., .3);
        transformed.xz = vec2(p.x * cos(a) + p.y * sin(a), p.y * cos(a) - p.x * sin(a)) + vec2(0., .3);
        transformed.y += transformed.x * sin(uT * .9 + ph * 1.7) * .22 * uL; }
      transformed.y += pow(max(0., sin(uT * 7. + ph * 5.)), 2.) * .34 * uL * step(.72, fract(ph * .37 + floor(uT * .23 + ph) * .41));`);
  };
  return m;
}

export function makeTia() {
  const g = new THREE.Group(), s = (r) => new THREE.SphereGeometry(r, 28, 20);
  const coat = '#6f7a90', dark = '#4c556a', light = '#97a2b5';
  const body = merge([
    [put(s(1), 0, .98, -.75, 1.18, .92, 1.75), coat],
    [put(s(.85), 0, .92, .35, 1.12, .98, .95), coat],
    [put(s(.55), 0, .72, .92, 1.1, .95, .6), light],
    [put(new THREE.CapsuleGeometry(.25, 1.1, 6, 16), -.62, .28, 1.35, 1, 1, 1, Math.PI / 2), coat],
    [put(new THREE.CapsuleGeometry(.25, 1.1, 6, 16), .62, .28, 1.35, 1, 1, 1, Math.PI / 2), coat],
    [put(s(.3), -.62, .27, 2.02, 1.05, .8, 1.1), light], [put(s(.3), .62, .27, 2.02, 1.05, .8, 1.1), light],
    [put(s(.62), -1.0, .6, -1.35, .7, .95, 1.2), coat], [put(s(.62), 1.0, .6, -1.35, .7, .95, 1.2), coat],
    [put(new THREE.CapsuleGeometry(.12, 1.1, 5, 12), 1.0, .3, -2.35, 1, 1, 1, 1.45, 0, -.7), dark],
    [put(new THREE.TorusGeometry(.72, .1, 10, 36), 0, 1.28, .62, 1.04, .95, 1, .95), '#e8384f'],
    [put(s(.14), 0, .78, 1.22), '#ffffff'],
  ]);
  const H = [
    [put(s(.78), 0, 0, 0, 1.05, .92, .95), coat],
    [put(s(.5), 0, -.3, .55, 1.12, .78, .85), light],
    [put(s(.34), -.3, -.5, .62, .95, 1.25, .9), light], [put(s(.34), .3, -.5, .62, .95, 1.25, .9), light],
    [put(s(.17), 0, -.08, 1.0, 1.3, .9, .85), '#15131c'],
    [put(s(.2), 0, -.72, .72, 1, .35, 1), '#e4637c'],
    [put(s(.36), -.8, -.12, -.05, .34, 1.35, .85, 0, 0, -.3), dark], [put(s(.36), .8, -.12, -.05, .34, 1.35, .85, 0, 0, .3), dark],
    [put(new THREE.TorusGeometry(.3, .045, 8, 20, Math.PI * .8), -.02, .3, .62, 1, .55, 1, -.35, 0, .3), dark],
    [put(new THREE.TorusGeometry(.42, .045, 8, 20, Math.PI * .8), -.02, .36, .54, 1, .6, 1, -.5, 0, .3), dark],
  ];
  for (const x of [-.32, .32]) H.push(
    [put(s(.16), x, .12, .62), '#fff6df'], [put(s(.085), x * .97, .09, .745), '#15131c'], [put(s(.024), x * .97 + .03, .125, .82), '#ffffff']);
  const mat = toon(), head = new THREE.Group();
  head.add(new THREE.Mesh(merge(H), mat));
  // Oogleden: hoe meer puppy's, hoe wijder haar ogen gaan.
  const lids = [-.32, .32].map(x => {
    const lid = new THREE.Mesh(merge([[new THREE.SphereGeometry(.18, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), dark]]), mat);
    lid.position.set(x, .12, .62); lid.rotation.x = .75; head.add(lid); return lid;
  });
  head.position.set(0, 1.78, 1.05);
  g.add(new THREE.Mesh(body, mat), head);
  return { group: g, head, lids };
}

/* ---------- Concorde ---------- */
export function concordeGeo(low) {
  const seg = low ? 6 : 18, W = [1, 1, 1], G = [.72, .76, .86], D = [.09, .1, .2];
  const prof = (low ? [[0, 1.9], [.1, 1.2], [.13, .5], [.13, -1], [.02, -1.75]]
    : [[0, 1.92], [.02, 1.82], [.05, 1.62], [.085, 1.38], [.115, 1.12], [.13, .8], [.135, .2], [.135, -.7], [.12, -1.1], [.075, -1.48], [.012, -1.8]])
    .map(p => new THREE.Vector2(p[0], p[1])).reverse();
  const body = put(new THREE.LatheGeometry(prof, seg), 0, 0, 0, 1, 1, 1, Math.PI / 2);
  const wing = side => {
    const s = new THREE.Shape(); s.moveTo(0, 1.02);
    if (low) { s.lineTo(.2, .5); s.lineTo(.85, -.95); s.lineTo(.85, -1.2); s.lineTo(0, -1.18); }
    else { s.bezierCurveTo(.1, .72, .2, .4, .3, .05); s.bezierCurveTo(.42, -.3, .74, -.55, .86, -.98); s.lineTo(.86, -1.2); s.bezierCurveTo(.5, -1.14, .3, -1.22, 0, -1.18); }
    s.lineTo(0, 1.02);
    const g = new THREE.ExtrudeGeometry(s, { depth: .035, bevelEnabled: false, curveSegments: 6 });
    g.rotateX(Math.PI / 2);
    if (side < 0) { g.scale(-1, 1, 1); const n = g.attributes.position; // spiegelen draait de vlakjes om
      for (const a of [n, g.attributes.normal]) for (let i = 0; i < a.count; i += 3) { const q = [a.getX(i), a.getY(i), a.getZ(i)]; a.setXYZ(i, a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)); a.setXYZ(i + 1, ...q); } }
    g.translate(0, -.04, 0); return g;
  };
  const f = new THREE.Shape(); f.moveTo(-.62, 0); f.lineTo(-1.32, .56); f.lineTo(-1.55, .56); f.lineTo(-1.5, 0); f.lineTo(-.62, 0);
  const fin = new THREE.ExtrudeGeometry(f, { depth: .035, bevelEnabled: false }); fin.rotateY(-Math.PI / 2); fin.translate(.017, .09, 0);
  const L = [[body, W], [wing(1), W], [wing(-1), W], [fin, [.95, .97, 1]]];
  for (const x of [-.44, .44]) L.push([put(new THREE.BoxGeometry(.24, .13, .8), x, -.13, -.88), G], [put(new THREE.BoxGeometry(.2, .09, .02), x, -.13, -.47), D]);
  if (!low) {
    for (const x of [-1, 1]) L.push([put(new THREE.BoxGeometry(.012, .022, 1.9), x * .13, .045, .12), D]);
    L.push([put(new THREE.SphereGeometry(.075, 12, 8), 0, .045, 1.3, 1, .75, 1.6), D]);
  }
  const g = merge(L), P = g.attributes.position; // de beroemde knikneus
  for (let i = 0; i < P.count; i++) { const z = P.getZ(i); if (z > 1.12) P.setY(i, P.getY(i) - (z - 1.12) ** 2 * .3); }
  return g;
}

/* ---------- bliksem ---------- */
export function boltGeo() {
  const s = new THREE.Shape([[0, 0], [.34, .72], [.13, .7], [.36, 1.34], [-.1, 1.34], [-.24, .58], [-.03, .6]].map(p => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.06);
  const n = g.attributes.normal, c = [], a = col('#ffd84d').toArray(), b = col('#e08a00').toArray();
  for (let i = 0; i < n.count; i++) c.push(...(Math.abs(n.getZ(i)) > .5 ? a : b));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
}

export function cloudGeo() {
  const b = (x, y, z, r) => [put(new THREE.IcosahedronGeometry(r, 3), x, y, z, 1, .72, 1), '#fff'];
  return merge([b(0, 0, 0, 1.15), b(1.15, -.15, .2, .8), b(-1.2, -.18, .1, .85), b(.5, -.1, .85, .75), b(-.55, -.12, -.8, .8), b(2, -.3, 0, .45), b(-2.05, -.32, -.2, .5)]);
}

export function glowTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
}

/* ---------- aarde ---------- */
export function makeEarth(R, { sea = '#1b2bc4', coast = '#3a50ee', land = '#7f98ff', clouds = 30 } = {}) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = sea; x.fillRect(0, 0, 2048, 1024);
  x.lineJoin = 'round'; x.beginPath();
  for (const ring of LAND.split('|')) {
    const v = ring.split(' ').map(Number); let a = 0, b = 0;
    for (let i = 0; i < v.length; i += 2) { a += v[i]; b += v[i + 1]; const px = (a / 4 + 180) / 360 * 2048, py = (90 - b / 4) / 180 * 1024; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath();
  }
  x.strokeStyle = coast; x.lineWidth = 16; x.stroke(); x.fillStyle = land; x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), new THREE.MeshToonMaterial({ map: t, gradientMap: steps })));
  const puffs = [], N = clouds, one = new THREE.IcosahedronGeometry(.2, 2);
  for (let i = 0; i < N; i++) {
    const y = 1 - 2 * (i + .5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996 + .6;
    const o = new THREE.Object3D(); o.position.set(Math.cos(a) * r, y * .85, Math.sin(a) * r).setLength(R + .16); o.lookAt(0, 0, 0); o.updateMatrix();
    for (const [dx, dy, sc] of [[0, 0, 1], [.2, -.03, .72], [-.21, -.02, .8]]) puffs.push(new THREE.Matrix4().multiplyMatrices(o.matrix, new THREE.Matrix4().makeTranslation(dx, dy, 0).scale(new THREE.Vector3(sc, sc * .75, sc * .55))));
  }
  const im = new THREE.InstancedMesh(one, new THREE.MeshToonMaterial({ color: '#dfe6ff', gradientMap: steps }), puffs.length);
  puffs.forEach((m, i) => im.setMatrixAt(i, m)); group.add(im);
  return group;
}

export function makeHalo(R) {
  return new THREE.Mesh(new THREE.SphereGeometry(R * 1.13, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 p = modelViewMatrix*vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; void main(){ float k = pow(clamp(-dot(n,v)*2.1,0.,1.),2.2); gl_FragColor = vec4(.35,.5,1.,1.)*k*.8; }' }));
}

export function makeStars() {
  const p = []; for (let i = 0; i < 420; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(60 + Math.random() * 40); p.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: .8 }));
}

/* ---------- kleine hondjes ---------- */
export function toyDogGeo(low) {
  const s = r => low ? (r > .2 ? new THREE.SphereGeometry(r, 7, 5) : new THREE.OctahedronGeometry(r * 1.1)) : new THREE.SphereGeometry(r, 18, 14);
  const L = [
    [put(s(.4), 0, .45, -.12, .95, .9, 1.08), COAT], [put(s(.4), 0, .6, .16, 1, 1.02, .8), LIGHT],
    [put(s(.27), 0, .9, .3, 1.02, .95, .95), COAT, 2], [put(s(.12), 0, .83, .55, 1, .8, 1.1), LIGHT, 2], [put(s(.05), 0, .87, .68, 1.2, .9, .9), INK, 2],
    [put(s(.046), -.11, .95, .53), INK, 2], [put(s(.046), .11, .95, .53), INK, 2],
    [put(new THREE.ConeGeometry(.1, .2, low ? 4 : 12), -.16, 1.15, .27, 1, 1, .7, 0, 0, .25), DARK, 2], [put(new THREE.ConeGeometry(.1, .2, low ? 4 : 12), .16, 1.15, .27, 1, 1, .7, 0, 0, -.25), DARK, 2],
    [put(s(.23), 0, .82, -.48, .9, 1.1, .8), LIGHT, 1],
  ];
  for (const [x, z] of [[-.17, .2], [.17, .2], [-.18, -.3], [.18, -.3]]) L.push([put(low ? new THREE.BoxGeometry(.12, .2, .13) : new THREE.CapsuleGeometry(.07, .1, 3, 8), x, .11, z), COAT]);
  if (!low) L.push([put(s(.016), -.095, .97, .57), WHITE, 2], [put(s(.016), .125, .97, .57), WHITE, 2], [put(s(.035), 0, .755, .62, 1, .5, 1.3), '#ff6f8b', 2]);
  return merge(L);
}

/* ---------- Wright Flyer, in echte meters (12,3 breed, 6,4 lang), neus naar +z ---------- */
export function flyerGeo(low) {
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d), cloth = '#fff3d6', wood = '#a8662f', L = [];
  for (const y of [.55, 2.4]) L.push([put(box(12.3, .1, 2), 0, y, 0), cloth], [put(box(12.3, .13, .12), 0, y, 1), wood]);
  for (const x of low ? [-5.7, 0, 5.7] : [-5.7, -3.4, -1.2, 1.2, 3.4, 5.7]) for (const z of [-.8, .85]) L.push([put(box(.13, 1.9, .13), x, 1.48, z), wood]);
  for (const y of [1, 1.75]) L.push([put(box(4.4, .09, .85), 0, y, 3), cloth]);
  for (const x of [-.45, .45]) L.push([put(box(.1, 1.55, .75), x, 1.5, -3), cloth], [put(box(.09, .09, 2.4), x, 1, -2), wood], [put(box(.09, .09, 2.4), x, 2.1, -2), wood], [put(box(.11, .13, 4.6), x * 1.6, .12, 1), wood], [put(box(.09, .8, .09), x * 1.6, .5, 2.7), wood]);
  return merge(L);
}

/* ---------- Saturn V, hoogte 1 ---------- */
export function saturnGeo() {
  const c = (r1, r2, y0, y1, n = 24) => put(new THREE.CylinderGeometry(r1, r2, y1 - y0, n), 0, (y0 + y1) / 2, 0), W = '#ffffff', B = '#1b1d33', r = .0455, L = [
    [c(r, r, .03, .4), W], [c(r, r, .4, .43), B], [c(r, r, .43, .6), W], [c(.031, r, .6, .635), W], [c(.031, .031, .635, .66), B], [c(.031, .031, .66, .785), W], [c(.0185, .031, .785, .835), W],
    [c(.0185, .0185, .835, .888), '#c6ccda'], [c(.003, .0185, .888, .918), W], [c(.0035, .0035, .918, .985, 8), '#e5473c'], [c(.0005, .0035, .985, 1, 8), '#e5473c']];
  for (const [y, h] of [[.085, .1], [.3, .05], [.5, .03]]) for (const a of [0, 2]) L.push([put(new THREE.CylinderGeometry(r * 1.012, r * 1.012, h, 8, 1, true, 0, Math.PI / 4), 0, y, 0, 1, 1, 1, 0, a * Math.PI / 2 - .4), B]);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a), z = Math.sin(a); L.push([put(new THREE.CylinderGeometry(.006, .014, .036, 12), x * .027, .014, z * .027), '#3a3d55'], [put(new THREE.BoxGeometry(.045, .055, .006), Math.cos(a) * .058, .05, Math.sin(a) * .058, 1, 1, 1, 0, -a), W]); }
  L.push([put(new THREE.CylinderGeometry(.006, .014, .036, 12), 0, .014, 0), '#3a3d55']);
  return merge(L);
}

/* ---------- bekende dingen voor de schaal, hoogte 1 ---------- */
export function refGeo(k) {
  const cyl = (r1, r2, y0, y1, n = 14, x = 0, z = 0) => put(new THREE.CylinderGeometry(r1, r2, y1 - y0, n), x, (y0 + y1) / 2, z), box = (w, h, d, x, y, z = 0, rz = 0) => put(new THREE.BoxGeometry(w, h, d), x, y, z, 1, 1, 1, 0, 0, rz), sp = (r, x, y, z = 0) => put(new THREE.SphereGeometry(r, 16, 12), x, y, z);
  if (k === 'you') return merge([[cyl(.05, .045, 0, .46, 10, -.07), '#2b3170'], [cyl(.05, .045, 0, .46, 10, .07), '#2b3170'], [put(new THREE.CapsuleGeometry(.115, .24, 6, 14), 0, .62, 0, 1, 1, .7), '#ffb02e'], [box(.06, .36, .07, -.17, .63, 0, -.18), '#ffb02e'], [box(.06, .36, .07, .2, .84, 0, -.55), '#ffb02e'], [sp(.095, 0, .905), '#d99a6c']]);
  if (k === 'bus') return merge([[box(.55, .9, 1.9, 0, .52), '#e0352b'], [box(.56, .2, 1.75, 0, .38), '#cfe6ff'], [box(.56, .2, 1.8, 0, .76), '#cfe6ff'], ...[-.6, .6].map(z => [put(new THREE.CylinderGeometry(.12, .12, .58, 14), 0, .12, z, 1, 1, 1, 0, 0, Math.PI / 2), '#22243a'])]);
  if (k === 'christ') return merge([[box(.16, .21, .16, 0, .105), '#b9b4a6'], [cyl(.045, .085, .2, .84, 14), '#e9e4d4'], [box(.72, .065, .06, 0, .84), '#e9e4d4'], [sp(.045, 0, .935), '#e9e4d4'], [sp(.02, 0, .98), '#e9e4d4']]);
  if (k === 'liberty') { const g = '#7cc7a8', L = [[box(.26, .1, .26, 0, .05), '#c9ab80'], [cyl(.075, .1, .1, .5, 4), '#d9bc90'], [cyl(.04, .078, .5, .8, 14), g], [sp(.035, 0, .835), g], [put(new THREE.CylinderGeometry(.014, .02, .17, 8), .062, .86, 0, 1, 1, 1, 0, 0, -.32), g], [cyl(.022, .01, .935, .96, 10, .09), g], [cyl(.002, .016, .96, 1, 10, .09), '#ffc93d'], [box(.035, .075, .02, -.07, .72, .03, .3), g]]; for (let i = 0; i < 7; i++) { const a = (i - 3) * .42; L.push([put(new THREE.ConeGeometry(.006, .055, 5), Math.sin(a) * .05, .855 + Math.cos(a) * .035, 0, 1, 1, 1, 0, 0, -a), g]); } return merge(L); }
  if (k === 'eiffel') { const w = y => .19 * Math.pow(1 - y, 2.3) + .012, L = [], b = '#a5683c'; for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 7; i++) { const y0 = i * .06, y1 = y0 + .062, a = w(y0) * .8, c = w(y1) * .8; const A = new THREE.Vector3(x * a, y0, z * a), B = new THREE.Vector3(x * c, y1, z * c), d = B.clone().sub(A), m = new THREE.CylinderGeometry(.021 - i * .0012, .023 - i * .0012, d.length(), 4); m.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); m.translate(...A.add(B).multiplyScalar(.5).toArray()); L.push([m, b]); }
    L.push([box(.26, .018, .26, 0, .175), '#8b5430'], [box(.15, .016, .15, 0, .35), '#8b5430'], [put(new THREE.CylinderGeometry(.022, .058, .22, 4), 0, .52, 0, 1, 1, 1, 0, Math.PI / 4), b], [put(new THREE.CylinderGeometry(.012, .022, .22, 4), 0, .74, 0, 1, 1, 1, 0, Math.PI / 4), b], [box(.035, .02, .035, 0, .855), '#8b5430'], [cyl(.003, .008, .86, 1, 6), b]); return merge(L); }
  if (k === 'burj') { const L = []; for (let i = 0; i < 9; i++) { const a = i * 2.1; L.push([cyl(.052 - i * .0052, .052 - i * .0052, 0, .3 + i * .062, 12, Math.cos(a) * (.042 - i * .0047), Math.sin(a) * (.042 - i * .0047)), i % 2 ? '#c3d3e6' : '#dfe9f5']); } L.push([cyl(.002, .009, .78, 1, 8), '#eef4fb']); return merge(L); }
  if (k === 'everest') { const L = []; for (const [x, h, r] of [[0, 1, .62], [-.42, .62, .42], [.45, .7, .45]]) L.push([put(new THREE.ConeGeometry(r, h, 7), x, h / 2, -.1), '#6f7a99'], [put(new THREE.ConeGeometry(r * .42, h * .42, 7), x, h * .795, -.1, 1.02, 1.02, 1.02), '#ffffff']); return merge(L); }
  if (k === 'court') { const L = [[box(1, .004, .4615, .5, .002), '#2f7fd0']], l = (w, d, x, z) => L.push([box(w, .002, d, x, .006, z), '#ffffff']); for (const z of [-.23, .23, -.173, .173]) l(1, .006, .5, z); for (const x of [.003, .997, .231, .769]) l(.006, x > .1 && x < .9 ? .346 : .46, x, 0); l(.538, .006, .5, 0); L.push([box(.006, .042, .5, .5, .021), '#e9eefc']); return merge(L); }
}

/* ---------- olifant: losse poten, oren en slurf zodat hij kan lopen (ongeveer 1,7 hoog, neus naar +z) ---------- */
export function makeElephant() {
  const sp = (r, x, y, z, sx = 1, sy = 1, sz = 1) => put(new THREE.SphereGeometry(r, 22, 16), x, y, z, sx, sy, sz), G = '#93a5d6', D = '#7487bd', P = '#ffb3c4', I = '#1c1b33', mat = toon(), g = new THREE.Group(), add = (list, x = 0, y = 0, z = 0, to = g) => { const m = new THREE.Mesh(merge(list), mat); m.position.set(x, y, z); to.add(m); return m; };
  add([[sp(.62, 0, .98, -.12, .92, .9, 1.12), G], [put(new THREE.CapsuleGeometry(.03, .34, 3, 8), 0, .92, -.86, 1, 1, 1, .3), D], [sp(.055, 0, .72, -.93), I]]);
  const legs = [[-.3, .3], [.3, .3], [-.3, -.5], [.3, -.5]].map(([x, z]) => add([[put(new THREE.CylinderGeometry(.17, .2, .56, 16), 0, -.28, 0), D], [put(new THREE.CylinderGeometry(.205, .205, .05, 16), 0, -.55, .02), '#dfe6ff']], x, .58, z));
  const head = add([[sp(.42, 0, 0, .1, .95, .98, .9), G], [sp(.05, -.2, .1, .44), I], [sp(.05, .2, .1, .44), I], [sp(.017, -.185, .12, .485), '#fff'], [sp(.017, .215, .12, .485), '#fff'],
    [put(new THREE.ConeGeometry(.045, .26, 10), -.19, -.27, .44, 1, 1, 1, 2.3), '#fff6df'], [put(new THREE.ConeGeometry(.045, .26, 10), .19, -.27, .44, 1, 1, 1, 2.3), '#fff6df'], [sp(.1, -.24, -.08, .4, 1, .7, .4), P], [sp(.1, .24, -.08, .4, 1, .7, .4), P]], 0, 1.32, .52);
  const ears = [-1, 1].map(s => add([[sp(.36, s * .3, -.03, 0, .95, 1.08, .16), G], [sp(.27, s * .3, -.04, .035, .95, 1.08, .14), P]], s * .27, .06, 0, head));
  const seg = []; for (let i = 0, up = head, y = -.1, z = .42; i < 6; i++) { const r = .135 - i * .013, m = add([[sp(r, 0, 0, 0, 1, 1.05, 1), i % 2 ? G : '#879acd']], 0, y, z, up); seg.push(m); up = m; y = -.13; z = .035; }
  // t = stappen, up = slurf omhoog (0..1)
  const pose = (t, walk = 1, up = 0, now = 0) => { legs.forEach((l, i) => { l.rotation.x = Math.sin(t * Math.PI + (i === 0 || i === 3 ? 0 : Math.PI)) * .5 * walk; }); ears.forEach((e, i) => { e.rotation.y = (i ? 1 : -1) * (-.25 - Math.abs(Math.sin(now * 2.2)) * .35 - up * .3); });
    head.rotation.set(-up * .35 + Math.sin(t * Math.PI * 2) * .05 * walk, 0, Math.sin(t * Math.PI) * .06 * walk); seg.forEach((m, i) => { m.rotation.x = i ? -.12 - up * .42 : -up * .9; m.rotation.z = Math.sin(now * 1.7 - i * .5) * .1 * (1 - up); }); g.children[0].position.y = Math.abs(Math.sin(t * Math.PI)) * .04 * walk; };
  pose(0, 0); return { g, pose };
}

/* ---------- papieren vliegtuigje: neus naar +z, 2 lang ---------- */
export function paperGeo() {
  const N = [0, 0, 1.1], A = [-.72, .14, -.9], B = [.72, .14, -.9], a = [-.07, .06, -.9], b = [.07, .06, -.9], K = [0, -.32, -.85], tri = (p, c) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p.flat(), 3)); g.computeVertexNormals(); return [g, c]; };
  return merge([tri([N, a, A], '#ffffff'), tri([N, B, b], '#ffffff'), tri([N, K, a], '#b9cdf5'), tri([N, b, K], '#d3e0fb'), tri([[-.02, .075, .9], [-.36, .115, -.89], [-.33, .118, -.89]], '#9db8ee'), tri([[.02, .075, .9], [.33, .118, -.89], [.36, .115, -.89]], '#9db8ee')]);
}

/* ---------- camera op een statief, hoogte ongeveer 1,6 ---------- */
export function cameraGeo() {
  const L = [[put(new THREE.BoxGeometry(.42, .46, .7), 0, 1.35, 0), '#2b2350'], [put(new THREE.CylinderGeometry(.17, .2, .3, 18), 0, 1.36, .48, 1, 1, 1, Math.PI / 2), '#17132e'], [put(new THREE.CylinderGeometry(.12, .12, .02, 18), 0, 1.36, .64, 1, 1, 1, Math.PI / 2), '#8fd6ff'], [put(new THREE.SphereGeometry(.05, 10, 8), .12, 1.63, .22), '#ff4a3d'], [put(new THREE.BoxGeometry(.05, .26, .34), -.24, 1.38, -.12), '#ffd84d']];
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + .5; L.push([put(new THREE.CylinderGeometry(.035, .035, 1.2, 8), Math.sin(a) * .24, .56, Math.cos(a) * .24, 1, 1, 1, Math.cos(a) * -.42, 0, Math.sin(a) * .42), '#5b4e8f']); }
  return merge(L);
}
