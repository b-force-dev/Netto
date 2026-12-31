// Door het raam naar buiten: de daken in de avondzon, dan wolken, en voor heel gekke gokken de hele aarde.
import * as THREE from 'three';
import { join } from './clay.js';
import { mist } from './daybreak.js';
import { SUN } from './paperhall.js';
import { clamp, rnd } from './worlds.js';
import { ruis, RUIS } from './ruis.js';

const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, O = new THREE.Object3D(), C = new THREE.Color();
// De ruis in de ruimte van de aarde, wolken en maan is uitgerekend: zo houdt de aarde haar landen.
const NOISE = RUIS + `
  float h3(vec3 p){ p = fract(p * vec3(.1031, .1130, .0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
  float n3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y), mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p){ return n3(p) * .5 + n3(p * 2.03 + 3.) * .27 + n3(p * 4.1 + 7.) * .15 + n3(p * 8.3) * .08; }`;

/* ---------- lucht, sterren en aarde in één koepel ---------- */
function dome(scene) {
  const uniforms = { sun:{ value:SUN }, high:{ value:0 }, earth:{ value:0 }, far:{ value:1.01 }, down:{ value:new THREE.Vector3(0, -1, -.35).normalize() }, moon:{ value:new THREE.Vector3(-.3, .02, -1).normalize() }, full:{ value:0 }, time:{ value:0 }, ruis };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ side:THREE.BackSide, depthTest:false, depthWrite:false, uniforms,
    vertexShader:'varying vec3 dir; void main(){ dir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform vec3 sun, down, moon; uniform float high, earth, far, full, time; ${NOISE}
      vec3 hex(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
      void main(){
        vec3 d = normalize(dir); float h = max(d.y, 0.), near = pow(max(dot(normalize(d.xz + 1e-5), normalize(sun.xz)) * .5 + .5, 0.), 3.);
        vec3 c = mix(mix(hex(226., 190., 176.), hex(255., 214., 150.), near), mix(hex(120., 160., 214.), hex(214., 184., 186.), near), smoothstep(0., .14, h));
        c = mix(c, hex(62., 118., 200.), smoothstep(.08, .34, h)); c = mix(c, hex(22., 66., 146.), smoothstep(.3, .9, h));
        vec2 q = vec2(atan(d.x, -d.z) * 3., h * 17.); float s = smoothstep(.5, .8, n2(q + time * .006) * .6 + n2(q * vec2(2.3, 2.) + 5.) * .4) * smoothstep(.01, .06, h) * smoothstep(.42, .16, h);
        c = mix(c, hex(255., 214., 184.), s * .6);
        c = mix(c, mix(hex(13., 32., 86.), hex(4., 9., 36.), smoothstep(-.35, .25, d.y)), high);
        vec3 a = abs(d); vec2 sp = a.x > a.y && a.x > a.z ? d.yz / a.x : a.y > a.z ? d.xz / a.y : d.xy / a.z; sp *= 34.; vec2 id = floor(sp), p = fract(sp) - .5 - (vec2(h2(id + a.x * 0.), h2(id + 9.)) - .5) * .7; float b = h2(id + 31.);
        c += vec3(.85, .9, 1.) * smoothstep(.06, 0., length(p) / (.4 + b * b)) * step(.62, b) * high * (.75 + .25 * sin(time * 1.2 + b * 60.));
        if (earth > 0.) { // de aarde, van bovenaf bekeken op afstand 'far' (in aardstralen)
          float k = dot(d, down), miss = sqrt(max(0., 1. - k * k)) * far, disc = k > 0. ? 1. - miss : -1.;
          vec3 air = hex(120., 180., 255.) * exp(-max(miss - 1., 0.) * 26. / max(.3, far - 1.)) * step(0., k) * .8;
          vec3 e = c + air * step(0., k);
          if (disc > 0.) {
            float t = k * far - sqrt(max(0., 1. - miss * miss)); vec3 n = d * t - down * far, g = n + vec3(time * .0008, 0., 0.);
            float land = smoothstep(.5, .55, fbm(g * 2.3 + 11.)), dry = fbm(g * 5. + 2.), cloud = smoothstep(.48, .74, fbm(g * 3.4 + vec3(fbm(g * 4.) * 1.3) + 20.));
            vec3 ground = mix(mix(hex(16., 62., 140.), hex(34., 104., 176.), dry), mix(hex(70., 112., 62.), hex(190., 158., 104.), smoothstep(.35, .7, dry)), land); ground = mix(ground, vec3(.95, .93, .9), cloud * .88);
            float light = smoothstep(-.15, .7, dot(n, normalize(vec3(.7, .75, .35)))), edge = pow(1. - clamp(dot(n, -d), 0., 1.), 2.6);
            e = mix(e, ground * (.06 + 1.05 * light) + hex(110., 175., 255.) * edge * (.15 + .85 * light), smoothstep(0., .006, disc));
          }
          c = mix(c, e, earth);
          // De maan komt in zicht voor wie echt overdrijft.
          vec3 mx = normalize(cross(vec3(0, 1, 0), moon)), my = cross(moon, mx); vec2 o = vec2(dot(d, mx), dot(d, my)) / .042; float r = length(o);
          if (dot(d, moon) > 0. && r < 1.2) { float e2 = fwidth(o.x) * 1.5; vec3 n = vec3(o, sqrt(max(0., 1. - r * r))); float lit = smoothstep(-.05, .5, dot(n, normalize(vec3(.75, .3, .35)))), spot = .6 + .42 * smoothstep(.36, .62, fbm(n * 1.7 + 4.)) - .16 * smoothstep(.5, .7, n3(n * 7.)); c = mix(c, vec3(.95, .92, .84) * spot * (.05 + lit), (1. - smoothstep(1. - e2, 1. + e2, r)) * full); }
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb += (h2(gl_FragCoord.xy * .013) - .5) / 255.;
      }` }));
  m.frustumCulled = false; m.renderOrder = -10; scene.add(m);
  return uniforms;
}

/* ---------- stad ---------- */
const HALL = { x:1.5, z:-13.5, w:3.1, d:9, wall:3.4, rise:1.7 }; // de gymzaal van buiten
export const WINDOW = new THREE.Vector3(HALL.x, 2.1, HALL.z + HALL.d / 2 + .1);
const river = z => -15 + Math.sin(z * .055) * 9 + Math.sin(z * .021 + 1) * 14;
let map;
const plan = () => map ??= layout();
function layout() {
  const list = [], trees = [], turn = .22, c = Math.cos(turn), s = Math.sin(turn);
  for (let i = -26; i <= 26; i++) for (let j = -40; j <= 10; j++) {
    const k = i * 97 + j * 31, street = (i % 4 === 0 ? 1 : 0) + (j % 5 === 0 ? 1 : 0), u = i * 1.72, w = j * 1.72, x = u * c - w * s, z = u * s + w * c - 6;
    const far = Math.hypot(x, z + 12), wet = Math.abs(x - river(z)) < 3.4, own = Math.abs(x - HALL.x) < HALL.w + 1.5 && Math.abs(z - HALL.z) < HALL.d / 2 + 2.4;
    if (wet || own || far > 58 || rnd(k) < smooth(30, 60, far) * .8) continue;
    if (street) { if (rnd(k + 2) < .34) trees.push([x, z, .35 + .3 * rnd(k + 3)]); continue; }
    if (rnd(k + 5) < .07) { for (let q = 0; q < 3; q++) trees.push([x + (rnd(k + q) - .5) * 1.4, z + (rnd(k + q + 7) - .5) * 1.4, .45 + .35 * rnd(k + q + 3)]); continue; }
    list.push({ x, z, a:-turn + (rnd(k + 9) < .5 ? 0 : Math.PI / 2), w:1.5 + .2 * rnd(k + 1), d:1.5 + .2 * rnd(k + 4), h:1.1 + 1.5 * rnd(k + 6) ** 1.4, k });
  }
  return { list, trees };
}
// De gymzaal, met het open raam waar het lint uit komt, en twee kerktorens voor het silhouet.
let built;
const school = () => {
  if (built) return built;
  const L = [], { x, z, w, d, wall:hw, rise } = HALL, front = new THREE.Shape(); front.moveTo(-w, 0); front.lineTo(w, 0); front.lineTo(w, hw); for (let i = 1; i <= 20; i++) { const a = i / 20 * Math.PI; front.lineTo(Math.cos(a) * w, hw + Math.sin(a) * rise); }
  const hole = new THREE.Path(); hole.moveTo(-1.2, 1.3); hole.lineTo(-1.2, 2.9); hole.absarc(0, 2.9, 1.2, Math.PI, 0, true); hole.lineTo(1.2, 1.3); front.holes.push(hole);
  L.push([new THREE.ExtrudeGeometry(front, { depth:d, bevelEnabled:false, curveSegments:16 }).translate(x, 0, z - d / 2), '#b8694a']);
  const cap = new THREE.Shape(); for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI; cap[i ? 'lineTo' : 'moveTo'](Math.cos(a) * (w + .18), hw + Math.sin(a) * (rise + .16)); } for (let i = 20; i >= 0; i--) { const a = i / 20 * Math.PI; cap.lineTo(Math.cos(a) * w, hw + Math.sin(a) * rise); }
  L.push([new THREE.ExtrudeGeometry(cap, { depth:d + .5, bevelEnabled:false }).translate(x, 0, z - d / 2 - .25), '#4d6f86']);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) L.push([new THREE.CylinderGeometry(.5, .5, .06, 18, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).rotateX(s > 0 ? 0 : 0).translate(x + s * w, 2.3, z - 3.4 + i * 1.7), '#ffd58a'], [new THREE.BoxGeometry(.06, 1.3, 1).translate(x + s * w, 1.68, z - 3.4 + i * 1.7), '#ffd58a']);
  // Boven vaste ruitjes, onder twee ramen die wijd openstaan: daar vliegt het naar buiten.
  const pane = (px, py, w, h, turn = 0, at = x) => L.push([new THREE.BoxGeometry(w, h, .06).translate(px, py, 0).rotateY(turn).translate(at, 0, z + d / 2 + .02), '#efe4cc']);
  for (const q of [-.6, 0, .6]) pane(q, 3.45, .06, 1.1); pane(0, 2.9, 2.4, .08);
  for (const s of [-1, 1]) { const turn = s * 1.9, at = x + s * 1.2; for (const q of [.03, .57, 1.1]) pane(-s * q, 2.1, .07, 1.6, turn, at); for (const y of [1.33, 2.1, 2.87]) pane(-s * .57, y, 1.14, .07, turn, at); }
  for (const [cx, cz, k] of [[-9, -31, 1], [17, -40, .85]]) L.push([new THREE.BoxGeometry(2 * k, 7 * k, 2 * k).translate(cx, 3.5 * k, cz), '#d8c3a2'], [new THREE.ConeGeometry(1.5 * k, 5 * k, 4).rotateY(Math.PI / 4).translate(cx, 9.5 * k, cz), '#4d6f86'], [new THREE.BoxGeometry(3 * k, 3 * k, 6.4 * k).translate(cx, 1.5 * k, cz - 4 * k), '#d8c3a2'], [new THREE.CylinderGeometry(.01, 2.2 * k, 2 * k, 4).rotateY(Math.PI / 4).scale(1, 1, 2).translate(cx, 4 * k, cz - 4 * k), '#8f4434']);
  return built = join(L);
};
// Alles wat vooraf in hapjes klaar kan, zie slow.js.
export const aloftPieces = [plan, school];
function town(scene) {
  const all = new THREE.Group(), { list, trees } = plan(); scene.add(all);
  const wall = new THREE.MeshStandardMaterial({ roughness:.9 });
  wall.onBeforeCompile = s => {
    s.uniforms.ruis = ruis;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBrick, vSide;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvec3 big = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vBrick = position * big; vSide = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vBrick, vSide; ${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
      vec2 g = vec2(abs(vSide.x) > .5 ? vBrick.z : vBrick.x, vBrick.y) / vec2(.37, .46), at = abs(fract(g) - .5); float ew = max(fwidth(g.x), fwidth(g.y)), win = (1. - smoothstep(.2 - ew, .2 + ew, at.x)) * (1. - smoothstep(.29 - ew, .29 + ew, at.y)) * clamp(1.6 - ew * 2.5, 0., 1.);
      diffuseColor.rgb *= .55 + .45 * smoothstep(0., 1.2, vBrick.y); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .1, .17), win * .85);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1., .62, .25) * win * step(.8, h2(floor(g) + floor(vBrick.xz))) * .7;');
  };
  wall.customProgramCacheKey = () => 'gevel';
  const roof = new THREE.BufferGeometry(); // zadeldak: 1 breed, 1 hoog, 1 diep
  { const a = [-.54, 0, .53], b = [.54, 0, .53], c = [0, 1, .5], d = [-.54, 0, -.53], e = [.54, 0, -.53], f = [0, 1, -.5]; roof.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, e, d, f, b, e, f, b, f, c, d, a, c, d, c, f].flat(), 3)); roof.computeVertexNormals(); }
  const many = (g, m, n) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; all.add(q); return q; }, plain = new THREE.MeshStandardMaterial({ roughness:.9 });
  const bodies = many(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), wall, list.length), roofs = many(roof, plain, list.length), stacks = many(new THREE.BoxGeometry(.16, .5, .22), plain, list.length);
  list.forEach((b, i) => {
    O.position.set(b.x, 0, b.z); O.rotation.set(0, b.a, 0); O.scale.set(b.w, b.h, b.d); O.updateMatrix(); bodies.setMatrixAt(i, O.matrix); bodies.setColorAt(i, C.set(['#d9b28c', '#c98f6f', '#e3cdac', '#b7775c', '#cfc0ad', '#d8a27c'][Math.floor(rnd(b.k + 11) * 6)]));
    O.position.y = b.h; O.scale.set(b.w, .62 + .3 * rnd(b.k + 13), b.d); O.updateMatrix(); roofs.setMatrixAt(i, O.matrix); roofs.setColorAt(i, C.set(['#a4492f', '#b75b38', '#8f4434', '#5d6478', '#c06a42', '#6b5560'][Math.floor(rnd(b.k + 17) * 6)]));
    O.scale.set(1, 1, 1); O.position.set(b.x + Math.cos(b.a) * .32, b.h + .55, b.z - Math.sin(b.a) * .32); O.updateMatrix(); stacks.setMatrixAt(i, O.matrix); stacks.setColorAt(i, C.set('#8c5a48'));
  });
  const green = many(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ roughness:1, flatShading:true }), trees.length);
  trees.forEach(([x, z, r], i) => { O.position.set(x, r * 1.1, z); O.rotation.set(i, i * 2, 0); O.scale.set(r, r * 1.15, r); O.updateMatrix(); green.setMatrixAt(i, O.matrix); green.setColorAt(i, C.set(['#4f7a45', '#6b8c48', '#8a9a4c'][i % 3])); });
  const { x, z, d } = HALL;
  all.add(new THREE.Mesh(school(), new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.85 })));
  const inside = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.9).translate(x, 2.7, z + d / 2 - .4), new THREE.MeshBasicMaterial({ color:'#ffcf85' })); all.add(inside);
  return all;
}
function land(scene) {
  const uniforms = { size:{ value:1 }, fade:{ value:1 }, ruis }, m = new THREE.Mesh(new THREE.CircleGeometry(700, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent:true, uniforms,
    vertexShader:'varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader:`varying vec3 w; uniform float size, fade; ${NOISE}
      void main(){
        vec2 p = w.xz / size; float px = length(fwidth(p)), far = length(cameraPosition - w);
        vec2 q = p + (n2(p * .03) - .5) * 16., cell = floor(q / vec2(9., 14.)); float v = h2(cell);
        vec3 field = v < .3 ? vec3(.24, .34, .12) : v < .55 ? vec3(.42, .42, .15) : v < .8 ? vec3(.58, .45, .19) : vec3(.12, .22, .1);
        field *= .85 + .3 * n2(q * vec2(1.6, .2)) * clamp(2. - px, 0., 1.); vec2 ed = min(fract(q / vec2(9., 14.)), 1. - fract(q / vec2(9., 14.))) * vec2(9., 14.); field = mix(field, vec3(.08, .14, .07), (1. - smoothstep(.2, .6 + px, min(ed.x, ed.y))) * clamp(1.5 - px * .3, 0., 1.));
        field = mix(field, vec3(.3, .33, .15), smoothstep(4., 14., px)); field = mix(field, vec3(.1, .19, .09), smoothstep(.56, .66, n2(p * .022 + 9.)) * .85);
        float edge = length(p + vec2(0., 12.)) + (n2(p * .12) - .5) * 22.; vec3 c = mix(vec3(.3, .24, .22) * (.85 + .3 * n2(p * 2.)), field, smoothstep(50., 58., edge));
        float rx = -15. + sin(p.y * .055) * 9. + sin(p.y * .021 + 1.) * 14., wet = 1. - smoothstep(2.5, 2.7 + px, abs(p.x - rx)); c = mix(c, vec3(.32, .42, .56), wet);
        c *= vec3(1.12, .98, .86); vec3 haze = mix(vec3(.76, .54, .45), vec3(1., .69, .36), pow(max(dot(normalize(w.xz - cameraPosition.xz), ${`vec2(${SUN.x.toFixed(3)}, ${SUN.z.toFixed(3)})`}) * .5 + .5, 0.), 3.));
        c = mix(c, haze, 1. - exp(-pow(far / 95., 1.4)));
        gl_FragColor = vec4(c, fade);
        #include <colorspace_fragment>
      }` }));
  m.renderOrder = -5; scene.add(m);
  return { m, uniforms };
}
// Een vlucht vogels: twee gebogen vleugels, meer is het niet.
function flock(scene, n = 11) {
  const g = new THREE.BufferGeometry(), P = [], add = (...q) => P.push(...q.flat()), f = [0, 0, .34], t = [0, 0, -.3];
  for (const s of [-1, 1]) { const a = [s * .42, .1, .1], b = [s * .4, .09, -.1], e = [s * .95, 0, -.16]; add(f, a, t, a, b, t, a, e, b); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const time = { value:0 }, m = new THREE.MeshBasicMaterial({ color:'#27344f', side:THREE.DoubleSide });
  m.onBeforeCompile = s => { s.uniforms.time = time; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float time;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat fl = sin(time * 6. + instanceMatrix[3].x * 3.) * .5 + .12; transformed.y += abs(position.x) * fl * .7;'); };
  const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; scene.add(q);
  return { q, time, place(t, size, show) { q.visible = show > .02; for (let i = 0; i < n; i++) { const r = i ? Math.ceil(i / 2) : 0, s = i % 2 ? 1 : -1; O.position.set(-3.9 + r * .62 + Math.sin(t * .4 + i) * .08, 1.25 + s * r * .2 + r * .1 + Math.sin(t * .7 + i * 2) * .06, -6.5 - r * .35); O.rotation.set(0, -1.25, 0); O.scale.setScalar(.34 * size * show); O.updateMatrix(); q.setMatrixAt(i, O.matrix); } q.instanceMatrix.needsUpdate = true; } };
}

export class Aloft {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.fog = new THREE.Fog('#dcb394', 24, 150);
    this.sky = dome(s); this.land = land(s); this.town = town(s); this.birds = flock(s);
    s.add(this.soft = new THREE.HemisphereLight('#b5d0ff', '#8a6a58', 1.15));
    const sun = new THREE.DirectionalLight('#ffca86', 3.4); sun.position.copy(SUN).multiplyScalar(20); s.add(sun);
    this.clouds = new THREE.Group(); s.add(this.clouds);
    this.puffs = mist(this.clouds, Array.from({ length:120 }, (_, i) => { const far = 4 + 50 * rnd(i * 3) ** 1.6, a = (rnd(i + 5) - .5) * 2.2, big = 1.5 + far * .085; return { from:[Math.sin(a) * far * 1.25, (rnd(i + 2) - .5) * 1.2, 5 - Math.cos(a) * far], go:[0, 0, 0], size:[big, big], pace:0, soft:.92 }; }).sort((a, b) => a.from[2] - b.from[2]), { color:'#fff3e2', shade:'#6f80bd', rise:0 });
  }
  // lg: aantal nullen in de gok. 2,5 = net buiten, 9 = halverwege de maan.
  update(lg, t) {
    const size = this.size = 10 ** (-.52 * (lg - 2.48)), deep = this.deep = 9 + 4 * smooth(2.5, 4.5, lg), near = smooth(6.4, 5.7, lg);
    this.town.scale.setScalar(size); this.town.position.y = -deep; this.town.visible = size > .02;
    this.land.m.position.y = -deep; this.land.m.visible = near > .01; this.land.uniforms.size.value = size; this.land.uniforms.fade.value = near;
    const c = smooth(3.7, 4.7, lg) * smooth(7.1, 6.3, lg); this.clouds.visible = c > .01; this.puffs.uniforms.power.value = c; this.clouds.position.set(Math.sin(t * .03) * 1.2, -4.6 - 3 * smooth(5, 6.8, lg), 0);
    this.birds.time.value = t; this.birds.place(t, 1, smooth(2.95, 3.3, lg) * smooth(5, 4.4, lg));
    this.sky.time.value = t; this.sky.high.value = smooth(5.3, 7, lg); this.sky.earth.value = 1 - near;
    const over = clamp((lg - 6) / 3, 0, 1), wide = 1.36 * Math.exp(-over * 2.15), dip = wide + .14; // hoe groot de aarde nog is, en hoe ver haar midden onder de horizon ligt
    this.sky.far.value = 1 / Math.sin(wide); this.sky.down.value.set(-.12 * over * Math.cos(dip), -Math.sin(dip), -Math.cos(dip)).normalize(); this.sky.full.value = smooth(7.6, 8.6, lg);
  }
}
