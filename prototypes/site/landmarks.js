// Bekende dingen om lengtes mee te vergelijken. Hoogte 1 (de tennisbaan: lengte 1).
import * as THREE from 'three';
import { Clay, join, orb, place, wire, noise } from './clay.js';
import { tools } from './mini/kit.js';
import { person } from './animals.js';

const cache = new Map();
const tau = Math.PI * 2, at = (a, r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
const box = (w, h, d, x, y, z, rot) => place(new THREE.BoxGeometry(w, h, d), x, y, z, 1, 1, 1, rot);
// Een balk van a naar b, voor vakwerk.
function beam(a, b, t) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), g = new THREE.BoxGeometry(t, d.length(), t);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  return g.translate(...A.addScaledVector(d, .5).toArray());
}

function bus() {
  const root = new THREE.Group(), { box:b, disc, ball } = tools(), red = '#d32f2b', glass = '#22304a', trim = '#f3e9d6';
  const gloss = (m, v) => { m.userData.gloss = v; return m; };
  gloss(b(root, red, 0, .54, 0, .56, .88, 2.42, .055), .5);
  b(root, '#8d1e22', 0, .13, 0, .54, .1, 2.36, .02);
  b(root, trim, 0, .565, 0, .568, .035, 2.426, .005);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 7; i++) gloss(b(root, glass, s * .277, .79, 1.0 - i * .335, .016, .19, .29, .008), .9);
    for (let i = 0; i < 6; i++) if (s < 0 || i) gloss(b(root, glass, s * .277, .41, .72 - i * .335, .016, .2, .29, .008), .9);
    if (s > 0) { gloss(b(root, glass, .277, .34, .74, .016, .4, .3, .008), .9); b(root, trim, .287, .34, .74, .006, .4, .012); }
    for (const z of [.76, -.78]) {
      disc(root, '#141722', s * .245, .115, z, .128, .1, .128, 28).rotation.z = Math.PI / 2;
      gloss(disc(root, '#c3c9d4', s * .291, .115, z, .062, .02, .062, 20), .6).rotation.z = Math.PI / 2;
      gloss(disc(root, '#6d7380', s * .3, .115, z, .024, .02, .024, 12), .6).rotation.z = Math.PI / 2;
    }
    gloss(ball(root, '#fff6d8', s * .2, .2, 1.208, .04, .04, .018), 1);
    ball(root, '#ff7a3a', s * .2, .285, 1.208, .022, .022, .012);
    ball(root, '#ff4d3d', s * .22, .22, -1.21, .03, .045, .012);
  }
  gloss(b(root, glass, 0, .795, 1.205, .46, .22, .02, .01), .9);
  gloss(b(root, glass, 0, .405, 1.205, .48, .25, .02, .01), .9);
  gloss(b(root, glass, 0, .795, -1.205, .42, .18, .02, .01), .9);
  b(root, '#101421', 0, .625, 1.207, .3, .07, .02, .008);
  for (let i = 0; i < 6; i++) b(root, '#ffc447', -.1 + i * .04, .625, 1.219, .022, .034, .004);
  b(root, '#e9edf3', 0, .13, 1.2, .2, .05, .02);
  root.updateMatrixWorld(true);
  const list = [];
  root.traverse(m => { if (m.isMesh) list.push([m.geometry.clone().applyMatrix4(m.matrixWorld), m.material.color.toArray(), { gloss:m.userData.gloss || 0 }]); });
  return join(list);
}

function christ() {
  const S = '#dcd6c6', c = new Clay(S, .035);
  c.limb([0, .22, 0], [0, .78, .002], .076, .053).ball([0, .8, 0], [.085, .055, .045])
    .limb([.05, .815, 0], [.3, .822, .004], .036, .024, { both:true }).ball([.325, .824, .006], [.034, .014, .016], { both:true, k:.012 })
    .slab([.165, .788, -.002], [.2, .066, .03], .013, { both:true, k:.03, rot:[0, 0, .12] })
    .limb([0, .84, .004], [0, .885, .006], .027, .024, { k:.02 }).ball([0, .925, .012], [.031, .043, .034], { k:.01 })
    .ball([0, .932, -.004], [.037, .045, .036], { k:.012 }).ball([0, .885, .03], [.02, .024, .018], { k:.014 });
  c.rough((x, y, z) => y < .8 && Math.abs(x) < .1 ? Math.sin(Math.atan2(x, z) * 9 + y * 6) * .0045 : y < .82 && Math.abs(x) < .3 ? Math.sin(x * 120) * .0011 : 0);
  const stone = '#a79f8e';
  return join([[c.build({ cell:.0135, box:[-.4, .19, -.13, .4, 1, .13], shade:.85 })], [box(.2, .2, .2, 0, .1, 0), stone], [box(.225, .02, .225, 0, .01, 0), '#8f8878'], [box(.215, .016, .215, 0, .2, 0), '#c4bcab'], [box(.05, .1, .004, 0, .05, .101), '#6d675c']]);
}

function liberty() {
  const G = '#74b9a0', D = '#4f9583', L = [], tan = '#d5b98e', shade = '#b2966c';
  // sokkel op een ster
  const star = new THREE.Shape(Array.from({ length:22 }, (_, i) => { const a = i / 22 * tau, r = i % 2 ? .2 : .255; return new THREE.Vector2(Math.sin(a) * r, Math.cos(a) * r); }));
  L.push([new THREE.ExtrudeGeometry(star, { depth:.06, bevelEnabled:true, bevelSize:.006, bevelThickness:.006, bevelSegments:1 }).rotateX(-Math.PI / 2), '#b9a17c'], [box(.2, .05, .2, 0, .085, 0), shade]);
  const tower = new THREE.CylinderGeometry(.083, .112, .3, 4, 1).rotateY(Math.PI / 4).translate(0, .26, 0).toNonIndexed();
  tower.computeVertexNormals();
  L.push([tower, tan], [box(.142, .02, .142, 0, .415, 0), shade], [box(.128, .06, .128, 0, .45, 0), tan], [box(.15, .016, .15, 0, .486, 0), shade]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) L.push([box(.011, .085, .012, -.045 + i * .03, .34, s * .0635), '#e4cba2'], [box(.012, .085, .011, s * .0635, .34, -.045 + i * .03), '#e4cba2']);
  for (const s of [-1, 1]) L.push([box(.03, .055, .01, 0, .155, s * .0745), '#7d6849'], [box(.01, .055, .03, s * .0745, .155, 0), '#7d6849']);
  const c = new Clay(G, .022);
  c.limb([0, .505, 0], [0, .64, 0], .056, .044).limb([0, .64, 0], [0, .775, .002], .044, .034).ball([0, .775, 0], [.047, .028, .03])
    .limb([.04, .785, 0], [.066, .84, .006], .018, .013).limb([.066, .84, .006], [.074, .915, .01], .013, .008)
    .limb([-.042, .78, .002], [-.066, .72, .014], .018, .015).limb([-.066, .72, .014], [-.045, .705, .042], .013, .01)
    .limb([0, .79, 0], [0, .82, .004], .014, .013, { k:.008 }).ball([0, .842, .006], [.019, .026, .021], { k:.006 }).ball([0, .848, -.005], [.022, .025, .021], { k:.008 })
    .limb([-.03, .76, .024], [.03, .62, .042], .011, .009, { k:.02 });
  c.rough((x, y, z) => y < .77 && y > .5 ? Math.sin(Math.atan2(x, z) * 11 + y * 14) * .0036 * Math.min(1, (.78 - y) * 7) : 0)
    .paint([0, .6, .05], [.05, .12, .03], D, { soft:.8, power:.3 });
  L.push([c.build({ cell:.0092, box:[-.11, .49, -.075, .11, .95, .085], shade:.9 })]);
  L.push([box(.034, .052, .009, -.052, .722, .05, [.15, .5, .2]), D]);
  L.push([new THREE.CylinderGeometry(.0235, .021, .009, 18).translate(0, .864, .004), G]);
  for (let i = 0; i < 7; i++) { const a = (i - 3) * .42; L.push([place(new THREE.ConeGeometry(.0042, .042, 5), Math.sin(a) * .04, .872 + Math.cos(a) * .034, .0, 1, 1, 1, [0, 0, -a]), G]); }
  L.push([new THREE.CylinderGeometry(.0165, .008, .016, 14).translate(.075, .93, .01), G], [new THREE.TorusGeometry(.0165, .0025, 6, 18).rotateX(Math.PI / 2).translate(.075, .94, .01), G],
    [orb(.075, .958, .01, .0105, .018, .0105), '#ffc83a', { gloss:.8 }], [place(new THREE.ConeGeometry(.0085, .026, 10), .075, .985, .01), '#ffdf7a', { gloss:.8 }]);
  return join(L);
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

function burj() {
  const L = [], glass = ['#9db7d3', '#b7cde2', '#88a5c6'], line = '#e9f1f8';
  for (let wing = 0; wing < 3; wing++) for (let i = 0; i < 6; i++) {
    const a = wing / 3 * tau + .3, r = .088 - i * .0145, top = .2 + i * .085 + wing * .028 + (i > 3 ? .02 : 0), w = .021 - i * .0012, [x, , z] = at(a, r, 0);
    L.push([new THREE.CylinderGeometry(w, w * 1.03, top, 18).translate(x, top / 2, z), glass[(i + wing) % 3], { gloss:.7 }], [new THREE.CylinderGeometry(w * .8, w * .8, .006, 14).translate(x, top + .003, z), line]);
    for (let y = .035; y < top; y += .035) L.push([new THREE.CylinderGeometry(w * 1.035, w * 1.035, .0024, 16, 1, true).translate(x, y, z), line]);
    if (i) { const [mx, , mz] = at(a, r + .007, 0); L.push([box(.03 - i * .002, top * .985, .014, mx, top * .49, mz, [0, a, 0]), '#7892b3', { gloss:.6 }]); }
  }
  const core = [[.027, 0, .66], [.022, .66, .74], [.016, .74, .8], [.011, .8, .855], [.0065, .855, .91], [.0032, .91, .965], [.0014, .965, 1]];
  for (const [r, a, b] of core) L.push([new THREE.CylinderGeometry(r * .9, r, b - a, 16).translate(0, (a + b) / 2, 0), '#c3d6e8', { gloss:.75 }], [new THREE.CylinderGeometry(r * 1.06, r * 1.06, .003, 16).translate(0, b, 0), line]);
  L.push([new THREE.CylinderGeometry(.15, .158, .012, 40).translate(0, .006, 0), '#c8cdd6']);
  return join(L);
}

function everest() {
  // Een bergmassief als hoogtekaart: ribben, geulen en een kartelige sneeuwgrens.
  const n = 64, S = 1.62, pos = [], clr = [], rock = [[.2, .235, .36], [.29, .32, .45], [.36, .38, .5]], snow = [.93, .96, 1], blue = [.6, .71, .9];
  const peaks = [[0, 0, 1, .74], [-.46, .06, .66, .5], [.48, -.05, .73, .5], [.2, .34, .36, .4], [-.22, .4, .3, .42], [-.72, .16, .3, .36], [.76, .16, .33, .34]];
  const h = (x, z) => {
    let y = 0;
    for (const [px, pz, top, r] of peaks) {
      const dx = x - px, dz = (z - pz) * 1.25, d = Math.hypot(dx, dz) / r, a = Math.atan2(dx, dz);
      const ridge = 1 + .16 * Math.sin(a * 5 + top * 9) + .09 * Math.sin(a * 11 + 2);
      y = Math.max(y, top * Math.max(0, 1 - Math.pow(d * ridge, .82)));
    }
    const k = Math.min(1, y * 5) * Math.min(1, (1 - y) * 6 + .02);
    const rim = Math.min(1, (.5 - Math.abs(x) / S) * 9) * Math.min(1, (.5 - Math.abs(z) / S / .8) * 7);
    return Math.max(0, y - .012 + ((noise(x * 11 + 40, 3, z * 11 + 40) - .5) * .1 + (noise(x * 25 + 9, 8, z * 25 + 9) - .5) * .045) * k) * Math.max(0, rim);
  };
  const p = (i, j) => { const x = (i / n - .5) * S, z = (j / n - .5) * S * .8; return [x, h(x, z), z]; };
  const tri = (a, b, c) => {
    const my = (a[1] + b[1] + c[1]) / 3; if (my < .004) return;
    const u = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), v = new THREE.Vector3(...c).sub(new THREE.Vector3(...a)), nn = u.cross(v).normalize();
    const edge = .4 + (noise(a[0] * 13 + 5, 1, a[2] * 13 + 5) - .5) * .3 - nn.y * .22, s = my > edge, q = s ? (nn.x > .35 ? blue : snow) : rock[Math.floor(noise(a[0] * 21 + 3, 2, a[2] * 21 + 3) * 2.99)];
    for (const t of [a, b, c]) { pos.push(...t); clr.push(...q); }
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = p(i, j), b = p(i + 1, j), c = p(i, j + 1), d = p(i + 1, j + 1);
    (i + j) % 2 ? (tri(a, c, b), tri(b, c, d)) : (tri(a, c, d), tri(a, d, b));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  g.computeVertexNormals();
  return join([[g]]);
}

function court() {
  const L = [[box(1.28, .006, .76, .5, .001, 0), '#3f8f6b'], [box(1.0, .004, .4615, .5, .005, 0), '#2d6fc2']], white = '#f7f9ff';
  const line = (w, d, x, z) => L.push([box(w, .002, d, x, .0078, z), white]);
  for (const z of [-.229, .229, -.173, .173]) line(1, .0045, .5, z);
  for (const x of [.002, .998]) line(.006, .4615, x, 0);
  for (const x of [.231, .769]) line(.0045, .346, x, 0);
  line(.538, .0045, .5, 0);
  for (const z of [-.262, .262]) L.push([new THREE.CylinderGeometry(.0035, .0035, .05, 10).translate(.5, .03, z), '#24324a']);
  for (let i = 0; i < 27; i++) L.push([box(.0012, .034, .0012, .5, .025, -.25 + i * .5 / 26), '#d9e2f2']);
  for (let i = 0; i < 5; i++) L.push([box(.0012, .0012, .52, .5, .012 + i * .007, 0), '#d9e2f2']);
  L.push([box(.004, .006, .524, .5, .044, 0), white], [box(.004, .034, .004, .5, .025, 0), white]);
  return join(L);
}

const make = { bus, christ, liberty, eiffel, burj, everest, court, you:() => person('wave') };
export function landmark(k) {
  if (!cache.has(k)) cache.set(k, make[k]());
  return cache.get(k);
}
