// Een Afrikaanse olifant: huid met kreukels, gevouwen oren, slagtanden en een slurf van elke lengte. Voorkant naar +z, voeten op y = 0.
import * as THREE from 'three';
import { Clay, join, orb, wire, mirror, noise } from './clay.js';
import { matte } from './studio.js';
import { slow } from './slow.js';

const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const GREY = '#8d847d', DARK = '#6d6560', DUST = '#b3936f', PINK = '#b48d80', HORN = '#cbbda6';

/* ---------- huid ----------
   Een netwerk van kreukels: rood en groen zijn de helling, blauw de hoogte. Naadloos te herhalen. */
const creases = slow(function* () {
  const n = 256, h = new Float32Array(n * n), rnd = (i, j, s) => { const q = Math.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453; return q - Math.floor(q); };
  for (const [cells, amount, wide, seed] of [[11, .62, .2, 1], [27, .38, .26, 5]]) {
    const spots = Array.from({ length:cells * cells }, (_, k) => [rnd(k % cells, k / cells | 0, seed), rnd(k % cells, k / cells | 0, seed + 2)]);
    for (let y = 0; y < n; y++) { if (y % 24 === 23) yield; for (let x = 0; x < n; x++) {
      const u = x / n * cells, v = y / n * cells, i = Math.floor(u), j = Math.floor(v);
      let a = 9, b = 9;
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        const s = spots[(i + p + cells) % cells + cells * ((j + q + cells) % cells)], d = Math.hypot(i + p + s[0] - u, j + q + s[1] - v);
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      h[y * n + x] += amount * smooth(0, wide, b - a);
    } }
    yield;
  }
  const data = new Uint8Array(n * n * 4), at = (x, y) => h[(y + n) % n * n + (x + n) % n];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const o = (y * n + x) * 4;
    data[o] = 255 * clamp(.5 + (at(x + 1, y) - at(x - 1, y)) * 1.1);
    data[o + 1] = 255 * clamp(.5 + (at(x, y + 1) - at(x, y - 1)) * 1.1);
    data[o + 2] = 255 * at(x, y);
    data[o + 3] = 255;
  }
  const t = new THREE.DataTexture(data, n, n);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
});

// Kreukels op de huid in rust, van drie kanten geprikt. wave laat een oor golven.
function hide({ wave, scale = 1, ...options } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.88, ...options });
  m.onBeforeCompile = sh => {
    sh.uniforms.skinMap = { value:creases() };
    if (wave) sh.uniforms.wave = wave;
    sh.vertexShader = 'varying vec3 vRest, vRestN;\n' + (wave ? 'uniform vec2 wave;\n' : '') + sh.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvRestN = normal;\n' + (wave ? `
        float reach = abs(position.x), bend = wave.y * reach;
        objectNormal = normalize(objectNormal - vec3(sign(position.x) * wave.y * (sin(wave.x - reach * 2.4 + position.y) - 2.4 * reach * cos(wave.x - reach * 2.4 + position.y)) * normal.z, 0., 0.));` : ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRest = position;\n' + (wave ? 'transformed.z += bend * sin(wave.x - reach * 2.4 + position.y);\n' : ''));
    sh.fragmentShader = 'varying vec3 vRest, vRestN;\nuniform sampler2D skinMap;\nuniform mat3 normalMatrix;\nvec4 fold;\n' + sh.fragmentShader
      .replace('void main() {', `
        vec4 skinAt(vec3 p, vec3 w) {
          vec3 a = texture2D(skinMap, p.zy).xyz, b = texture2D(skinMap, p.xz).xyz, c = texture2D(skinMap, p.xy).xyz;
          a.xy -= .5; b.xy -= .5; c.xy -= .5;
          return vec4(w.x * vec3(0., a.y, a.x) + w.y * vec3(b.x, 0., b.y) + w.z * vec3(c.x, c.y, 0.), w.x * a.z + w.y * b.z + w.z * c.z);
        }
        void main() {
          vec3 rn = normalize(vRestN), w = pow(abs(rn), vec3(4.)); w /= w.x + w.y + w.z;
          vec3 sp = vRest * vec3(1., 1.5, 1.) * ${scale.toFixed(2)};
          fold = skinAt(sp * .85, w) * vec4(vec3(.62), .42) + skinAt(sp * 2.1 + .37, w) * vec4(vec3(.95), .58);
          fold.xyz -= rn * dot(rn, fold.xyz);`)
      .replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(.6, 1.12, fold.w);')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(normal - normalMatrix * fold.xyz * .85 * faceDirection);');
  };
  m.customProgramCacheKey = () => 'hide' + (wave ? 'wave' : '') + scale;
  return m;
}

// De schaduw van een oor golft mee.
function waving(wave) {
  const m = new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking });
  m.onBeforeCompile = sh => {
    sh.uniforms.wave = wave;
    sh.vertexShader = 'uniform vec2 wave;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += wave.y * abs(position.x) * sin(wave.x - abs(position.x) * 2.4 + position.y);');
  };
  return m;
}

/* ---------- lijf ---------- */
const JOINTS = [ // naam, ouder, plek
  ['body', null, 0, 1.9, 0], ['fl', 0, -.45, 1.75, .72], ['fr', 0, .45, 1.75, .72], ['bl', 0, -.44, 1.7, -1.1], ['br', 0, .44, 1.7, -1.1],
  ['fl2', 1, -.46, .9, .74], ['fr2', 2, .46, .9, .74], ['bl2', 3, -.45, 1, -.98], ['br2', 4, .45, 1, -.98],
  ['head', 0, 0, 2.5, 1.15], ['tail', 0, 0, 2.5, -1.68],
];
const NECK = V(0, 2.5, 1.15), ROOT = V(0, 2.4, 2.2); // draaipunt van de kop en begin van de slurf
const EAR = V(.37, 2.6, 1.52);

const flesh = slow(function* () {
  const c = new Clay(GREY, .2);
  c.ball([0, 1.98, -.28], [.83, .78, 1.3]).ball([0, 2.22, .6], [.62, .74, .62]).ball([0, 2.18, -1.04], [.67, .74, .64])
    .tube([[0, 2.68, 1.0], [0, 2.83, .52], [0, 2.67, -.2], [0, 2.76, -.88], [0, 2.42, -1.5]], [.2, .2, .22, .2, .18], { k:.3 })
    .ball([.44, 2.02, .6], [.28, .62, .4], { both:true }).ball([.42, 2.1, -1.08], [.3, .56, .44], { both:true });
  c.limb([.45, 1.75, .7], [.46, .92, .74], .33, .235, { both:true, bone:[2, 1], k:.16 })
    .limb([.46, .92, .74], [.465, .22, .7], .222, .2, { both:true, bone:[6, 5], k:.08 })
    .ball([.462, .92, .86], [.17, .2, .13], { both:true, bone:[6, 5], k:.1 })
    .slab([.465, .12, .735], [.52, .25, .58], .115, { both:true, bone:[6, 5], k:.1 })
    .limb([.43, 1.78, -1.1], [.45, 1.02, -.96], .41, .255, { both:true, bone:[4, 3], k:.16 })
    .limb([.45, 1.02, -.96], [.455, .24, -1.2], .235, .182, { both:true, bone:[8, 7], k:.08 })
    .slab([.455, .115, -1.16], [.46, .24, .54], .11, { both:true, bone:[8, 7], k:.1 });
  c.limb([0, 2.36, .9], [0, 2.52, 1.5], .52, .43, { bone:9 });
  // kop: hoog voorhoofd, holle slapen, dikke wangen en kassen voor de slagtanden
  c.ball([0, 2.8, 1.6], [.45, .47, .45], { bone:9, k:.16 }).ball([.29, 2.34, 1.6], [.23, .35, .33], { bone:9, both:true, k:.14 })
    .ball([0, 2.56, 1.95], [.33, .45, .28], { bone:9, k:.14 })
    .tube([[0, 2.55, 2.02], [0, 2.36, 2.24]], [.34, .29], { bone:9, k:.1 })
    .limb([.21, 2.34, 1.98], [.3, 2.06, 2.26], .15, .105, { bone:9, both:true, k:.1 })
    .limb([0, 2.12, 1.55], [0, 1.9, 2.02], .2, .085, { bone:9, k:.12 })
    .limb([.3, 2.72, 1.98], [.44, 2.66, 1.72], .07, .07, { bone:9, both:true, k:.12 })
    .ball([.5, 2.86, 1.82], [.15, .17, .2], { bone:9, both:true, cut:true, k:.2 });
  c.tube([[0, 2.52, -1.62], [0, 2.2, -1.92], [0, 1.75, -1.98], [0, 1.3, -1.95]], [.1, .055, .036, .03], { bone:10, k:.09 })
    .ball([0, 1.14, -1.95], [.05, .17, .05], { bone:10, k:.05, c:'#2f2a2b' });
  // grote plooien: knieën, oksels, flank en rond het oog
  c.rough((x, y, z) => {
    const s = Math.abs(x), eye = Math.hypot(s - .4, (y - 2.5) * 1.15, z - 1.95);
    if (eye < .3) return Math.sin(eye * 78) * .0075 * smooth(.3, .1, eye) * smooth(.045, .09, eye);
    if (y < 1.35 && s > .15) return (Math.sin(y * 44 + noise(x * 5, y * 3, z * 5) * 6) * .009 * smooth(1.35, .85, y) + (noise(x * 6, y * 13, z * 6) - .5) * .02) * smooth(.12, .3, y);
    if (z > 1.35) return (noise(x * 6, y * 15, z * 6) - .5) * .014;
    return (noise(x * 3 + 9, y * 2.2, z * 7 + y * 2.5) - .5) * .05 * smooth(3, 2.3, y) + (noise(x * 9, y * 6, z * 14) - .5) * .014;
  });
  // stof: op de rug, de poten en het voorhoofd
  c.paint([0, .1, -.2], [1.4, .62, 2.2], DUST, { soft:.8, power:.62 }).paint([0, 3.05, -.3], [.7, .42, 1.5], DUST, { soft:.7, power:.42 })
    .paint([0, 3.2, 1.7], [.4, .3, .4], DUST, { soft:.7, power:.36 }).paint([0, 1.25, -.25], [.6, .22, 1.1], DARK, { soft:.7, power:.45 })
    .paint([.4, 2.5, 1.96], [.13, .11, .14], DARK, { both:true, soft:.7, power:.5 }).paint([0, 1.9, 2.05], [.13, .12, .16], PINK, { soft:.6, power:.6 });
  const skin = yield* c.sculpt({ cell:.062, box:[-1.02, -.04, -2.12, 1.02, 3.42, 2.62], floor:0, shade:.92, reach:6, soft:.07 });
  // Het oog ligt op de huid: zoek de plek van buiten naar binnen.
  let x = .8;
  for (let i = 0; i < 60; i++) x -= c.distance(x, 2.5, 1.95) * .7;
  const e = .03, n = V(c.distance(x + e, 2.5, 1.95) - c.distance(x - e, 2.5, 1.95), c.distance(x, 2.5 + e, 1.95) - c.distance(x, 2.5 - e, 1.95), c.distance(x, 2.5, 1.95 + e) - c.distance(x, 2.5, 1.95 - e)).normalize();
  return { skin, eye:V(x, 2.5, 1.95).addScaledVector(n, -.03), n };
});

// Slagtanden, nagels en ogen: glad en een beetje glanzend.
const horn = slow(function* () {
  const L = [], { eye, n } = flesh();
  for (const [z, b, w, d, turns] of [[.735, 5, .245, .275, [-.95, -.48, 0, .48, .95]], [-1.16, 7, .218, .255, [-.8, -.28, .28, .8]]]) for (const s of [-1, 1]) for (const a of turns) {
    L.push([orb(s * .46 + Math.sin(a) * w * 1.08, .082, z + Math.cos(a) * d * 1.07, .068, .078, .034, [-.12, a, 0], 12), HORN, { bone:s < 0 ? b : b + 1, gloss:.12 }]);
  }
  yield;
  const line = new THREE.CatmullRomCurve3([V(.27, 2.18, 2.12), V(.345, 1.93, 2.34), V(.385, 1.75, 2.62), V(.36, 1.74, 2.93)]), tusk = new THREE.TubeGeometry(line, 24, .074, 14), P = tusk.attributes.position;
  for (let i = 0; i < P.count; i++) {
    const t = Math.floor(i / 15) / 24, m = line.getPointAt(t), k = Math.sqrt(1 - t ** 2.4 * .985);
    P.setXYZ(i, mix(m.x, P.getX(i), k), mix(m.y, P.getY(i), k), mix(m.z, P.getZ(i), k));
  }
  tusk.computeVertexNormals();
  L.push([tusk, '#efe3c6', { bone:9, gloss:.4 }], [mirror(tusk), '#efe3c6', { bone:9, gloss:.4 }]);
  for (const s of [-1, 1]) {
    yield;
    const at = (a, r) => { const q = eye.clone().addScaledVector(n, a); return orb(s * q.x, q.y, q.z, r, r, r, [0, 0, 0], 18); };
    L.push([at(0, .06), '#6b3b18', { bone:9, gloss:1 }], [at(.027, .038), '#080506', { bone:9, gloss:1 }]);
    const g = eye.clone().addScaledVector(n, .063).add(V(-.012, .008, .012));
    L.push([orb(s * g.x, g.y, g.z, .009, .009, .009, [0, 0, 0], 8), [3.4, 3.2, 2.9], { bone:9 }]);
    for (let i = 0; i < 9; i++) { // wimpers
      const a = (i - 4) * .2, side = V(-n.z, 0, n.x).normalize(), p = eye.clone().addScaledVector(n, .062).addScaledVector(side, a * .07).add(V(0, .03 - a * a * .02, 0)), q = p.clone().addScaledVector(n, .05).addScaledVector(side, a * .035).add(V(0, -.012, 0));
      L.push([wire([[s * p.x, p.y, p.z], [s * (p.x + q.x) / 2, (p.y + q.y) / 2 + .003, (p.z + q.z) / 2], [s * q.x, q.y, q.z]], .0028, 4, 4), '#2b2322', { bone:9 }]);
    }
  }
  yield;
  return join(L);
});

/* Eén oor, plat gedacht: x naar achteren, y omhoog, z naar buiten. De rand is omgeslagen en golft. */
const ear = () => once('ear', () => {
  const edge = new THREE.CatmullRomCurve3([[.03, .4], [.34, .57], [.72, .62], [1.02, .4], [1.1, .02], [1.0, -.36], [.78, -.7], [.5, -.98], [.27, -1.08], [.1, -.82]].map(([x, y]) => V(x, y)));
  const nu = 18, nv = 44, pos = [], clr = [], idx = [], c = new THREE.Color(), grey = new THREE.Color(GREY), pink = new THREE.Color(PINK), dark = new THREE.Color(DARK), o = V();
  for (const s of [1, -1]) for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const u = i / nu, v = j / nv; edge.getPoint(v, o);
    const x = o.x * u, y = mix(.42 - 1.0 * v, o.y, u), roll = smooth(.72, 1, u) * smooth(.62, .3, v) * smooth(0, .1, v);
    const z = .13 * Math.sin(u * Math.PI * .85) - .1 * roll - .1 * u * u + .035 * Math.sin(v * 19 + u * 2) * u ** 2.5 + .022 * Math.sin(v * 37) * u ** 4 + (noise(x * 5, y * 5, 3) - .5) * .05;
    pos.push(x, y - .03 * roll, z + s * .02 * (1 - .55 * u));
    // aderen lopen van de aanzet naar de rand; de rand is lichter en roze gevlekt
    const a = Math.atan2(y - .05, x + .12) + noise(x * 4, y * 4, 1) * .5, vein = Math.abs(Math.sin(a * 4.5)), k = smooth(.12, 0, vein) * smooth(.1, .4, u) * smooth(1, .7, u);
    c.copy(grey).lerp(pink, s > 0 ? .3 * smooth(.35, .95, u) + .3 * smooth(.55, .75, noise(x * 9, y * 9, 7)) * u : .08).lerp(dark, .5 * k + .4 * smooth(.3, 0, u));
    clr.push(c.r, c.g, c.b);
  }
  const row = nv + 1, half = (nu + 1) * row;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const a = i * row + j, b = a + row;
    idx.push(a, a + 1, b, b, a + 1, b + 1, half + a, half + b, half + a + 1, half + b, half + b + 1, half + a + 1);
  }
  const seam = (a, b) => idx.push(a, a + half, b, b, a + half, b + half);
  for (let j = 0; j < nv; j++) seam(nu * row + j + 1, nu * row + j);
  for (let i = 0; i < nu; i++) { seam((i + 1) * row, i * row); seam(i * row + nv, (i + 1) * row + nv); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3));
  g.setIndex(idx);
  // De winding hoort naar buiten (+z) te wijzen.
  const [A, B, D] = [0, 1, 2].map(k => { const q = idx[k + (nu * nv | 0) * 6]; return V(...pos.slice(q * 3, q * 3 + 3)); });
  if (B.sub(A).cross(D.sub(A)).z < 0) for (let k = 0; k < idx.length; k += 3) [idx[k], idx[k + 1]] = [idx[k + 1], idx[k]];
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
});

/* ---------- slurf ----------
   Eén buis langs een lijn van punten; de lijn staat in een plaatje, zodat de videokaart de buis buigt. q = afstand tot de punt. */
const ROWS = 640, SIDES = 18, TIP = .1;
const RING = `
  float ringPhase(float q, float a) { return q * 58. + 1.1 * sin(q * 7.3) + .7 * sin(a + q * 5.1) + .35 * sin(3. * a - q * 11.); }
`;
const PLACE = `
  vec4 pathP = texelFetch(path, ivec2(int(position.x), 0), 0); vec3 pathN = texelFetch(path, ivec2(int(position.x), 1), 0).xyz; vec4 pathT = texelFetch(path, ivec2(int(position.x), 2), 0);
  vec3 ringN = pathN * cos(position.y) + cross(pathT.xyz, pathN) * sin(position.y);`;
const MOVE = 'transformed = pathP.xyz + ringN * pathP.w * (1. - fine * .055 * pow(.5 + .5 * cos(ringPhase(pathT.w, position.y)), 3.));';
const tubeGeo = () => once('tube', () => {
  const pos = [], idx = [], n = SIDES + 1;
  for (let i = 0; i < ROWS; i++) for (let j = 0; j < n; j++) {
    pos.push(i, j / SIDES * TAU, 0);
    if (i < ROWS - 1 && j < SIDES) { const a = i * n + j; idx.push(a, a + 1, a + n, a + 1, a + n + 1, a + n); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  return g;
});
// De punt van een Afrikaanse slurf: twee neusgaten tussen twee 'vingers'. z = naar buiten, y = bovenkant.
const nib = slow(function* () {
  const c = new Clay(GREY, .035);
  c.limb([0, 0, -.12], [0, 0, 0], .1, .098).ball([0, 0, .025], [.108, .106, .05])
    .limb([0, .062, .01], [0, .092, .13], .05, .03).limb([0, -.066, .01], [0, -.09, .095], .055, .034)
    .ball([.043, .002, .07], [.032, .042, .055], { both:true, cut:true, k:.018 });
  c.paint([0, 0, .09], [.085, .05, .06], '#a87a70', { soft:.5, power:.75 }).paint([.043, .002, .045], [.034, .042, .045], '#2c1d1d', { both:true, soft:.35, power:.95 });
  return yield* c.sculpt({ cell:.016, box:[-.15, -.17, -.24, .15, .17, .2], shade:.8 });
});

// Zoals een touw blijft liggen: eerst de punt, dan een spiraal naar binnen, en daar bovenop weer naar buiten. Punten om de .02.
const STEP = .02, THICK = .345, RIM = 1.16, girth = q => TIP + .068 * smooth(0, 3.6, q);
const coil = () => once('coil', () => {
  const raw = [], lead = new THREE.CubicBezierCurve3(V(1.4, 0, RIM + .42), V(1.05, 0, RIM + .1), V(.62, 0, RIM), V(0, 0, RIM));
  for (let i = 0; i < 100; i++) { const p = lead.getPointAt(i / 100), h = Math.hypot(p.x - 1.4, p.z - RIM - .42); p.y = .5 * Math.max(0, 1 - h / .55) ** 2; raw.push(p); }
  let a = 0, r = RIM, way = -1, layer = 0, y = 0, sum = 0;
  while (sum < 64) {
    const d = STEP / r, wob = 1 + .03 * Math.sin(2 * a + .6) + .022 * Math.sin(3 * a);
    raw.push(V(Math.sin(a) * r * wob, y, Math.cos(a) * r * wob));
    a -= d; r += way * THICK / TAU * d; sum += STEP; y += Math.min(Math.max(0, layer * THICK - y), STEP * .62);
    if (way < 0 ? r < .33 : r > RIM - .045 * layer) { way = -way; layer++; }
  }
  const out = [raw[0].clone()];
  let left = STEP;
  for (let i = 1; i < raw.length; i++) {
    let from = raw[i - 1].clone(), gap = from.distanceTo(raw[i]);
    while (gap >= left) { from.lerp(raw[i], left / gap); out.push(from.clone()); gap -= left; left = STEP; }
    left -= gap;
  }
  out.forEach((p, i) => { p.y += girth(i * STEP); });
  return out;
});
const lookup = (q, out) => { const L = coil(), i = clamp(q / STEP, 0, L.length - 1.001), k = Math.floor(i); return out.copy(L[k]).lerp(L[k + 1], i - k); };

const A = V(), B = V(), D = V(), N = V(), T = V(), S = V(), P0 = V(), P1 = V(), P2 = V(), P3 = V(), UP = V(0, 1, 0), M = new THREE.Matrix4();
export class Trunk {
  constructor(parent) {
    this.data = new Float32Array(ROWS * 3 * 4);
    this.map = new THREE.DataTexture(this.data, ROWS, 3, THREE.RGBAFormat, THREE.FloatType);
    this.fine = { value:1 };
    this.pts = Array.from({ length:ROWS }, () => V());
    const share = sh => { sh.uniforms.path = { value:this.map }; sh.uniforms.fine = this.fine; sh.uniforms.skinMap = { value:creases() }; };
    const m = new THREE.MeshStandardMaterial({ color:GREY, roughness:.88 }), head = 'uniform highp sampler2D path;\nuniform float fine;\n' + RING;
    m.onBeforeCompile = sh => {
      share(sh);
      sh.vertexShader = head + '\nvarying vec3 vAlong, vRound; varying vec2 vAt;\n' + sh.vertexShader
        .replace('#include <beginnormal_vertex>', PLACE + '\nvec3 objectNormal = ringN; vAlong = normalMatrix * pathT.xyz; vRound = normalMatrix * cross(pathT.xyz, ringN); vAt = vec2(pathT.w, position.y);')
        .replace('#include <begin_vertex>', 'vec3 ' + MOVE);
      sh.fragmentShader = 'varying vec3 vAlong, vRound; varying vec2 vAt;\nuniform sampler2D skinMap;\n' + RING + '\nfloat ringC, ringS; vec3 leather;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float phase = ringPhase(vAt.x, vAt.y), front = smoothstep(-1., .5, cos(vAt.y)); ringC = .5 + .5 * cos(phase); ringS = sin(phase);
          vec2 at = vec2(vAt.y / 6.28318 * 2., vAt.x * 1.1); leather = texture2D(skinMap, at * vec2(1., 1.)).xyz * .6 + texture2D(skinMap, at * 2. + .3).xyz * .4; leather.xy -= .5;
          float crease = pow(ringC, 4.) * (.45 + .55 * front);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.42, .29, .19), .3 * smoothstep(3., 0., vAt.x));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4, .24, .19), .25 * (1. - front));
          diffuseColor.rgb *= mix(.62, 1.09, leather.z) * (1. - .5 * crease);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          normal = normalize(normal - normalize(vAlong) * (2.1 * pow(ringC, 3.) * ringS * (.4 + .6 * front) + leather.y * .7) - normalize(vRound) * leather.x * .7);`);
    };
    const depth = new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking });
    depth.onBeforeCompile = sh => { share(sh); sh.vertexShader = head + sh.vertexShader.replace('#include <begin_vertex>', PLACE + '\nvec3 ' + MOVE); };
    this.mesh = new THREE.Mesh(tubeGeo(), m);
    this.mesh.customDepthMaterial = depth;
    this.mesh.frustumCulled = false;
    this.tip = new THREE.Mesh(nib(), hide({ scale:3 }));
    parent.add(this.mesh, this.tip);
  }
  /* length = hoe lang, now = de tijd voor het zwaaien, head = stand van de kop, up = slurf omhoog, sway = hoe hard hij zwaait, tuck = punt naar de mond gekruld */
  lay(length, now, head, { up = 0, sway = 1, tuck = 0 } = {}) {
    const pts = this.pts, root = A.copy(ROOT).applyMatrix4(head), down = B.set(0, -Math.cos(.62), Math.sin(.62)).transformDirection(head);
    const heavy = smooth(2.35, 2.75, length) * (1 - up); // 0 = hangt vrij, 1 = ligt op de grond
    let lying = 0;
    if (heavy) {
      // Hoeveel er ligt: alles wat niet tussen de kop en de grond past.
      let drop = 2.3;
      for (let i = 0; i < 7; i++) {
        lying = Math.max(.02, length - drop);
        this.hang(lying, root, down);
        let sum = 0; P1.copy(P0);
        for (let k = 1; k <= 18; k++) { this.bow(k / 18, D); sum += D.distanceTo(P1); P1.copy(D); }
        this.hang(lying, root, down);
        drop = mix(drop, sum, .8);
      }
    }
    // Vrij hangend: van kop naar punt, met een kleine krul aan het eind.
    const a0 = .62, ds = length / (ROWS - 1); D.copy(root);
    const long = clamp(length / 2.2);
    for (let i = ROWS - 1; i >= 0; i--) {
      const s = (ROWS - 1 - i) / (ROWS - 1), out = length * s;
      if (heavy < 1) {
        const curl = smooth(.6, 1, s) * long * (1.25 + .4 * Math.sin(now * .8) * sway), lean = Math.sin(now * 1.15 - out * .9) * .16 * s * sway * (.35 + .65 * long);
        const a = mix(a0, -.06, smooth(0, .9, out)) + Math.sin(now * .72 - out * .8) * .1 * s * sway + curl + up * (2.5 * smooth(.05, 1, s) - curl * .4) - (tuck ? curl * tuck + 3.05 * smooth(1 - .74 * tuck, 1.44 - .74 * tuck, s) : 0);
        D.x += Math.sin(lean) * ds; D.y -= Math.cos(a) * Math.cos(lean) * ds; D.z += Math.sin(a) * Math.cos(lean) * ds;
        pts[i].copy(D);
      }
      if (heavy) {
        const q = length * (1 - s);
        if (q < lying) this.ground(q, T); else this.bow(clamp((q - lying) / (length - lying)), T);
        heavy < 1 ? pts[i].lerp(T, heavy) : pts[i].copy(T);
      }
    }
    // Lijn, dikte en stand per punt, te beginnen bij de punt van de slurf.
    const d = this.data, W = ROWS * 4;
    S.set(1, 0, 0);
    if (heavy) { T.copy(pts[Math.min(ROWS - 1, Math.round(1.1 / length * ROWS))]).sub(pts[0]).setY(0).normalize().cross(UP); S.lerp(T, heavy).normalize(); }
    T.copy(pts[2]).sub(pts[0]).normalize(); N.crossVectors(S, T).normalize();
    let q = 0;
    for (let i = 0; i < ROWS; i++) {
      const p = pts[i], r = girth(q) + .135 * Math.max(0, 1 - (length - q) / 2.3) ** 1.35;
      p.y = Math.max(p.y, r * .96);
      T.copy(pts[Math.min(ROWS - 1, i + 1)]).sub(pts[Math.max(0, i - 1)]).normalize();
      N.addScaledVector(T, -N.dot(T)).normalize();
      d.set([p.x, p.y, p.z, r], i * 4); d.set([N.x, N.y, N.z, 0], W + i * 4); d.set([T.x, T.y, T.z, q], W * 2 + i * 4);
      if (!i) { // de punt met de neusgaten
        B.crossVectors(N, T).negate(); D.copy(T).negate();
        S.crossVectors(N, D); M.makeBasis(S, N, D);
        this.tip.quaternion.setFromRotationMatrix(M); this.tip.position.copy(p); this.tip.scale.setScalar(r / TIP);
      }
      if (i < ROWS - 1) q += pts[i + 1].distanceTo(p);
    }
    this.fine.value = 1 - smooth(9, 20, length);
    this.map.needsUpdate = true;
  }
  // Waar de slurf de grond raakt. Een kort stuk ligt recht vooruit; wordt het meer, dan groeit het de spiraal in.
  hang(lying, root, down) {
    const k = smooth(.5, 2.5, lying);
    lookup(lying, P0); lookup(lying + .06, P1); P1.sub(P0);
    let turn = Math.PI - Math.atan2(P1.x, P1.z); turn -= Math.round(turn / TAU) * TAU;
    this.turn = turn * (1 - k); this.cos = Math.cos(this.turn); this.sin = Math.sin(this.turn);
    (this.touch ??= V()).copy(P0);
    (this.spot ??= V()).set(P0.x * k, 0, mix(2.86, P0.z + 3.2, k));
    P1.normalize(); const x = P1.x * this.cos + P1.z * this.sin, z = P1.z * this.cos - P1.x * this.sin, high = root.y - P0.y, far = Math.min(.85, high * .5);
    P0.set(this.spot.x, P0.y, this.spot.z);
    this.c1 = (this.c1 || V()).copy(P0).add(T.set(x * far, .04, z * far));
    P3.copy(root); P2.copy(root).addScaledVector(down, Math.min(1.7, high * .8)); this.c2 = (this.c2 || V()).copy(P2);
  }
  bow(t, out) { const u = 1 - t; return out.copy(P0).multiplyScalar(u * u * u).addScaledVector(this.c1, 3 * u * u * t).addScaledVector(this.c2, 3 * u * t * t).addScaledVector(P3, t * t * t); }
  ground(q, out) { lookup(q, out); const x = out.x - this.touch.x, z = out.z - this.touch.z; return out.set(this.spot.x + x * this.cos + z * this.sin, out.y, this.spot.z + z * this.cos - x * this.sin); }
}

// Alles wat vooraf in hapjes klaar kan, zie slow.js.
export const tuskerPieces = [creases, flesh, horn, ear, tubeGeo, nib, coil];

export const tuskerSkin = () => flesh().skin;

export function makeTusker() {
  const { skin, eye, n } = flesh(), g = new THREE.Group();
  const bones = JOINTS.map(([name, up, x, y, z]) => { const b = new THREE.Bone(), p = up === null ? [0, 0, 0] : JOINTS[up].slice(2); b.name = name; b.position.set(x - p[0], y - p[1], z - p[2]); return b; });
  JOINTS.forEach(([, up], i) => { if (up !== null) bones[up].add(bones[i]); });
  g.add(bones[0]); g.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  for (const [geo, mat] of [[skin, hide()], [horn(), matte()]]) { const m = new THREE.SkinnedMesh(geo, mat); m.frustumCulled = false; g.add(m); m.bind(skeleton, new THREE.Matrix4()); }
  const wave = { value:new THREE.Vector2(0, .05) }, flesh2 = hide({ wave }), veil = waving(wave), head = bones[9], ears = [1, -1].map(s => {
    const m = new THREE.Mesh(s > 0 ? ear() : once('ear2', () => mirror(ear())), flesh2);
    m.position.set(s * EAR.x, EAR.y - NECK.y, EAR.z - NECK.z); m.rotation.order = 'YXZ'; m.customDepthMaterial = veil; head.add(m); return m;
  });
  const cap = once('lid', () => new THREE.SphereGeometry(.068, 24, 12, 0, TAU, 0, Math.PI / 2).scale(1.3, 1, 1)), lidMat = new THREE.MeshStandardMaterial({ color:'#7a716b', roughness:.9 });
  const lids = [1, -1].map(s => { const f = new THREE.Group(); f.position.set(s * eye.x, eye.y - NECK.y, eye.z - NECK.z); f.lookAt(V(s * (eye.x + n.x), eye.y - NECK.y + n.y, eye.z - NECK.z + n.z)); const m = new THREE.Mesh(cap, lidMat), low = new THREE.Mesh(cap, lidMat); low.rotation.x = Math.PI + .3; f.add(m, low); head.add(f); return m; });
  const trunk = new Trunk(g), home = bones[0].position.y, pivot = new THREE.Matrix4(), turn = new THREE.Matrix4();
  /* t = stappen, walk = loopt hij, up = slurf omhoog, now = tijd, length = slurf, nod en look = kop omlaag en opzij, ear = oren wijd */
  const pose = (t, walk = 1, up = 0, now = 0, { length = 2.15, nod = 0, look = 0, wide = 0, sway = 1, tuck = 0 } = {}) => {
    for (let i = 0; i < 4; i++) {
      const s = t * Math.PI + (i === 0 || i === 3 ? 0 : Math.PI);
      bones[1 + i].rotation.x = -Math.sin(s) * walk * .36;
      bones[5 + i].rotation.x = Math.max(0, Math.cos(s)) * walk * (i < 2 ? .7 : .55);
    }
    bones[0].position.y = home + Math.abs(Math.sin(t * Math.PI)) * .05 * walk;
    head.rotation.set(nod - up * .22 + Math.sin(now * .9) * .012, look + Math.sin(now * .6) * .03 * sway, 0);
    pivot.makeRotationFromEuler(head.rotation).setPosition(NECK.x, NECK.y + bones[0].position.y - home, NECK.z).multiply(turn.makeTranslation(-NECK.x, -NECK.y, -NECK.z));
    // Af en toe een paar trage slagen met de oren.
    const beat = Math.sin(now * 1.7) * smooth(-.35, .5, Math.sin(now * .43));
    ears.forEach((m, i) => { const s = i ? -1 : 1; m.rotation.set(.06, s * (.42 - .32 * wide - .14 * beat - .24 * i), s * -.1); });
    wave.value.set(now * 1.7, .05 + .03 * Math.abs(beat));
    const blink = Math.max(0, 1 - Math.abs((now + 1.3) % 4.3 - .12) / .12);
    lids.forEach(m => { m.rotation.x = mix(-.28, .8, blink) + nod * .5; });
    bones[10].rotation.set(.06, 0, Math.sin(now * 1.5) * .16);
    trunk.lay(length, now, pivot, { up, sway, tuck });
  };
  pose(0, 0);
  return { g, pose, trunk };
}
