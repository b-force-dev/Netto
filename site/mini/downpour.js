/* Onweer boven een stad bij nacht: wolkendek, blikseminslagen, regen en licht. 1 eenheid = 50 meter.
   Alles rekent met dezelfde vier getallen (zie weather), zodat straat, gevels en wolken samen van kleur veranderen. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { speckles, SPECK } from './speckle.js';

export const CEIL = 14.2, TIP = 8.86; // onderkant van de wolken, punt van de antenne

export const weather = () => ({
  t:{ value:0 }, speckles:speckles(),
  light:{ value:0 },   // licht van de inslagen op de omgeving
  surge:{ value:0 },   // 0..1: hoeveel stroom de stad extra krijgt bij een heel grote gok
  far:{ value:1 },     // het verre onweer, alleen zonder gok
  spots:{ value:Array.from({ length:8 }, () => new THREE.Vector4(0, 0, 0, 1)) }, // plek op het wolkendek, kracht, straal
});

export const GLSL = SPECK + `
  uniform float t, light, surge, far;
  float h1(float p){ return fract(sin(p * 127.1 + 11.7) * 43758.5453); }
  float h2(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float n2(vec2 p){ return speck(p); }
  // Kleur van de regenlucht aan de horizon. Lucht en verre huizen lossen in dezelfde kleur op.
  vec3 veil(vec3 d){
    float low = exp(-abs(d.y) * 9.), mid = max(0., dot(normalize(d.xz + 1e-5), vec2(.21, -.978)));
    vec3 c = mix(vec3(.009, .015, .072), vec3(.030, .034, .098), low);
    return c + vec3(.34, .42, .85) * light * (.018 + .13 * pow(mid, 14.)) * (.4 + .6 * low);
  }
  vec3 haze(vec3 c, vec3 p){ vec3 v = p - cameraPosition; float D = length(v); return mix(c, veil(v / D), .97 * (1. - exp(-pow(max(0., D - 12.) / 74., 1.25)))); }
  vec3 tone(vec3 c){ return 1. - exp(-c * 1.35); }
  // Licht van de inslagen: het komt van boven de spits.
  vec3 flash(vec3 p, vec3 n){ vec3 v = vec3(0., 11., 0.) - p; float D = length(v); return vec3(.62, .72, 1.) * light * 1.7 * max(0., dot(n, v / D) * .85 + .15) / (1. + D * D / 110.); }
`;
const END = `gl_FragColor.rgb = tone(gl_FragColor.rgb);
  #include <colorspace_fragment>
  gl_FragColor.rgb += (h2(gl_FragCoord.xy * .013) - .5) / 255.;`;
export const paint = (u, vertexShader, body, options = {}) => new THREE.ShaderMaterial({ uniforms:u, vertexShader,
  fragmentShader:GLSL + body.replace(/\}\s*$/, END + '\n}'), ...options });

/* Reliëf van een wolkendek: bolle buiken met scherpe vouwen, in vier maten door elkaar. Eén keer uitgerekend, herhaalt zonder naad.
   Rood is de diepte, groen en blauw zijn de helling. */
let dents;
function relief(n = 256) {
  if (dents) return dents;
  const high = new Float32Array(n * n), wrap = (v, m) => ((v % m) + m) % m;
  for (const [cells, share, seed] of [[4, .40, 1], [7, .30, 2], [15, .19, 3], [31, .11, 4]]) {
    const px = new Float32Array(cells * cells), pz = px.slice(), big = px.slice();
    px.forEach((_, i) => { px[i] = .15 + .7 * rnd(i * 2.3 + seed * 91); pz[i] = .15 + .7 * rnd(i * 3.1 + seed * 53); big[i] = .55 + .6 * rnd(i * 1.7 + seed * 29); });
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = x / n * cells, v = y / n * cells, i = Math.floor(u), j = Math.floor(v); let best = 0;
      for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) { const k = wrap(b, cells) * cells + wrap(a, cells), dx = a + px[k] - u, dy = b + pz[k] - v, h = (1 - (dx * dx + dy * dy) * .86) * big[k]; if (h > best) best = h; }
      high[y * n + x] += share * best;
    }
  }
  const data = new Uint16Array(n * n * 4), half = THREE.DataUtils.toHalfFloat, at = (x, y) => high[wrap(y, n) * n + wrap(x, n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const i = (y * n + x) * 4; data[i] = half(at(x, y)); data[i + 1] = half((at(x + 1, y) - at(x - 1, y)) * n / 2); data[i + 2] = half((at(x, y + 1) - at(x, y - 1)) * n / 2); data[i + 3] = half(1); }
  dents = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.HalfFloatType); dents.wrapS = dents.wrapT = THREE.RepeatWrapping; dents.magFilter = THREE.LinearFilter; dents.minFilter = THREE.LinearMipmapLinearFilter; dents.generateMipmaps = true; dents.needsUpdate = true;
  return dents;
}

/* ---------- wolken ----------
   Een plat dek boven de stad, met bobbels die naar beneden hangen. Elke inslag licht het dek van binnen op. */
export function clouds(u) {
  u = { ...u, puffs:{ value:relief() } };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), paint(u,
    'varying vec3 dir; void main(){ dir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    `varying vec3 dir; uniform vec4 spots[8]; uniform sampler2D puffs;
      void main(){
        vec3 d = normalize(dir); vec3 c = veil(d);
        if (d.y > .004) {
          float k = (${CEIL.toFixed(1)} - cameraPosition.y) / d.y; vec2 P = cameraPosition.xz + d.xz * k, S = cameraPosition.xz + d.xz * (9.3 / (d.y + .085)) + vec2(t * .07, t * .03), dx = dFdx(S), dy = dFdy(S); // S: iets minder plat dan echt, zo houden verre buiken hun vorm
          S -= d.xz / (d.y + .2) * (textureGrad(puffs, S / 58., dx / 58., dy / 58.).r - .5) * 3.;
          vec3 A = textureGrad(puffs, S / 58., dx / 58., dy / 58.).rgb, B = textureGrad(puffs, S.yx / 23. + .3, dx.yx / 23., dy.yx / 23.).rgb, C = textureGrad(puffs, S / 8.3 + .7, dx / 8.3, dy / 8.3).rgb;
          float h = A.r * .60 + B.r * .29 + C.r * .11; vec2 slope = 15. * (A.gb * .60 / 58. + B.bg * .26 / 23. + C.gb * .07 / 8.3); vec3 N = -normalize(vec3(slope.x, 1., slope.y));
          vec3 q = mix(vec3(.004, .007, .040), vec3(.030, .042, .150), smoothstep(.30, .80, h)) * (.55 + .6 * max(0., dot(N, normalize(vec3(-.6, -.55, .5)))));
          q += vec3(.078, .058, .118) * (.25 + .75 * exp(-length(P) / 46.)) * max(0., dot(N, normalize(vec3(-P.x, -14., -P.y)))) * smoothstep(.2, .9, h) * .62; // de stad schijnt van onderen
          for (int i = 0; i < 8; i++) { vec3 e = vec3(spots[i].x - P.x, -1.7, spots[i].y - P.y); float w = spots[i].w, D = dot(e.xz, e.xz) / (w * w), s = spots[i].z / (1. + D * sqrt(D) + D);
            q += mix(vec3(.34, .36, 1.), vec3(.76, .83, 1.), clamp(s * .8, 0., 1.)) * s * (1.25 * max(0., dot(N, normalize(e))) + .55 * smoothstep(.75, .2, h)); }
          // Ver weg hangt het onweer dat nog moet komen.
          vec2 e = (P - vec2(-34., -62.)) / vec2(17., 24.), o = (P - vec2(21., -52.)) / vec2(15., 20.);
          q += vec3(.44, .46, 1.) * far * (.62 * exp(-dot(e, e)) + 1.05 * exp(-dot(o, o))) * (.12 + 1.5 * smoothstep(.8, .25, h)) * (.5 + .8 * max(0., dot(N, normalize(vec3(-.4, -.4, -.8)))));
          c = mix(c, q, exp(-pow(k / 105., 1.5)));
        }
        // Regengordijnen tussen de wolken en de horizon.
        float a = atan(d.x, -d.z), sheet = n2(vec2(a * 9. + d.y * 2.6, 3.)) * .6 + n2(vec2(a * 27. + d.y * 7., 9. + t * .02)) * .4;
        float hang = smoothstep(.34, .06, d.y) * smoothstep(-.06, .05, d.y) * smoothstep(.38, .8, sheet);
        c = mix(c, veil(vec3(d.x, .05, d.z)) * 1.12 + vec3(.006, .009, .026), hang * .6);
        gl_FragColor = vec4(c, 1.);
      }`, { side:THREE.BackSide, depthWrite:false, depthFunc:THREE.LessEqualDepth }));
  m.frustumCulled = false; m.renderOrder = 2; // pas na de stad, dan rekent de videokaart alleen de lucht die je ziet
  return m;
}

/* ---------- bliksem ----------
   Eén inslag is een gebroken lijn van de spits (y = 0) naar de wolk (y = 1), steeds fijner geknikt, met zijtakken die naar beneden wijzen. */
function jagged(a, b, rough, depth, seed) {
  let line = [a, b];
  for (let d = 0; d < depth; d++) {
    const next = [line[0]];
    for (let i = 1; i < line.length; i++) {
      const p = line[i - 1], q = line[i], l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), s = seed * 37 + d * 101 + i * 7.3, k = .5 + (rnd(s + 5) - .5) * .22;
      next.push([p[0] + (q[0] - p[0]) * k + (rnd(s) - .5) * l * rough, p[1] + (q[1] - p[1]) * k + (rnd(s + 1) - .5) * l * rough * .35, p[2] + (q[2] - p[2]) * k + (rnd(s + 2) - .5) * l * rough], q);
    }
    line = next;
  }
  return line;
}
// step 2: de helft van de knikjes, voor als er toch al tientallen naast elkaar staan.
function boltShape(seed, step = 1) {
  const at = [], to = [], side = [], kind = [], idx = [];
  const put = (whole, wide, dim) => { const line = whole.filter((_, i) => i % step === 0); for (let i = 1; i < line.length; i++) {
    const n = at.length / 3, k0 = (i - 1) / (line.length - 1), k = dim(k0);
    for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { at.push(...line[i - 1]); to.push(...line[i]); side.push(x, y); kind.push(wide * (.45 + .55 * k), k); }
    idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
  } };
  const main = jagged([0, 0, 0], [0, 1, 0], .36, 6, seed);
  put(main, 1, k => 1 - Math.max(0, (k - .78) / .22) ** 1.6 * .97); // bovenin verdwijnt hij in de wolk
  const forks = 4 + seed % 3;
  for (let f = 0; f < forks; f++) {
    const s = seed * 13 + f * 31, i = Math.round(main.length * (.34 + .6 * (f + .5 * rnd(s)) / forks)), p = main[Math.min(main.length - 2, i)], out = (f % 2 ? 1 : -1) * (.10 + .17 * rnd(s + 1)), down = Math.min(p[1] - .16, .13 + .2 * rnd(s + 2));
    const arm = jagged(p, [p[0] + out, p[1] - down, p[2] + (rnd(s + 3) - .5) * .12], .42, 4, s);
    put(arm, .52, k => .50 * (1 - k) ** .8);
    const j = 5 + Math.floor(rnd(s + 4) * 5), q = arm[j];
    put(jagged(q, [q[0] + out * (.55 - 1.1 * rnd(s + 6)), Math.max(.12, q[1] - .09), q[2]], .42, 3, s + 9), .32, k => .4 * (1 - k));
  }
  const g = new THREE.BufferGeometry(), set = (n, v, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, k));
  set('position', at, 3); set('to', to, 3); set('side', side, 2); set('kind', kind, 2); g.setIndex(idx);
  return g;
}
const SORTS = 12, CLOSE = SORTS * 5;
let sorts, rough;
export function bolts(parent, u, most) {
  sorts ??= Array.from({ length:SORTS }, (_, i) => boltShape(i + 3)); if (most > CLOSE) rough ??= Array.from({ length:SORTS }, (_, i) => boltShape(i + 3, 2));
  const look = { core:{ value:.03 }, wide:{ value:.4 } };
  // Per lijnstuk de afstand tot de kern. MaxEquation: waar stukken elkaar raken wordt het licht niet dubbel.
  const m = paint({ ...u, ...look },
    `attribute vec3 to; attribute vec2 side, kind, life; uniform float core, wide; varying vec2 q; varying vec3 f; varying vec2 r;
      void main(){ mat4 m = modelViewMatrix * instanceMatrix; vec3 a = (m * vec4(position, 1.)).xyz, b = (m * vec4(to, 1.)).xyz, s = b - a; float l = length(s.xy) + 1e-5; vec2 d = s.xy / l, n = vec2(-d.y, d.x); float R = wide * life.y * (.30 + .70 * kind.x * kind.y);
        vec3 p = mix(a, b, side.y); p.xy += (n * side.x + d * (side.y * 2. - 1.)) * R; q = vec2(side.y * l + (side.y * 2. - 1.) * R, side.x * R); f = vec3(l, kind.y * life.x, 0.); r = vec2(core * life.y * kind.x, R); gl_Position = projectionMatrix * vec4(p, 1.); }`,
    `varying vec2 q; varying vec3 f; varying vec2 r;
      void main(){ float d = length(vec2(max(max(-q.x, q.x - f.x), 0.), q.y)), px = max(fwidth(q.y), 1e-5), w = max(r.x, px * .55), halo = pow(max(0., 1. - d / r.y), 2.6);
        float hot = smoothstep(w + px * .7, w - px * .5, d) * min(1., r.x / (px * .4)); vec3 c = vec3(1.9, 2.1, 2.6) * hot + vec3(.30, .30, 1.05) * halo * .62 + vec3(.7, .75, 1.4) * pow(halo, 5.) * .7;
        gl_FragColor = vec4(c * f.y, 1.);
      }`, { transparent:true, depthWrite:false, blending:THREE.CustomBlending, blendEquation:THREE.MaxEquation, blendSrc:THREE.OneFactor, blendDst:THREE.OneFactor, side:THREE.DoubleSide });
  const o = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0), way = new THREE.Vector3(), twist = new THREE.Quaternion();
  const fan = (g, each) => { const own = g.clone(), life = new THREE.InstancedBufferAttribute(new Float32Array(each * 2), 2); own.setAttribute('life', life);
    const mesh = new THREE.InstancedMesh(own, m, each); mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.count = 0; parent.add(mesh); return { mesh, life }; };
  const fans = [...sorts.map(g => fan(g, Math.ceil(Math.min(most, CLOSE) / SORTS))), ...most > CLOSE ? rough.map(g => fan(g, Math.ceil((most - CLOSE) / SORTS))) : []], seat = i => [fans[i % SORTS + (i < CLOSE ? 0 : SORTS)], Math.floor((i < CLOSE ? i : i - CLOSE) / SORTS)];
  return {
    look,
    // Inslag i loopt van punt a naar punt b.
    place(i, a, b) {
      const [{ mesh }, k] = seat(i); way.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const l = way.length();
      o.position.set(...a); o.quaternion.setFromUnitVectors(up, way.normalize()).multiply(twist.setFromAxisAngle(up, rnd(i * 5.1 + 2) * 6.283)); o.scale.setScalar(l); o.updateMatrix();
      mesh.setMatrixAt(k, o.matrix); mesh.instanceMatrix.needsUpdate = true;
    },
    glow(i, bright, wide) { const [{ life }, k] = seat(i); life.array[k * 2] = bright; life.array[k * 2 + 1] = wide; },
    show(count) { fans.forEach(({ mesh, life }, k) => { const here = k < SORTS ? Math.min(count, CLOSE) : count - CLOSE; mesh.count = Math.max(0, Math.ceil((here - k % SORTS) / SORTS)); mesh.visible = mesh.count > 0; life.needsUpdate = true; }); },
  };
}

/* ---------- licht en regen ---------- */
// Zachte lichtbol die naar de camera kijkt.
export function lamp(parent, u, [x, y, z], color) {
  const own = { size:{ value:1 }, power:{ value:0 }, tint:{ value:new THREE.Color(color) } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), paint({ ...u, ...own },
    'uniform float size; varying vec2 q; void main(){ q = position.xy; vec4 p = modelViewMatrix * vec4(0., 0., 0., 1.); p.xy += position.xy * size; p.z += .3; gl_Position = projectionMatrix * p; }',
    'uniform float power; uniform vec3 tint; varying vec2 q; void main(){ float d = length(q), k = max(0., 1. - d); gl_FragColor = vec4((tint * (k * k * .35 + pow(k, 5.)) + vec3(1.) * pow(k, 16.)) * power, 1.); }',
    { transparent:true, depthWrite:false, blending:THREE.AdditiveBlending }));
  m.position.set(x, y, z); m.frustumCulled = false; m.renderOrder = 7; parent.add(m);
  return own;
}
// De lichtzuil bij honderden inslagen en meer: van de spits omhoog, bovenaan breder.
export function pillar(parent, u) {
  const own = { size:{ value:.1 }, power:{ value:0 } };
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1, 1, 24).translate(0, .5, 0), paint({ ...u, ...own },
    `uniform float size; varying vec2 q; void main(){ q = vec2(position.x, position.y); float y = position.y, w = size * (.05 + .34 * y + .9 * pow(y, 4.)); vec4 p = viewMatrix * vec4(0., ${(TIP - .55).toFixed(2)} + y * ${(CEIL - TIP + 1.6).toFixed(2)}, 0., 1.); p.x += position.x * w * 2.6; gl_Position = projectionMatrix * p; }`,
    `uniform float power, size; varying vec2 q; void main(){ float x = abs(q.x), k = max(0., 1. - x), strand = n2(vec2(q.x * 9., q.y * 2.2 - t * .5)) * .6 + n2(vec2(q.x * 23., q.y * 4. - t * .8)) * .4;
      float body = smoothstep(.0, 1., k); body = body * body * (.55 + .6 * strand) + 1.6 * pow(k, 7.);
      gl_FragColor = vec4(mix(vec3(.35, .42, 1.), vec3(1.05, 1.1, 1.25), pow(k, 2.2)) * body * power * smoothstep(0., .07, q.y) * smoothstep(.92, .30, q.y), 1.); }`,
    { transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, side:THREE.DoubleSide }));
  m.frustumCulled = false; m.renderOrder = 5; parent.add(m);
  return own;
}
// Dunne strepen vlak voor de camera, licht schuin door de wind.
export function rain(parent, u, count = 900) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(1, 1).translate(0, .5, 0)); g.instanceCount = count;
  g.setAttribute('at', new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length:count * 3 }, (_, i) => rnd(i * 1.7 + 4))), 3));
  const m = new THREE.Mesh(g, paint(u,
    `attribute vec3 at; uniform float t; varying vec2 q; varying float a; void main(){ float D = 4. + 15. * at.z, fall = fract(at.y - t * (1.5 + .5 * at.x) * 5. / D); vec3 p = vec3((at.x - .5) * D * 2.6, (fall - .5) * D * 1.15, -D);
      p += vec3(.09, 1., 0.) * position.y * (.16 + .22 * at.z); p.x += position.x * .0009 * D; q = uv; a = 1. - at.z * .5; gl_Position = projectionMatrix * vec4(p, 1.); }`,
    'varying vec2 q; varying float a; void main(){ gl_FragColor = vec4((vec3(.20, .23, .42) + vec3(.35, .4, .6) * min(1.4, light)) * a * .26 * sin(q.y * 3.1416) * (1. - abs(q.x * 2. - 1.)), 1.); }',
    { transparent:true, depthWrite:false, depthTest:false, blending:THREE.AdditiveBlending }));
  m.frustumCulled = false; m.renderOrder = 9; parent.add(m);
  return m;
}
