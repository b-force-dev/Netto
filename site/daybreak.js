// De ochtend voor een maanreis: lucht vlak voor zonsopkomst, stil water, vlak moerasland, zoeklichten en koude damp.
import * as THREE from 'three';
import { noise } from './clay.js';
import { clamp, rnd } from './worlds.js';
import { ruis, RUIS } from './ruis.js';
import { slow } from './slow.js';

const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const HAZE = '#86687c';
export const SUN = new THREE.Vector3(.2, 0, -1).normalize(); // hier komt straks de zon op
const GRAIN = 'gl_FragColor.rgb += (h2(gl_FragCoord.xy * .013) - .5) / 255.;';

/* ---------- lucht ----------
   Een koepel om de camera, zodat de horizon klopt vanuit elke hoek en ook in het water. high: 0 = grond, 1 = ruimte. */
export function heaven(scene) {
  const uniforms = { sun:{ value:SUN }, high:{ value:0 }, time:{ value:0 }, moon:{ value:new THREE.Vector3(-.2, .4, -1).normalize() }, size:{ value:.0135 }, ruis };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ side:THREE.BackSide, depthWrite:false, fog:false, uniforms,
    vertexShader:'varying vec3 dir; void main(){ dir = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform vec3 sun, moon; uniform float high, time, size; ${RUIS}
      vec3 hex(float r, float g, float b){ return pow(vec3(r, g, b) / 255., vec3(2.2)); }
      void main(){
        vec3 d = normalize(dir); float h = max(d.y, 0.), side = dot(normalize(d.xz + 1e-5), sun.xz), near = pow(max(side * .5 + .5, 0.), 7.);
        // Van goud aan de horizon naar roze, paars en nachtblauw. Weg van de zon blijft het koeler.
        vec3 low = mix(hex(88., 84., 138.), hex(250., 184., 126.), near), rose = mix(hex(66., 68., 132.), hex(206., 122., 122.), near), plum = mix(hex(44., 54., 120.), hex(98., 82., 148.), near);
        vec3 c = mix(low, rose, smoothstep(0., .06, h)); c = mix(c, plum, smoothstep(.03, .14, h)); c = mix(c, hex(42., 58., 132.), smoothstep(.09, .26, h)); c = mix(c, hex(21., 32., 92.), smoothstep(.2, .5, h)); c = mix(c, hex(9., 14., 50.), smoothstep(.55, 1., h));
        c += hex(255., 150., 80.) * .5 * exp(-h * 26.) * pow(max(side, 0.), 26.);
        // Dunne wolkenstrepen, van onderen aangelicht.
        vec2 q = vec2(atan(d.x, -d.z) * 3.2, h * 21. + d.x * .9); float s = h > .36 ? 0. : smoothstep(.5, .78, fbm(q + vec2(time * .004, 3.))) * smoothstep(.012, .06, h) * smoothstep(.36, .15, h);
        c = mix(c, mix(hex(70., 58., 118.), hex(250., 142., 118.), near * smoothstep(.2, .03, h)), s * .5);
        c = mix(c, mix(hex(70., 120., 205.) * exp(-h * 9.), hex(3., 5., 20.), smoothstep(0., .4, h)), high);
        // Sterren, helderder naarmate de ochtend verder weg is.
        vec2 g = d.xz / (1. + d.y) * 54., id = floor(g); vec2 p = fract(g) - .5 - (vec2(h2(id), h2(id + 9.)) - .5) * .7; float b = h2(id + 31.);
        c += vec3(.8, .87, 1.) * smoothstep(.052, .0, length(p) / (.35 + b * b)) * step(.7, b) * mix(smoothstep(.2, .55, h) * .75, 1., high) * (.75 + .25 * sin(time * 1.3 + b * 60.));
        // De maan: een smalle sikkel met een vleug aardlicht.
        vec3 mx = normalize(cross(vec3(0, 1, 0), moon)), my = cross(moon, mx); vec2 o = vec2(dot(d, mx), dot(d, my)) / size; float r2 = dot(o, o);
        if (r2 < 1.35 && dot(d, moon) > 0.) {
          float e = fwidth(o.x) * 1.5, in_ = 1. - smoothstep(1. - e, 1. + e, sqrt(r2)); vec3 n = vec3(o, sqrt(max(0., 1. - r2)));
          float lit = smoothstep(-.02, .3, dot(n, normalize(vec3(-.66, -.52, -.42 + high * 1.2)))), spot = .62 + .34 * smoothstep(.28, .72, fbm(o * 2.4 + 5.)) + .1 * (n2(o * 13.) - .5);
          c = mix(c, c * .9 + hex(120., 135., 190.) * .1 * spot + vec3(1.08, .98, .82) * lit * spot * (1. - .28 * high), in_);
        }
        c += hex(255., 226., 180.) * .05 * exp(-sqrt(r2) * .55) * step(0., dot(d, moon));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
        ${GRAIN}
      }` }));
  m.frustumCulled = false;
  m.renderOrder = 10; // als laatste: alleen waar je lucht ziet
  scene.add(m);
  return uniforms;
}

/* ---------- land ----------
   Boven nul is land, daaronder ligt water. Alles in beeldmaat; alleen wat erop staat, heeft een ware grootte. */
export const ROAD = new THREE.CatmullRomCurve3([[0, 0], [-1.9, 2.5], [-4.1, 5], [-6.4, 8.2], [-8.6, 13], [-10.5, 20]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
const WAY = ROAD.getSpacedPoints(60);
export function beside(x, z) { let d = 1e9; for (const p of WAY) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); }
export function height(x, z) {
  const wild = noise(x * .3 + 40, 2, z * .42 + 17) - .5 + (noise(x * .95 + 3, 5, z * 1.3 + 8) - .5) * .4;
  const pad = 5.1 - Math.hypot(x * .86, z * (z > 0 ? 1.22 : .8)), way = 1.65 - beside(x, z);
  const back = (-z - 7.5) * .28 - 3.4 * smooth(.48, .7, noise(x * .085 + 12, 4, z * .15 + 2)), left = (-x - 11) * .5 - Math.max(0, z - 15), right = (x - 8.6 - Math.max(0, -z) * .15) * .5 + (z < -1 ? .4 : 0);
  const e = Math.max(pad, way, Math.min(back, 3), Math.min(left, 2), Math.min(right, 2)) + wild * 1.5 * (1 - smooth(.4, 1.6, Math.max(pad, way) ));
  return e > 0 ? .13 * (1 - Math.exp(-e * 2.6)) + .05 * Math.min(1, e) * (wild + .5) : Math.max(-.6, e * .4);
}
const axis = (from, to, step, grow, mid = 0) => { const out = [mid]; for (let v = mid, s = step; v < to; ) { v = Math.min(to, v + s); out.push(v); if (Math.abs(v) > 9) s *= grow; } const low = []; for (let v = mid, s = step; v > from; ) { v = Math.max(from, v - s); low.unshift(v); if (Math.abs(v) > 9) s *= grow; } return [...low, ...out]; };
const marsh = slow(function* () {
  const xs = axis(-190, 190, .27, 1.16), zs = axis(-210, 19, .25, 1.13), pos = [], clr = [], idx = [], c = new THREE.Color(), d = new THREE.Color(), n = xs.length;
  for (let j = 0; j < zs.length; j++) { if (j % 4 === 3) yield; const z = zs[j]; xs.forEach((x, i) => {
    const y = height(x, z), v = noise(x * .8 + 5, 8, z * 1.1 + 2), near = Math.exp(-(x * x + z * z) / 42);
    pos.push(x, y, z);
    c.set('#22483a').lerp(d.set('#4f7348'), smooth(.3, .75, v)).lerp(d.set('#6a5c4c'), smooth(.075, .02, y)).lerp(d.set('#a3937a'), near * .25);
    clr.push(c.r, c.g, c.b);
    if (i < n - 1 && j < zs.length - 1) { const a = j * n + i, b = a + n; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }); }
  yield;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setIndex(idx); yield; g.computeVertexNormals();
  return g;
});
export function wetland(scene) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1 });
  mat.onBeforeCompile = s => {
    s.uniforms.ruis = ruis;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLand;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLand = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vLand; ${RUIS} float fine(float f){ return clamp(1.4 - length(fwidth(vLand.xz)) * f * 2.2, 0., 1.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= 1. + (n2(vLand.xz * 2.) - .5) * .5 + (n2(vLand.xz * vec2(9., 5.)) - .5) * .6 * fine(9.) + (n2(vLand.xz * vec2(42., 17.)) - .5) * .6 * fine(42.);
        diffuseColor.rgb *= .5 + .5 * smoothstep(.0, .05, vLand.y);`)
      .replace('#include <fog_fragment>', '').replace('#include <opaque_fragment>', `#include <opaque_fragment>
        vec3 way = normalize(vLand - cameraPosition); float near = pow(max(dot(normalize(way.xz), vec2(${SUN.x.toFixed(3)}, ${SUN.z.toFixed(3)})) * .5 + .5, 0.), 7.);
        // Ver weg lost het land op in de ochtendnevel, in de kleur van de lucht erachter.
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mix(vec3(.09, .082, .235), vec3(.88, .44, .22), near), smoothstep(16., 60., vFogDepth) * .34 + smoothstep(50., 170., vFogDepth) * .6);`);
  };
  mat.customProgramCacheKey = () => 'moeras';
  scene.add(new THREE.Mesh(marsh(), mat));
  scene.add(new THREE.Mesh(track(), new THREE.MeshStandardMaterial({ vertexColors:true, roughness:1, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-4 })));
}
// De weg van de raket: twee banen grind met gras ertussen.
function track() {
  const P = ROAD.getSpacedPoints(120), pos = [], clr = [], idx = [], c = new THREE.Color(), bands = [[-.94, '#5a6450'], [-.86, '#d9d2bd'], [-.36, '#ded6c2'], [-.29, '#41603f'], [.29, '#41603f'], [.36, '#ded6c2'], [.86, '#d9d2bd'], [.94, '#5a6450']];
  P.forEach((p, i) => {
    const q = P[Math.min(120, i + 1)], o = P[Math.max(0, i - 1)], l = Math.hypot(q.x - o.x, q.z - o.z), tx = (q.x - o.x) / l, tz = (q.z - o.z) / l;
    bands.forEach(([k, tint], j) => {
      const x = p.x - tz * k, z = p.z + tx * k; pos.push(x, .205, z);
      c.set(tint).multiplyScalar(.82 + .36 * noise(x * 3, j, z * 3)); clr.push(c.r, c.g, c.b);
      if (i < 120 && j < 7) { const a = i * 8 + j, b = a + 8; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(clr, 3)); g.setIndex(idx); g.computeVertexNormals();
  if (g.attributes.normal.getY(3) < 0) { idx.reverse(); g.setIndex(idx); g.computeVertexNormals(); }
  return g;
}

/* ---------- water ----------
   De spiegeling is het echte beeld, van onder het water gezien, met een zachte rimpel erover. */
export class Water {
  // grid: maat van de rimpels; glsl: eigen kleur, met c, v, far en edge; head en uniforms horen daarbij.
  constructor(scene, { uniforms = {}, head = '', grid = 'w.xz * vec2(1.1, 2.6)', glsl = '' } = {}) {
    this.scene = scene; this.hide = []; this.turn = 0; // hide: te klein om in het water te zien
    this.target = new THREE.WebGLRenderTarget(512, 512, { type:THREE.HalfFloatType, samples:0 });
    this.eye = new THREE.PerspectiveCamera();
    this.uniforms = { map:{ value:this.target.texture }, place:{ value:new THREE.Matrix4() }, time:{ value:0 }, ruis, ...uniforms };
    const mesh = this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms:this.uniforms,
      vertexShader:'uniform mat4 place; varying vec4 at; varying vec3 w; void main(){ vec4 p = modelMatrix * vec4(position, 1.); w = p.xyz; at = place * p; gl_Position = projectionMatrix * viewMatrix * p; }',
      fragmentShader:`uniform sampler2D map; uniform float time; varying vec4 at; varying vec3 w; ${RUIS} ${head}
        void main(){
          vec3 v = cameraPosition - w; float far = length(v), k = 1. / (1. + far * .035);
          vec2 p = ${grid};
          vec2 r = vec2(fbm(p + vec2(time * .10, time * .16)), fbm(p * 1.7 + vec2(9. - time * .13, time * .09))) - .5;
          vec2 uv = at.xy / at.w + r * vec2(.016, .05) * k;
          // Een lange, zachte veeg: licht rekt uit op stil water.
          vec3 c = vec3(0.); float sum = 0.;
          for (int i = -2; i <= 2; i++) { float f = float(i), a = 1. - abs(f) * .3; c += texture2D(map, clamp(uv + vec2(0., f * .008 * (.5 + k)), .002, .998)).rgb * a; sum += a; }
          c /= sum; float edge = pow(1. - clamp(normalize(v).y, 0., 1.), 3.);
          c = mix(vec3(.006, .012, .045), c, .5 + .42 * edge) + vec3(.02, .03, .07) * smoothstep(.56, .8, r.x + .5) * k;${glsl}
          gl_FragColor = vec4(c, 1.);
          #include <colorspace_fragment>
          ${GRAIN}
        }` }));
    mesh.frustumCulled = false;
    const plane = new THREE.Plane(), cut = new THREE.Vector4(), q = new THREE.Vector4(), flip = new THREE.Matrix4().makeScale(1, -1, 1), size = new THREE.Vector2();
    mesh.onBeforeRender = (r, s, cam) => {
      if (cam === this.eye || s !== this.scene || this.turn++ % 2) return; // om het andere beeldje is genoeg voor stil water
      r.getDrawingBufferSize(size);
      const f = Math.min(1, 640 / Math.max(size.x, size.y)); this.target.setSize(Math.round(size.x * f), Math.round(size.y * f));
      // Dezelfde camera, gespiegeld in het vlak y = 0. Een tweede spiegeling in beeld houdt de voorkanten vooraan.
      const eye = this.eye; eye.matrixWorld.copy(flip).multiply(cam.matrixWorld).multiply(flip); eye.matrixWorldInverse.copy(eye.matrixWorld).invert(); eye.matrixAutoUpdate = eye.matrixWorldAutoUpdate = false;
      const P = eye.projectionMatrix.copy(cam.projectionMatrix), e = P.elements; e[9] *= -1;
      this.uniforms.place.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(P).multiply(eye.matrixWorldInverse);
      // Alles onder water valt weg: het vlak zelf is de voorste grens van deze camera.
      plane.set(UP, .01).applyMatrix4(eye.matrixWorldInverse); cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      q.set((Math.sign(cut.x) + e[8]) / e[0], (Math.sign(cut.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); cut.multiplyScalar(2 / cut.dot(q));
      e[2] = cut.x; e[6] = cut.y; e[10] = cut.z + 1; e[14] = cut.w;
      eye.projectionMatrixInverse.copy(P).invert(); eye.layers.disableAll(); eye.layers.enable(0);
      const old = r.getRenderTarget(), away = this.hide.filter(m => m.visible); for (const m of away) m.visible = false; mesh.visible = false; r.setRenderTarget(this.target); r.clear(); r.render(s, eye); r.setRenderTarget(old); mesh.visible = true; for (const m of away) m.visible = true;
    };
    scene.add(mesh);
  }
  // De spiegeling gebruikt eigen shaders. Die staan klaar voordat het beeld verschijnt.
  async warm(r, cam) { const old = r.getRenderTarget(); r.setRenderTarget(this.target); const done = r.compileAsync(this.scene, cam); r.setRenderTarget(old); return done; }
}
const UP = new THREE.Vector3(0, 1, 0);

/* ---------- zoeklichten: zachte bundels die op één plek beginnen ---------- */
export function beams(scene, list) {
  const g = new THREE.CylinderGeometry(1, .055, 1, 40, 14, true).translate(0, .5, 0), m = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, uniforms:{ power:{ value:1 } },
    vertexShader:'attribute float dim; varying vec3 n, v; varying float h, d; void main(){ h = position.y; d = dim; mat4 m = modelViewMatrix * instanceMatrix; vec4 p = m * vec4(position, 1.); v = -p.xyz; n = mat3(m) * vec3(position.x / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), 0., position.z / dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)); gl_Position = projectionMatrix * p; }',
    fragmentShader:`uniform float power; varying vec3 n, v; varying float h, d; void main(){ float k = pow(abs(dot(normalize(n), normalize(v))), 4.2); gl_FragColor = vec4(vec3(.62, .74, 1.) * k * pow(1. - h, 1.6) * d * power * (.3 + .7 * smoothstep(.0, .16, h)), 1.);
      #include <colorspace_fragment>
      }` });
  g.setAttribute('dim', new THREE.InstancedBufferAttribute(new Float32Array(list.map(b => b.dim)), 1));
  const mesh = new THREE.InstancedMesh(g, m, list.length), o = new THREE.Object3D(), way = new THREE.Vector3();
  mesh.frustumCulled = false;
  scene.add(mesh);
  return { mesh, power:m.uniforms.power, aim(t) {
    list.forEach((b, i) => { way.set(b.to[0] - b.at[0] + Math.sin(t * .11 + i * 2) * b.long * .035, b.to[1] - b.at[1], b.to[2] - b.at[2]).normalize(); o.position.set(...b.at); o.quaternion.setFromUnitVectors(UP, way); o.scale.set(b.wide, b.long, b.wide); o.updateMatrix(); mesh.setMatrixAt(i, o.matrix); });
    mesh.instanceMatrix.needsUpdate = true;
  } };
}

/* ---------- damp ----------
   Zachte vlokken die altijd naar de camera kijken. Elk vlokje: begin, richting, grootte van..tot, tempo en dekking. */
let smoke;
export const smokePiece = () => smokeTexture(), marshPieces = [marsh, smokePiece];
function smokeTexture() {
  if (smoke) return smoke;
  const n = 128, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n * 2 - 1, v = y / n * 2 - 1, r = Math.hypot(u, v), f = noise(u * 2.2 + 9, 1, v * 2.2 + 4) * .5 + noise(u * 5 + 3, 6, v * 5 + 8) * .32 + noise(u * 11 + 1, 2, v * 11) * .18;
    const a = smooth(1, .1, r + (f - .5) * .9) * smooth(1, .8, r), i = (y * n + x) * 4, k = 205 + 50 * smooth(.35, .65, f);
    data.set([k, k, k, a * 255], i);
  }
  smoke = new THREE.DataTexture(data, n, n); smoke.minFilter = THREE.LinearMipmapLinearFilter; smoke.magFilter = THREE.LinearFilter; smoke.generateMipmaps = true; smoke.needsUpdate = true;
  return smoke;
}
export function mist(parent, list, { color = '#cdd6f2', shade = '#59609a', rise = .5 } = {}) {
  const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)), put = (name, n, f) => g.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), n));
  g.instanceCount = list.length;
  put('from', 3, p => p.from); put('go', 3, p => p.go); put('kind', 4, (p, i) => [p.size[0], p.size[1], p.pace ?? .1, p.soft ?? .5]); put('seed', 1, (p, i) => [rnd(i * 3.7 + 1)]);
  const uniforms = { map:{ value:smokeTexture() }, time:{ value:0 }, power:{ value:1 }, tint:{ value:new THREE.Color(color) }, dark:{ value:new THREE.Color(shade) }, rise:{ value:rise } };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, uniforms,
    vertexShader:`attribute vec3 from, go; attribute vec4 kind; attribute float seed; uniform float time, rise; varying vec2 at; varying float a, up;
      void main(){ float u = kind.z > 0. ? fract(time * kind.z + seed) : .5, t = seed * 6.28 + (kind.z > 0. ? time * .12 * (seed - .5) : 0.), s = mix(kind.x, kind.y, u);
        vec4 p = modelViewMatrix * vec4(from + go * (kind.z > 0. ? 1. - (1. - u) * (1. - u) : 0.) + vec3(0., rise * s * .4, 0.), 1.); float big = length(modelMatrix[0].xyz);
        p.xy += (mat2(cos(t), sin(t), -sin(t), cos(t)) * position.xy) * s * big * vec2(1., .82); at = uv; up = position.y * cos(t) + position.x * sin(t); a = kind.w * (kind.z > 0. ? smoothstep(0., .18, u) * pow(1. - u, 1.3) : 1.); gl_Position = projectionMatrix * p; }`,
    fragmentShader:`uniform sampler2D map; uniform vec3 tint, dark; uniform float power; varying vec2 at; varying float a, up; void main(){ vec4 q = texture2D(map, at); gl_FragColor = vec4(mix(dark, tint, clamp(.5 + up * .5, 0., 1.)) * q.rgb, q.a * a * power);
      #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 3;
  parent.add(m);
  return { mesh:m, uniforms };
}
