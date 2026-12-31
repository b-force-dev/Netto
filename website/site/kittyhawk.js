// Kitty Hawk, een koude ochtend in december 1903. Hoe langer de gok, hoe verder de Flyer is:
// na een tel in het zand, dan over het strand, over de branding, langs de vuurtoren en tot boven de wolken.
// Eén eenheid is vier meter. De camera vliegt vlak voor het toestel uit en kijkt terug naar het begin.
import * as THREE from 'three';
import { join, noise } from './clay.js';
import { bake, baking, shine } from './craft.js';
import { matte } from './studio.js';
import { mist, smokePiece } from './daybreak.js';
import { makeWright, wrightPieces } from './wright.js';
import { ruis, RUIS } from './ruis.js';
import { V, calm, clamp, rnd } from './worlds.js';
import { slow } from './slow.js';

const K = .25, O = new THREE.Object3D(), C = new THREE.Color(), D = new THREE.Color(), T1 = V(), T2 = V(), tau = Math.PI * 2;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const SUN = V(.2, .135, -1).normalize(), LAMP = V(.3, .52, -.88).normalize(); // LAMP staat iets hoger, zodat de schaduw in beeld valt

/* ---------- de vlucht: afstand en hoogte ---------- */
const TURN = .58, BEND = 5;
const far = n => { const s = .55 + 1.15 * n ** .76; return s / Math.sqrt(1 + (s / 190) ** 2); };
const high = n => { const a = .16 * Math.max(0, n - 2) ** .55; return a / Math.sqrt(1 + (a / 26) ** 2); };
const pathX = s => s < 0 ? s * Math.sin(TURN) : Math.sin(TURN) * BEND * (1 - Math.exp(-s / BEND));
const crash = n => n <= 0 ? 0 : 1 - smooth(2, 3.7, n);

/* ---------- kust ----------
   Dezelfde som in JS en in de shader. Land ligt links van de kustlijn; bij de vuurtoren buigt het strand weg. */
const shoreX = z => 5.4 + Math.sin(z * .11 + .6) + .4 * Math.sin(z * .31) - 9 * smooth(4, 90, -z) - 14 * smooth(14, 62, z) - 60 * smooth(56, 96, z);
const inland = (x, z) => (shoreX(z) - x) * .85;
const SHORE = `float shoreX(float z){ return 5.4 + sin(z * .11 + .6) + .4 * sin(z * .31) - 9. * smoothstep(4., 90., -z) - 14. * smoothstep(14., 62., z) - 60. * smoothstep(56., 96., z); }
  float inland(vec2 p){ return (shoreX(p.y) - p.x) * .85; }`;
export function height(x, z) {
  const e = inland(x, z);
  if (e < 0) return Math.max(-1.2, e * .1);
  const beach = .3 * (1 - Math.exp(-e * .3)), back = -x - 4.6 + 2 * (noise(z * .16 + 7, 1, x * .1) - .5) * 2 - 6 * smooth(26, 44, z);
  const rise = smooth(0, 9, back) * smooth(.5, 6, e), hump = noise(x * .15 + 11, 3, z * .13 + 5), ridge = 1 - Math.abs(noise(x * .22 + 3, 8, z * .16 + 21) * 2 - 1);
  const hill = 7.2 * Math.exp(-(((x + 21) / 11) ** 2 + ((z + 46) / 13) ** 2)) * smooth(0, 6, e);
  const soft = (noise(x * .55 + 4, 6, z * .5) - .5) * .16 * smooth(1.4, 4, Math.abs(x - pathX(z)) + Math.max(0, z - 26));
  return beach + rise * (.35 + hump * 2.3 + ridge * .9) + hill + soft * smooth(0, 2, e);
}

/* ---------- lucht ----------
   Goud bij de zon, bleek en koel ernaast, en bovenin de kleur van de pagina. Zand, zee en nevel gebruiken dezelfde som. */
const SKY = `uniform vec3 uSun; uniform float uHigh, uTime; ${RUIS}
  vec3 hex(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
  vec3 air(vec3 d){
    float h = max(d.y, 0.), side = dot(normalize(d.xz + 1e-5), normalize(uSun.xz)), near = pow(max(side * .5 + .5, 0.), 9.), sun = max(dot(d, uSun), 0.);
    vec3 low = mix(hex(134., 176., 186.), hex(255., 211., 150.), near), mid = mix(hex(86., 150., 170.), hex(236., 190., 158.), near), up = mix(hex(38., 116., 144.), hex(92., 150., 164.), near);
    vec3 c = mix(low, mid, smoothstep(0., .1, h)); c = mix(c, up, smoothstep(.06, .24, h)); c = mix(c, hex(12., 98., 128.), smoothstep(.18, .42, h)); c = mix(c, hex(7., 82., 110.), smoothstep(.36, .75, h));
    float hh = max(d.y + .055, 0.); vec3 deep = mix(mix(hex(120., 150., 190.), hex(250., 190., 140.), near), hex(30., 84., 132.), smoothstep(0., .1, hh)); deep = mix(deep, hex(7., 34., 66.), smoothstep(.07, .22, hh)); deep = mix(deep, hex(3., 20., 42.), smoothstep(.2, .5, hh));
    c = mix(c, deep, uHigh);
    return c + hex(255., 176., 96.) * (pow(sun, 24.) * .16 + pow(sun, 160.) * .34);
  }
  vec3 veil(vec3 c, vec3 w){ vec3 v = w - cameraPosition; float l = length(v); return mix(c, air(normalize(vec3(v.x, .012 * l, v.z))), (1. - exp(-pow(l * .0098, 1.5))) * .96); }`;
const world = 'varying vec3 vW;';
// Laat elk gewoon materiaal in de verte oplossen in de lucht erachter.
function airy(m, u, { head = '', color = '', normal = '', glow = '', key = '' } = {}) {
  const before = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${world}`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        q = instanceMatrix * q;
      #endif
      vW = (modelMatrix * q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${world}\n${SKY}\n${head}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${color}`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${normal}`)
      .replace('#include <opaque_fragment>', `${glow}\n#include <opaque_fragment>\ngl_FragColor.rgb = veil(gl_FragColor.rgb, vW);`);
  };
  const old = m.customProgramCacheKey?.bind(m);
  m.customProgramCacheKey = () => 'kust' + key + (old ? old() : '');
  return m;
}
function dome(scene, u) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, uniforms:u,
    vertexShader:'varying vec3 dir; void main(){ dir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader:`varying vec3 dir; ${SKY}
      void main(){
        vec3 d = normalize(dir), c = air(d); float h = max(d.y, 0.), side = max(dot(normalize(d.xz + 1e-5), normalize(uSun.xz)), 0.), s = dot(d, uSun);
        // Lange, dunne ochtendwolken met een gouden onderrand.
        vec2 q = vec2(atan(d.x, -d.z) * 2.6 + 2., h * 17. - d.x * .8); float full = fbm(q + vec2(uTime * .006, 1.7)), w = smoothstep(.47, .76, full) * smoothstep(.02, .09, h) * smoothstep(.5, .2, h);
        float rim = smoothstep(.0, .22, full - fbm(q + vec2(uTime * .006, 2.05)));
        c = mix(c, mix(hex(120., 166., 180.), hex(255., 214., 166.), pow(side, 8.) * .75 + rim * .25), w * .62 * (1. - uHigh));
        // Zon: een kleine felle schijf, laag boven zee.
        c += vec3(1., .74, .36) * smoothstep(.99978, .99988, s) * 1.2;
        vec2 g = d.xz / (1. + d.y) * 58., id = floor(g); vec2 p = fract(g) - .5 - (vec2(h2(id), h2(id + 9.)) - .5) * .7; float b = h2(id + 31.);
        c += vec3(.8, .9, 1.) * smoothstep(.055, 0., length(p) / (.35 + b * b)) * step(.62, b) * uHigh * uHigh * smoothstep(.07, .2, h);
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h2(gl_FragCoord.xy * .013) - .5) / 255.;
      }` }));
  m.frustumCulled = false; m.renderOrder = 10; scene.add(m); // als laatste: alleen waar je lucht ziet
}

/* ---------- zand ---------- */
const sandMatter = u => airy(new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1 }), u, { key:'zand', head:`${SHORE}
    float crisp(float f){ return clamp(1.3 - length(fwidth(vW.xz)) * f, 0., 1.); }
    float wet; float wetness(){ float e = inland(vW.xz); return 1. - smoothstep(.55, 1.5, e + (n2(vW.xz * .9) - .5) * .9); }`,
  color:`wet = wetness(); float grain = h2(floor(vW.xz * 110.));
    diffuseColor.rgb *= 1. + (n2(vW.xz * 1.1) - .5) * .16 + (n2(vW.xz * vec2(5., 9.)) - .5) * .12 * crisp(5.) + (grain - .5) * .16 * crisp(70.);
    { vec2 c = vW.xz * 2.6, id = floor(c); vec2 o = fract(c) - .5 - (vec2(h2(id), h2(id + 4.)) - .5) * .6; float r = .03 + .05 * h2(id + 8.); // schelpjes
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.95, .88, .78), step(.86, h2(id + 2.)) * (1. - smoothstep(r * .7, r, length(o * vec2(1., 1.4)))) * crisp(9.) * .8); }
    diffuseColor.rgb *= mix(vec3(1.), vec3(.46, .43, .44), wet);`,
  // Windribbels; het lage licht pakt alleen hun ruggen.
  normal:`{ float sl = 1. - smoothstep(.25, .8, wet); vec2 p = vW.xz; float bend = n2(p * .33) * 9. + n2(p * 1.05) * 2.6, a = dot(p, vec2(9., 36.)) + bend * 1.7, k = crisp(16.) * sl * (.15 + .85 * smoothstep(.3, .65, n2(p * .31 + 4.)));
    vec2 g = vec2(9., 36.) / 37. * (cos(a) + .35 * cos(a * 2. + .8)) * .27 * k; g += (vec2(n2(p * 3.1), n2(p * 3.1 + 40.)) - .5) * .5 * crisp(4.) * sl;
    normal = normalize(normal + mat3(viewMatrix) * vec3(-g.x, 0., -g.y)); }`,
  glow:`{ vec3 v = normalize(cameraPosition - vW); float f = pow(1. - clamp(v.y, 0., 1.), 4.); vec3 r = reflect(-v, normalize(vec3((n2(vW.xz * 1.7) - .5) * .05, 1., (n2(vW.xz * 1.7 + 9.) - .5) * .05))); outgoingLight = mix(outgoingLight, air(r), wet * (.16 + .8 * f)); }` });
const axis = (from, to, step, grow, a, b) => { const out = []; for (let v = a; v <= b; v += step) out.push(v); for (let s = step, v = out.at(-1); v < to;) { s *= grow; v = Math.min(to, v + s); out.push(v); } for (let s = step, v = out[0]; v > from;) { s *= grow; v = Math.max(from, v - s); out.unshift(v); } return out; };
const coast = slow(function* () {
  const xs = axis(-190, 60, .55, 1.13, -12, 9), zs = axis(-250, 100, .75, 1.1, -26, 62), n = xs.length, pos = [], clr = [], idx = [];
  for (let j = 0; j < zs.length; j++) { if (j % 5 === 4) yield; const z = zs[j]; xs.forEach((x, i) => {
    const y = height(x, z), grass = smooth(.9, 2.4, y) * smooth(.38, .62, noise(x * .5 + 8, 2, z * .4 + 3));
    pos.push(x, y, z);
    C.set('#d9b98c').lerp(D.set('#c8a479'), noise(x * .3, 5, z * .3)).lerp(D.set('#a99a63'), grass * .6);
    clr.push(C.r, C.g, C.b);
    if (i < n - 1 && j < zs.length - 1) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }); }
  yield;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
});
function shoreland(scene, mat) {
  const m = new THREE.Mesh(coast(), mat); m.receiveShadow = true; scene.add(m);
  return m;
}

/* ---------- zee ---------- */
function ocean(scene, u) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(900, 900).rotateX(-Math.PI / 2).translate(0, 0, 40), new THREE.ShaderMaterial({ uniforms:u,
    vertexShader:`${world} void main(){ vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`,
    fragmentShader:`${world} uniform vec4 uCast; ${SKY} ${SHORE}
      // De helling van de golven staat al in het ruisplaatje.
      vec2 swell(vec2 p){ float t = uTime; return n2d(p * vec2(.5, .9) + vec2(t * .16, t * .22)).yz * vec2(.275, .495) + n2d(p * vec2(1.3, 2.3) + vec2(-t * .2, t * .3)).yz * vec2(.39, .69) + n2d(p * vec2(3.4, 5.6) + vec2(t * .5, t * .3)).yz * vec2(.51, .84); }
      void main(){
        vec2 p = vW.xz; vec3 v = cameraPosition - vW; float l = length(v), e = -inland(p), px = length(fwidth(p)), fine = 1. / (1. + px * 9.); v /= l;
        vec2 g = swell(p);
        vec3 n = normalize(vec3(-g.x * .2 * fine, 1., -g.y * .2 * fine)); vec3 r = reflect(-v, n); r.y = abs(r.y);
        float f = .03 + .97 * pow(1. - clamp(dot(n, v), 0., 1.), 5.);
        vec3 body = mix(hex(96., 172., 168.), hex(14., 86., 104.), smoothstep(0., 9., e)); body = mix(body, hex(8., 60., 82.), smoothstep(8., 40., e));
        vec3 c = mix(body * .62, air(r), f);
        // Schitterpad onder de zon.
        float s = max(dot(r, uSun), 0.); c += hex(255., 206., 140.) * (pow(s, 90.) * .55 + pow(s, 900.) * 1.8) * (.35 + .65 * fine);
        // Branding: rollers die naar het strand lopen, breken en als schuim uitwaaieren.
        float zone = smoothstep(11., 1.5, e) * smoothstep(-1.2, .1, e), along = p.y + p.x * .3, w = e * .36 + uTime * .075 + n2(vec2(along * .12, 2.)) * 1.3 + n2(vec2(along * .5, 9.)) * .22, ph = fract(w), id = floor(w);
        float broke = smoothstep(.34, .6, n2s(vec2(along * .22 + id * 7., id)) + smoothstep(7., 2., e) * .3), lip = smoothstep(.0, .05, ph) * smoothstep(.2, .06, ph), lace = smoothstep(.42, .62, n2s(p * 3.2 + vec2(uTime * .08, id)) * .53 + n2s(p * 6.72 + vec2(uTime * .17, id * 2.1 + 7.)) * .28 + n2s(p * 13.8 + vec2(uTime * .34, id * 4.3 + 3.)) * .19);
        float trail = smoothstep(.05, .1, ph) * smoothstep(.75, .1, ph) * lace;
        c = mix(c, body * .5, smoothstep(.0, -.12, -ph) * 0. + smoothstep(.93, 1., ph) * zone * .5);
        float foam = zone * broke * (lip + trail * .55); foam = max(foam, smoothstep(.5, .0, abs(e - .12 - .22 * sin(uTime * .5 + along * .3))) * (.35 + .65 * lace) * .8);
        c = mix(c, mix(hex(196., 214., 214.), hex(255., 238., 214.), pow(max(dot(-v, uSun), 0.), 3.)), clamp(foam, 0., 1.) * .92);
        // De Flyer donkert het water onder zich.
        vec2 q = (p - uCast.xy) / uCast.z; c *= 1. - uCast.w * exp(-dot(q * vec2(.62, 1.7), q * vec2(.62, 1.7)) * 2.4);
        gl_FragColor = vec4(veil(c, vW), 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h2(gl_FragCoord.xy * .013) - .5) / 255.;
      }` }));
  m.frustumCulled = false; scene.add(m);
  return m;
}

/* ---------- wolkendek ---------- */
const DECK = 12.5;
function clouds(scene, u) {
  const g = new THREE.PlaneGeometry(1, 1, 120, 120).rotateX(-Math.PI / 2), P = g.attributes.position;
  for (let i = 0; i < P.count; i++) { const x = P.getX(i) * 2, z = P.getZ(i) * 2; P.setXYZ(i, Math.sign(x) * Math.abs(x) ** 2.2 * 170, 0, Math.sign(z) * Math.abs(z) ** 2.2 * 170); }
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent:true, uniforms:u,
    vertexShader:`${world} uniform vec3 uAt; ${SKY}
      float lump(vec2 p){ p += vec2(0., uTime * .35); float a = n2(p * .16), b = n2(p * .42 + 5.), c = n2(p * 1.1 + 2.); return a * a * 3.4 + b * b * 1.5 + c * .22; }
      varying float vH; varying vec3 vN; void main(){ vec3 q = position + uAt; vec2 p = q.xz; vH = lump(p); const float E = .25; vN = normalize(vec3(vH - lump(p + vec2(E, 0.)), E, vH - lump(p + vec2(0., E)))); q.y += (vH - 1.6) * mix(.22, 1., smoothstep(3., 15., length(position.xz - vec2(0., 3.)))); vW = q; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); }`,
    fragmentShader:`${world} varying float vH; varying vec3 vN; uniform float uDeck; ${SKY}
      void main(){
        vec2 p = vW.xz + vec2(0., uTime * .35); vec3 n = normalize(vN + vec3(fbm(p * 1.6) - .5, 0., fbm(p * 1.6 + 30.) - .5) * .55), v = normalize(vW - cameraPosition);
        float lit = clamp(dot(n, normalize(vec3(uSun.x, .3, uSun.z))) * .5 + .5, 0., 1.), hi = smoothstep(.5, 3.4, vH), rim = pow(max(dot(v, uSun), 0.), 4.);
        vec3 c = mix(hex(74., 118., 146.), hex(246., 224., 206.), smoothstep(.25, .95, lit * .7 + hi * .4)); c += hex(255., 196., 130.) * rim * smoothstep(.5, .9, lit) * .5; c = mix(c, c * hex(150., 170., 215.), uHigh * .55);
        gl_FragColor = vec4(veil(c, vW), uDeck);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 1; scene.add(m);
  return m;
}

/* ---------- wat er staat, in meters met de voorkant naar +z ---------- */
// Lanceerrail: planken op dwarsliggers, het houten "spoor" van achttien meter.
export const rail = () => once('rail', () => bake((g, { box }) => {
  for (let i = 0; i < 6; i++) box(g, i % 2 ? '#9a6d42' : '#8f6239', 0, .15, -1.55 - i * 3.05, .07, .15, 3.02, .012);
  shine(box(g, '#77797c', 0, .232, -9.2, .05, .014, 18.3), .5);
  for (let i = 0; i < 15; i++) { const b = box(g, i % 3 ? '#7f5836' : '#8d6640', (rnd(i) - .5) * .12, .05, -.35 - i * 1.27, .95, .09, .17, .015); b.rotation.y = (rnd(i + 5) - .5) * .1; }
}));
// Het wagentje waar het toestel op rust; het blijft achter op de rail.
export const truck = () => once('truck', () => bake((g, { box, disc }) => {
  box(g, '#a87a4c', 0, .345, 0, 1.75, .07, .24, .015); box(g, '#8b6240', 0, .3, 0, .26, .06, 1.5, .015);
  for (const z of [-.6, .6]) { const w = shine(disc(g, '#5b6068', 0, .275, z, .045, .09, .045, 14), .5); w.rotation.z = Math.PI / 2; }
}));
// De twee schuren van het kamp: ruwe planken, teerpapier op het dak.
export const shed = (w, d, open) => once('shed' + w, () => bake((g, { box, rod }) => {
  const plank = ['#8d7b68', '#7f6d5b', '#998772', '#75644f'], H = 2.5, up = 1.15, a = Math.atan2(up, w / 2), L = Math.hypot(up, w / 2) + .3;
  const wide = Math.round(w / .3), deep = Math.round(d / .3);
  for (const s of [-1, 1]) {
    for (let i = 0; i < wide; i++) { const x = (i + .5) / wide * w - w / 2, h = H + up * (1 - Math.abs(x) / (w / 2)) - .05; if (open && s > 0 && Math.abs(x) < w * .36) { box(g, plank[i % 4], x, (h + 2.2) / 2, s * d / 2, w / wide * .96, h - 2.2, .06); continue; } box(g, plank[Math.floor(rnd(i * 3 + s) * 4)], x, h / 2, s * d / 2, w / wide * .96, h, .06); }
    for (let i = 0; i < deep; i++) box(g, plank[Math.floor(rnd(i * 7 + s + 2) * 4)], s * w / 2, H / 2, (i + .5) / deep * d - d / 2, .06, H, d / deep * .96);
    const r = box(g, '#5a5f66', s * (w / 4 + .06), H + up / 2 + .06, 0, L, .07, d + .6, .02); r.rotation.z = -s * a;
    for (let i = 1; i < 6; i++) { const b = box(g, '#7d6a55', s * (w / 4 + .06), H + up / 2 + .12, (i / 6 - .5) * d, L, .035, .07); b.rotation.z = -s * a; }
    if (open) { const p = box(g, '#8b7762', s * (w * .36 + 1.0), 1.1, d / 2 + .62, 2.0, 2.15, .06); p.rotation.y = s * -.62; const q = box(g, '#6e5b48', s * (w * .36 + 1.0), 1.1, d / 2 + .67, 1.9, .14, .05); q.rotation.y = s * -.62; }
  }
  box(g, '#2b2624', 0, 1.1, open ? -d * .2 : 0, w * .9, 2.1, d * .5);
  rod(g, '#4d5157', [w * .3, 3, -d * .25], [w * .3, 4.6, -d * .25], .07);
}));
// Witte vuurtoren met een zwarte lantaarn en een huisje van de wachter.
export const lighthouse = slow(() => baking((g, { disc, box, ring, rod, ball }) => {
  const white = '#efe9dd', dark = '#2f3a44';
  disc(g, '#b7a68e', 0, .5, 0, 5.4, 1.8, 5, 32);
  for (let i = 0; i < 8; i++) { const a = 3.9 - i * .2, b = a - .2; disc(g, i === 2 || i === 5 ? '#b5432f' : i === 3 || i === 6 ? white : white, 0, 3.4 + i * 4.1, 0, a, 4.12, b, 36); }
  disc(g, dark, 0, 34.4, 0, 3.1, .5, 3.1, 32); for (let i = 0; i < 16; i++) { const a = i / 16 * tau; rod(g, dark, [Math.sin(a) * 2.95, 34.6, Math.cos(a) * 2.95], [Math.sin(a) * 2.95, 35.8, Math.cos(a) * 2.95], .05); }
  const r = ring(g, dark, 0, 35.8, 0, 2.95, .06); r.rotation.x = Math.PI / 2;
  const lamp = disc(g, '#fff', 0, 36.4, 0, 1.55, 3.4, 1.55, 20); lamp.material = new THREE.MeshStandardMaterial(); lamp.material.color.setRGB(3, 2.3, 1.2);
  for (let i = 0; i < 10; i++) { const a = i / 10 * tau; rod(g, dark, [Math.sin(a) * 1.62, 34.6, Math.cos(a) * 1.62], [Math.sin(a) * 1.62, 38.2, Math.cos(a) * 1.62], .07); }
  disc(g, dark, 0, 39, 0, 2.1, 1.7, .25, 24); ball(g, dark, 0, 40.1, 0, .4);
  for (const [y, a] of [[9, .3], [17, .5], [25, .2]]) { const R = 3.96 - y * .049; const w = box(g, dark, Math.sin(a) * R, y, Math.cos(a) * R, .8, 1.5, .2, .03); w.rotation.y = a; }
  box(g, white, 10, 2.2, -1, 8, 4.4, 6.4, .05); for (const s of [-1, 1]) { const q = box(g, '#9c4a38', 10, 5.4, -1 + s * 1.75, 8.8, .22, 4.4, .04); q.rotation.x = s * .62; }
  for (const x of [7.8, 12.2]) box(g, dark, x, 2.4, 2.22, 1.1, 1.5, .08); box(g, '#6b4532', 10, 1.5, 2.22, 1.2, 2.6, .08); box(g, '#8d4a3a', 12.4, 6.6, -1, .9, 2.2, .9);
}));
// Een pol helmgras. Vlakbij ronde halmen; verderop is een halm nog geen beeldpunt breed en volstaan platte, steeds minder en iets breder.
const LOOK = [[26, 3, 1], [26, 2, 1.25], [13, 1, 2.6]], NEAR = [9, 26];
const tuft = level => once('tuft' + level, () => join(Array.from({ length:LOOK[level][0] }, (_, n) => {
  const [count, steps, wide] = LOOK[level], i = n * 26 / count, a = i * 2.39996, lean = .15 + rnd(i) * .55, h = .55 + rnd(i + 40) * .65, r = .16 * Math.sqrt(rnd(i + 9));
  const g = level ? new THREE.PlaneGeometry(.028 * wide, h, 1, steps).rotateY(a + n % 3 - 1).translate(0, h / 2, 0) : new THREE.ConeGeometry(.016, h, 3, 3, true).translate(0, h / 2, 0), P = g.attributes.position, N = g.attributes.normal;
  for (let k = 0; k < P.count; k++) {
    const y = P.getY(k), q = r + lean * y * y, thin = level ? 1 - .92 * y / h : 1;
    P.setXYZ(k, P.getX(k) * thin + Math.sin(a) * q - y * y * .2, y, P.getZ(k) * thin + Math.cos(a) * q);
    if (level) N.setXYZ(k, Math.sin(a) * .9, .3, Math.cos(a) * .9);
  }
  return [g, ['#a3945a', '#b8a86c', '#85834c'][i % 3]];
})));
class Dunegrass {
  constructor(scene, skin, spots) {
    this.spots = spots; this.at = V(0, 0, 1e6);
    this.all = new Float32Array(spots.length * 16);
    spots.forEach(([x, y, z, k], i) => { O.position.set(x, y, z); O.rotation.set(0, i * 2.4, 0); O.scale.setScalar(k); O.updateMatrix(); O.matrix.toArray(this.all, i * 16); });
    this.meshes = LOOK.map((_, k) => { const m = new THREE.InstancedMesh(tuft(k), skin, spots.length); m.frustumCulled = false; m.count = 0; scene.add(m); return m; });
  }
  // De camera kijkt altijd naar -z: wat achter hem staat hoeft niet mee.
  sort(cam) {
    if (this.at.distanceToSquared(cam) < 1) return;
    this.at.copy(cam); const { meshes, all } = this;
    for (const m of meshes) m.count = 0;
    this.spots.forEach(([x, y, z], i) => {
      if (z > cam.z + 1.5) return;
      const d = Math.hypot(x - cam.x, y - cam.y, z - cam.z), m = meshes[d < NEAR[0] ? 0 : d < NEAR[1] ? 1 : 2], from = i * 16, to = m.count++ * 16, M = m.instanceMatrix.array;
      for (let k = 0; k < 16; k++) M[to + k] = all[from + k];
    });
    for (const m of meshes) { m.instanceMatrix.clearUpdateRanges(); m.instanceMatrix.addUpdateRange(0, m.count * 16); m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0; }
  }
}

/* ---------- de wereld ---------- */
const REST = -1.15;
// Alles wat vooraf in hapjes klaar kan, zie slow.js.
export const kittyPieces = [...wrightPieces, coast, smokePiece, rail, truck, () => shed(7, 11, true), () => shed(5.4, 8, false), lighthouse, () => tuft(0), () => tuft(1), () => tuft(2)];

export class KittyHawkWorld {
  constructor(stage) {
    this.stage = stage; this.shake = 0; this.labels = []; this.walks = true;
    const s = this.scene = new THREE.Scene();
    stage.r.shadowMap.enabled = true; stage.r.shadowMap.type = THREE.PCFSoftShadowMap;
    const u = this.u = { uSun:{ value:SUN }, uHigh:{ value:0 }, uTime:{ value:0 }, uCast:{ value:new THREE.Vector4(0, 0, 1, 0) }, uAt:{ value:V() }, uDeck:{ value:0 }, ruis };
    // Laag goud van achteren, koele lucht van opzij.
    s.add(new THREE.HemisphereLight('#b9dbe6', '#8d7457', 1.5));
    const sun = this.sun = new THREE.DirectionalLight('#ffd09a', 4.4), sky = new THREE.DirectionalLight('#a9d3e6', 1.0);
    sky.position.set(-5, 4, 8); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.bias = -.0004; sun.shadow.normalBias = .012; sun.shadow.radius = 3;
    Object.assign(sun.shadow.camera, { left:-4.6, right:4.6, top:4.2, bottom:-4.2, near:1, far:26 });
    s.add(sun, sun.target, sky);

    dome(s, u);
    this.sand = sandMatter(u); this.land = shoreland(s, this.sand); this.sea = ocean(s, u); this.deck = clouds(s, u);
    const skin = airy(matte(), u, { key:'ding' }), leaf = airy(matte({ side:THREE.DoubleSide, roughness:.9 }), u, { key:'gras', glow:'outgoingLight += diffuseColor.rgb * vec3(1., .8, .5) * .2;' });
    const put = (geo, x, z, turn, cast = true) => { const m = new THREE.Mesh(geo, skin); m.scale.setScalar(K); m.position.set(x, height(x, z) - .012, z); m.rotation.y = turn; m.castShadow = cast; m.receiveShadow = true; s.add(m); return m; };
    this.rail = put(rail(), 0, 0, TURN); this.truck = put(truck(), 0, 0, TURN);
    put(shed(7, 11, true), -4.6, -9.5, .55); put(shed(5.4, 8, false), -7.4, -8.2, .4); this.light = put(lighthouse(), -6.9, 42, .5); this.light.scale.setScalar(K * .82);
    const spots = []; for (let i = 0; i < 14000 && spots.length < 2600; i++) { const x = -3.2 - 34 * rnd(i * 1.7) ** 1.6, z = 66 - 130 * rnd(i * 2.3 + 4), y = height(x, z); if (y > .55 && inland(x, z) > 2.5 && noise(x * .5 + 8, 2, z * .4 + 3) > .44 && Math.hypot(x + 5.8, z + 9) > 3.4 && Math.hypot(x + 6.4, z - 42) > 3.4) spots.push([x, y - .03, z, (.15 + .17 * rnd(i + 6)) * (z < -24 ? .8 : 1)]); }
    this.grass = new Dunegrass(s, leaf, spots);

    const f = this.plane = makeWright(); f.body.scale.setScalar(K); this.fly = new THREE.Group(); this.fly.add(f.g); s.add(this.fly);
    f.g.traverse(m => { if (m.isMesh && !m.userData.ghost) m.castShadow = m.receiveShadow = true; });
    // Hoe diep de neus zakt bij een duik, zodat hij precies in het zand prikt.
    const P = []; f.body.traverse(m => { if (m.isMesh && !m.userData.ghost) { const a = m.geometry.attributes.position; for (let i = 0; i < a.count; i += 3) if (a.getZ(i) > 1.2 || a.getY(i) < .2) P.push([a.getY(i) * K, a.getZ(i) * K]); } });
    this.dig = pitch => { const c = Math.cos(pitch), q = Math.sin(pitch); let low = 9; for (const [y, z] of P) low = Math.min(low, y * c - z * q); return low; };
    // Een hoopje opgeschoven zand en wat stof om de neus.
    const heap = new THREE.SphereGeometry(1, 48, 24), H = heap.attributes.position, W = [];
    for (let i = 0; i < H.count; i++) { const x = H.getX(i), y = H.getY(i), z = H.getZ(i), k = 1 + (noise(x * 3 + 5, y * 3 + 2, z * 3 + 7) - .5) * .5; H.setXYZ(i, x * k * .72, y * k * .13, z * k * .22); C.set('#d4b386').toArray(W, W.length); }
    heap.setAttribute('color', new THREE.Float32BufferAttribute(W, 3)); heap.computeVertexNormals(); this.heap = new THREE.Mesh(heap, this.sand); this.heap.receiveShadow = this.heap.castShadow = true; s.add(this.heap);
    this.dust = mist(s, Array.from({ length:22 }, (_, i) => { const a = (rnd(i) - .5) * 2.4; return { from:[(rnd(i + 3) - .5) * 1.6, .02, 0], go:[Math.sin(a) * 1.1, .25 + .3 * rnd(i + 8), Math.cos(a) * .7], size:[.08, .5], pace:.16 + .08 * rnd(i), soft:.3 }; }), { color:'#f3d7ab', shade:'#b08d66', rise:.6 });
    // Losse wolkenflarden boven het dek; ze drijven onder en naast het toestel langs.
    this.puffs = mist(s, Array.from({ length:34 }, (_, i) => { const a = rnd(i * 3) - .5, z = 3.5 - 34 * rnd(i + 7); return { from:[a * (11 - z * 1.1), -.5 + .9 * rnd(i + 2), z], go:[0, 0, 3], size:[1.6 + 1.4 * rnd(i + 1), 2.2 + 1.6 * rnd(i + 1)], pace:.035 + .02 * rnd(i + 9), soft:.42 }; }), { color:'#fbe3cd', shade:'#8fb0c0', rise:.1 });
    this.reset();
  }
  reset() { this.n = 0; this.lg = 0; this.go = 0; this.wide = 0; this.last = -1; }
  set(n) { this.n = n; }
  add(i) { this.n = i + 1; }
  update(now, dt) {
    const still = calm(), t = still ? 2 : now, k = r => still ? 1 : 1 - Math.exp(-dt * r), n = this.n;
    // go: 0 = nog op de rail, 1 = weg. lg: de gok in stappen van tien keer, zodat elke sprong even lang duurt.
    if (n) { if (this.go < .02 && !still) this.lg = Math.min(this.lg, 0); this.lg += (Math.log10(n) - this.lg) * k(6.5); }
    this.go += ((n ? 1 : 0) - this.go) * k(n ? 4 : 7); if (!n && this.go < .002) { this.go = 0; this.lg = 0; }
    const m = 10 ** this.lg, go = this.go, s = mix(REST, far(m), go), up = high(m) * go, bump = crash(m) * smooth(.7, 1, go), x = pathX(s), flying = go * (1 - bump);
    const base = Math.max(0, height(x, s)), dive = clamp(2 - m), pitch = mix(.24, .46, dive) * bump - flying * mix(.17, -.05, smooth(.95, 1.5, up)), yaw = TURN * mix(1, .8, smooth(0, 14, s));
    const bob = still ? 0 : flying * smooth(0, .4, up), roll = bob * Math.sin(now * 1.15) * .035 + bump * mix(-.03, .05, dive) + flying * mix(-.13, .17, smooth(.95, 1.5, up));
    const floor = mix(.08, 0, smooth(0, .25, go)), y = base + floor + up + bump * (-.17 - this.dig(pitch)) + bob * Math.sin(now * 1.7) * .035;
    this.fly.position.set(x, y, s); this.fly.rotation.set(pitch, yaw, roll, 'YXZ');
    this.plane.spin(still ? .5 : (this.turn = (this.turn || 0) + dt * mix(4.5, 27, flying) * (1 - bump))); this.plane.haze(still ? 0 : flying);
    const T = this.truck; T.position.set(pathX(REST * (1 - go) - .16 * go), T.position.y, REST * (1 - go) - .16 * go);
    this.heap.visible = this.dust.mesh.visible = bump > .02; this.dust.uniforms.power.value = still ? 0 : bump;
    const nose = 3.05 * K * Math.cos(pitch), hx = x + Math.sin(yaw) * nose, hz = s + Math.cos(yaw) * nose;
    this.heap.position.set(hx, height(hx, hz) - .02, hz); this.heap.rotation.y = yaw; this.heap.scale.set(1, Math.max(.01, bump), 1); this.dust.mesh.position.copy(this.heap.position); this.dust.mesh.rotation.y = yaw;
    // De zon loopt mee; ver boven zee volstaat een donkere plek op het water.
    this.sun.target.position.set(x, y - .1, s + .8); this.sun.position.copy(this.sun.target.position).addScaledVector(LAMP, 13);
    const drop = y + .3, h = clamp(drop / LAMP.y, 0, 60); this.u.uCast.value.set(x - LAMP.x * h, s - LAMP.z * h, 1.1 + drop * .16, .5 / (1 + drop * .3));
    const lift = this.lift = y - base; this.u.uTime.value = this.dust.uniforms.time.value = t; this.u.uAt.value.set(x, Math.min(DECK, y - 1.7), s); this.u.uDeck.value = smooth(DECK - 3, DECK - .5, y); this.deck.visible = this.puffs.mesh.visible = this.u.uDeck.value > .01; this.puffs.uniforms.power.value = this.u.uDeck.value * .8; this.puffs.uniforms.time.value = t; this.puffs.mesh.position.set(x, this.u.uAt.value.y + .1, s);
    this.land.visible = this.sea.visible = this.u.uDeck.value < .99; this.u.uHigh.value = smooth(4.2, 6.4, this.lg) * go;
    // Camera: laag boven het zand, hoger zodra er iets te overzien is.
    const lo = smooth(.5, 3.2, lift), top = smooth(DECK - 2, DECK + 4, y);
    const slim = clamp((1 - this.stage.rect.w / this.stage.rect.h) * 2); // in een smalle strook kijkt de camera iets meer van opzij
    this.pose = { look:V(x + mix(-.1, -.08, go), y + mix(.26, .37, go) + mix(0, -.1, lo), s + .1), dir:V(mix(.06, .02, go) - slim * .17, mix(mix(mix(.145, .0, go * (1 - bump)), .23, lo), .13, top), 1), wide:(mix(3.45, 3.3, go) + lo * .15) * (1 - slim * .12) };
    const c = this.pose, floorY = Math.max(0, height(c.look.x + c.dir.x * 8, c.look.z + 8)) + .3, d = 8.6; if (c.look.y + c.dir.y * d < floorY) c.dir.y = (floorY - c.look.y) / d;
    this.grass.sort(T1.copy(c.look).addScaledVector(T2.copy(c.dir).normalize(), 5.6));
  }
  view() { const { look, dir, wide } = this.pose; return { look, dir, fitH:wide * .76, fitW:wide, snap:calm() ? 5 : 40 }; }
}
