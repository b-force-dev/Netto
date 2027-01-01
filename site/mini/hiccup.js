// De langste hik. Van iemand in een oorfauteuil zie je alleen een pluk haar, sloffen en een hand met een glas water.
// Bij elke hik springt de kamer mee. Hoe meer jaren, hoe meer er scheef hangt, scheurt, op veren staat en vastgeplakt zit.
// Daarna hikt het hele huis, dan de straat en ten slotte de aarde (hickville.js).
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { baking, shine } from '../craft.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { coat, pelt } from './fur.js';
import { Body, frame, hand } from './anatomy.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit, lens, shadows } from './optics.js';
import { hickville, townPieces } from './hickville.js';
import { refit } from './narrow.js';
import { portions } from './portions.js';
import { bits } from '../slow.js';

// Eén eenheid is een meter. Vloer op y = 0, de muur met de haard staat op z = WALL.
const WALL=-2.35, BREAST=.34, FIRE=-1.32, OUT=2.8, BEAT=3.6;   // OUT: vanaf hier (nullen in de gok) kijk je van buiten
const CHAIR=[.60,.02,-1.98], CAT=[-1.0,.62];
const mix=(a,b,k)=>a+(b-a)*k;
const plaatje=(w,h,draw,data)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); if (!data) t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t; };

/* ---------- losse spullen in één tekenopdracht ----------
   Elk punt weet bij welk ding het hoort; de stand van elk ding komt per beeld uit het script.
   born: vanaf welke leeftijd van de kamer (0..1) een stukje erbij groeit, mid: van waaruit. */
const PARTS=34;
function assemble(list) {
  const n=list.reduce((s,q)=>s+q.g.attributes.position.count,0), out=new THREE.BufferGeometry(), idx=[], A={ position:3,normal:3,color:3,aGloss:1,aPart:1,aBorn:1,aMid:3 };
  for (const k in A) out.setAttribute(k,new THREE.BufferAttribute(new Float32Array(n*A[k]),A[k])); let at=0;
  for (const { g,part,born=-1,mid=[0,0,0] } of list) {
    const c=g.attributes.position.count; for (const k of ['position','normal','color','aGloss']) out.attributes[k].array.set(g.attributes[k].array,at*A[k]);
    for (let i=at; i<at+c; i++) { out.attributes.aPart.array[i]=part; out.attributes.aBorn.array[i]=born; out.attributes.aMid.array.set(mid,i*3); }
    for (const i of g.index.array) idx.push(at+i); at+=c;
  }
  out.setIndex(idx); return out;
}
const RIG={ head:`uniform mat4 uRig[${PARTS}]; uniform float uAge; attribute float aPart,aBorn; attribute vec3 aMid;\n`,
  grow:'if (aBorn>=0.) transformed=mix(aMid,transformed,smoothstep(aBorn,aBorn+.08,uAge)); transformed=(rg*vec4(transformed,1.)).xyz;' };
function rigged(u) {
  const m=matte({ roughness:.72 },{ uniforms:u,head:RIG.head+'varying float vNap;\n',normal:'mat4 rg=uRig[int(aPart+.5)]; objectNormal=mat3(rg)*objectNormal;',body:RIG.grow+' vNap=step(.5,aPart)*step(aPart,2.5)*step(aGloss,.2);',key:'hik' }), old=m.onBeforeCompile;
  m.onBeforeCompile=s=>{ old(s); s.fragmentShader='varying float vNap;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','float nap=1.-abs(dot(normalize(vViewPosition),normal)); totalEmissiveRadiance+=diffuseColor.rgb*vNap*(.55*pow(nap,2.4)-.02);'); };
  const d=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=RIG.head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmat4 rg=uRig[int(aPart+.5)]; '+RIG.grow); }; d.customProgramCacheKey=()=>'hikschaduw';
  return [m,d];
}

/* ---------- de fauteuil en wie erin zit ---------- */
function* armchair() {
  const VELVET='#b8532d', c=new Body(VELVET,.03); c.bin=.09;
  c.slab([0,.29,.02],[.74,.24,.78],.05).slab([0,.43,.07],[.56,.16,.72],.07,{ k:.012 });
  c.slab([0,.74,-.34],[.80,.96,.17],.08,{ rot:[-.13,0,0] }).limb([-.30,1.20,-.42],[.30,1.20,-.42],.088,.088,{ k:.05 }).ball([0,1.225,-.42],[.30,.085,.085],{ k:.05 });
  for (const s of [-1,1]) c.slab([s*.41,.36,.03],[.15,.44,.80],.055).limb([s*.42,.60,-.30],[s*.43,.60,.38],.088,.098,{ k:.02 })
    .slab([s*.415,.93,-.17],[.105,.60,.40],.05,{ k:.05,rot:[-.13,s*.14,0] }).limb([s*.415,1.14,-.38],[s*.43,.98,.02],.066,.060,{ k:.04 }).limb([s*.43,.98,.02],[s*.43,.68,.06],.060,.050,{ k:.04 });
  // Naden in de rug en een zachte zit.
  c.limb([-.30,.32,-.405],[-.33,1.12,-.505],.006,.006,{ both:true,cut:true,k:.02 }).limb([-.32,1.12,-.51],[.32,1.12,-.51],.006,.006,{ cut:true,k:.02 }).limb([-.33,.20,-.38],[.33,.20,-.38],.005,.005,{ cut:true,k:.014 });
  c.rough((x,y,z)=>.005*(noise(x*9,y*9,z*9)-.5)+.0025*(noise(x*40,y*40,z*40)-.5));
  const L=[[yield* c.sculpt({ cell:.024,box:[-.60,.13,-.66,.60,1.36,.54],shade:.9 }),null,{ gloss:.12 }]];
  for (const x of [-.33,.33]) for (const z of [-.30,.34]) L.push([new THREE.CylinderGeometry(.034,.020,.18,12).translate(x,.09,z),'#4a2716',{ gloss:.6 }]);
  // Koperen siernagels langs de achterkant.
  for (const s of [-1,1]) for (let i=0; i<17; i++) { const y=.24+i*.054; L.push([orb(s*.372,y,-.355-.13*(y-.26)-.006,.0095,.0095,.006,[0,0,0],7),'#e0aa55',{ gloss:.9 }]); }
  for (let i=0; i<13; i++) L.push([orb(-.36+i*.06,.205,-.372,.0095,.0095,.006,[0,0,0],7),'#e0aa55',{ gloss:.9 }]);
  return join(L);
}
const GLASS=[.392,1.065,.475];
function* sitter() {
  // Gebreide mouw, een hand om het glas, en benen in een streepjespyjama op de poef.
  const s=new Body('#d8b06a',.02); s.limb([.36,.70,-.10],[.375,.715,.10],.075,.066).limb([.375,.715,.10],[.408,.958,.350],.068,.050).limb([.406,.945,.337],[.411,.978,.371],.055,.055,{ k:.008,c:'#c39a55',edge:.01 });
  s.rough((x,y,z)=>.0035*Math.sin((y*.6+z)*150)+.006*(noise(x*18,y*18,z*18)-.5));
  const h=new Body('#e2ab88',.01), W=frame([.410,1.004,.396],[-.03,.34,1],[-1,.02,0]); hand(h,W,-1,{ curl:[.52,.55,.58,.62],thumb:[.55,.62],stub:[.408,.965,.345] });
  const p=new Body('#e9e0cc',.03);
  p.limb([.12,.52,.30],[.125,.545,.62],.088,.076,{ both:true }).limb([.125,.545,.62],[.09,.475,1.03],.074,.055,{ both:true }).limb([.092,.478,1.01],[.089,.470,1.055],.060,.060,{ both:true,k:.006 });
  p.rough((x,y,z)=>.006*(noise(x*14,y*14,z*14)-.5)+.004*Math.sin(z*46+x*18)*smooth(.8,1.0,z));
  const pj=yield* p.sculpt({ cell:.0145,box:[-.24,.34,.20,.24,.68,1.14],shade:.85 }), P=pj.attributes.position, C=pj.attributes.color, blue=new THREE.Color('#5a7fae'), w=new THREE.Color();
  for (let i=0; i<P.count; i++) { const x=P.getX(i), sgn=x>0?1:-1, a=Math.atan2(P.getY(i)-mix(.545,.475,clamp((P.getZ(i)-.62)/.4)),x-sgn*mix(.125,.09,clamp((P.getZ(i)-.62)/.4))), k=smooth(.25,.55,Math.sin(a*7)); w.fromBufferAttribute(C,i); const l=w.g/.74; w.lerp(blue.clone().multiplyScalar(l),k*.85); C.setXYZ(i,w.r,w.g,w.b); }
  yield; const socks=[-1,1].flatMap(q=>[[wire([[q*.09,.47,1.03],[q*.092,.474,1.10],[q*.096,.53,1.145],[q*.10,.60,1.155]],.040,10,10),'#8a2f36'],[orb(q*.10,.605,1.155,.041,.05,.038),'#8a2f36']]);
  const arm=yield* s.sculpt({ cell:.0125,box:[.26,.60,-.20,.50,1.06,.45],shade:.8 }), fist=yield* h.sculpt({ cell:.0072,box:[.26,.90,.32,.50,1.16,.58],shade:.85 }); return join([[arm],[fist],[pj],...socks]);
}
// Een slof, staand met de neus omhoog, hart op de hiel.
function* slipper() {
  const c=new Body('#3f6f63',.02); c.limb([0,.03,.0],[0,.18,.012],.054,.056).ball([0,.215,.018],[.058,.062,.045]).ball([0,.03,.0],[.054,.055,.050]).slab([0,.115,.062],[.13,.30,.05],.02,{ cut:true,k:.008 });
  c.ball([0,.035,-.052],[.040,.075,.045],{ cut:true,k:.012 }).rough((x,y,z)=>.0025*Math.sin(x*190)*Math.sin(y*190));
  return join([[yield* c.sculpt({ cell:.0095,box:[-.09,-.05,-.08,.09,.31,.09],shade:.75 })],[new THREE.CapsuleGeometry(.052,.175,4,16).scale(1,1,.24).translate(0,.115,.050),'#c9a06a'],[wire([[-.052,.120,.020],[-.046,.128,-.034],[0,.132,-.047],[.046,.128,-.034],[.052,.120,.020]],.0135,8,16),'#f1e4cb'],[orb(0,.20,-.040,.026,.026,.024,undefined,10),'#f1e4cb']]);
}
// De pluk haar: kort en eigenwijs, en met de jaren steeds langer over de rugleuning.
function* tuft() {
  const pos=[], half=[], far=[], clr=[], idx=[], N=12, S=5, A=V(), B=V(), T=V(), U=V(), W=V();
  for (let k=0; k<210; k++) { if (k%25===24) yield;
    const a=rnd(k)*tau, r=.115*Math.sqrt(rnd(k+50)), x0=Math.sin(a)*r, z0=-.30+Math.cos(a)*r*.62, up=.07+.11*rnd(k+9), lean=(rnd(k+3)-.5)*.26, curl=(rnd(k+17)-.5)*.20, fall=.50+.55*rnd(k+23), side=x0*2.4+(rnd(k+31)-.5)*.10, tone=.80+.3*rnd(k+41);
    const short=u=>A.set(x0*(1+u*.9)+lean*u*u+curl*Math.sin(u*3),1.235+up*Math.sin(u*1.75),z0-.02*u-.05*u*u).clone(), path=v=>{ return v<.3?B.set(x0*(1+v),1.25+.10*Math.sin(v/.3*1.57),z0-(z0+.40)*v/.3*.6-.03*v).clone():B.set(x0*1.3+side*(v-.3)*.9+.022*Math.sin(v*9+k),1.35-(v-.3)**1.25*fall*1.25,-.40-.125*smooth(.3,.48,v)+.13*(1.33-clamp(1.35-(v-.3)*fall,.3,1.33))*.9-.015*rnd(k)).clone(); }, mid=u=>path(u*.40), long=u=>path(u*1.15);
    const base=pos.length/3; for (let i=0; i<=N; i++) for (const [f,out] of [[short,pos],[mid,half],[long,far]]) { const u=i/N, p=f(u); T.copy(f(Math.min(1,u+.03))).sub(f(Math.max(0,u-.03))).normalize(); U.set(.3,.1,1).cross(T).normalize(); W.crossVectors(T,U); const w=.0078*(1-u*u*.93);
      for (let j=0; j<S; j++) { const q=j/S*tau; out.push(p.x+(U.x*Math.cos(q)+W.x*Math.sin(q))*w,p.y+(U.y*Math.cos(q)+W.y*Math.sin(q))*w,p.z+(U.z*Math.cos(q)+W.z*Math.sin(q))*w); if (out===pos) { const t=tone*(.72+.4*u); clr.push(t,t,t); } } }
    for (let i=0; i<N; i++) for (let j=0; j<S; j++) { const p=base+i*S+j, q=base+i*S+(j+1)%S; idx.push(p,q,p+S,q,q+S,p+S); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aHalf',new THREE.Float32BufferAttribute(half,3)); g.setAttribute('aFar',new THREE.Float32BufferAttribute(far,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- de kat ---------- */
function* cat() {
  const GREY='#7d8290', WHITE='#f6f1e6', rough=(x,y,z)=>((noise(x*11,y*6,z*11)-.5)*.045+(noise(x*25,y*12,z*25)-.5)*.018)*clamp((y-.04)*7);
  const b=new Clay(GREY,.1);
  b.ball([0,.38,-.32],[.43,.38,.44]).limb([0,.5,-.24],[0,1.04,.06],.37,.27).ball([.3,.3,-.12],[.2,.29,.33],{ both:true,rot:[.25,0,-.08] }).ball([0,.82,.15],[.25,.33,.2],{ c:WHITE,edge:.1 }).ball([.15,.92,.1],[.15,.22,.17],{ both:true })
    .limb([.135,.8,.2],[.125,.12,.3],.112,.078,{ both:true,k:.05 }).ball([.127,.068,.37],[.096,.068,.135],{ both:true,k:.04,c:WHITE,edge:.05 }).ball([.33,.07,.2],[.105,.07,.18],{ both:true,k:.05,c:WHITE,edge:.05 }).limb([0,1.05,.06],[0,1.34,.13],.25,.2,{ k:.1 })
    .tube([[0,.17,-.66],[.36,.125,-.74],[.68,.11,-.46],[.76,.105,-.04],[.62,.1,.32],[.4,.1,.5]],[.1,.105,.1,.095,.09,.07],{ k:.06 }).paint([0,1.0,.3],[.19,.36,.16],WHITE,{ soft:.4,power:.95 }).paint([.42,.1,.5],[.12,.1,.12],WHITE,{ soft:.4 }).rough(rough);
  const h=new Clay(GREY,.06);
  h.ball([0,.05,.02],[.3,.265,.275]).ball([.16,-.03,.12],[.16,.145,.16],{ both:true }).limb([0,.1,.22],[0,-.01,.35],.08,.062,{ k:.07,c:WHITE,edge:.06 }).ball([.062,-.07,.32],[.082,.07,.078],{ both:true,k:.035,c:WHITE,edge:.05 }).ball([0,-.13,.27],[.08,.055,.075],{ k:.03,c:WHITE,edge:.04 })
    .limb([.17,.21,-.01],[.235,.42,-.04],.12,.028,{ both:true,k:.05 }).limb([.11,.23,-.02],[.22,.4,-.04],.08,.024,{ both:true,k:.04 }).ball([.19,.3,.065],[.064,.1,.05],{ both:true,cut:true,k:.03,rot:[-.1,0,-.24] })
    .paint([0,-.15,.24],[.22,.13,.2],WHITE,{ soft:.4,power:.95 }).paint([0,.10,.30],[.045,.20,.12],WHITE,{ soft:.4,power:.9 }).paint([.195,.31,.04],[.07,.12,.05],'#d98b80',{ both:true,soft:.4,power:.75 }).rough((x,y,z)=>rough(x,y+1,z)*.45*clamp((.28-z)*5));
  const f=[[orb(0,-.024,.405,.04,.027,.024,[-.25,0,0],16),'#c9736a',{ gloss:.6 }],[wire([[0,-.045,.413],[0,-.08,.41]],.005),'#5c3a34'],[wire([[-.075,-.112,.372],[-.04,-.104,.398],[0,-.084,.41],[.04,-.104,.398],[.075,-.112,.372]],.005,6,24),'#5c3a34']];
  for (const k of [-1,1]) { f.push([orb(k*.125,.085,.246,.062,.057,.05,[0,k*.3,k*.16],22),'#2a2226'],[orb(k*.127,.085,.258,.053,.049,.047,[0,k*.3,k*.12],22),'#e2b23c',{ gloss:.9 }],[orb(k*.132,.086,.295,.026,.036,.015,[0,k*.3,0],14),'#0c0a0c',{ gloss:1 }],[orb(k*.132-.013,.106,.306,.0105,.0105,.007,undefined,8),[4,4,4]]);
    // Half dichte oogleden: hij heeft het wel gezien.
    f.push([new THREE.SphereGeometry(1,18,10,0,tau,0,1.22).scale(.0565,.0525,.0500).rotateX(.30).rotateZ(-k*.10).translate(k*.127,.0855,.2585),'#6c7180']);
    for (let i=0; i<4; i++) f.push([wire([[k*.095,-.05-i*.013,.375],[k*.25,-.035-i*.026,.385],[k*.44,-.05-i*.055,.31-.02*i]],.0028,4,10),'#fffaf0']); }
  // Voor na heel veel jaren: een vergiet als helm.
  const hat=join([[new THREE.SphereGeometry(.335,36,14,0,tau,0,Math.PI*.46).scale(1,.86,1).translate(0,.115,-.03),'#c9ced4',{ gloss:.85 }],[new THREE.TorusGeometry(.337,.018,8,44).rotateX(Math.PI/2).translate(0,.150,-.03),'#dfe3e6',{ gloss:.9 }],...[-1,1].map(s=>[new THREE.TorusGeometry(.07,.014,7,18,Math.PI).rotateX(Math.PI/2).rotateY(s*Math.PI/2).translate(s*.335,.155,-.03),'#dfe3e6',{ gloss:.9 }]),
    ...Array.from({ length:46 },(_,i)=>{ const y=1-.78*(i+.8)/46, a=i*2.39996, r=Math.sqrt(1-y*y); return [new THREE.CylinderGeometry(.0125,.0125,.012,7).rotateX(Math.PI/2).lookAt(V(Math.sin(a)*r,y,Math.cos(a)*r)).translate(Math.sin(a)*r*.334,.115+y*.334*.86,-.03+Math.cos(a)*r*.334),'#2c2f38']; }),
    [wire([[-.31,.13,.06],[-.27,-.08,.12],[-.14,-.235,.19],[0,-.262,.215],[.14,-.235,.19],[.27,-.08,.12],[.31,.13,.06]],.013,7,30),'#a33a2c']]);
  return { body:join([[yield* b.sculpt({ cell:.040,box:[-.62,-.06,-.95,.95,1.42,.68],floor:0,shade:.75 })]]),head:join([[yield* h.sculpt({ cell:.0235,box:[-.46,-.32,-.32,.46,.5,.46],shade:.65 })]]),face:join(f),hat };
}

/* ---------- de kamer ---------- */
const SIZE=[7.2,2.9];   // het stuk muur dat ouder wordt, vanaf het midden
function wallpaper() {
  return plaatje(512,512,(x)=>{
    x.fillStyle='#2f6965'; x.fillRect(0,0,512,512);
    const leaf=(a,l,w,c)=>{ x.save(); x.rotate(a); x.fillStyle=c; x.beginPath(); x.moveTo(0,0); x.bezierCurveTo(w,-l*.3,w*.9,-l*.75,0,-l); x.bezierCurveTo(-w*.9,-l*.75,-w,-l*.3,0,0); x.fill(); x.restore(); };
    for (const [cx,cy] of [[128,128],[384,384],[128,640],[384,-128],[640,128],[-128,384]]) { x.save(); x.translate(cx,cy+30);
      x.strokeStyle='#8ab39c'; x.lineWidth=6; x.lineCap='round'; for (const s of [-1,1]) { x.beginPath(); x.moveTo(0,104); x.bezierCurveTo(s*70,80,s*98,10,s*58,-34); x.bezierCurveTo(s*34,-58,s*14,-34,s*30,-16); x.stroke(); }
      for (const s of [-1,1]) { for (let i=0; i<4; i++) { x.save(); x.translate(s*(52+22*Math.sin(i*.9+.3)),84-i*30); leaf(s*(1.2-.3*i),44-3*i,13,'#6fa38c'); x.restore(); } }
      for (let i=-3; i<=3; i++) leaf(i*.38,78-Math.abs(i)*9,15,i%2?'#d9bd84':'#c7a467'); leaf(0,96,11,'#efd9a4'); x.fillStyle='#b98f52'; x.beginPath(); x.arc(0,2,11,0,tau); x.fill(); leaf(Math.PI,54,10,'#8ab39c'); x.restore(); }
    for (let i=0; i<2600; i++) { x.fillStyle=i%2?'#ffffff08':'#0000000d'; x.fillRect(rnd(i)*512,rnd(i+7)*512,1.4,5+rnd(i+2)*9); }
  });
}
// Wat er met de muur gebeurt: r = barsten, g = loslatend behang, b = vlekken. Hoe lichter, hoe eerder.
const SEEDS=[[-.42,2.62,-1.25,.3],[1.02,2.75,-2.0,1.4],[-2.45,2.2,-.9,.6],[2.35,1.15,1.9,.5],[.42,1.05,1.2,.7],[-3.0,1.2,.6,.9],[3.1,2.7,-1.9,.2]];
function damage() {
  return plaatje(1024,412,(x,w,h)=>{
    x.fillStyle='#000'; x.fillRect(0,0,w,h); x.globalCompositeOperation='lighten'; x.lineCap='round'; const S=w/SIZE[0], X=v=>(v+SIZE[0]/2)*S, Y=v=>h-v*S;
    const grow=(px,py,a,born,wide,len,k)=>{ let v=born; for (let i=0; i<len; i++) { a+=(rnd(k*17+i)-.5)*1.15; const q=.045+.05*rnd(k*7+i), nx=px+Math.cos(a)*q, ny=py+Math.sin(a)*q; const c=Math.round(255*clamp(1-v)); x.strokeStyle=`rgb(${c},0,0)`; x.lineWidth=wide*(1-i/len*.75); x.beginPath(); x.moveTo(X(px),Y(py)); x.lineTo(X(nx),Y(ny)); x.stroke(); if (wide>1.6&&rnd(k*3+i*5)<.30) grow(nx,ny,a+(rnd(i+k)<.5?-1:1)*(.6+.6*rnd(i)),v+.02,wide*.55,len*.45|0,k*3+i+1); px=nx; py=ny; v+=.62/len; if (v>.98) return; } };
    SEEDS.forEach(([a,b,d,s],i)=>grow(a,b,d,.10+.40*rnd(i*5+3)*(i>1?1:.2),5,30,i*11+3));
    const g=[[-.35,2.55,.42,.22],[.55,.98,.34,.36],[2.55,2.0,.55,.30],[-2.6,1.3,.55,.26],[1.05,2.75,.45,.5],[3.1,1.2,.5,.55],[-3.2,2.4,.6,.45],[.15,1.9,.25,.62]]; g.forEach(([a,b,r,born],i)=>{ const q=x.createRadialGradient(X(a),Y(b),0,X(a),Y(b),r*S*1.6), c=Math.round(255*(1-born)); q.addColorStop(0,`rgb(0,${c},0)`); q.addColorStop(1,'rgb(0,0,0)'); x.fillStyle=q; x.fillRect(0,0,w,h); });
  },true);
}
function oldWall(u,map,harm) {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.9 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ uAge:u.uAge,uPaper:{ value:map },uHarm:{ value:harm },uGrit:{ value:grit() } });
    s.vertexShader='varying vec2 vAt; varying float vFront;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=(modelMatrix*vec4(position,1.)).xy; vFront=normal.z;');
    s.fragmentShader='varying vec2 vAt; varying float vFront; uniform float uAge; uniform sampler2D uPaper,uHarm,uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      vec2 hu=vec2(vAt.x/${SIZE[0].toFixed(2)}+.5,vAt.y/${SIZE[1].toFixed(2)}); vec4 gr=texture2D(uGrit,vAt*.55), fine=texture2D(uGrit,vAt*2.6); vec3 pap=texture2D(uPaper,vAt/1.05).rgb;
      float inside=step(0.,hu.x)*step(hu.x,1.)*vFront; vec3 harm=texture2D(uHarm,hu).rgb*inside; float age=uAge;
      // Verkleuren, met lichte randen van vocht.
      float g0=dot(pap,vec3(.3,.6,.1)); pap=mix(pap,vec3(g0)*vec3(1.12,1.,.76),age*.42); float damp=gr.r*.7+gr.g*.3; pap*=1.-.34*age*smoothstep(.45,.62,damp)*smoothstep(.72,.60,damp+.05)-.16*age;
      float loose=harm.g+(gr.r-.5)*.62+(fine.g-.5)*.16, edge=1.-age, bare=smoothstep(edge+.02,edge+.035,loose)*step(.03,harm.g), curl=smoothstep(edge-.045,edge+.01,loose)*(1.-bare)*step(.03,harm.g);
      vec3 plaster=mix(vec3(.62,.50,.38),vec3(.78,.67,.53),fine.r)*(.82+.3*gr.a); float brick=smoothstep(edge+.22,edge+.25,loose); vec2 b=vAt*vec2(4.6,13.); b.x+=.5*mod(floor(b.y),2.); vec2 bf=fract(b); float joint=step(.05,bf.x)*step(.13,bf.y);
      plaster=mix(plaster,mix(vec3(.42,.36,.30),mix(vec3(.38,.13,.08),vec3(.55,.22,.13),fract(sin(dot(floor(b),vec2(12.9,78.2)))*437.5)),joint),brick);
      pap=mix(pap,pap*.55+.42*vec3(.86,.76,.58),curl*.7); pap=mix(pap,plaster*(1.-.35*smoothstep(edge+.07,edge+.02,loose)),bare);
      float crack=smoothstep(edge,edge+.09,harm.r); pap=mix(pap,vec3(.035,.022,.02),crack*.94);
      diffuseColor.rgb=pap*mix(.4,1.,clamp(vFront,0.,1.));`); };
  m.customProgramCacheKey=()=>'hikmuur'; return m;
}
const planks=()=>plaatje(1024,512,(x,W,H)=>{ const rows=8, h=H/rows, tones=['#9a5f36','#a86a3e','#8c5430','#b07446','#945a34'];
  for (let j=0; j<rows; j++) { const cut=rnd(j+2)*W; for (const q of [0,1]) { x.fillStyle=tones[Math.floor(rnd(j*2+q+5)*5)]; for (const s of [0,-W]) x.fillRect(cut+q*W*.5+s,j*h,W*.5,h); }
    for (let i=0; i<80; i++) { x.strokeStyle=`rgba(50,20,8,${.05+.14*rnd(i+j)})`; x.lineWidth=.7+1.6*rnd(i*3); const y=j*h+rnd(i*7+j)*h, X=rnd(i+j*9)*W; for (const s of [X,X-W]) { x.beginPath(); x.moveTo(s,y); x.bezierCurveTo(s+90,y+(rnd(i)-.5)*8,s+170,y+(rnd(i+1)-.5)*8,s+180+220*rnd(i+4),y); x.stroke(); } }
    x.fillStyle='rgba(26,8,4,.62)'; x.fillRect(0,j*h,W,2.6); for (const s of [0,-W]) for (const q of [0,.5]) x.fillRect(cut+q*W+s,j*h,2.6,h); x.fillStyle='rgba(255,220,170,.10)'; x.fillRect(0,j*h+2.6,W,1.6); } });
function carpet() {
  return plaatje(1024,680,(x,W,H)=>{
    const box=(d,c)=>{ x.fillStyle=c; x.fillRect(d,d,W-2*d,H-2*d); }; box(0,'#e6cfa0'); box(12,'#1f2f52'); box(84,'#e6cfa0'); box(92,'#8c2f34'); box(108,'#e6cfa0'); box(114,'#22365e');
    const star=(cx,cy,r,a,b)=>{ x.save(); x.translate(cx,cy); for (let i=0; i<8; i++) { x.rotate(tau/8); x.fillStyle=i%2?a:b; x.beginPath(); x.moveTo(0,0); x.lineTo(r*.28,-r*.5); x.lineTo(0,-r); x.lineTo(-r*.28,-r*.5); x.fill(); } x.fillStyle='#e6cfa0'; x.beginPath(); x.arc(0,0,r*.2,0,tau); x.fill(); x.restore(); };
    for (let i=0; i<17; i++) for (const y of [48,H-48]) star(48+i*(W-96)/16,y,28,'#d0934c','#a8434a'); for (let j=1; j<10; j++) for (const X of [48,W-48]) star(X,48+j*(H-96)/10,28,'#d0934c','#a8434a');
    x.save(); x.translate(W/2,H/2); for (const [r,c] of [[250,'#e6cfa0'],[240,'#8c2f34'],[168,'#e6cfa0'],[160,'#22365e']]) { x.fillStyle=c; x.beginPath(); x.moveTo(0,-r*.86); x.quadraticCurveTo(r*.5,-r*.5,r*1.3,0); x.quadraticCurveTo(r*.5,r*.5,0,r*.86); x.quadraticCurveTo(-r*.5,r*.5,-r*1.3,0); x.quadraticCurveTo(-r*.5,-r*.5,0,-r*.86); x.fill(); } x.restore();
    star(W/2,H/2,108,'#d0934c','#e6cfa0'); for (const s of [-1,1]) for (const q of [-1,1]) { star(W/2+s*330,H/2+q*150,62,'#a8434a','#d0934c'); star(W/2+s*190,H/2+q*176,34,'#d0934c','#e6cfa0'); } for (const s of [-1,1]) star(W/2+s*215,H/2,44,'#d0934c','#e6cfa0');
    for (let i=0; i<9000; i++) { x.fillStyle=i%2?'#00000014':'#ffffff10'; x.fillRect(rnd(i)*W,rnd(i+7)*H,1.6,3+rnd(i+3)*7); } });
}
function dusk() { // buiten: avond boven de daken
  return plaatje(384,512,(x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#22306e'],[.38,'#5a4b94'],[.66,'#c06f8c'],[.84,'#f2a47c'],[1,'#ffc98a']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h);
    for (let i=0; i<30; i++) { x.fillStyle=`rgba(255,240,220,${.3+.6*rnd(i)})`; x.fillRect(rnd(i+3)*w,rnd(i+9)*h*.4,1.8,1.8); } for (let i=0; i<16; i++) { x.fillStyle='rgba(255,190,170,.12)'; x.beginPath(); x.ellipse(rnd(i+3)*w,180+rnd(i+8)*180,50+90*rnd(i+1),4+7*rnd(i+2),0,0,tau); x.fill(); }
    for (const [base,c,n,s] of [[418,'#6a4a7c',7,1],[462,'#3a2c58',5,2]]) for (let i=0; i<n; i++) { const X=i/n*w-8, W=w/n+6, y=base-36*rnd(i*s+s+2); x.fillStyle=c; x.fillRect(X,y,W,h-y); x.beginPath(); x.moveTo(X-4,y); x.lineTo(X+W/2,y-34); x.lineTo(X+W+4,y); x.fill(); x.fillRect(X+W*.68,y-36,7,24); for (let k=0; k<4; k++) if (rnd(i*9+k+s)<.6) { x.fillStyle='#ffd079'; x.fillRect(X+12+(k%2)*W*.42,y+12+(k>>1)*24,9,12); x.fillStyle=c; } } });
}
const ART=[ // schilderijen: [x, y, breed, hoog, waar], op of naast de schoorsteen
  [FIRE,1.93,.98,.66,WALL+BREAST],[.02,1.98,.36,.46,WALL],[.02,1.38,.32,.30,WALL],[2.28,1.92,.52,.40,WALL],[2.32,1.37,.34,.42,WALL],[-2.72,1.86,.46,.58,WALL]];
function paintings() {
  return plaatje(1024,512,(x)=>{
    const cell=(i,draw)=>{ x.save(); x.beginPath(); x.rect((i%4)*256,(i>>2)*256,256,256); x.clip(); x.translate((i%4)*256,(i>>2)*256); draw(); for (let k=0; k<260; k++) { x.fillStyle=k%2?'#ffffff0c':'#0000000e'; x.fillRect(rnd(k)*256,rnd(k+5)*256,18*rnd(k+8),2); } x.restore(); }, sky=(a,b,h=256)=>{ const g=x.createLinearGradient(0,0,0,h); g.addColorStop(0,a); g.addColorStop(1,b); x.fillStyle=g; x.fillRect(0,0,256,256); }, blob=(c,...e)=>{ x.fillStyle=c; x.beginPath(); x.ellipse(...e,0,0,tau); x.fill(); };
    cell(0,()=>{ sky('#e9b27a','#f6dfb0',150); blob('#fff0c8',182,92,17,20); x.fillStyle='#8d9fb0'; x.beginPath(); x.moveTo(0,130); x.lineTo(52,72); x.lineTo(92,112); x.lineTo(150,58); x.lineTo(214,120); x.lineTo(256,96); x.lineTo(256,160); x.lineTo(0,160); x.fill(); x.fillStyle='#6f9a86'; x.fillRect(0,138,256,24); x.fillStyle='#4d7f98'; x.fillRect(0,158,256,98); for (let i=0; i<26; i++) { x.fillStyle='#ffe3ac55'; x.fillRect(150+50*(rnd(i)-.3),162+i*3.4,14+30*rnd(i+3),1.8); } x.fillStyle='#5a3424'; x.beginPath(); x.moveTo(62,186); x.lineTo(132,186); x.lineTo(120,204); x.lineTo(74,204); x.fill(); x.fillStyle='#fbf3e0'; x.beginPath(); x.moveTo(98,110); x.lineTo(98,182); x.lineTo(138,182); x.fill(); x.fillStyle='#e9d5b0'; x.beginPath(); x.moveTo(94,120); x.lineTo(94,182); x.lineTo(64,182); x.fill(); });
    // Een deftige kat, een vaas, een vuurtoren, een berg en een peer.
    cell(1,()=>{ sky('#4a3a34','#7a5a46'); blob('#3a4a6a',128,262,92,92); blob('#f4ead6',128,190,30,30); x.fillStyle='#c98a4a'; for (const s of [-1,1]) { x.beginPath(); x.moveTo(128+s*58,112); x.lineTo(128+s*52,40); x.lineTo(128+s*14,74); x.fill(); } blob('#c98a4a',128,118,62,54); blob('#f4ead6',128,142,30,22); blob('#1c1410',106,112,7,11); blob('#1c1410',150,112,7,11); blob('#a8564a',128,131,6,4); x.fillStyle='#a83a3a'; x.fillRect(96,170,64,10); });
    cell(2,()=>{ sky('#cfd9c6','#e9e2c8'); blob('#7a4a3a',128,250,150,46); x.fillStyle='#3f6f8a'; x.beginPath(); x.moveTo(104,120); x.quadraticCurveTo(70,190,108,228); x.lineTo(150,228); x.quadraticCurveTo(188,190,154,120); x.fill(); for (let i=0; i<9; i++) { const a=i*.7-2.8; x.strokeStyle='#55753f'; x.lineWidth=4; x.beginPath(); x.moveTo(128,130); x.lineTo(128+Math.cos(a)*58,84+Math.sin(a)*40); x.stroke(); blob(i%2?'#d9643a':'#f0b04a',128+Math.cos(a)*62,82+Math.sin(a)*44,19,18); } });
    cell(3,()=>{ sky('#7fb0c4','#f0d9b4',190); x.fillStyle='#3f7a94'; x.fillRect(0,170,256,90); x.fillStyle='#6a5a4a'; x.beginPath(); x.moveTo(110,190); x.quadraticCurveTo(170,140,256,176); x.lineTo(256,256); x.lineTo(90,256); x.fill(); x.fillStyle='#f6efe0'; x.beginPath(); x.moveTo(168,160); x.lineTo(174,66); x.lineTo(200,66); x.lineTo(206,160); x.fill(); x.fillStyle='#b8453a'; x.fillRect(172,96,30,16); x.fillRect(170,128,34,16); x.fillStyle='#3a2c30'; x.fillRect(172,50,30,16); blob('#fff0b0',187,58,8,6); });
    cell(4,()=>{ sky('#e9d5b0','#d9b98a'); blob('#8a5a3a',128,236,150,36); blob('#9aa84a',128,176,46,46); blob('#a8b45a',128,124,27,42); blob('#c0c878',112,160,14,26); x.strokeStyle='#5a3a24'; x.lineWidth=7; x.beginPath(); x.moveTo(128,88); x.quadraticCurveTo(130,66,146,56); x.stroke(); });
    cell(5,()=>{ sky('#6a86a8','#e4c6a4',170); x.fillStyle='#5a6a86'; x.beginPath(); x.moveTo(10,200); x.lineTo(118,54); x.lineTo(230,200); x.fill(); x.fillStyle='#f4f0ea'; x.beginPath(); x.moveTo(86,98); x.lineTo(118,54); x.lineTo(152,98); x.lineTo(130,90); x.lineTo(114,106); x.lineTo(102,90); x.fill(); x.fillStyle='#4a6a4a'; x.fillRect(0,190,256,70); for (let i=0; i<12; i++) { const X=12+i*21, Y=200+22*rnd(i); x.fillStyle='#2f4a3a'; x.beginPath(); x.moveTo(X-11,Y+30); x.lineTo(X,Y-14); x.lineTo(X+11,Y+30); x.fill(); } });
    x.fillStyle='#33251d'; x.fillRect(512,256,512,256);
  });
}
// Vaste delen: lambrisering, schoorsteen, raam, plinten.
const shell=(g,{ box,rod,disc,ball })=>{
  const wood='#6b3d26', deep='#4f2b1b', cream='#e9dabb', H=.90;
  const dado=(x0,x1,z)=>{ box(g,wood,(x0+x1)/2,H/2,z+.012,x1-x0,H,.024); shine(box(g,wood,(x0+x1)/2,H+.012,z+.035,x1-x0,.045,.07,.012),.3); shine(box(g,deep,(x0+x1)/2,.07,z+.028,x1-x0,.14,.05,.012),.25); const n=Math.max(1,Math.round((x1-x0)/.52)), w=(x1-x0)/n; for (let i=0; i<n; i++) { box(g,deep,x0+w*(i+.5),.50,z+.026,w-.10,.62,.014); shine(box(g,'#75452b',x0+w*(i+.5),.50,z+.030,w-.15,.56,.022,.010),.25); } };
  dado(-9,FIRE-.95,WALL); dado(FIRE+.95,9,WALL); dado(FIRE-.95,FIRE-.70,WALL+BREAST); dado(FIRE+.70,FIRE+.95,WALL+BREAST);
  for (const z of [WALL]) { box(g,cream,0,2.86,z+.05,18,.10,.12,.02); box(g,cream,0,2.79,z+.03,18,.035,.07,.01); } box(g,cream,FIRE,2.86,WALL+BREAST+.05,1.98,.10,.12,.02); box(g,cream,FIRE,2.79,WALL+BREAST+.03,1.95,.035,.07,.01);
  // De haard, met een bewerkte schouw.
  const z=WALL+BREAST, stone='#e4d4b4', dim='#cdb994'; for (const s of [-1,1]) { box(g,stone,FIRE+s*.60,.50,z+.07,.24,1.0,.16,.015); box(g,dim,FIRE+s*.60,.52,z+.155,.14,.66,.02,.008); box(g,stone,FIRE+s*.60,.07,z+.09,.29,.14,.21,.015); box(g,stone,FIRE+s*.60,.94,z+.10,.28,.12,.23,.015); ball(g,dim,FIRE+s*.60,.94,z+.215,.034,.034,.018); }
  box(g,stone,FIRE,.94,z+.07,1.0,.20,.15,.012); box(g,dim,FIRE,.94,z+.15,.70,.10,.02,.008); for (let i=-4; i<=4; i++) ball(g,stone,FIRE+i*.075,.94,z+.165,.022,.030,.012); box(g,'#efe2c6',FIRE,1.075,z+.12,1.62,.055,.36,.018); box(g,stone,FIRE,1.035,z+.10,1.50,.04,.28,.012);
  for (const s of [-1,1]) box(g,'#3a2420',FIRE+s*.455,.42,z-.06,.07,.86,.30); box(g,'#3a2420',FIRE,.82,z-.06,.92,.07,.30); box(g,'#251614',FIRE,.42,z-.20,.92,.86,.02); box(g,'#4a3430',FIRE,-.0,z+.22,1.7,.035,.52,.01); box(g,'#33211d',FIRE,.02,z-.04,.86,.03,.32);
  for (const [x,y,q,r] of [[-.02,.10,-.02,.10],[.06,.10,.09,-.16],[-.03,.185,.04,.25]]) { const l=rod(g,'#4a2c1c',[FIRE+x-.24,y-r*.12,z+q-.04],[FIRE+x+.24,y+r*.12,z+q+.02],.045); l.userData.gloss=0; } for (const s of [-1,1]) { rod(g,'#2a2226',[FIRE+s*.22,.0,z+.13],[FIRE+s*.22,.24,z+.13],.012); ball(g,'#c9964f',FIRE+s*.22,.26,z+.13,.026).userData.gloss=.9; }
  // Het raam met kozijn en vensterbank.
  const wx=1.22, wy=1.72, ww=.98, wh=1.36; for (const s of [-1,1]) { box(g,cream,wx+s*(ww/2+.045),wy,WALL+.04,.10,wh+.18,.12,.012); box(g,cream,wx,wy+s*(wh/2+.045),WALL+.04,ww+.19,.10,.12,.012); } box(g,cream,wx,wy,WALL+.02,.045,wh,.05,.008); box(g,cream,wx,wy+.16,WALL+.02,ww,.045,.05,.008); shine(box(g,cream,wx,wy-wh/2-.09,WALL+.11,ww+.34,.045,.24,.015),.3); rod(g,'#c9964f',[wx-.86,wy+wh/2+.17,WALL+.13],[wx+.86,wy+wh/2+.17,WALL+.13],.017); for (const s of [-1,1]) shine(ball(g,'#c9964f',wx+s*.88,wy+wh/2+.17,WALL+.13,.036),.9);
};
function curtains() { const L=[]; for (const s of [-1,1]) { const N=60, R=14, pos=[], idx=[], clr=[], c=new THREE.Color(); for (let i=0; i<=N; i++) for (let j=0; j<=R; j++) { const u=i/N, v=j/R, y=2.56-v*2.0, tie=Math.exp(-(((y-1.28)/.30)**2)), k=1-.52*tie-.10*(1-v), f=Math.sin(u*tau*6.5+s); pos.push(1.22+s*(.86-.50*u*k),y,WALL+.13+.030*f*(1.15-tie*.6)); c.set('#a5482f').multiplyScalar(.62+.38*(f*.5+.5)); clr.push(c.r,c.g,c.b); if (i<N&&j<R) { const a=i*(R+1)+j; s>0?idx.push(a,a+R+1,a+1,a+1,a+R+1,a+R+2):idx.push(a,a+1,a+R+1,a+1,a+R+2,a+R+1); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); const n=g.attributes.normal; for (let i=0; i<n.count; i++) if (n.getZ(i)<0) n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i)); L.push([g]); L.push([wire([[1.22+s*.93,1.32,WALL+.05],[1.22+s*.75,1.24,WALL+.19],[1.22+s*.56,1.28,WALL+.16]],.016,7,12),'#d9ab5c',{ gloss:.4 }]); } return join(L); }

/* Elk los ding: waar het staat, hoe hoog het springt (hop), wanneer het mee gaat doen (on),
   hoe scheef het op den duur hangt (crook), en op welke veren het komt te staan. */
function* things() {
  const L=[], P=[], add=(o,build)=>{ const part=P.length+1; P.push({ hop:1,on:0,lag:0,crook:0,spring:0,feet:[],turn:0,sway:0,...o }); if (build) L.push({ [build.isBufferGeometry?'g':'build']:build,part }); return part; };
  const gear=(part,born,mid,build)=>L.push({ build,part,born,mid }), four=(x,z)=>[[-x,-z],[x,-z],[-x,z],[x,z]];
  const brass='#d6a251', steel='#aeb6bd', rope='#d9bd8a', tape='#e6dcc0';
  L.push({ build:shell,part:0 },{ g:curtains(),part:0 });
  const chair=add({ at:[CHAIR[0],0,CHAIR[1]],turn:CHAIR[2],hop:1.0,spring:.95,feet:four(.33,.32),r:.066,crook:.045 },yield* armchair()); L.push({ g:yield* sitter(),part:chair });
  const front=(x,y,z)=>{ const c=Math.cos(CHAIR[2]), s=Math.sin(CHAIR[2]); return [CHAIR[0]+x*c+z*s,y,CHAIR[1]-x*s+z*c]; };
  const pouf=add({ at:front(0,0,1.02),turn:CHAIR[2],hop:1.0,spring:.95,feet:four(.17,.13),r:.050,crook:.045 },(g,{ box,disc })=>{ box(g,'#a34724',0,.29,0,.50,.19,.38,.07); box(g,'#8a3a1e',0,.215,0,.47,.05,.35,.02); for (const [x,z] of four(.19,.13)) shine(disc(g,'#4a2716',x,.10,z,.017,.20,.026,10),.5); });
  const slof=yield* slipper(), slip=[-1,1].map((s,i)=>add({ at:front(s*.098,.462,1.135),ride:chair,turn:CHAIR[2],hop:.55,on:.02,lag:.05+.03*i,lean:s*.10 },slof));
  const lamp=add({ at:[1.70,0,.24],hop:.75,on:.05,lag:.05,spring:.24,feet:[[0,0]],r:.10,crook:.10,sway:.10 },(g,{ disc,rod,ball })=>{ shine(disc(g,'#5a3420',0,.02,0,.165,.04,.15,30),.5); shine(rod(g,brass,[0,.03,0],[0,1.50,0],.014),.9); for (const y of [.10,.72,1.36]) shine(ball(g,brass,0,y,0,.030,.024,.030),.9); });
  const table=add({ at:[1.38,0,-.52],hop:.7,on:.08,lag:.07,spring:.22,feet:four(.13,.13),r:.036,crook:.06 },(g,{ disc,rod,box })=>{ shine(disc(g,'#7a4527',0,.56,0,.25,.028,.25,40),.5); shine(disc(g,'#5f331c',0,.535,0,.21,.03,.23,36),.3); for (const [x,z] of four(.15,.15)) shine(rod(g,'#5f331c',[x,.0,z],[x*.72,.54,z*.72],.014),.4); disc(g,'#5f331c',0,.20,0,.13,.018,.13,24); });
  const jug=add({ at:[1.33,.575,-.55],ride:table,hop:.5,on:.06,lag:.04 },(g,{ lathe })=>{ shine(lathe(g,'#e9dfc9',[[0,0],[.062,0],[.082,.05],[.080,.11],[.052,.17],[.050,.20],[.064,.225],[.058,.222],[.044,.20],[.0,.19]],26),.7); const h=wire([[.055,.19,0],[.115,.18,0],[.118,.11,0],[.076,.07,0]],.010,8,14); g.add(new THREE.Mesh(h,new THREE.MeshStandardMaterial({ color:'#e9dfc9' }))); });
  const book=add({ at:[1.50,.575,-.42],ride:table,turn:.5,hop:.45,on:.10,lag:.06 },(g,{ box })=>{ box(g,'#7a2f38',0,.018,0,.15,.036,.21,.006); box(g,'#efe4c8',.004,.018,.003,.145,.026,.205); box(g,'#33566a',.01,.053,-.01,.14,.030,.19,.006); });
  const mantel=(x,o,build)=>add({ at:[FIRE+x,1.103,WALL+BREAST+.13],hop:.42,on:.10+.05*rnd(P.length),lag:.05+.03*rnd(P.length+3),crook:.10*(P.length%2?1:-1),...o },build);
  const clock=mantel(.02,{ hop:.34 },(g,{ box,disc,ball })=>{ shine(box(g,'#5a3018',0,.025,0,.34,.05,.14,.012),.4); const b=shine(disc(g,'#74401f',0,.145,0,.115,.11,.115,40),.4); b.rotation.x=Math.PI/2; box(g,'#74401f',0,.075,0,.23,.10,.11,.01); const f=disc(g,'#f3ead2',0,.145,.056,.082,.012,.082,36); f.rotation.x=Math.PI/2; for (let i=0; i<12; i++) box(g,'#3a2a22',Math.sin(i*tau/12)*.068,.145+Math.cos(i*tau/12)*.068,.064,.005,.012,.002).rotation.z=-i*tau/12; box(g,'#2a1c18',.012,.163,.065,.006,.046,.002).rotation.z=-.5; box(g,'#2a1c18',-.022,.133,.066,.005,.064,.002).rotation.z=2.1; shine(ball(g,brass,0,.265,0,.014),.9); });
  mantel(-.60,{ hop:.5 },(g,{ lathe })=>shine(lathe(g,'#3d6f8c',[[0,0],[.045,0],[.072,.06],[.066,.13],[.028,.19],[.030,.23],[.044,.25],[.036,.25],[.022,.22],[0,.21]],28),.8));
  mantel(-.42,{ hop:.55 },(g,{ lathe })=>shine(lathe(g,'#c9753f',[[0,0],[.034,0],[.050,.035],[.044,.09],[.022,.125],[.030,.15],[.022,.148],[0,.12]],24),.8));
  for (const x of [.36,.47,.56]) mantel(x,{ hop:.5 },(g,{ lathe,disc })=>{ const h=.12+.05*((x*100)%3); shine(lathe(g,brass,[[0,0],[.040,0],[.036,.012],[.012,.022],[.011,h],[.024,h+.012],[.022,h+.02],[0,h+.02]],18),.9); disc(g,'#f3ead2',0,h+.075,0,.011,.12,.010,10); });
  const pics=ART.map(([x,y,w,h,z],i)=>add({ at:[x,y+h/2+.03,z+.034],hang:true,hop:.10,on:.10+.06*(i%3),lag:.02+.02*i,crook:[.10,-.34,.26,.22,-.42,.30][i],sway:.34-.2*(i?0:1) },(g,{ box,rod })=>{
    const gold=['#c9964f','#4a2a1c','#b98a4a','#6b4024','#c9964f','#8a5a34'][i], t=i?.045:.075; for (const s of [-1,1]) { shine(box(g,gold,s*(w/2+t/2-.006),-h/2-.03,.005,t,h+2*t-.012,.045,.012),.5); shine(box(g,gold,0,-h/2-.03+s*(h/2+t/2-.006),.005,w+2*t-.012,t,.045,.012),.5); } box(g,'#2a1c18',0,-h/2-.03,-.008,w,h,.01); }));
  const pot=add({ at:[-2.42,0,-1.62],hop:.5,on:.12,lag:.08,spring:.18,feet:[[0,0]],r:.13,crook:.05 },(g,{ lathe,rod,ball })=>{ shine(lathe(g,'#c46f42',[[0,0],[.145,0],[.185,.26],[.205,.265],[.205,.31],[.175,.31],[.165,.27],[0,.27]],32),.2); disc0(g); function disc0() { const m=ball(g,'#3a2418',0,.27,0,.17,.02,.17); return m; } });
  const kast=add({ at:[3.12,0,WALL+.27],hop:.35,on:.22,lag:.09,spring:.16,feet:four(.52,.12),r:.05,crook:.035 },(g,{ box,disc })=>{ const w=1.24; for (const s of [-1,1]) shine(box(g,'#5f351f',s*(w/2),1.05,0,.05,2.1,.32,.01),.3); box(g,'#3a2014',0,1.05,-.15,w,2.1,.02); for (let j=0; j<6; j++) shine(box(g,'#6b3d24',0,.03+j*.41,0,w,.04,.32,.008),.3); shine(box(g,'#6b3d24',0,2.11,0,w+.12,.06,.38,.015),.3);
    for (let j=0; j<5; j++) { let x=-w/2+.05, k=j*41; while (x<w/2-.09) { k++; const t=.026+.034*rnd(k), h=.22+.12*rnd(k+3); if (rnd(k+8)<.07) { x+=.08; continue; } const b=shine(box(g,['#7c2f3a','#2f4a56','#c08a45','#506048','#8d5140','#d9c096','#3d3350','#a5633c','#e3d2ac'][Math.floor(rnd(k+2)*9)],x+t/2,.05+j*.41+h/2,.02+.02*rnd(k+6),t*.93,h,.21,.004),.15); if (rnd(k+7)<.10) b.rotation.z=-.10; x+=t; } } });
  const radio=add({ at:[-3.55,0,WALL+.32],hop:.35,on:.20,lag:.09,spring:.16,feet:four(.36,.14),r:.05,crook:.035 },(g,{ box,disc,rod })=>{ shine(box(g,'#6b3d24',0,.44,0,1.0,.68,.42,.03),.4); for (const s of [-1,1]) { shine(box(g,'#7a4a2c',s*.245,.44,.212,.44,.56,.012,.01),.4); shine(disc(g,brass,s*.05,.46,.226,.015,.02),.9).rotation.x=Math.PI/2; } for (const [x,z] of four(.42,.15)) shine(rod(g,'#4a2716',[x,0,z],[x*.95,.12,z*.9],.020),.4); });
  // Pleisters, planken, spanbanden en bouten: wie zo lang hikt, zet alles vast. Ze komen er gelijkmatig bij.
  const X=(p,b,x,y,z,s,a,c=tape)=>{ for (const q of [0,1]) gear(p,b+.03*q,[x,y,z],(g,{ box })=>{ const m=box(g,c,x,y,z+q*.003,s,s*.27,.005,.002); m.rotation.z=a+q*1.45; }); };
  X(0,.30,-.40,2.50,WALL+.012,.26,.4); X(0,.44,.86,2.66,WALL+.012,.24,.9); X(0,.52,.44,1.16,WALL+.012,.24,.2); X(0,.83,-.62,2.26,WALL+BREAST+.012,.24,.6); X(0,.74,2.32,2.42,WALL+.012,.25,.3); X(0,.37,-2.42,2.14,WALL+.012,.28,.7);
  const board=(p,b,x,y,z,w,a)=>gear(p,b,[x,y,z],(g,{ box,ball })=>{ const m=box(g,'#b98a55',x,y,z,w,.115,.024,.006); m.rotation.z=a; box(g,'#a87a48',x,y,z+.012,w*.96,.004,.004).rotation.z=a; for (const s of [-1,1]) for (const q of [-.03,.03]) shine(ball(g,steel,x+s*(w/2-.05)*Math.cos(a)-q*Math.sin(a),y+s*(w/2-.05)*Math.sin(a)+q*Math.cos(a),z+.014,.011,.011,.006),.9); });
  board(0,.58,-.30,1.72,WALL+.02,.52,1.35); board(0,.78,.62,2.30,WALL+.02,.44,-.5); board(0,.90,2.10,2.68,WALL+.03,.60,.12); board(0,.86,2.86,1.68,WALL+.02,.62,1.2);
  const strap=(p,b,mid,pts,r=.011,c='#c9a23a')=>gear(p,b,mid,g=>g.add(new THREE.Mesh(wire(pts,r,6,pts.length*6),new THREE.MeshStandardMaterial({ color:c })))); const zF=WALL+BREAST+.30;
  // De klok en de vazen vast aan de schouw, de schemerlamp met tuidraden, de kast met een riem.
  strap(clock,.26,[0,.27,0],[[-.17,-.02,.06],[-.135,.13,.068],[-.07,.245,.066],[0,.275,.064],[.07,.245,.066],[.135,.13,.068],[.17,-.02,.06]],.0075,'#a83a30');
  gear(lamp,.22,[0,.80,0],(g,{ box })=>{ const m=box(g,tape,0,.80,0,.040,.12,.040,.01); m.rotation.y=.5; }); gear(lamp,.62,[0,1.12,0],(g,{ box })=>{ const m=box(g,tape,0,1.12,0,.040,.09,.040,.01); m.rotation.y=.2; });
  for (const [i,a] of [.4,2.5,4.4].entries()) { const x=1.70+Math.sin(a)*.44, z=.24+Math.cos(a)*.44; gear(0,.40+.04*i,[x,.0,z],(g,{ disc,ring })=>{ shine(disc(g,steel,x,.012,z,.045,.024),.8); const r=shine(ring(g,steel,x,.042,z,.022,.006),.9); r.rotation.y=a; }); }
  strap(kast,.46,[0,1.3,.18],[[-.66,1.30,-.12],[-.66,1.30,.17],[-.3,1.29,.185],[.3,1.31,.185],[.66,1.30,.17],[.66,1.30,-.12]],.013); strap(kast,.70,[0,.6,.18],[[-.66,.62,-.12],[-.66,.62,.17],[-.3,.61,.185],[.3,.63,.185],[.66,.62,.17],[.66,.62,-.12]],.013);
  strap(pouf,.55,[0,.30,0],[[-.262,.20,0],[-.262,.33,0],[-.20,.395,0],[.20,.395,0],[.262,.33,0],[.262,.20,0]],.010); for (const [q,s] of slip.entries()) gear(s,.66+.05*q,[0,.12,-.05],(g,{ box })=>{ box(g,tape,0,.10,-.044,.12,.040,.006,.002).rotation.z=.25; });
  // Pleisters op de stoel zelf: op de rug en het oor.
  X(chair,.34,.13,.86,-.478,.17,.5); X(chair,.80,-.16,.52,-.436,.15,1.0); gear(chair,.60,[.0,.60,-.45],(g,{ box })=>{ box(g,'#5f7f9a',.20,.56,-.448,.17,.16,.008,.004).rotation.set(.13,0,.12); for (let i=0; i<4; i++) { box(g,'#efe4c8',.135+i*.042,.645+.005*i,-.442-.012,.020,.005,.008).rotation.z=.12; box(g,'#efe4c8',.145+i*.042,.474+.005*i,-.436-.006,.020,.005,.008).rotation.z=.12; } });
  X(jug,.50,.02,.09,.080,.07,.4,'#f3ead2');
  for (const q of L) if (q.build) { q.g=yield* baking(q.build); yield; }
  return { geo:assemble(L),P,id:{ chair,pouf,slip,lamp,table,jug,book,clock,pics,pot,kast,radio } };
}
function coil() { const T=5.5, R=8, N=96, pos=[], idx=[], nor=[]; for (let i=0; i<=N; i++) { const u=i/N, a=u*T*tau, c=Math.cos(a), s=Math.sin(a); for (let j=0; j<R; j++) { const q=j/R*tau, r=1+.17*Math.cos(q); pos.push(c*r,u,s*r); nor.push(c*Math.cos(q),Math.sin(q),s*Math.cos(q)); if (i<N) { const p=i*R+j, o=i*R+(j+1)%R; idx.push(p,p+R,o,o,p+R,o+R); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx);
  // De draad blijft rond, ook als de veer uitrekt.
  const thick=new Float32Array(pos.length/3); for (let i=0; i<thick.length; i++) thick[i]=Math.sin((i%R)/R*tau); g.setAttribute('aUp',new THREE.BufferAttribute(thick,1)); return g; }
function ivy() { // de plant in de hoek krijgt alle tijd: over de schouw, om het schilderij en langs de plint
  const run=[[-2.42,.28,-1.62],[-2.50,.75,-1.75],[-2.40,1.2,-1.95],[-2.52,1.7,WALL+.08],[-2.38,2.2,WALL+.06],[-2.30,2.62,WALL+.06],[-1.95,2.72,WALL+BREAST+.05],[-1.4,2.66,WALL+BREAST+.05],[-.85,2.73,WALL+BREAST+.05],[-.30,2.70,WALL+.08],[.35,2.66,WALL+.06],[.95,2.71,WALL+.12],[1.6,2.66,WALL+.12],[2.2,2.72,WALL+.06],[2.8,2.6,WALL+.06]].map(p=>V(...p)), line=new THREE.CatmullRomCurve3(run), pos=[], idx=[], uv=[];
  const N=170, S=5; for (let i=0; i<=N; i++) { const u=i/N, p=line.getPointAt(u), w=.014*(1-u*.6); for (let j=0; j<S; j++) { const q=j/S*tau; pos.push(p.x+Math.cos(q)*w,p.y+Math.sin(q)*w,p.z+Math.sin(q+1)*w); if (i<N) { const a=i*S+j, b=i*S+(j+1)%S; idx.push(a,b,a+S,b,b+S,a+S); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const leaf=new THREE.BufferGeometry(), P=[[0,0,0],[-.35,.25,.10],[-.55,.55,.02],[-.28,.72,.10],[0,1.15,.0],[.28,.72,.10],[.55,.55,.02],[.35,.25,.10],[0,.5,.0]]; leaf.setAttribute('position',new THREE.Float32BufferAttribute(P.flat(),3)); leaf.setIndex([0,8,1,1,8,2,2,8,3,3,8,4,4,8,5,5,8,6,6,8,7,7,8,0].flat()); leaf.computeVertexNormals();
  return { line,g,N,S,leaf };
}

// Effen dingen met de stof van het kattengezicht: dat scheelt een eigen shader.
const plain=g=>{ const n=g.attributes.position.count; g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(3*n).fill(1),3)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n),1)); return g; };

const HAIR=['#99602f','#b9b2a8','#fbf7ee'].map(c=>new THREE.Color(c));
const stock=portions({ room:things,cat,tuft,coil,ivy });
export function* hiccups(root,kit,item) {
  const scene=root.parent, u={ uAge:{ value:0 },uRig:{ value:Array.from({ length:PARTS },()=>new THREE.Matrix4()) } };
  const parts=stock(), made={ ...parts,...parts.room };
  const { P,id }=made, { group,mesh,lathe,batch }=kit, inside=group(root); let town=null; yield;
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight), lampLight=new THREE.PointLight('#ffb062',0,7,1.7), fire=new THREE.PointLight('#ff7a30',0,5,1.6); scene.add(lampLight,fire); fire.position.set(FIRE,.42,WALL+BREAST+.45);
  // Meteen met schaduw: gaat die pas onderweg aan, dan worden de eerste shaders twee keer gemaakt.
  scene.userData.shadows=THREE.PCFSoftShadowMap; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=5; scene.add(sun.target);

  const paper=wallpaper(); paper.wrapS=paper.wrapT=THREE.RepeatWrapping; yield; const harm=damage(); yield; const wallMat=oldWall(u,paper,harm); shadows(wallMat);
  mesh(inside,new THREE.PlaneGeometry(18,2.9),wallMat,0,1.45,WALL).receiveShadow=true; mesh(inside,new THREE.BoxGeometry(1.9,1.82,BREAST),wallMat,FIRE,1.99,WALL+BREAST/2).receiveShadow=true; mesh(inside,new THREE.BoxGeometry(.25,1.1,BREAST),wallMat,FIRE-.82,.55,WALL+BREAST/2); mesh(inside,new THREE.BoxGeometry(.25,1.1,BREAST),wallMat,FIRE+.82,.55,WALL+BREAST/2);
  const floor=planks(); yield; floor.wrapS=floor.wrapT=THREE.RepeatWrapping; floor.repeat.set(8,20); mesh(inside,new THREE.PlaneGeometry(24,36).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:floor,roughness:.5 }),0,0,WALL+18).receiveShadow=true;
  mesh(inside,plain(new THREE.PlaneGeometry(24,36).rotateX(Math.PI/2)),matte({ color:'#cdb79a',roughness:.74 }),0,2.9,WALL+18);
  const woven=carpet(); yield; const rug=mesh(inside,new THREE.BoxGeometry(3.05,.016,2.02),new THREE.MeshStandardMaterial({ map:woven,roughness:.98 }),-.22,.009,-.02); rug.receiveShadow=true; { const uv=rug.geometry.attributes.uv; for (let i=0; i<uv.count; i++) if (i<8||i>11) uv.setXY(i,.5,.004); }
  mesh(inside,new THREE.PlaneGeometry(.98,1.36),new THREE.MeshBasicMaterial({ map:dusk() }),1.22,1.72,WALL+.012);
  const [skin,dark]=rigged(u); shadows(skin); const all=mesh(inside,made.geo,skin); all.customDepthMaterial=dark; all.castShadow=all.receiveShadow=true; all.frustumCulled=false;
  // Doeken in de lijsten: één plaatje met zes voorstellingen.
  yield; const art=new THREE.MeshStandardMaterial({ map:paintings(),roughness:.6 }), views=ART.map(([,,w,h],i)=>{ const g=new THREE.PlaneGeometry(w,h), t=g.attributes.uv, k=Math.max(w,h), a=w/k*.98, b=h/k*.98; for (let q=0; q<4; q++) t.setXY(q,(i%4+.5+(t.getX(q)-.5)*a)/4,(1.5-(i>>2)+(t.getY(q)-.5)*b)/2); const m=mesh(inside,g,art); m.matrixAutoUpdate=false; m.receiveShadow=true; return m; });

  yield;
  // Lampenkap, vuur en hun schijnsel.
  const lampAt=group(inside), shade=mesh(lampAt,new THREE.CylinderGeometry(.155,.285,.30,48,4,true),new THREE.MeshBasicMaterial({ side:THREE.DoubleSide,vertexColors:true }),0,1.60,0); { const a=shade.geometry.attributes, c=[]; for (let i=0; i<a.position.count; i++) { const y=a.position.getY(i)/.3+.5, x=Math.atan2(a.position.getX(i),a.position.getZ(i)), f=(.93+.07*Math.cos(x*24))*(1-.30*Math.abs(y-.42)); c.push(1.0*f,.70*f*f,.36*f**3); } shade.geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); }
  const hoop=matte({ color:'#a5482f',roughness:.74 }); for (const y of [1.45,1.75]) { const r=mesh(lampAt,plain(new THREE.TorusGeometry(y<1.6?.286:.156,.006,6,44).rotateX(Math.PI/2)),hoop,0,y,0); r.castShadow=false; }
  const spot=plaatje(128,128,x=>{ const g=x.createRadialGradient(64,64,0,64,64,64); for (let i=0; i<=8; i++) { const v=Math.round(255*(1-i/8)**2.2); g.addColorStop(i/8,`rgb(${v},${v},${v})`); } x.fillStyle=g; x.fillRect(0,0,128,128); }), glow=(w,h,c,...p)=>{ const m=mesh(inside,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({ map:spot,color:c,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false }),...p); m.renderOrder=4; return m; };
  const halo=glow(1.5,1.5,'#8a5426',0,0,0), warm=glow(1.6,1.3,'#7a3212',FIRE,.30,WALL+BREAST+.22), clockT={ value:0 };
  const flame=mesh(inside,new THREE.PlaneGeometry(.78,.66),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ t:clockT,g:{ value:grit() } },vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 q; uniform float t; uniform sampler2D g; void main(){ vec2 p=vec2(q.x*.42,q.y*.30-t*.16); float a=texture2D(g,p).r*.6+texture2D(g,p*2.1+vec2(.3,-t*.10)).g*.4; float x=(q.x-.5)*2.+(a-.5)*.9*q.y, tall=.92-.55*x*x+.35*(texture2D(g,vec2(q.x*.8+t*.02,t*.05)).g-.5); float f=smoothstep(tall,tall*.2,q.y+(.5-a)*.8)*smoothstep(1.,.62,abs(x))*smoothstep(0.,.06,q.y); vec3 c=mix(vec3(.95,.16,.02),vec3(1.,.52,.10),smoothstep(.2,.75,f)); c=mix(c,vec3(1.,.90,.55),smoothstep(.72,1.,f*(1.25-q.y))); gl_FragColor=vec4(c*f,1.);
      #include <colorspace_fragment>
    }` }),FIRE,.38,WALL+BREAST+.02); flame.renderOrder=3;

  // Het haar groeit van een bruine kuif tot een witte sleep: eerst over de leuning, dan tot de grond en steeds verder over het kleed.
  const lengthen={ value:0 }, swing={ value:0 }, train={ value:new THREE.Vector2() }, hairMat=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.55 }), headAt=group(inside); hairMat.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ uLong:lengthen,uSwing:swing,uTrain:train }); s.vertexShader='attribute vec3 aFar,aHalf; uniform float uLong,uSwing; uniform vec2 uTrain;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=mix(mix(position,aHalf,smoothstep(0.,.4,uLong)),aFar,smoothstep(.4,1.,uLong)); float hi=max(0.,position.y-1.26); transformed.y+=uSwing*(hi*.35*(1.-uLong)+.05*uLong); transformed.z-=uLong*uSwing*max(0.,1.3-transformed.y)*.14; transformed.y-=uTrain.x*clamp((1.2-transformed.y)/.8,0.,1.1); { float under=max(0.,uTrain.y+.02+.05*fract(position.x*91.)-transformed.y); transformed.y+=under; under=1.3*(1.-exp(-under/1.3)); transformed.z-=under*(.45+.25*sin(under*3.)); transformed.x+=under*(.80+1.6*position.x); }'); };
  const locks=mesh(headAt,made.tuft,hairMat); locks.frustumCulled=false; locks.castShadow=true;
  // Het glas in zijn hand.
  const cup=group(headAt,...GLASS), GM=new THREE.MeshPhongMaterial({ color:'#dff2f4',transparent:true,opacity:.26,shininess:160,specular:'#ffffff',depthWrite:false,side:THREE.DoubleSide }), glassGeo=lathe(cup,GM,[[0,-.055],[.029,-.055],[.036,.075]],26); glassGeo.renderOrder=6; mesh(cup,new THREE.TorusGeometry(.036,.0022,6,28).rotateX(Math.PI/2),GM.clone(),0,.075,0).material.opacity=.8;
  const drink=group(cup,0,-.05,0), wet=new THREE.MeshPhongMaterial({ color:'#8fd2de',shininess:120,transparent:true,opacity:.66 }), water=lathe(drink,wet,[[0,0],[.027,0],[.0325,.085],[.026,.0855],[.018,.0850],[.009,.0855],[0,.085]],26); water.renderOrder=5; const flat=water.geometry.attributes.position.array.slice();
  const drops=batch(inside,new THREE.SphereGeometry(1,10,8),new THREE.MeshPhongMaterial({ color:'#c4eef4',shininess:140,transparent:true,opacity:.85 }),14); drops.mesh.renderOrder=6;

  const pet=group(inside,CAT[0],0,CAT[1]), fur=o=>pelt({ same:'hik',grain:[120,40,120],comb:[0,-.9,-.2],layers:3,...o }); pet.rotation.y=.42; pet.scale.setScalar(.265);
  coat(pet,made.cat.body,fur({ fluff:.036 })).receiveShadow=true; const face=group(pet,0,1.5,.17); face.scale.setScalar(1.06); coat(face,made.cat.head,fur({ fluff:.018,grain:[130,100,60],comb:[0,-.2,-.6] })); mesh(face,made.cat.face,matte()); const hat=mesh(face,made.cat.hat,matte({ metalness:.1,roughness:.5 })); hat.castShadow=true;
  const ghost=new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false }); for (const [g,p] of [[made.cat.body,pet],[made.cat.head,face]]) { const m=new THREE.Mesh(g,ghost); m.castShadow=true; p.add(m); }

  yield;
  const springMat=new THREE.MeshStandardMaterial({ color:'#c3cad0',roughness:.32,metalness:.35 }); const thick=s=>{ s.vertexShader='attribute float aUp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=aUp*.17*length(instanceMatrix[0].xyz)/max(.001,length(instanceMatrix[1].xyz));'); }; springMat.onBeforeCompile=thick;
  const legs=P.flatMap((p,i)=>p.feet.map(f=>[i,...f])), springs=batch(inside,made.coil,springMat,legs.length+12); springs.mesh.castShadow=springs.mesh.receiveShadow=true;
  // Tuidraden van de lamp naar de ogen in de vloer.
  const wires=batch(inside,new THREE.CylinderGeometry(1,1,1,6),new THREE.MeshStandardMaterial({ color:'#d9bd8a',roughness:.8 }),3); wires.mesh.castShadow=true;

  const vine=made.ivy, stem=mesh(inside,plain(vine.g),matte({ color:'#5b6b34',roughness:.8 })); stem.frustumCulled=false; stem.castShadow=true; const LEAVES=250, leafMat=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.55,side:THREE.DoubleSide }), leaves=batch(inside,vine.leaf,leafMat,LEAVES+26); leaves.mesh.castShadow=true; let green=-1;
  function sprout(a) { // a: hoe ver de rank is
    if (Math.abs(a-green)<.002) return; green=a; const far=.10+.90*a; vine.g.setDrawRange(0,Math.floor(far*vine.N)*vine.S*6);
    leaves.update(LEAVES+26,(o,i)=>{ if (i>=LEAVES) { const k=i-LEAVES, b=k*2.4, r=.03+.10*rnd(k), s=(.12+.07*rnd(k+3)); o.position.set(-2.42+Math.sin(b)*r,.29+.30*rnd(k+1),-1.62+Math.cos(b)*r); o.rotation.set(.5+.9*rnd(k+5),b,0,'YXZ'); o.scale.setScalar(s); return k%3?'#5f7f42':'#7f9a4e'; }
      const t=(i+.5)/LEAVES, q=vine.line.getPointAt(t), k=clamp((far-t)*9), w=(.062+.050*rnd(i))*k; o.position.set(q.x+(rnd(i+2)-.5)*.06,q.y+(rnd(i+5)-.5)*.06,q.z+.02+.03*rnd(i+6)); o.rotation.set(.35*(rnd(i+7)-.2),(rnd(i+8)-.5)*1.1,Math.PI+(rnd(i+9)-.5)*3.2,'YXZ'); o.scale.setScalar(Math.max(1e-4,w)); return ['#5f7f42','#7f9a4e','#4d6d3a','#93a856'][i%4]; });
  }
  if (item.signs) for (const [i,m] of ['+','×','='].entries()) { const s=kit.sign(inside,'#c9964f',m,FIRE-.26+i*.26,.945,WALL+BREAST+.17,.075,.014); s.traverse(q=>q.isMesh&&(q.material.roughness=.4)); }

  const see=lens(scene,item,{ near:.1,far:900,room:.95 }); let aim=()=>{}; refit(scene,see,()=>aim());
  const O=new THREE.Object3D(), M=u.uRig.value, N=new THREE.Matrix4(), Q=V(), Q2=V(), upright=V(0,1,0), quat=new THREE.Quaternion();
  let n=0, first=true, born=0, since=1e3, was=null, clock=0; const s={ l:0,on:0 };
  // Eén hik: een sprong, een nahuppeltje en, op veren, nadeinen. x: seconden sinds de hik, a: hoogte.
  const bounce=(x,a,soft)=>{ if (x<=0||a<=0) return 0; const T=Math.sqrt(8*a/5.2), h=x<T?4*x/T*(1-x/T):0, y=x-T; return a*h+(y>0&&y<T*.5?a*.22*4*(y/(T*.5))*(1-y/(T*.5)):0)-(y>0?soft*a*.55*Math.sin(y*11)*Math.exp(-y*2.6):0); };
  function pose(age,x) {
    const lift=(.030+.30*age**1.25)*s.on;
    P.forEach((p,i)=>{
      const join=p.on?smooth(p.on,p.on+.45,age):1, soft=smooth(.12,.5,age)*(p.spring?1:0), h=p.spring*clamp((age-.10)/.9)**1.1*s.on, y=bounce(x-p.lag,lift*p.hop*join,soft), k=y/(lift||1), wob=Math.exp(-Math.max(0,x-p.lag)*1.5)*Math.sin((x-p.lag)*7.5)*(x>p.lag?1:0)*join*s.on, side=i%2?1:-1;
      O.position.set(...p.at); O.rotation.set(0,p.turn,0,'YXZ'); let up=y+Math.max(0,h);
      if (p.ride) { up+=P[p.ride-1].up; const b=P[p.ride-1].at; O.position.x+=(P[p.ride-1].tip||0)*-(p.at[1]); }
      O.position.y+=up; p.up=up;
      if (p.hang) O.rotation.z=p.crook*smooth(p.on,1,age)*s.on+p.sway*wob*(.35+.65*age)*side; else { p.tip=p.crook*smooth(.2,1,age)*s.on*side+.05*wob*(p.sway?2.2:1)*(.3+age); O.rotation.z=p.tip; if (p.lean) { O.rotation.z=p.lean; O.rotation.x=-k*.35*age; } }
      O.scale.setScalar(1); O.updateMatrix(); M[i+1].copy(O.matrix);
    });
  }
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    // Tot en met 630 jaar blijf je binnen. Het dorp en de planeet worden pas daarna gemaakt.
    later:[[10**OUT,null],[Infinity,function*(){ yield* bits(townPieces); town=yield* hickville(root,kit); }]],
    set(v,real) { if (v!==n&&(since>1.1||!n)||real) born=1; n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.001) s.l=lg; s.on+=((n?1:0)-s.on)*glide(dt,6); if (Math.abs((n?1:0)-s.on)<.003) s.on=n?1:0;
      // Zonder beweging staat alles midden in de sprong stil.
      if (born) { born=0; since=-.12; } since=dt?since+dt:.24; clock+=dt; if (since>BEAT) since=0; const x=since, l=s.l, out=l>OUT, age=clamp(l/OUT);
      if (out!==was) { was=out; inside.visible=!out; if (town) town.group.visible=out; if (out) lampLight.intensity=fire.intensity=0; // de lampen blijven wel in de scène: een lamp minder is voor elke shader een nieuwe versie
        if (out) town.light(hemi,sun,rim);
        else { mood(root,{ sky:.80,skyColor:'#bfb0da',groundColor:'#7a4430',key:1.55,keyColor:'#ffd9ab',rim:.9,rimColor:'#7f9be8' }); rim.position.set(3,3.2,-1.5); sun.position.set(3.4,4.6,4.4); sun.target.position.set(-.2,.6,-.7); Object.assign(sun.shadow.camera,{ left:-3.6,right:3.6,top:2.8,bottom:-2.6,near:.5,far:14 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias=-.0006; sun.shadow.normalBias=.018; lampLight.intensity=11; fire.intensity=5; scene.fog=null; } }
      see.used=0;
      if (out) { aim=()=>{}; town.update(l,x,t,see); return; }
      u.uAge.value=age*s.on; pose(age,x); clockT.value=t; const a=age*s.on;
      // Alles wat aan een los ding vastzit.
      const at=(o,i)=>{ o.matrix.copy(M[i]); o.matrixAutoUpdate=false; o.matrixWorldNeedsUpdate=true; }; at(headAt,id.chair); at(lampAt,id.lamp);
      views.forEach((m,i)=>{ const h=ART[i][3]; m.matrix.copy(M[id.pics[i]]).multiply(N.makeTranslation(0,-h/2-.03,.012)); m.matrixWorldNeedsUpdate=true; });
      Q.set(0,1.60,0).applyMatrix4(M[id.lamp]); lampLight.position.copy(Q).add(Q2.set(0,-.05,.05)); halo.position.copy(Q).add(Q2.set(0,0,.03)); fire.intensity=5+.5*Math.sin(t*2.1)+.35*Math.sin(t*3.7+1); warm.material.color.setRGB(.20+.015*Math.sin(t*2.1),.032,.006);
      const jump=P[id.chair-1].up, ch=bounce(x,1,0);
      lengthen.value=clamp((a-.16)/.50); train.value.set(4.9*Math.max(0,a-.31),-P[id.chair-1].up); swing.value=s.on?clamp(ch,0,1)*(.5+.9*a)*(x<.9?1:0)+.04*Math.sin(t*1.3):.05*Math.sin(t*1.1); hairMat.color.copy(HAIR[0]).lerp(HAIR[1],smooth(.12,.62,a)).lerp(HAIR[2],smooth(.5,1,a));
      // Rimpels in het glas, en vanaf een paar jaar gaat er water overheen.
      const puls=s.on?Math.exp(-Math.max(0,x)*1.5)*(x>0?1:0):.18+.12*Math.sin(t*.8), W=water.geometry.attributes.position; for (let i=0; i<W.count; i++) { const X=flat[i*3], Z=flat[i*3+2], r=Math.hypot(X,Z), top=flat[i*3+1]>.08; W.array[i*3+1]=flat[i*3+1]+(top?.0055*puls*Math.sin(r*330-x*16)+X*.5*puls*Math.sin(x*12)*a:0); } W.needsUpdate=true;
      const spill=smooth(.02,.35,a), go=x>0&&x<.95&&spill>.02; drops.update(go?Math.ceil(3+11*spill):0,(o,i)=>{ const q=x/.95, b=i*2.4, f=(.5+.8*rnd(i))*(.45+.9*spill); Q.set(GLASS[0],GLASS[1]+.06,GLASS[2]).applyMatrix4(M[id.chair]); o.position.set(Q.x+Math.sin(b)*q*.26*f,Q.y-jump*.6+(1.75*q-2.35*q*q)*.62*f,Q.z+Math.cos(b)*q*.26*f); o.scale.setScalar(.0115*(.6+.6*rnd(i+4))*(1-q*.6)); });
      // De kat springt later, hoger en met een ernstig gezicht.
      const c=bounce(x-.07,(.05+.42*a**1.1)*s.on*smooth(.0,.1,a+.03),0), air=clamp(c*5); pet.position.y=.018+c; pet.scale.set(.265*(1-.06*air),.265*(1+.10*air),.265*(1-.06*air)); pet.rotation.z=.10*air*a; face.rotation.set(.04+.02*Math.sin(t*.7)-.10*air,-.30+.10*Math.sin(t*.33)*(1-s.on*.5),.03*Math.sin(t*.5),'YXZ'); const hats=smooth(.42,.50,a); hat.visible=hats>.01; hat.scale.setScalar(Math.max(.01,hats)); hat.position.y=.03*air;
      springs.mesh.visible=a>=.10; springs.update(legs.length,(o,i)=>{ const [p,fx,fz]=legs[i], q=P[p], y=q.up; if (y<.004||a<.10) { o.scale.setScalar(1e-4); return; } Q.set(fx,0,fz).applyMatrix4(M[p+1]); const r=q.r*smooth(.10,.2,a); o.position.set(Q.x,.014,Q.z); o.rotation.y=i; o.scale.set(r,Math.max(.01,Q.y-.014),r); });
      const tied=smooth(.42,.55,a); wires.update(tied>.01?3:0,(o,i)=>{ const b=[.4,2.5,4.4][i]; Q.set(0,1.02,0).applyMatrix4(M[id.lamp]); Q2.set(1.70+Math.sin(b)*.44,.05,.24+Math.cos(b)*.44); const d=Q.distanceTo(Q2); o.position.copy(Q).lerp(Q2,.5); quat.setFromUnitVectors(upright,Q.sub(Q2).normalize()); o.quaternion.copy(quat); o.scale.set(.0045*tied,d,.0045*tied); });
      sprout(s.on?smooth(.05,1,a):0); rug.position.y=.009+.25*bounce(x-.02,.05*a,0);
      aim=()=>{ see.used=0;
      const slim=smooth(1.05,.70,see.wide), thin=smooth(.56,.24,see.wide), x0=mix(mix(-1.72,-1.42,slim),-.38,thin), x1=mix(mix(2.02,1.34,slim),1.12,thin); see.turn=mix(.09,.02,slim); see.tilt=mix(mix(.115,.19,slim),.05,smooth(.62,.46,see.wide)); const top=mix(2.42,2.50,slim);
      see.put(x0,.0,.62); see.put(x1,.0,.35); see.put(x1,top-.62,.3); see.put(x0-.08,top-.1,WALL+.4); see.put(.2,.0,mix(.84,.95,slim)); see.put(.2,top-.1,WALL+.4); }; aim();
    }};
}
hiccups.pieces=[...townPieces,...stock.pieces];
