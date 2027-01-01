// De hoek van een oude boerderij aan het eind van de middag: vuur in de haard, zon door het raam, een wollen deken op de planken.
// De kamer is rondom af: hoge wanden, een rechterwand en een vloer die doorloopt tot achter de kijker. Pas bij een zee van pups is het een doorsnede op het erf. In meters.
import * as THREE from 'three';
import { join, noise } from './clay.js';
import { bake } from './craft.js';
import { V, clamp, rnd } from './worlds.js';
import { matte } from './studio.js';

export const ROOM = { left:-2.1, back:-1.55, right:2.5, front:2.95, deep:12 }, HEARTH = .52, WALL = 2.45;
export const SUN = V(-1, .72, .95).normalize();
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, tau = Math.PI * 2, C = new THREE.Color(), D = new THREE.Color();
const canvas = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };

/* ---------- plaatjes ---------- */
const boards = () => canvas(512, (x, n) => { // zes planken, met nerf, kwasten en spijkers
  const w = n / 6;
  for (let i = 0; i < 6; i++) {
    const v = rnd(i + 3), base = [116 + 34 * v, 80 + 26 * v, 54 + 20 * v]; x.fillStyle = `rgb(${base.map(Math.round)})`; x.fillRect(i * w, 0, w, n);
    for (let k = 0; k < 46; k++) { const a = i * w + rnd(i * 50 + k) * w, s = rnd(k * 3 + i) > .5; x.strokeStyle = s ? 'rgba(60,32,16,.16)' : 'rgba(236,186,128,.13)'; x.lineWidth = .6 + 1.8 * rnd(k + i * 9); x.beginPath(); for (let y = 0; y <= n; y += 16) x.lineTo(clamp(a + 4 * Math.sin(y / n * tau + k + i * 2), i * w + 1, i * w + w - 1), y); x.stroke(); }
    const kx = i * w + w * (.3 + .4 * rnd(i * 7)), ky = n * rnd(i * 11); for (let r = 9; r > 0; r -= 2.2) { x.strokeStyle = 'rgba(52,26,14,.2)'; x.lineWidth = 1.1; x.beginPath(); x.ellipse(kx, ky, r * .7, r * 1.4, 0, 0, tau); x.stroke(); }
    x.fillStyle = 'rgba(30,14,8,.85)'; x.fillRect(i * w - 1.6, 0, 3.2, n); const cut = n * ((i * .37 + .13) % 1); x.fillRect(i * w, cut, w, 2.6);
    for (const q of [.22, .78]) for (const d of [-9, 11]) { x.beginPath(); x.arc(i * w + w * q, cut + d, 2, 0, tau); x.fill(); }
  }
});
const plaid = () => canvas(512, (x, n) => { // geweven wol: ecru met rode en groene banen
  const cell = 3, tone = p => { const u = ((p % n) + n) % n / n; return u < .07 || (u > .5 && u < .57) ? [146, 52, 40] : u < .105 || (u > .57 && u < .6) || (u > .465 && u < .5) ? [92, 98, 70] : (u > .27 && u < .285) || (u > .77 && u < .785) ? [170, 84, 58] : [226, 207, 172]; };
  for (let j = 0; j < n / cell; j++) for (let i = 0; i < n / cell; i++) { const over = (i + j) % 4 < 2, c = over ? tone(i * cell) : tone(j * cell), v = .86 + .22 * rnd(i * 171 + j); x.fillStyle = `rgb(${c.map(q => Math.round(q * v))})`; x.fillRect(i * cell, j * cell, cell, cell); }
});

/* ---------- kamer ---------- */
const plaster = (x, y, z) => { const v = .84 + .3 * noise(x * 2.3 + 4, y * 2.3, z * 2.3 + 8) + .1 * (noise(x * 13, y * 13, z * 13) - .5); return v; };
// Een vlak met genoeg punten om de zachte schaduw in de hoeken in te kleuren.
function wall(w, h, tint, shade, nx = 40, ny = 26) { const g = new THREE.PlaneGeometry(w, h, nx, ny), P = g.attributes.position, col = []; for (let i = 0; i < P.count; i++) { C.set(tint).multiplyScalar(shade(P.getX(i), P.getY(i))); col.push(C.r, C.g, C.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g; }
function stone(x, y, z, w, h, d, i) { // een ruwe, rond gesleten veldkei
  const g = new THREE.BoxGeometry(1, 1, 1, ...(i === 3 ? [2, 2, 2] : [4, 3, 3])), P = g.attributes.position, v = V();
  for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k); const r = Math.pow(Math.abs(v.x * 2) ** 5 + Math.abs(v.y * 2) ** 5 + Math.abs(v.z * 2) ** 5, 1 / 5), s = 1 / Math.max(r, .001) * Math.max(Math.abs(v.x), Math.abs(v.y), Math.abs(v.z)) * 2, q = 1 + .12 * (noise(v.x * 3 + i, v.y * 3 + i * 2, v.z * 3) - .5); P.setXYZ(k, x + v.x * w * s * q, y + v.y * h * s * q, z + v.z * d * s * q); }
  g.deleteAttribute('uv'); g.computeVertexNormals(); return g;
}
function masonry() {
  const L = [], tints = ['#a3917c', '#8d7d6c', '#b5a48c', '#7e7468', '#9c8468', '#ab998a'], z = ROOM.back + .2, lay = (x0, x1, y0, y1, seed) => {
    let y = y0, r = 0; while (y < y1 - .02) { const h = Math.min(.12 + .06 * rnd(seed + r), y1 - y); let x = x0, k = 0; while (x < x1 - .01) { let w = .17 + .17 * rnd(seed * 3 + r * 7 + k); if (x1 - x - w < .1) w = x1 - x; const i = seed + r * 13 + k; L.push([stone(x + w / 2, y + h / 2, z + .02 * rnd(i), w - .012, h - .012, .4, i), tints[Math.floor(rnd(i * 5) * 6)]]); x += w; k++; } y += h; r++; }
  };
  lay(HEARTH - .8, HEARTH - .44, 0, 1.06, 10); lay(HEARTH + .44, HEARTH + .8, 0, 1.06, 60);
  // Boog boven het vuur.
  for (let i = 0; i < 9; i++) { const a = (i / 8 - .5) * 1.25, g = stone(0, 0, 0, .118, .27, .42, i + 90).applyMatrix4(new THREE.Matrix4().makeRotationZ(-a)); L.push([g.translate(HEARTH + Math.sin(a) * .74, .1 + Math.cos(a) * .74 + .04, z + .02), tints[(i * 2) % 6]]); }
  lay(HEARTH - .44, HEARTH + .44, .99, 1.06, 120);
  for (let i = 0; i < 5; i++) L.push([stone(HEARTH - .72 + i * .36, .012, ROOM.back + .6, .35, .055, .44, i + 140), tints[(i + 1) % 6]]);
  return join(L);
}
const timber = () => bake((g, { box, rod, disc }) => {
  const oak = '#6b4429', old = '#5a3822', { left, back, right, front } = ROOM;
  box(g, oak, HEARTH, 1.13, back + .24, 1.9, .15, .52, .02); // schouw
  for (const s of [-1, 1]) box(g, old, HEARTH + s * .74, 1.0, back + .3, .1, .14, .36, .015);
  box(g, old, (left + right) / 2 - .06, WALL + .06, back - .1, right - left + .5, .16, .3, .02); box(g, old, left - .1, WALL + .06, (back + front) / 2, .3, .16, front - back + .24, .02);
  for (const [x, z] of [[right + .03, back - .1], [left - .1, front + .03]]) box(g, oak, x, WALL / 2, z, .2, WALL, .26, .015);
  for (const x of [-1.15, 1.62]) box(g, oak, x, WALL / 2, back + .012, .14, WALL, .05, .01);
  box(g, old, (left + HEARTH - .8) / 2, .07, back + .015, HEARTH - .8 - left, .14, .035, .008); box(g, old, (right + HEARTH + .8) / 2, .07, back + .015, right - HEARTH - .8, .14, .035, .008);
  box(g, old, left + .015, .07, (back + front) / 2, .035, .14, front - back, .008);
  // Raam in de linkermuur.
  const y = 1.66, z = 2.1; for (const q of [-.55, .55]) { box(g, oak, left - .06, y, z + q, .12, 1.16, .08, .01); box(g, oak, left - .06, y + q, z, .12, .08, 1.16, .01); } box(g, oak, left + .04, y - .6, z, .26, .04, 1.3, .01);
  // Houtblokken naast de haard.
  for (let r = 0, i = 0; r < 4; r++) for (let k = 0; k < 5 - (r > 2 ? 2 : r % 2); k++, i++) { const X = -1.02 + k * .148 + (r % 2) * .074 + (r > 2 ? .07 : 0), R = .066 + .008 * rnd(i), Y = .072 + r * .127, a = [X, Y, back + .06], b = [X, Y, back + .42 + .05 * rnd(i * 3)]; rod(g, ['#5b4433', '#6a5140', '#4e3b2e'][i % 3], a, b, R); const e = disc(g, ['#c99c66', '#b98a55', '#d4ab78'][i % 3], X, Y, b[2] + .002, R * .9, .006, R * .9, 12); e.rotation.x = Math.PI / 2; const q = disc(g, '#a87745', X, Y, b[2] + .005, R * .45, .006, R * .45, 10); q.rotation.x = Math.PI / 2; }
  // Hout in het vuur.
  for (const [a, b, r] of [[[-.24, .07, .03], [.22, .09, -.02], .05], [[-.2, .08, -.12], [.25, .07, -.1], .05], [[-.17, .16, -.02], [.12, .19, -.12], .042]]) rod(g, '#2c1d18', [HEARTH + a[0], a[1], back + .12 + a[2]], [HEARTH + b[0], b[1], back + .12 + b[2]], r);
});
const bars = () => bake((g, { box }) => { for (const [h, d] of [[1.08, .035], [.035, 1.08]]) box(g, '#6b4429', ROOM.left - .06, 1.66, 2.1, .05, h, d); });
function blanket() {
  const w = 2.0, d = 1.22, nx = 76, nz = 48, g = new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2), P = g.attributes.position, U = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i), e = Math.max(Math.abs(x) / (w / 2), Math.abs(z) / (d / 2)), rim = smooth(.72, .97, e), wave = noise(x * 5 + 3, 1, z * 5) - .5, h = .014 + rim * (.014 + .034 * Math.max(0, wave) + .012 * Math.sin(x * 9 + z * 13)) + .006 * wave;
    U.setXY(i, x / .62, z / .62); P.setXYZ(i, x + .035 * (noise(z * 3 + 9, 2, x) - .5) * 2, h * smooth(1.02, .96, e) + .006, z + .03 * (noise(x * 3, 5, z) - .5) * 2);
  }
  g.computeVertexNormals(); return g;
}
const fringe = () => join(Array.from({ length:130 }, (_, i) => { const s = i % 2 ? 1 : -1, z = (Math.floor(i / 2) / 64 - .5) * 1.18, g = new THREE.CylinderGeometry(.004, .0025, .07, 4).rotateZ(Math.PI / 2).rotateY((rnd(i) - .5) * .9).translate(s * 1.03 + .035 * (noise(z * 3 + 9, 2, s) - .5) * 2, .01, z); return [g, i % 5 ? '#d9c6a2' : '#8d3527']; }));

/* ---------- vuur ---------- */
function fire(parent, time) {
  const flame = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ time }, side:THREE.DoubleSide,
    vertexShader:'varying vec2 u; varying float s; void main(){ u = uv; s = float(gl_InstanceID); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader:`varying vec2 u; varying float s; uniform float time;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ float t = time * 1.5 + s * 7.3; float w = (n(vec2(u.y * 2.6 - t, s)) - .5) * .5 * u.y + (n(vec2(u.y * 6. - t * 1.8, s + 4.)) - .5) * .2 * u.y; float x = abs(u.x - .5 + w) * 2., tall = .78 + .3 * n(vec2(t * .7, s * 3.));
        float y = u.y / tall, r = .62 * pow(max(0., 1. - y), .75) * smoothstep(-.12, .22, y), k = smoothstep(r, r * .25, x) * step(y, 1.);
        vec3 c = mix(vec3(1., .16, .02), vec3(1., .62, .14), smoothstep(0., .6, k)); c = mix(c, vec3(1., .93, .6), smoothstep(.55, 1., k) * smoothstep(.75, .1, y)); gl_FragColor = vec4(c * k * .95, k);
        #include <colorspace_fragment>
      }` });
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0), flame, 5), o = new THREE.Object3D();
  [[-.12, .4, .3, .02], [.1, .46, .32, -.02], [0, .56, .36, -.08], [-.2, .28, .22, .04], [.21, .3, .22, .03]].forEach(([x, h, w, z], i) => { o.position.set(HEARTH + x, .1, ROOM.back + .12 + z); o.scale.set(w, h, 1); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.frustumCulled = false; parent.add(m);
  const lamp = new THREE.PointLight('#ff8a3a', 1.5, 9, 1.6); lamp.position.set(HEARTH, .42, ROOM.back + .5); parent.add(lamp);
  return lamp;
}

/* ---------- erf ---------- */
export const hill = (x, z) => { const r = Math.hypot(x, z), far = smooth(9, 40, r); return -.03 + far * (3.4 * noise(x * .045 + 5, 2, z * .045 + 9) - 1.1) + smooth(35, 120, r) * (9 * noise(x * .018 + 3, 7, z * .018) - 1); };
function yard(parent) {
  const R = 40, S = 80, pos = [], col = [], idx = [];
  for (let i = 0; i <= R; i++) for (let j = 0; j < S; j++) { const r = 190 * (i / R) ** 2.6 + i * .02, a = j / S * tau, x = Math.sin(a) * r, z = Math.cos(a) * r, y = hill(x, z), path = smooth(.75, .3, Math.abs(x - .5 - .5 * Math.sin(z * .4)) + (z < 2.7 ? 9 : 0)), v = noise(x * .6, 3, z * .6);
    pos.push(x, y, z); C.set('#7f9148').lerp(D.set('#a9a552'), v).lerp(D.set('#5f7a45'), .6 * noise(x * .12 + 7, 1, z * .12)).lerp(D.set('#b99b70'), path * .85); if (Math.abs(x) < 3.2 && z > -2.6 && z < 3.6) C.lerp(D.set('#9c8a5e'), .5); col.push(C.r, C.g, C.b); if (i < R) { const p = i * S + j, q = i * S + (j + 1) % S; idx.push(p, p + S, q, q, p + S, q + S); } }
  const land = new THREE.BufferGeometry(); land.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); land.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); land.setIndex(idx); land.computeVertexNormals();
  const m = new THREE.Mesh(land, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1 })); m.receiveShadow = true; parent.add(m);
  // Bomen als wolken van blad, en een laag muurtje rond het erf.
  const crown = (() => { const L = [[new THREE.CylinderGeometry(.09, .16, 1.6, 7).translate(0, .8, 0), '#5d4532']]; for (let i = 0; i < 11; i++) { const a = i * 2.4, r = i ? .42 + .4 * rnd(i * 3) : 0, s = new THREE.IcosahedronGeometry(.42 + .26 * rnd(i), 1), P = s.attributes.position; for (let k = 0; k < P.count; k++) { const q = .74 + .5 * noise(P.getX(k) * 5 + i, P.getY(k) * 5, P.getZ(k) * 5); P.setXYZ(k, P.getX(k) * q, P.getY(k) * q * .9, P.getZ(k) * q); } { const N = s.attributes.normal, v = V(); for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).normalize(); N.setXYZ(k, v.x, v.y, v.z); } } L.push([s.translate(Math.sin(a) * r, 2.05 + .55 * Math.cos(i * 1.7) + (i ? 0 : .5), Math.cos(a) * r), ['#7f8a3e', '#93934a', '#6c7c3b', '#a48f45'][i % 4]]); } return join(L); })();
  const trees = [[-10.5, -12, 1.7], [13, -13, 1.8], [-14, -16, 2], [21, -22, 2.2], [-24, -13, 1.9], [-9, -34, 2.3], [33, -40, 2.5], [-34, -38, 2.6], [15, -46, 2.4]], o = new THREE.Object3D(), skin = matte({ roughness:.95 });
  const T = new THREE.InstancedMesh(crown, skin, trees.length); trees.forEach(([x, z, s], i) => { o.position.set(x, hill(x, z) - .05, z); o.rotation.set(0, i * 1.9, 0); o.scale.set(s, s * (1 + .2 * rnd(i)), s); o.updateMatrix(); T.setMatrixAt(i, o.matrix); }); T.frustumCulled = false; parent.add(T);
  const rock = stone(0, 0, 0, 1, 1, 1, 3), rocks = []; for (let i = 0; i < 150; i++) { const a = -Math.PI / 2 + 1.1 + (Math.floor(i / 2) / 74) * (Math.PI * 1.55) + Math.PI * .32, r = 8.6 + .3 * Math.sin(a * 3), top = i % 2; rocks.push([Math.sin(a) * r, .14 + top * .24, Math.cos(a) * r, a + Math.PI / 2, i]); }
  const W = new THREE.InstancedMesh(join([[rock, '#ffffff']]), matte({ roughness:.95 }), rocks.length); rocks.forEach(([x, y, z, a, i], k) => { o.position.set(x, y, z); o.rotation.set(0, a + (rnd(i) - .5) * .3, 0); o.scale.set(.52 + .1 * rnd(i + 4), .29, .34); o.updateMatrix(); W.setMatrixAt(k, o.matrix); W.setColorAt(k, C.set(['#a39a8a', '#8e867a', '#b3a994'][i % 3])); }); W.frustumCulled = false; parent.add(W);
  const blade = join(Array.from({ length:10 }, (_, n) => { const i = n >> 1, a = i * 2.4 + (n % 2) * Math.PI, h = .07 + .07 * rnd(i), q = new THREE.BufferGeometry(), x = Math.sin(i * 2.4) * .045, z = Math.cos(i * 2.4) * .045; q.setAttribute('position', new THREE.Float32BufferAttribute([x - .009 * Math.cos(a), 0, z + .009 * Math.sin(a), x + .009 * Math.cos(a), 0, z - .009 * Math.sin(a), x * 2, h, z * 2], 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); return [q, ['#97a552', '#b9b264', '#7f9349'][i % 3]]; }));
  const spots = []; for (let i = 0; i < 6000 && spots.length < 1200; i++) { const a = rnd(i) * tau, r = 2.4 + 13 * rnd(i + 900) ** 1.3, x = Math.sin(a) * r, z = Math.cos(a) * r; if (x > -2.7 && x < 2.9 && z > -2.2 && z < 3.2) continue; if (z > 1.8 && Math.abs(x - .5 - .5 * Math.sin(z * .4)) < .6) continue; spots.push([x, z, i]); }
  const G = new THREE.InstancedMesh(blade, matte({ roughness:.95 }), spots.length); spots.forEach(([x, z, i], k) => { o.position.set(x, hill(x, z), z); o.rotation.set(0, i, 0); o.scale.setScalar(.7 + .9 * rnd(i + 2)); o.updateMatrix(); G.setMatrixAt(k, o.matrix); }); G.frustumCulled = false; parent.add(G); return G;
}
function heaven(scene) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ side:THREE.BackSide, depthTest:false, depthWrite:false, fog:false,
    vertexShader:'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader:`varying vec3 d; vec3 hex(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
      void main(){ vec3 v = normalize(d); float h = max(v.y, 0.), l = pow(clamp(dot(normalize(v.xz + 1e-5), vec2(-.85, .1)) * .5 + .5, 0., 1.), 3.);
        vec3 c = mix(mix(hex(238., 190., 158.), hex(255., 214., 150.), l), hex(224., 158., 146.), smoothstep(0., .16, h)); c = mix(c, hex(140., 138., 178.), smoothstep(.1, .45, h)); c = mix(c, hex(78., 98., 160.), smoothstep(.4, .9, h));
        float q = sin(v.x * 9. + sin(v.y * 40.) * .6) * sin(v.y * 34. + v.x * 5.); c = mix(c, hex(255., 206., 176.), smoothstep(.35, 1., q) * smoothstep(.03, .1, h) * smoothstep(.42, .2, h) * .5);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = -10; scene.add(m);
}

/* alles samen. set(k): 0 = alleen de kamer tekenen, 1 = ook het erf. */
export function farmhouse(scene, time) {
  const { left, back, right, front } = ROOM, inn = new THREE.Group(), out = new THREE.Group(), mat = matte({ roughness:.93 }), add = (g, m = mat, cast = false, to = inn) => { const q = new THREE.Mesh(g, m); q.castShadow = cast; q.receiveShadow = true; to.add(q); return q; };
  heaven(scene); scene.add(inn, out);
  const lime = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.95 }), W = right - left, L = front - back, tint = '#c9b08e';
  const dim = (x, y) => { const Y = y + WALL / 2; return .5 + .5 * smooth(0, .5, Y) - .12 * smooth(1.6, WALL, Y); };
  const rear = add(wall(W, WALL, tint, (x, y) => { const X = x + (left + right) / 2; return plaster(X, y, 0) * dim(x, y) * (.55 + .45 * smooth(left, left + .7, X)) * (1 - .55 * Math.exp(-(((X - HEARTH) / .55) ** 2)) * smooth(1.2, 1.5, y + WALL / 2) * smooth(2.3, 1.3, y + WALL / 2)); }), lime); rear.position.set((left + right) / 2, WALL / 2, back);
  // Alles wat de doorsnede tot een hele kamer maakt: hogere wanden, schoorsteenmantel, rechterwand en meer vloer.
  const tall = new THREE.Group(), UP = 4, MORE = ROOM.deep - front; tall.visible = false; inn.add(tall);
  { const w = add(wall(W, UP, tint, (x, y) => plaster(x + (left + right) / 2, y + WALL + UP / 2, 0) * .88), lime, false, tall); w.position.set((left + right) / 2, WALL + UP / 2, back - .02);
    const far = ROOM.deep - back, tone = (x, y) => plaster(4, y, x) * .9, flank = (wide, high, x, y, z, turn) => { const m = add(wall(wide, high, tint, tone, 20, 12), lime, false, tall); m.rotation.y = turn; m.position.set(x, y, z); };
    flank(far, UP, left - .02, WALL + UP / 2, (back + ROOM.deep) / 2, Math.PI / 2); flank(MORE, WALL, left - .02, WALL / 2, front + MORE / 2, Math.PI / 2); flank(far, WALL + UP, right, (WALL + UP) / 2, (back + ROOM.deep) / 2, -Math.PI / 2);
    add(bake((g, { box }) => { box(g, '#d3ba96', HEARTH, (WALL + UP + 1.21) / 2, back + .15, 1.17, WALL + UP - 1.21, .36, .01); box(g, '#5a3822', right - .1, WALL + .06, (back + ROOM.deep) / 2, .2, .16, far, .02); box(g, '#5a3822', left + .02, WALL + .06, (front + ROOM.deep) / 2, .12, .16, MORE, .02); box(g, '#5a3822', right - .015, .07, (back + ROOM.deep) / 2, .035, .14, far, .008); box(g, '#5a3822', left + .015, .07, (front + ROOM.deep) / 2, .035, .14, MORE, .008); for (const z of [1.3, 4.2, 7.1]) box(g, '#6b4429', right - .012, WALL / 2, z, .05, WALL, .14, .01); }), mat, false, tall); }
  // Linkermuur met een gat voor het raam: vier stukken.
  const y0 = 1.1, y1 = 2.22, z0 = 1.54, z1 = 2.66, side = (za, zb, ya, yb) => { const m = add(wall(zb - za, yb - ya, tint, (x, y) => plaster(9, y + (ya + yb) / 2, x + (za + zb) / 2) * dim(0, y + (ya + yb) / 2 - WALL / 2) * (.55 + .45 * smooth(back, back + .7, (za + zb) / 2 - x)), 14, 14), lime); m.rotation.y = Math.PI / 2; m.position.set(left, (ya + yb) / 2, (za + zb) / 2); };
  side(back, z0, 0, WALL); side(z1, front, 0, WALL); side(z0, z1, 0, y0); side(z0, z1, y1, WALL);
  // Dikte van de muren, met de doorsnede in zicht; deze werpen de schaduw van het raam.
  const T = .2, thick = bake((g, { box }) => { const c = '#cdb797'; box(g, c, (left + right) / 2 - T / 2, WALL / 2, back - T / 2 - .003, W + T, WALL, T); const b = (za, zb, ya, yb) => box(g, c, left - T / 2 - .003, (ya + yb) / 2, (za + zb) / 2, T, yb - ya, zb - za); b(back - T, z0, 0, WALL); b(z1, front, 0, WALL); b(z0, z1, 0, y0); b(z0, z1, y1, WALL);
    box(g, '#6f5c49', (left + right) / 2 - .1, -.1, (back + front) / 2 - .1, W + .22, .17, L + .24); });
  add(thick, mat, true);
  const planks = boards(); planks.repeat.set(W / 1.02, L / 2.2); const floor = add(new THREE.PlaneGeometry(W, L).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map:planks, roughness:.62 })); floor.position.set((left + right) / 2, 0, (back + front) / 2);
  { const more = planks.clone(); more.repeat.set(W / 1.02, MORE / 2.2); more.needsUpdate = true; const f = add(new THREE.PlaneGeometry(W, MORE).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map:more, roughness:.62 }), false, tall); f.position.set((left + right) / 2, -.002, front + MORE / 2); }
  const woolly = new THREE.MeshStandardMaterial({ map:plaid(), roughness:1 }), rug = add(blanket(), woolly); rug.position.z = RUG; const low = [floor, rug, add(fringe(), mat), add(masonry(), mat, true), add(bars())]; low[2].position.z = RUG; add(timber(), mat, true); // low: ligt straks onder de pups
  // Haardgat: roet, met een gloed onderin. Daarboven de schoorsteen, tot ver boven de muur.
  const soot = new THREE.MeshBasicMaterial({ vertexColors:true }), glow = (x, y) => Math.exp(-(((x) / .3) ** 2)) * Math.exp(-(((y + .12) / .26) ** 2)); const hole = add(wall(.9, 1.0, '#ff8a3a', (x, y) => .012 + .5 * glow(x, y + .3), 24, 24), soot); hole.position.set(HEARTH, .5, back + .012); hole.receiveShadow = false;
  const stack = bake((g, { box }) => { box(g, '#d3ba96', HEARTH, 1.83, back + .14, 1.16, 1.27, .32, .01); box(g, '#ab937a', HEARTH, 3.6, back + .02, .86, 2.4, .6, .02); box(g, '#8f7a66', HEARTH, 4.82, back + .02, 1.0, .12, .74, .02); for (const s of [-.22, .22]) box(g, '#b0613f', HEARTH + s, 5.02, back + .02, .26, .32, .26, .03); }); add(stack, mat, true);
  low.push(hole, yard(out));
  const sun = new THREE.DirectionalLight('#ffd5a4', 5.0), cool = new THREE.DirectionalLight('#e6dcd8', 1.15), air = new THREE.HemisphereLight('#e8d6c8', '#8a5a3c', 1.2); cool.position.set(2.5, 3, 5);
  sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .004; sun.shadow.radius = 4; scene.add(sun, sun.target, cool, air);
  const lamp = fire(inn, time); scene.fog = new THREE.Fog('#e6b79c', 16, 130);
  return { inn, out, sun, lamp, low, tall };
}
export const RUG = .2;
