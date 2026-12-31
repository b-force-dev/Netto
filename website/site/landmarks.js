// Bekende bouwwerken, hoogte 1.
import * as THREE from 'three';
import { join, place } from './clay.js';

const cache = new Map();
const tau = Math.PI * 2, at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
const box = (w, h, d, x, y, z, rot) => place(new THREE.BoxGeometry(w, h, d), x, y, z, 1, 1, 1, rot);
// Een balk van a naar b, voor vakwerk.
function beam(a, b, t) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.BoxGeometry(t, d.length(), t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return g.translate(...A.addScaledVector(d, .5).toArray());
}

function eiffel() {
  const L = [], iron = '#a87448', dark = '#7d5231', pale = '#bf8a5b';
  const out = y => .19 * Math.exp(-y * 3.55) + .0095, wide = y => y < .17 ? .078 - y * .13 : .056 - (y - .17) * .105;
  const levels = [0, .043, .086, .129, .172, .215, .259, .303, .348, .395, .44, .485, .53];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (let i = 0; i < levels.length - 1; i++) {
    const [y0, y1] = [levels[i], levels[i+1]], q = (y, a, b) => { const o = out(y), w = Math.min(wide(y), o * .96); return [sx * (o - a * w), y, sz * (o - b * w)]; };
    const t = .0085 - i * .00032;
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) L.push([beam(q(y0, a, b), q(y1, a, b), t), a + b ? iron : pale]);
    for (const [[a, b], [c, d]] of [[[0, 0], [1, 0]], [[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 1], [1, 1]]]) {
      L.push([beam(q(y0, a, b), q(y1, c, d), t * .5), iron], [beam(q(y0, c, d), q(y1, a, b), t * .5), iron], [beam(q(y1, a, b), q(y1, c, d), t * .55), dark]);
    }
  }
  // boven .53 één mast
  const mast = [.53, .575, .62, .665, .71, .755, .8, .84];
  for (let i = 0; i < mast.length - 1; i++) for (let k = 0; k < 4; k++) {
    const p = (y, j) => { const o = out(y), a = [[-1, -1], [1, -1], [1, 1], [-1, 1]][j % 4]; return [a[0] * o, y, a[1] * o]; };
    L.push([beam(p(mast[i], k), p(mast[i+1], k), .0062), pale], [beam(p(mast[i], k), p(mast[i+1], k+1), .0034), iron], [beam(p(mast[i], k+1), p(mast[i+1], k), .0034), iron], [beam(p(mast[i+1], k), p(mast[i+1], k+1), .004), dark]);
  }
  // bogen tussen de poten
  for (let k = 0; k < 4; k++) {
    const turn = (x, y, z) => k % 2 ? [z * (k > 1 ? -1 : 1), y, x] : [x, y, z * (k > 1 ? -1 : 1)], r = .112;
    for (const [d, t] of [[0, .0075], [.013, .004]]) {
      const p = Array.from({ length:15 }, (_, i) => { const a = (i / 14 - .5) * Math.PI * .98, y = .028 + Math.cos(a) * (r + d) * 1.03; return turn(Math.sin(a) * (r + d), y, out(y) - .004); });
      for (let i = 0; i < 14; i++) L.push([beam(p[i], p[i+1], t), pale]);
    }
  }
  L.push([box(.262, .014, .262, 0, .172, 0), dark], [box(.272, .006, .272, 0, .183, 0), pale], [box(.24, .012, .24, 0, .192, 0), iron],
    [box(.14, .012, .14, 0, .349, 0), dark], [box(.148, .005, .148, 0, .358, 0), pale], [box(.045, .012, .045, 0, .845, 0), dark], [box(.034, .018, .034, 0, .86, 0), iron],
    [new THREE.CylinderGeometry(.009, .016, .02, 12).translate(0, .878, 0), pale], [new THREE.CylinderGeometry(.0018, .005, .115, 8).translate(0, .943, 0), dark]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.push([box(.098, .014, .098, sx * .158, .005, sz * .158), '#c9c0ae']);
  return join(L);
}

const make = { eiffel };
export function landmark(k) {
  if (!cache.has(k)) cache.set(k, make[k]());
  return cache.get(k);
}
