/* De Empire State Building in een nachtelijk onweer. Elke inslag van de gok is één bliksem naar de spits, naast elkaar zoals op een foto
   met een lange sluitertijd. Bij honderden wordt het een zuil van licht, en bij onzinnige getallen krijgt de hele stad er stroom van. */
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { bake } from '../craft.js';
import { glide, tamed } from './flow.js';
import { CEIL, TIP, weather, paint, clouds, bolts, lamp, pillar, rain } from './downpour.js';
import { city } from './midtown.js';

/* ---------- de toren ----------
   Breedte, diepte, onderkant, bovenkant en kracht van de schijnwerpers op dat terras. In delen van 50 meter, naar de echte maten. */
const TIERS = [[2.58, 1.14, 0, .46, 0], [2.12, 1.0, .46, 1.5, 0], [1.78, .95, 1.5, 1.92, 0], [1.5, .9, 1.92, 2.34, 0], [1.16, .70, 2.34, 5.44, 0], [.76, .82, 2.34, 5.74, 0],
  [.98, .62, 5.44, 5.98, 1], [.80, .70, 5.74, 6.14, .8], [.82, .54, 5.98, 6.30, 1], [.62, .60, 6.14, 6.42, .9], [.46, .42, 6.42, 6.54, 1], [.36, .33, 6.54, 6.68, 1]];
const BAY = .0862, FLOOR = .0745;
function walls() {
  const pos = [], nor = [], at = [], tier = [], idx = [];
  const quad = (a, b, c, d, n, uv, k) => { const i = pos.length / 3; pos.push(...a, ...b, ...c, ...d); for (const q of uv) { nor.push(...n); at.push(...q); tier.push(...k); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (const [w, d, y0, y1, flood] of TIERS) {
    const x = w / 2, z = d / 2, k = [y0, y1, flood];
    for (const [half, deep, n, at3] of [[x, z, [0, 0, 1], (u, y) => [u, y, z]], [z, x, [1, 0, 0], (u, y) => [x, y, -u]], [x, z, [0, 0, -1], (u, y) => [-u, y, -z]], [z, x, [-1, 0, 0], (u, y) => [-x, y, u]]])
      quad(at3(-half, y0), at3(half, y0), at3(half, y1), at3(-half, y1), n, [[-half, y0, half], [half, y0, half], [half, y1, half], [-half, y1, half]], k);
    quad([-x, y1, z], [x, y1, z], [x, y1, -z], [-x, y1, -z], [0, 1, 0], [[-x, z, x], [x, z, x], [x, -z, x], [-x, -z, x]], [y0, y1, z]);
  }
  const g = new THREE.BufferGeometry(), set = (n, v) => g.setAttribute(n, new THREE.Float32BufferAttribute(v, 3));
  set('position', pos); set('normal', nor); set('at', at); set('tier', tier); g.setIndex(idx); return g;
}
/* Kalksteen met doorlopende stijlen, daartussen smalle banen ramen met aluminium borstweringen.
   Bij veel stroom begint de toren van boven af te gloeien. signs: op het startscherm vormen verlichte ramen rekentekens. */
const limestone = (u, signs) => paint(u,
  'attribute vec3 at, tier; varying vec3 n, p, a, k; void main(){ n = normal; p = position; a = at; k = tier; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  `varying vec3 n, p, a, k;
    float band(float f, float l, float r, float w){ return clamp((f - l) / w + .5, 0., 1.) * clamp((r - f) / w + .5, 0., 1.); }
    // 1 = raam hoort bij het teken, 0 = donker raam eromheen, -1 = gewoon raam
    float sign3(vec2 i){ ${signs ? `if (n.z < .5 || abs(i.x) > 4.) return -1.;
      vec2 q = i - vec2(0., 60.); if (abs(q.y) <= 4.) return max(abs(q.x), abs(q.y)) <= 3. && min(abs(q.x), abs(q.y)) < .5 ? 1. : 0.;
      q = i - vec2(0., 49.); if (abs(q.y) <= 4.) return abs(abs(q.x) - abs(q.y)) < .5 && abs(q.x) <= 3. ? 1. : 0.;
      q = i - vec2(0., 38.); if (abs(q.y) <= 4.) return (abs(q.y) < .5 && abs(q.x) <= 3.) || (abs(q.x) < .5 && abs(q.y) == 3.) ? 1. : 0.;` : ''} return -1.; }
    void main(){ vec3 c, stone = vec3(.66, .61, .56), sky = vec3(.024, .034, .115);
      if (n.y > .5) { c = stone * (sky * 1.3 + flash(p, n)) * .6; c += vec3(1., .82, .6) * .25 * step(5.4, k.y); }
      else {
        float cols = floor(a.z * 2. / ${BAY} + .02), pitch = a.z * 2. / cols; vec2 q = vec2(a.x / pitch + (mod(cols, 2.) < .5 ? 0. : .5), a.y / ${FLOOR}), id = floor(q), f = q - id, w = fwidth(q) + 1e-4;
        float seen = 1. - smoothstep(.6, 1.3, max(w.x, w.y)), glass = band(f.x, .19, .81, w.x), pane = glass * band(f.y, .30, .84, w.y), edge = a.z - abs(a.x), solid = smoothstep(.05, .035, edge); glass *= 1. - solid; pane *= 1. - solid;
        float lip = smoothstep(.055, .035, k.y - a.y); glass *= 1. - lip; pane *= 1. - lip; // borstwering boven aan elk terras
        float s = sign3(id), fill = mix(.30 * (.4 + 1.2 * h1(id.y * 3. + n.x)), 1., surge), on = step(h2(id + n.xz * 9.), fill), b = h2(id * 1.3 + 4.); if (s >= 0.) on = s;
        vec3 light0 = sky * (.85 + .3 * n.z) + flash(p, n) * 1.25 * (1. - .97 * surge) + vec3(.34, .19, .09) * exp(-a.y / .8) * .55 + vec3(.085, .055, .045) * exp(-a.y / 5.);
        // Schijnwerpers op de terrassen: onderaan fel, naar boven zachter.
        float up = (a.y - k.x), flood = k.z * (.62 + 1.7 * exp(-up * 6.)); flood += (k.z < .5 && k.y > 5.) ? .30 * exp(-(k.y - a.y) * 1.3) : 0.;
        light0 += vec3(1., .80, .56) * flood * (n.z > .5 ? 1. : .78) * (1. - .7 * surge);
        vec3 wall = stone * mix(1., .52, glass * .9) * light0; wall *= 1. + .25 * solid * step(.5, k.z); c = mix(wall, wall * .32, pane);
        vec3 warm = mix(vec3(1., .56, .20), vec3(1., .84, .56), b); float mean = .30 * fill * (1. - solid);
        c += mix(vec3(1., .66, .34) * mean * .6, warm * (.35 + .95 * b) * on * pane, seen) * (1.05 - .8 * surge); if (s > .5) c += vec3(1., .86, .56) * max(pane, .62 * glass) * 1.1;
        // Stroom: de gloed zakt van de spits naar de straat.
        float down = smoothstep(9. - 10.5 * surge, 10.6 - 9.4 * surge, a.y + .25 * n2(vec2(a.x * 7., a.y * 2. - t * .3))); c += down * surge * mix(vec3(.10, .16, .62), vec3(1.6, .80, .20), clamp(pane, 0., 1.)) * (.85 + 1.1 * smoothstep(3.5, 8., a.y));
      }
      gl_FragColor = vec4(haze(c, p), 1.);
    }`);
// De mast: vier vleugels om een glazen cilinder, een ronde kap en de antenne.
const mast = () => bake((g, { lathe, box, rod, disc }) => {
  const metal = '#dfe4ee', glow = '#ffffff';
  lathe(g, metal, [[.15, 6.68], [.15, 6.73], [.105, 6.75], [.105, 7.30], [.135, 7.32], [.135, 7.37], [.115, 7.39], [.115, 7.44], [.095, 7.46], [.09, 7.53], [.06, 7.60], [.032, 7.64], [.028, 7.70], [0, 7.70]], 28);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; for (const [r, h, w] of [[.135, .50, .05], [.165, .30, .05], [.19, .14, .05]]) box(g, metal, Math.sin(a) * r * .72, 6.68 + h / 2, Math.cos(a) * r * .72, w, h, r * .62, .008).rotation.y = a; }
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; rod(g, glow, [Math.sin(a) * .106, 6.80, Math.cos(a) * .106], [Math.sin(a) * .106, 7.27, Math.cos(a) * .106], .007); }
  rod(g, metal, [0, 7.66, 0], [0, 8.10, 0], .026); rod(g, metal, [0, 8.05, 0], [0, 8.50, 0], .016); rod(g, metal, [0, 8.45, 0], [0, TIP, 0], .008);
  for (const y of [7.80, 7.92, 8.04, 8.18, 8.30]) disc(g, metal, 0, y, 0, .038, .03, .038, 10);
});
const chrome = u => paint(u,
  'attribute vec3 color; varying vec3 n, p, c; void main(){ n = normal; p = position; c = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
  `varying vec3 n, p, c; void main(){ vec3 N = normalize(n), v = normalize(cameraPosition - p); float up = p.y - 6.68, tube = step(.99, min(c.r, min(c.g, c.b))), mastlight = up < 1.03 ? .60 + 1.5 * exp(-up * 2.6) : .10 + .25 * exp(-(up - 1.) * 2.);
      vec3 q = c * (vec3(.05, .06, .16) + flash(p, N) * 1.2 + vec3(1., .82, .60) * mastlight * (.45 + .55 * max(0., dot(N, normalize(vec3(-.35, -.35, .9)))))); q += vec3(1., .86, .62) * tube * 1.3; q += (vec3(.10, .12, .3) + flash(p, reflect(-v, N))) * pow(1. - max(0., dot(N, v)), 3.);
      q += surge * vec3(.75, .85, 1.5) * (.35 + 1.1 * tube + .4 * (1. - max(0., dot(N, v)))); gl_FragColor = vec4(haze(q, p), 1.); }`);

/* ---------- het beeld ---------- */
const EXACT = 200, MOST = 330, IDLE = 2;
let shapes;
export function storm(root, kit, item) {
  shapes ??= { walls:walls(), mast:mast() };
  root.parent.children.find(o => o.isSprite)?.removeFromParent(); // dit beeld heeft zijn eigen lucht
  const u = weather(), all = kit.group(root), add = m => { m.frustumCulled = false; all.add(m); return m; };
  add(new THREE.Mesh(shapes.walls, limestone(u, item.signs))); add(new THREE.Mesh(shapes.mast, chrome(u)));
  city(all, u); add(clouds(u));
  const near = bolts(all, u, MOST), distant = bolts(all, u, 12);
  const column = pillar(all, u), tip = lamp(all, u, [0, TIP, 0], '#8d9cff'), aura = lamp(all, u, [0, TIP - .3, 0], '#5a63ff'); rain(all, u);

  // Vaste plek per inslag: er komt er steeds een bij, de rest blijft staan.
  const ends = Array.from({ length:MOST }, (_, i) => {
    const s = i ? ((i * .6180339 + .56) % 1) * 2 - 1 : .30, reach = i < 40 ? 2.6 + 4.2 * (1 - Math.exp(-i / 16)) : 1.1 + 5.3 * Math.exp(-(i - 40) / 60), x = s * reach, z = (rnd(i * 3 + 1) - .62) * 4.6, high = CEIL + .1 + .5 * rnd(i + 2);
    const low = i < 5 ? 0 : (rnd(i + 9) ** 2) * .5; near.place(i, [0, TIP - low, 0], [x, high, z]); return [x, z];
  });
  distant.place(1, [44, -1.5, -106], [40, 19, -106]); // het onweer dat nog moet komen, rechts van de toren
  distant.look.core.value = .032; distant.look.wide.value = 1.5;

  const alive = new Float32Array(MOST), spots = u.spots.value;
  let want = 0, count = 0, big = 0, bigWant = 0, idle = 1, drawn = 0;
  return {
    ...(item.signs ? { width:10.4, height:14.6, look:[0, 5.4, 0] } : { width:11.2, height:17, look:[0, 6.3, 0] }), dir:[-.217, -.035, 1], halo:'#000000', // op het startscherm iets dichterbij
    set(n) { want = n ? Math.round(tamed(n, EXACT, MOST)) : 0; bigWant = Math.log10(1 + n); },
    update(t, dt) {
      const slow = glide(dt, 2.2), quick = glide(dt, 5);
      count += (want - count) * glide(dt, 6); if (Math.abs(want - count) < .5) count = want;
      big += (bigWant - big) * slow; idle += ((want ? 0 : 1) - idle) * slow; u.t.value = t;
      // Alles ademt traag. Nergens flitst iets.
      const calmly = 1 + .07 * Math.sin(t * .55) + .04 * Math.sin(t * .93 + 2), surge = clamp((big - 2.5) / 6.5), many = clamp((big - 2.05) / 1.3);
      drawn = Math.max(want, drawn);
      near.look.core.value = .021 * (1 + count / 30) ** -.30; near.look.wide.value = .66 * (1 + count / 18) ** -.56;
      let last = 0;
      for (let i = 0; i < drawn; i++) {
        alive[i] += ((i < count ? 1 : 0) - alive[i]) * quick; if (alive[i] > .01) last = i + 1; else if (i >= count) alive[i] = 0;
        const breath = t ? .86 + .14 * Math.sin(t * (.5 + .4 * rnd(i)) + i * 2.4) : 1; near.glow(i, alive[i] * breath, .8 + .4 * rnd(i + 4));
      }
      drawn = last; near.show(last);
      distant.glow(1, idle * (.55 + .25 * Math.sin(t * .42)), .9); distant.show(idle > .01 ? IDLE : 0);
      u.far.value = idle * (.85 + .15 * Math.sin(t * .42)) + .22; u.surge.value = surge * surge * (3 - 2 * surge);
      const L = .22 * big + .28 * Math.min(big, 3.4) ** 1.75 + .5 * surge; u.light.value = L * calmly;
      // De eerste zeven inslagen lichten hun eigen wolk op, de achtste vlek is het geheel.
      for (let i = 0; i < 7; i++) spots[i].set(ends[i][0], ends[i][1], alive[i] * .85 * calmly / (1 + count * .05), 3.4);
      spots[7].set(0, -1, L * .30 * calmly, 4.5 + 3.6 * big);
      tip.size.value = .42 + .15 * Math.min(big, 4); tip.power.value = Math.min(1, big * 1.6) * (.5 + .06 * big) * calmly;
      aura.size.value = 2.6 + .8 * big; aura.power.value = .05 * big * calmly;
      column.size.value = .5 + .36 * Math.max(0, big - 1.5); column.power.value = (.34 * many + .5 * surge) * calmly;
    },
  };
}
