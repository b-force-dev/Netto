// Vliegtuigen, raket en camera. Alles in code, met de voorkant naar +z.
import * as THREE from 'three';
import { tools } from './mini/kit.js';
import { join, orb, place, wire, mirror } from './clay.js';
import { person } from './animals.js';
import { matte } from './studio.js';

const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

// Bouw met de gereedschappen van mini/ en maak er één vorm van. shine(vorm) geeft glans.
export const shine = (m, gloss = .6) => { m.userData.gloss = gloss; return m; };
export function bake(build, extra = []) {
  const root = new THREE.Group(), list = [];
  build(root, tools());
  root.updateMatrixWorld(true);
  root.traverse(m => { if (m.isMesh) list.push([m.geometry.clone().applyMatrix4(m.matrixWorld), m.material.color.toArray(), { gloss:m.userData.gloss || 0 }]); });
  return join([...list, ...extra]);
}

/* Een huid over een reeks doorsneden (elk een gesloten lus van punten). */
export function loft(rings, { caps = true, color = null } = {}) {
  const n = rings[0].length, pos = rings.flat(2), idx = [], R = rings.length;
  for (let i = 0; i < R - 1; i++) for (let j = 0; j < n; j++) {
    const a = i*n + j, b = i*n + (j+1) % n, c = a + n, d = b + n;
    idx.push(a, b, c, b, d, c);
  }
  if (caps) for (const [r, flip] of [[0, true], [R - 1, false]]) {
    const q = pos.length / 3, m = [0, 1, 2].map(k => rings[r].reduce((s, p) => s + p[k], 0) / n);
    pos.push(...m);
    for (let j = 0; j < n; j++) { const a = r*n + j, b = r*n + (j+1) % n; flip ? idx.push(q, b, a) : idx.push(q, a, b); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (color) {
    const N = g.attributes.normal, out = new Float32Array(pos.length);
    for (let i = 0; i < pos.length / 3; i++) out.set(color(pos[i*3], pos[i*3+1], pos[i*3+2], N.getX(i), N.getY(i), N.getZ(i)), i*3);
    g.setAttribute('color', new THREE.BufferAttribute(out, 3));
  }
  return g;
}
const between = (list, x) => { // waarde aflezen uit [x, y]-punten, vloeiend ertussen
  let i = 1;
  while (i < list.length - 1 && list[i][0] < x) i++;
  const [a, b] = [list[i-1], list[i]], t = clamp((x - a[0]) / (b[0] - a[0]));
  return a[1] + (b[1] - a[1]) * t;
};

/* ---------- Concorde ----------
   3,7 lang en 1,64 breed: slanke romp, ogiefvleugel, vier motoren in twee bakken en de knikneus. */
const NOSE = [[-1.8, .006], [-1.66, .03], [-1.45, .055], [-1.15, .08], [-.8, .096], [-.3, .102], [.7, .102], [1.05, .098], [1.25, .086], [1.42, .068], [1.6, .043], [1.78, .018], [1.92, .003]];
const EDGE = [[.05, 1.08], [.12, .84], [.19, .58], [.27, .33], [.36, .1], [.47, -.12], [.58, -.34], [.68, -.57], [.76, -.8], [.815, -1.02]];
export const concorde = detail => once('concorde' + detail, () => {
  const low = detail === 2, fine = detail === 0, W = [.97, .975, 1], seg = [30, 16, 6][detail];
  const droop = z => z > 1.1 ? -((z - 1.1) ** 2) * .16 : z < -.9 ? (-.9 - z) ** 2 * .06 : 0;
  const zs = low ? [-1.8, -1.2, .8, 1.35, 1.92] : fine ? Array.from({ length:34 }, (_, i) => -1.8 + 3.72 * i / 33) : NOSE.map(p => p[0]);
  const tube = loft(zs.map(z => Array.from({ length:seg }, (_, j) => {
    const a = -j / seg * Math.PI * 2, r = between(NOSE, z);
    return [Math.sin(a) * r, Math.cos(a) * r * 1.08 + droop(z), z];
  })), { color:(x, y, z, nx, ny) => ny < -.35 ? [.74, .78, .88] : W });
  const plate = () => { // van ver: een vel van boven en een van onderen
    const q = [[.05, 1.05], [.27, .33], [.62, -.42], [.815, -1.02], [.8, -1.2], [.05, -1.2]], pos = [], nor = [], clr = [];
    for (const [up, y, c] of [[1, -.05, W], [-1, -.062, [.6, .65, .78]]]) for (let i = 1; i < q.length - 1; i++) {
      for (const p of up > 0 ? [q[0], q[i], q[i+1]] : [q[0], q[i+1], q[i]]) { pos.push(p[0], y, p[1]); nor.push(0, up, 0); clr.push(...c); }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list] of [['position', pos], ['normal', nor], ['color', clr]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    return g;
  };
  const wing = () => {
    if (low) return plate();
    const spans = Array.from({ length:fine ? 20 : 9 }, (_, i) => (i / (fine ? 19 : 8)) ** .9);
    const steps = [0, .03, .1, .22, .38, .55, .75, .92, 1];
    return loft(spans.map(s => {
      const x = .05 + .765 * s, lead = between(EDGE, x), back = -1.2 - .02 * Math.sin(s * Math.PI), chord = lead - back, t = .036 * (1 - s) + .007;
      const thick = u => t * 1.6 * Math.sqrt(u) * (1 - u) ** .72 + .0022, y = u => -.052 - .045 * s * s - (u < .25 ? (.25 - u) ** 2 * .35 * chord * .5 : 0);
      const top = steps.map(u => [x, y(u) + thick(u), lead - u * chord]), under = steps.slice(1, -1).reverse().map(u => [x, y(u) - thick(u) * .7, lead - u * chord]);
      return [...top, ...under];
    }), { color:(x, y, z, nx, ny) => ny < -.1 ? [.6, .65, .78] : x < .16 ? [.8, .83, .92] : z < -1.13 ? [.86, .88, .94] : W });
  };
  const right = low ? wing() : fixed(wing()), turned = right.clone();
  const fin = loft((low ? [0, 1] : [0, .15, .4, .7, 1]).map(s => {
    const y = .07 + .5 * s, lead = -.7 - .72 * s ** .85, back = -1.56 - .1 * s, c = lead - back, t = .017 * (1 - s) + .004;
    return [[0, y, lead], [t, y, lead - c * .35], [t * .6, y, lead - c * .75], [0, y, back], [-t * .6, y, lead - c * .75], [-t, y, lead - c * .35]];
  }), { color:(x, y, z) => W });
  const out = [[tube, null, { gloss:.62 }], [turned, null, { gloss:.5 }], [mirror(right), null, { gloss:.5 }], [fixed(fin), null, { gloss:.5 }]];
  if (low) {
    for (const x of [-.38, .38]) out.push([new THREE.BoxGeometry(.25, .1, .8).translate(x, -.12, -.84), [.5, .54, .66]]);
    return join(out);
  }
  const grey = '#aab3c6', dark = '#151a2b';
  out.push([bake((g, { box, disc }) => {
    for (const x of [-.38, .38]) {
      const r = fine ? .022 : 0;
      box(g, '#d9dee8', x, -.125, -.8, .25, .105, .82, r);
      box(g, grey, x, -.125, -.42, .262, .118, .06, r * .5);
      for (const s of [-1, 1]) {
        box(g, dark, x + s * .061, -.127, -.388, .1, .086, .012);
        const pipe = disc(g, '#5c6478', x + s * .062, -.122, -1.25, .046, .16, .054, fine ? 20 : 10);
        pipe.rotation.x = Math.PI / 2;
        disc(g, dark, x + s * .062, -.122, -1.333, .036, .008, .036, fine ? 18 : 8).rotation.x = Math.PI / 2;
      }
      if (fine) for (const z of [-.62, -.95]) box(g, '#b9c1d0', x, -.125, z, .254, .108, .006);
    }
    if (fine) {
      // naden van de roeren
      for (const s of [-1, 1]) for (const x of [.24, .5, .66]) box(g, '#8f9ab0', s * x, -.062 - .045 * ((x - .05) / .765) ** 2, -1.165, .004, .014, .1);
      box(g, '#8f9ab0', 0, .33, -1.47, .016, .38, .005).rotation.x = .16;
      box(g, '#8f9ab0', 0, .3, -1.5, .017, .005, .16);
    }
  })]);
  out.push([orb(0, .05 + droop(1.33), 1.335, .062, .03, .085, [.22, 0, 0], fine ? 20 : 10), dark, { gloss:1 }]);
  if (fine) {
    for (const x of [-.0275, .0275]) out.push([place(new THREE.BoxGeometry(.004, .012, .1), x, .077 + droop(1.33), 1.352, 1, 1, 1, [.32, 0, 0]), '#dfe5f1']);
    // Een rij raampjes, elk een klein donker ruitje op de ronding van de romp.
    for (const s of [-1, 1]) for (let i = 0; i < 46; i++) {
      const z = 1.0 - i * .0405;
      if (Math.abs(z - .32) < .03) continue;
      out.push([place(new THREE.BoxGeometry(.004, .013, .0125), s * between(NOSE, z) * .958, .034, z, 1, 1, 1, [0, 0, s * .3]), dark, { gloss:.8 }]);
    }
    for (const s of [-1, 1]) for (const z of [.32, 1.06]) out.push([place(new THREE.BoxGeometry(.003, .062, .034), s * between(NOSE, z) * .985, .012, z, 1, 1, 1, [0, 0, s * .1]), '#c3cbd9']);
  } else for (const s of [-1, 1]) out.push([new THREE.BoxGeometry(.006, .012, 1.85).translate(s * .098, .034, .1), dark, { gloss:.8 }]);
  return join(out);
});
// Zorgt dat alle vlakken van een lofted vorm naar buiten wijzen, ongeacht de volgorde van de punten.
function fixed(g) {
  const P = g.attributes.position, idx = g.index.array, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let vol = 0;
  for (let i = 0; i < idx.length; i += 3) {
    a.fromBufferAttribute(P, idx[i]); b.fromBufferAttribute(P, idx[i+1]); c.fromBufferAttribute(P, idx[i+2]);
    vol += a.dot(b.cross(c));
  }
  if (vol < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i+1]] = [idx[i+1], idx[i]];
    const n = g.attributes.normal.array;
    for (let i = 0; i < n.length; i++) n[i] = -n[i];
  }
  return g;
}

/* ---------- Wright Flyer ----------
   In echte meters: 12,3 breed en 6,4 lang. Gespannen doek met ribben, houten stijlen, staaldraad, twee duwschroeven. */
const CLOTH = '#f4e6c6', WOOD = '#a4693a', RIB = '#d3b98a', STEEL = '#59606e';
function sail(span, chord, camber, thick = .05, cols = 2, tint) { // gebogen doek, vlak in de breedte
  const u = [0, .06, .18, .35, .55, .78, 1], y = t => camber * 4 * t ** .7 * (1 - t) * .95, h = t => thick * Math.sqrt(Math.min(1, t * 6 + .15)) * (1 - t * .8);
  return fixed(loft(Array.from({ length:cols }, (_, i) => (i / (cols - 1) - .5) * span).map(x => [
    ...u.map(t => [x, y(t) + h(t) / 2, (.5 - t) * chord]), ...u.slice(1, -1).reverse().map(t => [x, y(t) - h(t) / 2, (.5 - t) * chord])]),
  { color:tint ? () => new THREE.Color(tint).toArray() : (x, yy, z, nx, ny) => ny < 0 ? [.72, .6, .42] : [.93, .84, .66] }));
}
const blade = (angle = 0) => bake((g, { group, box, ball }) => {
  const p = group(g);
  p.rotation.z = angle;
  ball(p, STEEL, 0, 0, 0, .1, .1, .12);
  for (const s of [-1, 1]) {
    box(p, WOOD, 0, s * .38, 0, .13, .72, .05, .02).rotation.y = s * .55;
    box(p, '#b9773f', 0, s * .95, 0, .24, .74, .045, .02).rotation.y = s * .34;
    box(p, '#d8b374', 0, s * 1.27, 0, .22, .1, .05, .02).rotation.y = s * .3;
  }
});
export const flyer = ({ detail = 0, pilot = true, props = true } = {}) => once('flyer' + detail + pilot + props, () => {
  const L = [], fine = detail === 0, top = 2.42, low = .55, xs = [-5.95, -4.25, -2.55, -.88, .88, 2.55, 4.25, 5.95];
  for (const y of [low, top]) L.push([sail(12.3, 1.98, .1).translate(0, y, 0), null]);
  for (const y of [.98, 1.7]) L.push([sail(3.7, .78, .045, .04).translate(0, y, 3.05), null]);
  for (const x of [-.4, .4]) L.push([sail(1.75, .62, 0, .035).rotateZ(Math.PI / 2).translate(x, 1.5, -3.05), null]);
  L.push([bake((g, { box, rod, curve, disc, ball }) => {
    for (const y of [low, top]) {
      rod(g, WOOD, [-6.15, y + .02, .97], [6.15, y + .02, .97], .055);
      rod(g, WOOD, [-6.15, y + .06, -.42], [6.15, y + .06, -.42], .045);
      if (fine) for (let i = 0; i < 31; i++) {
        L.push([sail(.045, 1.94, .1, .075, 2, RIB).translate((i - 15) * .4, y, 0), null]);
      }
    }
    for (const x of xs) for (const z of [.85, -.42]) rod(g, WOOD, [x, low, z], [x, top, z], .045);
    if (fine) for (let i = 0; i < xs.length - 1; i++) for (const z of [.85, -.42]) {
      rod(g, STEEL, [xs[i], low + .08, z], [xs[i+1], top - .04, z], .012);
      rod(g, STEEL, [xs[i], top - .04, z], [xs[i+1], low + .08, z], .012);
    }
    for (const s of [-1, 1]) {
      // glijders die vooraan omhoog krullen en het hoogteroer dragen
      curve(g, WOOD, [[s*.72, .1, -1.35], [s*.72, .08, .6], [s*.72, .1, 1.9], [s*.72, .34, 2.75], [s*.72, .98, 3.2]], .055);
      for (const z of [-.42, .85]) rod(g, WOOD, [s*.72, .08, z], [s*.72, low, z], .045);
      rod(g, WOOD, [s*.72, .1, 1.7], [s*.72, 1.7, 3.0], .035);
      rod(g, WOOD, [s*.72, low, .95], [s*.72, 1.0, 3.0], .035);
      rod(g, WOOD, [s*.72, .98, 3.05], [s*.72, 1.7, 3.05], .035);
      // staartbomen
      rod(g, WOOD, [s*.4, low + .05, -.9], [s*.4, .9, -3.0], .035);
      rod(g, WOOD, [s*.4, top, -.9], [s*.4, 2.1, -3.0], .035);
      rod(g, WOOD, [s*.4, .62, -2.85], [s*.4, 2.38, -2.85], .03);
      if (fine) rod(g, STEEL, [s*.4, low + .05, -.9], [s*.4, 2.1, -3.0], .011);
      // schroefas met schuine steunen
      rod(g, STEEL, [s*1.62, 1.5, -.3], [s*1.62, 1.5, -1.28], .04);
      for (const y of [low, top]) rod(g, WOOD, [s*1.62, 1.5, -.55], [s*1.62, y, -.42], .035);
      if (fine) curve(g, STEEL, [[.36, .92, -.32], [s*1.62, 1.6, -.42]], .018);
    }
    // motorblok, tank en radiateur rechts van de piloot
    box(g, '#6e7482', .42, .86, -.02, .42, .4, .74, .05);
    for (let i = 0; i < 4; i++) shine(disc(g, '#b5bac4', .42, 1.09, .22 - i * .165, .06, .1, .06, 12), .4);
    box(g, '#c58c49', .82, 1.35, .72, .1, 1.35, .07, .02);
    shine(disc(g, '#c9a05a', .5, 2.05, .82, .11, .42, .11, 16), .4).rotation.z = Math.PI / 2;
    box(g, WOOD, -.32, .72, .1, .62, .07, .8, .02);
  })]);
  if (pilot) L.push([person('prone', { coat:'#3d4458', legs:'#5a4a3c', shoe:'#241d1c', shirt:'#f3ead6', cap:'#6b5237' }).clone()
    .applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(-.36, .86, -1.0), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - .1, 0, 0)), new THREE.Vector3(1.72, 1.72, 1.72))), null]);
  if (props) for (const s of [-1, 1]) L.push([blade(s * .7).clone().translate(s * 1.62, 1.5, -1.24), null]);
  return join(L);
});
// Met draaiende schroeven, voor wie er één van dichtbij ziet.
export function makeFlyer() {
  const g = new THREE.Group(), mat = matte(), body = new THREE.Mesh(flyer({ props:false }), mat), turn = once('blade', () => blade(0));
  const blades = [-1, 1].map(s => { const m = new THREE.Mesh(turn, mat); m.position.set(s * 1.62, 1.5, -1.24); body.add(m); return m; });
  g.add(body);
  return { g, body, spin:a => blades.forEach((m, i) => { m.rotation.z = (i ? a : -a) + .7; }) };
}

/* ---------- papieren vliegtuigje: neus naar +z, 2 lang ---------- */
export const paper = () => once('paper', () => {
  const list = [];
  // Elk vel krijgt een onderkant in de schaduwkleur, zodat het papier echt dun en dicht is.
  const sheet = (points, tris, up, under) => {
    const g = new THREE.BufferGeometry(), pos = [], down = [];
    for (const t of tris) { for (const i of t) pos.push(...points[i]); for (const i of [t[0], t[2], t[1]]) down.push(...points[i]); }
    for (const [p, c] of [[pos, up], [down, under]]) {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(p.map((v, k) => k % 3 === 1 && p === down ? v - .006 : v), 3));
      q.computeVertexNormals();
      list.push([q, c, { gloss:.12 }]);
    }
    return g;
  };
  const N = [0, .02, 1.12];
  for (const s of [-1, 1]) {
    const flip = t => s > 0 ? t : t.map(([a, b, c]) => [a, c, b]);
    const hinge = [s*.055, .06, -.92], tip = [s*.8, .2, -.92], bend = [s*.44, .135, -.92], K = [0, -.34, -.86], k = [0, -.1, .86];
    sheet([N, hinge, bend, tip, [s*.4, .125, .02]], flip([[0, 2, 1], [0, 3, 2]]), '#fbfcff', '#c3d1ee');
    // de omgevouwen flap die op de vleugel ligt, met een scherpe vouwrand
    sheet([[s*.02, .034, 1.06], [s*.06, .076, -.3], [s*.4, .147, -.3], [s*.012, .036, .9]], flip([[0, 2, 1]]), '#eef3ff', '#b9c8e8');
    sheet([[s*.06, .0762, -.3], [s*.4, .1472, -.3], [s*.39, .144, -.325], [s*.06, .0742, -.325]], flip([[0, 1, 2], [0, 2, 3]]), '#9fb3da', '#9fb3da');
    // kiel: twee vellen tegen elkaar
    sheet([N, K, hinge, k], flip([[0, 2, 1]]).map(t => t), s > 0 ? '#dbe5fa' : '#c4d3f2', '#dbe5fa');
    sheet([[0, -.34, -.86], [s*.035, -.14, -.9], hinge], flip([[0, 2, 1]]), '#b3c4e8', '#cbd8f3');
  }
  return join(list);
});

/* ---------- Saturn V, hoogte 1 ----------
   Verhoudingen in meters (110,6 hoog, 10,1 breed) en daarna verkleind. */
export const saturn = () => once('saturn', () => {
  const m = 1 / 110.6, W = '#f4f5f7', B = '#1a1c28', S = '#b8bfca', L = [], G = .42;
  const drum = (r0, r1, y0, y1, c, n = 48, gloss = G) => L.push([new THREE.CylinderGeometry(r1, r0, y1 - y0, n, 1, true).translate(0, (y0 + y1) / 2, 0), c, { gloss }]);
  const ring = (r, y, t, c = S) => L.push([new THREE.TorusGeometry(r, t, 6, 48).rotateX(Math.PI / 2).translate(0, y, 0), c, { gloss:.3 }]);
  const lid = (r, y, c) => L.push([new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2).translate(0, y, 0), c]);
  // vlak: een stuk van de huid in een andere kleur (a en w in kwarten)
  const patch = (r, y0, y1, a, w, c, r1 = r) => L.push([new THREE.CylinderGeometry(r1 + .05, r + .05, y1 - y0, w * 12, 1, true, a * Math.PI / 2, w * Math.PI / 2).translate(0, (y0 + y1) / 2, 0), c, { gloss:.3 }]);
  // ribbels: golfplaat van de tussenstukken
  const ribs = (r, y0, y1, c, r1 = r, n = 72) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, q = (r + r1) / 2 + .045; L.push([place(new THREE.BoxGeometry(.14, y1 - y0, .12), Math.sin(a) * q, (y0 + y1) / 2, Math.cos(a) * q, 1, 1, 1, [0, a, 0]), Array.isArray(c) ? c[Math.floor(i / n * 4 + .001) % 2] : c]); } };
  const R = 5.05;
  drum(R, R, 3.2, 42, W); lid(R, 42, S);
  L.push([new THREE.CircleGeometry(R, 40).rotateX(Math.PI / 2).translate(0, 3.2, 0), '#3a3e4c']);
  for (const a of [0, 2]) { patch(R, 5.2, 13.5, a, 1, B); patch(R, 19.4, 25.6, a + 1, 1, B); patch(R, 35.4, 41.6, a, 1, B); }
  ribs(R, 19.4, 25.6, [W, B]); ribs(R, 36, 41.4, [B, W]);
  for (const y of [4.2, 13.6, 19.2, 25.8, 35.2, 41.9]) ring(R + .02, y, .13);
  // vinnen en motorkappen
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4, x = Math.sin(a), z = Math.cos(a);
    L.push([place(new THREE.CylinderGeometry(.25, 1.75, 8, 18), x * 4.55, 6.2, z * 4.55), i % 2 ? W : B, { gloss:G }]);
    const f = new THREE.Shape([[0, 0], [3.6, -.9], [3.6, 1.4], [0, 5.4]].map(p => new THREE.Vector2(...p)));
    L.push([place(new THREE.ExtrudeGeometry(f, { depth:.34, bevelEnabled:true, bevelSize:.06, bevelThickness:.06, bevelSegments:1 }).translate(0, 0, -.17).rotateY(-Math.PI / 2), x * 5.6, 3.6, z * 5.6, 1, 1, 1, [0, a, 0]), W, { gloss:G }]);
  }
  // vijf straalpijpen
  const bell = [[.55, 3.4], [.62, 2.9], [.98, 2.2], [1.38, 1.3], [1.72, .25], [1.78, 0], [1.6, .02], [1.2, 1.3], [.5, 2.6]].map(p => new THREE.Vector2(...p));
  for (const [x, z] of [[0, 0], [2.45, 2.45], [-2.45, 2.45], [2.45, -2.45], [-2.45, -2.45]]) L.push([new THREE.LatheGeometry(bell, 22).translate(x, 0, z), '#5b5a63', { gloss:.55 }], [new THREE.TorusGeometry(1.3, .09, 6, 22).rotateX(Math.PI / 2).translate(x, 1.45, z), '#8d8b93', { gloss:.5 }]);
  // tweede trap
  drum(R, R, 42, 67, W); ribs(R, 42.6, 46.6, W); ring(R + .02, 47, .12); drum(R + .05, R + .05, 47.4, 48.6, B); ribs(R, 62.6, 65.6, W); ring(R + .02, 66.8, .12);
  // taps tussenstuk en derde trap
  const r3 = 3.32;
  drum(R, r3, 67, 73.4, W); for (const a of [0, 2]) patch(between([[67, R], [73.4, r3]], 67.5), 67.5, 72.9, a, 1, B, between([[67, R], [73.4, r3]], 72.9)); ring(r3, 73.5, .1);
  drum(r3, r3, 73.4, 85.4, W); patch(r3, 74, 76.4, 0, 1, B); patch(r3, 74, 76.4, 2, 1, B); ribs(r3, 83.2, 85.2, W, r3, 48);
  drum(r3 + .02, r3 + .02, 85.4, 86.5, '#23252f'); ring(r3, 86.6, .07);
  // maanlander-kap, servicemodule, capsule
  const r4 = 1.98;
  drum(r3, r4, 86.6, 95.1, W); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; L.push([place(new THREE.BoxGeometry(.07, 8.55, .07), Math.sin(a) * 2.68, 90.85, Math.cos(a) * 2.68, 1, 1, 1, [-.156 * Math.cos(a), 0, .156 * Math.sin(a)]), S]); }
  drum(r4, r4, 95.1, 99, '#cfd4dc', 36, .6); ring(r4, 95.1, .07, B); ring(r4, 99, .06, B);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .4; L.push([place(new THREE.BoxGeometry(.5, .5, .22), Math.sin(a) * 2.03, 97.6, Math.cos(a) * 2.03, 1, 1, 1, [0, a, 0]), '#8b92a1']); }
  drum(r4, .32, 99, 102.3, W, 36); 
  // vluchttorentje: open vakwerk met de rode raket erboven
  for (let i = 0; i < 4; i++) {
    const p = (q, r) => { const a = q * Math.PI / 2 + Math.PI / 4; return [Math.sin(a) * r, 0, Math.cos(a) * r]; };
    for (let s = 0; s < 3; s++) {
      const [y0, y1] = [101.4 + s * 1.05, 102.45 + s * 1.05], [a, b] = [.62 - s * .09, .53 - s * .09], A = p(i, a), Bb = p(i, b), C = p(i + 1, b);
      L.push([wire([[A[0], y0, A[2]], [Bb[0], y1, Bb[2]]], .055, 5, 1), '#d23b32'], [wire([[A[0], y0, A[2]], [C[0], y1, C[2]]], .035, 4, 1), '#d23b32']);
    }
  }
  drum(.62, .42, 104.4, 105.1, '#d23b32', 20); drum(.36, .36, 105.1, 109.2, W, 20); drum(.37, .37, 107.3, 107.9, '#d23b32', 20); drum(.36, .02, 109.2, 110.6, '#d23b32', 20);
  // USA in rode letters, van boven naar beneden
  const strokes = { U:[[-.5, 0, .2, 1], [.5, 0, .2, 1], [0, -.45, 1.1, .2]], S:[[0, .45, 1.1, .2], [0, 0, 1.1, .2], [0, -.45, 1.1, .2], [-.5, .23, .2, .5], [.5, -.23, .2, .5]], A:[[-.5, -.05, .2, 1], [.5, -.05, .2, 1], [0, .45, 1, .2], [0, -.05, 1, .18]] };
  for (const turn of [Math.PI / 4 + .0, Math.PI * 1.25]) [...'USA'].forEach((ch, i) => {
    for (const [x, y, w, h] of strokes[ch]) {
      const a = turn + x * 1.15 / R;
      L.push([place(new THREE.BoxGeometry(w * 1.15, h * 1.9, .1), Math.sin(a) * (R + .06), 33.2 - i * 2.75 + y * 1.9, Math.cos(a) * (R + .06), 1, 1, 1, [0, a, 0]), '#cf3a31']);
    }
  });
  const g = join(L).scale(m, m, m), P = g.attributes.position, K = g.attributes.color;
  // zachte schaduw: donkerder bij de motoren en onder de randen
  for (let i = 0; i < P.count; i++) { const y = P.getY(i) / m, k = y < 9 ? .72 + .28 * y / 9 : 1; K.setXYZ(i, K.getX(i) * k, K.getY(i) * k, K.getZ(i) * k); }
  return g;
});

/* ---------- videocamera op een statief, ongeveer 1,75 hoog; de lens kijkt naar +z ---------- */
export const camcorder = () => once('camcorder', () => bake((g, { group, box, disc, ball, rod, curve, ring }) => {
  const ink = '#23263a', soft = '#3a3f58', metal = '#9aa3b5', top = group(g, 0, 1.36, 0);
  shine(box(top, ink, 0, 0, 0, .3, .32, .66, .07), .35);
  shine(box(top, soft, .0, .165, -.02, .2, .06, .5, .025), .3);
  box(top, '#c9ced9', .156, .03, .03, .012, .2, .46, .005);
  for (let i = 0; i < 5; i++) box(top, ink, .164, .09 - i * .028, .16, .006, .012, .14);
  const barrel = (color, z, r, h, r2 = r, gloss = .3) => { const d = shine(disc(top, color, 0, .01, z, r, h, r2, 32), gloss); d.rotation.x = Math.PI / 2; return d; };
  barrel(soft, .37, .135, .1); barrel(ink, .46, .125, .12, .14); barrel(metal, .515, .142, .02, .142, .7); barrel(ink, .57, .14, .1, .16); barrel('#0b0d18', .622, .145, .004, .145);
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2; box(top, '#4a506c', Math.sin(a) * .134, .01 + Math.cos(a) * .134, .455, .012, .012, .075).rotation.z = -a; }
  shine(ball(top, '#2b6fc4', 0, .01, .6, .115, .115, .035), 1);
  shine(ball(top, '#9ad8ff', -.04, .05, .628, .03, .03, .008), 1);
  // microfoon en zoeker
  shine(disc(top, soft, 0, .23, .24, .045, .24, .045, 18), .1).rotation.x = Math.PI / 2;
  box(top, ink, 0, .19, .24, .03, .05, .05);
  box(top, ink, 0, .17, -.33, .13, .12, .2, .035).rotation.x = -.18;
  ball(top, '#12141f', 0, .19, -.435, .06, .055, .035);
  // uitgeklapt schermpje, dat naar achteren kijkt
  const screen = group(top, -.17, .02, -.02);
  screen.rotation.y = -.12;
  shine(box(screen, ink, -.23, 0, 0, .44, .31, .035, .015), .4);
  box(screen, '#7cc7f0', -.23, .03, -.021, .38, .19, .004);
  box(screen, '#63b06c', -.23, -.087, -.021, .38, .055, .004);
  ball(screen, '#7f8aa6', -.24, -.02, -.024, .075, .05, .004); ball(screen, '#7f8aa6', -.165, .008, -.025, .038, .036, .004);
  for (const x of [-.285, -.2]) box(screen, '#7f8aa6', x, -.07, -.024, .024, .055, .004);
  curve(screen, '#7f8aa6', [[-.14, .0, -.026], [-.115, -.03, -.026], [-.12, -.06, -.026]], .008);
  shine(ball(screen, '#ff4438', -.39, .1, -.025, .013, .013, .006), .8);
  shine(ball(top, '#ff4438', .09, .1, .325, .02, .02, .012), .9);
  // polsband
  curve(top, '#5a607c', [[.15, .1, .2], [.24, .06, .1], [.255, .0, -.05], [.22, -.03, -.17], [.15, -.02, -.22]], .02);
  // statiefkop, greep en poten
  shine(box(g, metal, 0, 1.16, 0, .2, .05, .26, .02), .5);
  shine(disc(g, ink, 0, 1.09, 0, .085, .1, .07, 24), .3);
  rod(g, metal, [0, 1.1, -.05], [.2, .92, -.52], .016);
  rod(g, ink, [.13, .985, -.36], [.21, .91, -.55], .026);
  disc(g, soft, 0, .99, 0, .06, .16, .075, 20);
  rod(g, metal, [0, .98, 0], [0, .62, 0], .03);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3 + Math.PI / 3, at = (r, y) => [Math.sin(a) * r, y, Math.cos(a) * r];
    box(g, ink, ...at(.075, .98), .06, .09, .06, .015).rotation.y = a;
    shine(rod(g, soft, at(.08, .96), at(.27, .5), .031), .3);
    rod(g, ink, at(.255, .535), at(.29, .45), .038);
    shine(rod(g, metal, at(.27, .5), at(.46, .04), .021), .6);
    ball(g, ink, ...at(.468, .025), .042, .028, .042);
    rod(g, metal, at(.0, .66), at(.215, .62), .01);
  }
}));
