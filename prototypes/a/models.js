// Alle vormen worden hier in code gemaakt. Geen plaatjes, geen gedownloade modellen.
import * as THREE from 'three';
import { LAND } from './land.js';

const col = h => new THREE.Color(h);

// Voegt losse vormen samen tot een vorm, met kleur en "deel" (staart, kop) per punt.
function merge(list) {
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
export function makeEarth(R) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#1b2bc4'; x.fillRect(0, 0, 2048, 1024);
  x.lineJoin = 'round'; x.beginPath();
  for (const ring of LAND.split('|')) {
    const v = ring.split(' ').map(Number); let a = 0, b = 0;
    for (let i = 0; i < v.length; i += 2) { a += v[i]; b += v[i + 1]; const px = (a / 4 + 180) / 360 * 2048, py = (90 - b / 4) / 180 * 1024; i ? x.lineTo(px, py) : x.moveTo(px, py); }
    x.closePath();
  }
  x.strokeStyle = '#3a50ee'; x.lineWidth = 16; x.stroke(); x.fillStyle = '#7f98ff'; x.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const group = new THREE.Group();
  group.add(new THREE.Mesh(new THREE.SphereGeometry(R, 72, 48), new THREE.MeshToonMaterial({ map: t, gradientMap: steps })));
  const puffs = [], N = 30, one = new THREE.IcosahedronGeometry(.2, 2);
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
