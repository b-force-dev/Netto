// Een oude gymzaal in de late middag: hoge boogramen, houten spanten, een glimmende planken vloer en zon met stof erin.
import * as THREE from 'three';
import { join } from './clay.js';
import { Water } from './daybreak.js';
import { clamp, rnd } from './worlds.js';
import { ruis, RUIS } from './ruis.js';
import { slow } from './slow.js';

const W = 9, HIGH = 11, RISE = 3.6, NEAR = 17, END = -25, BAY = 5.2, FIRST = -22.6; // halve breedte, wandhoogte, kap, voor- en achterwand
const HALF = 1.45, SILL = 3, SPRING = 8.8, BAYS = 7;
export const SUN = new THREE.Vector3(1, .47, -.46).normalize(); // hier staat de zon: rechts achter de ramen
const POWER = [.55, .9, 1, .5, 0, 0, 0]; // achter de andere ramen staan bomen
const middle = i => FIRST + BAY * (i + .5);

/* ---------- zon door de ramen ----------
   Reken vanaf elk punt terug naar het raam. Zo vallen de ruitjes scherp op de vloer en zacht op de overkant. */
const LIGHT = `const vec3 SUN = vec3(${SUN.toArray().map(v => v.toFixed(5)).join(', ')});
  float beam(vec3 p, float bars){
    float t = max((${W.toFixed(2)} - p.x) / SUN.x, 0.), e = .025 + .011 * t; vec3 q = p + SUN * t;
    float i = floor((q.z - ${FIRST.toFixed(2)}) / ${BAY.toFixed(2)}); if (i < 0. || i > ${(BAYS - 1).toFixed(1)}) return 0.;
    float z = q.z - ${FIRST.toFixed(2)} - (i + .5) * ${BAY.toFixed(2)}, y = q.y;
    float d = min(y < ${SPRING.toFixed(2)} ? ${HALF.toFixed(2)} - abs(z) : ${HALF.toFixed(2)} - length(vec2(z, y - ${SPRING.toFixed(2)})), y - ${SILL.toFixed(2)});
    float a = smoothstep(-e, e, d) * (i < .5 ? .55 : i < 1.5 ? .9 : i < 2.5 ? 1. : i < 3.5 ? .5 : 0.), bz = abs(fract(z / .725 + .5) - .5) * .725, by = abs(fract((y - ${SILL.toFixed(2)}) / .97 + .5) - .5) * .97;
    return a * (1. - bars * min(1., .05 / e) * (1. - smoothstep(.035 - e, .035 + e, bz))) * (1. - bars * min(1., .05 / e) * (1. - smoothstep(.035 - e, .035 + e, by)));
  }`;
// Hetzelfde sommetje voor het vliegtuigje: hoeveel zon krijgt deze plek?
export function sunAt(p) {
  const t = Math.max(0, (W - p.x) / SUN.x), y = p.y + SUN.y * t, z = p.z + SUN.z * t, i = Math.floor((z - FIRST) / BAY), c = z - FIRST - (i + .5) * BAY, e = .5;
  if (i < 0 || i >= BAYS) return 0;
  const d = Math.min(y < SPRING ? HALF - Math.abs(c) : HALF - Math.hypot(c, y - SPRING), y - SILL), k = clamp((d + e) / (2 * e));
  return k * k * (3 - 2 * k) * POWER[i];
}
const WARM = 'vec3(3.1, 2.02, 1.02)';

// Verf, hout en ijzer. Kleur per punt, zon per beeldpunt.
function sunny(options, { color = '', after = '', head = '', uniforms = {}, key = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness:.85, ...options });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms, { ruis });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGloss; varying float vKind; varying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvKind = aGloss; vAt = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAt; varying float vKind; ${RUIS} ${LIGHT} ${head}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + color)
      .replace('#include <opaque_fragment>', `{ vec3 N0 = inverseTransformDirection(normalize(normal), viewMatrix); float day = beam(vAt + N0 * .02, 1.);
          outgoingLight += diffuseColor.rgb * ${WARM} * day * max(dot(N0, SUN), 0.);
          ${after} }\n#include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'zaal' + key;
  return m;
}

const box = (c, x, y, z, w, h, d) => [new THREE.BoxGeometry(w, h, d).translate(x, y, z), c];
const vault = x => HIGH + RISE * Math.sqrt(Math.max(0, 1 - (x / W) ** 2));
const arch = (hw, sill, spring) => { const p = new THREE.Path(); p.moveTo(-hw, sill); p.lineTo(-hw, spring); p.absarc(0, spring, hw, Math.PI, 0, true); p.lineTo(hw, sill); p.closePath(); return p; };
const BIG = { hw:3.7, sill:3.5, spring:8.3 };

function walls() {
  const L = [], long = NEAR - END;
  // De zijwanden, met echte gaten voor de ramen en een dikke dagkant.
  const s = new THREE.Shape([[-long / 2, 0], [long / 2, 0], [long / 2, HIGH], [-long / 2, HIGH]].map(p => new THREE.Vector2(...p))), mid = (NEAR + END) / 2;
  for (let i = 0; i < BAYS; i++) { const q = new THREE.Path(), x = middle(i) - mid; q.moveTo(x - HALF, SILL); q.lineTo(x - HALF, SPRING); q.absarc(x, SPRING, HALF, Math.PI, 0, true); q.lineTo(x + HALF, SILL); q.closePath(); s.holes.push(q); }
  const side = new THREE.ExtrudeGeometry(s, { depth:.55, bevelEnabled:false, curveSegments:18 });
  const right = side.clone().rotateY(-Math.PI / 2).translate(W + .55, 0, mid), left = side.clone().rotateY(-Math.PI / 2).translate(-W, 0, mid);
  L.push([right, '#d9d2c0'], [left, '#d9d2c0']);
  // Achterwand met één groot boograam.
  const e = new THREE.Shape(); e.moveTo(-W, 0); e.lineTo(W, 0); e.lineTo(W, HIGH);
  for (let i = 1; i <= 32; i++) { const x = W * Math.cos(i / 32 * Math.PI); e.lineTo(x, vault(x)); }
  e.lineTo(-W, 0); e.holes.push(arch(BIG.hw, BIG.sill, BIG.spring));
  L.push([new THREE.ExtrudeGeometry(e, { depth:.6, bevelEnabled:false, curveSegments:30 }).translate(0, 0, END - .6), '#d9d2c0']);
  return join(L);
}
function* wood() {
  const L = [], RIB = '#8a5a35', DARK = '#6b442b';
  // Gebogen houten spanten, op pilasters tussen de ramen.
  const rib = new THREE.Shape(), n = 40, at = k => { const a = Math.PI * k / n; return [Math.cos(a), Math.sin(a)]; };
  for (let k = 0; k <= n; k++) { const [c, q] = at(k); rib[k ? 'lineTo' : 'moveTo']((W + .02) * c, HIGH - .15 + (RISE + .05) * q); }
  for (let k = n; k >= 0; k--) { const [c, q] = at(k); rib.lineTo((W - .55) * c, HIGH - .75 + (RISE + .02) * q); }
  for (let i = 0; i <= BAYS; i++) {
    const z = FIRST + BAY * i;
    L.push([new THREE.ExtrudeGeometry(rib, { depth:.42, bevelEnabled:false }).translate(0, 0, z - .21), RIB]);
    for (const s of [-1, 1]) L.push(box(RIB, s * (W - .24), 5.4, z, .48, 11.2, .42), box(DARK, s * (W - .28), .5, z, .62, 1, .56), box(DARK, s * (W - .3), 10.2, z, .64, .22, .56));
    L.push([new THREE.CylinderGeometry(.045, .045, W * 2 - 1, 8).rotateZ(Math.PI / 2).translate(0, 10.35, z), '#2f3a4d'], [new THREE.CylinderGeometry(.04, .04, 3.6, 8).translate(0, 12.1, z), '#2f3a4d']);
  }
  yield;
  // Gordingen langs de kap.
  for (let k = 1; k < 10; k++) { const x = W * Math.cos(k / 10 * Math.PI); L.push([new THREE.BoxGeometry(.2, .26, NEAR - END).rotateZ(Math.atan2(-RISE * x / W, Math.sqrt(Math.max(.05, 1 - (x / W) ** 2)) * W)).translate(x * .985, vault(x) - .16, (NEAR + END) / 2), DARK]); }
  // Raamhout: buiten de wand, zodat het licht erlangs strijkt.
  const bars = (hw, sill, spring, cols, step, put) => {
    const list = []; for (let k = 1; k < cols; k++) { const x = -hw + 2 * hw * k / cols, top = spring + Math.sqrt(hw * hw - x * x); list.push([new THREE.BoxGeometry(.07, top - sill, .08).translate(x, (top + sill) / 2, 0)]); }
    for (let y = sill + step; y < spring + hw; y += step) { const w = y < spring ? hw : Math.sqrt(hw * hw - (y - spring) ** 2); list.push([new THREE.BoxGeometry(w * 2, .07, .08).translate(0, y, 0)]); }
    list.push([new THREE.BoxGeometry(hw * 2 + .3, .14, .5).translate(0, sill - .05, .1)]);
    return list.map(([g]) => [put(g), '#e8e0cc']);
  };
  for (let i = 0; i < BAYS; i++) for (const s of [-1, 1]) L.push(...bars(HALF, SILL, SPRING, 4, .97, g => g.rotateY(-s * Math.PI / 2).translate(s * (W + .28), 0, middle(i))));
  L.push(...bars(BIG.hw, BIG.sill, BIG.spring, 8, .97, g => g.translate(0, 0, END - .3)));
  yield;
  // Plint en lijst boven de lambrisering.
  for (const s of [-1, 1]) L.push(box('#4d3524', s * (W - .05), .14, (NEAR + END) / 2, .12, .28, NEAR - END), box('#b98d5b', s * (W - .05), 2.55, (NEAR + END) / 2, .12, .1, NEAR - END));
  L.push(box('#4d3524', 0, .14, END + .05, W * 2, .28, .12), box('#b98d5b', 0, 2.55, END + .05, W * 2, .1, .12));
  // Wandrekken, banken en een bok met een mat: meer staat er niet.
  const rack = (s, z) => { for (const d of [-1, 0, 1]) L.push(box('#a87443', s * (W - .22), 1.35, z + d * 1.05, .3, 2.7, .09)); for (let y = .3; y < 2.7; y += .2) L.push([new THREE.CylinderGeometry(.036, .036, 2.1, 7).rotateX(Math.PI / 2).translate(s * (W - .32), y, z), '#d8a566']); };
  for (let i = 0; i < BAYS - 1; i++) for (const s of [-1, 1]) if (s < 0 || i % 2) rack(s, middle(i));
  for (const z of [middle(2) - 1, middle(3) + .2]) { L.push(box('#c98f52', -7.25, .62, z, .52, .1, 3.6)); for (const d of [-1.4, 1.4]) L.push(box('#8a5a35', -7.25, .3, z + d, .4, .6, .12)); L.push(box('#8a5a35', -7.25, .28, z, .08, .12, 2.8)); }
  L.push([new THREE.CapsuleGeometry(.42, 1.5, 8, 22).rotateX(Math.PI / 2).scale(.82, .8, 1).translate(-5.2, 1.5, -21.2), '#8f4a2a']);
  for (const a of [-1, 1]) for (const b of [-1, 1]) L.push([new THREE.CylinderGeometry(.06, .05, 1.35, 8).rotateX(-b * .16).rotateZ(a * .16).translate(-5.2 + a * .32, .66, -21.2 + b * .66), '#caa06a']);
  L.push(box('#3f6f8a', -5.2, .1, -18.6, 1.9, .2, 2.6));
  yield;
  return join(L);
}
const ceiling = () => { const n = 48, g = new THREE.PlaneGeometry(1, 1, n, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = (W + .02) * Math.cos((.5 - P.getX(i)) * Math.PI), z = P.getY(i) > 0 ? NEAR : END; P.setXYZ(i, x, vault(x), z); } g.computeVertexNormals(); return g; };

/* ---------- glas ---------- */
const PANE = `float pane(vec2 c, vec2 s){ return h2(floor(c / s) + 3.); }`;
function glass(kind) {
  return new THREE.ShaderMaterial({ side:THREE.DoubleSide, uniforms:{ ruis }, vertexShader:'varying vec3 w; void main(){ w = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:`varying vec3 w; ${RUIS} ${PANE} void main(){ vec3 c;
      ${kind === 'end' ? `float x = w.x + ${BIG.hw.toFixed(2)}, y = w.y - ${BIG.sill.toFixed(2)}, k = pane(vec2(x, y), vec2(${(BIG.hw / 4).toFixed(4)}, .97)); vec2 p = vec2(x, y) * .32;
        float cloud = smoothstep(.42, .8, n2(p * vec2(.8, 2.2) + k * .12 + 4.) * .65 + n2(p * vec2(2.2, 5.)) * .35);
        c = mix(vec3(.52, .28, .2), vec3(.04, .11, .36), smoothstep(-2.6, 4.4, y + x * -.3)); c = mix(c, vec3(.72, .42, .36), cloud * .42); c *= .88 + .2 * k; c += vec3(.3, .16, .06) * smoothstep(6., 0., length(vec2(x - 8.4, y - 3.)));`
      : kind === 'sun' ? `float k = pane(vec2(w.z - ${FIRST.toFixed(2)}, w.y - ${SILL.toFixed(2)}), vec2(.725, .97)); c = mix(vec3(2.6, 1.75, .95), vec3(2.2, 1.7, 1.2), smoothstep(3., 10., w.y)) * (.86 + .26 * k);`
      : `float k = pane(vec2(w.z - ${FIRST.toFixed(2)}, w.y - ${SILL.toFixed(2)}), vec2(.725, .97)); c = mix(vec3(.5, .56, .78), vec3(.2, .36, .78), smoothstep(3., 10., w.y)) * (.8 + .3 * k);`}
      gl_FragColor = vec4(c, 1.);
      #include <colorspace_fragment>
    }` });
}

// Muur, hout en kap delen één verf (soort in aGloss), dat scheelt laadtijd.
export const shell = slow(function* () {
  const kind = (g, k) => { g.attributes.aGloss.array.fill(k); return [g, null]; }, wall = kind(walls(), 0);
  yield;
  const beams = kind(yield* wood(), 1);
  yield;
  return join([wall, beams, kind(join([[ceiling(), '#7a5233']]), 2)]);
});

export class Hall {
  constructor(scene) {
    this.time = { value:0 };
    scene.fog = new THREE.Fog('#5f7fb4', 18, 80);
    scene.add(new THREE.HemisphereLight('#8fb4ff', '#c98a58', 1.05));
    const back = new THREE.DirectionalLight('#bcd3ff', .7); back.position.set(-3, 5, 4); scene.add(back); // zacht licht van de hemel door de linkerramen
    const add = (g, m) => { const o = new THREE.Mesh(g, m); scene.add(o); return o; };
    add(shell(), sunny({ vertexColors:true, side:THREE.DoubleSide }, { key:'verf', color:`
      if (vKind < .5) {
        vec2 wall = abs(vAt.x) > 8.9 ? vec2(vAt.z, vAt.y) : vec2(vAt.x, vAt.y);
        // Oude schoolverf: onder petrol, boven gebroken wit, met wat vuil onder de rand.
        diffuseColor.rgb = mix(vec3(.035, .15, .22), diffuseColor.rgb, step(2.55, vAt.y)) * (.86 + .16 * n2(wall * .7) + .06 * n2(wall * 5.));
        diffuseColor.rgb *= (.62 + .38 * smoothstep(0., 1.6, vAt.y)) * (1. - .3 * smoothstep(8., 12., vAt.y));
      } else if (vKind < 1.5) diffuseColor.rgb *= .82 + .3 * n2(vec2(vAt.x + vAt.y, vAt.z) * 2.3) * (.8 + .4 * n2(vAt.xy * vec2(14., 3.) + vAt.z));
      else diffuseColor.rgb *= (.6 + .4 * h2(vec2(floor(vAt.x * 3.1), 2.))) * (.55 + .45 * smoothstep(0., .08, fract(vAt.x * 3.1)));` }));
    const pane = (w, h) => new THREE.PlaneGeometry(w, h);
    add(pane(8, 9).translate(0, 7.6, END - .55), glass('end'));
    const row = NEAR - END; add(pane(row, 8).rotateY(-Math.PI / 2).translate(W + .5, 6.6, (NEAR + END) / 2), glass('sun')); add(pane(row, 8).rotateY(Math.PI / 2).translate(-W - .5, 6.6, (NEAR + END) / 2), glass('sky'));
    this.floor(scene); this.shafts(scene); this.dust(scene);
    this.water.hide.push(this.motes);
  }
  floor(scene) {
    const water = this.water = new Water(scene), old = water.mesh; old.material.dispose(); old.geometry.dispose();
    const u = this.under = { map:water.uniforms.map, place:water.uniforms.place, plane:{ value:new THREE.Vector3(0, 3, 0) }, way:{ value:new THREE.Vector2(0, 1) }, size:{ value:1 } };
    old.geometry = new THREE.PlaneGeometry(W * 2, NEAR - END).rotateX(-Math.PI / 2).translate(0, 0, (NEAR + END) / 2); old.frustumCulled = true;
    old.material = sunny({ color:'#b8793f', roughness:.55 }, { key:'vloer', uniforms:u,
      head:`uniform sampler2D map; uniform mat4 place; uniform vec3 plane; uniform vec2 way; uniform float size;
        float wing(vec2 p, float soft){ vec2 f = vec2(-way.y, way.x), q = vec2(dot(p, f), dot(p, way)); float half_ = clamp((1. - q.y) * .33, 0., .62), d = min(half_ - abs(q.x), min(q.y + 1., 1. - q.y)); return smoothstep(-soft, soft, d); }
        float line(float d, float w){ float e = fwidth(d) + .004; return 1. - smoothstep(w - e, w + e, abs(d)); }`,
      color:`
        float bx = vAt.x / .3, id = floor(bx), gx = fract(bx), run = vAt.z / 4.2 + h2(vec2(id, 7.)) * 5., pid = floor(run); vec2 who = vec2(id, pid); float tone = h2(who + 1.);
        float grain = n2s(vec2(vAt.x * 34., vAt.z * 1.5) + tone * 40.) * .6 + n2s(vec2(vAt.x * 90., vAt.z * 4.) + tone * 9.) * .4, fine = clamp(1.3 - length(fwidth(vAt.xz)) * 26., 0., 1.);
        diffuseColor.rgb = mix(vec3(.36, .165, .062), vec3(.62, .34, .14), tone * .8 + .1) * (1. + (grain - .5) * .55 * fine);
        float ex = fwidth(bx), ez = fwidth(run) * 1.2; float gap = max(1. - smoothstep(.02, .02 + ex, min(gx, 1. - gx)), 1. - smoothstep(.0015, .0015 + ez, min(fract(run), 1. - fract(run)))); diffuseColor.rgb *= 1. - .48 * gap * clamp(1.4 - ex * 2.4, .12, 1.);
        // Versleten sportlijnen.
        vec2 c = vAt.xz - vec2(0., -3.); float worn = .5 + .5 * n2(vAt.xz * vec2(7., 2.)), white = max(max(line(length(c) - 3.1, .05), line(c.y, .05) * step(abs(vAt.x), 7.)), line(abs(vAt.x) - 7., .05)), ochre = max(line(abs(vAt.x) - 5.2, .05), line(abs(c.y) - 9., .05) * step(abs(vAt.x), 5.25));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78, .74, .64), white * worn * .75); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .25, .36), ochre * worn * .8);`,
      after:`vec3 at = vAt; float up = max(plane.y, 0.);
          // Schaduw in de zon ligt een eind verderop, de zachte schaduw recht eronder.
          vec2 hit = at.xz + SUN.xz * (up / SUN.y); float shade = wing((hit - plane.xz) / size, .06 + up * .05);
          outgoingLight -= diffuseColor.rgb * ${WARM} * day * SUN.y * shade * .92;
          outgoingLight *= 1. - .62 * exp(-up * 1.1) * wing((at.xz - plane.xz) / size, .22 + up * .5);
          vec3 eye = cameraPosition - at; float far = length(eye), f = pow(1. - clamp(eye.y / far, 0., 1.), 3.); vec4 pp = place * vec4(at, 1.); vec2 uv = pp.xy / pp.w + vec2((tone - .5) * .006 + (grain - .5) * .003, 0.);
          vec3 m = vec3(0.); float sum = 0.; for (int i = -3; i <= 3; i++) { float t = float(i), a = 1. - abs(t) * .22; m += texture2D(map, clamp(uv + vec2(t * .0016, t * .0085), .002, .998)).rgb * a; sum += a; }
          outgoingLight = outgoingLight * (1. - .35 * f) + m / sum * (.09 + .62 * f) * (.8 + .4 * tone) * (1. - .7 * gap);` });
  }
  // Zonnebundels: per raam een stapel dunne lagen, zodat het vliegtuigje er echt in en uit vliegt.
  // Het licht wordt per hoek van een fijn raster berekend; per beeldpunt blijft er bijna niets te rekenen over.
  shafts(scene) {
    const n = 7, long = 19, A = 30, B = 26, pos = [], uv = [], dim = [], idx = [];
    for (let i = 0; i < 4; i++) for (let k = 0; k < n; k++) {
      const s = (k + .5) / n * 2 - 1, z = middle(i) + s * HALF, top = SPRING + Math.sqrt(1 - s * s) * HALF, b = pos.length / 3;
      for (let p = 0; p <= A; p++) for (let q = 0; q <= B; q++) {
        const far = p / A, v = q / B, y = SILL + (top - SILL) * v;
        pos.push(W - SUN.x * far * long, y - SUN.y * far * long, z - SUN.z * far * long); uv.push(far, v); dim.push(POWER[i]);
        if (p < A && q < B) { const a = b + p * (B + 1) + q, c = a + B + 1; idx.push(a, a + 1, c, c, a + 1, c + 1); }
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('dim', new THREE.Float32BufferAttribute(dim, 1)); g.setIndex(idx);
    this.beams = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, blending:THREE.AdditiveBlending, uniforms:{ time:this.time, ruis },
      vertexShader:`attribute float dim; uniform float time; varying vec3 ray; ${RUIS}
        void main(){ vec2 v = uv; vec3 w = position; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p;
          float smoke = .62 + .55 * n2s(vec2(w.x * .5 + time * .05, w.y * .9 - time * .03 + w.z)), rays = .8 + .4 * n2s(vec2(v.y * 9. + w.z * 3., v.x * 1.5));
          float a = smoothstep(0., .16, v.y) * smoothstep(1., .84, v.y) * exp(-v.x * 1.7) * smoothstep(1., .7, v.x) * smoke * rays * smoothstep(1.5, 6., -p.z);
          vec3 c = vec3(1., .74, .42) * a * dim * .0048; ray = mix(c * 12.92, 1.055 * pow(c, vec3(.41666)) - .055, step(.0031308, c)); }`,
      fragmentShader:'varying vec3 ray; void main(){ gl_FragColor = vec4(ray, 1.); }' }));
    this.beams.frustumCulled = false;
    this.veil(scene);
  }
  // Achtentwintig doorzichtige lagen over elkaar zijn zwaar voor de videokaart. Het licht is zacht, dus dat kan op halve maat en daarna in één keer erop.
  veil(scene) {
    const dim = this.soft = new THREE.Scene(), far = this.dim = new THREE.WebGLRenderTarget(4, 4), near = new THREE.WebGLRenderTarget(4, 4), full = new THREE.Vector2(), size = new THREE.Vector2(), big = new THREE.Vector3(1.05, 1.05, 1.05);
    const block = new THREE.MeshBasicMaterial({ colorWrite:false, side:THREE.DoubleSide }), cover = geometry => { const m = new THREE.Mesh(geometry, block); m.frustumCulled = false; dim.add(m); return m; };
    dim.background = new THREE.Color(0);
    // Wat het licht afdekt: zaal en vloer, zonder kleur.
    cover(shell()); cover(this.water.mesh.geometry); dim.add(this.beams);
    const glow = (geometry, target, order, place, more) => {
      const m = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ map:{ value:target.texture }, full:{ value:full } }, ...more,
        vertexShader:`void main(){ gl_Position = ${place}; }`, fragmentShader:'uniform sampler2D map; uniform vec2 full; void main(){ gl_FragColor = vec4(texture2D(map, gl_FragCoord.xy / full).rgb, 1.); }' }));
      m.frustumCulled = false; m.renderOrder = order; scene.add(m); this.water.hide.push(m); return m;
    };
    glow(new THREE.PlaneGeometry(2, 2), far, 1, 'vec4(position.xy, 0., 1.)', { depthTest:false });
    let paper, mask;
    // Het vliegtuigje komt over dat licht heen en krijgt alleen het licht dat ervóór hangt. Zo blijft zijn rand scherp.
    this.dip = mesh => {
      paper = mesh; mesh.renderOrder = 2; mask = cover(mesh.geometry); mask.matrixAutoUpdate = mask.matrixWorldAutoUpdate = false;
      const lit = glow(mesh.geometry, near, 3, 'projectionMatrix * modelViewMatrix * vec4(position, 1.)', { side:THREE.DoubleSide, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
      lit.matrixAutoUpdate = lit.matrixWorldAutoUpdate = false; lit.matrixWorld = mesh.matrixWorld;
    };
    scene.onBeforeRender = (r, s, cam) => {
      if (cam === this.water.eye) return;
      const old = r.getRenderTarget();
      r.getDrawingBufferSize(full);
      for (const [target, k] of [[far, .5], [near, .25]]) {
        size.copy(full).multiplyScalar(k).ceil(); if (size.x !== target.width || size.y !== target.height) target.setSize(size.x, size.y);
        if (mask) { mask.visible = target === near; mask.matrixWorld.copy(paper.matrixWorld).scale(big); } // iets te groot, zodat er langs de rand geen licht van achteren meekomt
        r.setRenderTarget(target); r.render(dim, cam);
      }
      r.setRenderTarget(old);
    };
  }
  // De eigen shaders van spiegeling en licht staan klaar voordat het beeld verschijnt.
  warm(r, cam) { const old = r.getRenderTarget(); r.setRenderTarget(this.dim); const light = r.compileAsync(this.soft, cam); r.setRenderTarget(old); return Promise.all([this.water.warm(r, cam), light]); }
  dust(scene) {
    const n = 900, p = new Float32Array(n * 3), s = new Float32Array(n), g = new THREE.BufferGeometry();
    for (let i = 0; i < n; i++) { p.set([(rnd(i) - .5) * 16, .3 + rnd(i + .37) * 9, -20 + rnd(i + .71) * 30], i * 3); s[i] = rnd(i + .11); }
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 1));
    this.motes = new THREE.Points(g, new THREE.ShaderMaterial({ transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, uniforms:{ time:this.time },
      vertexShader:`attribute float seed; uniform float time; varying float a; ${LIGHT}
        void main(){ vec3 p = position; float t = time * (.05 + seed * .06); p.x += sin(t * 2.1 + seed * 40.) * .5; p.y = .2 + mod(p.y - time * .018 * (.4 + seed), 9.); p.z += cos(t * 1.7 + seed * 90.) * .5;
          vec4 q = modelViewMatrix * vec4(p, 1.); a = beam(p, 0.) * (.35 + .65 * seed) * (.7 + .3 * sin(time * (.6 + seed) + seed * 60.)) * smoothstep(2., 5., -q.z); gl_PointSize = clamp((12. + 18. * seed * seed) / -q.z * 1.6, 1.4, 5.); gl_Position = projectionMatrix * q; }`,
      fragmentShader:'varying float a; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .86, .62) * a * smoothstep(1., 0., d) * .8, 1.);\n#include <colorspace_fragment>\n}' }));
    this.motes.frustumCulled = false; this.motes.renderOrder = 5; scene.add(this.motes);
  }
}
