// Een Napolitaanse mastino die op haar deken ligt te doezelen, en haar pasgeboren pups. In meters, voorkant naar +z.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from './clay.js';
import { rnd } from './worlds.js';

const cache = new Map(), once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const COAT = '#92939b', DARK = '#565761', PALE = '#b9b7b8', INK = '#141219';

/* ---------- vacht ----------
   Eén klein plaatje met korte haartjes, van drie kanten geplakt. De rand vangt licht zoals echte korte vacht. */
let strands;
function hairs() {
  if (strands) return strands;
  const n = 256, c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = n;
  x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, n, n); x.lineCap = 'round';
  for (let i = 0; i < 5200; i++) {
    const a = rnd(i) * n, b = rnd(i + 7000) * n, l = 7 + 11 * rnd(i * 3), lean = (rnd(i * 5) - .5) * 5 + 3 * Math.sin(a * .05), v = 70 + Math.floor(150 * rnd(i * 7));
    x.strokeStyle = `rgba(${v},${v},${v},.5)`; x.lineWidth = .7 + rnd(i * 9);
    for (const [p, q] of [[0, 0], [n, 0], [-n, 0], [0, n], [0, -n]]) { x.beginPath(); x.moveTo(a + p, b + q); x.lineTo(a + p + lean, b + q + l); x.stroke(); }
  }
  strands = new THREE.CanvasTexture(c); strands.wrapS = strands.wrapT = THREE.RepeatWrapping; strands.anisotropy = 4;
  return strands;
}
/* size: herhalingen per meter. head en body: glsl die de punten beweegt. */
export function pelt({ size = 7, uniforms = {}, head = '', body = '', key = '' } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.86 });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uHair:{ value:hairs() } }, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float aGloss; attribute float aOwn; varying float vGloss; varying vec3 vAt, vOut; ${head}`)
      .replace('#include <color_vertex>', `#include <color_vertex>
        #ifdef USE_INSTANCING_COLOR
          vColor.rgb = color.rgb * mix(instanceColor.rgb, vec3(1.), aOwn);
        #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvGloss = aGloss; vAt = position; vOut = normal;\n${body}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uHair; varying float vGloss; varying vec3 vAt, vOut;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 w = abs(vOut); w *= w; w /= w.x + w.y + w.z; vec3 q = vAt * ${size.toFixed(1)};
        float hair = texture2D(uHair, q.zy).r * w.x + texture2D(uHair, q.xz).r * w.y + texture2D(uHair, q.xy).r * w.z;
        diffuseColor.rgb *= mix(.2 + 1.5 * hair, 1., vGloss);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .2, vGloss);')
      .replace('#include <opaque_fragment>', `{ float edge = 1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.); outgoingLight += (reflectedLight.directDiffuse + reflectedLight.indirectDiffuse) * edge * edge * .75 * (1. - vGloss); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'vachtje' + key;
  return m;
}
// aOwn: 1 = eigen kleur (roze buik, witte teen, neus), 0 = de kleur van de vacht.
function owned(g) {
  const C = g.attributes.color, G = g.attributes.aGloss, own = new Float32Array(C.count);
  for (let i = 0; i < C.count; i++) { const r = C.getX(i), q = (r - C.getZ(i)) / Math.max(r, .001); own[i] = G.getX(i) > .05 ? 1 : Math.min(1, Math.max(0, (q - .15) / .13)); }
  g.setAttribute('aOwn', new THREE.BufferAttribute(own, 1));
  g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight');
  return g;
}

/* ---------- pasgeboren pup ----------
   Lengte 1 (zonder staart); de wereld schaalt hem naar een kwart meter. pose: 0 slaapt op zijn buik, 1 ligt op zijn rug, 2 kruipt. */
const WHITE = [.86, .72, .55], PINK = [.78, .36, .29], FUR = [1, 1, 1];
export const newborn = (pose, detail) => once('pup' + pose + detail, () => {
  const c = new Clay(FUR, .07), both = true, L = [], fine = detail === 0;
  let nose, eyes, mouth;
  if (pose === 1) {
    c.ball([0, .19, -.13], [.21, .19, .3]).ball([0, .17, -.33], [.17, .16, .15]).ball([0, .18, .1], [.165, .15, .17])
      .ball([.03, .15, .39], [.15, .14, .15]).ball([.03, .245, .385], [.092, .085, .085], { k:.05 }).ball([.03, .22, .33], [.06, .06, .05], { k:.04 })
      .ball([.185, .075, .43], [.06, .03, .085], { k:.03, c:[.62, .62, .62], rot:[0, .4, -.2] }).ball([-.125, .075, .45], [.06, .03, .085], { k:.03, c:[.62, .62, .62], rot:[0, -.4, .2] })
      .limb([.12, .27, .1], [.15, .37, .15], .052, .042, { both, k:.04 }).ball([.15, .39, .185], [.045, .04, .055], { both, k:.03 })
      .ball([.15, .2, -.3], [.075, .1, .1], { both, k:.05 }).limb([.18, .24, -.33], [.23, .33, -.4], .045, .036, { both, k:.04 }).ball([.235, .35, -.425], [.042, .055, .045], { both, k:.03 })
      .tube([[0, .1, -.45], [-.05, .05, -.55], [-.12, .035, -.6]], [.04, .03, .014], { k:.04 });
    c.paint([0, .4, -.13], [.17, .14, .27], PINK, { soft:.5, power:.85 }).paint([.15, .4, .2], [.07, .05, .07], WHITE, { both, soft:.4 }).paint([.24, .37, -.44], [.07, .07, .07], WHITE, { both, soft:.4 }).paint([0, .36, .12], [.09, .1, .1], WHITE, { soft:.5 });
    nose = [.03, .328, .405]; eyes = s => [[.03 + s * .04, .272, .465], [.03 + s * .068, .256, .487], [.03 + s * .096, .236, .478]]; mouth = [[-.03, .3, .34], [.03, .325, .37], [.09, .3, .34]];
  } else {
    const up = pose === 2 ? .12 : 0, x = pose === 2 ? 0 : .045;
    c.ball([0, .185, -.14], [.205, .19, .28]).ball([0, .17, -.32], [.175, .165, .16]).ball([0, .175 + up * .4, .1], [.165, .16, .17])
      .ball([x, .165 + up, .37], [.148, .138, .15]).ball([x, .118 + up, .488], [.098, .078, .078], { k:.045 }).ball([x + .045, .095 + up, .5], [.055, .058, .06], { k:.03 }).ball([x - .045, .095 + up, .5], [.055, .058, .06], { k:.03 })
      .ball([x + .137, .17 + up, .34], [.028, .072, .055], { k:.025, c:[.62, .62, .62], rot:[.35, 0, .2] }).ball([x - .137, .17 + up, .34], [.028, .072, .055], { k:.025, c:[.62, .62, .62], rot:[.35, 0, -.2] });
    if (pose === 2) c.limb([.12, .16, .14], [.24, .06, .27], .06, .045, { both, k:.05 }).ball([.26, .042, .325], [.055, .04, .07], { both, k:.03 });
    else c.limb([.14, .1, .13], [.215, .055, .23], .058, .046, { both, k:.05 }).ball([.225, .042, .3], [.052, .04, .066], { both, k:.03 });
    c.ball([.155, .12, -.3], [.085, .11, .125], { both, k:.05 }).limb([.2, .06, -.28], [.25, .045, -.36], .05, .042, { both, k:.04 }).ball([.262, .04, -.42], [.05, .037, .062], { both, k:.03 })
      .tube([[0, .15, -.45], [.05, .07, -.56], [.13, .035, -.62]], [.042, .03, .013], { k:.04 });
    if (fine) for (const [y, z, w] of [[.292, .41, .06], [.27, .45, .05]]) c.tube([[x - w, y + up - .012, z - .015], [x, y + up, z], [x + w, y + up - .012, z - .015]], [.008, .014, .008], { k:.018 });
    c.paint([.24, .03, .34], [.08, .05, .06], WHITE, { both, soft:.35 }).paint([.262, .03, -.46], [.07, .05, .05], WHITE, { both, soft:.35 }).paint([0, .09 + up * .5, .24], [.09, .1, .08], WHITE, { soft:.5 });
    c.paint([x, .1 + up, .56], [.09, .06, .05], [.62, .5, .47], { soft:.7, power:.5 });
    nose = [x, .15 + up, .562]; eyes = s => [[x + s * .042, .2 + up, .497], [x + s * .07, .19 + up, .492], [x + s * .1, .197 + up, .463]]; mouth = [[x - .075, .075 + up, .53], [x - .035, .083 + up, .556], [x, .11 + up, .562], [x + .035, .083 + up, .556], [x + .075, .075 + up, .53]];
  }
  L.push([c.build({ cell:fine ? .044 : .08, box:[-.36, -.03, -.68, .36, .5, .62], floor:0, shade:.85 })]);
  const seg = fine ? 12 : 6;
  L.push([orb(...nose, .036, .026, .02, [pose === 1 ? -1.1 : -.2, 0, 0], seg), INK, { gloss:.6 }]);
  for (const s of [-1, 1]) L.push([wire(eyes(s), fine ? .0075 : .011, fine ? 5 : 3, fine ? 7 : 3), INK, { gloss:.1 }]);
  if (fine) { L.push([wire(mouth, .005, 4, 12), INK, { gloss:.1 }]); if (pose === 2) L.push([orb(0, .183, .545, .034, .014, .02, [.3, 0, 0], 10), PINK, { gloss:.4 }]); }
  return owned(join(L));
});
// Van veraf, en om schaduw te werpen: een worstje met een kop, in een paar vlakken.
export const morsel = (k = 1) => once('worstje' + k, () => {
  const ring = [[-.46, .08, .07, .12], [-.16, .21, .195, .185], [.17, .12, .125, .16], [.36, .155, .14, .17], [.56, .075, .06, .12]], S = 4, pos = [], col = [], idx = [];
  ring.forEach(([z, w, h, y], i) => { for (let j = 0; j < S; j++) { const a = j / S * Math.PI * 2 + .78, v = (Math.sin(a) * .26 + .74) * [.8, 1, .5, 1, .28][i]; pos.push(Math.cos(a) * w * k * 1.18, Math.max(0, y + Math.sin(a) * h * k * 1.18), z * k); col.push(v, v, v); if (i) { const p = (i - 1) * S + j, q = (i - 1) * S + (j + 1) % S; idx.push(p, q, p + S, q, q + S, p + S); } } });
  idx.push(16, 17, 18, 16, 18, 19, 2, 1, 0, 3, 2, 0);
  if (k === 1) for (const s of [-1, 1]) { const o = pos.length / 3; pos.push(s * .1, .3, .33, s * .2, .1, .25, s * .2, .12, .42); col.push(.3, .3, .3, .36, .36, .36, .36, .36, .36); idx.push(...(s > 0 ? [o, o + 2, o + 1] : [o, o + 1, o + 2])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = pos.length / 3; g.setAttribute('aGloss', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
});

// Een paar meter weg: bol lijfje met kop, snuit, oren en vier stompjes.
export const plump = () => once('propje', () => {
  const ring = [[-.50, .03, .03, .14, .9], [-.44, .13, .12, .155, .95], [-.28, .2, .185, .185, 1], [-.08, .215, .2, .195, 1], [.1, .17, .16, .175, .9], [.2, .13, .13, .17, .66], [.3, .165, .155, .185, 1], [.41, .15, .135, .18, 1], [.5, .088, .078, .145, .72], [.575, .07, .06, .13, .55], [.605, .03, .028, .14, .16]], S = 8, pos = [], col = [], idx = [];
  const blob = (list, n, x = 0) => { const o = pos.length / 3; list.forEach(([z, w, h, y, v], i) => { for (let j = 0; j < n; j++) { const a = j / n * Math.PI * 2 + .39, c = (Math.sin(a) * .22 + .78) * v; pos.push(x + Math.cos(a) * w, Math.max(0, y + Math.sin(a) * h), z); col.push(c, c, c); if (i) { const p = o + (i - 1) * n + j, q = o + (i - 1) * n + (j + 1) % n; idx.push(p, q, p + n, q, q + n, p + n); } } }); };
  blob(ring, S); for (const s of [-1, 1]) { blob([[-.36, .04, .04, .05, .8], [-.22, .05, .045, .045, .85], [-.12, .012, .012, .03, .7]], 4, s * .2); blob([[.02, .04, .04, .05, .8], [.16, .045, .04, .04, .85], [.27, .012, .012, .03, .7]], 4, s * .19); const o = pos.length / 3; pos.push(s * .1, .315, .3, s * .205, .13, .22, s * .2, .11, .33, s * .13, .29, .37); for (const v of [.7, .4, .4, .7]) col.push(v, v, v); idx.push(...(s > 0 ? [o, o + 2, o + 1, o, o + 3, o + 2] : [o, o + 1, o + 2, o, o + 2, o + 3])); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = pos.length / 3; g.setAttribute('aGloss', new THREE.BufferAttribute(new Float32Array(n), 1)); g.setAttribute('aOwn', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
});

/* ---------- de moeder ----------
   Lijf dwars op de camera, heupen opzij gerold, kop tussen de voorpoten op de deken. Losse huid, dus overal plooien. */
const body = () => once('lijf', () => {
  const b = new Clay(COAT, .1), both = true;
  // Romp van borst naar bekken, rug naar achteren.
  b.ball([-.2, .235, -.12], [.27, .235, .225]).ball([.1, .215, -.1], [.32, .215, .215]).ball([.42, .215, -.1], [.22, .215, .215])
    .ball([-.24, .37, -.14], [.17, .1, .13], { k:.09 })
    .limb([-.28, .3, -.08], [-.36, .25, .13], .165, .15, { k:.09 }); // nek naar de kop
  // Voorpoten naar voren, langs de kop.
  b.ball([-.09, .17, .08], [.105, .14, .13], { k:.07 }).limb([-.07, .1, .12], [-.022, .064, .39], .072, .053, { k:.05 }).ball([-.015, .054, .47], [.066, .052, .085], { k:.035 })
    .limb([-.5, .1, .04], [-.7, .064, .29], .078, .053, { k:.06 }).ball([-.735, .054, .37], [.066, .052, .085], { k:.035, rot:[0, -.3, 0] });
  // Achterhand: grote dij, onderbeen en voet liggen naar voren.
  b.ball([.46, .19, .06], [.17, .185, .15], { k:.07, rot:[0, 0, .15] }).limb([.5, .1, .14], [.61, .07, .29], .095, .06, { k:.07 }).limb([.61, .062, .29], [.45, .05, .4], .056, .045, { k:.07 }).ball([.38, .047, .42], [.082, .046, .06], { k:.035 })
    .limb([.6, .07, -.02], [.79, .045, .2], .06, .04, { k:.05 }).ball([.815, .042, .265], [.052, .04, .072], { k:.03, rot:[0, .3, 0] });
  // Plooien over schouder en nek.
  for (const [x, w] of [[-.17, .02], [-.245, .024], [-.33, .02]]) b.tube([[x + .06, .1, .13], [x + .03, .28, .135], [x, .41, .02], [x, .44, -.12]], [w * .6, w, w, w * .5], { k:.05 });
  for (const [y, z] of [[.1, .19], [.16, .21]]) b.tube([[-.5, y + .05, z - .05], [-.36, y - .02, z + .03], [-.22, y + .05, z - .02]], [.018, .032, .018], { k:.045 });
  b.paint([.17, .1, .13], [.22, .1, .1], '#b0928d', { soft:.8, power:.5 }).paint([-.2, .13, .2], [.09, .09, .1], '#d9d2c6', { soft:.6, power:.8 });
  for (const [x, y, z] of [[-.012, .035, .52], [-.745, .035, .42], [.34, .03, .44], [.82, .03, .31]]) b.paint([x, y, z], [.07, .04, .045], '#c9c3ba', { soft:.6, power:.8 });
  for (const [px, pz, a] of [[-.012, .54, 0], [-.752, .44, -.3], [.815, .327, .3]]) for (const q of [-.02, .02]) { const u = Math.cos(a), v = Math.sin(a); b.limb([px + q * u - v * .035, .085, pz - q * v - u * .045], [px + q * u * 1.2, .02, pz - q * v * 1.2], .005, .005, { cut:true, k:.012 }); }
  b.rough((x, y, z) => { const top = Math.min(1, Math.max(0, (y - .11) * 6)), a = Math.sin(x * 44 + y * 9 + 3.2 * noise(x * 5 + 3, y * 5, z * 5)); return top * (.0105 * a * Math.abs(a) * (x < .02 ? 1 : Math.max(.12, 1 - (x - .02) * 3)) + .01 * (noise(x * 7, y * 7, z * 7) - .5)); });
  const L = [[b.build({ cell:.0205, box:[-.82, -.01, -.38, .92, .52, .6], floor:0, shade:.95 })]];
  return owned(join(L));
});
const tail = () => once('staart', () => { const c = new Clay(COAT, .04); c.tube([[0, 0, 0], [.1, -.035, .07], [.16, -.07, .2], [.13, -.085, .33], [.05, -.09, .4]], [.05, .042, .034, .024, .012]); return owned(join([[c.build({ cell:.014, box:[-.08, -.13, -.08, .24, .08, .44], floor:-.115, shade:.6 })]])); });
const EYE = [.0625, .033, .101];
const head = () => once('kop', () => {
  const h = new Clay(COAT, .035), both = true;
  h.ball([0, .035, -.045], [.142, .1, .125]).ball([.085, -.03, .02], [.075, .085, .09], { both, k:.05 })
    .ball([0, .008, .12], [.066, .05, .1], { k:.045 }).ball([.042, -.03, .152], [.052, .06, .07], { both, k:.028 })
    // Hangwangen die op de deken uitzakken.
    .ball([.07, -.085, .125], [.055, .055, .075], { both, k:.03 }).ball([.115, -.112, .075], [.06, .032, .08], { both, k:.035 }).ball([0, -.102, .125], [.06, .035, .075], { k:.025, c:DARK })
    .ball([.062, .073, .082], [.052, .021, .03], { both, rot:[.2, .3, -.3], k:.022 })
    // Oren: dunne lappen, van de kruin langs de wang.
    .limb([.118, .092, -.045], [.168, .055, -.035], .03, .026, { both, k:.03, c:DARK }).ball([.178, -.012, -.02], [.0165, .082, .058], { both, rot:[.12, .15, .14], k:.02, c:DARK, edge:.02 });
  // Plooien: over het voorhoofd, van de wenkbrauw langs de wang naar de lip, en onder het oog.
  for (const [y, z, w, r] of [[.128, .034, .092, .0125], [.108, .068, .09, .0145], [.088, .095, .05, .012]]) h.tube([[-w, y - .022, z - .012], [-w * .45, y + .003, z + .003], [0, y - .009, z + .008], [w * .45, y + .003, z + .003], [w, y - .022, z - .012]], [r * .5, r, r * .8, r, r * .5], { k:.018 });
  for (const s of [-1, 1]) {
    h.tube([[s * .112, .068, .06], [s * .128, .02, .078], [s * .126, -.035, .1], [s * .108, -.075, .14]], [.01, .019, .02, .014], { k:.016 });
    h.tube([[s * .144, .03, .035], [s * .156, -.03, .045], [s * .15, -.08, .075]], [.01, .018, .016], { k:.018 });
    h.tube([[s * .03, .002, .125], [s * .066, -.008, .125], [s * .1, .012, .1]], [.006, .0105, .007], { k:.014 });
    h.tube([[s * .028, .05, .115], [s * .036, .022, .155], [s * .03, .005, .19]], [.007, .01, .006], { k:.016 });
    h.ball([s * EYE[0], EYE[1], EYE[2] + .012], [.026, .0165, .026], { cut:true, k:.008 }); // oogkas
  }
  h.paint([.075, .035, .1], [.045, .035, .04], DARK, { both, soft:.6, power:.75 }).paint([0, -.03, .19], [.1, .07, .07], '#b4b1b0', { soft:.7, power:.7 }).paint([0, .07, .11], [.018, .05, .05], PALE, { soft:.8, power:.35 });
  h.rough((x, y, z) => { const a = Math.sin(y * 132 - Math.abs(x) * 58 + 2.2 * noise(x * 11 + 4, y * 11, z * 11)), skin = Math.min(1, Math.max(0, (.105 - z) * 16)) * Math.min(1, Math.max(0, (y + .09) * 14)); return skin * (1 - .75 * Math.min(1, Math.max(0, (y - .085) * 22))) * (.0046 * a * Math.abs(a) - .001); });
  const L = [[h.build({ cell:.0102, box:[-.215, -.15, -.19, .215, .16, .25], shade:.95 })]];
  L.push([orb(0, .012, .222, .037, .027, .022, [-.15, 0, 0], 20), '#201d26', { gloss:.55 }], [orb(0, .031, .222, .022, .007, .009, [-.4, 0, 0], 10), '#4c4a56', { gloss:.6 }]);
  for (const s of [-1, 1]) L.push([orb(s * .0165, .006, .2425, .0095, .007, .005, [0, s * .4, 0], 10), '#060508', { gloss:.2 }]);
  L.push([wire([[0, -.012, .234], [0, -.035, .232], [0, -.058, .222]], .0022, 5, 8), INK, { gloss:.2 }], [wire([[-.079, -.125, .184], [-.064, -.104, .206], [-.034, -.078, .222], [0, -.057, .224], [.034, -.078, .222], [.064, -.104, .206], [.079, -.125, .184]], .0024, 6, 34), INK, { gloss:.25 }]);
  for (const s of [-1, 1]) {
    const [x, y, z] = EYE; // oogbol, iris, glimlicht en de rode rand van een hangend onderste ooglid
    L.push([orb(s * x, y, z, .0235, .0235, .0235, [0, 0, 0], 18), '#ddd2c2', { gloss:.8 }], [orb(s * x * .985, y - .002, z + .0095, .0172, .0172, .0155, [0, 0, 0], 18), '#7a4720', { gloss:1 }], [orb(s * x * .985, y - .002, z + .0145, .0112, .0118, .0122, [0, 0, 0], 14), '#0a0709', { gloss:1 }], [orb(s * x * .985 - .005, y + .0035, z + .0252, .0027, .0027, .0014, [0, 0, 0], 8), '#ffffff']);
    L.push([wire([[s * (x - .0225), y - .003, z + .01], [s * (x - .009), y - .0165, z + .0185], [s * (x + .009), y - .0175, z + .0175], [s * (x + .0225), y - .004, z + .006]], .0036, 6, 14), '#8c4a44', { gloss:.5 }]);
  }
  return owned(join(L));
});
const lid = () => once('lid', () => { const g = new THREE.SphereGeometry(.0258, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2); return owned(join([[g, DARK], [new THREE.TorusGeometry(.0256, .0018, 5, 22).rotateX(Math.PI / 2), INK, { gloss:.2 }]])); });

// Losse haartjes op de huid, zodat ook de omtrek echt behaard is. Eén driehoekje per haar.
function fuzz(g, count, length, bare = () => 1) {
  const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, I = g.index.array, own = g.attributes.aGloss, area = [], a = new THREE.Vector3(), b = a.clone(), c = a.clone(), n = a.clone(), t = a.clone(), side = a.clone();
  let sum = 0; for (let i = 0; i < I.length; i += 3) { a.fromBufferAttribute(P, I[i]); b.fromBufferAttribute(P, I[i + 1]).sub(a); c.fromBufferAttribute(P, I[i + 2]).sub(a); sum += b.cross(c).length(); area.push(sum); }
  const pos = new Float32Array(count * 9), nor = new Float32Array(count * 9), col = new Float32Array(count * 9); let k = 0;
  for (let q = 0; q < count; q++) {
    const want = (q + rnd(q)) / count * sum; while (k < area.length - 1 && area[k] < want) k++;
    const [i, j, l] = [I[k * 3], I[k * 3 + 1], I[k * 3 + 2]]; if (own.getX(i) > .05) continue;
    let u = rnd(q + .3), v = rnd(q + .7); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    a.fromBufferAttribute(P, i).multiplyScalar(1 - u - v).addScaledVector(b.fromBufferAttribute(P, j), u).addScaledVector(b.fromBufferAttribute(P, l), v); n.fromBufferAttribute(N, i);
    const size = length * (.6 + .8 * rnd(q + .5)) * bare(a), w = .0011;
    t.set((rnd(q * 3) - .5) * .5 + .3, -.75, (rnd(q * 5) - .5) * .5).addScaledVector(n, -t.dot(n)).normalize().addScaledVector(n, .55).normalize(); side.crossVectors(t, n).normalize();
    const tint = .8 + .55 * rnd(q + .9);
    [[a.x - side.x * w, a.y - side.y * w, a.z - side.z * w], [a.x + side.x * w, a.y + side.y * w, a.z + side.z * w], [a.x + t.x * size, a.y + t.y * size, a.z + t.z * size]].forEach((p, m) => { pos.set(p, q * 9 + m * 3); nor.set([n.x, n.y, n.z], q * 9 + m * 3); const d = tint * (m === 2 ? 1.25 : .9); col.set([C.getX(i) * d, C.getY(i) * d, C.getZ(i) * d], q * 9 + m * 3); });
  }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

export const REST = { x:-.375, y:.196, z:.35, yaw:.1, tilt:.03, size:1.3 }; // waar de kop ligt
/* breath: uniform 0..1. lids(0) = ogen open, lids(1) = dicht. */
export function makeMother() {
  const g = new THREE.Group(), breath = { value:0 };
  const puff = `{ float chest = smoothstep(.12, .3, position.y) * smoothstep(-.5, -.2, position.x) * smoothstep(.62, .3, position.x); transformed += vec3(0., 1., .25) * chest * breath * .014; }`, uniforms = { breath };
  const skin = pelt({ uniforms, head:'uniform float breath;', body:puff, key:'lijf' }), plain = pelt({ size:9 });
  const wool = new THREE.MeshStandardMaterial({ vertexColors:true, roughness:.9, side:THREE.DoubleSide }), wool2 = wool.clone();
  wool.onBeforeCompile = s => { s.uniforms.breath = breath; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float breath;').replace('#include <begin_vertex>', `#include <begin_vertex>\n${puff}`); };
  wool.customProgramCacheKey = () => 'haartjes';
  const trunk = new THREE.Mesh(body(), skin), face = new THREE.Group(), skull = new THREE.Mesh(head(), plain), wag = new THREE.Mesh(tail(), plain), tufts = new THREE.Group();
  const flat = v => Math.min(1, Math.max(0, (v.y + .005) * 25));
  trunk.add(new THREE.Mesh(once('fuzz1', () => fuzz(body(), 11000, .0125, flat)), wool)); skull.add(new THREE.Mesh(once('fuzz2', () => fuzz(head(), 6500, .0075, v => v.z > .16 ? .45 : 1)), wool2));
  tufts.add(trunk.children[0], skull.children[0]); // apart, zodat ze van veraf uit kunnen
  face.position.set(REST.x, REST.y, REST.z); face.rotation.set(REST.tilt, REST.yaw, 0, 'YXZ'); face.scale.setScalar(REST.size); wag.position.set(.62, .115, -.12);
  const lids = [-1, 1].map(s => { const m = new THREE.Mesh(lid(), plain); m.position.set(s * EYE[0], EYE[1], EYE[2]); m.rotation.order = 'ZYX'; m.rotation.z = -s * .36; skull.add(m); return m; });
  trunk.add(tufts.children[0]); skull.add(tufts.children[0]);
  face.add(skull); g.add(trunk, face, wag);
  for (const m of [trunk, skull, wag]) m.castShadow = m.receiveShadow = true;
  const hair = [trunk.children[0], skull.children.at(-1)]; hair.forEach(m => { m.receiveShadow = true; });
  return { g, trunk, face, skull, wag, breath, hair, lids:k => lids.forEach(m => { m.rotation.x = -.75 + k * 1.45; }) };
}
