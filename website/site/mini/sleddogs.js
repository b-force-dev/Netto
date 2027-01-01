// Een expeditieslee met sledehonden op het Antarctische ijs. De voorste hond staat altijd vooraan; elke hond erbij schuift de slee verder naar achteren, over het slingerende spoor.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { baking, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { V, clamp } from '../worlds.js';
import { mood } from './growth.js';
import { glide, tamed } from './flow.js';
import { smooth } from './diorama.js';
import { portions } from './portions.js';

/* ---------- hond ----------
   Voorkant naar +z, poten op y = 0. Kleur [vacht, licht]: 1 = eigen kleur, 0 = wit, daarboven donkerder.
   Gewrichten: 0 lijf, 1 staart, 2 kop. */
const COAT=[1,1,0], WHITE=[0,1,0], DARK=[1.6,1,0], INK='#15121a';
const BIG=1.13, on=(dy,dz)=>(x,y,z)=>[x*BIG,1.6+(y-1.6)*BIG+dy,1+(z-1)*BIG+dz], big=l=>l.map(v=>v*BIG);
function head(c,dy,dz,fine) {
  const o={ bone:2 }, p=on(dy,dz), blot=(at,r,k,q)=>c.paint(p(...at),big(r),k,q);
  c.ball(p(0,1.69,.98),big([.19,.165,.21]),{...o,k:.09}).ball(p(.108,1.60,1.03),big([.112,.12,.14]),{...o,both:true,k:.08})
    .limb(p(0,1.615,1.13),p(0,1.58,1.365),.108*BIG,.074*BIG,{...o,k:.055}).ball(p(0,1.525,1.22),big([.066,.044,.14]),{...o,k:.035})
    .limb(p(.112,1.80,.95),p(.148,2.03,.925),.085*BIG,.010,{...o,both:true,k:.045});
  if (fine) c.ball(p(.130,1.89,1.007),big([.035,.095,.038]),{...o,both:true,cut:true,k:.02,rot:[-.1,0,-.14]}).ball(p(.075,1.70,1.165),big([.035,.028,.03]),{...o,both:true,cut:true,k:.04});
  blot([0,1.56,1.28],[.13,.10,.24],WHITE,{ soft:.35 }); blot([.15,1.59,1.05],[.10,.12,.15],WHITE,{ both:true,soft:.35 }); blot([.066,1.772,1.14],[.028,.018,.05],WHITE,{ both:true,soft:.5,power:.6 }); blot([.082,1.712,1.18],[.042,.030,.05],DARK,{ both:true,soft:.5,power:.9 });
  blot([0,1.74,1.13],[.026,.12,.09],DARK,{ soft:.5,power:.8 }); blot([0,1.86,.95],[.15,.07,.14],DARK,{ soft:.6,power:.6 }); blot([.142,1.96,.93],[.05,.07,.06],DARK,{ both:true,soft:.5,power:.7 });
}
function stand(c,fine) {
  c.ball([0,1.02,.32],[.29,.35,.48]).ball([0,1.06,-.2],[.25,.27,.46]).ball([0,1.08,-.60],[.255,.28,.32]).ball([0,1.0,.66],[.22,.29,.22])
    .limb([0,1.17,.58],[0,1.55,.90],.27,.20,{k:.12}).ball([0,1.38,.84],[.24,.25,.19],{k:.1});
  // Voorpoten: de ene iets naar voren.
  for (const [s,z] of [[1,.10],[-1,-.06]]) {
    c.ball([s*.185,.94,.52],[.115,.25,.17],{k:.08}).tube([[s*.18,.78,.50],[s*.175,.43,.50+z*.5],[s*.172,.11,.52+z]],[.105,.070,.058],{k:.05}).ball([s*.172,.058,.585+z],[.082,.056,.118],{k:.035});
  }
  for (const [s,z] of [[1,-.08],[-1,.10]]) {
    c.ball([s*.175,.90,-.60],[.135,.28,.23],{k:.09}).tube([[s*.185,.78,-.55],[s*.19,.60,-.55+z*.4],[s*.18,.36,-.87+z],[s*.175,.10,-.80+z]],[.135,.098,.052,.054],{k:.05}).ball([s*.175,.057,-.735+z],[.078,.055,.112],{k:.035});
  }
  c.tube([[0,1.24,-.84],[.01,1.43,-1.0],[.03,1.60,-.97],[.07,1.69,-.79],[.11,1.62,-.60]],[.125,.14,.14,.125,.06],{ bone:1,k:.06 });
  c.paint([0,.70,.05],[.20,.16,.75],WHITE,{ soft:.4 }).paint([0,1.12,.98],[.17,.30,.20],WHITE,{ soft:.4 })
    .paint([.18,.22,.56],[.15,.36,.26],WHITE,{ both:true,soft:.35 }).paint([.18,.20,-.8],[.15,.32,.26],WHITE,{ both:true,soft:.35 }).paint([.10,1.58,-.58],[.12,.13,.13],WHITE,{ soft:.5 }).paint([0,1.05,-.92],[.14,.2,.08],WHITE,{ soft:.5 })
    .paint([0,1.36,-.1],[.20,.17,.85],DARK,{ soft:.6,power:.8 }).paint([0,1.46,-1.09],[.10,.22,.12],DARK,{ soft:.6,power:.6 });
  head(c,-.05,.03,fine);
}
function sit(c,fine) {
  c.ball([0,.36,-.42],[.30,.33,.33]).limb([0,.52,-.32],[0,1.0,.10],.30,.285,{k:.12}).ball([0,.98,.20],[.255,.32,.24]).limb([0,1.14,.14],[0,1.58,.38],.25,.195,{k:.12}).ball([0,1.38,.32],[.235,.25,.18],{k:.1})
    .ball([.235,.32,-.20],[.145,.27,.32],{ both:true,k:.08 }).limb([.27,.12,-.32],[.275,.09,.08],.085,.07,{ both:true,k:.05 }).ball([.275,.057,.14],[.082,.055,.115],{ both:true,k:.035 })
    .ball([.17,.88,.22],[.11,.24,.15],{ both:true,k:.08 }).tube([[.165,.76,.26],[.155,.42,.31],[.15,.11,.34]],[.102,.070,.058],{ both:true,k:.05 }).ball([.15,.058,.40],[.080,.056,.115],{ both:true,k:.035 })
    .tube([[0,.20,-.70],[.14,.15,-.92],[.38,.15,-.96],[.58,.14,-.80]],[.09,.13,.14,.07],{ bone:1,k:.06 });
  c.paint([0,1.05,.42],[.17,.34,.17],WHITE,{ soft:.4 }).paint([.155,.22,.36],[.13,.40,.2],WHITE,{ both:true,soft:.35 }).paint([.28,.05,.08],[.14,.09,.24],WHITE,{ both:true,soft:.4 }).paint([.55,.14,-.80],[.13,.12,.13],WHITE,{ soft:.5 })
    .paint([0,1.05,-.26],[.20,.6,.20],DARK,{ soft:.6,power:.8 });
  head(c,.05,-.52,fine);
}

// Loopt vanaf een punt naar binnen tot vlak boven de huid. Zo ligt het tuig er strak omheen en zitten de ogen op hun plek.
function touch(c,from,to,off=.016) {
  const a=V(...from), d=V(...to).sub(a), len=d.length(); d.normalize(); let s=0;
  for (let i=0;i<60&&s<len;i++) { const e=c.distance(a.x+d.x*s,a.y+d.y*s,a.z+d.z*s)-off; if (e<.002) break; s+=Math.max(.003,e*.8); }
  return a.addScaledVector(d,s).toArray();
}
// Andersom: van binnen naar buiten, tot net op de vacht. Zo haakt een riem nooit achter de kop.
function onto(c,from,[dx,dy,dz],off=.034) {
  let s=.05; for (let i=0;i<60;i++) { const e=off-c.distance(from[0]+dx*s,from[1]+dy*s,from[2]+dz*s); if (e<.002) break; s+=Math.max(.003,e*.8); }
  return [from[0]+dx*s,from[1]+dy*s,from[2]+dz*s];
}
function band(c,mid,tilt,n,sides,r=.021) {
  const pts=[]; for (let i=0;i<n;i++) { const a=i/n*Math.PI*2, y=Math.cos(a); pts.push(onto(c,mid,[Math.sin(a),y*Math.cos(tilt),-y*Math.sin(tilt)])); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),true),n*2,r,sides,true);
}
const STRAP='#a53a2c', LEATHER='#6b3a22';
function harness(c,sitting,sides) {
  const n=sides>4?28:sides>3?16:8, L=[], add=(g,k=STRAP)=>L.push([g,k]);
  if (sitting) add(band(c,[0,1.18,.22],.62,n,sides)); else {
    add(band(c,[0,1.24,.66],.78,n,sides)); add(band(c,[0,1.02,.10],0,n,sides));
    if (sides>3) for (const s of [-1,1]) { const pts=[]; for (let i=0;i<=8;i++) { const z=.52-i*.168; pts.push(onto(c,[0,1.08,z],[s,0,0])); } pts.push([s*.05,1.10,-1.0]); add(wire(pts,.019,sides,28)); }
  }
  return L;
}
function face(c,dy,dz,fine) {
  const L=[], own={ bone:2,gloss:1 }, seg=fine?14:8, p=on(dy,dz), add=(g,k,o)=>L.push([g,k,o]);
  for (const s of [-1,1]) {
    const q=touch(c,p(s*.105,1.708,1.6),p(s*.075,1.708,.8),0), e=(dx,dy,dz,a,b,d,turn=[0,s*.3,0],n=seg)=>orb(q[0]+dx,q[1]+dy,q[2]+dz,a,b,d,turn,n);
    add(e(0,0,-.012,.045,.037,.033,[0,s*.35,-s*.22]),INK,{ bone:2,gloss:.6 }); add(e(0,0,-.003,.033,.031,.032),'#6b3a14',own); add(e(0,0,.014,.018,.020,.017),INK,own);
    if (fine) add(e(.011,.012,.025,.0065,.0065,.004,[0,0,0],6),[4,4,4],{ bone:2 });
  }
  add(orb(...p(0,1.612,1.428),.052,.040,.038,[-.15,0,0],seg),INK,{ bone:2,gloss:.7 });
  if (fine) {
    const lip=(x,y,z)=>touch(c,p(x*2.4,y,z+.12),p(0,y+.01,z-.12),.002);
    add(wire([p(0,1.59,1.442),p(0,1.558,1.436)],.006),INK,{ bone:2 }); add(wire([lip(-.10,1.545,1.18),lip(-.080,1.53,1.29),lip(-.035,1.545,1.385),p(0,1.556,1.434),lip(.035,1.545,1.385),lip(.080,1.53,1.29),lip(.10,1.545,1.18)],.0065,6,30),INK,{ bone:2 });
  }
  return L;
}
const LOW=.12;
/* detail 0 = van dichtbij, 1 = halverwege, 2 = ver weg. */
function* hound(sitting,detail) {
  const c=new Clay(COAT,.09), fine=detail===0;
  (sitting?sit:stand)(c,fine);
  const dy=sitting?.05:-.05, dz=sitting?-.52:.03;
  if (detail<2) c.rough((x,y,z)=>{
    const far=Math.sqrt(x*x+(y-1.6-dy)**2+(z-1.25-dz)**2), calmer=smooth(.16,.42,far)*smooth(.12,.7,y);
    return calmer*((noise(x*9+7,y*9+3,z*4.5+3)-.45)*.030+(fine?(noise(x*22,y*19+9,z*9)-.5)*.018:0));
  });
  const skin=yield* c.sculpt({ cell:[.031,.055,.105][detail],box:sitting?[-.6,-.06,-1.25,.8,2.2,1.05]:[-.6,-.06,-1.4,.6,2.2,1.6],floor:0,shade:.8,soft:.05 });
  yield;
  // Vachtkleur, lengte van het haar en "eigen kleur" per punt.
  const list=detail===2?harness(c,sitting,3):[...harness(c,sitting,fine?6:4),...face(c,dy,dz,fine)];
  yield; if (detail===2) list.push([new THREE.OctahedronGeometry(.05).translate(0,1.6+dy,1.44+dz),INK,{ bone:2 }]);
  const g=join([[skin],...list]), { color:C,position:P,skinIndex:I,skinWeight:W }=g.attributes, n=P.count, own=skin.attributes.position.count, bend=new Float32Array(n*2), fur=new Float32Array(n*3);
  for (let i=0;i<n;i++) { if (i%3000===2999) yield;
    for (let q=0;q<4;q++) { const b=I.getComponent(i,q); if (b) bend[i*2+b-1]+=W.getComponent(i,q); }
    if (i>=own) { fur[i*3+2]=1; continue; }
    const x=P.getX(i), y=P.getY(i), z=P.getZ(i), r=C.getX(i), l=C.getY(i), snout=Math.sqrt(x*x+(y-1.6-dy)**2+(z-1.32-dz)**2);
    fur[i*3]=clamp(r/Math.max(l,.02),0,1.6); fur[i*3+1]=(.12+.88*smooth(.14,.5,snout))*(.18+.82*smooth(.1,.8,y))*(y-dy>1.8&&z-dz>.6?.25:1); C.setXYZ(i,l,l,l);
  }
  // Stevige honden: iets kortere poten onder hetzelfde lijf.
  if (!sitting) for (let i=0;i<n;i++) { const y=P.getY(i); P.setY(i,y>.6?y-LOW:y*(.6-LOW)/.6); }
  g.setAttribute('aBend',new THREE.BufferAttribute(bend,2)); g.setAttribute('aFur',new THREE.BufferAttribute(fur,3)); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight');
  return g;
}

/* Vacht in lagen (dichtbij) of alleen met haartjes in de kleur (verder weg). Ademen, rondkijken en kwispelen gebeurt op de videokaart. */
const HAIR=`float fh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float fn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
function pelt(time,layers,neck,key) {
  const m=matte({ roughness:.88 }), base=m.onBeforeCompile, L=layers.toFixed(1), at=neck.map(v=>v.toFixed(2)).join();
  const turn=`float ph=aDog*2.399, look=aDog<.5?.42+.10*sin(uT*.35):.55*sin(uT*.23+ph*1.7)*smoothstep(-.2,.5,sin(uT*.31+ph)), nod=.07*sin(uT*.5+ph*1.3);
    float yaw=look*aBend.y, nd=nod*aBend.y, wag=.16*sin(uT*(2.2+fract(ph)*2.)+ph)*aBend.x;
    mat2 ry=mat2(cos(yaw),-sin(yaw),sin(yaw),cos(yaw)), rx=mat2(cos(nd),sin(nd),-sin(nd),cos(nd)), rw=mat2(cos(wag),sin(wag),-sin(wag),cos(wag));\n`;
  m.onBeforeCompile=sh=>{
    base(sh); sh.uniforms.uT=time;
    sh.vertexShader='attribute vec2 aBend; attribute vec3 aFur; attribute float aDog; uniform float uT; varying vec3 vFur,vKind; varying float vLayer;\n'+sh.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+turn+'vec3 rest=objectNormal; objectNormal.yz=rx*objectNormal.yz; objectNormal.xz=ry*objectNormal.xz; objectNormal.xy=rw*objectNormal.xy;')
      .replace('#include <color_vertex>',`vColor=vec3(1.); vColor=color; if (aFur.z<.5) { vec3 coat=instanceColor*(1.-.62*max(0.,aFur.x-1.)); vColor*=mix(vec3(.90,.87,.82),coat,min(aFur.x,1.)); }`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vLayer=${layers>1?`mod(float(gl_InstanceID),${L})/${L}`:'0.'}; vFur=position; vKind=aFur;
        transformed+=normalize(rest+vec3(0.,-.75,-.75)*(vLayer+.15))*vLayer*.082*aFur.y;
        float air=.016*sin(uT*1.9+ph)*smoothstep(.75,.0,abs(position.z-.1))*(1.-aBend.y)*(1.-aBend.x)*smoothstep(.4,.8,position.y); transformed.xy+=vec2(position.x*2.,-.4)*air*vec2(1.,step(position.y,1.));
        vec3 nk=vec3(${at}); transformed-=nk; transformed.yz=rx*transformed.yz; transformed.xz=ry*transformed.xz; transformed+=nk;
        transformed-=vec3(0.,1.2,0.); transformed.xy=rw*transformed.xy; transformed+=vec3(0.,1.2,0.);`);
    sh.fragmentShader='varying vec3 vFur,vKind; varying float vLayer;\n'+HAIR+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if (vKind.z<.5) {
        vec3 q=vFur+vec3(0.,.75,.75)*vLayer*.055; float strand=fn(q*vec3(66.,17.,24.)+200.), tuft=fn(q*vec3(19.,6.,8.)+90.);
        if (vLayer>.01&&(vKind.y<.05||strand*.62+tuft*.38<.25+vLayer*.5)) discard;
        diffuseColor.rgb*=(.72+.5*strand)*(${layers>1?'.72+.46*vLayer':'.96'})*(.84+.32*tuft);
      } else if (vLayer>.01) discard;`);
  };
  m.customProgramCacheKey=()=>'sledehond'+key; return m;
}

/* ---------- slee ----------
   Lange glijders met een opgekrulde neus, daarop kisten, zakken en ski's. Voorkant naar +z, neus op z = 0. */
const ASH='#b98a55', PALE='#d8b27a', CANVAS='#a99a78', ROPE='#e2d3ae', CRATE='#c39a62';
function* sledge() {
  const sack=new Clay(CANVAS,.10); sack.ball([-.21,.83,-2.86],[.25,.30,.33]).ball([-.20,1.12,-2.80],[.09,.07,.09],{k:.09}).ball([-.20,1.21,-2.80],[.115,.05,.115],{k:.05}).rough((x,y,z)=>.016*Math.sin(x*17+y*6)+.012*Math.sin(z*14+y*11));
  const two=new Clay('#8f7f62',.10); two.ball([.225,.81,-2.93],[.24,.27,.36]).ball([.235,1.07,-2.98],[.09,.07,.09],{k:.09}).ball([.235,1.15,-2.98],[.11,.05,.11],{k:.05}).rough((x,y,z)=>.016*Math.sin(x*15+y*8+1)+.012*Math.sin(z*16+y*9));
  const sacks=[[yield* sack.sculpt({ cell:.045,box:[-.56,.45,-3.3,.12,1.35,-2.45],shade:.7 })],[yield* two.sculpt({ cell:.045,box:[-.1,.45,-3.4,.56,1.3,-2.5],shade:.7 })]];
  return yield* baking((g,{ box,rod,curve,disc,ball,ring })=>{
  const s=m=>shine(m,.35), W=.46;
  for (const x of [-W,W]) {
    const run=s(curve(g,ASH,[[x,.035,-3.75],[x,.035,-2.6],[x,.035,-1.2],[x,.05,-.55],[x,.17,-.17],[x,.40,.02],[x*.96,.58,-.06]],.042)); run.scale.x=1;
    s(curve(g,ASH,[[x,.50,-3.62],[x,.50,-2.2],[x,.50,-.9],[x*.98,.55,-.35],[x*.96,.58,-.06]],.030));
    for (const z of [-3.4,-2.62,-1.84,-1.06]) { s(rod(g,PALE,[x,.04,z],[x*.93,.5,z],.034)); rod(g,ROPE,[x*.94,.44,z],[x*.93,.52,z],.046); }
  }
  s(curve(g,ASH,[[-W*.96,.58,-.06],[-.28,.60,.06],[0,.61,.10],[.28,.60,.06],[W*.96,.58,-.06]],.036));
  for (const z of [-3.4,-2.62,-1.84,-1.06]) s(rod(g,PALE,[-W,.48,z],[W,.48,z],.030));
  for (const x of [-.33,-.165,0,.165,.33]) s(box(g,PALE,x,.525,-2.1,.115,.03,3.0,.012));
  // Vier voorraadkisten met een rond deksel, twee aan twee.
  for (const [z,h] of [[-1.13,.50],[-2.02,.50]]) for (const x of [-.215,.215]) {
    box(g,CRATE,x,.545+h/2,z,.405,h,.80,.018);
    for (const e of [-.33,.33]) box(g,'#a87d49',x,.545+h/2,z+e,.417,h+.012,.055,.01);
    shine(disc(g,'#c9ced2',x,.552+h,z,.135,.022),.75); shine(ring(g,'#8d949a',x,.565+h,z,.10,.008),.6).rotation.x=Math.PI/2;
  }
  // Achterop: zakken met een dichtgeknoopte hals, bovenop de opgerolde tent.
  ring(g,ROPE,-.20,1.165,-2.80,.088,.016).rotation.x=Math.PI/2; ring(g,ROPE,.235,1.105,-2.98,.088,.016).rotation.x=Math.PI/2;
  const roll=disc(g,'#4f6b5a',0,1.225,-1.98,.165,.98,.165,28); roll.rotation.z=Math.PI/2;
  for (const x of [-.40,.40]) { const r=ring(g,'#3d5447',x*1.225,1.225,-1.98,.10,.012); r.rotation.y=Math.PI/2; const t=ring(g,LEATHER,x*.72,1.225,-1.98,.168,.018); t.rotation.y=Math.PI/2; }
  // Sjortouw over de kisten.
  for (const z of [-.90,-1.36,-2.28]) curve(g,ROPE,[[-W,.5,z],[-.445,.80,z],[-.435,1.055,z],[0,1.068,z],[.435,1.055,z],[.445,.80,z],[W,.5,z]],.015);
  // Ski's langs de zijkant en een duwbeugel achterop.
  for (const [x,y] of [[.505,.72],[.505,.84]]) { shine(curve(g,'#8a5226',[[x,y,-3.55],[x,y,-2.2],[x,y,-1.0],[x,y+.02,-.55],[x,y+.13,-.28]],.022),.5).scale.y=1; }
  for (const x of [-W,W]) s(rod(g,ASH,[x,.06,-3.42],[x*.92,1.36,-3.72],.030));
  s(rod(g,ASH,[-W*.92,1.36,-3.72],[W*.92,1.36,-3.72],.036)); s(rod(g,PALE,[-W*.96,.86,-3.60],[W*.96,.86,-3.60],.022));
},sacks);
}

/* ---------- ijsvlakte en spoor ----------
   u = plek op het scherm, d = afstand naar achteren. Zo blijft de slinger tot aan de horizon in beeld. */
const EYE=15, NEAR=2.6, FAR=112;
const wide=d=>(EYE+d)/EYE;
const lift=(x,d)=>.55*smooth(5,40,d)+3.1*smooth(18,FAR,d)+(noise(x*.10+4,2,d*.10)-.5)*1.1*smooth(9,30,d)+(noise(x*.5,7,d*.32)-.5)*.06;
const height=(x,z)=>lift(x,NEAR-z);
// De slinger: van linksvoor naar rechtsachter, en dan in steeds langere bochten naar de horizon.
const KEYS=[[-4,-3.3],[0,-1.75],[3.2,.35],[7.5,1.9],[13,1.55],[21,-1.0],[31,-1.9],[36,1.9],[42,-2.3],[49,2.5],[57,-2.5],[66,2.5],[77,-2.3],[90,1.7],[104,-.1]];
const TRAIL=(()=>{
  const line=new THREE.CatmullRomCurve3(KEYS.map(([d,u])=>V(u*wide(d),0,NEAR-d)),false,'centripetal'), pts=line.getSpacedPoints(1400); let start=0;
  pts.forEach((p,i)=>{ p.y=height(p.x,p.z); if (Math.abs(p.z-NEAR)<Math.abs(pts[start].z-NEAR)) start=i; });
  return { pts:pts.slice(start),step:line.getLength()/1400 };
})();
const spot=(s,out=V())=>{ const { pts,step }=TRAIL, k=clamp(s/step,0,pts.length-1.001), i=Math.floor(k); return out.copy(pts[i]).lerp(pts[i+1],k-i); };
const LONG=(TRAIL.pts.length-2)*TRAIL.step;

function* plain() {
  const U=96, D=140, pos=[], rgba=[], idx=[], c=new THREE.Color(), hi=new THREE.Color('#f7fbff'), lo=new THREE.Color('#a9cfe6'), far=new THREE.Color('#8fc4d6');
  for (let j=0;j<=D;j++) for (let i=0;i<=U;i++) { if (!i&&j%8===7) yield;
    const q=j/D, d=-11+(FAR+11)*q**2.1, u=(i/U*2-1)*8.2, x=u*wide(d), y=lift(x,d);
    pos.push(x,y,NEAR-d);
    const slope=(lift(x+.12,d)-lift(x-.12,d))/.24+(lift(x,d+.12)-y)/.12*.4, n=noise(x*1.3,3,d*.8);
    c.copy(lo).lerp(hi,clamp(.74+slope*2.2+(n-.5)*.35)).lerp(far,.55*smooth(20,FAR,d));
    const side=smooth(-4.9,-2.4,u)*smooth(8.0,4.4,u), front=smooth(-10.8,-6.5,d);
    rgba.push(c.r,c.g,c.b,side*front*(1-.5*smooth(40,FAR,d)));
    if (i<U&&j<D) { const a=j*(U+1)+i, b=a+U+1; idx.push(a,a+1,b,a+1,b+1,b); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(rgba,4)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Een strook langs het spoor; de volgorde loopt van voor naar achter, zodat we er een deel van kunnen tonen.
function strip(ring,step=.25) {
  const pos=[], idx=[], n=ring.length, a=V(), b=V(), M=Math.floor(LONG/step);
  for (let i=0;i<=M;i++) {
    spot(i*step,a); spot(i*step+.2,b); const dx=b.x-a.x, dz=b.z-a.z, l=Math.hypot(dx,dz)||1, sx=-dz/l, sz=dx/l;
    for (const [r,y] of ring) { const x=a.x+sx*r, z=a.z+sz*r; pos.push(x,(y>.3?a.y:height(x,z))+y,z); }
    if (i<M) for (let j=0;j<n-1;j++) { const p=i*n+j; idx.push(p,p+1,p+n,p+1,p+n+1,p+n); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const per=(n-1)*6; g.userData.show=(from,to)=>{ const i=Math.max(0,Math.round(from/step)), j=Math.min(M,Math.round(to/step)); g.setDrawRange(i*per,Math.max(0,j-i)*per); };
  return g;
}
const round=(r,y,n=6)=>[...Array(n+1)].map((_,i)=>{ const a=-i/n*Math.PI*2; return [Math.cos(a)*r,y+Math.sin(a)*r]; });

// Stuifsneeuw: zachte vlokjes die laag over het ijs trekken.
function drift(parent,time) {
  const n=260, g=new THREE.BufferGeometry(), seed=new Float32Array(n*3); for (let i=0;i<n*3;i++) seed[i]=noise(i*1.71,i*.37,3)*7.31%1;
  g.setAttribute('position',new THREE.BufferAttribute(seed,3));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ uT:time },
    vertexShader:`uniform float uT; varying float vA; void main(){ vec3 s=position; float d=-2.+s.z*26., k=(15.+d)/15., u=fract(s.x+uT*(.035+.03*s.y))*2.-1.;
      vec3 p=vec3(u*5.6*k,.06+s.y*s.y*2.6+.12*sin(uT*.9+s.x*40.),2.6-d); vA=(1.-u*u)*(.30+.45*(1.-s.y)); vec4 v=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*v; gl_PointSize=(1.+2.*fract(s.x*17.))*projectionMatrix[1][1]*22./-v.z; }`,
    fragmentShader:'varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(1.,1.,1.,vA*smoothstep(1.,.1,r)); }' }));
  m.frustumCulled=false; m.renderOrder=3; parent.add(m);
}

const EXACT=160, STEP=2.2, MOST=2*Math.floor((LONG-7)/STEP), SIDE=.56, FURS=6, CLOSE=5, MID=22;
const COATS=['#4a4c55','#8b5a36','#2a2930','#c9b08a','#6c6a6b','#39363c','#a5744a','#85888f','#e6dac3','#54433b'];
// Voorop loopt één hond, daarachter steeds twee naast elkaar.
const row=i=>Math.ceil(i/2), seat=i=>i%9===3||i%14===11;

const stock=portions({ ice:plain,near:()=>hound(false,0),nearSit:()=>hound(true,0),mid:()=>hound(false,1),midSit:()=>hound(true,1),far:()=>hound(false,2),sled:sledge });
export function* sledDogs(root,kit) {
  mood(root,{ sky:1.45,key:3.1,rim:2.2,skyColor:'#e6f4ff',groundColor:'#7fa6bd',keyColor:'#ffe2b8',rimColor:'#a9e2ff',from:[-8,6,5] });
  const shapes=stock();
  const world=kit.group(root,0,-1.9,0), time={ value:0 };
  const ice=kit.mesh(world,shapes.ice,new THREE.MeshStandardMaterial({ vertexColors:true,transparent:true,roughness:.85,color:'#ccd8e4' })); ice.renderOrder=-2;
  const groove=new THREE.MeshStandardMaterial({ color:'#7fb0d2',transparent:true,opacity:.55,roughness:1,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:THREE.DoubleSide });
  const cuts=[]; for (const x of [-.46,.46]) { const m=kit.mesh(world,strip([[x-.055,.012],[x+.055,.012]]),groove); m.renderOrder=-1; m.frustumCulled=false; cuts.push(m); yield; }
  const rope=kit.mesh(world,strip(round(.026,.62),.1),matteRope()); rope.frustumCulled=false; yield;
  const team=[[shapes.near,CLOSE,FURS,[0,1.24,.78]],[shapes.nearSit,CLOSE,FURS,[0,1.40,.28]],[shapes.mid,MID,1,[0,1.24,.78]],[shapes.midSit,MID,1,[0,1.40,.28]],[shapes.far,MOST,1,[0,1.24,.78]]].map(([geo,most,layers,neck],i)=>{
    const g=geo.clone(), ids=new THREE.InstancedBufferAttribute(new Float32Array(most*layers),1); g.setAttribute('aDog',ids);
    const b=kit.batch(world,g,pelt(time,layers,neck,i),most*layers); b.mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(most*layers*3),3); return { ...b,ids,layers };
  });
  const shade=blotMaterial('#1d4a72',.42), shadows=kit.batch(world,blotGeo(),shade,MOST+1), tugs=kit.batch(world,new THREE.CylinderGeometry(1,1,1,5).translate(0,.5,0),new THREE.MeshStandardMaterial({ color:'#c9b083' }),MOST); shadows.mesh.renderOrder=1;
  const sled=kit.group(world), tilt=kit.group(sled); kit.mesh(tilt,shapes.sled,matte());
  yield; const loose=emptyLine(world,kit); yield; drift(world,time);
  let goal=0, now=0, first=true, drawn=-1;
  const a=V(), b=V(), c=V(), up=V(0,1,0);
  // Plek van hond i: op het spoor, iets naar links of rechts.
  const place=i=>{ const s=row(i)*STEP, side=i?(i%2?-1:1)*SIDE:0; spot(s,a); spot(Math.max(0,s-.6),b); if (!s) { spot(.6,b); b.sub(a).negate().add(a); } b.sub(a).normalize(); return { s,x:a.x-b.z*side,z:a.z+b.x*side,yaw:Math.atan2(b.x,b.z)+(i?.10*Math.sin(i*2.7):0),pitch:-Math.asin(clamp(b.y,-1,1)),size:(i?.93+.10*Math.abs(Math.sin(i*1.9)):1.04) }; };
  const spots=[...Array(MOST)].map((_,i)=>{ const p=place(i); p.y=height(p.x,p.z); return p; });
  yield; const bow=n=>n<1?STEP*.95:(n>=1?row(Math.floor(n)-1)+(row(Math.ceil(n)-1)-row(Math.floor(n)-1))*(n-Math.floor(n)):0)*STEP+STEP*.95;
  function build() {
    const list=team.map(()=>[]), show=Math.min(MOST,Math.ceil(now-.001)), grown=i=>smooth(0,1,clamp(now-i));
    for (let i=0;i<show;i++) list[i<CLOSE?(seat(i)?1:0):i<MID?(seat(i)?3:2):4].push(i);
    team.forEach((t,k)=>{
      t.update(list[k].length*t.layers,(o,j)=>{ const i=list[k][Math.floor(j/t.layers)], p=spots[i]; t.ids.array[j]=i; o.position.set(p.x,p.y,p.z); o.rotation.order='YXZ'; o.rotation.set(p.pitch,p.yaw,0); o.scale.setScalar(p.size*Math.max(.001,grown(i))); return COATS[(i*7)%COATS.length]; });
      t.ids.needsUpdate=true;
    });
    const s=bow(now); spot(s,a); spot(s+3.3,b); c.copy(a).sub(b); sled.position.copy(a); sled.rotation.set(0,Math.atan2(c.x,c.z),0); tilt.rotation.x=-Math.atan2(c.y,Math.hypot(c.x,c.z));
    shadows.update(show+1,(o,i)=>{
      if (i===show) { o.position.copy(a).add(b).multiplyScalar(.5); o.position.x+=.45; o.position.y+=.06; o.rotation.y=sled.rotation.y; o.scale.set(1.25,1,2.5); return; }
      const p=spots[i], g=grown(i); o.position.set(p.x+.28,p.y+.045,p.z-.12); o.rotation.y=p.yaw; o.scale.set(.75*g,1,1.45*g);
    });
    tugs.update(show,(o,i)=>{
      const p=spots[i], g=grown(i), sy=Math.sin(p.yaw), cy=Math.cos(p.yaw), sat=seat(i), back=(sat?.45:1.0)*p.size; a.set(p.x-sy*back,p.y+(sat?.75:.98)*p.size,p.z-cy*back); spot(p.s+1.75,b); b.y+=.62; c.copy(b).sub(a);
      o.position.copy(a); o.quaternion.setFromUnitVectors(up,c.clone().normalize()); o.scale.set(.017,c.length()*g,.017);
    });
    rope.visible=now>.5; rope.geometry.userData.show(1.75,s-.1); cuts.forEach(m=>m.geometry.userData.show(s+.5,LONG));
    loose.visible=now<.5; tugs.mesh.visible=now>.5;
  }
  return {
    height:7.4,width:8.2,dir:[0,.30,1],look:[.15,-.15,0],halo:'#4fc9c4',
    set(n) { goal=n?Math.max(1,tamed(n,EXACT,MOST)):0; },
    update(t,dt) {
      time.value=t; now+=(goal-now)*(first?1:glide(dt,5)); if (Math.abs(goal-now)<.02) now=goal;
      // De gloed hoort achter de horizon, dus tekenen we hem voor het ijs.
      if (first) { const glow=root.parent.children.find(o=>o.isSprite); if (glow) { glow.renderOrder=-5; glow.position.set(24,8,-125); glow.scale.set(300,170,1); } first=false; }
      if (now!==drawn) { drawn=now; build(); }
    },
  };
}
const matteRope=()=>new THREE.MeshStandardMaterial({ color:'#c9b083',roughness:.9 });

// Zonder gok ligt er alleen een lege trekkoord met een paar losse tuigen in de sneeuw.
function emptyLine(parent,kit) {
  const g=kit.group(parent), L=[], p=V(), q=V(), on=(s,x)=>{ spot(s,p); spot(s+.2,q); const dx=q.x-p.x, dz=q.z-p.z, l=Math.hypot(dx,dz); const X=p.x-dz/l*x, Z=p.z+dx/l*x; return [X,height(X,Z)+.035,Z]; };
  const pts=[]; for (let i=0;i<=12;i++) pts.push(on(1.95-i*.088,.13*Math.sin(i*.9)*(i/12)));
  spot(2.0,p); pts.unshift([p.x,p.y+.59,p.z]); L.push([wire(pts,.024,6,90),'#c9b083']);
  for (const [s,x,turn] of [[-.0,.0,-.72],[.75,.78,-.62]]) {
    const [X,,Z]=on(s,x), lay=(list,loop)=>{ const c=list.map(([a,b])=>{ const u=X+a*Math.cos(turn)+b*Math.sin(turn), w=Z-a*Math.sin(turn)+b*Math.cos(turn); return V(u,height(u,w)+.03,w); }); L.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c,loop),44,.02,6,loop),STRAP]); };
    lay([[-.22,.42],[0,.55],[.21,.44],[.26,.16],[.05,.02],[-.20,.10]],true); lay([[-.21,.12],[-.30,-.22],[-.05,-.36],[.24,-.24],[.25,.14],[.04,.03]],true);
    lay([[-.27,-.12],[-.20,-.52],[-.06,-.80],[.0,-.98]],false); lay([[.25,-.10],[.20,-.45],[.10,-.74],[.0,-.98]],false);
  }
  kit.mesh(g,join(L),matte()); return g;
}
sledDogs.pieces=stock.pieces;
