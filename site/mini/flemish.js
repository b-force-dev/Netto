/* Een Vlaamse reus die languit ligt, met de achterpoten opzij. Neus naar +z, vloer op y = 0, de kijker staat aan de kant van +x.
   grow(k): 0 = pasgeboren (grote kop, korte oren, rond lijf), 1 = volwassen. De lengte van neus tot staart is altijd 1. */
import * as THREE from 'three';
import { Clay, join, orb, wire, mirror, noise } from '../clay.js';
import { loft } from '../craft.js';
import { matte } from '../studio.js';
import { smooth } from './diorama.js';

const COAT = '#b98f63', DEEP = '#7a5638', PALE = '#f3dfc2', SKIN = '#d98f80';
const NECK = [0, .7, .86], mix = (a, b, k) => a + (b - a) * k;
let model;

function sculpt() {
  // Zachte plooien waar de vacht over het lijf valt. De haren zelf komen uit de lagen hieronder.
  const folds = (x, y, z) => smooth(.06, .3, y) * ((noise(x * 5, y * 5, z * 3.2) - .5) * .026 + (noise(x * 13, y * 13, z * 6) - .5) * .006);
  const b = new Clay(COAT, .12);
  b.ball([-.03, .48, -.96], [.45, .48, .5])
    .ball([0, .455, -.44], [.385, .45, .6])
    .ball([0, .41, .12], [.34, .41, .52])
    .ball([0, .41, .52], [.3, .39, .34])
    // De heup aan de kijkerkant, met de twee lange voeten die eronderuit steken.
    .ball([.31, .37, -.84], [.21, .37, .44], { rot:[.2, -.12, -.1], k:.028 })
    .ball([-.3, .27, -.8], [.17, .27, .4], { k:.08 })
    .limb([.4, .1, -.98], [.6, .085, -1.36], .095, .08, { k:.06, c:'#c79a68' })
    .ball([.66, .078, -1.47], [.085, .072, .17], { rot:[0, -.5, 0], k:.05, c:PALE, edge:.1 })
    .limb([.45, .1, -.72], [.72, .085, -1.0], .09, .078, { k:.05, c:'#c79a68' })
    .ball([.8, .078, -1.09], [.083, .07, .165], { rot:[0, -.68, 0], k:.05, c:PALE, edge:.1 })
    .ball([.2, .24, .46], [.14, .2, .23], { both:true, k:.07 })
    .limb([.2, .1, .5], [.17, .078, 1.02], .095, .075, { both:true, k:.05 })
    .ball([.168, .07, 1.1], [.084, .066, .135], { both:true, k:.04, c:PALE, edge:.1 })
    .ball([.12, .47, -1.5], [.15, .18, .15], { k:.04, c:'#fff3e0', edge:.05 })
    .limb([0, .5, .46], [0, .7, .83], .3, .22, { k:.14 })
    .ball([0, .4, .8], [.245, .23, .21], { k:.1, c:'#d8b78c', edge:.12 }) // de wam onder de kin
    .paint([0, .05, -.1], [.42, .15, 1.3], PALE, { soft:.6, power:.85 })
    .paint([0, .36, .95], [.26, .3, .2], PALE, { soft:.6, power:.85 })
    .paint([0, .92, -.4], [.26, .24, 1.15], DEEP, { soft:.9, power:.55 })
    .paint([.44, .34, -.4], [.16, .3, .09], DEEP, { soft:1, power:.6 })
    .paint([.1, .67, -1.48], [.13, .08, .15], DEEP, { soft:.6, power:.75 })
    .rough(folds);
  const toe = (x, z, a) => { for (const q of [-.03, .012, .052]) {
    const c = Math.cos(a), s = Math.sin(a), at = (u, w) => [x + c * u + s * w, 0, z - s * u + c * w], p = at(q, .06), r = at(q * 1.25, .15);
    b.limb([p[0], .13, p[2]], [r[0], .05, r[2]], .009, .009, { cut:true, k:.02 });
  } };
  toe(.168, 1.1, 0); toe(-.168, 1.1, 0); toe(.66, -1.47, Math.PI - .5); toe(.8, -1.09, Math.PI - .68);
  const body = b.build({ cell:.045, box:[-.62, -.06, -1.76, 1.02, 1.1, 1.32], floor:0, shade:.85 });

  // De kop: nek in de oorsprong, neus naar +z. Bolle neusrug, brede wangen, gespleten lip.
  const h = new Clay(COAT, .07);
  h.ball([0, .1, .04], [.19, .2, .22])
    .ball([0, -.06, -.1], [.2, .21, .2], { k:.1 })
    .ball([0, .085, .22], [.142, .155, .22])
    .ball([0, -.005, .38], [.112, .118, .135])
    .ball([.1, -.055, .13], [.125, .145, .185], { both:true })
    .ball([.047, -.035, .462], [.068, .06, .062], { both:true, k:.03, c:'#ead0ab', edge:.05 })
    .ball([0, -.108, .42], [.058, .042, .065], { k:.03, c:PALE, edge:.03 })
    .ball([.128, .148, .2], [.045, .034, .085], { both:true, k:.045 })
    .ball([.128, .022, .215], [.045, .03, .08], { both:true, k:.045 })
    .ball([.08, .25, -.05], [.068, .09, .075], { both:true, k:.06 })
    .ball([.152, .087, .208], [.03, .05, .056], { both:true, cut:true, k:.02 })
    .paint([0, -.17, .22], [.17, .1, .3], PALE, { soft:.5, power:.9 })
    .paint([.17, .085, .208], [.06, .082, .092], PALE, { both:true, soft:.4, power:.8 })
    .paint([0, .27, .1], [.09, .1, .26], DEEP, { soft:.9, power:.45 })
    .paint([0, .02, .53], [.06, .06, .05], '#8d5a3c', { soft:.8, power:.35 });
  const head = h.build({ cell:.021, box:[-.3, -.31, -.33, .3, .37, .56], shade:.75 });
  const line = '#5e3329', parts = [
    [orb(0, .026, .519, .034, .021, .02, [-.35, 0, 0], 18), '#c47a6e', { gloss:.55 }],
    [orb(.017, .019, .531, .0085, .0045, .006, [-.3, .3, -.5], 10), '#4c211d'], [orb(-.017, .019, .531, .0085, .0045, .006, [-.3, -.3, .5], 10), '#4c211d'],
    [wire([[0, .012, .535], [0, -.02, .53], [0, -.052, .514]], .0036), line],
    [wire([[-.058, -.078, .486], [-.026, -.07, .509], [0, -.053, .514], [.026, -.07, .509], [.058, -.078, .486]], .0034, 6, 24), line]];
  // Donkere ooglijntjes, en snorharen die uit de wangkussens komen.
  for (const s of [-1, 1]) {
    parts.push([new THREE.TorusGeometry(.05, .0085, 8, 36).scale(1, .93, 1).rotateY(s * 1.18).translate(s * .158, .087, .212), '#3a1f16', { gloss:.35 }]);
    for (let i = 0; i < 7; i++) {
      const y = -.012 - (i % 4) * .017, z = .475 - (i >> 2) * .02, l = .22 + .1 * noise(i * 3.1, s, 2), up = (i % 4 - 1.2) * -.05;
      parts.push([wire([[s * .085, y, z], [s * (.085 + l * .5), y + up * .5 + .02, z + .015], [s * (.085 + l), y + up - .03, z - .05]], .0015, 4, 10), '#fff6e6', { gloss:.3 }]);
    }
    for (let i = 0; i < 2; i++) parts.push([wire([[s * .125, .165, .215], [s * (.18 + i * .03), .235, .23], [s * (.23 + i * .06), .27, .2 - i * .03]], .0013, 4, 8), '#fff6e6']);
  }

  // Een oor is een diepe lepel: smal onderaan, breed in het midden, ronde punt.
  const rings = Array.from({ length:27 }, (_, i) => {
    const t = i / 26, w = .034 + .098 * Math.sin(Math.PI * Math.min(1, t * .93 + .07) ** .82) ** .75, end = Math.sqrt(Math.max(.0004, 1 - t ** 9)), open = mix(2.35, 1.22, smooth(0, .4, t));
    const arc = (r, lift) => Array.from({ length:15 }, (_, k) => {
      const a = (k / 14 * 2 - 1) * open;
      return [Math.sin(a) * w * r * end, t * .78, -(Math.cos(a) - .3) * w * .86 * r * end + lift - .1 * t * t];
    });
    return [...arc(.86, .008), ...arc(1, 0).reverse()];
  });
  const rgb = c => new THREE.Color(c).toArray(), coat = rgb('#b2875b'), deep = rgb('#614228'), pink = rgb(SKIN), light = rgb('#ecc9a4');
  const ear = loft(rings, { color:(x, y, z, nx, ny, nz) => {
    const inside = smooth(-.1, .3, nz), tip = smooth(.5, .7, y) * .75, edge = smooth(.045, .085, Math.abs(x));
    return coat.map((c, i) => mix(mix(c, deep[i], tip), mix(mix(pink[i], light[i], edge * .7), pink[i] * .62, smooth(.16, 0, y)), inside));
  } });
  const flap = join([[ear]]), n = ear.attributes.normal, bare = flap.attributes.aGloss.array;
  for (let i = 0; i < bare.length; i++) bare[i] = smooth(.05, .4, n.getZ(i)) * .001; // de binnenkant krijgt geen vacht
  const inner = new Float32Array(bare.length);
  for (let i = 0; i < inner.length; i++) inner[i] = smooth(-.05, .3, n.getZ(i));
  flap.setAttribute('inner', new THREE.BufferAttribute(inner, 1));
  return { body:join([[body]]), head:join([[head]]), face:join(parts), ear:flap };
}

const HASH = `float fh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float fn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
let made = 0;
/* Vacht in lagen. Elk haar groeit schuin uit de huid en wordt naar de punt toe dunner. comb = de kant waar het haar heen ligt.
   where: glsl, 0 = kaal. De buitenste laag komt eerst en de huid (laag 0) het laatst: wat bedekt is, hoeft niet getekend te worden. */
function fur(hazy, light, { length, fine, comb, where = '1.', warp = '', layers = 14, ear = false }) {
  const m = hazy(matte({ roughness:.95, alphaToCoverage:true, blending:THREE.CustomBlending, blendSrc:THREE.OneFactor, blendDst:THREE.ZeroFactor, blendSrcAlpha:THREE.ZeroFactor, blendDstAlpha:THREE.OneFactor })), base = m.onBeforeCompile, key = 'reus' + made++, v = l => `vec3(${l.map(x => x.toFixed(3)).join()})`;
  m.onBeforeCompile = sh => {
    base(sh);
    Object.assign(sh.uniforms, light);
    sh.vertexShader = `varying vec3 vFur; varying float vLayer, vFull; uniform float fluff, twitch; ${ear ? 'attribute float inner; varying float vInner;' : ''}\n` + sh.vertexShader
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vLayer=1.-float(gl_InstanceID)/${layers.toFixed(1)};
        vFur=position; vFull=clamp(${where},0.,1.); ${ear ? 'vInner=inner; vFull*=1.-inner;' : ''}
        vec3 lie=${v(comb)}; lie-=objectNormal*dot(lie,objectNormal);
        transformed+=(objectNormal*(.62-.12*vLayer)+lie*vLayer)*vLayer*${length.toFixed(3)}*fluff*vFull;
        ${warp}`);
    sh.fragmentShader = `varying vec3 vFur; varying float vLayer, vFull; uniform float coarse; uniform vec3 behind; ${ear ? 'varying float vInner;' : ''}\n` + HASH + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 q=vFur*${v(fine)}*coarse;
        float strand=fn(q+200.), thin=fn(q*2.3+40.), lock=fn(q*.17+90.), patchy=fn(vFur*7.+5.);
        float hair=strand*.6+thin*.4, tall=.72+.3*lock;
        float cut=vLayer/tall*.62+.12, soft=max(fwidth(hair),.02);
        if (vLayer>.01) { diffuseColor.a=smoothstep(cut-soft,cut+soft,hair)*step(.02,vFull); if (diffuseColor.a<.04) discard; }
        // Onderhaar is donker en warm, daarboven een lichte band, en de punten zijn weer donkerder: zo ziet wildkleur eruit.
        float ring=smoothstep(.1,.62,vLayer)-.55*smoothstep(.68,1.,vLayer)*smoothstep(.42,.6,patchy+.25*thin);
        diffuseColor.rgb*=mix(1.,mix(.58,1.24,ring)*(.8+.4*strand),${ear ? '(1.-vInner)*.75' : 'max(vFull,.0)'});
        diffuseColor.rgb*=.93+.16*patchy;`)
      .replace('#include <emissivemap_fragment>', `vec3 eyeward=normalize(vViewPosition); float side=1.-abs(dot(normal,eyeward));
        totalEmissiveRadiance+=vec3(1.,.72,.42)*diffuseColor.rgb*pow(side,2.2)*(.3+1.*vLayer)*smoothstep(-.45,.5,dot(normal,behind))*2.6;
        ${ear ? `float vein=fn(vFur*vec3(46.,9.,20.)); totalEmissiveRadiance+=vec3(.85,.21,.10)*smoothstep(-.3,.75,dot(vInner>.5?-normal:normal,behind))*vInner*(.62-.34*smoothstep(.55,.75,vein))*smoothstep(.02,.25,vFur.y);` : ''}`);
  };
  m.customProgramCacheKey = () => key;
  m.userData.layers = layers;
  return m;
}
// De schaduw komt van een onzichtbare kopie zonder haren.
const ghost = new THREE.MeshBasicMaterial({ colorWrite:false, depthWrite:false });
function dress(parent, geo, material) {
  const n = material.userData.layers + 1, hair = new THREE.InstancedMesh(geo, material, n), shade = new THREE.Mesh(geo, ghost), one = new THREE.Matrix4();
  for (let i = 0; i < n; i++) hair.setMatrixAt(i, one);
  hair.frustumCulled = false;
  shade.castShadow = hair.receiveShadow = true;
  parent.add(shade, hair);
}

// Een nat, donkerbruin oog: grote pupil, amberkleurige rand, de lucht erin en een helder lichtje van de zon.
const wet = light => new THREE.ShaderMaterial({ uniforms:light,
  vertexShader:'varying vec3 n,l,e; void main(){ l=normalize(position); vec4 p=modelViewMatrix*vec4(position,1.); e=-p.xyz; n=normalize(normalMatrix*normal); gl_Position=projectionMatrix*p; }',
  fragmentShader:`varying vec3 n,l,e; uniform vec3 before, behind;
    void main(){ vec3 N=normalize(n), E=normalize(e), R=reflect(-E,N); float r=acos(clamp(l.z,-1.,1.)), a=atan(l.y,l.x);
      float ray=.5+.5*sin(a*46.+3.*sin(a*7.)); vec3 c=mix(vec3(.30,.105,.028),vec3(.115,.036,.010),smoothstep(.62,1.12,r))*.7*(.75+.5*ray)*(1.15-.75*l.y);
      c=mix(vec3(.004,.003,.004),c,smoothstep(.58,.74,r)); c*=1.-.7*smoothstep(1.,1.45,r);
      float f=pow(1.-max(0.,dot(N,E)),3.); c+=mix(vec3(.10,.17,.13),vec3(.75,.82,.72),smoothstep(-.1,.9,R.y))*(.035+.5*f);
      c+=vec3(1.,.95,.84)*1.6*smoothstep(.925,.95,dot(R,before)); c+=vec3(.8,.9,.9)*.35*smoothstep(.90,1.,dot(R,normalize(vec3(before.x+.75,before.y-1.05,before.z))));
      c+=vec3(1.,.7,.4)*.12*smoothstep(.6,1.,dot(R,normalize(vec3(-before.x,-.45,before.z))));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` });

export function flemish(parent, kit, hazy, light) {
  model ??= sculpt();
  Object.assign(light, { fluff:{ value:1 }, coarse:{ value:1 }, twitch:{ value:0 } });
  // De neus en de lip trillen als één stukje; dezelfde regel geldt voor de vacht en voor de losse deeltjes.
  const wiggle = 'transformed.y+=twitch*smoothstep(.40,.50,position.z)*smoothstep(.13,.06,abs(position.x))*smoothstep(-.09,-.02,position.y); transformed.z-=abs(twitch)*.4*smoothstep(.46,.52,position.z);';
  const coat = fur(hazy, light, { length:.1, fine:[76, 76, 40], comb:[0, -.42, -1.05], where:'smoothstep(.0,.1,position.y)*.85+.15', layers:9 });
  const down = fur(hazy, light, { length:.05, fine:[96, 96, 62], comb:[0, -.25, -1.05], layers:7, warp:wiggle,
    where:'smoothstep(.535,.42,position.z)*smoothstep(.052,.072,length((position-vec3(sign(position.x)*.156,.087,.21))*vec3(.8,1.,1.)))' });
  const nap = fur(hazy, light, { length:.026, fine:[95, 60, 95], comb:[0, .9, 0], layers:4, ear:true });
  const face = hazy(matte({ roughness:.7 }, { key:'snuit', uniforms:light, head:'uniform float twitch;\n', body:wiggle }));

  const all = kit.group(parent), trunk = kit.group(all), head = kit.group(all), skull = kit.group(head);
  dress(trunk, model.body, coat);
  dress(skull, model.head, down);
  kit.mesh(skull, model.face, face);
  const ears = [-1, 1].map(s => { const g = kit.group(skull, s * .072, .285, -.05); dress(g, model.ear, nap); return g; });
  const glass = wet(light), ball = new THREE.SphereGeometry(1, 32, 24), lidGeo = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), lidMat = hazy(matte({ roughness:.9 }));
  const lidShape = join([[lidGeo, '#c39a6c']]);
  const eyes = [-1, 1].map(s => {
    const g = kit.group(skull, s * .137, .087, .205);
    g.rotation.y = s * 1.18;
    kit.mesh(g, ball, glass).scale.set(.0515, .0485, .047);
    const lid = kit.mesh(g, lidShape, lidMat);
    lid.scale.set(.0535, .0505, .0495);
    return { g, lid };
  });

  const at = new THREE.Vector3();
  const state = { all, high:1, half:.2 };
  // Van pasgeboren naar volwassen: niet alleen groter, elk deel groeit in zijn eigen tempo.
  state.grow = k => {
    const skullSize = mix(1.62, 1, k), long = mix(.56, 1, k), wide = mix(.98, 1, k), tall = mix(.92, 1, k);
    trunk.scale.set(wide, tall, long);
    state.base = [0, NECK[1] * tall + mix(-.06, .03, k), NECK[2] * long + mix(-.02, 0, k)];
    head.scale.setScalar(skullSize);
    skull.scale.z = mix(.86, 1, k); state.ear = mix(.46, 1, k); state.eye = mix(1.42, 1, k); state.kid = 1 - k;
    light.fluff.value = mix(1.25, 1, k); light.coarse.value = mix(.62, 1, k);
    // Lengte langs de grond, van de neus tot het puntje van de staart. De kop staat schuin, dus de neus telt korter mee.
    const nose = state.base[2] + skullSize * skull.scale.z * .53 * Math.cos(.42), tail = 1.66 * long, size = 1 / (nose + tail);
    all.scale.setScalar(size);
    all.position.z = -nose * size;
    state.high = (state.base[1] + skullSize * (.3 + .62 * state.ear)) * size;
    state.top = (state.base[1] + skullSize * .3) * size;
  };
  state.pose = t => {
    const puff = Math.sin(t * 2.1), glance = Math.sin(t * .37) * .5 + Math.sin(t * .23 + 1) * .5;
    trunk.scale.y = mix(.92, 1, 1 - state.kid) * (1 + .012 * puff);
    head.position.set(state.base[0], state.base[1] + .007 * puff, state.base[2]);
    head.rotation.set(.1 + .03 * Math.sin(t * .53), .42 + .1 * glance, .025 * Math.sin(t * .41), 'YXZ');
    // Snuffelen gaat in vlagen, snel en klein.
    light.twitch.value = t ? .0075 * Math.sin(t * 27) * smooth(-.25, .35, Math.sin(t * .9) + .3 * Math.sin(t * 2.3)) : 0;
    const flick = Math.max(0, Math.sin(t * .71)) ** 30 * Math.sin(t * 24) * .13;
    ears[0].rotation.set(-.3 + .03 * Math.sin(t * .8), .25, .2 + .02 * Math.sin(t * .6), 'YXZ');
    ears[1].rotation.set(-.42 + .04 * Math.sin(t * .67 + 2) + flick, .55 + flick, -.3, 'YXZ');
    for (const e of ears) e.scale.setScalar(state.ear);
    const beat = (t + .6) % 5.3, shut = t ? smooth(0, .09, beat) * smooth(.26, .13, beat) : 0;
    for (const { g, lid } of eyes) { g.scale.setScalar(state.eye); lid.rotation.x = mix(-.95, .75, shut); }
    all.updateMatrixWorld();
    return at;
  };
  state.grow(1);
  return state;
}
