/* Manhattan bij nacht, van 50th Street naar het zuiden gezien. 1 eenheid = 50 meter, de Empire State Building staat op 0,0.
   -x is oost, -z is zuid. De straten liggen op hun echte afstand; de huizen zijn verzonnen, alleen het verre eiland Downtown lijkt. */
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { join } from '../clay.js';
import { bake } from '../craft.js';
import { paint } from './downpour.js';

// Hart van elke avenue, van oost naar west, en het hart van de eerste dwarsstraat (34th Street).
const AVENUES = [-27.6, -23.6, -19.2, -14.6, -11.4, -8.2, -5, -1.78, 4.42, 10.6, 16.8, 23, 29.2, 35.4], WIDE = .56, ROW = 1.62, STREET = .4, FIRST = .81;
const EAST = -28.4, WEST = 37.4, SOUTH = -112;
export const EYE = [-5.7, 26]; // zo staat de camera ongeveer; huizen ervoor blijven laag

/* ---------- huizen ---------- */
const skin = u => paint(u,
  `attribute vec3 at, size; attribute vec4 kind; varying vec2 q; varying vec3 n, p, s; varying vec4 k; varying vec2 roof;
    void main(){ n = normal; vec3 o = position * size; p = at + o; float w = abs(n.x) > .5 ? size.z : size.x, cols = max(2., floor(w / (.048 + .022 * fract(kind.x * 7.)))); float u = abs(n.x) > .5 ? position.z : position.x;
      q = vec2((u + .5) * cols, o.y / .066); s = vec3(cols, size.y, at.y); k = kind; roof = (.5 - abs(position.xz)) * size.xz; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }`,
  `varying vec2 q; varying vec3 n, p, s; varying vec4 k; varying vec2 roof;
    float band(float f, float a, float b, float w){ return clamp((f - a) / w + .5, 0., 1.) * clamp((b - f) / w + .5, 0., 1.); }
    void main(){ float seed = k.x * 91.; vec3 c;
      vec3 stone = mix(mix(vec3(.30, .20, .17), vec3(.42, .40, .42), fract(seed * 3.1)), vec3(.24, .30, .42), step(.82, k.z)), sky = vec3(.020, .029, .100);
      if (n.y > .5) { // nat dak met een opstaande rand en plassen die de lucht spiegelen
        float e = min(roof.x, roof.y), w = fwidth(e) + .004, wet = smoothstep(.42, .62, n2(p.xz * 7. + seed)); vec3 v = normalize(cameraPosition - p);
        c = stone * .34 * (sky * 1.5 + flash(p, n)) * (.75 + .5 * n2(p.xz * 31.)); c += (sky * .9 + vec3(.05, .035, .05) + flash(p, n) * .55) * wet * .5 * pow(1. - max(0., v.y), 2.);
        c += stone * (sky * 2.2 + flash(p, n) * 1.2 + vec3(.05, .032, .02)) * smoothstep(.030 + w, .030 - w, e) * .8;
      } else {
        vec2 id = floor(q), f = q - id, w = fwidth(q) + 1e-4; float seen = 1. - smoothstep(.5, 1.25, max(w.x, w.y)), side = seed + n.x * 3. + n.z * 7.;
        float floorOn = h2(vec2(id.y + 3., side)), fill = mix(k.y * (.35 + 1.3 * floorOn * floorOn), 1., surge), a = h2(id + side), b = h2(id * 1.7 + side + 5.), on = smoothstep(a - .02, a + .02, fill);
        vec3 warm = mix(vec3(1., .50, .17), vec3(1., .80, .52), b); warm = mix(warm, vec3(.72, .86, 1.), step(.9, h1(side + id.y))); float strong = .12 + 1.9 * b * b * b;
        float open = band(f.x, .2, .8, w.x) * band(f.y, .24, .80, w.y) * step(.6, id.y);
        c = stone * (sky + flash(p, n) + vec3(.40, .19, .07) * exp(-p.y / .30) * .6) * (.8 + .3 * band(f.x, .1, .9, w.x)); c = mix(c, c * .35, open * seen * .8);
        c += mix(vec3(1., .62, .30) * fill * .16, warm * strong * on * open, seen) * (1. + 1.4 * surge);
        c += mix(vec3(1., .72, .42), vec3(.55, .78, 1.), step(.6, fract(seed * 5.3))) * k.w * (.05 + .55 * exp(-(p.y - s.z) * 5.)) * (1. - .7 * open * seen); // enkele torens zijn van onderen verlicht
      }
      gl_FragColor = vec4(haze(c, p), 1.);
    }`);

function plan() {
  const list = [], tanks = [], units = [], lamps = [];
  const put = (x, z, y, w, h, d, seed, lit, tone, crown = 0) => list.push([x, y, z, w, h, d, seed, lit, tone, crown]);
  // Hoe hoog mag het hier? Niets staat voor de toren of voor de verlichte avenue.
  const free = (x, z) => {
    const D = EYE[1] - z; if (z < -.4) return 9;
    const off = Math.abs((x - EYE[0]) / D - (0 - EYE[0]) / EYE[1]) * D, a = off < 1.9 + D * .035 ? .205 : Math.max(.03, .205 - (off - 1.9 - D * .035) * .035);
    return Math.max(.16, Math.min(4.75 - D * a, z > 5 ? 2.2 - (z - 5) * .07 : 9)); // vooraan laag, ook als de camera verder weg staat
  };
  function house(x, z, w, d, seed) {
    const r = rnd(seed), q = rnd(seed + .37), south = -z, zone = south < 2 ? 1.55 : south < 20 ? 1.05 : south < 74 ? .5 : 1.35;
    let h = zone * (.42 + .75 * r) + (q > .86 ? zone * 1.9 * rnd(seed + .71) : 0); if (Math.abs(x) > 16) h *= .72;
    if (south > 80 && Math.abs(x + 2) < 13) h = .9 + 2.2 * r * r + (q > .82 ? 3.6 * (1 - Math.abs(x + 2) / 16) * (.5 + r * .5) : 0);
    const max = free(x, z); if (h > max) h = max * (.72 + .28 * q);
    const lit = .04 + .27 * rnd(seed + .13) ** 1.8, tone = rnd(seed + .59), crown = h > 2 && r > .85 && z < 5 ? 1 : 0;
    let top = h, tw = w, td = d;
    if (h > .95 && Math.min(w, d) > .34) { // terugspringende bovenbouw, zoals het hoort in New York
      const steps = h > 1.9 ? 2 : 1; top = h * (.5 + .16 * q); put(x, z, 0, w, top, d, seed, lit, tone);
      for (let i = 1; i <= steps; i++) { tw *= .8 - .08 * r; td *= .82; const up = i === steps ? h : top + (h - top) * .6; put(x, z, top, tw, up - top, td, seed + i * .01, lit, tone, i === steps ? crown : 0); top = up; }
    } else put(x, z, 0, w, h, d, seed, lit, tone, crown);
    const near = z > -34;
    if (near && Math.min(tw, td) > .2) {
      if (q < .5) units.push([x + (r - .5) * tw * .4, top, z + (q - .25) * td * .5, tw * .34, .05 + .05 * r, td * .3]);
      if (r > .66 && top > .3 && top < 3) tanks.push([x + (q > .5 ? -.24 : .24) * tw, top, z + (r > .7 ? .22 : -.2) * td, .85 + .5 * q]);
    }
    if (h > 2.6 && q > .5 && z > -40) lamps.push([x, h + .05, z]);
  }
  // Elke rij huizen ligt tussen twee dwarsstraten. Rij 0 is die van de toren, om z = 0.
  for (let row = 15; row * ROW > SOUTH; row--) {
    const z = row * ROW;
    for (let i = 0; i < AVENUES.length; i++) {
      const from = AVENUES[i] + WIDE / 2, to = i + 1 < AVENUES.length ? AVENUES[i + 1] - WIDE / 2 : WEST - .3;
      const narrow = clamp((-z - 62) / 46), left = EAST + 17 * narrow, right = WEST - 27 * narrow; if (from < left || to > right) continue;
      const depth = ROW - STREET, coarse = z < -34 ? 1.7 : 1;
      for (const half of [0, 1]) for (let x = from + .04, n = 0; x < to - .12; n++) {
        const seed = i * 71.3 + row * 13.7 + n * 3.1 + half * 41, w = Math.min(to - .04 - x, (.3 + .5 * rnd(seed + .9)) * coarse), cx = x + w / 2; x += w + .012;
        const cz = z + (half - .5) * depth * .5; if (w < .1) continue;
        if (row === 0 && cx > -1.6 && cx < 1.46) continue; // hier staat de toren
        house(cx, cz, w, depth / 2 - .015, seed);
      }
    }
  }
  // Overkant van beide rivieren: lage lichtjes tot aan de horizon.
  for (let i = 0; i < 1500; i++) { const east = i % 5 < 3, x = east ? -44 - 70 * rnd(i) ** 1.5 : 66 + 60 * rnd(i) ** 1.5, z = 16 - 150 * rnd(i + .3); put(x, z, 0, .8 + 1.4 * rnd(i + .5), .2 + .5 * rnd(i + .7) + (rnd(i + .2) > .96 ? 2 : 0), .8, i * .37, .22, rnd(i)); }
  return { list, tanks, units, lamps };
}
const box = () => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0); g.index.array.copyWithin(18, 24); g.setIndex([...g.index.array].slice(0, 30)); return g; }; // zonder onderkant

/* ---------- straten en rivieren ----------
   Nat asfalt: elke koplamp trekt een lange veeg naar je toe. */
const asphalt = u => paint(u,
  'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.); }',
  `varying vec3 p; const float A[14] = float[14](${AVENUES.map(v => v.toFixed(2)).join(',')});
    // Lichten op één rijstrook; z loopt met de rijrichting mee. Geeft de lamp zelf en de veeg op het natte wegdek.
    vec2 cars(float z, float x, float seed, float gap, float back){ vec2 r = vec2(0.); for (int i = 0; i < 2; i++) { float at = z / gap, id = floor(at) - float(i) * back, off = (at - id - .3 - .4 * h2(vec2(id, seed))) * gap * back, on = step(.34, h2(vec2(id + 7., seed)));
        float pair = exp(-pow((abs(x) - .30) / .17, 2.)); r.x += on * pair * exp(-off * off / .0016); r.y += on * exp(-x * x * 2.2) * step(0., off) * exp(-off / .34); } return r; }
    void main(){ vec3 v = normalize(cameraPosition - p); float wet = n2(p.xz * vec2(34., 2.6)) * .65 + n2(p.xz * vec2(70., 11.)) * .35, F = pow(1. - max(0., v.y), 3.); vec3 c;
      float narrow = clamp((-p.z - 62.) / 46., 0., 1.), l = ${EAST.toFixed(1)} + 17. * narrow, r = ${WEST.toFixed(1)} - 27. * narrow;
      if (p.x < l || p.x > r || p.z < ${SOUTH.toFixed(1)}) { // water met strepen licht van de overkant
        float w = n2(p.xz * vec2(1.6, .5) + vec2(t * .15, 0.)); c = veil(vec3(v.x, .10, v.z) * vec3(-1., 1., -1.)) * (.5 + .4 * w);
        c += vec3(1., .62, .32) * smoothstep(.66, .95, n2(vec2((p.x - cameraPosition.x) / (abs(p.z - cameraPosition.z) + 9.) * 90., 4.))) * .05 * w;
      } else {
        float near = 1e3, ax = 0., id = 0.; for (int i = 0; i < 14; i++) { float d = abs(p.x - A[i]); if (d < near) { near = d; ax = A[i]; id = float(i); } }
        float x = (p.x - ax) / ${(WIDE / 2).toFixed(2)}, on = step(abs(x), 1.); c = vec3(.012, .015, .036) + (vec3(.030, .036, .10) + flash(p, vec3(0, 1, 0)) * .30) * F * (.5 + wet);
        if (on > .5) {
          float road = smoothstep(.98, .80, abs(x)); c += vec3(1., .47, .16) * (.025 + .42 * wet * wet) * (.35 + 1.1 * n2(vec2(sign(x) * 5. + id * 9., p.z * 2.6))) * (.18 + .82 * x * x); // etalages en lantaarns
          float lane = floor((x * .5 + .5) * 4.), inside = fract((x * .5 + .5) * 4.) * 2. - 1., way = mod(id, 2.) < .5 ? -1. : 1.; float go = p.z - way * t * (.55 + .2 * h1(lane + id)); vec2 q = cars(go, inside, lane + id * 7., .74, 1.);
          vec3 lampje = way > 0. ? vec3(1., .93, .80) : vec3(1., .10, .06); c += lampje * (q.x * 3.2 + q.y * (.10 + .75 * wet)) * road; }
        else { float z = abs(fract(p.z / ${ROW} + .5) - .5) ; c += vec3(1., .54, .24) * (.05 + .16 * wet) * step(.36, z) + vec3(1., .8, .6) * step(.42, z) * step(.80, h2(floor(vec2(p.x * 6. - t * .5, p.z * 9.)))) * .5; }
        c += vec3(.7, .8, 1.) * light * .10 * wet * exp(-length(p.xz) / 7.);
      }
      gl_FragColor = vec4(haze(c, p), 1.);
    }`);

/* ---------- op de daken ---------- */
export const plain = (u, instanced = true) => paint(u,
  `attribute vec3 color; varying vec3 n, p, c; void main(){ ${instanced ? 'mat4 m = modelMatrix * instanceMatrix;' : 'mat4 m = modelMatrix;'} vec4 w = m * vec4(position, 1.); p = w.xyz; n = normalize(mat3(m) * normal); c = color; gl_Position = projectionMatrix * viewMatrix * w; }`,
  `varying vec3 n, p, c; void main(){ vec3 N = normalize(n), v = normalize(cameraPosition - p); float rim = pow(1. - max(0., dot(N, v)), 3.);
      vec3 q = c * (vec3(.060, .075, .19) * (.8 + .5 * N.y) + vec3(.20, .10, .05) * max(0., .4 - N.y * .5) + flash(p, N) * 1.2) + (vec3(.05, .06, .15) + flash(p, reflect(-v, N)) * .5) * rim;
      gl_FragColor = vec4(haze(q, p), 1.); }`);
// Houten watertoren op stalen poten.
const tank = () => bake((g, { disc, rod, lathe }) => {
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { rod(g, '#5a6076', [x * .034, 0, z * .034], [x * .030, .075, z * .030], .0045); rod(g, '#5a6076', [x * .033, .01, z * .033], [-z * .031, .07, x * .031], .0022); }
  disc(g, '#4a4f64', 0, .078, 0, .052, .007, .052, 16); disc(g, '#9a6b4c', 0, .124, 0, .049, .086, .046, 18);
  for (const y of [.098, .122, .146]) disc(g, '#3f3338', 0, y, 0, .0502, .004, .0495, 18);
  lathe(g, '#6d5a5e', [[.056, .166], [.03, .188], [.004, .204], [0, .205]], 18); rod(g, '#5a6076', [.05, 0, 0], [.05, .17, 0], .003);
});
// Dezelfde toren voor verder weg: daar is hij hoogstens twintig beeldpunten hoog, dus blijven alleen poten, vat en kap over.
const farTank = sides => {
  const tube = (r0, r1, h, x, y, z, n, open = true) => new THREE.CylinderGeometry(r1, r0, h, n, 1, open).translate(x, y, z), list = [];
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) list.push([tube(.0052, .0052, .075, x * .032, .0375, z * .032, 3), '#5a6076']);
  if (sides > 6) list.push([tube(.052, .052, .007, 0, .078, 0, sides, false), '#4a4f64']);
  list.push([tube(.049, .046, .086, 0, .124, 0, sides), '#8f6449'], [tube(.056, .001, .038, 0, .185, 0, sides), '#6d5a5e']);
  return join(list);
};

/* ---------- Downtown ----------
   De hoogste toren aan de horizon: acht driehoeken tussen een vierkante voet en een gedraaid vierkant dak. */
function spireShape() {
  const a = [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]], b = [[0, -.5], [.5, 0], [0, .5], [-.5, 0]], pos = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; pos.push(a[i][0], 0, a[i][1], b[i][0], 1, b[i][1], a[j][0], 0, a[j][1], b[i][0], 1, b[i][1], b[j][0], 1, b[j][1], a[j][0], 0, a[j][1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

let made;
export function city(parent, u) {
  made ??= { ...plan(), box:box(), tank:tank(), spire:spireShape() };
  const { list, tanks, units, lamps } = made, still = m => { m.frustumCulled = false; parent.add(m); return m; };
  const blocks = (shape, rows) => { const g = new THREE.InstancedBufferGeometry().copy(shape); g.instanceCount = rows.length;
    for (const [name, from, n] of [['at', 0, 3], ['size', 3, 3], ['kind', 6, 4]]) { const a = new Float32Array(rows.length * n); rows.forEach((r, i) => { for (let k = 0; k < n; k++) a[i * n + k] = r[from + k]; }); g.setAttribute(name, new THREE.InstancedBufferAttribute(a, n)); } return g; };
  const material = skin(u);
  still(new THREE.Mesh(blocks(made.box, list.sort((a, b) => b[2] - a[2])), material)); // van voor naar achter
  still(new THREE.Mesh(blocks(made.spire, [[1.5, 0, -101, 1.5, 8.35, 1.5, .3, .5, .9, 1]]), material));
  still(new THREE.Mesh(new THREE.PlaneGeometry(420, 260).rotateX(-Math.PI / 2).translate(0, 0, -90), asphalt(u)));
  const stuff = plain(u), o = new THREE.Object3D(), many = (g, rows, pose) => { const m = still(new THREE.InstancedMesh(g, stuff, rows.length)); rows.forEach((r, i) => { o.rotation.set(0, 0, 0); pose(r, i); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); return m; };
  const away = ([x, , z]) => Math.hypot(x - EYE[0], z - EYE[1]), turned = tanks.map((q, i) => [...q, i]);
  for (const [g, from, to] of [[made.tank, 0, 13], [made.mid ??= farTank(10), 13, 28], [made.low ??= farTank(6), 28, 1e9]])
    many(g, turned.filter(q => away(q) >= from && away(q) < to), ([x, y, z, s, i]) => { o.position.set(x, y, z); o.scale.setScalar(s * .95); o.rotation.y = i; });
  many(made.unit ??= bake((g, k) => k.box(g, '#6a7088', 0, .5, 0, 1, 1, 1)), units, ([x, y, z, w, h, d]) => { o.position.set(x, y, z); o.scale.set(w, h, d); });
  // Rode waarschuwingslampen op de hoogste daken.
  const p = new THREE.BufferGeometry(); p.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flat(), 3));
  const dots = still(new THREE.Points(p, paint(u, 'varying float D; void main(){ vec4 m = modelViewMatrix * vec4(position, 1.); D = -m.z; gl_PointSize = clamp(95. / D, 1.5, 6.); gl_Position = projectionMatrix * m; }',
    'varying float D; void main(){ float k = max(0., 1. - length(gl_PointCoord - .5) * 2.); gl_FragColor = vec4(vec3(1., .05, .03) * k * k * 1.1 * exp(-D / 60.), 1.); }', { transparent:true, depthWrite:false, blending:THREE.AdditiveBlending })));
  dots.renderOrder = 4;
}
