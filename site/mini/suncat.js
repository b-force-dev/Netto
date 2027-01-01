/* Een langharige kat op het kleed, van neus tot staartpunt precies zo lang als de gok. Een gewone kat is ongeveer 90 centimeter; eronder wordt hij een
   kitten, van één centimeter een pluisje naast een bol wol. Erboven worden lijf en staart stap voor stap langer, dwars door de kamer. Boven de zeven meter ligt hij buiten in de straat, het dorp schuift voor hem opzij, en bij miljarden slaapt hij over de aardbol heen. Zonder gok kijkt hij
   ons recht aan, zodat je zijn lengte niet ziet. Eén eenheid is tien centimeter. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { HEX, dome, grit, lens } from './optics.js';
import { drape, pane, planks } from './interior.js';
import { earthBall } from './planets.js';

const mix=(a,b,k)=>a+(b-a)*k, OUT=Math.log10(700), ORBIT=7.0, SHY=45, CAT=Math.log10(90); // OUT en ORBIT: log10(cm) waar hij de straat en de ruimte in gaat; CAT: een gewone kat
const COAT='#b87c42', DARK='#3a2114', WARM='#dba868', CREAM='#fff3df', PINK='#dc9385', INSIDE=V(-.40,.56,-.72).normalize(), STREET=V(-.62,.50,.60).normalize();

/* ---------- de kat ---------- : neus naar +z, staart naar -z, vloer op nul. Eén maat is 22 centimeter bij een kat van 90. */
const NOSE=1.40, TAIL=-1.10, BASE=NOSE-TAIL+1.52, UNIT=90/BASE/10, PIVOT=[.86,.90];
const lock=(x,y,z,k=1)=>smooth(.03,.2,y)*((noise(x*10,y*10+z*2,z*4)-.5)*.055+(noise(x*24+4,y*24,z*9)-.5)*.022)*k;
let made;
function sculpt() {
  const b=new Clay(COAT,.1);
  b.limb([0,.36,-.75],[0,.36,.5],.35,.32).ball([0,.36,-.85],[.38,.37,.42]).ball([.27,.25,-.82],[.2,.25,.37],{ both:true,rot:[.1,.1,-.1],k:.05 })
    .limb([.36,.08,-.7],[.42,.07,-.34],.09,.08,{ both:true,k:.05 }).ball([.43,.07,-.28],[.1,.07,.16],{ both:true,k:.04,c:WARM,edge:.1 })
    .ball([0,.4,.6],[.33,.35,.34],{ k:.12 }).ball([.21,.26,.66],[.16,.23,.24],{ both:true,k:.08 }).limb([.2,.12,.74],[.21,.09,1.24],.11,.088,{ both:true,k:.06 }).ball([.215,.078,1.33],[.112,.080,.150],{ both:true,k:.04,c:CREAM,edge:.1 })
    .ball([0,.5,.84],[.35,.38,.24],{ k:.1,c:CREAM,edge:.16 }).ball([.21,.5,.74],[.2,.3,.2],{ both:true,k:.08,c:WARM,edge:.12 }).ball([0,.29,.94],[.22,.24,.14],{ k:.08,c:CREAM,edge:.1 }).limb([0,.55,.55],[0,.74,.76],.28,.22,{ k:.12 })
    .paint([0,.06,0],[.3,.12,1.2],WARM,{ soft:.6,power:.7 }).paint([0,.78,-.1],[.1,.14,1.05],DARK,{ soft:.5,power:.8 });
  for (const q of [-.040,0,.040]) b.limb([.215+q,.115,1.45],[.217+q*1.2,.03,1.49],.008,.008,{ both:true,cut:true,k:.018 });
  b.rough((x,y,z)=>lock(x,y,z,1+smooth(.5,.8,z)*smooth(.2,.35,y)*.8)); const body=b.build({ cell:.052,box:[-.74,-.06,-1.40,.74,1.14,1.60],floor:0,shade:.75 });
  const s=new Clay(COAT,.09); s.tube([[0,.24,.1],[.02,.2,-.18],[.10,.2,-.5],[.20,.2,-.82],[.22,.19,-1.10],[.14,.16,-1.32],[.03,.12,-1.45]],[.12,.17,.225,.24,.215,.15,.06]).rough((x,y,z)=>(noise(x*10,y*10,z*4.5)-.5)*.07+(noise(x*25,y*25,z*9)-.5)*.026); const tail=s.build({ cell:.056,box:[-.36,-.08,-1.64,.60,.56,.32],floor:0,shade:.7 });
  // De kop draait om de nek. Ronde schedel, volle wangen, brede snuit en grote oren met pluimen.
  const h=new Clay(COAT,.06);
  h.ball([0,.08,0],[.315,.285,.29]).ball([0,.17,.09],[.235,.145,.20]).ball([.175,-.035,.10],[.165,.165,.17],{ both:true }).ball([.235,-.11,-.03],[.135,.18,.15],{ both:true,k:.07,c:WARM,edge:.1 }).limb([0,.105,.22],[0,.008,.375],.088,.064,{ k:.06 })
    .ball([.064,-.062,.345],[.088,.072,.082],{ both:true,k:.035,c:CREAM,edge:.05 }).ball([0,-.128,.305],[.078,.056,.070],{ k:.03,c:CREAM,edge:.04 }).ball([.132,.082,.305],[.066,.054,.050],{ both:true,cut:true,k:.045 })
    .limb([.165,.24,-.02],[.262,.500,-.07],.130,.024,{ both:true,k:.05 }).limb([.105,.26,-.03],[.242,.46,-.07],.075,.02,{ both:true,k:.04 }).ball([.205,.355,.055],[.072,.125,.060],{ both:true,cut:true,k:.03,rot:[-.1,0,-.30] })
    .paint([0,-.17,.24],[.22,.11,.2],CREAM,{ soft:.5,power:.9 }).paint([.135,.085,.27],[.105,.080,.08],CREAM,{ both:true,soft:.45,power:.62 }).paint([0,.05,.4],[.055,.16,.1],WARM,{ soft:.6,power:.7 }).paint([.21,.39,.03],[.075,.15,.05],PINK,{ both:true,soft:.4,power:.75 });
  for (const [p,r] of [[[.045,.255,.23],[.020,.10,.09]],[[.115,.25,.2],[.020,.095,.09]],[[.225,.055,.2],[.09,.014,.09]],[[.235,-.02,.16],[.09,.014,.09]]]) h.paint(p,r,DARK,{ both:true,soft:.5,power:.85 });
  h.rough((x,y,z)=>lock(x,y+1,z,.5)*smooth(.34,.14,z)*smooth(.34,.26,y)); const head=h.build({ cell:.027,box:[-.48,-.36,-.34,.48,.62,.5],shade:.65 }), face=[], eyes=[];
  face.push([orb(0,-.018,.435,.044,.030,.026,[-.25,0,0],14),'#c26c62',{ gloss:.55 }]); for (const k of [-1,1]) face.push([orb(k*.019,-.017,.455,.009,.007,.006,undefined,8),'#5c2a24']); face.push([wire([[0,-.042,.446],[0,-.078,.440]],.005,5,5),'#5c2a24'],[wire([[-.118,-.070,.386],[-.088,-.098,.408],[-.044,-.108,.428],[0,-.082,.440],[.044,-.108,.428],[.088,-.098,.408],[.118,-.070,.386]],.0052,5,28),'#5c2a24']);
  for (const k of [-1,1]) { eyes.push([orb(k*.133,.083,.250,.068,.060,.046,[0,k*.34,0],20),'#2a1710'],[orb(k*.134,.083,.258,.060,.053,.045,[0,k*.34,0],20),'#e6b83c',{ gloss:.85 }],[orb(k*.133,.085,.263,.052,.044,.043,[0,k*.34,0],16),'#a8b352',{ gloss:.85 }],[orb(k*.139,.084,.291,.029,.036,.016,[0,k*.34,0],14),'#0c0a0c',{ gloss:1 }],[orb(k*.139-.016,.104,.304,.0125,.0125,.007,undefined,8),[4,4,4]],[orb(k*.139+.014,.070,.305,.006,.006,.005,undefined,8),[1.6,1.6,1.6]]);
    face.push([orb(k*.133,.147,.238,.070,.021,.046,[.30,k*.34,-k*.10],16),'#c98a4c'],[wire([[k*.070,.092,.288],[k*.102,.128,.300],[k*.150,.137,.291],[k*.200,.112,.257]],.0055,5,10),'#2a1710']);
    for (let i=0; i<6; i++) face.push([wire([[k*(.09+.012*(i%2)),-.045-.012*i,.40],[k*.27,-.030-i*.026,.41],[k*(.50+.03*(i%3)),-.05-i*.052,.32-.02*i]],.0030,3,8),'#fffaf0']);
    for (let i=0; i<7; i++) face.push([new THREE.ConeGeometry(.012,.10+.02*(i%3),4).translate(0,.045,0).rotateZ(-k*(.2+.09*(i-3))).translate(k*.262,.495,-.068+.006*i),i%2?DARK:'#7a4a28']); for (let i=0; i<9; i++) face.push([new THREE.ConeGeometry(.012,.18,4).translate(0,.09,0).rotateZ(-k*(.14-.09*(i-4)*.9)).rotateX(.3).translate(k*(.172+.004*i),.265+.006*i,.05),i%2?'#fbe9cd':'#ecd0a6']); }
  return { body:join([[body]]),tail:join([[tail]]),head:join([[head]]),face:join(face),eyes:join(eyes) };
}
/* Vacht in lagen. uLong rekt het midden, uBend buigt de kat om een bol, uOff schuift de staart naar achteren. De strepen lopen in echte maten door. */
const FN=`float fh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float fn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
const SHAPE=kind=>`uniform float uLong, uBend, uMid, uOff, uWag, uTail, uBow; vec3 reach(vec3 p){ ${kind==='body'?'float w=1.-clamp((p.z+.1)/.5,0.,1.); p.z-=w*uLong; p.x+=uBow*(.5-.5*cos(w*6.2832));':kind==='tail'?'float w=clamp(-p.z,0.,2.); p.x+=uWag*w*w*.5; p.z=p.z*uTail+uOff;':''} return p; }
  vec3 curl(vec3 p){ if (uBend<1e-5) return p; float a=(p.z-uMid)*uBend, r=1./uBend+p.y; return vec3(p.x,r*cos(a)-1./uBend,uMid+r*sin(a)); } vec3 tip(vec3 n, float z){ float a=(z-uMid)*uBend; return vec3(n.x,n.y*cos(a)-n.z*sin(a),n.y*sin(a)+n.z*cos(a)); }\n`;
function hair(u,kind,{ fluff,layers,grain,bare }) {
  const m=matte({ roughness:.88 }), base=m.onBeforeCompile;
  m.onBeforeCompile=(sh,r)=>{ base(sh,r); Object.assign(sh.uniforms,u); if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; }
    sh.vertexShader=`${SHAPE(kind)} varying vec3 vFur; varying float vLayer;\n`+sh.vertexShader.replace('#include <beginnormal_vertex>\n','#include <beginnormal_vertex>\nvec3 straight=objectNormal; objectNormal=tip(objectNormal,reach(position).z);\n').replace('#include <begin_vertex>',`#include <begin_vertex>
      vLayer=float(gl_InstanceID)/${layers.toFixed(1)}; transformed=reach(position); vFur=transformed; transformed+=normalize(straight+vec3(0.,-.50,-.72)*vLayer)*vLayer*${fluff.toFixed(3)}*(${bare}); transformed=curl(transformed);`);
    sh.fragmentShader=`varying vec3 vFur; varying float vLayer; ${FN}`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 q=vFur+vec3(0.,.42,.5)*vLayer*${fluff.toFixed(3)}; float strand=fn(q*vec3(${grain})+200.), tuft=fn(q*vec3(${grain})*.24+90.); if (vLayer>.01&&strand*.62+tuft*.38<.26+vLayer*.5) discard;
      ${kind==='head'?'':`float s=q.z+.1*sin(q.y*7.)+.09*(fn(q*3.+40.)-.5), band=smoothstep(.12,.55,sin(s*13.5)+.35*sin(s*6.1+1.))*${kind==='body'?'smoothstep(.16,.36,q.y)*(1.-smoothstep(.45,.75,q.z))*.66':'.74'}; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.060,.028,.014),band);`}
      diffuseColor.rgb*=(.72+.52*strand)*(.76+.40*vLayer)*(.9+.2*tuft);`); };
  m.customProgramCacheKey=()=>'langhaar'+kind; m.userData.layers=layers; return m;
}
function shell(parent,geo,m) { const n=m.userData.layers, o=new THREE.InstancedMesh(geo,m,n), one=new THREE.Matrix4(); for (let i=0; i<n; i++) o.setMatrixAt(i,one); o.frustumCulled=false; o.receiveShadow=true; parent.add(o); return o; }
function shade(parent,geo,u,kind) { const o=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })), d=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=SHAPE(kind)+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=curl(reach(position));'); }; d.customProgramCacheKey=()=>'schaduwkat'+kind; o.customDepthMaterial=d; o.castShadow=true; o.frustumCulled=false; parent.add(o); return o; }

/* ---------- de kamer ---------- */
function weave() {
  const c=document.createElement('canvas'); c.width=320; c.height=512; const x=c.getContext('2d'), red='#8f2f38', navy='#26315c', cream='#f0dfbd', gold='#d39b45', rose='#c9695c';
  const D=(a,b,r,k,col)=>{ x.fillStyle=col; x.beginPath(); x.moveTo(a,b-r); x.lineTo(a+r*k,b); x.lineTo(a,b+r); x.lineTo(a-r*k,b); x.fill(); };
  x.fillStyle=navy; x.fillRect(0,0,320,512); x.fillStyle=cream; x.fillRect(12,12,296,488); x.fillStyle=navy; x.fillRect(17,17,286,478); for (let i=0; i<15; i++) for (const s of [30,290]) D(s,38+i*31.2,10,.8,i%2?gold:rose); for (let i=1; i<9; i++) for (const s of [30,482]) D(30+i*28.9,s,10,.8,i%2?gold:rose);
  x.fillStyle=gold; x.fillRect(43,43,234,426); x.fillStyle=red; x.fillRect(47,47,226,418); for (const b of [128,256,384]) { D(160,b,62,1.25,navy); D(160,b,52,1.25,cream); D(160,b,46,1.25,rose); D(160,b,32,1.2,navy); D(160,b,20,1.2,gold); D(160,b,10,1.2,red); } for (const b of [64,192,320,448]) for (const a of [84,236]) { D(a,b,24,.9,navy); D(a,b,17,.9,gold); D(a,b,8,.9,red); }
  for (let i=0; i<256; i++) { x.fillStyle=i%2?'#00000012':'#ffffff0d'; x.fillRect(0,i*2,320,1); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
const chair=()=>{ const c=new Clay('#1f6a6a',.10), q={ k:.10 }; c.slab([0,3.0,.3],[7.4,2.0,6.8],.7).slab([0,6.6,-3.0],[7.6,8.2,2.2],.9,{ ...q,rot:[-.16,0,0] }).slab([4.2,4.1,.1],[1.9,4.0,7.4],.85,{ both:true,k:.10 }).ball([0,4.1,.6],[3.1,.75,3.0],{ k:.12 }).ball([3.0,8.6,-2.5],[1.3,1.7,1.2],{ both:true,k:.5 }); for (const x of [-1.8,0,1.8]) for (const y of [6.2,8.2]) c.ball([x,y,-1.75-(y-6.6)*.16],[.36,.36,.36],{ cut:true,k:.45 });
  const p=new Clay('#e6b566',.1); p.slab([0,5.7,-.7],[3.6,3.3,1.0],.5,{ rot:[-.35,0,.22] }).ball([0,5.7,-.6],[1.5,1.4,.9],{ k:.2,c:'#e6b566' }); return join([[c.build({ cell:.30,box:[-5.6,.8,-5.4,5.6,11.6,4.4],shade:.6 })],[p.build({ cell:.24,box:[-2.6,3.4,-2.2,2.6,8.2,1.0],shade:.4 })],[bake((g,{ disc })=>{ for (const x of [-3.6,3.6]) for (const z of [-2.6,2.8]) disc(g,'#7a4a2a',x,1.0,z,.18,2.0,.32,12); })]]); };
function plant() { const list=[[new THREE.LatheGeometry([[0,0],[1.7,0],[2.1,2.6],[2.25,2.9],[1.95,2.9],[1.9,2.5],[0,2.5]].map(([x,y])=>new THREE.Vector2(x,y)),28),'#e9d6bd']]; for (let i=0; i<17; i++) { const a=i*2.4, l=6+4.6*rnd(i*3), out=2.4+2.6*rnd(i*5), w=1.0+.5*rnd(i*7), p=[], x=[], S=9, d=[Math.sin(a),Math.cos(a)]; for (let j=0; j<=S; j++) { const t=j/S, r=out*t*t+.3*t, y=2.5+l*Math.sin(t*1.9)/Math.sin(1.9)*(.75+.25*t)*.9, b=w*Math.sin(Math.min(1,.06+t*1.02)*Math.PI)**.8*(t<.35?t/.35*.9+.05:1); for (const s of [-1,0,1]) p.push(d[0]*r+s*b*d[1],y-(s?0:.16)-Math.abs(s)*0,d[1]*r-s*b*d[0]); } for (let j=0; j<S; j++) for (let q=0; q<2; q++) { const o=j*3+q; x.push(o,o+1,o+3,o+1,o+4,o+3); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(x); g.computeVertexNormals(); list.push([g,['#4e7f4a','#6b9a56','#3f6d45'][i%3]]); } return join(list); }
const yarn=()=>{ const g=[]; g.push([orb(0,.42,0,.385,.385,.385,undefined,20),'#a83a4c']); const v=V(), a=V(), b=V(); for (let i=0; i<13; i++) { v.set(rnd(i*3)-.5,rnd(i*5)-.5,rnd(i*7)-.5).normalize(); a.set(1,.3,.2).cross(v).normalize(); b.copy(v).cross(a); for (const o of [-.10,0,.10]) { const r=Math.sqrt(1-o*o)*.40, p=[]; for (let j=0; j<20; j++) { const w=j/20*tau; p.push(a.clone().multiplyScalar(Math.cos(w)*r).addScaledVector(b,Math.sin(w)*r).addScaledVector(v,o*.42).add(V(0,.42,0)).toArray()); } g.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>V(...q)),true),36,.024,4,true),i%2?'#c94f60':'#b84355']); } } g.push([wire([[.30,.10,.20],[.55,.03,.45],[.95,.03,.30],[1.35,.03,.70],[1.30,.03,1.15],[1.75,.03,1.35]],.022,5,40),'#c94f60']); return join(g); };
function view() { const c=document.createElement('canvas'); c.width=256; c.height=192; const x=c.getContext('2d'), g=x.createLinearGradient(0,0,0,192); g.addColorStop(0,'#8fb7c9'); g.addColorStop(.55,'#f3d9b4'); x.fillStyle=g; x.fillRect(0,0,256,192); [['#8d9f9a',96,18],['#6f8a72',118,14],['#c9a45a',142,9],['#8a6b45',166,6]].forEach(([k,y,a],i)=>{ x.fillStyle=k; x.beginPath(); x.moveTo(0,192); for (let q=0; q<=256; q+=8) x.lineTo(q,y+a*Math.sin(q*.021+i*2)+a*.4*Math.sin(q*.05+i)); x.lineTo(256,192); x.fill(); }); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; }

/* ---------- de straat ---------- */
const AIR=`${HEX} uniform float uTime, uHaze, uSpace, uRoad; uniform sampler2D uGrit; vec3 noon(vec3 d){ float h=max(d.y,0.); vec3 c=mix(hex(255.,232.,200.),hex(188.,216.,232.),smoothstep(.0,.14,h)); c=mix(c,hex(116.,178.,226.),smoothstep(.10,.40,h)); return mix(c,hex(58.,120.,200.),smoothstep(.34,.95,h)); }\n`;
const SKY=`${AIR} vec3 heaven(vec3 d){ if (uSpace>.5) { vec3 sp=d*34., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), star=smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.25+.6*b*b*b))*step(.4,b); return hex(26.,12.,40.)+hex(150.,60.,90.)*.22*smoothstep(.4,.8,texture2D(uGrit,vec2(atan(d.x,-d.z)*.3,d.y*.8)).r)+vec3(1.,.95,.9)*star; }
  vec3 c=noon(d); float a=atan(d.x,-d.z); vec2 q=vec2(a*.36+uTime*.0006,d.y*1.3+.1); float n=texture2D(uGrit,q).r*.56+texture2D(uGrit,q*vec2(2.3,2.6)+.3).g*.28+texture2D(uGrit,q*5.1+.6).r*.16, m=texture2D(uGrit,q+vec2(-.014,.024)).r*.56+texture2D(uGrit,(q+vec2(-.014,.024))*vec2(2.3,2.6)+.3).g*.28+.08; float k=smoothstep(.50,.58,n)*smoothstep(.03,.12,d.y); c=mix(c,mix(hex(214.,196.,200.),vec3(1.,.97,.92),clamp((n-m)*7.+.6,0.,1.)),k*.92);
  for (int i=0; i<2; i++) { float f=float(i), top=.030-.018*f+(texture2D(uGrit,vec2(a*(.15+.09*f)+f*.4,.3)).r-.5)*.06; c=mix(c,mix(hex(172.,196.,206.),hex(158.,186.,166.),f),smoothstep(.0016,-.0016,d.y-top)*.85); } return c; }`;
function hazy(u,key,options={}) { const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.88,...options }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; }'); s.fragmentShader='varying vec3 vW;\n'+AIR+s.fragmentShader.replace('#include <opaque_fragment>','{ vec3 d=vW-cameraPosition; float t=length(d); outgoingLight=mix(outgoingLight,noon(vec3(d.x/t,max(d.y/t,.01),d.z/t)),1.-exp(-t/uHaze)); }\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>'straat'+key; return m; }
const cottage=k=>bake((g,{ box,plate,disc })=>{ const wall=['#fbf1de','#f3d3b4','#dfe6e6'][k], roof=['#b9573f','#7d5a4c','#a8503c'][k]; box(g,wall,0,30,0,92,60,74); for (const s of [-1,1]) { const r=box(g,roof,0,76,s*20.5,104,3.4,56); r.rotation.x=s*.72; const t=plate(g,wall,[[-37,60],[37,60],[0,92.5]],1,0); t.rotation.y=Math.PI/2; t.position.x=s*45.4; } box(g,'#9c5a44',24,96,-8,9,26,9);
  for (const s of [-1,1]) { for (const x of [-28,0,28]) for (const y of [17,44]) { if (s>0&&!x&&y<20) { box(g,['#2f6f6b','#a83f3a','#4a5f8c'][k],0,12,37.4,14,24,1.2); box(g,'#d8c7ae',0,.8,41,20,1.6,8); continue; } box(g,'#fffaf0',x,y,s*37.1,17,19,1); box(g,'#53677a',x,y,s*37.6,13.4,15.4,1); box(g,'#fffaf0',x,y,s*38,1.2,15.4,.8); } } for (const s of [-1,1]) for (const y of [17,44]) { box(g,'#fffaf0',s*46.1,y,0,1,19,17); box(g,'#53677a',s*46.6,y,0,1,15.4,13.4); } });
const bush=(k,seed,blobs=k?5:3)=>{ const list=[]; if (k) list.push([new THREE.CylinderGeometry(2.6,4,44,6).translate(0,22,0),'#7d5b43']); for (let i=0; i<blobs; i++) { const g=new THREE.IcosahedronGeometry(1,1), a=i*2.4+seed, r=k?15+7*rnd(i+seed):7, y=k?52+26*rnd(i*3+seed):6+2*rnd(i), P=g.attributes.position, v=V(), col=[], nor=[], c=new THREE.Color(); for (let j=0; j<P.count; j++) { v.fromBufferAttribute(P,j); const n=noise(v.x*3+i*5,v.y*3,v.z*3+seed), q=.86+.34*n; nor.push(v.x,v.y+.25,v.z); col.push(...c.set(k?'#6f9448':'#7d9c4e').multiplyScalar((.50+.55*(v.y*.5+.5))*(.7+.7*n)).toArray()); P.setXYZ(j,Math.sin(a)*(k?13:8)*(i?1:0)+v.x*r*q,y+v.y*r*q,Math.cos(a)*(k?13:6)*(i?1:0)+v.z*r*q); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); list.push([g]); } return join(list); };
const car=()=>bake((g,{ box,disc })=>{ box(g,'#ffffff',0,6.0,0,17,6.4,42,2.4); box(g,'#ffffff',0,10.6,-2,15,6,23,2.6); box(g,'#3f4f60',0,10.7,-2,15.4,3.8,18,1); box(g,'#3f4f60',0,10.7,-2,12.6,3.9,23.6,1); for (const x of [-8,8]) for (const z of [-13,13]) disc(g,'#2b2b30',x,3.4,z,3.4,2.4,3.4,14).rotation.z=Math.PI/2; });
const GROUND=`varying vec3 p; ${AIR} void main(){ vec3 e=p-cameraPosition; float t=length(e), w=length(fwidth(p.xz)); vec4 a=texture2D(uGrit,p.xz*.0021), b=texture2D(uGrit,p.xz*.021), c=texture2D(uGrit,p.xz*.31); vec3 g=mix(hex(118.,150.,66.),hex(186.,190.,98.),smoothstep(.3,.7,a.r*.55+b.g*.45))*(.84+.30*mix(.5,c.r,smoothstep(3.,.4,w)));
  vec2 f=p.xz*mat2(.94,-.34,.34,.94)/vec2(1500.,1150.)+(texture2D(uGrit,p.xz*.00009).rg-.5)*1.1; f.x+=.37*floor(f.y); vec2 id=floor(f), q=abs(fract(f)-.5); float k=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453); vec3 field=k<.22?hex(222.,192.,104.):k<.40?hex(236.,214.,120.):k<.62?hex(140.,170.,84.):k<.82?hex(108.,146.,74.):hex(188.,176.,110.); field*=.84+.26*b.r; field=mix(field,hex(74.,104.,54.),smoothstep(.474,.484,max(q.x,q.y))); g=mix(g,field,smoothstep(900.,1500.,abs(p.x)+.15*abs(p.z+800.)));
  { vec4 A=texture2D(uGrit,p.xz*.0000090), B=texture2D(uGrit,p.xz*.000041+.3), D=texture2D(uGrit,p.xz*.00017); float high=smoothstep(14.,90.,w); vec3 big=mix(hex(116.,148.,78.),hex(214.,190.,116.),smoothstep(.36,.62,A.r*.6+B.g*.4)); big=mix(big,hex(70.,104.,62.),smoothstep(.52,.62,B.r*.6+D.g*.4)); big*=.84+.32*D.r; float river=abs(A.g+.10*B.r-.55); big=mix(big,hex(112.,164.,188.),smoothstep(.011,.007,river)); g=mix(g,mix(g,big,.86),high); }
  float x=abs(p.x), road=smoothstep(39.,38.,x), kerb=smoothstep(56.,55.,x)*(1.-road); g=mix(g,hex(222.,206.,184.)*(.90+.16*c.g)*(1.-.18*smoothstep(.05,.0,abs(fract(p.z/9.)-.5)-.46)),kerb*uRoad); g=mix(g,hex(146.,132.,128.)*(.88+.22*c.r),road*uRoad); g=mix(g,hex(250.,240.,220.),smoothstep(1.4,1.0,x)*step(.45,fract(p.z/46.))*uRoad*.8);
  g*=vec3(1.04,.98,.90); gl_FragColor=vec4(mix(g,noon(vec3(e.x/t,.012,e.z/t)),1.-exp(-t/uHaze)),1.);
  #include <colorspace_fragment>
}`;

export function sunCat(root,kit,item) {
  made??={ ...sculpt(),rug:weave(),chair:chair(),plant:plant(),yarn:yarn(),view:view(),pane:pane(0,0,3.6,3.8),left:drape(-1),right:drape(1),homes:[0,1,2].map(cottage),tree:bush(1,3),copse:bush(1,8,3),bush:bush(0,5),car:car() };
  const scene=root.parent, { group }=kit, u={ uTime:{ value:0 },uGrit:{ value:grit() },uHaze:{ value:5000 },uSpace:{ value:0 },uRoad:{ value:1 } };
  dome(root,SKY,u); scene.fog=null;
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0005; sun.shadow.radius=4; scene.add(sun.target);
  const add=(parent,g,m,...p)=>{ const o=new THREE.Mesh(g,m); if (p.length) o.position.set(...p); parent.add(o); return o; }, both=o=>{ o.castShadow=o.receiveShadow=true; return o; }, soft=matte({ roughness:.92 }), wood=matte({ roughness:.6 });

  /* de kat */
  const lean={ uLong:{ value:0 },uBend:{ value:0 },uMid:{ value:0 },uOff:{ value:0 },uWag:{ value:0 },uTail:{ value:1 },uBow:{ value:0 } }, cat=group(root), neck=group(cat), feet='smoothstep(.02,.16,position.y)*(1.-smoothstep(1.02,1.30,position.z)*.85)';
  const coats=[shell(cat,made.body,hair(lean,'body',{ fluff:.095,layers:8,grain:'70.,70.,17.',bare:feet })),shell(cat,made.tail,hair(lean,'tail',{ fluff:.14,layers:8,grain:'66.,66.,17.',bare:'smoothstep(-.02,.12,position.y)' })),shell(neck,made.head,hair(lean,'head',{ fluff:.055,layers:7,grain:'86.,86.,34.',bare:'smoothstep(.40,.27,position.z)*smoothstep(.055,.12,length(vec2(abs(position.x)-.133,position.y-.085))+step(position.z,.1))*(1.-.6*smoothstep(.3,.5,position.y))' }))]; shade(cat,made.body,lean,'body'); shade(cat,made.tail,lean,'tail');
  const face=both(add(neck,made.face,matte({ roughness:.6 }))), eyes=add(neck,made.eyes,matte({ roughness:.5 })), ghost=add(neck,made.head,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })); ghost.castShadow=true;

  /* de kamer */
  const room=group(root), BACK=-17, WX=-5.2, WY=11.6, S=4.1, plaster=new THREE.MeshStandardMaterial({ color:'#e6a58c',roughness:.95 }); plaster.shadowSide=2;
  const boards=add(room,new THREE.PlaneGeometry(260,190).rotateX(-Math.PI/2),planks('#c98f5e',u,1.4),0,0,65); boards.receiveShadow=true;
  { const s=new THREE.Shape([[-130,0],[130,0],[130,90],[-130,90]].map(q=>new THREE.Vector2(...q))), w=1.8*S, h=1.9*S; s.holes.push(new THREE.Path([[WX-w,WY-h],[WX-w,WY+h],[WX+w,WY+h],[WX+w,WY-h]].map(q=>new THREE.Vector2(...q)))); both(add(room,new THREE.ShapeGeometry(s),plaster,0,0,BACK)); }
  both(add(room,bake((g,{ box })=>{ box(g,'#fff6e8',0,1.1,.2,260,2.2,.5,.08); box(g,'#fff6e8',0,2.3,.3,260,.25,.7,.08); }),wood,0,0,BACK));
  const glassy=both(add(room,made.pane,wood,WX,WY,BACK)); glassy.scale.setScalar(S); const sheer=new THREE.MeshStandardMaterial({ color:'#fff1dc',roughness:1,side:2,emissive:'#ffcf9e',emissiveIntensity:.18 }), drapes=[add(room,made.left,sheer,WX-4.9,WY+8.9,BACK+1.4),add(room,made.right,sheer,WX+4.9,WY+8.9,BACK+1.4)]; for (const d of drapes) { d.scale.set(4.4,4.30,4); d.receiveShadow=true; }
  const seat=both(add(room,made.chair,soft,14.5,0,-8.5)); seat.rotation.y=-.62; seat.scale.setScalar(1.05); const pot=both(add(room,made.plant,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.7,side:2 }),-21.5,0,-12.4)); pot.scale.setScalar(1.25);
  const picture=add(room,bake((g,{ box })=>{ box(g,'#7d4a2c',0,0,0,11,8.6,.5,.1); box(g,'#fff4e0',0,0,.2,10,7.6,.3); }),wood,12.5,18.5,BACK+.3); add(picture,new THREE.PlaneGeometry(7.6,5.4),new THREE.MeshStandardMaterial({ map:made.view,roughness:.8 }),0,0,.37);
  const mat=group(room), carpet=new THREE.MeshStandardMaterial({ map:made.rug,roughness:1 }); carpet.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    { float w=length(fwidth(vP.xz)), fine=smoothstep(.10,.02,w), macro=smoothstep(.030,.008,w); vec2 k=vP.xz*vec2(11.,15.); k.x+=.5*mod(floor(k.y),2.); vec2 c=abs(fract(k)-.5); float tuft=texture2D(uGrit,vP.xz*vec2(1.9,.55)+.2).a, hairs=texture2D(uGrit,vP.xz*vec2(7.,1.6)).a; diffuseColor.rgb*=mix(1.,.80+.30*smoothstep(.62,.10,length(c*vec2(1.,1.3))),fine)*mix(1.,.55+.9*hairs,macro)*(.84+.30*texture2D(uGrit,vP.xz*.21).r)*(.80+.40*tuft); }`); };
  const RW=22, RL=38; { const g=new THREE.PlaneGeometry(RW,RL).rotateX(-Math.PI/2); const r=add(mat,g,carpet,0,.05,0); r.receiveShadow=true; const f=[]; for (const s of [-1,1]) for (let i=0; i<106; i++) f.push([wire([[-RW/2+.12+i*(RW-.24)/105,.03,s*RL/2],[-RW/2+.12+i*(RW-.24)/105+.08*Math.sin(i*5),.03,s*(RL/2+.7)]],.045,4,2),'#f0dfbd']); add(mat,join(f),soft).receiveShadow=true; }
  if (item.signs) [['+',-1.44,4.43],['×',-1.52,3.25],['=',-.20,4.68]].forEach(([m,x,z])=>{ const g=kit.sign(mat,'#f3e2c0',m,x,.065,z,.46,.04); g.rotation.x=-Math.PI/2; });
  const ball=both(add(room,made.yarn,soft));

  /* de straat: links en rechts schuiven opzij als hij breder wordt dan de weg */
  const street=group(root), ground=add(street,(()=>{ const g=new THREE.CircleGeometry(400000,48).rotateX(-Math.PI/2); return g; })(),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',fragmentShader:GROUND })); ground.frustumCulled=false;
  const patch=add(street,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#3a2a4a',opacity:.42 })); patch.receiveShadow=true; patch.renderOrder=1;
  const brickwork=hazy(u,'huis'), leaves=hazy(u,'blad'), lacquer=hazy(u,'lak',{ roughness:.35 }), O=new THREE.Object3D(), C=new THREE.Color(), sides=[-1,1].map(s=>{ const g=group(street), homes=[[],[],[]], trees=[], shrubs=[], cars=[], far=[], town=[];
    for (let i=0; i<17; i++) { const z=30-i*150-20*rnd(i*3+s); homes[(i+(s>0?1:0))%3].push([s*(118+10*rnd(i+s)),z,-s*Math.PI/2,1]); trees.push([s*(68+4*rnd(i)),z-75,rnd(i)*6,.62+.25*rnd(i*7+s)]); shrubs.push([s*66,z+24,i,.8],[s*66,z-26,i*2,.9]); trees.push([s*(215+60*rnd(i*9)),z+30,rnd(i*2)*6,1+.4*rnd(i*5)]); if ((i+(s>0?0:1))%2) cars.push([s*28,z-30+40*rnd(i*4),s>0?0:Math.PI,1,['#d9574a','#f4ead8','#4f86a8','#e8b84c','#6d8f6a'][i%5]]); }
    for (let i=0; i<30; i++) { const r=300+5200*rnd(i*3+s*7)**1.6, z=400-9000*rnd(i*5+s); town.push([s*r,z,Math.floor(rnd(i)*4)*Math.PI/2+.2,1,['#ffffff','#ffe9cf','#e8f0f0'][i%3]]); } for (let i=0; i<56; i++) far.push([s*(260+7000*rnd(i*11+s)**1.7),500-11000*rnd(i*13+s*3),rnd(i)*6,.9+.6*rnd(i*3)]);
    const many=(geo,m,list,cast)=>{ const o=new THREE.InstancedMesh(geo,m,list.length); list.forEach(([x,z,a,k,c],i)=>{ O.position.set(x,0,z); O.rotation.set(0,a,0); O.scale.setScalar(k); O.updateMatrix(); o.setMatrixAt(i,O.matrix); if (c) o.setColorAt(i,C.set(c)); }); o.frustumCulled=false; o.castShadow=cast; o.receiveShadow=true; g.add(o); return o; };
    homes.forEach((l,i)=>many(made.homes[i],brickwork,l,true)); many(made.homes[0],brickwork,town,false); many(made.tree,leaves,trees,true); many(made.copse,leaves,far,false); many(made.bush,leaves,shrubs,true); many(made.car,lacquer,cars,true); return g; });
  const puffs=(()=>{ const m=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,3),new THREE.MeshStandardMaterial({ color:'#fff3e6',roughness:1,transparent:true,opacity:.92 }),54); m.frustumCulled=false; street.add(m); return m; })();

  /* de ruimte */
  const space=group(root), R=60, NIGHT=V(.52,.55,.65).normalize(), earth=earthBall(space,R,NIGHT,u.uTime);

  const see=lens(scene,item,{ near:.1,far:600,room:.93 }), P=V(), put=(x,y,z)=>{ P.set(x,y,z).applyMatrix4(cat.matrix); see.put(P.x,P.y,P.z); };
  let n=0, first=true, stage='', range=0; const s={ l:Math.log10(SHY),idle:1 };
  return { width:9,height:6,dir:[.3,.2,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):Math.log10(SHY), k=glide(dt,4.4); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; s.idle+=((n?0:1)-s.idle)*glide(dt,5); if (s.idle<.004) s.idle=0; if (s.idle>.996) s.idle=1;
      const l=s.l, idle=s.idle, L=l===lg&&n?n:10**l, now=l>ORBIT?'space':l>OUT?'street':'room'; u.uTime.value=t; see.used=0;
      if (now!==stage) { stage=now; range=0; room.visible=now==='room'; street.visible=now==='street'; space.visible=now==='space'; u.uSpace.value=now==='space'?1:0; const [a,b,c,d,e,f,g]={ room:['#ffe9d8','#c98a68',1.35,'#ffdcac',6.4,'#fff0dc',1.25],street:['#eaf2ff','#b8b07c',1.55,'#ffe2b4',3.6,'#cfe2ff',.6],space:['#a08ad0','#4a2a4a',.9,'#fff0d8',4.0,'#ffb0a0',1.4] }[now]; hemi.color.set(a); hemi.groundColor.set(b); hemi.intensity=c; sun.color.set(d); sun.intensity=e; rim.color.set(f); rim.intensity=g; rim.position.set(...(now==='room'?[6,9,16]:[7,5,-6])); }
      // Tot 90 centimeter groeit hij van kitten tot gewone kat; daarboven blijft de kop bijna gelijk en worden lijf (drie kwart) en staart (een kwart) langer.
      const grow=Math.max(0,l-CAT), tiny=smooth(CAT,.8,l)*(1-s.idle), a=now==='space'?3.1:now==='street'?mix(10**(.78*(OUT-CAT)),4.7,smooth(OUT,3.6,l)):10**(.78*grow)-.10*tiny, extra=BASE*(a-1), spine=extra*.74, brush=1+extra*.26/1.52; let size=L/90/a*UNIT, bend=0;
      if (now==='street'&&l>6) size*=10**((l-6)*-.62);
      if (now==='space') { const arc=1.5708*10**((l-9)*.30); size=arc*R/(BASE*a); bend=size/R; }
      const tailAt=TAIL-spine, tip=tailAt-1.52*brush, mid=(NOSE+tip)/2; lean.uLong.value=spine; lean.uTail.value=brush; lean.uBow.value=now==='room'?.11*Math.max(0,spine):0; lean.uOff.value=tailAt; lean.uBend.value=bend; lean.uMid.value=mid; lean.uWag.value=.10*Math.sin(t*.8)+.05*Math.sin(t*1.9);
      cat.scale.set(size,size*(1+.012*Math.sin(t*1.9)),size);
      const ang=(PIVOT[1]-mid)*bend, r=bend?1/bend+PIVOT[0]:0; neck.position.set(0,bend?r*Math.cos(ang)-1/bend:PIVOT[0],bend?mid+r*Math.sin(ang):PIVOT[1]); neck.scale.setScalar(1.10*(1+.34*tiny));
      const wide=clamp(see.wide,.25,1.7), broad=smooth(.7,1.35,wide);
      neck.rotation.set(ang+mix(.02,.06,idle)+.025*Math.sin(t*.8),mix(now==='room'?-mix(.30,.55,broad):-.35,-.06,idle)+.10*Math.sin(t*.42),.05*Math.sin(t*.53)+.05*idle,'YXZ'); const wink=t%5.3; eyes.scale.y=dt&&wink<.22?Math.max(.08,Math.abs(wink-.11)/.11):1; eyes.position.y=.085*(1-eyes.scale.y);
      const halfW=.42*size, high=1.42*size*(1+.2*tiny);
      if (now==='room') {
        // Hoe langer, hoe meer hij dwars door de kamer ligt: de kop blijft in het zonlicht, de camera draait mee.
        const strip=smooth(.7,.35,wide), long=smooth(0,.6,grow), side=mix(.62,1.02,broad)-.36*strip, turn=mix(mix(side,1.36,long),.16,idle), along=Math.min(-mid*size,6.2-NOSE*size)*(1-idle);
        cat.rotation.y=turn; cat.position.set(Math.sin(turn)*along,.06,Math.cos(turn)*along); cat.updateMatrix(); mat.rotation.y=mix(mix(side,1.36,long),.16,idle); mat.position.set(0,0,mix(0,-3.0,idle));
        // De bol wol (altijd even groot) ligt bij een kleintje naast zijn voorpoten, bij een grote kat ervoor.
        const fore=smooth(1.2,1.6,l)*(1-idle); put(mix(.62,.30,fore),0,mix(.55,1.92,fore)); ball.position.set(P.x+Math.cos(turn)*.52,.05,P.z-Math.sin(turn)*.52+mix(.35,-.05,tiny)); ball.rotation.y=.4; see.used=0;
        see.turn=mix(turn-side,.06,idle)+.02*Math.sin(t*.15); see.tilt=mix(.25+.07*long*broad+(.10+.12*long)*(1-broad)+.24*strip,.13,idle); see.near=.06; see.far=700; see.room=mix(.93,.80,idle);
        // Een kleine kat vult minder van het beeld, een lange meer: zo zie je elke stap.
        if (idle<1) { const pad=mix(10**(mix(.72,1,broad)*(.25*Math.max(0,2.6-Math.max(l,CAT))+.54*Math.max(0,CAT-Math.max(l,1.35))+.30*Math.max(0,1.35-Math.max(l,.5)))),1,idle), x0=cat.position.x+Math.sin(turn)*mid*size, z0=cat.position.z+Math.cos(turn)*mid*size, wider=(x,y,z)=>{ P.set(x,y,z).applyMatrix4(cat.matrix); see.put(x0+(P.x-x0)*pad,P.y*mix(1,pad,.55),z0+(P.z-z0)*pad); };
          for (const q of [-.5,.5]) { wider(q,0,NOSE); wider(q*.8,.3,tip); } wider(0,1.55,.95); if (fore) see.put(ball.position.x+.5*fore,.4,ball.position.z); }
        if (idle) { put(-.72,0,NOSE+.05); put(.72,0,NOSE+.05); put(0,1.66,.9); }
        const q=Math.max(17,BASE*a*size*.55+8); sun.target.position.set(Math.min(0,Math.sin(turn)*(along+mid*size)),0,-2); sun.position.copy(sun.target.position).addScaledVector(INSIDE,110); if (Math.abs(range/q-1)>.01) { range=q; const c2=sun.shadow.camera; Object.assign(c2,{ left:-q,right:q,top:q,bottom:-q,near:20,far:210 }); c2.updateProjectionMatrix(); sun.shadow.normalBias=.03*q/17; }
      } else if (now==='street') {
        const push=Math.max(0,halfW*1.25-52), len=BASE*a*size; cat.rotation.y=0; cat.position.set(0,.1,-mix(10,60,smooth(2.4,4,l))+0); cat.updateMatrix(); sides.forEach((g,i)=>{ g.position.x=(i?1:-1)*push; }); u.uRoad.value=1-smooth(5.0,5.8,l); u.uHaze.value=6000+len*1.6;
        const over=smooth(2.85,3.25,l)*(1-smooth(4.05,4.45,l)); see.turn=mix(.62,.50,smooth(2.5,4,l))*mix(.62,1,broad)*(1-.52*over)+.015*Math.sin(t*.15); see.tilt=mix(.30,.36,smooth(2.6,4.5,l))+.30*over; see.room=.93; for (const q of [-.55,.55]) { put(q,0,NOSE); put(q*.7,.5,tip); } put(0,1.6,.9); see.near=Math.max(.5,see.dist*.02); see.far=900000;
        const w=len*.62; patch.position.set(0,.25+len*.0004,cat.position.z+mid*size); patch.scale.set(w*2.4,1,w*2.4); sun.target.position.copy(patch.position); sun.position.copy(sun.target.position).addScaledVector(STREET,w*4); if (Math.abs(range/w-1)>.02) { range=w; const c2=sun.shadow.camera; Object.assign(c2,{ left:-w,right:w,top:w,bottom:-w,near:w*.5,far:w*8 }); c2.updateProjectionMatrix(); sun.shadow.normalBias=w*.0022; }
        const sky=smooth(5.0,5.7,l); puffs.visible=sky>.01; if (puffs.visible) { for (let i=0; i<54; i++) { const g=Math.floor(i/9), h=i%9, sd=g%2?1:-1, z=.9-4.2*rnd(g*7+1), x=sd*(1.25+1.5*rnd(g*3+1)), w=1-h/11; O.position.set((x+(rnd(i*5)-.5)*.72*(h?1:0)+.04*Math.sin(t*.1+g))*size,(.36+.16*rnd(g*5)+(h<3?.07*h:0))*size,(z*1.3+(rnd(i*7)-.5)*.42*(h?1:0))*size+cat.position.z); O.rotation.set(0,rnd(i)*6,0); const q=(.15+.12*rnd(i*9))*w*size*sky; O.scale.set(q*1.25,q*.74,q*1.1); O.updateMatrix(); puffs.setMatrixAt(i,O.matrix); } puffs.instanceMatrix.needsUpdate=true; }
      } else {
        // Hij slaapt bovenop de bol: zijn midden ligt op de pool, de kop hangt aan de rechterkant omlaag.
        cat.rotation.y=1.18; const c=-mid*size; cat.position.set(Math.sin(1.18)*c,R,Math.cos(1.18)*c); cat.updateMatrix(); earth.all.rotation.set(.35,t*.006+1.2,.15); earth.sync(); const e=smooth(ORBIT,9,l), arc=BASE*a*size/R/2;
        see.turn=.10+.02*Math.sin(t*.12); see.tilt=mix(.42,.30,e); see.room=.93; see.near=1; see.far=3000; for (const q of [-1,1]) { const x=Math.sin(arc)*R*1.12*q; see.put(x*Math.sin(1.18),Math.cos(arc)*R,x*Math.cos(1.18)); } see.put(0,R+high*1.05,0); see.put(0,mix(R*.80,-R*.05,e),R*.75*e); if (e) for (const q of [-1,1]) see.put(q*R*mix(Math.sin(arc),.98,e),mix(R*.9,R*.25,e),0);
        const w=Math.max(8,arc*R*1.3); sun.target.position.set(0,R*.8,0); sun.position.copy(sun.target.position).addScaledVector(NIGHT,200); if (Math.abs(range-w)>.05) { range=w; const c2=sun.shadow.camera; Object.assign(c2,{ left:-w,right:w,top:w,bottom:-w,near:60,far:340 }); c2.updateProjectionMatrix(); sun.shadow.normalBias=.05; }
      }
    }};
}
