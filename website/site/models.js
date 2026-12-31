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

const steps = new THREE.DataTexture(new Uint8Array([120, 190, 255, 255]), 4, 1, THREE.RedFormat);
steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.needsUpdate = true;

/* ---------- bliksem ---------- */
export function boltGeo() {
  const s = new THREE.Shape([[0, 0], [.34, .72], [.13, .7], [.36, 1.34], [-.1, 1.34], [-.24, .58], [-.03, .6]].map(p => new THREE.Vector2(...p)));
  const g = new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); g.translate(0, 0, -.06);
  const n = g.attributes.normal, c = [], a = col('#ffd84d').toArray(), b = col('#e08a00').toArray();
  for (let i = 0; i < n.count; i++) c.push(...(Math.abs(n.getZ(i)) > .5 ? a : b));
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return g;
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

export function makeStars() {
  const p = []; for (let i = 0; i < 420; i++) { const v = new THREE.Vector3().randomDirection().multiplyScalar(60 + Math.random() * 40); p.push(v.x, v.y, v.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ color: '#cfd8ff', size: 2.2, sizeAttenuation: false, transparent: true, opacity: .8 }));
}
