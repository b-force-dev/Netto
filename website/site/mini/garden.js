/* Een moestuin in het eerste zonlicht, in echte centimeters. De neus van het konijn ligt op (0, 0, 0) en het lijf ligt naar rechtsachter.
   Links staat wat altijd blijft staan. Rechts groeit het konijn eroverheen: wat eronder komt, wordt platgelegen. */
import * as THREE from 'three';
import { join, orb, wire, noise } from '../clay.js';
import { bake, loft, shine } from '../craft.js';
import { matte } from '../studio.js';
import { rnd, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { SPECK, speckles, lean } from './speckle.js';

const O = new THREE.Object3D(), C = new THREE.Color(), mix = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;
const L = c => `vec3(${new THREE.Color(c).toArray().map(v => v.toFixed(4))})`;
export const LEAN = .46, AX = Math.cos(LEAN), AZ = -Math.sin(LEAN); // richting van neus naar staart

/* ---------- ochtendnevel ----------
   Alles lost naar achteren op in warm licht en naar de zijkanten in de kleur van de pagina, zodat het beeld geen rand heeft. */
const AIR = `uniform vec3 paper; uniform float far0;
  float an(float x){ float i=floor(x), f=fract(x); f=f*f*(3.-2.*f); return mix(fract(sin(i*127.1)*43758.5453),fract(sin((i+1.)*127.1)*43758.5453),f); }
  vec2 onscreen(vec3 w){ float d=cameraPosition.z; vec3 r=w-cameraPosition; return vec2(r.x,r.y)/max(.02,-r.z)*d+vec2(0.,cameraPosition.y); } // plek op een vlak door het midden
  float edge(vec2 s){ return smoothstep(4.3,7.6,length(vec2(s.x,s.y<0.?s.y*1.3:s.y*.62))); }
  vec3 air(vec2 s){ float h=s.y-cameraPosition.y, q=max(0.,h), x=s.x*s.x*.03; // goud aan de horizon, daarboven zeegroen licht
    vec3 c=mix(paper*1.1,vec3(.16,.52,.54),.9*exp(-x-q*q*.07)); return mix(c,vec3(1.,.66,.30),.86*exp(-x-q*q*.75))+vec3(1.,.75,.4)*.25*exp(-((s.x-2.6)*(s.x-2.6)+(h-.6)*(h-.6))*.6); }
  vec3 veil(vec3 c,vec3 w){ vec2 s=onscreen(w); float k=1.-exp(-max(0.,-w.z-2.5)/far0); return mix(mix(c,air(s)*.9,k),paper,edge(s)); }\n`;
export function weather(paper) {
  const u = { paper:{ value:paper }, far0:{ value:36 } };
  // fine: de vorm heeft kleine vlakken, dan is de nevel per hoekpunt genoeg.
  const hazy = (m, fine) => {
    const base = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      base(sh, r);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = (fine ? 'varying vec4 vAir;\n' + AIR : 'varying vec3 vPlace;\n') + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        { vec4 q=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          q=instanceMatrix*q;
        #endif
        q=modelMatrix*q; ${fine ? 'vec2 s=onscreen(q.xyz); float k=exp(-max(0.,-q.z-2.5)/far0), e=1.-edge(s); vAir=vec4(air(s)*.9*(1.-k)*e+paper*(1.-e),k*e);' : 'vPlace=q.xyz;'} }`);
      sh.fragmentShader = (fine ? 'varying vec4 vAir;\n' : 'varying vec3 vPlace;\n' + AIR) + sh.fragmentShader.replace('#include <colorspace_fragment>', (fine ? 'gl_FragColor.rgb=gl_FragColor.rgb*vAir.a+vAir.rgb;' : 'gl_FragColor.rgb=veil(gl_FragColor.rgb,vPlace);') + '\n#include <colorspace_fragment>');
    };
    const key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + 'nevel' + !!fine;
    return m;
  };
  return { u, hazy };
}
// De lucht met drie verre heuvelruggen.
export function dawn(scene, air) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ depthWrite:false, uniforms:{ ...air, back:{ value:new THREE.Matrix4() } },
    vertexShader:'varying vec3 w; uniform mat4 back; void main(){ vec4 p=back*vec4(position.xy,.5,1.); w=p.xyz/p.w; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader:`varying vec3 w; ${AIR}
      void main(){ vec2 s=onscreen(cameraPosition+(w-cameraPosition)*40.); float h=s.y-cameraPosition.y; vec3 c=air(s);
        for (int i=0;i<3;i++){ float q=float(i), x=s.x*(.34+.16*q)+q*17.+3., top=.62-.21*q+(an(x)-.5)*(.75-.1*q)+(an(x*2.7+4.)-.5)*.2;
          float wood=(an(x*21.)-.5)*.05*q; c=mix(c,mix(air(s),mix(paper,vec3(.10,.30,.27),.6)*(1.1-.16*q),(.34+.2*q)*(.45+.55*smoothstep(-.25,.45,h))),smoothstep(.02,-.02,h-top-wood)); }
        c=mix(c,paper,edge(s));
        gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.,1.);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled = false; m.renderOrder = 3; // het laatst: dan rekent de videokaart alleen de lucht die je echt ziet
  m.onBeforeRender = (r, s, cam) => { m.material.uniforms.back.value.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse); m.material.uniformsNeedUpdate = true; };
  scene.add(m);
}

/* ---------- de grond ----------
   Eén vlak met de tekening in centimeters: gras, bedden met aarde, en van ver akkers met heggen. */
const BEDS = [[18, 330, -112, -54], [-30, 330, -190, -138]]; // x0, x1, z0, z1
const inBed = (x, z, m = 0) => BEDS.some(b => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m);
export function lawn(scene, hazy, shared) {
  const m = hazy(new THREE.MeshStandardMaterial({ roughness:1 })), base = m.onBeforeCompile;
  // Van heel ver glooit het land achter hem. Dichtbij is de tuin vlak.
  const hill = `uniform float hills; float hn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); vec4 k=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1,0),vec2(127.1,311.7)),dot(i+vec2(0,1),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453); return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y); }
      float rise(vec2 p){ if (hills<=0.) return 0.; return hills*smoothstep(-5.5,-17.,p.y)*(hn(p*vec2(.13,.11)+4.)*2.6+hn(p*vec2(.31,.27))*.7-.55); }\n`;
  m.onBeforeCompile = (sh, r) => {
    base(sh, r);
    Object.assign(sh.uniforms, shared, { speckles:speckles('garden') });
    sh.vertexShader = hill + sh.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal=normalize(vec3(rise(position.xz-vec2(.2,0.))-rise(position.xz+vec2(.2,0.)),.4,rise(position.xz-vec2(0.,.2))-rise(position.xz+vec2(0.,.2))));')
      .replace('#include <begin_vertex>', 'vec3 transformed=position; transformed.y+=rise(position.xz);');
    sh.fragmentShader = SPECK + `uniform vec3 spot; uniform vec4 lying;
      float gh(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.); }
      float oct(vec2 c,float size,float w){ return mix(.5,speck(c/size+size),clamp(1.6-w/size*1.6,0.,1.)); }
      float bed(vec2 c,vec4 b){ vec2 q=max(b.xz-c,c-b.yw); return max(q.x,q.y); }\n` + lean(sh.fragmentShader)
      .replace('#include <color_fragment>', `vec2 c=(vPlace.xz-spot.xy)/spot.z; float w=length(fwidth(c))*.8;
        float hairy=oct(c*vec2(1.,.22),.16,w), a=oct(c,1.1,w), b=oct(c,5.,w), d=oct(c,32.,w), e=oct(c,210.,w), g=oct(c,1500.,w), h=oct(c,9000.,w);
        vec3 grass=mix(${L('#1f4f25')},${L('#639a3c')},clamp(a*.3+b*.25+d*.35+e*.3-.16+(g-.5)*.4+(hairy-.5)*.55,0.,1.));
        grass=mix(grass,${L('#a9b552')},smoothstep(.55,.9,d*.5+e*.5)*.3);
        diffuseColor.rgb=grass;
        // Akkers en weiden met heggen, vanaf een meter of dertig van de tuin.
        float away=length(c-vec2(-200.,-300.)); if (away>1500.) {
        vec2 f=c/vec2(6400.,5000.)+vec2(speck(c/9000.),speck(c/8000.+9.))*.5; f.x+=.37*floor(f.y); vec2 id=floor(f), q=fract(f); float half_=step(.45,gh(id+7.)); if (half_>.5) { q.x=fract(q.x*2.); id.x+=.5*step(.5,fract(f.x)); } vec2 t=abs(q-.5);
        float kind=gh(id+3.), rows=.5+.5*sin((kind>.5?c.x:c.y)/150.*6.283); rows=mix(.5,rows,clamp(1.5-w/60.,0.,1.));
        vec3 field=kind<.18?${L('#c9b266')}:kind<.5?${L('#6f9c45')}:kind<.75?${L('#4f8640')}:${L('#92a956')}; field*=.84+.2*h+.12*rows+.12*(a+b-1.);
        float hedge=max(smoothstep(half_>.5?.455:.4775,half_>.5?.47:.485,t.x),smoothstep(.472,.482,t.y))*(.55+.45*speck(c/260.)); field=mix(field,${L('#2c5a2c')},hedge*.85);
        diffuseColor.rgb=mix(grass,field,smoothstep(1500.,3600.,away)); }
        // Aarde met kluiten en een rafelige rand.
        float s=min(bed(c,vec4(${BEDS[0].map(v => v.toFixed(1))})),bed(c,vec4(${BEDS[1].map(v => v.toFixed(1))})));
        float soil=smoothstep(3.,-1.,s+(b-.5)*9.+(d-.5)*10.); vec3 earth=mix(${L('#3b2417')},${L('#8a5f3d')},a*.5+b*.35+d*.25-.05);
        diffuseColor.rgb=mix(diffuseColor.rgb,earth,soil);
        // De zachte schaduw onder het liggende lijf.
        vec2 ax=vec2(${AX.toFixed(4)},${AZ.toFixed(4)}); float u=clamp(dot(c,ax),lying.x*.14,lying.x*.96), wide=lying.x*mix(.10,.2,smoothstep(.1,.55,u/lying.x));
        diffuseColor.rgb*=1.-.62*smoothstep(1.25,.45,length(c-ax*u)/wide);`)
      .replace('#include <normal_fragment_maps>', `normal=normalize(normal+(vec3(viewMatrix*vec4(a-.5,0.,b-.5,0.))*.9+vec3(viewMatrix*vec4(d-.5,0.,oct(c+77.,32.,w)-.5,0.))*.5)*mix(.55,1.5,soil));`);
  };
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(260, 270, 70, 84).rotateX(-Math.PI / 2).translate(0, 0, -120), m);
  plane.receiveShadow = true;
  plane.renderOrder = 1; // na het gras en het konijn, dan hoeft er veel minder grond getekend te worden
  scene.add(plane);
  return plane;
}

/* ---------- planten ---------- */
const sheet = (point, color, U = 6, W = 6) => { // een blad: u van steel naar punt, w van links naar rechts
  const pos = [], rgb = [], idx = [];
  for (let i = 0; i <= U; i++) for (let j = 0; j <= W; j++) {
    const u = i / U, w = j / W * 2 - 1;
    pos.push(...point(u, w)); rgb.push(...C.set(color(u, w)).toArray());
    if (i < U && j < W) { const a = i * (W + 1) + j, b = a + W + 1; idx.push(a, b, a + 1); if (W > 1 || i < U - 1) idx.push(a + 1, b, b + 1); } // een spriet eindigt in een punt
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(rgb, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
};
const blend = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), clamp(k)).getHexString();
// Een polletje gras van een paar gebogen sprieten, 1 hoog.
const tuft = (count, wide, U = 4) => join(Array.from({ length:count }, (_, i) => {
  const a = i * 2.4, r = .3 * Math.sqrt(i / count), h = .62 + .38 * rnd(i * 7), bend = .25 + .35 * rnd(i + 3);
  return [sheet((u, w) => { const q = r + bend * u * u * h, t = w * wide * (1 - u) ** .7; return [Math.sin(a) * q + Math.cos(a) * t, h * (u - .16 * u * u), Math.cos(a) * q - Math.sin(a) * t]; },
    u => blend('#2f6128', i % 3 ? '#96bd4b' : '#b9c765', u * .95), U, 1), null];
}));
const clover = () => { // drie hartjes met de lichte vlek van klaver, op een steel van 1 hoog
  const list = [[wire([[0, 0, 0], [.03, .5, .02], [0, 1, 0]], .022, 3, 2), '#6d9a48']];
  for (let i = 0; i < 3; i++) {
    const a = i * TAU / 3;
    list.push([sheet((u, w) => { const q = w * 1.02, R = .52 * Math.cos(q * .9) ** .35 * (1 - .17 * Math.exp(-w * w * 26)), x = Math.sin(q) * R * u, z = Math.cos(q) * R * u + .02, y = 1 + .05 * u + .13 * Math.abs(w) * u - .1 * u * u;
      return [Math.sin(a) * z + Math.cos(a) * x, y, Math.cos(a) * z - Math.sin(a) * x]; }, (u, w) => blend('#418f3d', '#c4dfa2', smooth(.19, .03, Math.abs(u - .70 + .12 * Math.abs(w))) * .62), 3, 6), null]);
  }
  return join(list);
};
const bloom = () => { // witte klaverbloem
  const list = [[wire([[0, 0, 0], [.02, .5, .03], [0, .94, 0]], .02, 3, 3), '#7aa24f']];
  for (let i = 0; i < 34; i++) { const y = 1 - 2 * (i + .5) / 34, r = Math.sqrt(1 - y * y), a = i * 2.4; list.push([orb(Math.sin(a) * r * .13, 1 + y * .13, Math.cos(a) * r * .13, .026, .07, .026, [y > 0 ? .5 : 1.2, a, 0], 4), y < -.4 ? '#d9b7a8' : '#fff4ea']); }
  return join(list);
};
// Een kool van zo'n 40 breed: een ronde krop van bladeren die om elkaar heen liggen, in een krans van losse bladeren.
const cabbage = () => {
  const list = [], veins = (u, w) => Math.max(smooth(.10, .02, Math.abs(w)), smooth(.14, .02, Math.abs(((u * 5 - Math.abs(w) * 1.6) % 1 + 1) % 1 - .5)) * .55 * smooth(1, .7, Math.abs(w)));
  for (let i = 0; i < 9; i++) { // de krop: elk blad ligt om de bol en krult boven een beetje los
    const a = i * 2.4, R = 8.1 + i * .27, lift = .1 * (i / 9);
    list.push([sheet((u, w) => {
      const p = 2.75 - u * (2.45 - lift * 2), wide = 1.15 * Math.sin(Math.PI * (.2 + .72 * u)) ** .5, q = a + w * wide, r = R + 1.5 * lift * 6 * u ** 4 + .55 * Math.abs(w) ** 3 + Math.sin(w * 5 + u * 6 + i) * .16;
      return [Math.sin(q) * Math.sin(p) * r, 9 + Math.cos(p) * r * .95, Math.cos(q) * Math.sin(p) * r];
    }, (u, w) => blend(blend('#7fb566', '#c2dd95', u * .8 + .2 * rnd(i)), '#eaf3cf', veins(u, w) * .75), 5, 8), null]);
  }
  for (let i = 0; i < 9; i++) { // de krans
    const a = i * 2.4 + .5, S = 19 + 3 * rnd(i + 2), tilt = 1 + .25 * rnd(i);
    list.push([sheet((u, w) => {
      const wide = S * .5 * Math.sin(Math.PI * (.14 + .82 * u)) ** .6, x = w * wide, out = 2 + S * Math.sin(tilt) * u, up = 2 + S * (Math.cos(tilt) * u * 1.25 - .42 * u ** 3) + w * w * wide * .32 + Math.sin(w * 5 + u * 3 + i) * .7 * u * Math.abs(w);
      return [Math.sin(a) * out + Math.cos(a) * x, up, Math.cos(a) * out - Math.sin(a) * x];
    }, (u, w) => blend(blend('#3f8060', '#7db585', u * .7 + Math.abs(w) * .3), '#d9ebc4', veins(u, w) * .8), 5, 6), null]);
  }
  list.push([orb(0, 9, 0, 7.9, 7.6, 7.9, [0, 0, 0], 10), '#8fbd6e']);
  return join(list);
};
const greens = (n = 7, h = 24, K = 9, fat = 1) => { // wortelloof: fijne geveerde stelen
  const list = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, lean = .25 + .4 * rnd(i * 5), H = h * (.7 + .3 * rnd(i)), at = u => [Math.sin(a) * lean * H * u * u, H * u * (1 - .18 * u), Math.cos(a) * lean * H * u * u];
    list.push([wire([at(0), at(.5), at(1)], .26, 3, K > 6 ? 5 : 3), '#6f9b45']);
    for (let k = 0; k < K; k++) for (const s of [-1, 1]) {
      const u = .34 + k * .072 * 9 / K, p = at(u), l = (1.12 - u) * H * .30;
      list.push([sheet((q, w) => { const t = q * l, y = w * l * .17 * fat * Math.sin(Math.PI * Math.min(1, q * .9 + .1)); return [p[0] + Math.cos(a) * s * t + Math.sin(a) * (t * .3 + y), p[1] + t * .35 - q * q * l * .2, p[2] - Math.sin(a) * s * t + Math.cos(a) * (t * .3 + y)]; }, q => blend('#3d7f33', '#86b94c', q), K > 6 ? 3 : 2, 1), null]);
    }
  }
  return join(list);
};
const carrot = bitten => { // 19 lang, liggend langs +x met de punt naar -x; de afgebeten kant is het dikke deel
  const rows = Array.from({ length:22 }, (_, i) => { const t = i / 21, x = -19 + 19 * t, r = (.18 + 1.72 * t ** .62) * (1 - (t > .97 ? (t - .97) * 8 : 0)) * (1 + .035 * Math.sin(t * 57) + .02 * Math.sin(t * 23));
    return Array.from({ length:20 }, (_, j) => { const a = j / 20 * TAU; return [bitten ? Math.max(x, -13.6 + 1.1 * Math.sin(a * 2 + 1) + .5 * Math.sin(a * 5)) : x, 1.75 + Math.cos(a) * r, Math.sin(a) * r]; }); });
  const g = loft(rows, { color:(x, y, z) => C.set('#ef7d1f').lerp(new THREE.Color('#b9500f'), clamp(noise(x * 2.4, y * .4, z * .4) * 1.1 - .45)).toArray() });
  return g;
};

/* ---------- dingen in de tuin ---------- */
const can = () => bake((g, { disc, lathe, curve, rod }) => { // zinken gieter, 34 hoog
  const zinc = '#a9b7bd', dark = '#74848c';
  shine(lathe(g, zinc, [[0, 0], [11.4, 0], [11.8, .8], [11.3, 1.6], [11.3, 6], [11.6, 6.5], [11.3, 7], [11.2, 20], [11.5, 20.6], [11, 21.2], [9.4, 24.4], [8.7, 25.4], [8.9, 26], [8.4, 26], [8.2, 24.6], [0, 24]], 32), .5);
  shine(disc(g, dark, 0, 24.2, 0, 8.3, .3, 8.3, 32), .3);
  const spout = shine(rod(g, zinc, [-10, 5, 0], [-29, 25.5, 0], 1.7), .5); spout.geometry = new THREE.CylinderGeometry(.72, 1.35, 1, 24);
  const rose = shine(disc(g, zinc, -30.6, 27.2, 0, 1.5, 4.4, 4.4, 32), .5); rose.rotation.z = .75;
  const holes = disc(g, dark, -32.2, 28.95, 0, 4.2, .3, 4.2, 32); holes.rotation.z = .75;
  shine(rod(g, zinc, [-8.6, 21.5, 0], [-22.4, 18.6, 0], .5), .4);
  const grip = [[-5.5, 25, 0], [-4, 33, 0], [2, 37, 0], [9, 34, 0], [15.5, 25, 0], [16.4, 15, 0], [11.4, 8, 0]]; shine(curve(g, zinc, grip, .85), .5).geometry = wire(grip, .85, 8, 28);
});
const hutch = () => bake((g, { box, rod }) => { // 118 breed, 104 hoog, voorkant naar +z
  const pine = ['#a8683c', '#b57444', '#9d6036'], dark = '#5d3a26';
  for (const x of [-54, 54]) for (const z of [-24, 24]) box(g, '#8a5533', x, 38, z, 6, 76, 6, .8);
  box(g, dark, 0, 58, -3, 106, 48, 44);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) box(g, pine[i % 3], s * 56.5, 38 + i * 8.6, 0, 2, 8.2, 52);
  // Links een plankendeur, rechts gaas met stro erachter.
  for (let i = 0; i < 6; i++) box(g, pine[(i + 1) % 3], -48 + i * 8.2, 58, 24, 7.9, 44, 2.4, .5);
  for (const y of [42, 74]) box(g, '#c98a55', -27.5, y, 26, 46, 5, 1.8, .5);
  shine(box(g, '#2f2a2c', -9, 58, 27, 3, 7, 1.6, .5), .5);
  for (const [x, y, w, h] of [[26, 82, 58, 5], [26, 34, 58, 5], [-1.5, 58, 5, 52], [53, 58, 5, 52]]) box(g, '#c98a55', x, y, 25.5, w, h, 3.4, .6);
  for (let i = 0; i < 12; i++) shine(rod(g, '#aeb4ad', [2 + i * 4.3, 36, 25], [2 + i * 4.3, 80, 25], .22), .4);
  for (let i = 0; i < 10; i++) shine(rod(g, '#aeb4ad', [1, 38.5 + i * 4.3, 25], [51, 38.5 + i * 4.3, 25], .22), .4);
  for (let i = 0; i < 44; i++) { const x = 3 + rnd(i) * 46, y = 36.5 + rnd(i + 5) * 7, a = rnd(i + 9) * 3; rod(g, ['#e2bd62', '#cfa24a', '#f0d284'][i % 3], [x, y, 18 + rnd(i + 2) * 4], [x + Math.cos(a) * 9, y + Math.sin(a) * 3.5, 19 + rnd(i + 3) * 4], .32); }
  for (const s of [-1, 1]) for (const z of [-26.5, 26.5]) box(g, '#8a5533', 0, 32.5, z * .96, 114, 5, 3);
  // Schuin dak met oud, groenig vilt en een lichte daklijst.
  const roof = box(g, '#4e5a52', 0, 92, 0, 130, 3, 66, 1); roof.rotation.x = .13;
  const lip = box(g, '#c98a55', 0, 86.4, 33, 130, 5, 2, .6); lip.rotation.x = .13;
  for (let i = 1; i < 5; i++) { const s = box(g, '#3f4a44', -65 + i * 26, 93.7, 0, .8, .7, 66); s.rotation.x = .13; }
});
const picket = () => bake((g, { plate }) => { plate(g, '#e9dcc4', [[-4, 0], [4, 0], [4, 78], [0, 86], [-4, 78]], 2, .4); });
const cottage = () => bake((g, { box, plate, rod }) => { // 900 breed, 700 hoog
  const wall = '#ead9bd', tile = ['#b5563a', '#a94c33', '#c0634a'];
  box(g, wall, 0, 140, 0, 860, 280, 520, 6);
  for (const x of [-424, 424]) plate(g, wall, [[-258, 278], [258, 278], [0, 560]], 12, 0).rotation.y = Math.PI / 2, g.children.at(-1).position.x = x;
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const k = (i + .5) / 9, r = box(g, tile[i % 3], 0, mix(268, 578, k), s * mix(292, 4, k), 920, 10, 58, 3); r.rotation.x = s * .82; }
  box(g, '#a4553f', 250, 560, -40, 80, 210, 80, 4); box(g, '#7d3f31', 250, 668, -40, 94, 18, 94, 4);
  box(g, '#5f3b28', -60, 100, 262, 96, 200, 12, 3); shine(box(g, '#2c7f7c', -60, 98, 268, 78, 186, 8, 3), .3);
  for (const x of [-300, 130, 310]) { box(g, '#fff6e2', x, 165, 262, 128, 116, 10, 3); shine(box(g, '#ffce74', x, 165, 268, 106, 94, 6), .5); for (const q of [-1, 1]) box(g, '#2c7f7c', x + q * 88, 165, 264, 46, 118, 8, 3); rod(g, '#fff6e2', [x, 118, 272], [x, 212, 272], 3); rod(g, '#fff6e2', [x - 53, 165, 272], [x + 53, 165, 272], 3); }
});
const house = () => bake((g, { box, plate }) => { // eenvoudiger huis voor het dorp, 900 breed
  box(g, '#f0e2c8', 0, 150, 0, 860, 300, 560);
  for (const x of [-424, 424]) { const p = plate(g, '#f0e2c8', [[-276, 298], [276, 298], [0, 590]], 10, 0); p.rotation.y = Math.PI / 2; p.position.x = x; }
  for (const s of [-1, 1]) { const r = box(g, '#b5563a', 0, 446, s * 146, 920, 22, 440); r.rotation.x = s * .815; }
  for (const x of [-260, 0, 260]) box(g, '#ffd383', x, 160, 284, 110, 120, 6);
  box(g, '#96503b', 270, 590, 0, 90, 150, 90);
});
const church = () => bake((g, { box, plate, mesh, rod }) => { // toren van 46 meter
  const stone = '#d9c6a4', slate = '#51627a';
  box(g, stone, 0, 1250, 0, 760, 2500, 760); mesh(g, new THREE.ConeGeometry(570, 1900, 4).rotateY(Math.PI / 4), slate, 0, 3440, 0);
  rod(g, '#e6bc5a', [0, 4300, 0], [0, 4720, 0], 24); rod(g, '#e6bc5a', [-110, 4580, 0], [110, 4580, 0], 24);
  box(g, stone, 1500, 600, 0, 2400, 1200, 1050); for (const z of [-1, 1]) { const r = box(g, slate, 1500, 1560, z * 320, 2460, 50, 1080); r.rotation.x = z * .86; }
  const p = plate(g, stone, [[-525, 1200], [525, 1200], [0, 1920]], 30, 0); p.rotation.y = Math.PI / 2; p.position.x = 2690;
  for (const x of [700, 1300, 1900, 2400]) box(g, '#5b6f8c', x, 640, 530, 170, 620, 20); box(g, '#3f4c63', 0, 2100, 384, 210, 460, 20); box(g, '#5f3b28', 0, 260, 384, 300, 520, 20);
});
const tree = (seed, fine) => { // 1 hoog, een volle kroon van losse bladwolken
  const list = [[wire([[0, 0, 0], [.02, .2, .01], [0, .5, 0]], .035, fine ? 7 : 4, fine ? 6 : 2), '#6a4a34']];
  const many = fine ? 13 : 4;
  for (let i = 0; i < many; i++) {
    const a = i * 2.4 + seed, y = .42 + .46 * (i / many), r = .24 * Math.sin(Math.PI * (.2 + .72 * i / many)), g = fine ? new THREE.SphereGeometry(1, 11, 7) : new THREE.SphereGeometry(1, 7, 5), P = g.attributes.position;
    const size = (fine ? .17 : .25) - .05 * i / many;
    for (let k = 0; k < P.count; k++) { const x = P.getX(k), y = P.getY(k), z = P.getZ(k), q = 1 + (noise(x * 2.2 + i, y * 2.2, z * 2.2 + seed) - .5) * .5 + (fine ? (noise(x * 6 + i, y * 6, z * 6) - .5) * .3 : 0); P.setXYZ(k, P.getX(k) * q, P.getY(k) * q, P.getZ(k) * q); }
    g.computeVertexNormals(); g.scale(size, size * .84, size).translate(Math.sin(a) * r, y, Math.cos(a) * r);
    list.push([g, blend('#2f6a37', '#7ea648', i / many * .8 + .1 * rnd(i + seed))]);
  }
  return join(list);
};

// Blad laat zonlicht door, dus de schaduwkant wordt nooit zwart.
const lit = m => {
  const base = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { base(sh, r); sh.fragmentShader = lean(sh.fragmentShader).replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.30,.27,.12);'); };
  const key = m.customProgramCacheKey();
  m.customProgramCacheKey = () => key + 'blad';
  return m;
};

/* ---------- alles op zijn plek ---------- */
let shapes;
export function garden(root, kit, hazy, shared) {
  shapes ??= { fine:tuft(7, .055, 3), thin:tuft(6, .068, 2), coarse:tuft(6, .062, 2), clover:clover(), bloom:bloom(), cabbage:cabbage(), greens:greens(6), wisp:greens(5, 24, 6, 1.7), carrot:carrot(false), bitten:carrot(true), can:can(), hutch:hutch(), picket:picket(), cottage:cottage(), house:house(), church:church(), trees:[tree(1, true), tree(4, true), tree(1), tree(4)] };
  // Planten buigen opzij voor het liggende lijf en wuiven een beetje. Voor de neus blijft het gras laag, anders zit het voor de lens.
  const plant = (far = 400) => hazy(lit(matte({ roughness:.72, side:THREE.DoubleSide }, { key:'tuin', uniforms:{ ...shared, far:{ value:far } }, head:'uniform vec4 lying; uniform float time, far;\n',
    body:`{ vec3 at=(instanceMatrix*vec4(0.,0.,0.,1.)).xyz; vec2 ax=vec2(${AX.toFixed(4)},${AZ.toFixed(4)}); float n=lying.x, u=clamp(dot(at.xz,ax),0.,n*.99), wide=n*mix(.05,.19,smoothstep(.02,.5,u/n)), d=length(at.xz-ax*u)-wide;
      float room=smoothstep(-.02*n,.05*n+.25,d-.3), front=smoothstep(-.12*n-.9,.12*n-.4,dot(at.xz,vec2(-ax.y,ax.x))), high=(instanceMatrix*vec4(0.,1.,0.,0.)).y;
      float most=mix(1e4,.06*n+.6,front*step(-1.2*n-3.,at.x)); room*=min(1.,most/high); transformed*=mix(1.,room,step(room,.999))*(1.-smoothstep(far*.45,far,n)); transformed.xz+=.02*transformed.y*transformed.y*vec2(sin(time*1.1+at.x*.07),cos(time*.8+at.z*.09)); }` })), true);
  const spread = (geo, material, list) => {
    const m = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach(([x, z, h, a, color, y = h], i) => { O.position.set(x, 0, z); O.rotation.set(0, a, 0); O.scale.set(h, y, h); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i, C.set(color)); });
    m.frustumCulled = false; m.receiveShadow = true; root.add(m);
    return thinned(m, list.map(q => [q[0], q[2] * .5, q[1], q[2] * 1.3]));
  };
  // Buiten beeld hoeft niets getekend te worden. Wat zichtbaar is, schuift naar voren in de rij.
  const flocks = [], eye = new THREE.Frustum(), lens = new THREE.Matrix4(), ball = new THREE.Sphere();
  const thinned = (m, balls) => { flocks.push({ m, balls, at:m.instanceMatrix.array.slice(), rgb:m.instanceColor.array.slice() }); return m; };
  function cull(cam) {
    eye.setFromProjectionMatrix(lens.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(root.matrixWorld));
    for (const { m, balls, at, rgb } of flocks) {
      if (!m.visible) continue;
      const to = m.instanceMatrix, tint = m.instanceColor; let k = 0;
      balls.forEach(([x, y, z, r], i) => {
        ball.center.set(x, y, z); ball.radius = r;
        if (!eye.intersectsSphere(ball)) return;
        for (let q = 0; q < 16; q++) to.array[k * 16 + q] = at[i * 16 + q];
        for (let q = 0; q < 3; q++) tint.array[k * 3 + q] = rgb[i * 3 + q];
        k++;
      });
      m.count = k;
      for (const [a, n] of [[to, 16], [tint, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, k * n); a.needsUpdate = true; }
    }
  }
  const ring = (n, R, pow, make) => Array.from({ length:n }, (_, i) => { const a = i * 2.39996, r = R * ((i + .5) / n) ** pow; return make(Math.sin(a) * r + (rnd(i) - .5) * R * .05, Math.cos(a) * r * .9 + (rnd(i + 8) - .5) * R * .05, i); }).filter(Boolean);
  const tint = i => ['#ffffff', '#e6f0d2', '#d6e8c0', '#fff6d8'][i % 4];
  const small = [
    spread(shapes.fine, plant(), ring(1000, 95, .85, (x, z, i) => !inBed(x + 14, z - 6, 0) && [x + 14, z - 6, (2.8 + 3.7 * rnd(i + 2)) * (1 - .7 * i / 1000), rnd(i) * 6.3, tint(i)])),
    spread(shapes.clover, plant(270), ring(215, 34, .8, (x, z, i) => !inBed(x, z - 6) && [x - 2, z - 11, 3.1 + 3.2 * rnd(i + 4), rnd(i) * 6.3, tint(i + 1)])),
    spread(shapes.fine, plant(40), ring(720, 20, .6, (x, z, i) => [x + 2, z - 1, .8 + 1.25 * rnd(i + 2), rnd(i) * 6.3, tint(i + 2)])),
    spread(shapes.bloom, plant(270), ring(24, 40, .7, (x, z, i) => !inBed(x, z) && [x - 5, z - 14, 5 + 3 * rnd(i + 4), rnd(i) * 6.3, '#ffffff'])),
  ];
  const wide = spread(shapes.coarse, plant(1150), ring(3000, 520, .86, (x, z, i) => !inBed(x + 50, z - 20, 3) && [x + 50, z - 20, 5 + 5.5 * rnd(i + 2), rnd(i) * 6.3, tint(i)]));

  // Losse dingen: [plek, maat, straal om zich heen]. Wat onder het konijn komt, gaat plat.
  const solid = hazy(matte({ roughness:.7 })), leafy = hazy(lit(matte({ roughness:.62, side:THREE.DoubleSide })), true), sets = [];
  const crowd = (geo, material, list, flat = .16, splay = 1.3, from = 0, upto = Infinity) => {
    const m = new THREE.InstancedMesh(geo, material, list.length);
    m.frustumCulled = false; m.castShadow = m.receiveShadow = true; root.add(m);
    list.forEach((q, i) => m.setColorAt(i, C.set(q.color || '#ffffff')));
    sets.push({ m, list, flat, splay, from, upto, deep:Math.min(...list.map(q => Math.abs(q.z))) });
    return m;
  };
  const cabbages = [];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) cabbages.push({ x:40 + i * 45 + r * 20 + rnd(i + r * 9) * 6, z:-68 - r * 30 + rnd(i * 3 + r) * 5, s:.82 + .3 * rnd(i * 5 + r), a:rnd(i + r * 7) * 6.3, r:15, color:['#ffffff', '#eef7e2', '#dff0e6'][i % 3] });
  crowd(shapes.cabbage, leafy, cabbages, .17, 1.28, 0, 2500).castShadow = false;
  crowd(shapes.wisp, leafy, Array.from({ length:34 }, (_, i) => ({ x:-20 + (i % 17) * 20 + rnd(i) * 6, z:-150 - (i / 17 | 0) * 26 + rnd(i + 5) * 6, s:.85 + .4 * rnd(i + 3), a:rnd(i) * 6.3, r:8 })), .1, 1.4, 0, 2500).castShadow = false;
  // Losse dingen zijn ook een rijtje, van één: dan delen ze hun shader met de rest.
  const single = (parent, geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.InstancedMesh(geo, material, 1); m.setMatrixAt(0, lens.identity()); m.setColorAt(0, C.set('#ffffff')); m.position.set(x, y, z); m.frustumCulled = false; parent.add(m); return m; };
  // Vers gerooide wortels bij zijn neus, met loof.
  const loose = [], pulled = [[-23, 3.5, 3.0, 1, 0], [-28, -7, 3.5, .92, 1], [-30, 11, 2.7, 1.05, 1]];
  for (const [x, z, a, s, whole] of pulled) {
    const g = kit.group(root, x, 0, z); g.rotation.y = a; g.scale.setScalar(s);
    const c = single(g, join([[whole ? shapes.carrot : shapes.bitten, null, { gloss:.25 }]]), solid);
    const top = single(g, shapes.greens, leafy, -.4, 1.75, 0); top.rotation.z = -1.42; top.scale.set(.62, .8, .62);
    c.castShadow = c.receiveShadow = top.receiveShadow = true; loose.push(g);
  }
  const alone = (geo, x, z, a, s = 1) => { const m = single(root, geo, solid, x, 0, z); m.rotation.y = a; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; return m; };
  const pourer = alone(shapes.can, -34, -30, .35); loose.push(pourer);
  crowd(shapes.hutch, solid, [{ x:172, z:-236, s:1, a:-.2, r:50 }], .05, 1, 0, 8000).castShadow = false;
  const pickets = [], y = -330;
  for (let i = 0; i < 121; i++) pickets.push({ x:-640 + i * 13, z:y + 8 * Math.sin(i * .11), s:1 + .03 * rnd(i), a:(rnd(i) - .5) * .06, r:4, color:['#ffffff', '#f3ead8', '#fbf5ea'][i % 3] });
  crowd(shapes.picket, solid, pickets, .04, 1, 0, 12000).castShadow = false;
  crowd(join([[new THREE.BoxGeometry(132, 7, 3).translate(0, 26, -3), '#d8c8aa'], [new THREE.BoxGeometry(132, 7, 3).translate(0, 62, -3), '#d8c8aa']]), solid, Array.from({ length:12 }, (_, i) => ({ x:-640 + 65 + i * 130, z:y + 8 * Math.sin((i * 10 + 5) * .11), s:1, a:-.02, r:6 })), .04, 1);
  crowd(shapes.cottage, solid, [{ x:-560, z:-1500, s:1, a:.42, r:350 }], .02, 1);

  // Bomen, het dorp en de kerk staan links en vooraan, dus naast zijn kop. Rechts verdwijnen de bomen onder zijn lijf.
  const trees = [[], []], add = (x, z, s, i) => trees[i % 2].push({ x, z, s, a:rnd(i) * 6.3, r:s * .3, color:['#ffffff', '#fff0cc', '#dbe9d2'][i % 3] });
  [[-90, -760, 480], [330, -820, 560], [700, -900, 520], [1050, -760, 600], [-1150, -1250, 720], [120, -1900, 760], [900, -2200, 820], [-1500, -2300, 900], [1900, -1700, 800]].forEach(([x, z, s], i) => add(x, z, s, i));
  const homes = [];
  for (let i = 0; i < 64; i++) { const a = i * 2.4, r = 9200 * Math.sqrt((i + 1) / 64), x = -9200 + Math.sin(a) * r * 1.05, z = -2400 + Math.cos(a) * r * .62; if (Math.hypot(x + 9200, (z + 2400) * 1.4) > 2600 && Math.hypot(x + 560, z + 1500) > 1500) homes.push({ x, z, s:1.1 + .35 * rnd(i), a:rnd(i + 2) * 6.3, r:500, color:['#ffffff', '#ffe9d6', '#f1efe4', '#ffdcc4'][i % 4] }); }
  for (let i = 0; i < 415; i++) { const x = -36000 + rnd(i) * 80000, z = -26000 + rnd(i + 91) * 56000; if (Math.hypot(x, z) > 3300 && Math.hypot(x + 9200, (z + 2400) * 1.4) > 3400) add(x, z, 902 + 700 * rnd(i + 4), i); }
  trees.forEach((list, i) => { crowd(shapes.trees[i], solid, list.filter(q => q.s < 901), .02, 1).castShadow = false; crowd(shapes.trees[i + 2], solid, list.filter(q => q.s > 901), .02, 1, 900).castShadow = false; });
  crowd(shapes.house, solid, homes, .02, 1, 900);
  crowd(shapes.church, solid, [{ x:-9200, z:-2300, s:1, a:-.35, r:1500 }], .02, 1, 900);

  let last = 0;
  const settle = n => {
    if (n === last) return;
    last = n;
    const scale = shared.spot.value.z;
    small.forEach((m, i) => { m.visible = n < [400, 270, 40, 270][i]; }); wide.visible = n < 1200;
    const far = n > 60; small[0].geometry = far ? shapes.thin : shapes.fine;
    for (const { m, list, flat, splay, from, upto, deep } of sets) {
      if (!(m.visible = n > from && n < upto && deep * scale < 85)) continue; // wat helemaal in de nevel staat, hoeft niet
      list.forEach(({ x, z, s, a, r }, i) => {
        // Afstand tot de as van het lijf. Bij de neus is het smal, want de kop hangt boven de grond.
        const u = clamp((x * AX + z * AZ) / n), d = Math.hypot(x - AX * u * n, z - AZ * u * n), half = n * .19 * smooth(.05, .45, u);
        const under = smooth(half + r * .55, half - r * .35, d), near = z * scale > 5.5 ? 0 : z > 0 && x > -.2 * n && from ? 1 - smooth(.34, .5, s * scale) : 1, y = mix(1, flat, under), out = mix(1, splay, under);
        // Vooraan staan alleen bomen die klein genoeg zijn om hem niet te bedekken.
        O.position.set(x, 0, z); O.rotation.set(0, a, 0); O.scale.set(s * out, s * y, s * out).multiplyScalar(near); O.updateMatrix(); m.setMatrixAt(i, O.matrix);
      });
      m.instanceMatrix.needsUpdate = true;
    }
  };
  return { settle, cull, can:pourer, loose };
}
