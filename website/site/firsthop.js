// De eerste gemotoriseerde vlucht, gezien als afstand: van het eind van de rail tot waar het toestel nu ligt.
// Eén meter is met de neus in het zand; daarna een spoor over het strand, voorbij de vuurtoren, over de oceaan en tot in een ander werelddeel.
// Eén eenheid is vier meter. Tot honderd meter klopt de maat precies, daarna schuift de wereld steeds verder in elkaar.
import * as THREE from 'three';
import { join, noise } from './clay.js';
import { matte } from './studio.js';
import { mist } from './daybreak.js';
import { makeWright } from './wright.js';
import { rail, truck, shed, lighthouse } from './kittyhawk.js';
import { V, calm, clamp, rnd } from './worlds.js';

const K = .25, SUN = V(-.62, .30, -1).normalize(), O = new THREE.Object3D(), C = new THREE.Color(), D = new THREE.Color(), tau = Math.PI * 2;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const way = n => n <= 0 ? 0 : n < 100 ? n * K : 25 + 25 * Math.log(n / 100); // plek van de vlucht langs de x-as
const END = 97, NEWLAND = 306;

/* ---------- land ---------- */
const shore = x => -8.5 + 1.3 * Math.sin(x * .11 + .5) + .5 * Math.sin(x * .29);
const edge = (x, z) => x < 200 ? Math.min((z - shore(x)) * .8, END + 7 * Math.sin(z * .12 + 1) + 2 * Math.sin(z * .4) - x) : x - NEWLAND - 6 * Math.sin(z * .09 + 2) - 2 * Math.sin(z * .33);
function high(x, z) {
  const e = edge(x, z); if (e < 0) return Math.max(-1.6, e * .13);
  const base = .34 * (1 - Math.exp(-e * .34)), lane = smooth(2.4, 7, Math.abs(z)), rough = (noise(x * .5 + 4, 6, z * .5) - .5) * .1 * smooth(1, 3, Math.abs(z)) * smooth(0, 3, e);
  if (x < 200) { const inland = smooth(5, 17, z) * smooth(0, 9, e), hump = noise(x * .15 + 11, 3, z * .13 + 5); return base + rough + inland * (.25 + 2.0 * hump) + 9 * Math.exp(-(((x + 40) / 13) ** 2 + ((z + 2) / 11) ** 2)) * smooth(0, 5, e); }
  const ridge = 1 - Math.abs(noise(x * .06 + 3, 8, z * .09 + 21) * 2 - 1); return base + rough + lane * smooth(2, 14, e) * (ridge ** 2 * 3.4 + .8 * noise(x * .2, 4, z * .2));
}

/* ---------- lucht ----------
   Laag goud bij de zon, ernaast koel blauw. Alles in de verte lost op in dezelfde som. */
const AIR = `uniform vec3 uSun; vec3 hex(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
  vec3 air(vec3 d){ float h = max(d.y, 0.), side = dot(normalize(d.xz + 1e-5), normalize(uSun.xz)) * .5 + .5, near = side * side; near *= near; near *= near;
    vec3 c = mix(mix(hex(172., 200., 206.), hex(255., 216., 158.), near), mix(hex(112., 170., 192.), hex(240., 196., 158.), near), smoothstep(0., .13, h)); c = mix(c, mix(hex(58., 134., 172.), hex(128., 168., 184.), near), smoothstep(.09, .4, h)); c = mix(c, hex(26., 100., 146.), smoothstep(.34, .85, h));
    float s = max(dot(d, uSun), 0.); s *= s; s *= s; s *= s; s *= s; return c + hex(255., 190., 110.) * s * .3; }
  vec3 veil(vec3 c, vec3 w){ vec3 v = w - cameraPosition; float l = length(v); return mix(c, air(normalize(vec3(v.x, .01 * l, v.z))), (1. - exp(-pow(l * .0082, 1.6))) * .97); }`;
function airy(m, u, key, color = '', head = '') {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { before?.call(m, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        q = instanceMatrix * q;
      #endif
      vW = (modelMatrix * q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; ${AIR} ${head}`).replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb = veil(gl_FragColor.rgb, vW);'); };
  m.customProgramCacheKey = () => 'sprong' + key; return m;
}
const sheet = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; draw(c.getContext('2d'), n); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
const wrap = (x, n, a, b, draw) => { for (const p of [0, n, -n]) for (const q of [0, n, -n]) { x.save(); x.translate(a + p, b + q); draw(); x.restore(); } };
// Windribbels en korrels, grijs om 128.
const ripples = () => sheet(512, (x, n) => { x.fillStyle = '#808080'; x.fillRect(0, 0, n, n); x.lineCap = 'round';
  // Ribbels: golvende ruggen met een lichte en een donkere kant, die telkens uitdoven.
  const N = 20, D = x.getImageData(0, 0, n, n), at = D.data; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n * tau, v = j / n * tau, bend = 1.5 * Math.sin(v * 2 + 1.3 * Math.sin(u)) + .7 * Math.sin(v * 5 + u * 2) + .5 * Math.sin(u * 3 - v * 3), w = Math.sin(u * N + bend * 1.6), on = .35 + .65 * smooth(-.5, .6, Math.sin(u * 2 + v + 1) + .7 * Math.sin(v * 3 - u)), q = 128 + 34 * on * (w + .35 * Math.sin(2 * (u * N + bend * 1.6) + .8)), k = (j * n + i) * 4; at[k] = at[k + 1] = at[k + 2] = q; } x.putImageData(D, 0, 0);
  for (let i = 0; i < 5200; i++) { const v = 90 + 90 * rnd(i * 3); x.fillStyle = `rgba(${v},${v},${v},.38)`; x.fillRect(rnd(i) * n, rnd(i + 6000) * n, 1.6, 1.6); } });
const waves = () => sheet(512, (x, n) => { x.fillStyle = '#7a7a7a'; x.fillRect(0, 0, n, n);
  for (let i = 0; i < 900; i++) { const a = rnd(i) * n, b = rnd(i + 900) * n, l = 9 + 26 * rnd(i * 3) ** 2, h = 4 + 8 * rnd(i * 5); wrap(x, n, a, b, () => { const g = x.createLinearGradient(0, -h, 0, h); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.45, 'rgba(255,255,255,.22)'); g.addColorStop(.55, 'rgba(0,0,0,.24)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(0, 0, l, h, (rnd(i * 7) - .5) * .9, 0, tau); x.fill(); }); } });
// Het spoor: twee groeven van de glijders, en de voetstappen van wie ernaast meerende. Rood is de kuil, groen het opgeduwde zand.
const scar = () => sheet(512, (x, n) => { x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.globalCompositeOperation = 'lighter';
  for (const y of [.40, .60]) for (let i = 0; i < 34; i++) { const a = rnd(i + y * 90) * n, l = 50 + 90 * rnd(i * 3), w = 15 + 9 * rnd(i * 7); wrap(x, n, a, y * n + (rnd(i * 5) - .5) * 8, () => { const g = x.createLinearGradient(0, -w, 0, w); g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(.4, 'rgba(255,0,0,.24)'); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.fillRect(-l / 2, -w, l, 2 * w); x.fillStyle = 'rgba(0,255,0,.16)'; x.fillRect(-l / 2, w * .8, l, 6); x.fillRect(-l / 2, -w * .8 - 5, l, 4); }); }
  for (let i = 0; i < 11; i++) { const a = (i + .3 + .3 * rnd(i)) / 11 * n, y = (i % 2 ? .84 : .90) * n + 8 * (rnd(i * 3) - .5); wrap(x, n, a, y, () => { x.rotate((rnd(i * 5) - .5) * .4); x.fillStyle = 'rgba(255,0,0,.75)'; x.beginPath(); x.ellipse(3, 0, 11, 6, 0, 0, tau); x.ellipse(-11, 0, 6, 5, 0, 0, tau); x.fill(); x.fillStyle = 'rgba(0,255,0,.4)'; x.beginPath(); x.ellipse(0, 10, 14, 3, 0, 0, tau); x.fill(); }); } });

function patch(xs, zs) {
  const pos = [], col = [], uv = [], idx = [], n = xs.length;
  zs.forEach((z, j) => xs.forEach((x, i) => {
    const y = high(x, z), e = edge(x, z), wet = 1 - smooth(.6, 2.4, e + (noise(x * .8, 2, z * .8) - .5) * 1.4), green = x < 200 ? smooth(.8, 1.9, y) * smooth(.36, .62, noise(x * .4 + 8, 2, z * .35 + 3)) : 0; pos.push(x, y, z); uv.push(x / 2.6, z / 2.6);
    C.set(x < 200 ? '#dcbd90' : '#e2a765').lerp(D.set(x < 200 ? '#c9a67b' : '#cf8f52'), noise(x * .3, 5, z * .3)).lerp(D.set('#a3985f'), green * .6).lerp(D.set('#8b7459'), wet * .8); col.push(C.r, C.g, C.b);
    if (i < n - 1 && j < zs.length - 1) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const axis = (from, to, step, a, b, grow = 1.16) => { const out = []; for (let v = a; v <= b; v += step) out.push(v); for (let s = step, v = out.at(-1); v < to;) { s *= grow; v = Math.min(to, v + s); out.push(v); } for (let s = step, v = a; v > from;) { s *= grow; v = Math.max(from, v - s); out.unshift(v); } return out; };
// Een strook op de grond langs de hele weg.
function ribbon(x0, x1, step, half, lift, y) { const pos = [], uv = [], idx = []; let i = 0; for (let x = x0; x <= x1; x += step, i++) for (const s of [-1, 1]) { pos.push(x, (y ?? high(x, 0)) + lift, s * half); uv.push(x / 2.4, s * .5 + .5); if (s > 0 && x + step <= x1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx); return g; }

/* ---------- de overkant ---------- */
const palm = () => { const L = []; let p = V(); for (let i = 0; i < 9; i++) { const q = V(Math.sin(i * .16) * i * .11, (i + 1) * .52, 0), m = p.clone().add(q).multiplyScalar(.5), g = new THREE.CylinderGeometry(.095 - i * .004, .12 - i * .004, p.distanceTo(q) * 1.08, 7); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), q.clone().sub(p).normalize())).translate(m.x, m.y, m.z); L.push([g, i % 2 ? '#8a6a48' : '#7a5b3c']); p = q; }
  for (let i = 0; i < 13; i++) { const a = i * 2.4, lift = .5 - .09 * (i % 4), pos = [], idx = []; for (let k = 0; k <= 6; k++) { const t = k / 6, r = t * 1.9, y = p.y + lift * Math.sin(t * 2.2) - 1.15 * t * t, w = .26 * Math.sin(Math.PI * Math.min(1, t * .92 + .08)); for (const s of [-1, 0, 1]) pos.push(p.x + Math.sin(a) * r + Math.cos(a) * w * s, y - Math.abs(s) * w * .55, Math.cos(a) * r - Math.sin(a) * w * s); if (k < 6) for (const s of [0, 1]) { const o = k * 3 + s; idx.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g, ['#5f7a3a', '#748a44', '#51692f'][i % 3]]); } return join(L); };
const tuft = () => join(Array.from({ length:12 }, (_, i) => { const a = i * 2.4, h = .6 + .6 * rnd(i + 40), l = .2 + .5 * rnd(i), x = Math.sin(a), z = Math.cos(a), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x * .08 - z * .022, 0, z * .08 + x * .022, x * .08 + z * .022, 0, z * .08 - x * .022, x * l * .5 + z * .015, h * .62, z * l * .5 - x * .015, x * l, h, z * l], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 0, 2, 1, 2, 3, 1]); return [g, ['#a99a5e', '#bdae70', '#8c8a50'][i % 3]]; }));
function pyramid() { const L = [], S = 22; for (let i = 0; i < S; i++) { const w = 1 - i / S, g = new THREE.BoxGeometry(w * 1.57, 1 / S * 1.01, w * 1.57).translate(0, (i + .5) / S, 0); L.push([g, ['#d8a868', '#cf9c5c', '#e0b478'][i % 3]]); } return join(L); }

export class HopWorld {
  constructor(stage) {
    this.stage = stage; this.shake = 0; this.labels = []; const s = this.scene = new THREE.Scene(), r = stage.r; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    const u = this.u = { uSun:{ value:SUN }, uX:{ value:0 }, uTime:{ value:0 } };
    s.add(new THREE.HemisphereLight('#cbdfe8', '#b08a60', 1.7)); const sun = this.sun = new THREE.DirectionalLight('#ffd6a0', 4.3), fill = new THREE.DirectionalLight('#bcdcec', 1.0); fill.position.set(5, 4, 8); s.add(sun, sun.target, fill);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0005; sun.shadow.normalBias = .012; sun.shadow.radius = 3; Object.assign(sun.shadow.camera, { left:-4.4, right:4.4, top:4, bottom:-4, near:1, far:30 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), new THREE.ShaderMaterial({ side:THREE.BackSide, depthTest:false, depthWrite:false, uniforms:u, vertexShader:'varying vec3 d; void main(){ d = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
      fragmentShader:`varying vec3 d; ${AIR} void main(){ vec3 v = normalize(d), c = air(v); float s = dot(v, uSun), h = v.y, a = atan(v.x, -v.z) * 3.;
        float w = sin(a * 2.1 + 1.3 * sin(h * 38. + a)) * sin(h * 52. + sin(a * 1.7) * 1.6 + 1.); c = mix(c, hex(255., 236., 208.), smoothstep(.25, 1., w) * smoothstep(.03, .1, h) * smoothstep(.42, .16, h) * .42);
        c += vec3(1., .78, .42) * smoothstep(.99965, .9998, s); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }` })); dome.frustumCulled = false; dome.renderOrder = -10; s.add(dome);

    const grain = ripples(), sand = this.sand = airy(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1 }), { ...u, uGrain:{ value:grain } }, 'zand', `{ float l = length(vW - cameraPosition); float a = texture2D(uGrain, vW.xz * .30).r, b = texture2D(uGrain, vW.xz * .055 + .3).r; diffuseColor.rgb *= 1. + (a - .5) * 1.1 * smoothstep(60., 6., l) + (b - .5) * .7; }`, 'uniform sampler2D uGrain;');
    const zs = axis(-70, 90, .8, -13, 14), near = new THREE.Mesh(patch(axis(-160, 112, 1.1, -16, 110), zs), sand), over = new THREE.Mesh(patch(axis(292, 640, 1.6, 294, 440), axis(-190, 90, 1.1, -13, 14)), sand); near.receiveShadow = over.receiveShadow = true; s.add(near, over);
    this.sea(s, u);
    const mark = scar(), decal = (g, m) => { const q = new THREE.Mesh(g, m); q.renderOrder = 1; s.add(q); return q; }, groove = airy(new THREE.MeshStandardMaterial({ map:mark, transparent:true, depthWrite:false, roughness:1, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-6 }), u, 'spoor', 'if (vW.x > uX) discard; { vec2 q = diffuseColor.rg; diffuseColor = vec4(mix(vec3(.10, .045, .018), vec3(.95, .78, .54), q.g / (q.r + q.g + .02)), clamp(q.r * 1.5 + q.g * .9, 0., .8)); }', 'uniform float uX;');
    decal(ribbon(.1, END + 9, .5, .72, .018), groove).receiveShadow = true; decal(ribbon(NEWLAND - 9, 450, .5, .72, .018), groove).receiveShadow = true;

    const skin = airy(matte(), u, 'ding'), leaf = airy(matte({ side:THREE.DoubleSide, roughness:.9 }), u, 'blad'), put = (g, x, z, turn, k = K, y = -.012) => { const m = new THREE.Mesh(g, skin); m.scale.setScalar(k); m.position.set(x, high(x, z) + y, z); m.rotation.y = turn; m.castShadow = m.receiveShadow = true; s.add(m); return m; };
    const E = Math.PI / 2; put(rail(), 0, 0, E); this.truck = put(truck(), -1.15, 0, E); put(shed(7, 11, true), -5.5, -3.5, .75); put(shed(5.4, 8, false), -8.6, -2.3, .6); // naast de startrail, zodat ze samen laten zien waar hij vandaan komt
    this.stakes(s, skin);
    this.light = put(lighthouse(), 47, -6.4, .9, K * .42); this.top = V(47, this.light.position.y + 41 * K * .42, -6.4);
    const crowd = (g, list, mat = leaf) => { const m = new THREE.InstancedMesh(g, mat, list.length); list.forEach(([x, z, k, y = 0], i) => { O.position.set(x, high(x, z) - .03 + y, z); O.rotation.set(0, i * 2.4, 0); O.scale.setScalar(k); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.frustumCulled = false; s.add(m); return m; };
    const spots = []; for (let i = 0; i < 9000 && spots.length < 700; i++) { const x = -32 + 122 * rnd(i * 1.7), z = 4.5 + 20 * rnd(i * 2.3 + 4) ** 1.4; if (high(x, z) > .62 && noise(x * .4 + 8, 2, z * .35 + 3) > .42) spots.push([x, z, .16 + .18 * rnd(i + 6)]); } crowd(tuft(), spots, skin);
    const trees = []; for (let i = 0; i < 400 && trees.length < 34; i++) { const x = 316 + 95 * rnd(i * 3.1), z = -20 + 34 * rnd(i * 5.3); if (Math.abs(z) > 5.5 && noise(x * .09, 2, z * .09) > .45) trees.push([x, z, .8 + .5 * rnd(i)]); } this.palms = crowd(palm(), trees);
    const P = pyramid(); this.old = [[356, -69, 18, .5], [327, -64, 12, .5], [347, -108, 19, .5], [404, -120, 16, .5]].map(([x, z, k, a]) => put(P, x, z, a, k, -1));

    const f = this.plane = makeWright(); f.body.scale.setScalar(K); this.fly = new THREE.Group(); this.fly.add(f.g); s.add(this.fly); f.g.traverse(m => { if (m.isMesh && !m.userData.ghost) m.castShadow = m.receiveShadow = true; });
    const L = []; f.body.traverse(m => { if (m.isMesh && !m.userData.ghost) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) if (a.getZ(i) > 1.2 || a.getY(i) < .2) L.push([a.getY(i) * K, a.getZ(i) * K]); } });
    this.dig = pitch => { const c = Math.cos(pitch), q = Math.sin(pitch); let low = 9; for (const [y, z] of L) low = Math.min(low, y * c - z * q); return low; };
    const heap = new THREE.SphereGeometry(1, 40, 20), H = heap.attributes.position, W = []; for (let i = 0; i < H.count; i++) { const x = H.getX(i), y = H.getY(i), z = H.getZ(i), k = 1 + (noise(x * 3 + 5, y * 3 + 2, z * 3 + 7) - .5) * .5; H.setXYZ(i, x * k * .72, y * k * .13, z * k * .22); C.set('#d4b386').toArray(W, W.length); }
    heap.setAttribute('color', new THREE.Float32BufferAttribute(W, 3)); heap.computeVertexNormals(); this.heap = new THREE.Mesh(heap, sand); this.heap.receiveShadow = this.heap.castShadow = true; this.heap.rotation.y = E; s.add(this.heap);
    this.dust = mist(s, Array.from({ length:18 }, (_, i) => { const a = (rnd(i) - .5) * 2.4; return { from:[(rnd(i + 3) - .5) * 1.6, .02, 0], go:[Math.sin(a) * 1.1, .25 + .3 * rnd(i + 8), Math.cos(a) * .7], size:[.08, .5], pace:.16 + .08 * rnd(i), soft:.3 }; }), { color:'#f3d7ab', shade:'#b08d66', rise:.6 }); this.dust.mesh.rotation.y = E;
    this.reset();
  }
  /* Zee: twee lagen golfjes uit één plaatje, spiegeling van de lucht, schuim langs de kust en het kielzog van een toestel dat gleed. */
  sea(s, u) {
    const pos = [], shoreAt = [], idx = [], xs = axis(-500, 900, 2.4, -20, 330, 1.25), zs = axis(-700, 260, 2.2, -16, 16, 1.25), n = xs.length; zs.forEach((z, j) => xs.forEach((x, i) => { pos.push(x, 0, z); shoreAt.push(clamp(-edge(x, z), -2, 30)); if (i < n - 1 && j < zs.length - 1) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); } }));
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aDeep', new THREE.Float32BufferAttribute(shoreAt, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms:{ ...u, uWave:{ value:waves() } }, vertexShader:'attribute float aDeep; varying float e; varying vec3 vW; void main(){ e = aDeep; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
      fragmentShader:`varying float e; varying vec3 vW; uniform sampler2D uWave; uniform float uTime, uX; ${AIR}
        void main(){ vec2 p = vW.xz; vec3 v = cameraPosition - vW; float l = length(v); v /= l; float t = uTime * .02;
          float a = texture2D(uWave, p * .085 + vec2(t, t * .7)).r - .48, b = (texture2D(uWave, p.yx * .031 - vec2(t * .5, t * .3)).r - .48) * .6 + (texture2D(uWave, mat2(.8, .6, -.6, .8) * p * .17 + t).r - .48) * .6 * smoothstep(80., 15., l), c0 = a + b, fine = 1. / (1. + l * .035);
          vec3 n = normalize(vec3(a * .42 * fine, 1., b * .42 * fine)), r = reflect(-v, n); r.y = abs(r.y); float f = .04 + .96 * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
          vec3 body = mix(hex(112., 184., 172.), hex(24., 104., 122.), smoothstep(0., 6., e)); body = mix(body, hex(10., 72., 98.), smoothstep(5., 26., e)); vec3 c = mix(body * (.72 + c0 * .9), air(r), f * .85);
          float s = max(dot(r, uSun), 0.); c += hex(255., 214., 150.) * (pow(s, 60.) * .35 + pow(s, 500.) * 1.5);
          // Branding: twee schuimlijnen die langzaam aanrollen, en een rand op het zand.
          float w = e * .3 + uTime * .06 + b * 1.6, ph = fract(w), foam = smoothstep(7., 1.5, e) * smoothstep(.0, .06, ph) * smoothstep(.34, .08, ph) * smoothstep(-.16, .3, a + b * .6); foam = max(foam, smoothstep(.55, .1, abs(e - .25 - .2 * sin(uTime * .5 + p.x * .3))) * .9);
          // Kielzog: een V van schuim en een glad spoor tot waar het toestel nu drijft.
          float back = uX - p.x, side = abs(p.y); if (back > -.4 && uX > 90. && e > .1) { float arm = .3 + back * .055 / (1. + back * .012), core = smoothstep(.34 + back * .006, .1, side), v2 = smoothstep(.22 + back * .012, 0., abs(side - arm)); foam = max(foam, (core * (.55 + a) + v2 * (.75 + a * 1.4)) * exp(-back * .006) * smoothstep(-.4, .6, back)); }
          c = mix(c, hex(255., 244., 226.), clamp(foam, 0., 1.) * .9); gl_FragColor = vec4(veil(c, vW), 1.);
          #include <colorspace_fragment>
        }` })); m.frustumCulled = false; s.add(m);
  }
  /* Paaltjes langs het spoor: de eerste tien meter elke meter een stokje, daarna elke tien meter een vlag, en voorbij de honderd elke honderd. */
  stakes(s, skin) {
    const stick = join([[new THREE.CylinderGeometry(.026, .032, .42, 6).translate(0, .19, 0), '#f6ecd8'], [new THREE.CylinderGeometry(.036, .036, .13, 6).translate(0, .36, 0), '#d5352c']]);
    const flag = new THREE.BufferGeometry(); flag.setAttribute('position', new THREE.Float32BufferAttribute([0, .96, 0, 0, .66, 0, -.24, .84, .03, 0, .96, 0, -.24, .84, .03, -.24, .80, .03, 0, .66, 0, -.46, .80, -.01, -.24, .84, .03], 3)); flag.setIndex([0, 1, 7, 7, 1, 0]); flag.computeVertexNormals();
    const post = join([[new THREE.CylinderGeometry(.026, .034, 1.0, 6).translate(0, .47, 0), '#f6ecd8'], [flag, '#dd3227']]);
    const row = (g, list) => { const m = new THREE.InstancedMesh(g, skin, list.length); list.forEach((v, i) => { const x = way(v), z = 1.72; O.position.set(x, high(x, z) - .02, z); O.rotation.set(0, .5 + .2 * (rnd(v) - .5), (rnd(v + 3) - .5) * .08); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.count = 0; s.add(m); return { m, list }; };
    this.pegs = [row(stick, [1, 2, 3, 4, 5, 6, 7, 8, 9]), row(post, [...Array.from({ length:10 }, (_, i) => 10 + 10 * i), ...Array.from({ length:15 }, (_, i) => 200 + 100 * i)])];
  }
  // Camerastand waarin al deze punten net in beeld passen, met perspectief.
  fit(dir, points) {
    const g = this.stage.rect, H = this.stage.H, T = Math.tan(18 * Math.PI / 180), X = T * g.w / H * .95, Y = T * g.h / H * .92, R = V(dir.z, 0, -dir.x).normalize(), U = dir.clone().cross(R); let a = -1e9, b = -1e9, c = -1e9, d = -1e9;
    for (const p of points) { const f = p.dot(dir), x = p.dot(R), y = p.dot(U); a = Math.max(a, x + X * f); b = Math.max(b, -x + X * f); c = Math.max(c, y + Y * f); d = Math.max(d, -y + Y * f); }
    const far = Math.max((a + b) / (2 * X), (c + d) / (2 * Y)), mid = (axis, q) => { let step = far; for (let i = 0; i < 16; i++) { let hi = -1e9, lo = 1e9; for (const p of points) { const e = (p.dot(axis) - q) / Math.max(.01, far - p.dot(dir)); hi = Math.max(hi, e); lo = Math.min(lo, e); } q += hi + lo > 0 ? step : -step; step *= .5; } return q; };
    const look = V().addScaledVector(R, mid(R, (a - b) / 2)).addScaledVector(U, mid(U, (c - d) / 2)), eye = look.clone().addScaledVector(dir, far), q = V(0, 0, 0).addScaledVector(dir, far * .5); return { look:eye.sub(q), d:far * .5 };
  }
  reset() { this.n = 0; this.x = 0; this.go = 0; }
  set(n) { this.n = n; }
  update(now, dt) {
    const still = calm(), t = still ? 2 : now, k = r => still || !dt ? 1 : 1 - Math.exp(-dt * r), n = this.n, goal = way(n);
    this.go += ((n ? 1 : 0) - this.go) * k(n ? 4 : 7); if (!n && this.go < .002) this.go = 0; this.x += (goal - this.x) * k(3.2); if (Math.abs(goal - this.x) < .004) this.x = goal;
    const go = this.go, x = mix(-1.15, this.x + .12, go), left = Math.abs(goal - this.x), up = go * Math.min(1.5, left * .22), air = smooth(.02, .5, up), dive = n ? (1 - smooth(1.6, 3.4, n)) * smooth(.75, 1, go) * (1 - air) : 0, e = edge(x, 0), afloat = smooth(.3, -.6, e) * go, bob = still ? 0 : Math.sin(now * 1.1);
    const pitch = mix(.38, .28, clamp(n - 1)) * dive - air * .1 + afloat * (1 - air) * (.05 + .02 * bob), base = mix(high(x, 0), .02 + .02 * bob, afloat), floor = mix(.08, .0, smooth(0, .25, go)), roll = air * Math.sin(t * 1.6) * .06 + (1 - air) * go * (1 - dive) * (-.05 + afloat * .035 * bob) + dive * .05;
    this.fly.position.set(x, base + floor + up + dive * (-.15 - this.dig(pitch)) + (1 - air) * go * (1 - dive) * .05, 0); this.fly.rotation.set(pitch, Math.PI / 2, roll, 'YXZ');
    this.u.uX.value = go > .3 ? x - .1 : -9; this.u.uTime.value = t;
    this.power = (this.power ?? 0) + ((n ? air : .3) - (this.power ?? 0)) * k(2); this.plane.spin(still ? .5 : (this.turn = (this.turn || 0) + dt * 26 * this.power)); this.plane.haze(still ? 0 : smooth(.4, .9, this.power));
    this.truck.position.x = mix(-1.15, -.16, go); this.heap.visible = this.dust.mesh.visible = dive > .02; this.dust.uniforms.power.value = still ? 0 : dive; this.dust.uniforms.time.value = t; const nose = x + 3.05 * K * Math.cos(pitch); this.heap.position.set(nose, high(nose, 0) - .02, 0); this.heap.scale.set(1, Math.max(.01, dive), 1); this.dust.mesh.position.copy(this.heap.position);
    this.sun.target.position.set(x, base + .2, .6); this.sun.position.copy(this.sun.target.position).addScaledVector(SUN, 15);
    const far = x > 200; this.palms.visible = x > 230; for (const p of this.old) p.visible = x > 200; this.light.visible = !far;
    /* Camera: van opzij zolang de hele vlucht in beeld past; daarna schuin van voren, zodat het spoor achter het toestel naar de verte loopt. */
    const g = this.stage.rect, wide = g.w / g.h, X = this.x * go, slim = smooth(1.45, .62, wide), turn = smooth(mix(1.6, .5, slim), mix(28, 3.4, slim), X), away = smooth(60, 420, X), T = Math.tan(18 * Math.PI / 180);
    const phi = mix(mix(.62, .5, go), mix(1.0, 1.2, slim), turn), rise = mix(mix(.17, mix(.2, .27, smooth(1, 14, X)), go), mix(.25, .2, away) + .05 * slim, turn), dir = V(Math.sin(phi), rise, Math.cos(phi)).normalize();
    // Van opzij: rail en toestel passen er samen in. Schuin: het toestel vult een vast deel van de breedte, hoe smal het beeld ook is.
    const span = mix(3.5, X * .9 * Math.cos(phi) / .878 + mix(4.1, 3.3, slim), go), fit = Math.max(span / (2 * T * .92 * wide), mix(2.5, 3.4, go) / (2 * T * .9)) + mix(0, .4, go);
    const thin = smooth(.85, .55, wide), tall = smooth(24, 50, X) * (1 - .7 * slim * slim), part = mix(mix(.36, .58, slim), .7, thin) * (1 - .16 * tall), by = Math.max(1.35 / part / (T * wide), 7.2), half = by * T, off = mix(.25, .03, thin) * half * wide / Math.cos(phi), d = mix(fit, by + off * dir.x, turn);
    const look = V(mix(x + .1, mix(X / 2 + .1, X - off, turn), go), mix(high(0, 0) + .42, mix(.75, .45 + mix(mix(.2, .06, slim), .34, thin) * half + 1.8 * tall * (1 - thin) - off * dir.y, turn), go), 0);
    this.pose = { look, dir, d, snap:calm() ? 5 : 9 };
    // Zolang het strand duurt: schuurtje, startrail en toestel samen in beeld. Eerst van opzij, dan steeds meer van voren en van boven, met het hele spoor erachter.
    const beach = 1 - smooth(46, 72, X); this.light.traverse(o => { if (o.isMesh) o.castShadow = beach <= 0; }); if (beach > 0) {
      const m = Math.max(x, 0), swing = smooth(0, 11, m), p = mix(mix(.42, .92, slim), mix(1.0, 1.33, slim), swing), e = mix(mix(.27, .46, slim), mix(.36, .44, slim), swing), at = V(Math.sin(p) * Math.cos(e), Math.sin(e), Math.cos(p) * Math.cos(e)), L = 1.5, y = high(x, 0);
      const pts = [V(x + .95, y, L), V(x + .95, y, -L), V(x + .7, y + .95 + up, L), V(x - .7, y + .95 + up, -L), V(x - .4, y, 1.6), V(-4.4, .1, 0), V(0, .5, 1.72), V(-4.6, 1.1, -3), V(mix(-5.6, -6.2, swing), .3, -3.6)];
      // Ruim voordat hij langs de vuurtoren komt, maakt het beeld daar al plaats voor: zo schuift die heel en rustig binnen.
      const near = smooth(37, 47, m) * mix(1, .55, smooth(.62, .45, wide)); if (near > 0) for (const [h, a] of [[0, -1], [0, 2.2], [1, 0]]) pts.push(V(x + .95, y, -L).lerp(V(this.top.x, h ? this.top.y + .3 : 0, this.top.z - a), near));
      const f = this.fit(at, pts); this.pose.look = look.lerp(f.look, beach); this.pose.dir = dir.lerp(at, beach).normalize(); this.pose.d = mix(d, f.d, beach); }
    // Steekt de top van de vuurtoren boven het beeld uit, dan kijkt de camera net zoveel verder omhoog.
    if (X > 30 && !far) { const q = this.pose, f = q.dir.clone().negate(), R = V(-f.z, 0, f.x).normalize(), U = R.clone().cross(f), eye = q.look.clone().addScaledVector(q.dir, q.d), to = this.top.clone().sub(eye), deep = to.dot(f);
      const v = to.dot(U) / deep, u = Math.abs(to.dot(R)) / deep / (T * g.w / g.h * (g.h / this.stage.H)), edge = T * .86 * g.h / this.stage.H, tip = (Math.atan(v) - Math.atan(edge)) * smooth(1.25, 1.02, u);
      if (deep > 1 && tip > 0) { const a = Math.min(.16, tip); f.multiplyScalar(Math.cos(a)).addScaledVector(U, Math.sin(a)); q.look = eye.clone().addScaledVector(f, q.d); q.dir = f.negate(); } }
    for (const { m, list } of this.pegs) { let c = 0; while (c < list.length && way(list[c]) <= this.x * go + .03) c++; m.count = c; m.visible = c > 0; }
  }
  view() { return this.pose; }
}
