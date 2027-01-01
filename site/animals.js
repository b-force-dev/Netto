// Dieren en mensen, geboetseerd in code. Voorkant naar +z, voeten op y = 0.
import * as THREE from 'three';
import { Clay, join, orb, place, wire, mirror, noise } from './clay.js';
import { slow } from './slow.js';
import { matte } from './studio.js';

const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

/* ---------- honden ----------
   De vacht krijgt per hond een kleur (instanceColor); hier staan alleen lichter en donkerder.
   Gewrichten: 0 lijf, 1 staart, 2 kop. */
const FUR = [1, 1, 1], DEEP = [.52, .5, .53], PALE = [2.1, 2, 1.85], INK = [.018, .014, .022], SHINE = [5, 5, 5];

// Een ooglid, een bruin oog, een donkere pupil en een lichtpuntje.
function eye(x, y, z, r, { bone = 2, brown = [.16, .07, .035], seg = 14, spot = SHINE } = {}) {
  const list = [
    [orb(x, y, z, r, r * 1.04, r * .9, [0, 0, 0], seg), brown, { bone, gloss:1 }],
    [orb(x * .985, y, z + r * .34, r * .68, r * .7, r * .64, [0, 0, 0], seg), INK, { bone, gloss:1 }],
  ];
  if (spot) list.push([orb(x + r * .3, y + r * .42, z + r * .8, r * .24, r * .24, r * .16, [0, 0, 0], 8), spot, { bone }]);
  return list;
}

/* Mastinopup: grote kop, hangwangen, plooien, dikke poten. detail 0 = van dichtbij, 1 = groepje, 2 = duizenden. */
export const puppy = detail => once('puppy' + detail, () => {
  const c = new Clay(FUR, .09), fine = detail === 0, far = detail === 2;
  c.ball([0, .3, -.24], [.34, .3, .35])
    .limb([0, .36, -.14], [0, .62, .08], .28, .23)
    .ball([0, .5, .15], [.225, .25, .19])
    .ball([.27, .23, -.1], [.15, .2, .25], { both:true, rot:[.25, 0, -.1], k:.06 })
    .limb([.31, .08, .02], [.33, .07, .25], .085, .09, { both:true, k:.05 })
    .limb([.15, .5, .17], [.165, .12, .27], .105, .085, { both:true, k:.06 })
    .ball([.17, .08, .335], [.115, .08, .14], { both:true, k:.05 })
    .tube([[0, .16, -.5], [.1, .14, -.66], [.24, .17, -.72]], [.075, .055, .04], { bone:1, k:.06 });
  // kop
  c.limb([0, .66, .1], [0, .86, .2], .23, .23, { k:.08 })
    .ball([0, .97, .2], [.295, .255, .28], { bone:2, k:.1 })
    .ball([.16, .87, .34], [.145, .15, .14], { bone:2, both:true, k:.08 })
    .ball([0, .86, .5], [.17, .115, .155], { bone:2, k:.07 })
    .ball([.085, .79, .53], [.095, .125, .115], { bone:2, both:true, k:.045, c:[1.1, 1.08, 1.05] })
    .ball([0, .71, .47], [.1, .06, .1], { bone:2, k:.05 })
    .ball([.13, 1.075, .385], [.09, .045, .06], { bone:2, both:true, rot:[.2, .3, -.25], k:.05 })
    .ball([.315, .9, .17], [.05, .2, .12], { bone:2, both:true, rot:[.1, .15, .16], k:.045, c:DEEP, edge:.03 })
    .ball([.245, 1.07, .17], [.09, .055, .12], { bone:2, both:true, k:.05, c:DEEP, edge:.05 });
  if (fine) {
    // Plooien in het voorhoofd en de nek: lage ribbels die de zachte schaduw vanzelf inkleurt.
    for (const [y, z, w] of [[1.18, .35, .15], [1.125, .42, .12], [1.07, .455, .06]]) {
      c.tube([[-w, y - .012, z - .03], [0, y + .012, z], [w, y - .012, z - .03]], [.014, .026, .014], { bone:2, k:.03 });
    }
    c.tube([[-.2, .7, .16], [-.1, .62, .3], [0, .595, .335], [.1, .62, .3], [.2, .7, .16]], [.035], { k:.05 });
    // Tenen: smalle groeven in de voorkant van elke poot.
    for (const x of [-.036, .036]) {
      c.limb([.17 + x, .11, .45], [.17 + x * 1.15, .03, .49], .009, .009, { both:true, cut:true, k:.02 });
      c.limb([.335 + x, .1, .315], [.34 + x * 1.15, .03, .35], .008, .008, { both:true, cut:true, k:.02 });
    }
  }
  c.paint([0, .47, .36], [.13, .2, .16], PALE, { soft:.4 })
    .paint([.17, .04, .4], [.15, .075, .15], PALE, { both:true, soft:.5, power:.75 })
    .paint([.335, .04, .3], [.14, .07, .12], PALE, { both:true, soft:.5, power:.75 })
    .paint([0, .76, .6], [.2, .15, .14], PALE, { soft:.5, power:.6 })
    .paint([.13, .985, .44], [.095, .085, .1], DEEP, { both:true, soft:.5, power:.75 })
    .paint([0, 1.14, .36], [.14, .1, .16], DEEP, { soft:.7, power:.35 });
  const skin = c.build({ cell:[.027, .046, .1][detail], box:[-.55, -.06, -.88, .55, 1.32, .76], floor:0, shade:.9, soft:.05 });
  const L = [[skin]];
  if (far) {
    L.push([new THREE.OctahedronGeometry(.075).translate(0, .91, .66), INK, { bone:2 }],
      [new THREE.OctahedronGeometry(.055).translate(.13, .985, .465), INK, { bone:2 }], [new THREE.OctahedronGeometry(.055).translate(-.13, .985, .465), INK, { bone:2 }]);
    return bend(join(L));
  }
  const seg = fine ? 16 : 8;
  L.push(...eye(.128, .985, .43, .064, { seg }), ...eye(-.128, .985, .43, .064, { seg }),
    [orb(0, .905, .645, .078, .056, .052, [-.15, 0, 0], seg), INK, { bone:2, gloss:.75 }],
    [orb(0, .925, .682, .03, .011, .012, [-.4, 0, 0], 8), [.3, .3, .34], { bone:2 }]);
  if (fine) L.push(
    [wire([[0, .86, .672], [0, .815, .664], [0, .772, .645]], .0065), INK, { bone:2 }],
    [wire([[-.13, .715, .56], [-.065, .725, .632], [0, .772, .645], [.065, .725, .632], [.13, .715, .56]], .0065, 6, 24), INK, { bone:2 }],
    [orb(0, .715, .575, .05, .02, .055, [.35, 0, 0], 12), '#ee6f86', { bone:2, gloss:.4 }]);
  return bend(join(L));
});

/* Dwergkeesje: bol van vacht, spits snuitje, rechte oortjes, pluimstaart over de rug. */
export const pom = detail => once('pom' + detail, () => {
  const c = new Clay(FUR, .1), fine = detail === 0, far = detail === 2;
  c.ball([0, .36, -.16], [.33, .33, .37])
    .ball([0, .52, .1], [.33, .34, .27], { c:[1.18, 1.16, 1.12], edge:.12 })
    .ball([.2, .19, -.12], [.15, .17, .2], { both:true, k:.08 })
    .limb([.13, .34, .18], [.135, .09, .26], .085, .062, { both:true, k:.05 })
    .ball([.137, .055, .3], [.075, .052, .1], { both:true, k:.035 })
    .ball([.24, .055, .06], [.075, .05, .13], { both:true, k:.04 })
    .ball([0, .62, -.46], [.17, .25, .15], { bone:1, rot:[.5, 0, 0], c:PALE, k:.07 })
    .ball([0, .82, -.36], [.13, .13, .14], { bone:1, c:PALE, k:.08 });
  c.ball([0, .9, .16], [.245, .22, .22], { bone:2, k:.09 })
    .ball([.15, .83, .2], [.13, .14, .14], { bone:2, both:true, k:.08, c:[1.2, 1.18, 1.14], edge:.1 })
    .ball([0, .84, .36], [.1, .085, .13], { bone:2, k:.05, c:[1.35, 1.32, 1.27], edge:.05 })
    .ball([0, .79, .37], [.07, .04, .09], { bone:2, k:.03, c:[1.35, 1.32, 1.27] })
    .limb([.13, 1.03, .13], [.17, 1.165, .115], .08, .03, { bone:2, both:true, k:.05, c:[.86, .84, .84], edge:.04 });
  c.paint([.155, 1.11, .175], [.045, .085, .06], [1.25, .82, .78], { both:true, soft:.4, power:.85 })
    .paint([0, .36, .36], [.17, .25, .18], PALE, { soft:.7, power:.7 })
    .paint([.137, .03, .33], [.12, .06, .13], PALE, { both:true, soft:.5, power:.7 });
  if (!far) {
    // Plukken vacht lopen naar beneden en naar achteren; het snuitje en de pootjes blijven glad.
    const size = fine ? 1 : .8;
    c.rough((x, y, z) => {
      const face = Math.hypot(x, (y - .87) * 1.1, z - .42), calm = Math.min(1, Math.max(0, (face - .15) / .16)) * Math.min(1, Math.max(0, (y - .13) / .14));
      if (!calm) return 0;
      const a = noise(x * 13 + 7, y * 5.5 + z * 3, z * 13 + 3), b = fine ? noise(x * 27, y * 11 + z * 7 + 9, z * 27) : .5;
      return calm * size * ((a - .45) * .062 + (b - .5) * .028);
    });
  }
  const skin = c.build({ cell:[.025, .042, .1][detail], box:[-.55, -.05, -.78, .55, 1.32, .62], floor:0, shade:far ? .8 : .95, soft:.05 });
  const L = [[skin]];
  if (far) {
    L.push([new THREE.OctahedronGeometry(.055).translate(0, .87, .5), INK, { bone:2 }],
      [new THREE.OctahedronGeometry(.045).translate(.095, .93, .36), INK, { bone:2 }], [new THREE.OctahedronGeometry(.045).translate(-.095, .93, .36), INK, { bone:2 }]);
    return bend(join(L));
  }
  const seg = fine ? 16 : 8;
  L.push(...eye(.096, .93, .335, .041, { seg }), ...eye(-.096, .93, .335, .041, { seg }),
    [orb(0, .875, .487, .042, .031, .03, [0, 0, 0], seg), INK, { bone:2, gloss:.75 }]);
  if (fine) L.push(
    [wire([[-.06, .795, .41], [-.028, .795, .462], [0, .815, .478], [.028, .795, .462], [.06, .795, .41]], .0055, 6, 20), INK, { bone:2 }],
    [orb(0, .783, .435, .028, .013, .038, [.35, 0, 0], 10), '#ee6f86', { bone:2, gloss:.4 }]);
  return bend(join(L));
});

// Voor duizenden honden tegelijk: hoeveel kop en hoeveel staart elk punt is, in één kenmerk.
function bend(g) {
  const { skinIndex:I, skinWeight:W, position:P } = g.attributes, out = new Float32Array(P.count * 2);
  for (let i = 0; i < P.count; i++) for (let q = 0; q < 4; q++) {
    const b = I.getComponent(i, q);
    if (b) out[i * 2 + b - 1] += W.getComponent(i, q);
  }
  g.setAttribute('aBend', new THREE.BufferAttribute(out, 2));
  g.deleteAttribute('skinIndex');
  g.deleteAttribute('skinWeight');
  return g;
}

// Kwispelen, rondkijken en af en toe een sprongetje; alles op de videokaart.
export function dogMatte(time, lively) {
  const turn = `float ph = float(gl_InstanceID) * 2.399;
    float yaw = sin(uT * 1.1 + ph) * .3 * uL * aBend.y, tilt = sin(uT * .7 + ph * 1.7) * .16 * uL * aBend.y;
    mat2 ry = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)), rz = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt));`;
  return matte({}, {
    key:'dog', uniforms:{ uT:time, uL:lively },
    head:'attribute vec2 aBend; uniform float uT; uniform float uL;\n',
    normal:turn + 'objectNormal.xz = ry * objectNormal.xz; objectNormal.xy = rz * objectNormal.xy;',
    body:`transformed.x += sin(uT * 13. + ph) * aBend.x * .13 * uL;
      vec3 neck = vec3(0., .72, .12); transformed -= neck * 1.; transformed.xz = ry * transformed.xz; transformed.xy = rz * transformed.xy; transformed += neck;
      transformed.y += pow(max(0., sin(uT * 7. + ph * 5.)), 2.) * .26 * uL * step(.8, fract(ph * .37 + floor(uT * .23 + ph) * .41));`,
  });
}

/* ---------- Tia, de moeder ---------- */
const TIA = { coat:'#75809a', dark:'#4a5268', light:'#a3acbd', nose:'#17151d' };
export function makeTia() {
  const { body, head, lid } = once('tia', () => {
    const b = new Clay(TIA.coat, .22);
    b.ball([0, 1.0, -.85], [1.12, .9, 1.45])
      .ball([0, 1.05, .25], [1.0, 1.0, .85])
      .limb([0, 1.05, .35], [0, 1.6, .75], .8, .66, { k:.25 })
      .ball([0, .78, .85], [.62, .62, .42], { c:TIA.light, edge:.3 })
      .limb([.66, .62, .55], [.7, .3, 1.15], .36, .27, { both:true, k:.16 })
      .limb([.7, .28, 1.05], [.7, .26, 1.95], .25, .225, { both:true, k:.12 })
      .ball([.7, .22, 2.12], [.31, .23, .34], { both:true, k:.1, c:TIA.light, edge:.14 })
      .ball([.98, .6, -1.15], [.46, .58, .75], { both:true, k:.16 })
      .limb([1.08, .24, -.95], [1.12, .22, -.3], .23, .21, { both:true, k:.12 })
      .ball([1.13, .19, -.16], [.25, .19, .28], { both:true, k:.09, c:TIA.light, edge:.14 })
      .tube([[.35, .45, -2.1], [.85, .22, -2.45], [1.4, .16, -2.3]], [.2, .14, .08], { k:.14, c:TIA.dark });
    // Losse huid: dikke plooien onder de hals.
    for (const [y, z, r, w] of [[.88, 1.18, .085, .5], [.66, 1.2, .07, .4]]) {
      b.tube([[-w, y + .24, z - .32], [-w * .55, y + .04, z - .06], [0, y - .03, z], [w * .55, y + .04, z - .06], [w, y + .24, z - .32]], [r * .6, r, r, r, r * .6], { k:.11 });
    }
    for (const x of [-.1, .1]) b.limb([.7 + x, .32, 2.4], [.7 + x * 1.15, .08, 2.5], .022, .022, { both:true, cut:true, k:.05 });
    b.paint([0, .72, 1.25], [.3, .34, .3], '#e9ebf0', { soft:.5 });

    const h = new Clay(TIA.coat, .16);
    h.ball([0, .06, -.02], [.8, .7, .74])
      .ball([.4, -.2, .36], [.4, .42, .4], { both:true, k:.18 })
      .ball([0, -.18, .72], [.46, .32, .42], { k:.16, c:TIA.light, edge:.22 })
      .ball([.24, -.42, .76], [.27, .42, .32], { both:true, k:.1, c:TIA.light, edge:.16 })
      .ball([.36, -.68, .62], [.17, .24, .22], { both:true, k:.12, c:TIA.light, edge:.14 })
      .ball([0, -.66, .62], [.26, .15, .26], { k:.09, c:TIA.dark })
      .ball([.335, .36, .55], [.25, .11, .16], { both:true, rot:[.1, .35, -.3], k:.11 })
      .ball([.8, -.14, .0], [.13, .5, .32], { both:true, rot:[.1, .1, .2], k:.1, c:TIA.dark, edge:.08 })
      .ball([.64, .32, .02], [.24, .15, .32], { both:true, k:.12, c:TIA.dark, edge:.12 });
    for (const [y, z, w, r] of [[.71, .33, .36, .075], [.555, .53, .4, .075]]) {
      h.tube([[-w, y - .05, z - .1], [-w * .5, y + .02, z], [0, y - .01, z + .02], [w * .5, y + .02, z], [w, y - .05, z - .1]], [r * .5, r, r * .9, r, r * .5], { k:.1 });
    }
    for (const s of [-1, 1]) h.tube([[s * .52, .02, .58], [s * .56, -.2, .66], [s * .52, -.42, .72]], [.03, .055, .035], { k:.08 });
    h.paint([.33, .13, .64], [.24, .19, .2], TIA.dark, { both:true, soft:.55, power:.8 })
      .paint([0, .1, .8], [.13, .3, .2], TIA.light, { soft:.6, power:.5 });
    const face = [[h.build({ cell:.055, box:[-1.15, -1.15, -.95, 1.15, 1.05, 1.35], shade:.9 })],
      [orb(0, .0, 1.12, .215, .155, .13, [-.12, 0, 0], 24), TIA.nose, { gloss:.7 }], [orb(0, .06, 1.225, .1, .03, .03, [-.5, 0, 0], 10), '#5c6072'],
      [orb(.085, -.03, 1.215, .045, .035, .03, [0, .4, 0], 10), '#07060a'], [orb(-.085, -.03, 1.215, .045, .035, .03, [0, -.4, 0], 10), '#07060a'],
      [wire([[0, -.12, 1.17], [0, -.26, 1.165], [0, -.4, 1.1]], .014), '#2a2c3a'],
      [wire([[-.42, -.7, .9], [-.2, -.58, 1.07], [0, -.4, 1.1], [.2, -.58, 1.07], [.42, -.7, .9]], .014, 6, 28), '#2a2c3a'],
      [orb(0, -.72, .82, .15, .05, .2, [.3, 0, 0], 16), '#e4687f', { gloss:.35 }]];
    for (const x of [-.33, .33]) face.push([orb(x, .15, .62, .15, .15, .14, [0, 0, 0], 20), '#f2ead9', { gloss:.8 }],
      [orb(x * .985, .145, .7, .097, .1, .075, [0, 0, 0], 20), '#c07a2c', { gloss:1 }], [orb(x * .985, .145, .735, .058, .062, .05, [0, 0, 0], 16), INK, { gloss:1 }],
      [orb(x + .034, .185, .775, .022, .022, .012, [0, 0, 0], 8), '#ffffff']);
    const collar = new THREE.TorusGeometry(.74, .085, 14, 56).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, 1.33, .6),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(1.05, 0, 0)), new THREE.Vector3(1.04, 1, 1.6)));
    const L = [[b.build({ cell:.075, box:[-1.7, -.12, -2.85, 1.75, 2.4, 2.7], floor:0, shade:.95 })], [collar, '#d8293f', { gloss:.25 }],
      [orb(0, .84, 1.4, .13, .15, .045, [-.35, 0, 0], 20), '#ffcb45', { gloss:.7 }], [orb(0, .84, 1.44, .06, .07, .02, [-.35, 0, 0], 12), '#d99a1c', { gloss:.4 }]];
    return { body:join(L), head:join(face), lid:join([[new THREE.SphereGeometry(.19, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), TIA.dark]]) };
  });
  const g = new THREE.Group(), mat = matte(), top = new THREE.Group(), side = matte({ side:THREE.DoubleSide });
  top.add(new THREE.Mesh(head, mat));
  // Oogleden: hoe meer puppy's, hoe wijder haar ogen gaan.
  const lids = [-.33, .33].map(x => {
    const m = new THREE.Mesh(lid, side);
    m.position.set(x, .15, .62);
    m.rotation.x = .75;
    top.add(m);
    return m;
  });
  top.position.set(0, 1.86, .95);
  g.add(new THREE.Mesh(body, mat), top);
  return { group:g, head:top, lids };
}

/* ---------- olifant ----------
   Eén huid over een geraamte, zodat knieën, oren en slurf soepel buigen. Ongeveer 1,75 hoog. */
const JOINTS = [ // naam, ouder, plek
  ['body', null, 0, .98, -.1], ['fl', 0, -.27, .82, .3], ['fr', 0, .27, .82, .3], ['bl', 0, -.27, .82, -.5], ['br', 0, .27, .82, -.5],
  ['fl2', 1, -.27, .42, .32], ['fr2', 2, .27, .42, .32], ['bl2', 3, -.27, .42, -.48], ['br2', 4, .27, .42, -.48],
  ['head', 0, 0, 1.3, .42], ['earL', 9, -.27, 1.42, .5], ['earR', 9, .27, 1.42, .5],
  ['t0', 9, 0, 1.2, .86], ['t1', 12, 0, 1.0, .99], ['t2', 13, 0, .8, 1.05], ['t3', 14, 0, .6, 1.08], ['t4', 15, 0, .42, 1.13], ['tail', 0, 0, 1.12, -.8],
];
export const elephant = slow(function* () {
  const G = '#8f9cb8', D = '#77849f', c = new Clay(G, .14);
  c.ball([0, 1.02, -.16], [.5, .5, .68]).ball([0, 1.1, .16], [.42, .43, .4]).ball([0, .96, -.56], [.4, .43, .34]);
  for (const [z, a, b] of [[.3, 1, 5], [-.5, 3, 7]]) {
    c.limb([.27, .85, z], [.275, .45, z + .02], .2, .15, { both:true, bone:[a + 1, a], k:.09 })
      .limb([.275, .45, z + .02], [.275, .12, z], .148, .15, { both:true, bone:[b + 1, b], k:.05 })
      .slab([.275, .06, z + .015], [.34, .13, .35], .06, { both:true, bone:[b + 1, b], k:.05 });
  }
  c.ball([0, 1.42, .5], [.33, .35, .34], { bone:9, k:.12 }).ball([.12, 1.62, .47], [.17, .14, .19], { bone:9, both:true, k:.09 })
    .ball([0, 1.27, .72], [.21, .22, .2], { bone:9, k:.12 }).ball([.17, 1.22, .62], [.13, .16, .15], { bone:9, both:true, k:.09 });
  c.tube([[0, 1.27, .8], [0, 1.0, .985], [0, .8, 1.05], [0, .6, 1.08], [0, .42, 1.13], [0, .29, 1.23]], [.155, .125, .1, .082, .067, .058], { bones:[12, 13, 14, 15, 16], k:.05 });
  // oren: dunne schelpen die naar achteren staan
  c.ball([.52, 1.36, .4], [.31, .36, .062], { both:true, bone:[11, 10], rot:[0, .45, -.12], k:.05 })
    .ball([.5, 1.12, .41], [.19, .23, .056], { both:true, bone:[11, 10], rot:[0, .45, .2], k:.05 });
  c.tube([[0, 1.14, -.78], [0, .92, -.9], [0, .66, -.92]], [.05, .032, .022], { bone:17, k:.05, c:D }).ball([0, .6, -.92], [.04, .085, .04], { bone:17, k:.03, c:'#3d4356' });
  // rimpels: ringen over de slurf en plooien bij de knieën
  c.rough((x, y, z) => {
    if (z > .85 && Math.abs(x) < .2) return Math.sin((y * 1.1 - z * .5) * 78) * .0045;
    if (y < .62) return Math.sin(y * 62 + noise(x * 9, y * 3, z * 9) * 4) * .004;
    return Math.abs(x) > .42 && z > .2 ? 0 : (noise(x * 9, y * 14, z * 9) - .5) * .012;
  });
  c.paint([.56, 1.32, .53], [.24, .3, .12], '#e0a7ad', { both:true, soft:.5, power:.75 }).paint([0, .95, 1.1], [.2, .6, .12], D, { soft:.8, power:.35 })
    .paint([.275, .02, .47], [.17, .07, .1], '#dfe0dc', { both:true, soft:.4, power:.0 });
  const L = [[yield* c.sculpt({ cell:.036, box:[-1, -.05, -1.1, 1, 1.9, 1.45], floor:0, shade:.8, soft:.05 })]];
  for (const [z, b] of [[.3, 5], [-.5, 7]]) for (const s of [-1, 1]) for (const a of [-.62, 0, .62]) {
    L.push([orb(s * .275 + Math.sin(a) * .16, .045, z + .015 + Math.cos(a) * .168, .05, .042, .026, [0, a, 0], 10), '#e8e3d4', { bone:s < 0 ? b : b + 1, gloss:.2 }]);
  }
  const tusk = wire([[.125, 1.14, .8], [.16, 1.0, .93], [.17, .94, 1.08], [.155, .95, 1.2]], .036, 10, 16);
  const line = new THREE.CatmullRomCurve3([[.125, 1.14, .8], [.16, 1.0, .93], [.17, .94, 1.08], [.155, .95, 1.2]].map(p => new THREE.Vector3(...p))), P = tusk.attributes.position; // naar de punt toe smaller
  for (let i = 0; i < P.count; i++) {
    const t = Math.floor(i / 11) / 16, m = line.getPointAt(t), k = 1 - t * .86;
    P.setXYZ(i, m.x + (P.getX(i) - m.x) * k, m.y + (P.getY(i) - m.y) * k, m.z + (P.getZ(i) - m.z) * k);
  }
  L.push([tusk, '#fbf1da', { bone:9, gloss:.35 }], [mirror(tusk), '#fbf1da', { bone:9, gloss:.35 }]);
  for (const x of [-.235, .235]) L.push(...eye(x, 1.43, .735, .043, { bone:9, brown:[.2, .09, .03] }));
  yield;
  return join(L);
});
export function makeElephant() {
  const geo = elephant();
  const bones = JOINTS.map(([name, up, x, y, z]) => { const b = new THREE.Bone(); b.name = name; const p = up === null ? [0, 0, 0] : JOINTS[up].slice(2); b.position.set(x - p[0], y - p[1], z - p[2]); return b; });
  JOINTS.forEach(([, up], i) => { if (up !== null) bones[up].add(bones[i]); });
  const g = new THREE.Group(), m = new THREE.SkinnedMesh(geo, matte());
  m.frustumCulled = false;
  m.add(bones[0]);
  m.bind(new THREE.Skeleton(bones));
  g.add(m);
  const home = bones[0].position.y;
  // t = stappen, up = slurf omhoog (0..1)
  const pose = (t, walk = 1, up = 0, now = 0) => {
    for (let i = 0; i < 4; i++) {
      const s = t * Math.PI + (i === 0 || i === 3 ? 0 : Math.PI), swing = Math.sin(s) * walk, lift = Math.max(0, Math.cos(s)) * walk;
      bones[1 + i].rotation.x = -swing * .42;
      bones[5 + i].rotation.x = lift * (i < 2 ? .75 : .6);
    }
    bones[0].position.y = home + Math.abs(Math.sin(t * Math.PI)) * .03 * walk;
    bones[0].rotation.z = Math.sin(t * Math.PI) * .025 * walk;
    bones[9].rotation.set(-up * .3 + Math.sin(t * Math.PI * 2) * .05 * walk, Math.sin(now * .7) * .08 * (1 - walk), Math.sin(t * Math.PI) * .04 * walk);
    const flap = .1 + (Math.sin(now * 1.9) * .5 + .5) * .32 + up * .35;
    bones[10].rotation.y = flap; bones[11].rotation.y = -flap;
    for (let i = 0; i < 5; i++) {
      bones[12 + i].rotation.x = (i ? -.1 - up * .5 : -up * .75) + Math.sin(now * 1.3 - i * .7) * .07;
      bones[12 + i].rotation.z = Math.sin(now * 1.1 - i * .6) * .1 * (1 - up);
    }
    bones[17].rotation.z = Math.sin(now * 2.6) * .3;
  };
  pose(0, 0);
  return { g, pose };
}

/* ---------- mens ----------
   Hoogte 1. Houding in punten: schouder, elleboog en hand per arm. Een verzonnen figuur zonder gelijkenis. */
const POSES = {
  wave: { r:[[.2, .885, .015], [.262, .985, .05]], l:[[-.165, .62, -.01], [-.15, .5, .035]], turn:0 },
  throw: { r:[[.215, .86, -.03], [.2, .99, .06]], l:[[-.19, .66, .075], [-.16, .72, .2]], step:.05 },
  stand: { r:[[.165, .62, -.01], [.15, .5, .035]], l:[[-.165, .62, -.01], [-.15, .5, .035]] },
  prone: { r:[[.15, .9, .03], [.1, 1.0, .06]], l:[[-.15, .9, .03], [-.1, 1.0, .06]] },
};
export const person = (kind = 'wave', look = {}) => once('person' + kind + JSON.stringify(look), () => {
  const p = POSES[kind], o = { coat:'#f5a623', shirt:'#fff4dc', legs:'#2c3763', shoe:'#7b3f28', skin:'#c98a62', hair:'#3b2620', ...look }, step = p.step || 0;
  const c = new Clay(o.coat, .03);
  // broek en schoenen
  c.limb([.043, .47, 0], [.05, .27, .012 + step], .052, .041, { both:false, c:o.legs, edge:.008 }).limb([.05, .27, .012 + step], [.052, .06, step], .041, .034, { c:o.legs, edge:.008 })
    .limb([-.043, .47, 0], [-.05, .27, .012 - step], .052, .041, { c:o.legs, edge:.008 }).limb([-.05, .27, .012 - step], [-.052, .06, -step * 1.4], .041, .034, { c:o.legs, edge:.008 })
    .ball([.053, .026, .028 + step], [.036, .027, .066], { c:o.shoe, k:.012, edge:.006 }).ball([-.053, .026, .028 - step * 1.4], [.036, .027, .066], { c:o.shoe, k:.012, edge:.006 });
  // jas
  c.ball([0, .5, 0], [.098, .062, .07], { edge:.008 }).ball([0, .6, 0], [.1, .11, .072]).ball([0, .71, -.002], [.118, .085, .074])
    .limb([-.085, .765, 0], [.085, .765, 0], .046, .046, { k:.04 }).limb([0, .77, 0], [0, .815, .004], .05, .042, { k:.02 });
  for (const [s, [e, h]] of [[1, p.r], [-1, p.l]]) {
    c.limb([s * .112, .765, 0], e, .042, .034, { k:.022 }).limb(e, h, .034, .028, { k:.014 });
    const d = new THREE.Vector3(h[0] - e[0], h[1] - e[1], h[2] - e[2]).normalize(), q = i => [h[0] + d.x * i, h[1] + d.y * i, h[2] + d.z * i];
    const flat = kind === 'wave' && s > 0, thumb = q(.034);
    c.limb(q(-.004), q(.006), .031, .031, { k:.004, edge:.004 }).limb(q(.012), q(.036), .02, .023, { c:o.skin, k:.008, edge:.005 })
      .ball([thumb[0] - s * .024, thumb[1] + .004, thumb[2] + .004], [.0095, .017, .0105], { c:o.skin, k:.009, edge:.005, rot:[0, 0, s * .5] });
    if (flat) for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .17, b = q(.052); c.limb([b[0] + (i - 1.5) * .0125, b[1], b[2]], [b[0] + (i - 1.5) * .0125 + (d.x + a) * .034, b[1] + d.y * .034, b[2]], .0075, .0065, { c:o.skin, k:.004, edge:.004 }); }
    else c.ball(q(.056), [.021, .02, .022], { c:o.skin, k:.01, edge:.005 });
  }
  // hoofd
  c.limb([0, .81, .0], [0, .85, .006], .03, .03, { c:o.skin, k:.012, edge:.005 })
    .ball([0, .915, .008], [.062, .072, .066], { c:o.skin, k:.012, edge:.005 }).ball([0, .885, .026], [.046, .04, .048], { c:o.skin, k:.02, edge:.006 })
    .ball([0, .908, .076], [.0105, .013, .013], { c:o.skin, k:.01 }).ball([.062, .908, .004], [.01, .019, .014], { both:true, c:o.skin, k:.008 });
  if (o.cap) c.ball([0, .95, .0], [.07, .043, .072], { c:o.cap, k:.006, edge:.004 }).ball([0, .945, .062], [.048, .008, .04], { c:o.cap, k:.008, edge:.004 });
  else c.ball([0, .944, -.012], [.069, .056, .067], { c:o.hair, k:.008, edge:.004 }).ball([0, .915, -.034], [.064, .056, .046], { c:o.hair, k:.02, edge:.005 }).ball([.018, .972, .036], [.05, .02, .034], { c:o.hair, k:.016, edge:.005, rot:[.3, 0, -.2] });
  const L = [[c.build({ cell:.0125, box:[-.34, -.012, -.17, .34, 1.09, .31], floor:0, shade:.8 })]];
  for (const x of [-.0235, .0235]) L.push([orb(x, .919, .0715, .0068, .0085, .004, [0, 0, 0], 10), '#231820', { gloss:.8 }], [wire([[x - .011, .937, .0715], [x, .9405, .074], [x + .011, .937, .0715]], .0022, 5, 6), o.cap ? '#4a3226' : o.hair]);
  L.push([wire([[-.017, .884, .073], [0, .879, .077], [.017, .884, .073]], .0021, 5, 8), '#8a4a3c']);
  // rits, zakken en kraag
  L.push([wire([[0, .8, .042], [0, .74, .073], [0, .62, .0725], [0, .47, .069]], .0028, 5, 16), '#8d5a10']);
  for (const x of [-.058, .058]) L.push([wire([[x - .024, .575, .058], [x + .022, .56, .062]], .0026, 5, 4), '#a86a12']);
  // gebreide boord onderaan de jas, met een rechte rand over de broek
  const band = place(new THREE.TorusGeometry(.094, .0125, 10, 40), 0, .468, 0, 1, .74, 1.9, [Math.PI / 2, 0, 0]);
  L.push([band, new THREE.Color(o.coat).multiplyScalar(.78).toArray()]);
  const collar = new THREE.TorusGeometry(.0395, .0085, 10, 28).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0, .815, .005), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - .12, 0, 0)), new THREE.Vector3(1, 1, 1.9)));
  L.push([collar, new THREE.Color(o.coat).multiplyScalar(.78).toArray()]);
  return join(L);
});
