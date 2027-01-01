// Een houten reddingsboot op een stille zee, vlak voor de zon opkomt. Elke hond van de gok zit er veilig in.
// Past het niet meer in één boot, dan liggen er meer boten, tot de zee vol is en de ochtend echt begint.
import * as THREE from 'three';
import { join, orb, place, wire, noise } from './clay.js';
import { pom, dogMatte } from './animals.js';
import { plaid } from './scenery.js';
import { matte } from './studio.js';
import { V, calm, clamp, rnd } from './worlds.js';
import { Water, mist, smokePiece } from './daybreak.js';
import { ruis, RUIS } from './ruis.js';

const cache = new Map(), once = (key, make) => () => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k, tau = Math.PI * 2;
const O = new THREE.Object3D(), C = new THREE.Color();

/* ---------- de boot: aan beide kanten spits, gebouwd van overlappende planken ---------- */
const LONG = 4.5, WIDE = 1.72, BENCH = .6;
const beam = z => WIDE * Math.max(0, 1 - Math.abs(z / LONG) ** 2.3) ** .72, sheer = z => .98 + .55 * Math.abs(z / LONG) ** 2.6, keel = z => -.42 + .62 * Math.abs(z / LONG) ** 5;
const skin = (z, v, out = 0) => [(beam(z) * Math.sin(v * 1.5) ** .72 + out), keel(z) + (sheer(z) - keel(z)) * v ** 1.3, z * (1 + .035 * v)];
// Halve breedte van de romp op een hoogte, zodat een bank precies binnen de planken past.
const room = (z, y) => skin(z, clamp((y - keel(z)) / (sheer(z) - keel(z))) ** (1 / 1.3))[0] - .09;
const WHITE = new THREE.Color('#e9ebe3'), TEAK = new THREE.Color('#9a6238'), INSIDE = new THREE.Color('#b07c4c'), WET = new THREE.Color('#4f6a66');
function planks(stations, strakes, inside = true) {
  const pos = [], clr = [], idx = [];
  const sheet = (rows, color, flip) => {
    const at = pos.length / 3, n = rows[0].length;
    rows.forEach((row, j) => row.forEach((p, i) => { pos.push(...p); const c = color(p, j, i); clr.push(c.r, c.g, c.b); if (j < rows.length - 1 && i < n - 1) { const a = at + j * n + i, b = a + n; flip ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); } }));
  };
  const zs = Array.from({ length:stations + 1 }, (_, i) => -LONG * Math.cos(i / stations * Math.PI));
  for (const s of [-1, 1]) {
    const side = (v, out) => zs.map(z => { const [x, y, q] = skin(z, v, out * Math.min(1, beam(z) * 3)); return [s * x, y, q]; });
    for (let j = 0; j < strakes; j++) {
      const top = j === strakes - 1, v0 = j / strakes, v1 = (j + 1) / strakes, tone = .95 + .07 * rnd(j + 5);
      const paint = (p, r) => C.copy(top ? TEAK : WHITE).multiplyScalar(tone * (r === 0 ? .5 : r === 1 ? .86 : 1)).lerp(WET, .75 * smooth(.16, -.02, p[1]) * (top ? 0 : 1));
      if (strakes > 1) sheet([side(v0, 0), side(v0 + .002, .045), side(v0 + .05, .042), side(v1, .012)], paint, s > 0);
      else sheet([side(.3, 0), side(.84, 0), side(.85, .02), side(1, .04)], (p, r) => C.copy(r > 1 ? TEAK : WHITE).multiplyScalar(r ? 1 : .6), s > 0);
    }
    // Binnenkant: warm hout dat naar de bodem donkerder wordt.
    if (inside) sheet([0, .2, .4, .6, .8, 1].map(v => side(Math.max(.02, v), -.07)), p => C.copy(INSIDE).multiplyScalar(.3 + .62 * smooth(-.1, 1.05, p[1]) + .1 * (noise(p[0] * 3, p[1] * 16, p[2] * 1.2) - .5)), s < 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const plank = (x, y, z, w, h, d) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const ROWS = [[3.02, 1], [1.95, 2], [.78, 3], [-.44, 3], [-1.66, 3], [-2.8, 2]];
const rail = (s, out = 0, lift = 0) => Array.from({ length:25 }, (_, i) => { const z = -LONG * Math.cos(i / 24 * Math.PI), [x, y, q] = skin(z, 1, out); return [s * (beam(z) < .02 ? 0 : x), y + lift, q]; });
const hull = once('romp', () => {
  const L = [[planks(44, 8), null]], wood = ['#b98350', '#a87344', '#c28d5a', '#b07a4a'];
  for (const s of [-1, 1]) {
    L.push([wire(rail(s, -.02, .02), .068, 7, 90), '#7d4a2a', { gloss:.35 }]);
    // Spanten langs de binnenkant.
    for (let i = 0; i < 15; i++) { const z = -3.5 + i * .5; L.push([wire([.25, .45, .65, .85, .99].map(v => { const [x, y, q] = skin(z, v, -.085); return [s * x, y, q]; }), .034, 5, 10), '#8f5c34']); }
    // Het reddingskoord hangt in lussen langs de romp.
    const n = 9; for (let i = 0; i < n; i++) { const a = -3.5 + i * 7 / n, b = a + 7 / n, p = []; for (let k = 0; k <= 6; k++) { const t = k / 6, z = mix(a, b, t), v = .9 - .3 * Math.sin(t * Math.PI), [x, y, q] = skin(z, v, .085); p.push([s * x, y, q]); } L.push([wire(p, .027, 6, 16), '#d8c08c'], ...[p[0], p[6]].map(q => [orb(...q, .05, .05, .05, undefined, 8), '#c9a04e', { gloss:.6 }])); }
  }
  for (const s of [-1, 1]) L.push([wire([-.1, .2, .5, .8, 1.06].map(v => { const z = s * LONG; return [0, keel(z) + (sheer(z) - keel(z)) * v, z * (1 + .035 * v) + s * .02]; }), .085, 8, 20), '#7d4a2a', { gloss:.3 }]);
  // Vloer en banken, elk uit twee planken.
  for (let i = -3; i <= 3; i++) L.push([plank(i * .27, .0 + .02 * Math.abs(i), 0, .245, .05, 6.6 - Math.abs(i) * .7), new THREE.Color(wood[(i + 8) % 4]).multiplyScalar(.5)]);
  ROWS.forEach(([z], i) => { const w = 2 * Math.min(room(z - .3, BENCH - .08), room(z + .3, BENCH - .08)); for (const k of [-1, 1]) L.push([plank(0, BENCH - .04, z + k * .16, w - .06, .075, .3), wood[(i * 2 + k + 4) % 4]]); for (const s of [-1, 1]) L.push([plank(s * w * .16, BENCH * .5 - .02, z, .09, BENCH - .1, .24), '#7a4e2c']); });
  // Lantaarn op een paaltje achterin.
  L.push([new THREE.CylinderGeometry(.04, .05, 1.9, 8).translate(0, 1.55, -3.72), '#7d4a2a'], [wire([[0, 2.45, -3.72], [0, 2.62, -3.6], [0, 2.6, -3.42], [0, 2.5, -3.4]], .022, 6, 14), '#3d4148', { gloss:.6 }]);
  L.push([new THREE.CylinderGeometry(.15, .17, .06, 12).translate(0, 2.0, -3.4), '#3d4148', { gloss:.6 }], [new THREE.ConeGeometry(.2, .15, 12).translate(0, 2.43, -3.4), '#3d4148', { gloss:.6 }]);
  for (let i = 0; i < 4; i++) { const a = i * tau / 4 + .4; L.push([new THREE.CylinderGeometry(.012, .012, .36, 5).translate(Math.sin(a) * .14, 2.19, -3.4 + Math.cos(a) * .14), '#3d4148']); }
  return join(L);
});
// Kurken reddingsboei aan de boeg, zonder naam.
const buoy = once('boei', () => {
  const g = new THREE.TorusGeometry(.33, .105, 14, 40), P = g.attributes.position, c = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { const a = (Math.atan2(P.getY(i), P.getX(i)) / tau * 4 + 4.5) % 1; C.set(Math.abs(a - .5) < .17 ? '#c8402f' : '#f4efe2').toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return join([[g, null]]);
});
// Geruite deken over een bank.
const blanket = once('deken', () => {
  const g = new THREE.PlaneGeometry(1, 1, 22, 26), P = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < P.count; i++) {
    const u = P.getX(i), v = P.getY(i) * 1.7, over = Math.max(0, Math.abs(v) - .48), z = Math.sign(v) * Math.min(.48 + over * .12, Math.abs(v)) + .03 * Math.sin(u * 17) * over * 3;
    P.setXYZ(i, u * 1.02 + .03 * Math.sin(v * 7), .03 - over * .95 + .012 * Math.sin(u * 21 + v * 5), z); uv.setXY(i, u * .62 + .5, v * .62 + .5);
  }
  g.computeVertexNormals();
  return g;
});
// Voor verder weg: een eenvoudige boot, en een bootje met honden van een paar vlakken.
const COATS = ['#d5843c', '#efe2cc', '#6a6474', '#a9643c', '#cfae82'];
const coat = i => COATS[(i * 2 + Math.floor(i / 5)) % 5];
const seats = ROWS.flatMap(([z, n], r) => Array.from({ length:n }, (_, i) => [(i - (n - 1) / 2) * (n === 2 ? 1.02 : .96), z + (n === 3 && i === 1 ? .1 : 0) + .05 * Math.sin(r * 5 + i * 3)]));
// De volgorde is los gekozen: er is geen klein aantal waarbij een rij of hoekje precies vol lijkt.
const ORDER = [3, 2, 8, 6, 0, 10, 5, 12, 9, 7, 1, 11, 4, 13], SEATS = ORDER.map(i => seats[i]), FULL = SEATS.length;
const simple = once('eenvoudig', () => join([[planks(14, 4), null], ...[-1, 1].map(s => [wire(rail(s, -.02, .02), .07, 4, 18), '#7d4a2a']), ...ROWS.map(([z]) => [plank(0, BENCH - .04, z, 2 * Math.min(room(z - .3, BENCH - .08), room(z + .3, BENCH - .08)), .08, .62), '#b07a4a'])]));
const rough = once('ruw', () => join([[planks(7, 1, false), null], [new THREE.CircleGeometry(1, 8).rotateX(-Math.PI / 2).scale(WIDE * .86, 1, LONG * .86).translate(0, .5, 0), '#8c5f3a']]));
const morsel = (i, fine) => { const [x, z] = SEATS[i], c = coat(i); return fine ? [[new THREE.IcosahedronGeometry(.36).translate(x, BENCH + .36, z), c], [new THREE.IcosahedronGeometry(.25).translate(x, BENCH + .88, z + .2), C.set(c).clone().multiplyScalar(1.12)], ...[-1, 1].map(s => [new THREE.TetrahedronGeometry(.11).translate(x + s * .15, BENCH + 1.12, z + .16), C.set(c).clone().multiplyScalar(.8)])] : [[new THREE.OctahedronGeometry(.42).scale(.9, 1.35, .9).translate(x, BENCH + .5, z), c]]; };
const seated = (boat, dog) => join([[boat, null], ...SEATS.map(([x, z], i) => { const g = dog.clone(), c = g.attributes.color, t = C.set(coat(i)); for (let k = 0; k < c.count; k++) c.setXYZ(k, c.getX(k) * t.r, c.getY(k) * t.g, c.getZ(k) * t.b); return [place(g, x, BENCH, z, 1.02, 1.02, 1.02, [0, turn(i), 0]), null]; })]);
const turn = i => (rnd(i * 3 + 2) - .5) * .9 - SEATS[i][0] * .12;
const near = once('vol0', () => seated(simple(), pom(2))), far = once('vol1', () => join([[rough(), null], ...SEATS.flatMap((_, i) => morsel(i, true))])), speck = once('vol2', () => join([[rough(), null], ...SEATS.flatMap((_, i) => morsel(i, false))]));

/* ---------- waar de boten liggen: van dichtbij naar de horizon ---------- */
const MOST = 560, EXACT = 160;
const berths = once('ligplaats', () => {
  const list = [[0, 0, -.42]], all = [];
  for (let j = -60; j < 3; j++) for (let i = -40; i <= 40; i++) {
    const k = i * 71 + j * 13, x = (i + rnd(j * 7 + 1)) * 7.8 + (rnd(k) - .5) * 1.8, z = j * 9.8 + (rnd(k + 3) - .5) * 2.6;
    if (Math.hypot(x / 7.4, z / 11.5) < 1 || z > 6 || Math.abs(x) > 24 + (6 - z) * .62) continue;
    all.push([x, z, -.42 + (rnd(k + 7) - .5) * .8, Math.hypot(x * 1.5, z > 0 ? z * 3 : z * .46) + rnd(k + 9) * 4]);
  }
  return list.concat(all.sort((a, b) => a[3] - b[3])).slice(0, MOST);
});
export const boatPieces = [hull, buoy, blanket, simple, () => pom(0), () => pom(1), () => pom(2), near, far, speck, berths, smokePiece];

/* ---------- lucht ---------- : parelgroen en zacht perzik; hoe meer boten, hoe verder de ochtend */
function dawn(scene) {
  const uniforms = { time:{ value:0 }, day:{ value:0 }, dip:{ value:0 }, sun:{ value:V(-.17, .02, -1).normalize() }, ruis };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, uniforms,
    vertexShader:'varying vec3 dir; void main(){ dir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform vec3 sun; uniform float time, day, dip; ${RUIS} ${SKY}
      void main(){ vec3 d = normalize(normalize(dir) + vec3(0., dip, 0.)), c = heaven(d); gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h2(gl_FragCoord.xy * .013) - .5) / 255.; }` }));
  m.frustumCulled = false; m.renderOrder = 10; scene.add(m);
  return uniforms;
}
const SKY = `vec3 hex(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
  vec3 haze(vec3 d){ float near = pow(max(dot(normalize(d.xz + 1e-5), normalize(sun.xz)) * .5 + .5, 0.), 22.); return mix(mix(hex(112., 160., 164.), hex(168., 206., 204.), day), mix(hex(244., 206., 172.), hex(255., 228., 196.), day), near); }
  vec3 heaven(vec3 d){ float h = max(d.y, 0.); vec3 c = haze(d);
    c = mix(c, mix(hex(104., 166., 170.), hex(150., 210., 216.), day), smoothstep(.0, .13, h)); c = mix(c, mix(hex(44., 104., 122.), hex(86., 164., 190.), day), smoothstep(.08, .34, h)); c = mix(c, mix(hex(14., 48., 70.), hex(40., 112., 150.), day), smoothstep(.28, .85, h));
    vec2 q = vec2(atan(d.x, -d.z) * 2.6, h * 24.); float s = smoothstep(.5, .74, fbm(q + vec2(time * .004, 1.))) * smoothstep(.01, .05, h) * smoothstep(.34, .1, h); c = mix(c, mix(hex(190., 176., 168.), hex(255., 226., 196.), .35 + .65 * day), s * .55);
    float a = acos(clamp(dot(d, sun), -1., 1.)); c += hex(255., 196., 130.) * (.34 * exp(-a * 9.) + .16 * exp(-a * 2.6)) * (.7 + .5 * day) + hex(255., 236., 196.) * 1.3 * smoothstep(.027, .023, a) * step(0., d.y);
    return c; }`;

/* ---------- de wereld ---------- */
export class LifeboatWorld {
  constructor(stage) {
    this.stage = stage; this.shake = 0; this.labels = [];
    const s = this.scene = new THREE.Scene(); s.userData.shadows = THREE.PCFSoftShadowMap; s.fog = new THREE.Fog('#c3cdc4', 70, 460);
    this.air = dawn(s);
    this.ripple = { value:new THREE.Vector2(1, 1) };
    this.water = new Water(s, { uniforms:{ sun:this.air.sun, day:this.air.day, scale:this.ripple }, head:'uniform vec3 sun; uniform float day; uniform vec2 scale;' + SKY, grid:'w.xz * vec2(1.5, 2.3) / scale.x', glsl:`
      c = mix(c, mix(hex(6., 44., 54.), hex(40., 138., 150.), day), .34 - .2 * edge); c = mix(c, haze(-v), smoothstep(26., 210., far / scale.y) * .96);` });
    s.add(new THREE.HemisphereLight('#bfe6e6', '#3d5a5c', 1.5));
    const sun = this.sun = new THREE.DirectionalLight('#ffe2bd', 3.1), rim = new THREE.DirectionalLight('#ffc999', 2.2);
    sun.position.set(-7.5, 8.5, 6.5); rim.position.set(-4, 3.4, -9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.shadow.radius = 4;
    Object.assign(sun.shadow.camera, { left:-5, right:5, top:5, bottom:-5, near:1, far:26 }); s.add(sun, rim);
    const paint = matte({ side:THREE.DoubleSide }), boat = this.boat = new THREE.Group(); s.add(boat);
    const put = (parent, g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; parent.add(o); return o; };
    put(boat, hull(), paint);
    const ring = put(boat, buoy(), paint), [bx, by, bz] = skin(2.5, .8, .15); ring.position.set(bx, by, bz); ring.rotation.set(-.1, 1.12, 0);
    const cover = put(boat, blanket(), new THREE.MeshStandardMaterial({ map:plaid(), side:THREE.DoubleSide, roughness:.95 })); cover.position.set(-.5, BENCH, -2.8); cover.rotation.y = .06;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(.085, 12, 10).scale(1, 1.35, 1).translate(0, 2.17, -3.4), new THREE.MeshBasicMaterial()); lamp.material.color.setRGB(3.2, 2, .9); boat.add(lamp);
    const glow = this.glow = new THREE.PointLight('#ffb466', 9, 7, 1.7); glow.position.set(0, 2.1, -3.1); boat.add(glow);
    // Honden in de voorste boot; de eenvoudige honden geven alleen schaduw.
    this.lively = { value:1 }; const fur = this.fur = dogMatte(stage.time, this.lively);
    const crew = (parent, g, cap, m = fur) => { const o = new THREE.InstancedMesh(g, m, cap); o.frustumCulled = false; for (let i = 0; i < cap; i++) o.setColorAt(i, C.set(coat(i))); parent.add(o); return o; };
    this.fine = crew(boat, pom(0), 4); this.pack = crew(boat, pom(1), FULL); this.fine.receiveShadow = this.pack.receiveShadow = true;
    this.shade = crew(boat, pom(2), FULL, new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false })); this.shade.castShadow = true;
    // De laatste boot is nog niet vol.
    this.tail = new THREE.Group(); s.add(this.tail); const spare = new THREE.Mesh(simple(), paint); this.tail.add(spare); this.late = crew(this.tail, pom(2), FULL);
    const bob = matte({ side:THREE.DoubleSide }, { key:'dein', uniforms:{ uT:stage.time, uL:this.lively }, head:'uniform float uT, uL;\n', body:'float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z; transformed.y += (.05 * sin(uT * .9 + ph) + position.x * .03 * sin(uT * .7 + ph * 2.)) * uL;' });
    const fleet = (g, cap) => { const o = new THREE.InstancedMesh(g, bob, cap); o.frustumCulled = false; s.add(o); return o; };
    this.fleet = [[fleet(near(), 4), 1], [fleet(far(), 48), 5], [fleet(speck(), MOST), 49]];
    this.water.mesh.scale.set(3, 1, 3);
    this.low = mist(s, Array.from({ length:18 }, (_, i) => ({ from:[(rnd(i) - .5) * 70, .6, -24 - 34 * rnd(i + 5)], go:[3, 0, 0], size:[5, 10], pace:.01 + .007 * rnd(i), soft:.34 })), { color:'#e8ded0', shade:'#7fb0b2', rise:.05 });
    this.grow = new Float32Array(FULL); this.reset();
  }
  warm(r, cam) { return this.water.warm(r, cam); }
  reset() { this.n = this.seen = 0; this.grow.fill(0); this.grow[0] = 1; this.key = ''; this.day = 0; this.frame = null; }
  set(n) { this.n = n; }
  update(now, dt) {
    const still = calm(), t = still ? 3 : now, k = rate => still || !dt ? 1 : 1 - Math.exp(-dt * rate), n = Math.max(1, this.n), many = n / FULL;
    this.lively.value = still ? 0 : 1;
    const fleet = this.boats = Math.min(MOST, Math.ceil(many <= EXACT ? many : EXACT * (many / EXACT) ** .106)), whole = fleet > 1 ? FULL : n;
    this.day += (clamp(Math.log10(n) / 9) - this.day) * k(2.5); this.air.day.value = this.day; this.air.sun.value.set(-.17, .012 + .05 * this.day, -1).normalize();
    this.air.time.value = this.water.uniforms.time.value = this.low.uniforms.time.value = t;
    // Deinen op stil water.
    const [, , yaw] = berths()[0]; this.boat.position.y = .04 * Math.sin(t * .8); this.boat.rotation.set(.012 * Math.sin(t * .63), mix(yaw, -.13, this.slim || 0), .018 * Math.sin(t * .74 + 1));
    let moving = false; for (let i = 0; i < FULL; i++) { const want = i < whole ? 1 : 0, g = this.grow[i]; if (g !== want) { moving = true; this.grow[i] = still || Math.abs(want - g) < .01 ? want : g + Math.sign(want - g) * Math.min(Math.abs(want - g), dt * (3.4 - .12 * i)); } }
    this.water.hide = [this.fine, this.pack, this.shade, this.fleet[2][0], ...fleet > 24 ? [this.fleet[0][0], this.fleet[1][0]] : []]; this.pack.geometry = pom(fleet > 3 ? 2 : 1);
    const last = fleet > 1 && fleet <= 40 ? n - (fleet - 1) * FULL : FULL, key = [whole, fleet, last].join();
    if (moving || key !== this.key) {
      this.key = key; const close = whole <= 4 && this.grow.every((g, i) => i < 4 || !g);
      this.fine.visible = close; this.pack.visible = !close;
      const lay = (m, i, g, hop) => { const [x, z] = SEATS[i]; O.position.set(x, BENCH + hop, z); O.rotation.set(0, turn(i), 0); O.scale.setScalar(Math.max(1e-4, 1.02 * g)); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
      for (const m of [this.fine, this.pack, this.shade]) { for (let i = 0; i < m.instanceMatrix.count; i++) { const g = this.grow[i]; lay(m, i, clamp(g * 1.6), .5 * Math.sin(g * Math.PI)); } m.instanceMatrix.needsUpdate = true; }
      const list = berths(), part = last < FULL; this.tail.visible = part; if (part) { const [x, z, a] = list[fleet - 1]; this.tail.position.set(x, 0, z); this.tail.rotation.y = a; for (let i = 0; i < FULL; i++) lay(this.late, i, i < last ? 1 : 0, 0); this.late.count = last; this.late.instanceMatrix.needsUpdate = true; }
      const end = part ? fleet - 1 : fleet; const busy = fleet > 24; for (const [j, [m, start]] of this.fleet.entries()) { const from = busy && j === 1 ? 1 : start, cap = busy && !j ? 0 : j === 1 ? 49 - from : m.instanceMatrix.count, c = clamp(end - from, 0, cap); for (let i = 0; i < c; i++) { const [x, z, a] = list[from + i]; O.position.set(x, 0, z); O.rotation.set(0, a, 0); O.scale.setScalar(1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.count = c; m.visible = c > 0; m.instanceMatrix.needsUpdate = true; }
    }
  }
  // De camera gaat zo ver weg dat de boten erin passen. Bij heel veel boten loopt de vloot door tot de horizon.
  view() {
    const { rect:g, H, cam } = this.stage, portrait = !this.n, n = this.boats, tan = Math.tan(cam.fov * Math.PI / 360) * .92 / H, tx = tan * g.w, ty = tan * g.h;
    if (this.frame && this.frame.w === g.w && this.frame.h === g.h && this.frame.n === (portrait ? 0 : n)) return this.frame;
    let look, dir, d;
    const slim = this.slim = smooth(.62, .3, g.w / g.h); let high;
    if (portrait) { high = 1.6; look = V(-.55, 1.25, .9); dir = V(.16, .15, 1); d = Math.max(1.75 / ty, 1.25 / tx); }
    else {
      // De voorste boeg blijft onderin en de horizon bovenin; de camera gaat omhoog tot de boten ernaast ook passen.
      const pitch = .225, list = berths(), m = Math.min(n, slim > .5 ? 3 : 12), c = Math.cos(pitch), s = Math.sin(pitch), low = Math.tan(pitch + Math.atan(ty) * mix(.78, .36, slim));
      let lo = 0, hi = 0, h = 4.6, back; for (let i = 0; i < m; i++) { lo = Math.min(lo, list[i][0]); hi = Math.max(hi, list[i][0]); }
      const mid = (lo + hi) / 2, fits = () => { back = 3.6 + (h + .4) / low; for (let i = 0; i < m; i++) { const [x, z] = list[i]; if (Math.abs(x - mid) + (i ? 2.9 : mix(2.5, 2, slim)) > tx * (h * s + (back - z - 1.5) * c)) return false; } return true; };
      while (!fits() && h < 90) h *= 1.04;
      h *= Math.max(1, n / 12) ** .13; fits(); high = h; d = back * 1.05; dir = V(0, s, c); look = V(mid, h, back).addScaledVector(dir, -d);
    }
    this.air.dip.value = high / Math.max(300, d * 6); this.ripple.value.set(clamp(d / 20, 1, 4), clamp(d / 16, 1, 3));
    return this.frame = { look, dir, d, snap:4, w:g.w, h:g.h, n:portrait ? 0 : n };
  }
}
