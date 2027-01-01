// De nacht voor de maan. De raket en zijn toren worden zo hoog als de gok; palmen, busjes en wachthuisje houden hun ware grootte.
import * as THREE from 'three';
import { join, place, noise } from './clay.js';
import { saturn, bake, shine } from './craft.js';
import { matte, blotGeo, blotMaterial } from './studio.js';
import { V, calm, clamp, rnd } from './worlds.js';
import { heaven, wetland, Water, beams, mist, height, beside, HAZE, marshPieces } from './daybreak.js';
import { slow } from './slow.js';

const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, tau = Math.PI * 2;
export const TALL = 110.6; // meters van motor tot punt, de maat van het model

/* ---------- toren en platform, in meters rond de voet van de raket ---------- */
const RED = '#b8382c', DEEP = '#8d2a26', STEEL = '#8b93a3', TX = 17, TZ = -8.4;
const Q = new THREE.Quaternion(), Y = V(0, 1, 0);
function bar(a, b, w, color, extra) {
  const p = V(...a), d = V(...b).sub(p), g = new THREE.BoxGeometry(w, d.length(), w);
  return [g.applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d, .5), Q.setFromUnitVectors(Y, d.normalize()).clone(), V(1, 1, 1))), color, extra];
}
const block = (color, x, y, z, w, h, d, extra) => [new THREE.BoxGeometry(w, h, d).translate(x, y, z), color, extra];
const gantry = slow(function* () {
  const L = [], lamp = [3.2, 2.5, 1.5], half = y => y < 9 ? 7.4 - y * .17 : 5.9, corner = (i, y, k = 1) => { const h = half(y) * k; return [TX + [-h, h, h, -h][i % 4], y, TZ + [-h, -h, h, h][i % 4]]; };
  const levels = [0, 9]; while (levels.at(-1) < 104) levels.push(levels.at(-1) + 6.35);
  yield;
  levels.forEach((y, k) => {
    const next = levels[k + 1], h = half(y);
    for (let i = 0; i < 4; i++) {
      L.push(bar(corner(i, y), corner(i + 1, y), .42, RED));
      if (!next) continue;
      L.push(bar(corner(i, y), corner(i, next), .72, RED));
      const mid = corner(i, next).map((v, q) => (v + corner(i + 1, next)[q]) / 2);
      L.push(bar(corner(i, y), mid, .3, DEEP), bar(corner(i + 1, y), mid, .3, DEEP));
    }
    // Roostervloer met een omloop; een paar lampen branden.
    if (k) {
      L.push(block('#5d3431', TX, y, TZ, h * 2 + 1.5, .16, h * 2 + 1.5), block('#a9807a', TX, y + 1.05, TZ + h + .72, h * 2 + 1.5, .07, .07), block('#a9807a', TX - h - .72, y + 1.05, TZ, .07, .07, h * 2 + 1.5));
      for (let j = 0; j < 2; j++) if (rnd(k * 5 + j) > .38) L.push(block(lamp, TX + (rnd(k * 3 + j) - .5) * h * 1.5, y + 3.6, TZ + (j ? h * .5 : -h * .3), .55, .3, .3));
    }
  });
  const top = levels.at(-1);
  // Liftschacht, leidingen en een kabelgoot.
  L.push(block('#6f4a48', TX + 1.4, top / 2, TZ - .8, 3.2, top, 3.2, { gloss:.1 }));
  for (const [x, z, w, c] of [[-4.4, 4.7, .5, '#c9ced8'], [-3.6, 4.7, .34, '#8f97a7'], [-2.9, 4.7, .34, '#c9ced8'], [4.2, 4.6, .8, '#7d4340']]) L.push([new THREE.CylinderGeometry(w / 2, w / 2, top - 3, 8, 1, true).translate(TX + x, top / 2, TZ + z), c, { gloss:.4 }]);
  // Hijskraan met een lange en een korte arm.
  const cy = top + 2.2;
  L.push([new THREE.CylinderGeometry(1.7, 2.1, 2.2, 14).translate(TX, top + 1.1, TZ), DEEP], block(RED, TX, cy + 1.6, TZ, 3.4, 3, 3), bar([TX, cy + 3, TZ], [TX, cy + 7.6, TZ], .5, RED));
  const dir = V(-.72, 0, .7).normalize(), jib = (t, y, s) => [TX + dir.x * t - dir.z * s, cy + y, TZ + dir.z * t + dir.x * s];
  for (const s of [-.8, .8]) L.push(bar(jib(-10.5, 1.4, s), jib(21, 1.4, s * .5), .34, RED));
  L.push(bar(jib(-9, 3, 0), jib(20, 2.4, 0), .3, RED), bar(jib(0, 7.6, 0), jib(19, 2.4, 0), .14, STEEL), bar(jib(0, 7.6, 0), jib(-9.5, 3, 0), .14, STEEL));
  for (let i = 0; i < 14; i++) { const t = -8.5 + i * 2.05; for (const s of [-.8, .8]) L.push(bar(jib(t, 1.4, s * (1 - Math.max(0, t) / 42)), jib(t + 1, 2.8, 0), .16, DEEP), bar(jib(t + 1, 2.8, 0), jib(t + 2.05, 1.4, s * (1 - Math.max(0, t) / 42)), .16, DEEP)); }
  { const [x, y, z] = jib(-9.4, 1, 0); L.push([new THREE.BoxGeometry(3.4, 2.4, 2.6).rotateY(.78).translate(x, y, z), '#5b5f6c']); }
  L.push([new THREE.CylinderGeometry(.12, .12, 5, 6).translate(TX, cy + 10, TZ), STEEL], [new THREE.SphereGeometry(.55, 10, 8).translate(TX, cy + 12.6, TZ), [4, .5, .3]]);
  yield;
  // Zwenkarmen naar de romp: vakwerk met een kop, slangen en bij de capsule een wit kamertje.
  const len = Math.hypot(TX, TZ), ux = -TX / len, uz = -TZ / len, arm = (t, y, s) => [TX + ux * t - uz * s, y, TZ + uz * t + ux * s];
  for (const [y, r, thick] of [[22.4, 5.3, 1], [40.4, 5.3, 1], [45.6, 5.4, .9], [64.6, 5.3, 1], [74.9, 3.6, 1], [84.4, 3.5, 1], [92.4, 2.4, .8], [98.6, 2.2, 1]]) {
    const from = 5.2, to = len - r - 1.5, n = 7, half = 1.05 * thick, high = 1.9 * thick, white = y > 98;
    for (const s of [-half, half]) for (const h of [0, high]) L.push(bar(arm(from, y + h, s), arm(to, y + h * .86, s * .8), .2, RED));
    for (let i = 0; i < n; i++) { const a = from + (to - from) * i / n, b = from + (to - from) * (i + 1) / n; for (const s of [-half, half]) L.push(bar(arm(a, y + (i % 2 ? high : 0), s), arm(b, y + (i % 2 ? 0 : high), s * .94), .13, DEEP)); L.push(bar(arm(a, y, -half), arm(a, y, half), .13, DEEP)); }
    const turn = Math.atan2(ux, uz), head = white ? 2.7 : 1.5; L.push([place(new THREE.BoxGeometry(head * .95, head, white ? 2.3 : 1.7), ...arm(to + .4, y + head * .42, 0), 1, 1, 1, [0, turn, 0]), white ? '#e9ecf0' : '#a8afbb', { gloss:.2 }]);
    if (!white) for (const s of [-.45, 0, .45]) { const p = arm(to + .8, y + .9, s), q = arm(len - r + .1, y - .6, s), m = p.map((v, i) => (v + q[i]) / 2 - (i === 1 ? 1.1 : 0)); L.push([new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(...p), V(...m), V(...q)), 8, .13, 5), s ? '#d6dae2' : '#59606f', { gloss:.3 }]); }
  }
  yield;
  return join(L);
});
const BASE = -11.2; // onderkant van het platform, ten opzichte van de motoren
export const GROUND = 14.8; // van het maaiveld tot de motoren
const platform = () => once('platform', () => {
  const L = [], cx = 8, cz = -1.5, gray = '#6d7482', dark = '#3f4552', light = '#959cab', lamp = [3, 2.4, 1.6];
  // Dek met een opening onder de motoren, daaromheen randen, kisten en vier houders.
  const deck = new THREE.Shape([[-17.5, -17], [33.5, -17], [33.5, 20], [-17.5, 20]].map(p => new THREE.Vector2(...p))); deck.holes.push(new THREE.Path([[-6.4, -6.4], [6.4, -6.4], [6.4, 6.4], [-6.4, 6.4]].map(p => new THREE.Vector2(...p))));
  L.push([new THREE.ExtrudeGeometry(deck, { depth:6.6, bevelEnabled:false }).rotateX(Math.PI / 2).translate(0, -.5, 0), gray]);
  for (const [z, d] of [[20.05, .3], [-17.05, .3]]) for (let i = 0; i < 12; i++) L.push(block(dark, -15.3 + i * 4.25, -3.8, z, .34, 6.2, d));
  for (let i = 0; i < 9; i++) for (const x of [-17.6, 33.6]) L.push(block(dark, x, -3.8, -15 + i * 4.1, .3, 6.2, .34));
  for (const y of [-.75, -6.9]) L.push(block(light, 8, y, 20.1, 51.4, .5, .4), block(light, 8, y, -17.1, 51.4, .5, .4), block(light, -17.6, y, 1.5, .4, .5, 37.4), block(light, 33.6, y, 1.5, .4, .5, 37.4));
  for (const [x, z, w, h, d] of [[-13.5, 14, 4.6, 2.6, 3.4], [-12.5, -9, 3.6, 3.2, 5.4], [27, 14.5, 7, 3, 4], [14, 16, 5, 1.8, 3], [28.5, -10, 5, 4, 7]]) L.push(block(light, x, h / 2 - .5, z, w, h, d), block(dark, x, h - .4, z, w * 1.05, .22, d * 1.05));
  for (let i = 0; i < 4; i++) { const a = i * tau / 4, x = Math.sin(a), z = Math.cos(a); L.push([place(new THREE.BoxGeometry(2.4, 4.4, 2), x * 6.9, 1.5, z * 6.9, 1, 1, 1, [0, a, 0]), '#a63a2f'], [place(new THREE.BoxGeometry(1.4, 1.2, 1.8), x * 5.7, 3.7, z * 5.7, 1, 1, 1, [0, a, 0]), '#5a606e']); }
  for (const x of [-14, -5, 16, 26]) L.push(block(lamp, x, -5.8, 20.25, 1.1, .4, .2));
  for (const z of [-9, 4, 13]) L.push(block(lamp, -17.85, -5.8, z, .2, .4, 1.1));
  // Zes poten; daartussen is het donker.
  for (const x of [-14, 8, 30]) for (const z of [-13.5, 16.5]) L.push(block(light, x, -9.2, z, 3.2, 4.2, 3.2), block(dark, x, -11, z, 5, .5, 5));
  L.push(block('#2b2f3a', cx, -9.4, cz + 1, 34, 3.8, 24));
  return join(L);
});
// Betonnen heuvel met schuine kanten en een oprit naar links voor.
const mound = () => once('mound', () => {
  const cx = 5, R = 45, r = 37, y0 = BASE - 3.6, y1 = BASE, n = 8, at = (i, q, y) => { const a = (i + .5) / n * tau; return [cx + Math.sin(a) * q * 1.1, y, 1 + Math.cos(a) * q]; }, pos = [], clr = [], c = new THREE.Color();
  const tri = (list, tint) => { for (const p of list) { pos.push(...p); c.set(tint).toArray(clr, clr.length); } };
  for (let i = 0; i < n; i++) {
    tri([[cx, y1, 1], at(i, r, y1), at(i + 1, r, y1)], '#b3bba9');
    tri([at(i, r, y1), at(i, R, y0), at(i + 1, r, y1), at(i + 1, r, y1), at(i, R, y0), at(i + 1, R, y0)], i % 2 ? '#9ba392' : '#a5ad9b');
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.computeVertexNormals();
  const L = [[g, null]];
  { const a = -.64, s = new THREE.Shape([[r - 9, 0], [R + 17, y0 - y1 + .2], [r - 9, y0 - y1]].map(p => new THREE.Vector2(...p))); L.push([new THREE.ExtrudeGeometry(s, { depth:21, bevelEnabled:false }).translate(0, 0, -10.5).rotateY(-Math.PI / 2 + a).translate(0, y1 + .05, 0), '#c9cbb8']); }
  return join(L);
});

/* ---------- wat zijn ware grootte houdt, in meters met de voorkant naar +z ---------- */
const lampje = [3.4, 2.9, 2];
// Bestelbus uit de jaren zestig: rechte neus, ronde hoeken, twee kleuren en chroom.
const bus = (low, high = '#e9e6dc') => once('bus' + low, () => bake((g, { box, plate, disc, ball, rod }) => {
  const glass = '#1c2738', chrome = '#c9ced6', W = .88;
  const hull = (c, pts, w, gl = .5) => shine(plate(g, c, pts, w, .07), gl);
  hull(low, [[-2.2, .42], [-2.24, .95], [-2.22, 1.12], [2.02, 1.12], [2.13, .98], [2.16, .62], [2.1, .42]], W * 2 - .1);
  hull(high, [[-2.22, 1.1], [-2.18, 1.78], [-2.05, 1.95], [1.5, 1.97], [1.7, 1.88], [2.05, 1.1]], W * 2 - .2);
  for (const s of [-1, 1]) {
    const pane = (x, w, t = 0) => { const p = shine(plate(g, glass, [[x - w / 2, 1.2], [x - w / 2 + .02, 1.72], [x + w / 2 - t, 1.72], [x + w / 2, 1.2]], .02, .012), .95); p.position.z = s * (W - .02); };
    pane(1.28, .72, .2); pane(.32, .82); 
    shine(box(g, chrome, -.05, 1.1, s * (W + .035), 4.2, .035, .02, .008), .8);
    for (const x of [.8, 1.72]) box(g, '#23262e', x, .92, s * (W + .02), .015, .92, .012); shine(box(g, chrome, .92, 1.0, s * (W + .05), .16, .035, .03, .01), .8);
    for (const x of [-1.42, 1.36]) { const w = (c, y, r, d, z) => { const m = disc(g, c, x, y, s * z, r, d, r, 26); m.rotation.x = Math.PI / 2; return m; }; w('#0e1016', .44, .42, .06, W + .012); w('#15161b', .34, .34, .2, W - .04); w('#dcdcd4', .34, .24, .02, W + .065); shine(w(chrome, .34, .15, .03, W + .07), .8); }
    const h = shine(disc(g, chrome, 2.16, .82, s * .62, .15, .05, .15, 22), .8); h.rotation.z = Math.PI / 2; const e = ball(g, '#ffffff', 2.19, .82, s * .62, .035, .12, .12); e.material = new THREE.MeshStandardMaterial(); e.material.color.setRGB(...lampje);
    box(g, '#c32a24', -2.27, .82, s * .7, .05, .24, .11, .02); shine(box(g, '#ff9a3c', 2.17, .56, s * .66, .05, .07, .16, .02), .5);
    rod(g, chrome, [1.62, 1.28, s * W], [1.72, 1.36, s * (W + .2)], .014); shine(box(g, chrome, 1.72, 1.42, s * (W + .22), .03, .17, .12, .012), .7);
  }
  for (const s of [-1, 1]) { const f = shine(box(g, glass, 0, 0, s * .4, .02, .66, .72, .01), .95); f.position.set(1.905, 1.5, s * .4); f.rotation.z = .42; const b = shine(box(g, glass, -2.262, 1.5, s * .37, .02, .42, .58, .01), .9); b.rotation.z = -.06; }
  for (const x of [-2.27, 2.21]) shine(box(g, chrome, x, .46, 0, .1, .13, W * 2 + .04, .04), .75);
  box(g, '#23262e', 2.175, .82, 0, .03, .1, .72, .01); box(g, '#23262e', -2.29, .95, 0, .012, .95, .02);
  // Dakrek met een ladder.
  for (const x of [-1.5, 0, 1.1]) box(g, '#33363f', x, 2.08, 0, .04, .04, 1.4, .01); for (const z of [-.5, -.15]) rod(g, '#c9a24a', [-1.9, 2.13, z], [1.4, 2.13, z], .025); for (let i = 0; i < 9; i++) rod(g, '#c9a24a', [-1.7 + i * .36, 2.13, -.5], [-1.7 + i * .36, 2.13, -.15], .016);
}).rotateY(-Math.PI / 2));
// Lage stationwagen met witte banden en een lang achterdek.
const wagon = () => once('wagon', () => bake((g, { box, plate, disc, ball }) => {
  const C = '#3f7f86', glass = '#1c2738', chrome = '#ced3da', W = .94, hull = (c, pts, w, gl = .6) => shine(plate(g, c, pts, w, .06), gl);
  hull(C, [[-2.62, .4], [-2.72, .72], [-2.6, .95], [-2.3, .99], [.72, .99], [2.3, .92], [2.58, .84], [2.64, .6], [2.55, .4]], W * 2 - .1);
  hull('#ece7da', [[-2.34, .98], [-2.02, 1.42], [-1.8, 1.48], [.22, 1.5], [.42, 1.45], [1.02, .98]], W * 2 - .34);
  for (const s of [-1, 1]) {
    for (const p of [[[-1.98, 1.06], [-1.8, 1.38], [-1.05, 1.4], [-1.05, 1.06]], [[-.97, 1.06], [-.97, 1.4], [-.3, 1.41], [-.3, 1.06]], [[-.22, 1.06], [-.22, 1.41], [.28, 1.41], [.72, 1.06]]]) shine(plate(g, glass, p, .02, .012), .95).position.z = s * (W - .11);
    shine(box(g, chrome, -.05, .76, s * (W + .02), 4.7, .045, .025, .01), .85);
    for (const x of [-1.62, 1.62]) { const w = (c, y, r, d, z) => { const m = disc(g, c, x, y, s * z, r, d, r, 26); m.rotation.x = Math.PI / 2; return m; }; w('#0e1016', .42, .41, .06, W + .01); w('#15161b', .34, .34, .2, W - .05); w('#e6e4dc', .34, .25, .02, W + .055); shine(w(chrome, .34, .17, .03, W + .06), .85); }
    for (const z of [.52, .76]) { const e = ball(g, '#ffffff', 2.66, .7, s * z, .04, .095, .095); e.material = new THREE.MeshStandardMaterial(); e.material.color.setRGB(...lampje); }
    box(g, '#c32a24', -2.75, .72, s * .74, .05, .16, .24, .03);
  }
  const f = shine(box(g, glass, .76, 1.24, 0, .02, .66, 1.42, .01), .95); f.rotation.z = .91; const b = shine(box(g, glass, -2.24, 1.22, 0, .02, .44, 1.36, .01), .95); b.rotation.z = -.62;
  shine(box(g, chrome, 2.66, .7, 0, .04, .16, .8, .02), .8); for (const x of [-2.72, 2.68]) shine(box(g, chrome, x, .47, 0, .13, .13, W * 2 + .02, .05), .8);
}).rotateY(-Math.PI / 2));
const guardhouse = () => once('guard', () => bake((g, { box, rod, disc }) => {
  const lit = (m, k = 1) => { m.material = new THREE.MeshStandardMaterial(); m.material.color.setRGB(2.6 * k, 1.75 * k, .85 * k); return m; }, wood = '#d7d2c3', trim = '#66757c';
  box(g, '#77736d', 0, .08, 0, 3.1, .16, 3.1, .03); box(g, wood, 0, 1.4, 0, 2.5, 2.5, 2.5, .04); for (let i = 0; i < 7; i++) box(g, '#b9b4a6', 0, .42 + i * .15, 0, 2.53, .02, 2.53);
  box(g, trim, 0, 2.76, .1, 3.3, .2, 3.4, .05); box(g, '#4c575e', 0, 2.89, .1, 3.1, .08, 3.2, .03);
  for (const [x, z, w, d] of [[0, 1.262, 1.5, .02], [1.262, 0, .02, 1.5], [-1.262, .2, .02, 1.2]]) { box(g, trim, x, 1.86, z, w ? w + .14 : .03, 1.04, d + .14 * (d > .1), .01); lit(box(g, '#fff', x * 1.012, 1.86, z * 1.012, w, .9, d)); box(g, trim, x * 1.02, 1.86, z * 1.02, w > .1 ? .05 : .02, .9, d > .1 ? .05 : .02); }
  lit(disc(g, '#fff', 0, 2.6, 1.55, .16, .08, .1, 16), 1.5);
  // Slagboom, half open.
  box(g, '#59616b', 2.0, .55, 1.6, .3, 1.1, .3, .04); for (let i = 0; i < 8; i++) { const a = .5, u = .3 + i * .55; const m = box(g, i % 2 ? '#c73c31' : '#eceae3', 2.0 + Math.cos(a) * u, 1.05 + Math.sin(a) * u, 1.6, .56, .11, .08, .02); m.rotation.z = a; }
}));
const mast = () => once('mast', () => bake((g, { rod, box, disc, ball }) => {
  disc(g, '#77736d', 0, .15, 0, .5, .3, .4, 16); shine(disc(g, '#cfd3da', 0, 6.2, 0, .13, 12.2, .06, 12), .4); shine(ball(g, '#cfd3da', 0, 12.36, 0, .12), .5);
  for (const s of [-1, 1]) { rod(g, '#a9aeb8', [0, 9.6, 0], [s * .9, 9.9, 0], .035); }
}));
// Palm met een kale stam en een ronde kroon; ver weg volstaan minder blaadjes.
function fronds(count, split, y, reach, seed = 0) {
  const pos = [], clr = [], c = new THREE.Color();
  for (let f = 0; f < count; f++) {
    const a = f * 2.39996 + seed, up = 1.15 - 1.75 * (f + .5) / count, R = reach * (.82 + .3 * rnd(f + seed)), at = u => { const r = R * u * (1 - .1 * u), h = Math.sin(up) * R * u - 1.05 * u * u * R * .55; return V(Math.sin(a) * r * Math.cos(up * .6), y + h, Math.cos(a) * r * Math.cos(up * .6)); }, side = V(Math.cos(a), 0, -Math.sin(a));
    c.set(['#456b3d', '#37593a', '#54793f'][f % 3]).multiplyScalar(up < -.2 ? .72 : 1);
    for (let i = 1; i <= split; i++) for (const s of [-1, 1]) { const u = i / split, p = at(u - .55 / split), q = at(Math.min(1, u + .25 / split)), l = R * .34 * Math.sin(Math.PI * (.16 + u * .74)) + .05, tip = at(Math.min(1.06, u + .16)).addScaledVector(side, s * l); tip.y -= l * .42; for (const v of [p, q, tip]) { pos.push(v.x, v.y, v.z); clr.push(c.r, c.g, c.b); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.computeVertexNormals(); return g;
}
const palm = fine => once('palm' + fine, () => { // 2 = dichtbij, 1 = een duim hoog in beeld, 0 = ver weg, 3 = een stipje
  const t = new THREE.CylinderGeometry(.17, .27, 7.2, [5, 6, 8, 3][fine], [3, 5, 30, 2][fine], true).translate(0, 3.6, 0), P = t.attributes.position;
  for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = fine ? 1 + (fine > 1 ? .1 * Math.cos(y * 14) : 0) + (y > 6 ? .35 * (y - 6) : 0) : 1; P.setXYZ(i, P.getX(i) * k + .5 * (y / 7.2) ** 2, y, P.getZ(i) * k); } t.computeVertexNormals();
  return join([[t, '#73614f'], [fronds([13, 24, 30, 9][fine], [4, 6, 9, 2][fine], 7.25, 2.5).translate(.5, 0, 0), null]]);
});
// Zaagpalm: lage waaiers uit één hart. Ook riet langs de oever, dan smal en hoog.
const scrub = fine => once('scrub' + fine, () => {
  const pos = [], clr = [], c = new THREE.Color(), n = fine ? 13 : 5, m = fine ? 9 : 5;
  for (let f = 0; f < n; f++) { const a = f * 2.39996, o = V(Math.sin(a) * (.35 + .5 * rnd(f)), .45 + .55 * rnd(f + 8), Math.cos(a) * (.35 + .5 * rnd(f))), out = V(Math.sin(a), 0, Math.cos(a)), side = V(Math.cos(a), 0, -Math.sin(a));
    for (let i = 0; i < m; i++) { const q = (i / (m - 1) - .5) * 2.5, L = .62 + .2 * rnd(f * 9 + i), d = V().addScaledVector(side, Math.sin(q)).addScaledVector(out, Math.cos(q) * .55).add(V(0, Math.cos(q) * .75, 0)), w = V().crossVectors(d, out).normalize().multiplyScalar(fine ? .05 : .1); c.set(i % 2 ? '#4b6a43' : '#3a5a40').multiplyScalar(.8 + .3 * rnd(f)); for (const v of [o.clone().sub(w), o.clone().add(w), o.clone().addScaledVector(d, L)]) { pos.push(v.x, v.y, v.z); clr.push(c.r, c.g, c.b); } }
    for (const v of [V(-.03, 0, 0), V(.03, 0, 0), o]) { pos.push(v.x, v.y, v.z); clr.push(.05, .09, .05); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.computeVertexNormals(); return join([[g, null]]);
});
// Plekken op het land, van ruim naar dicht. room = afstand tot de buren; een plant verschijnt pas als hij daar past.
function spots(rooms, seed, ok) {
  const out = []; let i = seed;
  for (const [room, tries, far] of rooms) for (let k = 0; k < tries; k++) {
    i++; const z = 10 - (far + 10) * rnd(i * 1.31) ** 1.5, x = (rnd(i * 2.17 + 5) - .5) * 2 * (9 + (20 - z) * .62);
    const h = height(x, z); if (h < .085 || !ok(x, z, room) || out.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < room * room)) continue;
    out.push({ x, y:h - .02, z, room, turn:rnd(i) * tau, big:.86 + .28 * rnd(i + 3) });
  }
  return out;
}

// Groen staat nooit op de weg, bij de heuvel of voor de raket.
const open = (x, z, room) => beside(x, z) > 1.15 + room * .3 && !(room > 1.5 && z > -1 && Math.hypot(x, z) < 8.4) && Math.hypot(x - .4, z) > 4.7 + room * .2 && !(z < 20 && x / (20 - z) > -.13 && x / (20 - z) < .19 + (z > 0 ? .1 : 0) && z > -46);
const groves = () => once('groves', () => spots([[4.6, 260, 34], [2.3, 500, 50], [1.05, 900, 80], [.5, 900, 110]], 3, open));
const bushes = () => once('bushes', () => spots([[2.2, 500, 30], [1, 900, 40], [.45, 900, 50], [.24, 700, 30]], 900, open));
// Alles wat vooraf in hapjes klaar kan, zie slow.js.
export const launchPieces = [...marshPieces, saturn, gantry, platform, mound, () => bus('#4f86a6'), () => bus('#b9573f'), wagon, guardhouse, mast, groves, bushes, () => palm(2), () => palm(1), () => palm(0), () => palm(3), () => scrub(true), () => scrub(false)];

/* ---------- raket, toren en platform als één geheel van 110,6 hoog ---------- */
export function launchSet(scene) {
  const all = new THREE.Group(), skin = matte(), rocketSkin = matte({ roughness:.62 });
  const rocket = new THREE.Mesh(saturn(), rocketSkin), tower = new THREE.Mesh(gantry(), skin), deck = new THREE.Mesh(platform(), skin), hill = new THREE.Mesh(mound(), skin);
  rocket.scale.setScalar(TALL); rocket.rotation.y = -Math.PI / 4 - .2;
  all.add(rocket, tower, deck, hill);
  scene.add(all);
  return { all, rocket, tower, deck, hill, rocketSkin };
}
// Koude damp: van het dek af, langs de tanks omlaag en rond de voet.
export function coldAir(parent) {
  const list = [];
  for (let i = 0; i < 26; i++) { const a = i * 2.39996, r = 9 + 8 * rnd(i), w = 26 + 26 * rnd(i + 4); list.push({ from:[4 + Math.sin(a) * r * 1.5, -1 - 7 * rnd(i + 9), Math.cos(a) * r + 6], go:[Math.sin(a) * w * 1.15 - 8, -4, Math.cos(a) * w * .5 + 9], size:[5, 14], pace:.045 + .03 * rnd(i), soft:.55 }); }
  for (const [y, a, r, n, s] of [[35.5, -1.1, 4.6, 34, 1], [61.5, -1.2, 4.6, 28, .85], [82.5, -1.1, 2.9, 20, .6]]) for (let i = 0; i < n; i++) list.push({ from:[Math.sin(a) * r, y + .8 * rnd(i + y), Math.cos(a) * r], go:[-19 * s - 3 * s * rnd(i), -9 * s - 5 * s * rnd(i + 2), 4 + 3 * rnd(i + 5)], size:[1.5 * s, 7.2 * s], pace:.06, soft:.5 });
  return mist(parent, list, { rise:.3, color:'#f2efff', shade:'#7d84b6' });
}
// Avondlicht: schijnwerpers van opzij, de eerste gloed van achteren.
export function floodlight(scene, at = 0) {
  scene.add(new THREE.HemisphereLight('#7f8fdc', '#6a5668', .8));
  const spot = (color, power, from, to, angle) => { const l = new THREE.SpotLight(color, power, 0, angle, .85, 0); l.position.set(from[0] + at, from[1], from[2]); l.target.position.set(to[0] + at, to[1], to[2]); scene.add(l, l.target); return l; };
  const floods = [spot('#fff0d6', 3.3, [-13, .8, 6.5], [.2, 5, 0], .52), spot('#cfdcff', .85, [7, .6, 13], [.6, 4.6, 0], .5)];
  const glow = new THREE.DirectionalLight('#ff9a66', 2.6); glow.position.set(8, 2.2, -7); scene.add(glow);
  return floods;
}

/* ---------- de wereld ---------- */
// Elke keer dat de gok verdubbelt, wordt de raket in beeld evenveel groter, tot hij het beeld vult. Geen knik bij één getal; alleen een heel
// klein raketje groeit sneller, want daar vertellen de busjes ernaast het verhaal.
const part = x => .3 * Math.exp(.345 * (Math.min(x, 3.8) - 1) - .707 * Math.max(0, 1 - x) ** 1.6) + .035 * clamp((x - 3.8) / 5.2);
const drawn = n => { const f = part(Math.log10(Math.max(1, n))), up = 9.6 * f; return up < 3 ? up : 7.9 * f / (1 - .5667 * f); }; // de camera gaat mee achteruit, zie view
const EMPTY = 9.4, FOOT = .15, O = new THREE.Object3D();
export class LaunchWorld {
  constructor(stage) {
    this.stage = stage; this.shake = 0; this.labels = [];
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog(HAZE, 19, 105);
    this.sky = heaven(s); this.water = new Water(s); wetland(s); floodlight(s);
    this.set_ = launchSet(s); this.rocket = this.set_.rocket; this.cold = coldAir(this.set_.all); this.engine();
    this.beams = beams(s, [
      { at:[-8.6, .2, -5], to:[6.5, 13, -8], wide:1, long:22, dim:.2 }, { at:[-5.2, .2, -7.5], to:[.4, 13, -10], wide:.8, long:20, dim:.12 },
      { at:[9.6, .2, -5.4], to:[-1.4, 13, -8], wide:1, long:22, dim:.18 }]);
    this.nature(s); this.things(s); this.water.hide = this.green.map(g => g.m).filter((m, i) => i !== 0);
    // Lage nevel over het water, en wolken voor heel hoge gokken.
    this.low = mist(s, Array.from({ length:16 }, (_, i) => ({ from:[(rnd(i) - .5) * 44, .25, -9 - 20 * rnd(i + 5)], go:[2.5, 0, 0], size:[3.4, 7], pace:.012 + .008 * rnd(i), soft:.42 })), { color:'#d79aa0', shade:'#5a5590', rise:.05 });
    this.clouds = new THREE.Group(); s.add(this.clouds);
    this.puffs = mist(this.clouds, Array.from({ length:46 }, (_, i) => { const front = i % 6 === 0, x = (rnd(i * 3) - .5) * 34; return { from:[front && Math.abs(x) < 3 ? x + 5 : x, (rnd(i + 2) - .5) * 1.3, front ? 2.6 : -1.6 - 13 * rnd(i + 7)], go:[0, 0, 0], size:[1.5 + 1.6 * rnd(i + 1), 1.5 + 1.6 * rnd(i + 1)], pace:0, soft:front ? .5 : .72 }; }), { color:'#f3b9b0', shade:'#4b4a92' });
    this.reset();
  }
  reset() { this.n = 0; this.r = null; this.h = this.life = 0; this.up = EMPTY; this.go = -1; }
  // Bij het echte getal vertrekt de raket en vliegt hij het beeld uit. In het overzicht erna staat hij weer naast zijn toren.
  set(n, real = false) { this.n = n; if (!real) this.go = -1; else if (this.go < 0) this.go = 0; }
  rest() { this.go = -1; }
  get party() { return 3; }
  engine() {
    const all = this.set_.all, z = 13;
    this.smoke = mist(all, Array.from({ length:44 }, (_, i) => { const a = i * 2.39996; return { from:[Math.cos(a) * .3, .1, Math.sin(a) * .3], go:[Math.cos(a) * (2.6 + 2 * rnd(i)), .5 * rnd(i + 9), Math.sin(a) * 1.7], size:[.5, 1.7], pace:.3 + .2 * rnd(i), soft:.75 }; }), { color:'#ffe9cf', shade:'#8c7694' });
    this.smoke.mesh.scale.setScalar(z);
    // Vlam met een witte kern en een oranje rand, die naar onderen oplost.
    this.fire = new THREE.Mesh(new THREE.CylinderGeometry(.34, .06, 2.6, 24, 12, true).translate(0, -1.3, 0), new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, uniforms:{ t:this.stage.time },
      vertexShader:'varying vec3 n; varying vec3 v; varying float h; uniform float t; void main(){ h = -position.y / 2.6; vec3 p = position; p.xz *= 1. + .22 * sin(h * 14. - t * 38.) * h; n = normalMatrix * normal; vec4 q = modelViewMatrix * vec4(p, 1.); v = -q.xyz; gl_Position = projectionMatrix * q; }',
      fragmentShader:'varying vec3 n; varying vec3 v; varying float h; void main(){ float k = pow(abs(dot(normalize(n), normalize(v))), 1.4) * pow(1. - h, 1.1); gl_FragColor = vec4(mix(vec3(1., .38, .06), vec3(1., .93, .7), k * (1. - h)) * k * 1.5, 1.); }' }));
    this.fire.scale.setScalar(z); all.add(this.fire);
  }
  launch(dt, still) {
    if (this.go >= 0) this.go = still ? -1 : this.go + dt;
    const go = Math.max(0, this.go), lift = 34 * Math.sqrt(8.9 / Math.max(1, this.up)) * Math.max(0, go - .4) ** 2, on = clamp(go / .3);
    this.rocket.position.y = lift; this.fire.position.y = lift + 1; this.fire.visible = on > 0; this.fire.scale.y = 13 * on;
    this.smoke.mesh.visible = on > 0; this.smoke.uniforms.power.value = on * (1 - .6 * smooth(1.6, 3.4, go)); this.smoke.uniforms.time.value = still ? 3 : go;
    this.smoke.mesh.scale.setScalar(13 * (.3 + .7 * smooth(0, 1.6, go))); this.cold.uniforms.power.value = 1 - on;
  }
  warm(r, cam) { return this.water.warm(r, cam); }
  nature(s) {
    const plant = (list, shapes, far, wide, small = far) => { const skin = matte({ side:THREE.DoubleSide, roughness:.9 }); return [list.filter(p => p.room >= 2), list.filter(p => p.room < 2)].map((group, i) => { const m = new THREE.InstancedMesh(i ? far : shapes[0], skin, group.length); m.frustumCulled = false; s.add(m); return { m, group, wide, shapes:i ? [far, small] : shapes }; }); };
    this.green = [...plant(groves(), [palm(2), palm(1), palm(0)], palm(0), 4.6, palm(3)), ...plant(bushes(), [scrub(true), scrub(false)], scrub(false), 2)];
  }
  // plek: hoek rond de lanceerheuvel, met zoveel meter ruimte tot de rand
  things(s) {
    const skin = matte(), make = (geo, a, gap, turn, w) => { const m = new THREE.Mesh(geo, skin); m.spot = new THREE.Mesh(blotGeo(), this.dark ??= blotMaterial('#060a1c', .62)); m.spot.scale.set(w, 1, w * .62); m.spot.position.y = .03; m.add(m.spot); m.at = { a, gap, turn }; s.add(m); return m; };
    this.props = [make(bus('#4f86a6'), -.98, 3.2, .95, 2.9), make(bus('#b9573f'), 1.12, 4.2, -.85, 2.9), make(wagon(), -1.72, 5.2, 1.9, 3.1), make(guardhouse(), -1.32, 10.5, .55, 2.4), make(mast(), 1.5, 9, 0, 1)];
  }
  update(now, dt) {
    const still = calm(), t = still ? 3 : now, k = rate => still ? 1 : 1 - Math.exp(-dt * rate), n = this.r ?? this.n, empty = this.empty = !n;
    const goal = empty ? 0 : Math.log(n);
    if (!this.h || still) this.h = empty ? 0 : goal || 1e-6;
    if (!empty) this.h += (goal - this.h) * k(7);
    this.up += ((empty ? EMPTY : drawn(n)) - this.up) * k(5); this.life += ((empty ? 0 : 1) - this.life) * k(empty ? 12 : 6);
    const metres = Math.exp(this.h), s = this.s = this.up / metres * clamp((metres / 30) ** .22, .4, 4), all = this.set_.all, q = this.up / TALL, base = FOOT + GROUND * q;
    all.scale.setScalar(q); all.position.set(0, base, 0);
    this.launch(dt, still); this.tip = base + this.up;
    // Alles ernaast krimpt als de raket groeit, maar groeit zelf ook een beetje mee: zo verraadt een palm of busje de maat niet. Een plant wijkt als hij niet meer tussen zijn buren past.
    const life = this.life; if (this.last !== s * 1e6 + life) {
      this.last = s * 1e6 + life;
      for (const { m, group, wide, shapes } of this.green) { m.visible = life > .01 && s > 1e-4; if (!m.visible) continue; let i = 0; m.geometry = shapes[Math.min(shapes.length - 1, s > (shapes.length > 2 ? .5 : .16) ? 0 : s > .03 ? 1 : 2)]; for (const p of group) { const fit = 1 - smooth(p.room * .78, p.room * 1.12, wide * s), free = Math.hypot(p.x - .4, p.z) > 47 * q + .4 ? 1 : 0; const big = s * p.big * fit * free * life * (p.room < 2 ? smooth(.012, .034, s) : 1); if (big < 5e-4) continue; O.position.set(p.x, p.y, p.z); O.rotation.set(0, p.turn, 0); O.scale.setScalar(big); O.updateMatrix(); m.setMatrixAt(i++, O.matrix); } m.count = i; m.visible = i > 0; m.instanceMatrix.needsUpdate = true; }
      for (const m of this.props) { const { a, gap, turn } = m.at, r = 46 * q + .25 + gap * Math.min(s, 1.05); m.visible = life > .01 && s > 1e-4; m.position.set(.35 + Math.sin(a) * r * 1.08, 0, Math.cos(a) * r); m.position.y = Math.max(.1, height(m.position.x, m.position.z)) + .01; m.rotation.y = turn; m.scale.setScalar(Math.max(1e-5, s * life)); }
    }
    this.cold.uniforms.time.value = this.low.uniforms.time.value = this.sky.time.value = this.water.uniforms.time.value = t; this.beams.aim(t);
    // Wolken hangen op zevenhonderd meter; wie veel hoger gokt, ziet ze als een laag onder zich.
    const lg = empty ? 0 : this.h / Math.LN10, up = smooth(2.55, 2.95, lg) * life, far = smooth(3.2, 7.2, lg) * life; this.clouds.visible = up > .01; this.puffs.uniforms.power.value = up; this.clouds.position.set(still ? 0 : Math.sin(t * .04) * .7, Math.max(1.5, Math.min(8, 700 * this.up / metres)), 0); this.clouds.scale.setScalar(1);
    this.sky.high.value = far * .92; this.sky.size.value = .0135 + .1 * clamp((lg - 3.6) / 5.4) * life; this.beams.power.value = 1 - .8 * far;
  }
  view() {
    const e = this.empty, g = this.stage.rect, sway = calm() ? 0 : Math.sin(this.sky.time.value * .13) * .035, small = clamp((9 - this.up) / 6);
    const flat = Math.min(1, g.w / g.h / .54); // in een smalle strook staat de camera ver weg en zakt hij anders onder het water
    this.sky.moon.value.set(-Math.min(.2, .16 * g.w / g.h), .4 - .11 * small, -1).normalize(); // op een telefoon dichter bij de raket
    if (e) return { look:V(.6, 5, 0), dir:V(-.03 + sway, -.15 * flat, 1), fitH:11.9, fitW:6.4, snap:4 };
    return { look:V(.35 - small * .2, 4.85 - small * 1.5, 0), dir:V(-.03 + sway, (-.15 + small * .11) * flat, 1), fitH:13 - small * 3.4, fitW:7 + 2.6 * smooth(.9, .1, this.h / Math.LN10), snap:5 };
  }
}
