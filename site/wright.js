// De Wright Flyer van dichtbij, in echte meters met de neus naar +z: 12,3 breed, 6,4 lang.
// Doek waar de zon doorheen schijnt, ribben, spandraden, twee duwschroeven en een liggende piloot.
import * as THREE from 'three';
import { Clay, join, noise } from './clay.js';
import { baking, loft, shine } from './craft.js';
import { matte } from './studio.js';
import { slow } from './slow.js';

const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const WOOD = '#a8713f', PALE = '#c08a52', WIRE = '#565b64', IRON = '#54524f', HALF = 6.15;
export const LOW = .55, HIGH = 2.43;
const sag = x => -.0058 * x * x; // de vleugels hangen naar de punten iets omlaag

/* ---------- doek ---------- */
// Een vlak van stof over ribben. at(u, t, dik) geeft een punt; tussen de ribben veert het doek iets in.
function cloth(ribs, at, tint = [.95, .885, .75]) {
  const T = [0, .035, .11, .22, .36, .52, .68, .84, 1], cols = (ribs - 1) * 4 + 1, rings = [];
  for (let i = 0; i < cols; i++) {
    const u = i / (cols - 1), dip = Math.sin(i / 4 % 1 * Math.PI) ** 2;
    rings.push([...T.map(t => at(u, t, 1 - dip * .45)), ...T.slice(1, -1).reverse().map(t => at(u, t, -1 + dip * .3))]);
  }
  const g = loft(rings, { color:(x, y, z) => { const v = 1 + (noise(x * 1.7 + 9, y * 2, z * 2.3 + 4) - .5) * .1; return tint.map(c => c * v); } });
  // Binnenstebuiten? Dan omkeren.
  const P = g.attributes.position, I = g.index.array, a = new THREE.Vector3(), b = a.clone(), c = a.clone();
  let vol = 0;
  for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]); c.fromBufferAttribute(P, I[i + 2]); vol += a.dot(b.cross(c)); }
  if (vol < 0) { for (let i = 0; i < I.length; i += 3) [I[i], I[i + 1]] = [I[i + 1], I[i]]; const N = g.attributes.normal.array; for (let i = 0; i < N.length; i++) N[i] = -N[i]; }
  return [g, null];
}
const thick = t => Math.sqrt(Math.min(1, t * 9 + .12)) * (1 - t * .86);
const wing = y0 => cloth(31, (u, t, d) => {
  const x = (u - .5) * 2 * HALF, end = Math.max(0, Math.abs(x) - 5.35) / .8, chord = 1.98 * (1 - .3 * end ** 2.6);
  return [x, y0 + sag(x) + .1 * 4 * t ** .72 * (1 - t) * .95 + d * .028 * thick(t), .99 - t * chord];
});
const canard = y => cloth(9, (u, t, d) => {
  const x = (u - .5) * 3.75, chord = .8 * Math.sqrt(Math.max(.05, 1 - (Math.abs(u - .5) * 2) ** 3.4));
  return [x, y + .035 * 4 * t * (1 - t) + d * .015 * thick(t), 3.44 - t * chord];
});
const rudder = x => cloth(6, (u, t, d) => [x + d * .014 * thick(t), .62 + u * 1.78, -2.78 - t * .56 * Math.sqrt(Math.max(.12, 1 - (Math.abs(u - .5) * 2) ** 5))]);
const sails = () => once('sails', () => join([wing(LOW), wing(HIGH), canard(.98), canard(1.68), rudder(-.3), rudder(.3)]));

// Tegenlicht schijnt door het doek; de ribben tekenen zich dan donker af.
function fabric() {
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.92 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vDoek;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvDoek = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vDoek;
      float lat(float v, float step, float w){ float f = abs(fract(v / step + .5) - .5) * step, a = fwidth(v); return (1. - smoothstep(w, w + a * 1.4, f)) * clamp(1.5 - a * 7., 0., 1.); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        float rib = vDoek.z < -2.2 ? lat(vDoek.y - .62, .356, .012) : lat(vDoek.x, vDoek.z > 2.2 ? .469 : .41, .014);
        float spar = vDoek.z < -2.2 || vDoek.z > 2.2 ? 0. : max(1. - smoothstep(.03, .05, abs(vDoek.z - .93)), 1. - smoothstep(.025, .045, abs(vDoek.z + .4)));
        float hout = max(rib, spar);
        reflectedLight.directDiffuse *= 1. - hout * .16; reflectedLight.indirectDiffuse *= 1. - hout * .2;
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1., .86, .62) * directionalLights[0].color * max(0., dot(-normal, directionalLights[0].direction)) * .17 * (1. - hout * .62);
        #endif`);
  };
  m.customProgramCacheKey = () => 'vliegdoek';
  return m;
}

/* ---------- geraamte, motor ---------- */
const XS = [-5.85, -4.1, -2.35, -.74, .74, 2.35, 4.1, 5.85], FRONT = .93, REAR = -.4;
const frame = slow(() => baking((g, { rod, curve, box, disc, ball }) => {
  const low = x => LOW + sag(x) + .03, top = x => HIGH + sag(x) + .02;
  const long = (y, z, r) => { for (let i = 0; i < 14; i++) { const a = -HALF + i * HALF / 7, b = a + HALF / 7; rod(g, WOOD, [a, y + sag(a), z], [b, y + sag(b), z], r); } };
  for (const y of [LOW, HIGH]) { long(y + .005, .985, .024); long(y - .015, REAR, .017); }
  for (const x of XS) for (const z of [FRONT, REAR]) { rod(g, PALE, [x, low(x), z], [x, top(x), z], .03); for (const y of [low(x) + .05, top(x) - .05]) shine(ball(g, IRON, x, y, z, .042), .4); }
  // Kruisdraden in elk vak, en van voor naar achter.
  for (let i = 0; i < XS.length - 1; i++) for (const z of [FRONT, REAR]) { const a = XS[i], b = XS[i + 1]; rod(g, WIRE, [a, low(a) + .04, z], [b, top(b) - .04, z], .0085); rod(g, WIRE, [a, top(a) - .04, z], [b, low(b) + .04, z], .0085); }
  for (const x of XS) { rod(g, WIRE, [x, low(x) + .04, FRONT], [x, top(x) - .04, REAR], .0075); rod(g, WIRE, [x, top(x) - .04, FRONT], [x, low(x) + .04, REAR], .0075); }
  for (const s of [-1, 1]) {
    const x = s * .74;
    // Glijders die voor omhoog krullen en het hoogteroer dragen.
    curve(g, WOOD, [[x, .06, -1.45], [x, .045, .4], [x, .05, 1.6], [x, .17, 2.3], [x, .5, 2.9], [x, .98, 3.22]], .038);
    for (const z of [REAR, FRONT]) rod(g, WOOD, [x, .05, z], [x, low(x), z], .028);
    rod(g, WOOD, [x, .06, 1.75], [x, 1.66, 3.05], .024); rod(g, WOOD, [x, LOW, .98], [x, .95, 3.05], .024); rod(g, WOOD, [x, HIGH - .02, .98], [x, 1.7, 3.05], .024);
    rod(g, WOOD, [x, .97, 3.08], [x, 1.7, 3.08], .02);
    rod(g, WIRE, [x, .1, 1.5], [x, .98, 3.05], .008); rod(g, WIRE, [x, HIGH, .95], [x, 1.0, 3.05], .008);
    // Staart.
    const r = s * .3;
    rod(g, WOOD, [s * .74, LOW + .05, -.9], [r, .74, -2.95], .022); rod(g, WOOD, [s * .74, HIGH, -.9], [r, 2.22, -2.95], .022);
    rod(g, WOOD, [r, .6, -2.93], [r, 2.42, -2.93], .02);
    rod(g, WIRE, [s * .74, LOW + .05, -.9], [r, 2.22, -2.95], .008); rod(g, WIRE, [s * .74, HIGH, -.9], [r, .74, -2.95], .008);
    // Schroefas met steunen; de ketting loopt door buizen vanaf de motor.
    const p = s * 1.55;
    shine(rod(g, IRON, [p, 1.5, -.2], [p, 1.5, -1.2], .03), .5);
    for (const y of [LOW + .06, HIGH - .02]) { rod(g, PALE, [p - .3, y, REAR], [p, 1.5, -.95], .022); rod(g, PALE, [p + .3, y, REAR], [p, 1.5, -.95], .022); }
    for (const q of [-.13, .13]) shine(rod(g, '#7c828c', [.44 + q * .25, .93 + q * .3, -.34], [p, 1.5 + q, -.34], .013), .5);
    const w = disc(g, IRON, p, 1.5, -.34, .11, .02, .11, 24); w.rotation.x = Math.PI / 2;
  }
  for (const y of [.97, 1.68]) rod(g, WOOD, [-1.75, y + .02, 3.28], [1.75, y + .02, 3.28], .018);
  rod(g, WOOD, [-.3, 1.5, -2.93], [.3, 1.5, -2.93], .016);
  // Viercilinder rechts van de piloot, met koeler en tank tegen de stijl.
  const alu = '#8d939e';
  shine(box(g, alu, .46, .83, -.02, .46, .3, .84, .05), .45); shine(box(g, '#767c88', .24, .87, -.02, .26, .24, .8, .05), .4);
  for (let i = 0; i < 4; i++) { const c = shine(disc(g, '#a3a9b3', .75, .87, .28 - i * .2, .075, .22, .075, 16), .5); c.rotation.z = Math.PI / 2; box(g, IRON, .87, .87, .28 - i * .2, .03, .19, .15, .01); }
  const fly = shine(disc(g, IRON, .44, .9, -.52, .23, .05, .23, 28), .5); fly.rotation.x = Math.PI / 2;
  for (let i = 0; i < 5; i++) shine(box(g, '#b8863f', .9 + i * .035, 1.55, .84, .018, 1.35, .09, .006), .5);
  shine(box(g, '#c79a4e', .97, 2.24, .84, .2, .06, .11, .02), .5); shine(box(g, '#c79a4e', .97, .87, .84, .2, .06, .11, .02), .5);
  const tank = shine(disc(g, '#b9873e', .74, 2.02, .72, .085, .5, .085, 18), .55); tank.rotation.x = Math.PI / 2;
  curve(g, '#a06f34', [[.74, 1.94, .6], [.7, 1.5, .5], [.55, 1.05, .3]], .01);
  // Heupwieg en stuurhefboom.
  box(g, WOOD, -.42, .69, -.12, .52, .05, .22, .02); for (const s of [-1, 1]) box(g, WOOD, -.42 + s * .25, .75, -.12, .04, .16, .2, .015);
  rod(g, PALE, [-.72, .62, .86], [-.72, .98, .98], .016);
}));

/* ---------- piloot ----------
   Liggend, donker pak, witte boord en een pet; het gezicht blijft in de schaduw van de klep. */
const pilot = slow(function* () {
  const X = -.42, coat = '#2f3547', legs = '#33303a', skin = '#b98463', cap = '#4d4038', c = new Clay(coat, .035);
  c.ball([X, .83, -.16], [.165, .115, .2], { c:legs }).ball([X, .86, .12], [.165, .12, .24]).ball([X, .9, .38], [.2, .125, .2])
    .limb([X - .16, .92, .48], [X + .16, .92, .48], .075, .075, { k:.05 }).limb([X, .94, .5], [X, 1.02, .64], .062, .056, { c:'#efe9da', edge:.012, k:.01 });
  for (const s of [-1, 1]) {
    c.limb([X + s * .09, .81, -.22], [X + s * .12, .755, -.72], .088, .066, { c:legs, edge:.012 }).limb([X + s * .12, .755, -.72], [X + s * .11, .765, -1.12], .062, .046, { c:legs, edge:.012 })
      .ball([X + s * .11, .735, -1.2], [.042, .1, .05], { rot:[.5, 0, 0], c:'#1f1b1c', k:.012, edge:.008 });
  }
  c.limb([X - .2, .92, .46], [X - .31, .8, .66], .06, .05).limb([X - .31, .8, .66], [X - .305, .88, .87], .046, .038).ball([X - .3, .93, .925], [.036, .046, .04], { c:skin, k:.01, edge:.008 });
  c.limb([X + .2, .92, .46], [X + .3, .78, .6], .06, .05).limb([X + .3, .78, .6], [X + .2, .74, .9], .046, .038).ball([X + .18, .735, .965], [.045, .03, .045], { c:skin, k:.01, edge:.008 });
  // Hoofd met pet.
  c.ball([X, 1.1, .73], [.086, .108, .1], { c:skin, k:.02, edge:.01 }).ball([X, 1.045, .785], [.055, .045, .05], { c:skin, k:.03 }).ball([X, 1.1, .835], [.015, .028, .02], { c:skin, k:.016 })
    .ball([X, 1.12, .66], [.092, .09, .075], { c:'#33241d', k:.012, edge:.01 }).ball([X, 1.185, .72], [.125, .045, .135], { c:cap, k:.014, edge:.01 }).ball([X, 1.158, .845], [.082, .012, .06], { c:cap, k:.008, edge:.008, rot:[.22, 0, 0] });
  for (const s of [-1, 1]) c.ball([X + s * .088, 1.095, .72], [.014, .03, .02], { c:skin, k:.008 });
  c.rough((x, y, z) => y < 1.0 ? (noise(x * 16, y * 16, z * 9) - .5) * .016 : 0);
  return join([[yield* c.sculpt({ cell:.021, box:[X - .46, .6, -1.36, X + .46, 1.28, 1.06], shade:.7 }), null]]);
});

/* ---------- schroef: smal bij de naaf, breed en gedraaid naar de punt ---------- */
const prop = () => once('prop', () => {
  const list = [];
  for (const s of [-1, 1]) {
    const rings = [.06, .2, .45, .75, 1.02, 1.2, 1.3].map((r, i) => { const w = [.05, .055, .085, .12, .145, .14, .1][i], a = .95 - .5 * r, d = [.04, .035, .028, .022, .017, .013, .01][i]; return Array.from({ length:10 }, (_, j) => { const q = j / 10 * Math.PI * 2, u = Math.cos(q) * w, v = Math.sin(q) * d; return [s * (u * Math.cos(a) - v * Math.sin(a)), s * r, u * Math.sin(a) + v * Math.cos(a)]; }); });
    const g = loft(rings, { color:(x, y) => Math.abs(y) > 1.1 ? [.55, .4, .25] : [.42, .22, .1] }); g.computeVertexNormals();
    list.push([g, null, { gloss:.45 }]);
  }
  const hub = new THREE.CylinderGeometry(.07, .07, .14, 16).rotateX(Math.PI / 2);
  return join([...list, [hub, IRON, { gloss:.6 }]]);
});

export const wrightPieces = [sails, frame, pilot, prop];
// g = groep, body = het toestel zelf; spin(hoek) draait de schroeven, haze(0..1) laat ze vervagen tot een schijf.
export function makeWright() {
  const g = new THREE.Group(), body = new THREE.Group(), solid = matte({ roughness:.7 }), wood = matte({ roughness:.6, side:THREE.DoubleSide });
  const blur = new THREE.ShaderMaterial({ transparent:true, depthWrite:false, side:THREE.DoubleSide, uniforms:{ k:{ value:0 } },
    vertexShader:'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader:`uniform float k; varying vec2 p; void main(){ float r = length(p) / 1.32; gl_FragColor = vec4(mix(vec3(.2, .1, .05), vec3(.75, .56, .34), smoothstep(.84, .9, r)), k * (.1 + .16 * smoothstep(.1, .8, r)) * (1. - smoothstep(.96, 1., r)));
      #include <colorspace_fragment>
      }` });
  body.add(new THREE.Mesh(sails(), fabric()), new THREE.Mesh(frame(), solid), new THREE.Mesh(pilot(), solid));
  const blades = [-1, 1].map(s => {
    const m = new THREE.Mesh(prop(), wood), d = new THREE.Mesh(new THREE.CircleGeometry(1.32, 48), blur);
    m.position.set(s * 1.55, 1.5, -1.24); d.position.copy(m.position); d.position.z -= .01; d.userData.ghost = true; d.renderOrder = 2;
    body.add(m, d);
    return m;
  });
  g.add(body);
  return { g, body, solid, spin:a => blades.forEach((m, i) => { m.rotation.z = (i ? a : -a) + .6; }), haze:k => { blur.uniforms.k.value = k; } };
}
