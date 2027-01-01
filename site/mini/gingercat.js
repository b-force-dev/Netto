/* Een rode cyperse kat met witte sokken: ronde ogen, een klein snuitje en korte, zachte vacht. Hij ligt met de neus naar +z.
   De voorpoten zijn één vorm van schouder tot wantje; langs de rand van het wantje liggen zoveel teentjes als je wilt. */
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { slow } from '../slow.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { shadows } from './optics.js';

const GINGER='#e39a55', CREAM='#f8dfb9', WHITE='#f6e9d6', mix=(a,b,k)=>a+(b-a)*k, rgb=c=>new THREE.Color(c);

/* ---------- vacht ---------- */
const NOISE=`float ph(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float pn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float band(float s){ return smoothstep(.10,.75,s); }
  vec3 dark(vec3 c,float k){ return c*mix(vec3(1.),vec3(.66,.42,.28),clamp(k,0.,1.)); }\n`;
let kinds=0;
/* Korte pluche vacht in dunne lagen. Is een haartje kleiner dan een beeldpunt, dan wordt het vanzelf effen; zo komen er geen losse vlokken.
   fluff: haarlengte; grain: fijnheid; comb: ligrichting; bare: glsl, 0 = kaal; tint: glsl op vec3 c met plek p. */
export function plush({ fluff=.02, grain=130, comb=[0,-.5,-.4], layers=8, bare='1.', tint='', toes=null, rug=null }) {
  const m=matte({ roughness:.92 }), base=m.onBeforeCompile, key='pluche'+kinds++, v=`vec3(${comb.map(x=>x.toFixed(3)).join()})`;
  m.onBeforeCompile=(sh,r)=>{
    base(sh,r); Object.assign(sh.uniforms,toes,rug);
    sh.vertexShader=`${rug?'attribute vec3 rest; uniform float uBig;':'const float uBig=0.;'} varying vec3 vFur; varying float vLayer; ${toes?'uniform float uLayers,uMany;':`const float uMany=1., uLayers=${layers.toFixed(1)};`}\n`+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      { float id=float(gl_InstanceID), at=floor((id+.5)/uMany); vLayer=at/uLayers; vFur=${rug?'rest':'position'}${toes?'+(id-at*uMany)*vec3(3.1,1.7,2.3)':''}; transformed+=normalize(objectNormal+${v}*vLayer*.8)*vLayer*${fluff.toFixed(4)}${rug?'*(1.+2.6*uBig*(1.-smoothstep(.16,.45,color.b)))*(1.-.72*uBig*smoothstep(.16,.45,color.b))':''}*(1.-vGloss)*(${bare}); }`);
    sh.fragmentShader=(rug?'uniform float uBig; ':'const float uBig=0.; ')+'varying vec3 vFur; varying float vLayer;\n'+NOISE+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { vec3 p=vFur, q=(p-${v}*vLayer*${(fluff*.9).toFixed(4)})*vec3(1.,.50,1.)*${grain.toFixed(1)}/(1.+2.4*uBig); float far=smoothstep(.55,1.5,length(fwidth(q))), s=mix(pn(q+200.),.5,far);
      if (vLayer>.01&&s<.20+.50*vLayer) discard; vec3 c=diffuseColor.rgb; ${tint} diffuseColor.rgb=c*(.84+.20*vLayer)*(.93+.14*s); }`)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{ float e=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); totalEmissiveRadiance+=diffuseColor.rgb*(.05+.22*e*e); }');
  };
  m.customProgramCacheKey=()=>key; m.userData.layers=layers; shadows(m); return m;
}
export function casts(m,bare=()=>1) { let n=0; m.castShadow=true; m.onBeforeShadow=()=>{ n=m.count; m.count=Math.min(n,bare()); }; m.onAfterShadow=()=>{ m.count=n; }; return m; }
export function furry(parent,geo,material) { const n=material.userData.layers, m=new THREE.InstancedMesh(geo,material,n), one=new THREE.Matrix4(); for (let i=0; i<n; i++) m.setMatrixAt(i,one); m.frustumCulled=false; m.receiveShadow=true; parent.add(m); return casts(m); }

/* ---------- lijf, staart en kop ---------- */
const TORSO=`{ float w=pn(p*3.5)*1.6, flank=smoothstep(.20,.34,abs(p.x)+max(0.,-p.z)*.8+max(0.,p.y-.95)); float a=band(sin(p.z*13.+abs(p.x)*3.+w)*.5+.5)*smoothstep(.0,-.25,p.z), b=band(sin(p.y*17.-abs(p.x)*5.+w)*.5+.5)*smoothstep(-.25,.0,p.z); c=dark(c,(a*.8+b*.62)*flank*smoothstep(.06,.18,p.y)); }`;
const TAIL=`c=dark(c,band(sin(p.z*15.+p.x*3.+pn(p*5.)*1.2)*.5+.5)*.8+smoothstep(.02,.20,p.z)*.5);`;
const HEAD=`{ float w=pn(p*8.)*.9, x=abs(p.x); float m=band(cos(p.x*58.+w*.5-.45)*.5+.5)*smoothstep(.105,.150,p.y-x*.10)*smoothstep(.215,.14,x)*smoothstep(-.16,.0,p.z), k=band(sin((p.y+.32*(x-.2))*58.+w+1.2)*.5+.5)*smoothstep(.205,.25,x)*smoothstep(.07,.03,p.y)*smoothstep(-.17,-.12,p.y), r=band(sin(p.z*34.+w*1.5)*.5+.5)*smoothstep(-.02,-.10,p.z); c=dark(c,m*.9+k*.8+r*.7); }`;
// Kaal rond ogen, neus en mond, zodat daar geen haren overheen vallen.
const NAKED='smoothstep(.082,.118,length(vec2(abs(position.x)-.137,(position.y-.018)*1.02))+step(position.z,.05))*smoothstep(.030,.075,length(vec2(position.x,(position.y+.062)*1.1))+step(position.z,.2))*mix(.45,1.,smoothstep(.06,.16,length(position-vec3(0.,-.11,.30))))';
const skull=new Clay(GINGER,.06)
  .ball([0,.030,-.02],[.325,.236,.262]).ball([.190,-.060,.030],[.160,.138,.165],{ both:true,k:.08 }).ball([0,-.085,.180],[.130,.090,.115],{ k:.07 }).limb([0,.085,.205],[0,-.030,.282],.064,.040,{ k:.06 })
  .ball([.047,-.098,.272],[.061,.047,.056],{ both:true,k:.028,c:WHITE,edge:.05 }).ball([0,-.146,.240],[.050,.034,.050],{ k:.028,c:WHITE,edge:.04 })
  .paint([0,-.125,.27],[.140,.085,.16],WHITE,{ soft:.45 }).paint([.137,.020,.235],[.118,.108,.12],CREAM,{ both:true,soft:.35,power:.85 }).paint([0,-.215,.10],[.20,.10,.2],WHITE,{ soft:.5 }).paint([0,.02,.30],[.030,.10,.06],'#eeb47c',{ soft:.6,power:.6 });
// Waar de huid ligt, recht van voren gezien.
const skin=(x,y,off=0)=>{ let a=0, b=.6; for (let i=0; i<24; i++) { const m=(a+b)/2; if (skull.distance(x,y,m)<0) a=m; else b=m; } return [x,y,a+off]; };
function snout() { // neusje, kort kattenmondje en snorharen
  const n=new Clay('#dd8a80',.012); n.ball([.0135,.004,0],[.0155,.0105,.013],{ both:true }).ball([0,-.008,.003],[.0115,.0105,.012]);
  const at=skin(0,-.052), f=[[n.build({ cell:.0042,box:[-.036,-.026,-.02,.036,.022,.022],shade:.4 }).scale(1.16,1.16,1).translate(0,at[1],at[2]+.004),null,{ gloss:.45 }]], LINE='#9c5f50';
  for (const k of [-1,1]) { f.push([orb(k*.0165,at[1]-.004,at[2]+.0135,.0048,.0036,.003,[0,0,k*.5],8),'#6d3530'],[wire([skin(0,-.090,.0015),skin(k*.009,-.1000,.002),skin(k*.021,-.1068,.002),skin(k*.034,-.1064,.001)],.0021,5,12),LINE]);
    for (let i=0; i<6; i++) { const r=i%3, u=i/5, s=skin(k*(.052+.012*r),-.088-.010*(i>>1),.002), L=.25+.05*Math.sin(i*2.1); f.push([wire([s,[s[0]+k*L*.45,s[1]+.030-.030*u,s[2]+.040],[s[0]+k*L,s[1]+.030-.120*u,s[2]-.035]],.00155,4,9),'#fffdf8']); } }
  f.push([wire([skin(0,-.066,.001),skin(0,-.080,.001),skin(0,-.091,.001)],.0022,5,6),LINE]); return join(f);
}
// Een oor: een gebogen schelp met een ronde punt, van buiten rood en van binnen zachtroze met lichte haartjes.
function ear(k) {
  const H=14, S=13, pos=[], col=[], gl=[], idx=[], out=rgb(GINGER), rim=rgb('#c97a3c'), inn=rgb('#f0b3a2'), deep=rgb('#c97f72'), pale=rgb(CREAM), q=new THREE.Color(), n=S*2;
  for (let j=0; j<=H; j++) { const v=j/H, w=.130*Math.pow(1-v**1.8,.74)+.005, y=.275*v*(1-.06*v), lean=k*(.020*v+.030*v*v), cup=.070*(1-.75*v);
    for (let i=0; i<n; i++) { const front=i>=S, u=(front?2*S-1-i:i)/(S-1)*2-1, a=u*1.30, d=front?.013*(1-Math.abs(u)**4)*(1-v*.5):0, g=Math.sin(a)/Math.sin(1.30);
      pos.push(g*w*(front?.95:1)+lean,y-(front?.006*v:0),-cup*Math.cos(a)+d+.018*v); q.copy(front?deep:out); if (front) q.lerp(inn,clamp(v*1.6+.25)).lerp(pale,clamp(Math.abs(u)**3*1.1)); else q.lerp(rim,clamp(v*1.1-.2)*.7+.3*Math.abs(u)**6); col.push(q.r,q.g,q.b); gl.push(front?.55*(1-Math.abs(u)**4):0); } }
  for (let j=0; j<H; j++) for (let i=0; i<n; i++) { const a=j*n+i, b=j*n+(i+1)%n, c=a+n, d=b+n; idx.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(gl,1)); g.setIndex(idx); g.computeVertexNormals();
  return { shell:g,tuft:join([[orb(-k*.006,.050,-.030,.040,.058,.020,[0,0,k*.25],16),CREAM]]) };
}
const EYE=[.080,.078,.045], EYES=[-1,1].map(k=>({ k,at:[k*.137,.018,skin(.137,.018)[2]-.016],rot:[-.04,k*.34,k*.05] }));
const rims=()=>join(EYES.flatMap(({ k,at,rot })=>[[orb(at[0],at[1]-.0035,at[2]-.003,EYE[0]*1.06,EYE[1]*1.055,EYE[2]*.84,rot,44),'#4a2818']]));
const balls=()=>{ const g=EYES.map(({ at,rot })=>{ const s=new THREE.SphereGeometry(1,44,28), p=s.attributes.position; s.setAttribute('color',p.clone()); return [s.applyMatrix4(new THREE.Matrix4().compose(V(...at),new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),V(...EYE))),null]; }); return join(g); };
/* Het oog: lichtgroen naar amber, een donkere rand, een staande pupil en twee glimlichtjes. uLook: waar hij kijkt; uWide: hoe groot de pupil is. */
function gaze(uniforms) {
  const m=new THREE.MeshBasicMaterial(); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,uniforms); s.vertexShader='attribute vec3 color; varying vec3 vEye;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEye=color;');
    s.fragmentShader='varying vec3 vEye; uniform vec2 uLook; uniform float uWide,uShut;\n'+NOISE+s.fragmentShader.replace('#include <color_fragment>',`vec2 q=vEye.xy, g=q-uLook; float r=length(g), a=atan(g.y,g.x), f=pn(vec3(a*9.,r*2.,1.))*.6+pn(vec3(a*22.,r*3.,5.))*.4;
      vec3 c=mix(vec3(.66,.70,.20),vec3(.80,.47,.09),smoothstep(.25,.80,r)); c*=.72+.50*f; c=mix(c,c*vec3(.55,.38,.25),smoothstep(.55,.95,r)); c*=1.+.75*smoothstep(-.05,-.75,q.y); c*=mix(1.,.50,smoothstep(.25,.95,q.y));
      float d=length(vec2(g.x/mix(.30,.56,uWide),g.y/mix(.66,.72,uWide))); c=mix(c,vec3(.012,.008,.008),smoothstep(1.06,.94,d));
      c+=vec3(1.,.97,.90)*smoothstep(.195,.150,length((q-vec2(-.30,.36))*vec2(1.,.9)))*1.1+vec3(.55,.62,.70)*smoothstep(.13,.04,length(q-vec2(.34,-.34)))*.8; c=mix(c,vec3(.075,.032,.014),smoothstep(.775,.865,length(q)));
      if (uShut>.01) { float line=-.34+.34*q.x*q.x, up=mix(1.15,line,uShut)-q.y, lo=q.y-mix(-1.25,line,uShut*uShut); vec3 fur=mix(vec3(.80,.47,.22),vec3(.90,.62,.36),smoothstep(.9,.1,length(q-vec2(-.1,.1))))*(.90+.16*pn(vEye*vec3(26.,13.,26.))); float w=fwidth(q.y)*1.2+.02; c=mix(c,fur,smoothstep(w,-w,min(up,lo))); c=mix(c,vec3(.10,.045,.02),smoothstep(.085+w,.045,abs(up))*smoothstep(1.,.80,abs(q.x))*smoothstep(.0,.35,uShut)); } diffuseColor.rgb=c;`); }; m.customProgramCacheKey=()=>'kattenoog'; shadows(m); return m;
}
const torso=slow(function* () { const c=new Clay(GINGER,.12);
  c.ball([0,.42,-.55],[.55,.44,.74]).ball([0,.46,.0],[.41,.43,.36]).ball([.42,.27,-.88],[.29,.30,.42],{ both:true }).ball([.27,.36,.10],[.17,.28,.23],{ both:true }).limb([0,.62,.04],[0,.94,.24],.30,.23)
    .ball([0,.50,.245],[.21,.34,.13],{ c:WHITE,edge:.12,k:.10 }).slab([0,-.30,-.4],[3,.6,4],.02,{ cut:true,k:.04 }).paint([0,.62,.38],[.20,.40,.20],WHITE,{ soft:.5 });
  return join([[yield* c.sculpt({ cell:.058,box:[-.95,-.05,-1.5,.95,1.25,.60],floor:0,shade:.72 })]]); });
const tucked=slow(function* () { const c=new Clay(WHITE,.05); c.ball([.150,.085,.33],[.150,.095,.165],{ both:true }).ball([.150,.10,.18],[.14,.10,.16],{ both:true }).slab([0,-.30,-.4],[3,.6,4],.02,{ cut:true,k:.03 }); return join([[yield* c.sculpt({ cell:.036,box:[-.34,-.04,0,.34,.22,.54],floor:0,shade:.6 })]]); });
const tail=slow(function* () { const c=new Clay(GINGER,.06); c.tube([[0,0,0],[.34,-.01,.18],[.47,-.01,.55],[.44,.0,.90],[.28,.05,1.14]],[.115,.115,.11,.10,.075],{ k:.06 }); return join([[yield* c.sculpt({ cell:.046,box:[-.16,-.14,-.16,.62,.18,1.28],floor:-.11,shade:.55 })]]); });
const head=slow(function* () { return join([[yield* skull.sculpt({ cell:.0255,box:[-.42,-.28,-.34,.42,.36,.38],shade:.50 })]]); });
const bits=slow(function* () { const s=snout(); yield; const L=ear(-1), R=ear(1); yield; return { snout:s,ears:[L,R],rims:rims(),balls:balls() }; });
// Een teentje: zacht, rond en behaard, 1 breed, naar +z gericht met +y boven.
const toe=(n,m)=>{ const g=new THREE.SphereGeometry(1,n,m).rotateX(Math.PI/2), p=g.attributes.position, c=[], a=rgb(WHITE), b=rgb('#d9a77d'), q=new THREE.Color(); for (let i=0; i<p.count; i++) { const x=p.getX(i), y=p.getY(i), z=p.getZ(i); q.copy(a).lerp(b,clamp(.50*Math.abs(x)**3+.40*clamp(-y-.10))); c.push(q.r,q.g,q.b); p.setXYZ(i,x*.50*(1-.10*clamp(-z)),y*.52*(y<0?.85:1),z*(z>0?.60:.98)); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); return join([[g]]); };
const toes=slow(function* () { return [toe(11,8),toe(8,6),toe(6,4)]; });
export const PARTS=[torso,tail,head,bits,toes,tucked];

/* ---------- de voorpoot ---------- */
// De weg van borst naar buiten: over het kussen, de vensterbank en dan langs de muur omlaag. s = afstand langs die weg.
export const SILL=-.13, EDGE=1.16;
const PATH=(()=>{ const c=new THREE.CatmullRomCurve3([[.06,.30],[.22,.20],[.40,.055],[.56,-.07],[.72,SILL],[.92,SILL],[1.08,SILL],[EDGE+.055,SILL-.055],[EDGE+.11,SILL-.20],[EDGE+.12,SILL-.45],[EDGE+.12,SILL-1.2],[EDGE+.12,SILL-5.2]].map(([z,y])=>V(0,y,z)),false,'centripetal'); c.arcLengthDivisions=900; const L=c.getLength(), n=420, P=[]; for (let i=0; i<=n; i++) { const u=i/n; P.push([c.getPointAt(u),c.getTangentAt(u)]); } return { L,n,P }; })();
const A=V(), T=V(), N=V(), E=V();
function along(s) { const u=clamp(s/PATH.L)*PATH.n, i=Math.min(PATH.n-1,Math.floor(u)), f=u-i, a=PATH.P[i], b=PATH.P[i+1]; A.lerpVectors(a[0],b[0],f); T.lerpVectors(a[1],b[1],f).normalize(); N.set(0,T.z,-T.y); }

// Strepen over het been; de witte sok blijft effen. p.x = opzij, p.y = langs de poot.
export const SLEEVE=`{ float w=pn(p*vec3(2.6,4.,2.))*1.8, tuft=pn(p*vec3(13.,5.,9.)); c=dark(c,band(sin(p.y*mix(27.,11.,uBig)+w+abs(p.x)*mix(2.,1.1,uBig))*.5+.5)*.85*smoothstep(.04,.2,p.y)*(1.-smoothstep(.14,.42,c.b))); c*=mix(1.,.80+.40*tuft,.25+.75*uBig); }`;
export const WIDE=.108;
/* De rand van een wantje: een cirkel die bij meer tenen platter en breder wordt, met ronde hoeken. q = afstand langs de rand vanaf het midden vooraan. */
const shape=m=>mix(2,3.1,smooth(4,18,m)), WIDEST=2.02;
function hem(a,b,p) { const n=40, pts=[[0,b,0]], e=2/p; let sum=0; for (let i=1; i<=n; i++) { const t=i/n*Math.PI*.5*1.12, c=Math.cos(t), x=a*Math.sin(Math.min(t,Math.PI/2))**e, y=c>=0?b*c**e:-b*(-c)**e, l=pts[i-1]; sum+=Math.hypot(x-l[0],y-l[1]); pts.push([t>Math.PI/2?a*Math.sin(t)**e:x,y,sum]); } return pts; }
const span=(a,b,p)=>{ const h=hem(a,b,p); return 2*h[36][2]; };
/* Zo ligt één poot met m tenen: a en b zijn de halve breedte en lengte van het wantje, s en x het midden ervan, T de tenen.
   Tot 34 tenen is het één rij langs de rand, zodat het wantje steeds breder wordt. Daarna komen er rijen bovenop, als een rok met stroken. */
export function mitten(m,side) {
  const d=WIDE, one=34, tier=.19, p=shape(m), deep=a=>a<.3?a:.3+(a-.3)*.40+.52*Math.max(0,a-.62), fit=q=>{ let lo=.10, hi=6; for (let i=0; i<24; i++) { const a=(lo+hi)/2; if (span(a,deep(a),p)*mix(.78,1,smooth(2,12,m))<q) lo=a; else hi=a; } return lo; };
  const over=clamp(Math.log(Math.max(1,m)/one)/Math.log(520/one)), wide=fit(one*d); let a=m<=one?Math.max(.135,fit(m*d)):mix(wide,WIDEST,over), b=m<=one?Math.max(.14,deep(a)):mix(deep(wide),1.78,over), rows=[];
  const arc=k=>{ const A=a-k*tier*.55, B=b-k*tier; return B>.12?Math.floor(span(A,B,p)/d):0; }; let K=1, room=arc(0); if (m>one) while (room<m&&arc(K)) room+=arc(K++);
  let left=m; for (let k=0; k<K; k++) { const c=k===K-1?left:Math.min(left,Math.round(m*arc(k)/room)); rows.push(c); left-=c; }
  const x=Math.max(.235,a*1.03+.12), deepest=K*tier, s=Math.min(.70+b*1.02+.45*smooth(.6,1.4,a),4.35-b), list=[]; rows.forEach((c,k)=>{ const A=a-k*tier*.55, B=b-k*tier, step=c>1?(m>one?Math.min(d*1.5,span(A,B,p)/c):d):0; for (let j=0; j<c; j++) list.push({ f:(j-(c-1)/2)*step,A,B,k }); });
  return { a,b,p,s,x:x*side,sock:m<=one?0:deepest,T:list };
}
const norm=(now,x,y)=>(Math.abs(x/now.a)**now.p+Math.abs(y/now.b)**now.p)**(1/now.p), dome=(now,x,s)=>Math.sqrt(Math.max(0,1-norm(now,x,s-now.s)**3.2)), thick=a=>.100+.040*smooth(.15,.5,a)+.05*smooth(.8,2.4,a);
const ROWS=44, COLS=24;
export function limb() {
  const g=new THREE.BufferGeometry(), n=ROWS*COLS, idx=[], tone=rgb(GINGER), white=rgb(WHITE), q=new THREE.Color(); for (let j=0; j<ROWS-1; j++) for (let i=0; i<COLS; i++) { const a=j*COLS+i, b=j*COLS+(i+1)%COLS; idx.push(a,b,a+COLS,b,b+COLS,a+COLS); }
  for (const k of ['position','normal','color','rest']) g.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*3),3)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n),1)); g.setIndex(idx); const P=g.attributes.position, C=g.attributes.color, R=g.attributes.rest;
  return { g,lay(now,side) {
    const end=now.s+now.b, H=thick(now.a), broad=smooth(.34,.62,now.a), from=mix(now.s-now.b,end-.52-Math.max(0,now.sock-.19),broad);
    for (let j=0; j<ROWS; j++) {
      // Aan de voorkant dichter op elkaar, dan blijft de rand rond.
      const u=j/(ROWS-1), s=u<.36?mix(0,now.s-now.b*.995,u/.36):now.s-now.b*Math.cos((u-.36)/.64*Math.PI)*.995, dy=Math.abs((s-now.s)/now.b), w=Math.max(0,1-dy**now.p)**(1/now.p), leg=mix(.175,.118,smooth(.05,.55,s))*Math.sqrt(clamp((end-s)/.10)), fan=s<now.s?mix(now.a*w,now.a*smooth(.34,now.s,s)**.8,broad):now.a*w, W=Math.max(leg,fan)+.03*Math.exp(-(((leg-fan)/.05)**2)), cx=side*Math.max(Math.abs(side*.205+(now.x-side*.205)*smooth(Math.min(.25,now.s-.3),now.s,s)),W+.035+.085*broad*smooth(.4,now.s,s)), h=Math.max(H*(s<now.s?mix(Math.sqrt(Math.max(0,1-dy**3.2)),1,broad):Math.sqrt(Math.max(0,1-dy**3.2))),leg*.95*mix(1,Math.min(1,H/leg),broad)); along(s);
      for (let i=0; i<COLS; i++) { const t=i/COLS*Math.PI*2, c=Math.cos(t), e=Math.sin(t), y=e>0?h*e**.85:-.030*-e, x=(W>.3?Math.sign(c)*Math.abs(c)**.72:c)*W, o=j*COLS+i; R.setXYZ(o,x+side*4,s,y); P.setXYZ(o,cx+x,A.y+N.y*(y+.012),A.z+N.z*(y+.012));
        const y2=Math.max(0,s-now.s)/now.b, near=Math.min(now.a,now.b), e0=Math.max(Math.min(.24,near*.62),now.sock+.14*Math.min(1,now.sock*3)), edge=e0+smooth(.44,.34,near-e0), rim=(1-norm(now,x,y2*now.b))*near, round=(1-Math.pow(Math.abs(x/now.a)**2.2+y2**2.2,1/2.2))*near+.05*Math.sin(x*7+side), sock=smooth(from-.10,from+Math.min(.16,now.b*.75),s+.03*Math.sin(x*11+2*side));
        q.copy(tone).lerp(white,mix(sock,smooth(edge+.10,edge-.08,round)*smooth(now.s-now.b*.62,now.s-now.b*.10,s),broad)); const ao=1-.25*clamp(-e)-.18*smooth(.05,.0,rim); C.setXYZ(o,q.r*ao,q.g*ao,q.b*ao); }
    }
    P.needsUpdate=C.needsUpdate=R.needsUpdate=true; g.computeVertexNormals(); g.attributes.normal.needsUpdate=true;
  } };
}
// Plek en richting van één teen op het wantje. Het teentje steekt net over de rand; de achterkant verdwijnt in de vacht.
const edges=new Map();
export const settle=()=>edges.clear();
export function toeAt(o,t,now,lift,size) {
  const key=t.A.toFixed(4)+'|'+t.B.toFixed(4)+'|'+now.p.toFixed(3); let H=edges.get(key); if (!H) edges.set(key,H=hem(t.A,t.B,now.p)); const q=Math.abs(t.f), g=Math.sign(t.f)||1; let i=1; while (i<H.length-1&&H[i][2]<q) i++; const l=H[i-1], r=H[i], u=(q-l[2])/Math.max(1e-6,r[2]-l[2]), X=g*mix(l[0],r[0],u), y=mix(l[1],r[1],u), nx=g*(l[1]-r[1]), ny=r[0]-l[0], L=Math.hypot(nx,ny)||1, c=t.f?nx/L:0, e=t.f?ny/L:1, S=now.s+y;
  const top=t.k?thick(now.a)*dome(now,X,S):0; along(S); E.set(c,T.y*e,T.z*e).addScaledVector(N,t.k?-.10:-.34).normalize(); o.position.set(now.x+X,A.y,A.z).addScaledVector(N,(t.k?top-.006:size*.46)+lift).addScaledVector(E,size*(t.k?.05:.02)); BX.crossVectors(N,E).normalize(); BY.crossVectors(E,BX); M.makeBasis(BX,BY,E); o.quaternion.setFromRotationMatrix(M); o.scale.setScalar(size);
}
const BX=V(), BY=V(), M=new THREE.Matrix4();

/* ---------- alles bij elkaar ---------- */
export function gingerCat(parent,kit,item) {
  const { group,mesh }=kit, all=group(parent), skinny=matte({ roughness:.7 }); shadows(skinny);
  const soft=(p,g,o)=>furry(p,g,plush(o)), B=bits();
  const chest=group(all); soft(chest,torso(),{ fluff:.038,grain:165,comb:[0,-.8,.1],layers:7,tint:TORSO }); const swish=group(all,.36,.12,-1.16); soft(swish,tail(),{ fluff:.042,grain:150,comb:[0,-.1,.6],layers:6,tint:TAIL });
  const fold=group(all,0,0,.02), pads=soft(fold,tucked(),{ fluff:.032,grain:165,comb:[0,-.4,.3],layers:6 }); const neck=group(all,0,.985,.34), crown=group(neck); crown.scale.setScalar(1.42); soft(crown,head(),{ fluff:.0185,grain:270,comb:[0,-.35,-.55],layers:8,bare:NAKED,tint:HEAD }); mesh(crown,B.snout,skinny); const rim=mesh(crown,B.rims,skinny);
  const uLook={ value:new THREE.Vector2(0,-.04) }, uWide={ value:.4 }, uShut={ value:0 }; mesh(crown,B.balls,gaze({ uLook,uWide,uShut }));
  const wisp=plush({ fluff:.030,grain:260,comb:[0,1.1,.1],layers:7 }), fuzz=plush({ fluff:.0045,grain:420,comb:[0,.5,-.2],layers:4 });
  const ears=[-1,1].map((k,i)=>{ const g=group(crown,k*.205,.135,-.040); g.rotation.order='ZYX'; furry(g,B.ears[i].shell,fuzz); furry(g,B.ears[i].tuft,wisp); return g; });
  const coats=[]; all.traverse(o=>{ if (o.isInstancedMesh) coats.push([o,o.count]); });
  return { all,chest,neck,fold,thin:far=>coats.forEach(([o,n])=>{ o.count=far?n-3:n; }),
    /* t: tijd; down: kijkt naar zijn poten (0..1); awe: hoe verbaasd. */
    move(t,down,awe) {
      const breath=Math.sin(t*1.6), beat=(every,at,long)=>{ const q=((t+every-at)%every)/long; return q<1?Math.sin(q*Math.PI):0; }; chest.scale.set(1+.004*breath,1+.010*breath,1); swish.rotation.y=.06*Math.sin(t*.7)+.03*Math.sin(t*1.9);
      neck.position.y=.985+.007*breath; neck.rotation.set(.04+.17*down+.010*Math.sin(t*.6),.05*Math.sin(t*.31)*(1-.5*down),.035+.060*awe+.018*Math.sin(t*.43)); uLook.value.set(.05*Math.sin(t*.37),mix(-.02,-.20,down)); uWide.value=mix(.35,.85,awe);
      const shut=Math.max(beat(5.3,3.1,.26),beat(11.7,7.4,.24)); uShut.value=smooth(0,.8,shut); rim.visible=shut<.5;
      ears.forEach((g,i)=>{ const k=i?1:-1, flick=beat(i?7.9:9.7,i?4.6:2.2,.34)*Math.sin(t*26)*.16; g.rotation.set(.02+flick,k*(.30+.06*Math.sin(t*.5+i))-k*.10*awe,-k*(.30-.05*awe)+flick*.4); });
    } };
}
