// Een grote Vlaamse reus die languit op een eenpersoonsbed ligt, met zijn kop op het kussen.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, loft } from '../craft.js';
import { matte, blot } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';

const COAT = '#b57a4a', DEEP = '#7d4b2c', PALE = '#f6e2c4', PINK = '#e79a8b';
const BED = 206, TOP = 54; // lengte van het bed en hoogte van het matras
let model;

// Vachtplukken liggen in de lengte, van kop naar staart. Buik en poten blijven gladder.
const tufts = (x, y, z) => {
  const calm = smooth(.05, .2, y);
  return calm * ((noise(x * 13, y * 13 + z * 2, z * 4.5) - .5) * .03 + (noise(x * 31, y * 31 + z * 5, z * 10) - .5) * .014);
};

/* Languit op zijn buik: neus naar +z, staart naar -z, vloer op y = 0. */
function sculpt() {
  const b = new Clay(COAT, .1);
  b.ball([0, .355, -.76], [.355, .355, .43])
    .ball([0, .29, -.26], [.285, .285, .5])
    .ball([0, .3, .24], [.275, .3, .42])
    .ball([0, .28, .5], [.235, .25, .25])
    .ball([.255, .25, -.7], [.19, .25, .34], { both:true, rot:[.12, .08, -.12], k:.035 })
    .limb([.33, .07, -.62], [.37, .062, -1.06], .075, .068, { both:true, k:.05 })
    .ball([.375, .06, -1.1], [.082, .058, .15], { both:true, k:.05, c:PALE, edge:.12 })
    .ball([.17, .2, .5], [.13, .18, .2], { both:true, k:.07 })
    .limb([.17, .1, .56], [.175, .07, .86], .085, .068, { both:true, k:.05 })
    .ball([.178, .062, .92], [.078, .06, .13], { both:true, k:.04, c:PALE, edge:.1 })
    .ball([0, .43, -1.17], [.13, .14, .115], { k:.05, c:PALE, edge:.05 })
    .limb([0, .36, .4], [0, .47, .72], .25, .19, { k:.12 })
    .ball([0, .3, .68], [.2, .2, .17], { k:.1 })
    .paint([0, .05, -.1], [.36, .17, 1.1], PALE, { soft:.6, power:.85 })
    .paint([0, .2, .78], [.2, .16, .2], PALE, { soft:.5, power:.85 })
    .paint([0, .7, -.35], [.24, .2, 1], DEEP, { soft:.9, power:.6 })
    .paint([.4, .22, -.42], [.12, .16, .06], DEEP, { both:true, soft:1, power:.35 })
    .rough(tufts);
  for (const x of [-.026, .026]) b
    .limb([.178 + x, .1, 1.02], [.18 + x * 1.2, .03, 1.07], .008, .008, { both:true, cut:true, k:.018 })
    .limb([.33 + x, .11, -.98], [.375 + x, .12, -1.2], .007, .007, { both:true, cut:true, k:.018 });
  const body = b.build({ cell:.033, box:[-.6, -.06, -1.36, .6, .82, 1.16], floor:0, shade:.8 });

  // Kop: het draaipunt ligt in de nek.
  const h = new Clay(COAT, .06);
  h.ball([0, .07, .08], [.215, .22, .245])
    .ball([0, -.03, -.08], [.2, .2, .2], { k:.1 })
    .ball([0, .1, .22], [.155, .145, .18])
    .ball([0, -.02, .32], [.125, .12, .14])
    .ball([.105, -.055, .19], [.14, .14, .165], { both:true })
    .ball([.052, -.045, .41], [.075, .064, .064], { both:true, k:.03, c:PALE, edge:.035 })
    .ball([0, -.112, .37], [.066, .044, .066], { k:.03, c:PALE, edge:.03 })
    .ball([.09, .215, -.01], [.078, .09, .08], { both:true, k:.05 })
    .ball([.165, .092, .215], [.052, .078, .08], { both:true, k:.04 })
    .paint([0, -.17, .22], [.18, .1, .26], PALE, { soft:.5, power:.9 })
    .paint([.19, .085, .235], [.07, .094, .098], PALE, { both:true, soft:.35, power:.85 })
    .paint([0, .12, .39], [.045, .1, .12], PALE, { soft:.8, power:.4 })
    .rough((x, y, z) => tufts(x, y + 1, z) * .45 * smooth(.42, .25, z));
  const parts = [[h.build({ cell:.0185, box:[-.3, -.29, -.33, .3, .36, .53], shade:.75 })],
    [orb(0, .014, .468, .036, .024, .022, [-.2, 0, 0], 16), '#c9746f', { gloss:.55 }],
    [wire([[0, -.004, .478], [0, -.04, .478], [0, -.062, .468]], .0038), '#7a3f36'],
    [wire([[-.062, -.085, .445], [-.026, -.078, .468], [0, -.062, .468], [.026, -.078, .468], [.062, -.085, .445]], .0038, 6, 24), '#7a3f36']];
  for (const s of [-1, 1]) {
    parts.push([orb(s * .186, .088, .24, .038, .062, .062, [0, -s * .3, 0], 24), '#43210f', { gloss:1 }],
      [orb(s * .197, .088, .244, .032, .046, .046, [0, -s * .3, 0], 20), [.01, .007, .009], { gloss:1 }],
      [orb(s * .222, .112, .264, .01, .016, .016, [0, 0, 0], 10), [4, 4, 4]],
      [orb(s * .226, .07, .236, .005, .007, .007, [0, 0, 0], 8), [2, 2, 2]]);
    for (let i = 0; i < 4; i++) parts.push([wire([[s * .075, -.04 - i * .013, .44], [s * .2, -.035 - i * .025, .46], [s * .35, -.06 - i * .05, .42 - i * .012]], .0022, 4, 10), '#fff4df']);
  }

  // Lange lepeloren: een holle schelp, roze van binnen, die naar de punt toe smaller wordt.
  const rings = Array.from({ length:19 }, (_, i) => {
    const t = i / 18, w = .014 + .112 * Math.sin(Math.PI * Math.min(1, .2 + t * .81)) ** .62, open = 1.3 - .3 * t;
    const arc = (r, lift) => Array.from({ length:11 }, (_, k) => {
      const a = (k / 10 * 2 - 1) * open;
      return [Math.sin(a) * w * r, t * .68, -(Math.cos(a) - .35) * w * .8 * r + lift - .13 * t * t];
    });
    return [...arc(.8, .014), ...arc(1, 0).reverse()];
  });
  const rgb = c => new THREE.Color(c).toArray(), coat = rgb(COAT), pink = rgb(PINK), deep = rgb(DEEP);
  const ear = loft(rings, { color:(x, y, z, nx, ny, nz) => {
    const inside = smooth(.05, .45, nz), tip = smooth(.5, .66, y) * .7;
    return coat.map((c, i) => (c + (deep[i] - c) * tip) * (1 - inside) + pink[i] * (1 - .25 * tip) * inside);
  } });
  return { body:join([[body]]), head:join(parts), ear:join([[ear]]) };
}

// Fijne haartjes per beeldpunt, en een lijf dat over de rand van het bed naar de vloer zakt.
function furry(hang, fine = 1) {
  const m = matte({ roughness:.88 }, hang && {
    key:'hang', uniforms:{ uHang:hang }, head:'uniform vec3 uHang;\n',
    normal:`float hk = clamp((-position.z - uHang.y) / uHang.z, 0., 1.);
      objectNormal.z -= objectNormal.y * uHang.x * 6. * hk * (1. - hk) / uHang.z; objectNormal = normalize(objectNormal);`,
    body:'transformed.y -= uHang.x * hk * hk * (3. - 2. * hk);',
  });
  const base = m.onBeforeCompile;
  m.onBeforeCompile = sh => {
    base(sh);
    sh.vertexShader = 'varying vec3 vFur;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvFur = position;');
    sh.fragmentShader = `varying vec3 vFur;
      float fh(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float fn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(mix(fh(i), fh(i + vec3(1,0,0)), f.x), mix(fh(i + vec3(0,1,0)), fh(i + vec3(1,1,0)), f.x), f.y),
          mix(mix(fh(i + vec3(0,0,1)), fh(i + vec3(1,0,1)), f.x), mix(fh(i + vec3(0,1,1)), fh(i + vec3(1,1,1)), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec3 hair = vFur * vec3(62., 62., 13.) * ${fine.toFixed(1)};
        float seen = clamp(1.4 - length(fwidth(hair)) * .9, 0., 1.);
        diffuseColor.rgb *= 1. + seen * ((fn(hair + fn(hair * .23) * 3.) - .5) * .5 + (fn(hair * 2.1) - .5) * .22) * step(vGloss, .1);`);
  };
  m.customProgramCacheKey = () => 'fur' + (hang ? 'hang' : '') + fine;
  return m;
}

export function longRabbit(root, kit) {
  model ??= sculpt();
  const hang = { value:new THREE.Vector3(0, 10, 1) }, coat = furry(hang), face = furry(null, 1.6), plain = matte();
  const all = kit.group(root), bunny = kit.group(all);
  kit.mesh(bunny, model.body, coat);
  const head = kit.group(bunny, 0, .48, .76);
  kit.mesh(head, model.head, face);
  const ears = [-1, 1].map(s => {
    const ear = kit.group(head, s * .085, .22, -.01);
    kit.mesh(ear, model.ear, plain);
    return ear;
  });
  function pose(t) {
    head.rotation.set(.06 + .02 * Math.sin(t * .9), .62 + .07 * Math.sin(t * .47), -.03 + .03 * Math.sin(t * .61), 'YXZ');
    head.position.y = .48 + .006 * Math.sin(t * 2.2);
    const flick = Math.max(0, Math.sin(t * .8)) ** 24 * Math.sin(t * 22) * .12;
    ears[0].rotation.set(-.5 + .03 * Math.sin(t * 1.1), -.1, .34 + .02 * Math.sin(t * .7), 'YXZ');
    ears[1].rotation.set(-.98 + .04 * Math.sin(t * .9 + 1) + flick, .75, -.5, 'YXZ');
    bunny.scale.y = bunny.scale.x * (1 + .014 * Math.sin(t * 2.2));
  }
  pose(0);
  bunny.updateMatrixWorld(true);
  const size = new THREE.Box3().setFromObject(bunny, true), long = size.max.z - size.min.z;
  return { all, bunny, pose, hang:hang.value, long, nose:size.max.z, high:size.max.y, half:.46 };
}

const bed = () => bake((g, { box, rod, ball }) => {
  const wood = '#d98f45', dark = '#a9632b', sheet = '#fff8ea', quilt = '#ee6250', stripe = '#ffc866';
  // Hoofdbord met ronde spijlen, zijplanken en poten.
  for (const z of [-50, 50]) {
    rod(g, wood, [3, 0, z], [3, 100, z], 4.2);
    ball(g, dark, 3, 104, z, 6);
    rod(g, wood, [BED - 5, 0, z * .92], [BED - 5, 26, z * .92], 4.4);
  }
  box(g, wood, 3, 91, 0, 5.5, 13, 98, 2.5);
  box(g, wood, 3, 58, 0, 5, 9, 98, 2);
  for (let i = 0; i < 7; i++) rod(g, dark, [3, 58, -39 + i * 13], [3, 88, -39 + i * 13], 2);
  for (const z of [-48, 48]) box(g, wood, BED / 2 + 1, 27, z, BED - 4, 14, 5, 2);
  box(g, wood, BED - 3, 27, 0, 5, 14, 98, 2);
  // Matras, laken en een sprei die aan de zijkant omlaag hangt.
  box(g, '#e8efff', BED / 2 + 3, 41, 0, BED - 10, 22, 95, 8);
  box(g, sheet, 56, 46, 0, 98, 15, 98, 6.5);
  box(g, '#c94a3b', BED / 2 + 45, 42, 0, BED - 98, 21, 103, 4);
  box(g, sheet, 76, 43.5, 0, 15, 23, 106, 5);
  for (let i = 0; i < 10; i++) box(g, i % 2 ? stripe : quilt, (i % 2 ? 105 : 91.5) + (i >> 1) * 24.6, 42.8, 0, i % 2 ? 9 : 19, 23, 105, 2.6);
});

const pillow = () => {
  const c = new Clay('#ffffff', 4);
  c.slab([0, 7, 0], [40, 11, 64], 5.4).ball([0, 8, 0], [17, 8.6, 28], { k:6 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) c.ball([x * 18.5, 6, z * 30.5], [4, 3, 4], { k:4 });
  return join([[c.build({ cell:1.7, box:[-25, -1, -38, 25, 19, 38], floor:0, shade:.6 })]]);
};

export function rabbit(root, kit) {
  const rab = longRabbit(root, kit), view = { width:8.4, height:7, dir:[2.6, 3.9, 10], look:[0, 0, 0], halo:'#96f4d0' };
  const { all, bunny } = rab, frame = framing(all, view.dir, 7.9, 6.3), walk = follow();
  bunny.rotation.y = -Math.PI / 2; // neus naar het hoofdeind
  const room = kit.group(all), skin = matte();
  kit.mesh(room, bed(), skin);
  const cushion = kit.mesh(room, pillow(), skin, 31, TOP - 1, 0);
  // Rond kleed onder het bed.
  for (const [r, y, color] of [[1, -2, '#f6dfb2'], [.945, -1.7, '#2b4a9b'], [.7, -1.4, '#f6dfb2'], [.665, -1.1, '#3f63bd']]) {
    kit.disc(room, color, BED / 2, y, 8, 1, 1.6, 1, 72).scale.set(BED * .6 * r, 1, 84 * r);
  }
  blot(room, 116, 64, '#0a1a45', .55, .2).position.x = BED / 2;
  const under = blot(all, 1, 1, '#4a2a2e', .42, .2);
  let now = 0;
  return {
    ...view,
    set(n) { walk.set(n); room.visible = Boolean(n); },
    update(t, dt) {
      now = walk.step(dt);
      const n = now || 100, s = n / rab.long, deep = n * rab.half / rab.long * 2;
      // Zijn neus ligt op het kussen. Wat niet op het bed past, steekt voorbij het voeteneind uit en zakt naar de vloer.
      const nose = now ? 14 + 44 * (1 - smooth(45, 135, n)) : 0, ground = now ? TOP : 0;
      const z = now ? Math.min(12 * (1 - smooth(20, 130, n)), 52 - deep / 2) : 0, end = nose + n;
      bunny.scale.setScalar(s);
      rab.pose(t);
      bunny.position.set(nose + rab.nose * s, ground, z);
      const drop = now ? TOP * smooth(BED, BED * 1.45, end) : 0;
      rab.hang.set(drop / s, (BED - 12 - bunny.position.x) / s, 95 / s);
      if (drop) under.position.set((BED + end) / 2, .3, z), under.scale.set(Math.max(1, (end - BED) * .62), 1, deep * .62);
      else under.position.set(nose + n * .53, ground + .35, z + deep * .04), under.scale.set(n * .56, 1, deep * .66);
      cushion.scale.y = 1 - .45 * smooth(60, 260, n);
      const own = [nose, end, now ? Math.min(ground, TOP - drop) : 0, ground + rab.high * s, z - deep / 2, z + deep / 2];
      frame(now ? [own, [-6, BED + 4, 0, 108, -56, 56]] : [own], now && [[nose - n * 1.2, end + n * 1.2, ground - n * .3, ground + n, -n / 2, n / 2], .95 * (1 - smooth(6, 45, n)), 2.3]);
    },
  };
}
