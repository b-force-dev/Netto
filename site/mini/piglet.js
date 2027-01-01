/* Biggen en hun moeder, geboetseerd in code. Een big is ongeveer één eenheid lang, kijkt naar +z en staat op y=0; elke houding is een eigen vorm.
   De zeug ligt op haar zij langs x, kop naar -x en buik naar +z; zij is 3,3 eenheden lang en een big is op die schaal .42. */
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { Body, frame, noise } from './anatomy.js';
import { smooth } from './diorama.js';
import { grit } from './optics.js';

const SKIN='#f2b0a8', PALE='#fcd3c9', NOSE='#e98d88', HOOF='#7d5a50';
const mix=(a,b,k)=>a+(b-a)*k, both=[-1,1];

/* Een oor als gebogen blad: voet in de oorsprong, punt langs +y, holle kant naar +z. */
function ear(long,wide,{ cup=.5,droop=.6,n=8,m=9 }={}) {
  const pos=[], col=[], idx=[], c=new THREE.Color(), a=new THREE.Color('#ea9c8c'), b=new THREE.Color('#d9776c'); let y=0, z=0;
  for (let j=0; j<=m; j++) { const v=j/m, t=droop*v*v*1.6, w=wide/2*(.62+.62*Math.sin(Math.min(1,v*1.25)*Math.PI*.62))*Math.pow(1-v**2.6,.62); if (j) { y+=Math.cos(t)*long/m; z+=Math.sin(t)*long/m; }
    for (let i=0; i<=n; i++) { const u=i/n*2-1, k=cup*w*u*u*(1.35-v); pos.push(u*w*(1-.22*u*u*(1-v)),y-Math.sin(t)*k,z+Math.cos(t)*k); c.copy(b).lerp(a,.25+.75*u*u+.25*v); col.push(c.r,c.g,c.b); if (i<n&&j<m) { const p=j*(n+1)+i, q=p+n+1; idx.push(p,p+1,q,p+1,q+1,q); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const dirOf=(F,x,y,z)=>[0,1,2].map(i=>F.X.getComponent(i)*x+F.Y.getComponent(i)*y+F.Z.getComponent(i)*z);
const pin=(g,F,at,up,front)=>g.applyMatrix4(frame(F.p(...at),dirOf(F,...up),dirOf(F,...front)).matrix());

/* ---------- big ---------- */
const pair=(...l)=>both.map(s=>l.map(([x,y,z])=>[s*x,y,z]));
export const POSES={
  stand:{ a:[0,.335,-.23],b:[0,.35,.12],h:[0,.455,.32],front:[.10,-.10,1],legs:[...pair([.08,.27,.13],[.085,.15,.15],[.08,.035,.145]),...pair([.085,.27,-.25],[.09,.16,-.225],[.085,.035,-.265])] },
  walk:{ a:[0,.325,-.23],b:[0,.355,.12],h:[.03,.475,.31],front:[.34,.04,1],up:[.22,1,0],legs:[[[.08,.27,.13],[.10,.17,.22],[.11,.05,.27]],[[-.08,.27,.13],[-.09,.15,.11],[-.09,.035,.05]],[[.085,.27,-.25],[.10,.16,-.27],[.11,.035,-.37]],[[-.085,.27,-.25],[-.11,.15,-.17],[-.12,.035,-.15]]] },
  loaf:{ a:[0,.155,-.20],b:[0,.15,.12],h:[.01,.145,.34],front:[.12,-.06,1],nap:true,legs:[...pair([.09,.10,.13],[.13,.05,.20],[.115,.035,.31]),...pair([.11,.12,-.19],[.175,.07,-.12],[.18,.035,-.01])] },
  side:{ a:[0,.145,-.22],b:[0,.14,.13],h:[.015,.125,.35],up:[-1,.45,0],front:[.12,-.04,1],nap:true,legs:[[[.09,.17,.12],[.23,.16,.14],[.34,.12,.19]],[[.09,.08,.15],[.21,.05,.21],[.32,.035,.27]],[[.09,.17,-.21],[.23,.16,-.19],[.34,.12,-.26]],[[.09,.08,-.19],[.21,.05,-.13],[.33,.035,-.16]]] },
  sit:{ a:[0,.165,-.17],b:[0,.335,.05],h:[0,.50,.17],front:[.08,-.03,1],legs:[...pair([.075,.27,.08],[.082,.15,.125],[.078,.035,.125]),...pair([.10,.13,-.14],[.155,.085,.01],[.14,.035,.11])] },
  roll:{ a:[0,.155,-.19],b:[0,.155,.13],h:[.03,.145,.34],up:[.45,-1,0],front:[.2,.12,1],legs:[...pair([.075,.21,.11],[.115,.33,.15],[.10,.43,.10]),...pair([.085,.21,-.18],[.135,.33,-.19],[.12,.42,-.11])] },
  drink:{ a:[0,.30,-.25],b:[0,.325,.11],h:[0,.345,.31],front:[0,.16,1],legs:[...pair([.08,.25,.12],[.10,.14,.17],[.095,.035,.11]),...pair([.085,.24,-.26],[.10,.14,-.25],[.105,.035,-.36])] },
  peek:{ a:[0,.20,-.07],b:[0,.47,.02],h:[0,.625,.13],front:[.05,-.10,1],legs:[...pair([.085,.45,.07],[.105,.50,.18],[.105,.43,.25]),...pair([.09,.16,-.04],[.10,.10,.04],[.09,.035,.0])] },
};
export function* pig(name,rough=0) {
  const P=POSES[name], c=new Body(SKIN,.055), H=frame(P.h,P.up||[0,1,0],P.front), A=V(...P.a), B=V(...P.b), M=A.clone().lerp(B,.48).add(V(0,-.012,0)), ax=B.clone().sub(A).normalize(); c.bin=.15;
  c.limb(P.a,M.toArray(),.143,.163,{ k:.05 }).limb(M.toArray(),P.b,.163,.138,{ k:.05 }).limb(P.b,P.h,.128,.112,{ k:.07 });
  c.ball(P.h,[.122,.120,.135],{ rot:H.rot(),k:.05 }).limb(H.p(0,-.022,.07),H.p(0,-.042,.20),.082,.054,{ k:.05 }).limb(H.p(0,-.065,.04),H.p(0,-.083,.17),.056,.034,{ k:.03 });
  for (const s of both) c.ball(H.p(s*.062,-.04,.045),[.068,.068,.085],{ rot:H.rot(),k:.04,c:PALE,edge:.05 });
  c.ball(H.p(0,-.040,.224),[.062,.052,.021],{ rot:H.rot(),k:.010,c:NOSE,edge:.012 });
  for (const [r,k,f] of P.legs) { const d=V(...f).sub(V(...k)).normalize().multiplyScalar(.030); c.limb(r,k,.066,rough?.05:.040,{ k:.045 }).limb(k,f,rough?.05:.038,rough?.045:.029,{ k:.018 }).limb(f,[f[0]+d.x,f[1]+d.y,f[2]+d.z],rough?.045:.031,rough?.04:.026,{ k:.006,c:HOOF,edge:.012 }); }
  c.paint(M.clone().add(V(0,-.12,0)).toArray(),[.13,.09,.24],PALE,{ soft:.8,power:.7 });
  const pts=[P.a,P.b,H.p(0,0,.2),...P.legs.flat()], lo=[0,1,2].map(i=>Math.min(...pts.map(p=>p[i]))-.21), hi=[0,1,2].map(i=>Math.max(...pts.map(p=>p[i]))+.21); lo[1]=Math.max(-.04,lo[1]);
  const L=[[yield* c.sculpt({ cell:[.036,.068,.100,.050][rough],box:[...lo,...hi],shade:.7,floor:-.01 })]];
  const seg=rough?5:12;
  for (const s of both) {
    if (P.nap) { if (!rough) L.push([wire([H.p(s*.074,.036,.108),H.p(s*.103,.020,.084),H.p(s*.122,.027,.045)],.0055,5,8),'#7a3f38']); }
    else { L.push([orb(...H.p(s*.093,.035,.082),rough?.027:.0235,rough?.027:.0245,.021,H.rot(),seg),'#1b0f0f',{ gloss:1 }]); if (!rough) L.push([orb(...H.p(s*.103,.045,.098),.0065,.0065,.0065,[0,0,0],6),[3,2.9,2.8]],[wire([H.p(s*.074,.047,.112),H.p(s*.100,.0645,.088),H.p(s*.115,.047,.050)],.0055,5,8),PALE]); }
    if (!rough) L.push([orb(...H.p(s*.021,-.039,.2435),.0085,.0135,.005,H.rot(),8),'#7e3634']);
    const flop=P.nap?[s*.75,.45,-.45]:[s*.62,.95,-.10]; L.push([pin(ear(.175,.125,{ cup:.55,droop:.7,n:rough?2:8,m:rough?3:9 }),H,[s*.066,.088,-.012],flop,[s*.35,.1,1]),null,{ bone:1 }]);
  }
  if (!rough) L.push([wire([H.p(-.062,-.066,.135),H.p(-.036,-.084,.185),H.p(0,-.088,.200),H.p(.036,-.084,.185),H.p(.062,-.066,.135)],.0042,4,12),'#b0615a']);
  // Krulstaartje.
  const up=V(0,1,0).addScaledVector(ax,-ax.y).normalize(), side=V().crossVectors(ax,up), root=A.clone().addScaledVector(ax,-.135).addScaledVector(up,.045), curl=[]; for (let i=0; i<=(rough?5:16); i++) { const q=i/(rough?5:16), a=q*(rough?4:8.2); curl.push(root.clone().addScaledVector(ax,-.02-.075*q).addScaledVector(up,.034*(1-Math.cos(a))).addScaledVector(side,.034*Math.sin(a)).toArray()); }
  L.push([wire(curl,.0115,rough?3:6,rough?6:26),'#ee9f8f']);
  return join(L);
}

/* ---------- zeug ---------- */
export const HEAD=frame([-1.22,.375,.17],[-.10,1,.16],[-.60,-.13,.80]);
export const EYES=both.map(s=>HEAD.p(s*.158,.062,.194));
export function* sow(rough=false) {
  const c=new Body('#ecaea2',.12), F=HEAD, P='#f6c8bb'; c.bin=.17;
  c.ball([.88,.48,-.06],[.50,.51,.48]).ball([.20,.46,.01],[.80,.475,.57],{ k:.26 }).ball([-.48,.48,-.03],[.48,.51,.50],{ k:.24 }).limb([-.66,.46,-.02],[-1.08,.39,.06],.42,.30,{ k:.16 });
  // Kop: brede wangen, holle neusrug, dikke snuit.
  c.ball(F.p(0,.035,-.02),[.245,.245,.27],{ rot:F.rot(),k:.10 }).limb(F.p(0,-.015,.13),F.p(0,-.085,.45),.178,.104,{ k:.09 }).limb(F.p(0,-.15,.05),F.p(0,-.175,.40),.135,.074,{ k:.05 });
  for (const s of both) c.ball(F.p(s*.135,-.095,.03),[.165,.18,.21],{ rot:F.rot(),k:.09 }).ball(F.p(s*.120,.115,.150),[.085,.050,.075],{ rot:F.rot(),k:.05 });
  c.ball(F.p(0,-.080,.508),[.152,.126,.036],{ rot:F.rot(),k:.016,c:'#e08a83',edge:.02 }).ball(F.p(0,-.080,.548),[.112,.088,.012],{ rot:F.rot(),cut:true,k:.03 });
  for (const s of both) { c.ball(F.p(s*.047,-.078,.552),[.025,.037,.045],{ rot:F.rot([0,0,s*.25]),cut:true,k:.012 }).paint(F.p(s*.047,-.078,.530),[.026,.038,.030],'#4a1f1d',{ soft:.35 }).paint(F.p(s*.160,.060,.205),[.062,.050,.060],'#d98f84',{ soft:.9,power:.55 });
    c.tube([F.p(s*.045,-.182,.455),F.p(s*.092,-.158,.36),F.p(s*.140,-.150,.24),F.p(s*.178,-.108,.13)],[.007,.010,.011,.006],{ cut:true,k:.020 }); }
  // Poten op het stro, met gekloofde hoeven.
  const LEG=[[[-.58,.40,.34],[-.70,.28,.76],[-.62,.14,1.03],.19],[[-.42,.18,.34],[-.52,.12,.76],[-.40,.075,1.07],.17],[[.96,.40,.30],[1.10,.28,.78],[.94,.15,1.07],.24],[[.80,.17,.32],[.90,.11,.78],[.72,.075,1.08],.19]];
  for (const [a,b,f,r] of LEG) { const d=V(...f).sub(V(...b)).normalize(), side=V(d.z,0,-d.x).normalize(); c.limb(a,b,r,.092,{ k:.13 }).limb(b,f,.086,.062,{ k:.05 }).ball(b,[.098,.092,.105],{ k:.05 });
    for (const s of both) { const o=V(...f).addScaledVector(side,s*.034); c.limb(o.toArray(),o.clone().addScaledVector(d,.085).addScaledVector(side,s*.008).toArray(),.044,.030,{ k:.008,c:HOOF,edge:.02 }).ball(V(...f).addScaledVector(d,-.05).addScaledVector(side,s*.055).add(V(0,.02,0)).toArray(),[.024,.024,.024],{ k:.014,c:HOOF,edge:.012 }); } }
  // Tepels in twee rijen, klein en gewoon.
  for (let i=0; i<6; i++) { const x=-.30+i*.19; for (const [y,z] of [[.56,.545],[.24,.49]]) { const q=1-.10*Math.abs(i-2.5)/2.5; c.ball([x+(y>.4?.05:0),y,z*q-.015],[.080,.070,.030],{ k:.09,c:P,edge:.09 }).limb([x+(y>.4?.05:0),y-.01,z*q+.0],[x+(y>.4?.05:0),y-.02,z*q+.030],.017,.012,{ k:.016,c:'#df8c80',edge:.02 }); } }
  c.paint([.2,.30,.45],[.75,.30,.22],P,{ soft:.8,power:.75 }).paint(F.p(0,-.10,.25),[.24,.13,.24],P,{ soft:.9,power:.6 }).paint([-.95,.30,.30],[.22,.18,.16],'#dd8d7c',{ soft:.9,power:.5 });
  // Plooien bij hals, kaak, snuit en liezen, en een ruw vel.
  const inv=F.matrix().invert(), q=V();
  c.rough((x,y,z)=>{ q.set(x,y,z).applyMatrix4(inv); const snout=smooth(.24,.36,q.z)*smooth(.50,.44,q.z)*smooth(-.15,-.02,q.y), neck=smooth(-1.02,-.90,x)*smooth(-.52,-.70,x), fold=smooth(.35,.6,z);
    return .0075*snout*Math.sin(q.z*88+q.x*q.x*60)+(neck&&.010*neck*Math.sin(x*30+z*5+3*noise(x*2,y*3,z*3)))+.008*fold*Math.sin(z*34+y*9)*smooth(.35,.5,Math.abs(x-.2))+(noise(x*7,y*7,z*7)-.5)*.016+(noise(x*21,y*21,z*21)-.5)*.006; });
  const L=[[yield* c.sculpt({ cell:rough?.056:.036,box:[-2.05,-.08,-.70,1.56,1.12,1.28],shade:.85,floor:-.02,reach:7 })]];
  for (const s of both) L.push([pin(ear(.46,.36,{ cup:.55,droop:1.15,n:rough?6:12,m:rough?7:14 }),F,[s*.150,.190,-.055],[s*.72,.80,-.10],[s*.30,.0,1]),null,{ bone:1 }]);
  const curl=[]; for (let i=0; i<=22; i++) { const k=i/22, a=k*8.4; curl.push([1.33+.10*k,.58+.062*(1-Math.cos(a))-.05*k,-.06+.062*Math.sin(a)+.13*k]); } L.push([wire(curl,.021,7,44),'#e59a89']);
  for (const [i,s] of both.entries()) { L.push([orb(...EYES[i],.046,.036,.038,F.rot([0,s*.5,0]),18),'#2a1511',{ gloss:.35 }]); const rim=(y,r,w)=>wire([-1,-.6,0,.6,1].map(k=>{ const a=k*1.15+s*.5; return F.p(s*.158+Math.sin(a)*.047*w,.062+y*(1-k*k)-.006*Math.abs(k),.194+Math.cos(a)*.040*w); }),r,6,14); L.push([rim(-.030,.0070,.98),'#dc9488'],[orb(...F.p(s*.158+Math.sin(s*.5-.3)*.0475,.054,.194+Math.cos(s*.5-.3)*.0395),.0042,.0042,.003,[0,0,0],8),[2.2,2.1,1.9]]); }
  return join(L);
}
// Zwaar ooglid met lichte wimpers; draait om het oog.
export function lid() {
  const g=new THREE.SphereGeometry(.0462,20,10,0,Math.PI*2,0,Math.PI/2), L=[[g,'#dfa095'],[wire(Array.from({ length:13 },(_,i)=>{ const a=-1.45+i*.2417; return [Math.sin(a)*.0465,.001,Math.cos(a)*.0465]; }),.0032,5,24),'#6b3a34']];
  for (let i=0; i<11; i++) { const a=-1.2+i*.24, x=Math.sin(a)*.0465, z=Math.cos(a)*.0465; L.push([wire([[x,.002,z],[x*1.25,-.004,z*1.30],[x*1.62,.010,z*1.66]],.0010,3,6),'#e9c9b0']); }
  return join(L).scale(1.10,.88,.93).rotateX(0);
}

/* ---------- huid ----------
   Zacht dons dat aan de rand oplicht, vlekjes, warme oren. bristles: 1 is haar vel, 2 de lagen borstels erbovenop (FUZZ stuks, op een grove vorm). count: gok, voor biggen die erbij komen. */
export const FUZZ=3;
export function hide({ bristles=false,time,count,wiggle='' }) {
  const m=matte({ roughness:.62,side:THREE.DoubleSide }), base=m.onBeforeCompile, key='varken'+bristles+wiggle;
  m.onBeforeCompile=s=>{ base(s); Object.assign(s.uniforms,{ grain:{ value:grit() },time,...(count?{ count }:{}) });
    s.vertexShader=`attribute vec4 skinIndex; ${bristles?'':'attribute vec2 born;'} uniform float time; ${count?'uniform float count;':''} varying vec3 vAt; varying float vEar, vSeed, vLayer;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vAt=position; vEar=skinIndex.x; ${bristles?`vSeed=0.; vLayer=${bristles>1?`(1.+float(gl_InstanceID))/${(FUZZ+1).toFixed(1)}`:'0.'};
        float lung=exp(-pow((position.x-.05)/.75,2.))*smoothstep(.1,.5,position.y)*smoothstep(.9,.3,position.z); transformed+=objectNormal*lung*.014*sin(time*1.05);
        transformed+=normalize(objectNormal*.8+vec3(.75,-.25,0.))*vLayer*.040*(1.-vGloss)*(1.-.55*vEar);`:`vSeed=born.y; vLayer=0.; ${wiggle} float up=clamp(count-born.x,0.,1.); transformed*=up*(1.+.35*sin(up*3.1416));`}`);
    s.fragmentShader=`uniform sampler2D grain; uniform float time; varying vec3 vAt; varying float vEar, vSeed, vLayer; float hs(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float hair(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec2 a=vAt.xy*1.0+vAt.z*vec2(.37,.61); float big=texture2D(grain,a*.33).r, fine=texture2D(grain,a*2.7).g;
        ${bristles?`vec3 comb=vAt-vec3(.75,-.25,0.)*vLayer*.030; float strand=hair(comb*vec3(17.,390.,390.)+40.), fade=clamp(1.-length(vViewPosition)*.055,.0,1.);
          float disc=length((vAt-vec3(${HEAD.p(0,-.08,.56).map(v=>v.toFixed(3)).join()}))); if (vLayer>.01&&(vGloss>.1||strand<.76+.18*vLayer||fade<.05||disc<.185||vAt.z>.92&&vAt.x>-.9)) discard;
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.06,.90,.86),smoothstep(.40,.62,big))*(.90+.20*fine); diffuseColor.rgb*=1.+(strand-.5)*.22*fade;
          if (vLayer>.01) diffuseColor.rgb=mix(diffuseColor.rgb*1.02,vec3(.98,.76,.60),.22+.26*vLayer);
          // Modder op de neus, de poten en waar ze lag.
          vec3 n1=vAt-vec3(${HEAD.p(0,-.03,.50).map(v=>v.toFixed(3)).join()}); float wet=.90-length(n1*vec3(1.,1.10,1.))*2.6; wet=max(wet,.42*smoothstep(.62,1.0,vAt.z)*step(-.9,vAt.x)+.10); wet=max(wet,.46*smoothstep(.30,.02,vAt.y)); wet=max(wet,.60-1.1*length((vAt-vec3(.80,.62,.30))*vec3(1.,1.3,1.))); wet=max(wet,.50-1.6*length(vAt-vec3(-.62,.55,.40)));
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.88,.86,.88),smoothstep(.45,.75,texture2D(grain,a*.55+.7).g)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.30,.19,.11),.34*smoothstep(.75,.05,vAt.y)*smoothstep(.38,.66,texture2D(grain,a*.7+.2).r));
          float mud=smoothstep(.0,.05,wet-.16-1.05*(texture2D(grain,a*1.1+.3).r*.62+texture2D(grain,a*3.6).g*.38-.25)); mud*=1.-smoothstep(.5,1.,vGloss)*.99; diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.043,.022),vec3(.20,.115,.062),fine),mud*(.92-.45*step(.01,vLayer)));`
        :`diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.90,.86),smoothstep(.42,.64,big))*(.92+.16*fine); float skin=1.-smoothstep(.2,.6,vGloss);
          float dots=step(.80,vSeed), n=texture2D(grain,vAt.zy*vec2(.62,.8)+vSeed*17.).r; vec3 coat=mix(vec3(.050,.034,.034),vec3(.30,.115,.050),step(.91,vSeed)); diffuseColor.rgb=mix(diffuseColor.rgb,coat*(.8+.5*fine),dots*smoothstep(.505,.535,n)*skin*.94);
          diffuseColor.rgb*=mix(vec3(1.),vec3(1.05,.92,.86),fract(vSeed*7.3));`}`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\n${bristles?'roughnessFactor=mix(roughnessFactor,.34,mud*.8);':''}`.replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.24,vGloss);'))
      .replace('#include <opaque_fragment>',`float rim=pow(1.-clamp(abs(dot(normalize(vViewPosition),normal)),0.,1.),2.6)*(1.-vGloss); outgoingLight*=1.+1.15*rim; outgoingLight+=diffuseColor.rgb*vec3(.70,.26,.20)*vEar*.34;\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>key; return m;
}

/* ---------- plaatjes voor ver weg ----------
   Elke tegel is dezelfde big, getekend zoals de camera hem van een afstand ziet: driehoeken van achter naar voren op een canvas. */
export const TILES=[['stand',1.35],['loaf',2.2],['walk',-1.1],['side',.35],['sit',-.35],['stand',-2.2],['loaf',-.9],['walk',.55]];
export function* album(geos,sun) {
  const S=128, c=document.createElement('canvas'); c.width=S*TILES.length; c.height=S; const x=c.getContext('2d'), a=V(), b=V(), d=V(), n=V(), e=V();
  for (const [k,[name,turn]] of TILES.entries()) { const g=geos[name], P=g.attributes.position, K=g.attributes.color.array, I=g.index.array, Y=new THREE.Matrix4().makeRotationY(turn), M=new THREE.Matrix4().makeRotationX(.42).multiply(Y), list=[], spot=k===3||k===5;
    for (let i=0; i<I.length; i+=3) { if (i%3600===3597) yield; [a,b,d].forEach((v,j)=>v.fromBufferAttribute(P,I[i+j])); const my=(a.y+b.y)/2, mz=(a.z+b.z)/2, dark=spot&&noise(mz*5+k,my*6,3)>.56; n.copy(b).sub(a).cross(e.copy(d).sub(a)).normalize().applyMatrix4(Y); const lit=.40+.24*n.y+.62*Math.max(0,n.dot(sun)), q=[a,b,d].map(v=>{ v.applyMatrix4(M); return [S*(k+.5)+v.x*S*.86,S*.90-v.y*S*.86,v.z]; });
      list.push([(q[0][2]+q[1][2]+q[2][2])/3,q,[0,1,2].map(j=>255*Math.min(1,Math.max(0,K[I[i]*3+j]*lit*(dark?.12:1)))**.4545)]); }
    list.sort((p,q)=>p[0]-q[0]); x.lineWidth=1; x.lineJoin='round'; let n1=0; for (const [,q,t] of list) { if (++n1%1200===0) yield; x.fillStyle=x.strokeStyle=`rgb(${t.map(Math.round)})`; x.beginPath(); x.moveTo(q[0][0],q[0][1]); x.lineTo(q[1][0],q[1][1]); x.lineTo(q[2][0],q[2][1]); x.closePath(); x.fill(); x.stroke(); } yield; }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t;
}
// Een tapijt van biggen dat naadloos herhaalt, voor de heuvels in de verte.
export function carpet(art) {
  const S=512, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'); x.fillStyle='#7a4238'; x.fillRect(0,0,S,S); const l=[]; for (let i=0; i<430; i++) l.push([S*rnd(i*3+1),S*rnd(i*7+2),i]); l.sort((a,b)=>a[1]-b[1]);
  for (const [X,Y,i] of l) for (const dx of [0,-S,S]) for (const dy of [0,-S,S]) { const w=62, px=X+dx-w/2, py=Y+dy-w*.8; if (px>S||px<-w||py>S||py<-w) continue; x.globalAlpha=.35; x.fillStyle='#3a1a18'; x.beginPath(); x.ellipse(px+w*.55,py+w*.86,w*.36,w*.13,0,0,7); x.fill(); x.globalAlpha=1; x.drawImage(art.image,128*(i%8),0,128,128,px,py,w,w); }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}
