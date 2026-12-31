// Een vel lijntjespapier, echt gevouwen tot vliegtuigje: elk punt kent zijn plek op het platte vel, dus lijnen en lagen kloppen met de vouwen.
import * as THREE from 'three';
import { noise } from './clay.js';

const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

/* ---------- vouwen ----------
   Het vel is 1 breed en 1,414 lang (A4). Hoeken naar het midden, schuine randen nog eens naar het midden, dubbel, vleugels omlaag. */
const L = Math.SQRT2, SLOPE = Math.tan(Math.PI / 8), SIZE = 2 / L;
const crease = y => .012 + .125 * (1 - y / L), outer = y => Math.max(crease(y), y > L - .5 / SLOPE ? (L - y) * SLOPE : .5);
const ROWS = 40, COLS = 12, KEEL = 4;

// hurt: 0 = strak gevouwen, 1 = neus in elkaar gedrukt en een vleugel geknakt.
function point(side, x, y, hurt, out) {
  const c = crease(y), open = .034 * (1 - y / L) + .003;
  let X, Y, Z = y - L * .5;
  if (x <= c) { const f = x / c; X = open * f; Y = -c * (1 - f); }
  else {
    const s = x - c;
    X = open + s * .984; Y = s * .17 + s * s * .3 + s * smooth(.24, 0, y) * .13;
  }
  if (hurt) {
    // De neus schuift als een harmonica in elkaar en knikt omhoog.
    const nose = smooth(.86, L, y) * hurt, k = Math.max(0, y - .86);
    Z -= nose * k * .66;
    Y += nose * k * .3 + (Math.abs(((k * 12) % 2) - 1) - .5) * .13 * nose;
    X += ((noise(y * 14, side * 3, 2) - .5) * .12 + k * .16 + x * .22) * nose;
    // Eén vleugel is dubbelgeslagen, de andere hangt.
    if (x > c) {
      const s = x - c, bend = side > 0 ? s - .13 - y * .2 : s - .24;
      if (bend > 0) { X -= bend * (side > 0 ? .62 : .1) * hurt; Y += bend * (side > 0 ? .8 : -.34) * hurt; }
      Y += (noise(x * 9 + side * 5, y * 7, 4) - .5) * .06 * hurt * smooth(0, .15, s);
    }
  }
  out[0] = side * X * SIZE; out[1] = Y * SIZE; out[2] = Z * SIZE;
}

const grid = () => once('grid', () => {
  const at = [], idx = [];
  for (const side of [-1, 1]) for (const wing of [0, 1]) {
    const n = wing ? COLS : KEEL, base = at.length;
    for (let i = 0; i <= ROWS; i++) for (let j = 0; j <= n; j++) {
      const y = L * (1 - (1 - i / ROWS) ** 1.25), c = crease(y);
      at.push([side, wing ? mix(c + 1e-5, Math.max(c + 1e-4, outer(y)), j / n) : c * j / n, y]);
      if (i < ROWS && j < n) { const a = base + i * (n + 1) + j, b = a + n + 1; side > 0 ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); }
    }
  }
  return { at, idx };
});
function shape(g, hurt = 0) {
  const { at, idx } = grid(), P = g.attributes.position ?? new THREE.BufferAttribute(new Float32Array(at.length * 3), 3), p = [0, 0, 0];
  at.forEach(([s, x, y], i) => { point(s, x, y, hurt, p); P.setXYZ(i, ...p); });
  if (!g.index) { g.setAttribute('position', P); g.setIndex(idx); g.setAttribute('leaf', new THREE.Float32BufferAttribute(at.flatMap(([s, x, y]) => [x, y, s]), 3)); }
  P.needsUpdate = true;
  g.computeVertexNormals(); g.attributes.normal.needsUpdate = true;
  g.boundingSphere ??= new THREE.Sphere(new THREE.Vector3(), 1.6);
  return g;
}

/* ---------- papier ----------
   Zon van voren kaatst terug, zon van achteren schijnt erdoorheen: één laag licht op, vier lagen bij de neus blijven donker. */
export function makePaper() {
  const uniforms = { sun:{ value:new THREE.Vector3(0, 1, 0) }, glow:{ value:new THREE.Color('#ffd9a0') }, lit:{ value:1 } };
  const m = new THREE.MeshStandardMaterial({ color:'#f8f6f0', emissive:'#fffaf0', emissiveIntensity:.09, roughness:.86, side:THREE.DoubleSide });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 leaf; varying vec3 vLeaf;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLeaf = leaf;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vLeaf; uniform vec3 sun, glow; uniform float lit; float layers = 1.;
      float ph(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float pn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(ph(i), ph(i + vec2(1, 0)), f.x), mix(ph(i + vec2(0, 1)), ph(i + vec2(1, 1)), f.x), f.y); }
      float rule(float v, float w){ float e = fwidth(v), d = abs(fract(v / .054 + .5) - .5) * .054; return (1. - smoothstep(w, w + e * 1.2, d)) * min(1., w * 2.4 / max(e, 1e-5)); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec2 f = vLeaf.xy; float nose = 1.41421, free = (f.x + f.y - .70711) * .70711, flap = step(0., free);
        // Spiegel de flap terug over zijn vouw: zo lopen de lijntjes schuin, zoals bij echt papier.
        vec2 q = vec2(f.x, nose - f.y); const vec2 k = vec2(.382683, .92388); vec2 b = 2. * dot(q, k) * k - q; b.y = nose - b.y;
        layers = 1. + flap + step(.91421, f.y) + flap * step(.91421, b.y);
        float ink = mix(rule(f.y - .02, .0012), rule(b.y - .02, .0012), flap);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33, .5, .8), ink * .5);
        float red = 1. - smoothstep(.0014, .0014 + fwidth(f.x) * 1.3, abs(f.x - .335)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85, .3, .3), red * .5 * (1. - flap) * step(vLeaf.z, 0.));
        diffuseColor.rgb *= .97 + .05 * pn(f * 60.) - .035 * pn(f * 9.);
        // De losse rand van de flap: een dun licht randje en een zachte schaduw op het vel eronder.
        diffuseColor.rgb *= 1. - .46 * (1. - flap) * exp(free / .011) * step(free, 0.) - .2 * (1. - flap) * exp(free / .05) * step(free, 0.);
        float fold = abs(f.x - (.012 + .125 * (1. - f.y / nose))); diffuseColor.rgb *= 1. - .16 * exp(-fold / .006);`)
      .replace('#include <opaque_fragment>', `
        { vec3 V0 = normalize(vViewPosition), N0 = normalize(normal), S0 = normalize((viewMatrix * vec4(sun, 0.)).xyz);
          float face = dot(N0, S0), front = max(face, 0.), through = max(-face, 0.);
          vec3 thin = mix(vec3(1.), vec3(1., .86, .62), clamp((layers - 1.) * .5, 0., 1.)) * pow(.6, layers - 1.);
          float fibre = .9 + .2 * pn(vLeaf.xy * 26.);
          outgoingLight += diffuseColor.rgb * glow * lit * (front * .9 + (through * .85 + .06) * thin * fibre); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'gevouwen';
  const g = shape(new THREE.BufferGeometry()), mesh = new THREE.Mesh(g, m); let was = 0;
  return { mesh, uniforms, hurt(k) { if (Math.abs(k - was) > .004 || (k !== was && (!k || k === 1))) shape(g, was = k); } };
}

/* ---------- het spoor: een zacht lint dat altijd naar de camera kijkt ---------- */
export function makeTrail(scene, most = 640, color = '#fff2d2') {
  const g = new THREE.BufferGeometry(), at = new Float32Array(most * 6), way = new Float32Array(most * 6), side = new Float32Array(most * 4), idx = [];
  for (let i = 0; i < most - 1; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  for (const [name, list, n] of [['position', at, 3], ['way', way, 3], ['side', side, 2]]) g.setAttribute(name, new THREE.BufferAttribute(list, n));
  g.setIndex(idx);
  const uniforms = { tint:{ value:new THREE.Color(color) }, wide:{ value:.08 }, power:{ value:1 } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms,
    vertexShader:`attribute vec3 way; attribute vec2 side; uniform float wide; varying vec2 v; varying float far;
      void main(){ vec4 p = modelViewMatrix * vec4(position, 1.); vec3 t = (modelViewMatrix * vec4(way, 0.)).xyz, n = cross(t, p.xyz); v = side; far = -p.z;
        p.xyz += normalize(n + vec3(0., 1e-5, 0.)) * side.x * wide * (.45 + .55 * side.y); gl_Position = projectionMatrix * p; }`,
    fragmentShader:`uniform vec3 tint; uniform float power; varying vec2 v; varying float far;
      void main(){ float a = pow(1. - v.x * v.x, 1.4) * smoothstep(0., .1, v.y) * (.34 + .56 * v.y * v.y); gl_FragColor = vec4(tint, a * power);
        #include <colorspace_fragment>
      }` }));
  mesh.frustumCulled = false; mesh.renderOrder = 4;
  scene.add(mesh);
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  return { mesh, uniforms, draw(path, n = most) { // path(v, uit): v = 0 is de worp, v = 1 het vliegtuigje
    n = Math.min(most, Math.max(8, Math.round(n)));
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1); path(v, p); path(Math.min(1, v + .5 / n), q); if (v === 1) { path(1 - .5 / n, q); q.sub(p).negate(); } else q.sub(p);
      q.normalize();
      for (const s of [0, 1]) { const k = (i * 2 + s) * 3; at.set([p.x, p.y, p.z], k); way.set([q.x, q.y, q.z], k); side.set([s * 2 - 1, v], (i * 2 + s) * 2); }
    }
    g.setDrawRange(0, (n - 1) * 6);
    for (const name of ['position', 'way', 'side']) g.attributes[name].needsUpdate = true;
  } };
}
