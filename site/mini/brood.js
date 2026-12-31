// Een cyperse poes op een gevlochten kleed, met alle kittens die ze ooit kreeg om haar heen.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { matte, blot, blotGeo, blotMaterial } from '../studio.js';
import { rnd } from '../worlds.js';
import { glide, tamed } from './flow.js';
import { mood } from './growth.js';
import { farGlow } from './backdrop.js';
import { pelt, coat } from './fur.js';
import { tau } from './kit.js';

const COAT='#a88459', WARM='#d9b083', CREAM='#fbf0dc', DARK='#33241b', PINK='#d98b80';
const rough=(x,y,z)=>((noise(x*11,y*6,z*11)-.5)*.045+(noise(x*25,y*12,z*25)-.5)*.018)*Math.min(1,Math.max(0,(y-.04)*7));
function mother() {
  const b=new Clay(COAT,.1);
  b.ball([0,.38,-.32],[.43,.38,.44]).limb([0,.5,-.24],[0,1.04,.06],.37,.27).ball([.3,.3,-.12],[.2,.29,.33],{both:true,rot:[.25,0,-.08]})
    .ball([0,.82,.15],[.25,.33,.2],{c:WARM,edge:.1}).ball([.15,.92,.1],[.15,.22,.17],{both:true})
    .limb([.135,.8,.2],[.125,.12,.3],.112,.078,{both:true,k:.05}).ball([.127,.068,.37],[.096,.068,.135],{both:true,k:.04,c:CREAM,edge:.05})
    .ball([.33,.07,.2],[.105,.07,.18],{both:true,k:.05,c:CREAM,edge:.05}).limb([0,1.05,.06],[0,1.34,.13],.25,.2,{k:.1})
    .tube([[0,.17,-.66],[.36,.125,-.74],[.68,.11,-.46],[.76,.105,-.04],[.62,.1,.32],[.4,.1,.5]],[.1,.105,.1,.095,.09,.07],{k:.06})
    .paint([0,1.0,.3],[.17,.28,.16],CREAM,{soft:.6,power:.9}).paint([.42,.1,.5],[.12,.1,.12],DARK,{soft:.4});
  b.rough(rough); for (const x of [-.032,.032]) b.limb([.127+x,.12,.47],[.128+x*1.2,.03,.51],.008,.008,{both:true,cut:true,k:.02});
  const h=new Clay(COAT,.06);
  h.ball([0,.05,.02],[.3,.265,.275]).ball([.16,-.03,.12],[.16,.145,.16],{both:true}).limb([0,.1,.22],[0,-.01,.35],.08,.062,{k:.07})
    .ball([.062,-.07,.32],[.082,.07,.078],{both:true,k:.035,c:CREAM,edge:.05}).ball([0,-.13,.27],[.08,.055,.075],{k:.03,c:CREAM,edge:.04})
    .limb([.17,.21,-.01],[.235,.42,-.04],.12,.028,{both:true,k:.05}).limb([.11,.23,-.02],[.22,.4,-.04],.08,.024,{both:true,k:.04})
    .ball([.19,.3,.065],[.064,.1,.05],{both:true,cut:true,k:.03,rot:[-.1,0,-.24]})
    .paint([0,-.17,.24],[.2,.1,.2],CREAM,{soft:.5,power:.9}).paint([.13,.1,.25],[.1,.07,.08],WARM,{both:true,soft:.5,power:.85}).paint([0,.04,.36],[.05,.15,.1],WARM,{soft:.6,power:.7}).paint([.195,.31,.04],[.07,.12,.05],PINK,{both:true,soft:.4,power:.75});
  for (const [p,r] of [[[.04,.235,.21],[.018,.1,.09]],[[.11,.23,.18],[.018,.095,.09]],[[.21,.06,.19],[.09,.013,.09]],[[.22,-.01,.16],[.09,.013,.09]]]) h.paint(p,r,DARK,{both:true,soft:.5,power:.85});
  h.rough((x,y,z)=>rough(x,y+1,z)*.45*Math.min(1,Math.max(0,(.28-z)*5)));
  const face=[[orb(0,-.024,.405,.04,.027,.024,[-.25,0,0],16),'#b9655c',{gloss:.6}],[wire([[0,-.045,.413],[0,-.08,.41]],.005),'#5c2a24'],[wire([[-.095,-.1,.365],[-.045,-.108,.398],[0,-.082,.41],[.045,-.108,.398],[.095,-.1,.365]],.005,6,24),'#5c2a24']];
  for (const k of [-1,1]) {
    face.push([orb(k*.125,.085,.246,.062,.057,.05,[0,k*.3,k*.16],22),'#2a1710'],[orb(k*.127,.085,.258,.053,.049,.047,[0,k*.3,k*.12],22),'#a9c24a',{gloss:.9}],[orb(k*.132,.086,.295,.019,.038,.015,[0,k*.3,0],14),'#0c0a0c',{gloss:1}],[orb(k*.132-.013,.106,.304,.0095,.0095,.007,undefined,8),[4,4,4]]);
    for (let i=0; i<4; i++) face.push([wire([[k*.095,-.05-i*.013,.375],[k*.25,-.035-i*.026,.385],[k*.44,-.05-i*.055,.31-.02*i]],.0028,4,10),'#fffaf0']);
  }
  return { body:join([[b.build({cell:.034,box:[-.62,-.06,-.95,.95,1.42,.68],floor:0,shade:.75})]]), head:join([[h.build({cell:.0195,box:[-.46,-.32,-.32,.46,.5,.46],shade:.65})]]), face:join(face) };
}
// Fijne strepen: op de flank schuin, om poten en staart als ringen.
const TABBY=`float s=q.z*1.25+q.y*.75+.10*(fn(q*3.+40.)-.5); float side=smoothstep(.12,.3,abs(q.x)); float body1=smoothstep(.2,.62,sin(s*21.)+.3*sin(s*9.+1.))*side*smoothstep(.2,.34,q.y)*(1.-smoothstep(1.05,1.25,q.y));
  float leg=smoothstep(.25,.7,sin(q.y*34.))*smoothstep(.1,.2,q.y)*(1.-smoothstep(.55,.75,q.y))*smoothstep(.12,.2,q.z); float tail=smoothstep(.1,.6,sin(atan(q.z+.1,q.x-.25)*13.))*smoothstep(.5,.6,q.x)*(1.-smoothstep(.2,.26,q.y));
  float collar=smoothstep(.3,.7,sin(q.y*30.+abs(q.x)*8.))*smoothstep(.9,1.0,q.y)*(1.-smoothstep(1.2,1.3,q.y))*.5*side; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.042,.024,.014),clamp(max(max(body1,leg),max(tail,collar)),0.,1.)*.86);`;

/* Kittens in vier houdingen: zittend, liggend, rechtop met de staart omhoog, en opgerold in slaap.
   Drie versies: van dichtbij, voor een groep en voor een zee van kittens. */
const FUR=[1,1,1], PALE=[1.55,1.5,1.45];
function kitten(pose,detail) {
  const c=new Clay(FUR,.06), list=[], seg=[16,8,5][detail], P=[[0,.68,.1],[0,.46,.26],[0,.63,.3],[.12,.2,.24]][pose], T=[[-.05,0,0],[-.05,0,0],[-.1,0,.12],[.35,.5,.55]][pose];
  const pale={both:true,c:PALE,edge:.03}, M=new THREE.Matrix4().compose(new THREE.Vector3(...P),new THREE.Quaternion().setFromEuler(new THREE.Euler(...T,'YXZ')),new THREE.Vector3(1,1,1)), w=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(M).toArray();
  if (pose===0) { c.ball([0,.25,-.07],[.225,.25,.24]).ball([0,.41,.05],[.165,.2,.145]).tube([[0,.09,-.28],[.24,.075,-.27],[.36,.075,-.04],[.29,.07,.15]],[.055,.055,.05,.034],{k:.04}); if (detail<2) c.limb([.085,.38,.12],[.08,.08,.19],.062,.052,{both:true}).ball([.082,.045,.24],[.062,.045,.08],pale).ball([.185,.055,.11],[.07,.05,.11],pale).ball([.16,.18,-.04],[.11,.17,.17],{both:true}); }
  if (pose===1) { c.ball([0,.19,-.14],[.225,.19,.33]).ball([0,.26,.1],[.17,.18,.16]).tube([[.05,.08,-.44],[.26,.07,-.42],[.35,.065,-.18],[.3,.06,.0]],[.055,.055,.048,.032],{k:.04}); if (detail<2) c.limb([.1,.07,.2],[.1,.05,.4],.052,.048,{both:true}).ball([.1,.045,.42],[.058,.044,.07],pale).ball([.18,.13,-.22],[.1,.13,.16],{both:true}); }
  if (pose===2) { c.limb([0,.35,-.24],[0,.38,.14],.18,.165).ball([0,.42,.16],[.14,.17,.13]).tube([[0,.4,-.38],[.02,.62,-.5],[.07,.84,-.5],[.13,.98,-.43]],[.05,.046,.042,.028],{k:.04}).limb([.1,.28,-.26],[.115,.05,-.3],.078,.048,{both:true}).limb([.09,.3,.14],[.095,.05,.17],.06,.046,{both:true}); if (detail<2) c.ball([.115,.036,-.27],[.058,.04,.075],pale).ball([.095,.036,.21],[.058,.04,.075],pale); }
  if (pose===3) { c.ball([0,.17,-.04],[.35,.18,.3]).ball([-.2,.15,.08],[.18,.16,.2]).tube([[-.33,.08,.0],[-.3,.07,.26],[-.08,.065,.38],[.14,.06,.42]],[.06,.056,.05,.034],{k:.04}); if (detail<2) c.ball([.24,.06,.34],[.08,.05,.06],{c:PALE,edge:.03}); }
  // Kop: groot en rond, met een kort snuitje.
  const big=pose===3?.92:1, R=v=>v*big;
  c.ball(P,[R(.25),R(.215),R(.215)],{rot:T,k:.05}).ball(w(.09,-.06,.11),[R(.115),R(.095),R(.1)],{k:.04}).ball(w(-.09,-.06,.11),[R(.115),R(.095),R(.1)],{k:.04}).ball(w(.038,-.082,.19),[.055,.045,.045],{c:PALE,edge:.025,k:.025}).ball(w(-.038,-.082,.19),[.055,.045,.045],{c:PALE,edge:.025,k:.025});
  for (const s of [-1,1]) { c.limb(w(s*.145,.13,-.02),w(s*.215,.29,-.035),.092,.018,{k:.04}); if (!detail) c.ball(w(s*.178,.2,.045),[.045,.075,.034],{cut:true,k:.02,rot:[T[0],T[1],T[2]-s*.3]}).paint(w(s*.178,.2,.02),[.05,.08,.04],[1.25,.72,.66],{soft:.5}); }
  c.paint([0,P[1]-.26,P[2]+.02],[.12,.15,.14],PALE,{soft:.5,power:.8}); if (detail<2) c.rough((x,y,z)=>(noise(x*22,y*16,z*22)-.5)*.022*Math.min(1,y*9));
  list.push([c.build({cell:[.024,.05,.1][detail],box:[-.48,-.04,-.62,.5,1.08,.56],floor:0,shade:.65})]);
  const add=(g,color,o)=>list.push([g.applyMatrix4(M),color,o]);
  for (const s of [-1,1]) {
    if (pose===3) { if (detail<2) add(wire([[s*.055,.012,.212],[s*.092,-.006,.208],[s*.132,.012,.19]],.0075,5,8),'#2a1a18',{gloss:.6}); }
    else if (!detail) { add(orb(s*.093,.012,.182,.052,.053,.034,[0,s*.32,0],16),'#1f1512',{gloss:.6}); add(orb(s*.095,.012,.19,.045,.046,.032,[0,s*.32,0],16),'#5d9bc4',{gloss:.9}); add(orb(s*.097,.012,.211,.026,.032,.014,[0,s*.32,0],12),'#0b0a0e',{gloss:1}); add(orb(s*.097-.012,.03,.222,.01,.01,.006,undefined,6),[4,4,4]); }
    else add(orb(s*.095,.012,.19,.05,.053,.034,undefined,seg),'#1c1a26',{gloss:.95});
    if (!detail) for (let i=0; i<3; i++) add(wire([[s*.06,-.075-i*.01,.225],[s*.17,-.06-i*.02,.225],[s*.28,-.07-i*.045,.17]],.0018,3,6),'#ffffff',{gloss:.6});
  }
  add(orb(0,-.05,.236,.022,.016,.014,undefined,seg),'#c9696a',{gloss:.6}); if (!detail) add(wire([[-.04,-.1,.225],[-.018,-.105,.235],[0,-.088,.238],[.018,-.105,.235],[.04,-.1,.225]],.0032,4,14),'#7a3a38');
  return join(list);
}
// Eén vacht voor alle kittens; het vaste zaadje bepaalt of het gestreept, effen, wit gevlekt of lapjes is.
function coats(clock) {
  const m=matte({roughness:.92}), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); sh.uniforms.clock=clock;
    sh.vertexShader='attribute vec3 aSeed; uniform float clock; varying vec3 vF,vSeed;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vF=position; vSeed=aSeed; float awake=aSeed.z, top=smoothstep(.36,.5,position.y)*awake; float turn=.34*sin(clock*(.5+.5*aSeed.x)+aSeed.y*40.)*top, c0=cos(turn), s0=sin(turn);
      transformed.xz=mat2(c0,-s0,s0,c0)*transformed.xz; transformed.y*=1.+.02*sin(clock*2.2+aSeed.y*30.)+.0*awake; transformed.y+=.13*awake*pow(max(0.,sin(clock*1.3+aSeed.y*50.)),22.);`);
    sh.fragmentShader='varying vec3 vF,vSeed; float kh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); } float kn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(kh(i),kh(i+vec3(1,0,0)),f.x),mix(kh(i+vec3(0,1,0)),kh(i+vec3(1,1,0)),f.x),f.y),mix(mix(kh(i+vec3(0,0,1)),kh(i+vec3(1,0,1)),f.x),mix(kh(i+vec3(0,1,1)),kh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        if (vGloss<.1) { float seen=clamp(1.4-length(fwidth(vF))*42.,0.,1.); vec3 p=vF+vSeed*17.; float strand=kn(p*vec3(130.,44.,130.));
          float stripe=smoothstep(.15,.6,sin(vF.z*30.+vF.y*12.+2.5*(kn(p*5.)-.5))+.2)*smoothstep(.12,.24,vF.y)*(1.-smoothstep(.1,.02,abs(vF.x))*step(vF.z,.2)*.3);
          if (vSeed.x<.45) diffuseColor.rgb*=mix(1.,.45,stripe*.8*(1.-smoothstep(.16,.3,vF.z)*step(.35,vF.y)*.55));
          else if (vSeed.x<.7) diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.88,.8),smoothstep(.5,.56,kn(p*4.2)+(vF.z-.05)*.6-(vF.y-.35)*.5));
          else if (vSeed.x<.82) { float k=kn(p*4.6); diffuseColor.rgb=mix(vec3(.93,.87,.78),mix(vec3(.75,.27,.05),vec3(.05,.035,.03),step(.5,kn(p*3.1+9.))),smoothstep(.48,.53,k)); }
          diffuseColor.rgb*=mix(1.,.72+.5*strand,seen); }`)
      .replace('#include <emissivemap_fragment>','if (vGloss<.1) totalEmissiveRadiance+=diffuseColor.rgb*.5*pow(1.-max(0.,dot(normalize(vNormal),normalize(vViewPosition))),2.4);'); };
  m.customProgramCacheKey=()=>'nestje'; return m;
}
function braid() {
  const c=document.createElement('canvas'); c.width=c.height=1024; const x=c.getContext('2d'), tones=['#2b5d70','#e9d3a4','#2b5d70','#35707f','#35707f','#2f6677','#2f6677','#3b7a88','#3b7a88','#336c7b'];
  x.fillStyle='#234d5f'; x.fillRect(0,0,1024,1024); x.lineCap='round';
  for (let k=0; k<26; k++) { const r=502-k*19.4, n=Math.max(6,Math.round(tau*r/17)), v=new THREE.Color(tones[k<2?k:2+(k-2)%8]); if (r<5) break; for (let i=0; i<n; i++) for (const s of [-1,1]) { const a=(i+(s>0?.5:0))/n*tau, q=.86+.2*rnd(i*3+k*7+s), col=v.clone().multiplyScalar(q); x.strokeStyle='#'+col.getHexString(); x.lineWidth=8.6; x.beginPath(); x.moveTo(512+Math.cos(a-6/r)*(r+s*7),512+Math.sin(a-6/r)*(r+s*7)); x.lineTo(512+Math.cos(a+6/r)*(r-s*1),512+Math.sin(a+6/r)*(r-s*1)); x.stroke(); } }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=8; return m;
}

const ORBIT=2.399963, WIDE=3.95, FRONT=7, crowd=n=>.215-.13*n/(n+1600), base=big=>.92*big;
// Eerst een halve kring vooraan, daarna steeds ruimere ringen. Het kleed blijft even groot.
function measure(n) {
  const big=1.9-.45*n/(n+60); let size=1.35;
  for (let i=0; i<9; i++) { const inner=base(big)+1.05*size; size=.5*size+.5*Math.min(1.35,Math.sqrt(Math.max(.02,(WIDE*WIDE-inner*inner)/(Math.max(1,n-FRONT)*crowd(n))))); }
  return { big,size,crowd:crowd(n) };
}
function spot(i,big,{size,crowd},out) {
  if (i<FRONT) { const step=Math.min(.7,(.86*size)/(base(big)+.4*size)+.08), k=Math.ceil(i/2)*(i%2?-1:1), a=k*step+.05; return out.set(Math.sin(a),Math.cos(a)).multiplyScalar(base(big)+(Math.abs(k)===2?.86:.42)*size); }
  const inner=base(big)+.95*size, a=i*ORBIT+(rnd(i*17)-.5)*.35*Math.sqrt(30/(i+30)); return out.set(Math.sin(a),Math.cos(a)).multiplyScalar(Math.sqrt(inner*inner+(i-FRONT+.5+(rnd(i*7)-.5)*Math.sqrt(i)*1.1)*crowd*size*size));
}
const POSES=[0,2,1,0,3,0,1,2,0,3,1,0], LIMITS=[40,420,1900], PAINT=['#e8924a','#b08a5e','#8b92a3','#f3dcbc','#6b5f63','#d9773a','#c2a27a','#a9adb8'];
let shapes;
export function kittens(root,kit) {
  shapes??={ mother:mother(), k:{} };
  mood(root,{sky:1.4,key:2.8,rim:2.7,keyColor:'#fff0d8',rimColor:'#ffd2b0'});
  const { group,mesh,batch,disc }=kit, glow=farGlow(root), all=group(root,0,-1.95,0);
  disc(all,'#1d4354',0,-.055,0,4.36,.1,4.36,90); mesh(all,new THREE.CircleGeometry(4.34,90).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:braid(),roughness:.95}));
  const nest=group(all), under=blot(all,1,1,'#0c1f2a',.6,.014), pelted=(fluff,tint)=>pelt({fluff,grain:[120,34,120],comb:[0,-.9,-.2],layers:7,bare:'smoothstep(.02,.14,position.y+(position.y<.0?1.:0.))',tint});
  coat(nest,shapes.mother.body,pelted(.034,TABBY)); const head=group(nest,0,1.5,.17); coat(head,shapes.mother.head,pelt({fluff:.017,grain:[130,100,60],comb:[0,-.2,-.6],layers:6})); mesh(head,shapes.mother.face,matte());
  head.scale.setScalar(1.06);
  const clock={value:0}, fur=coats(clock), packs=[];
  const pack=(p,k)=>packs[p*3+k]??=(()=>{ const g=(shapes.k[p*3+k]??=kitten(p,k)).clone(), most=LIMITS[k], seed=new Float32Array(most*3); for (let i=0; i<most; i++) { seed[i*3]=rnd(i*11+p*5+2); seed[i*3+1]=rnd(i*7+p+1); seed[i*3+2]=p===3?0:1; } g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(seed,3)); return batch(all,g,fur,most); })();
  const dots=new THREE.InstancedMesh(blotGeo(),blotMaterial('#0c1f2a',.5),900); dots.count=0; dots.frustumCulled=false; dots.renderOrder=1; all.add(dots);
  let want=0, now=0, drawn=-1, big=1.95; const at=new THREE.Vector2(), one=new THREE.Object3D();
  function lay() {
    const m=measure(now), count=Math.ceil(now), near=want<=LIMITS[0]; big=now?m.big:1.95;
    // Boven de 420 stappen de achterste kittens één voor één over op een lichter model, zodat er nooit iets verspringt.
    const fine=LIMITS[1]*(1-.9*Math.min(1,Math.max(0,want-LIMITS[1])/1100)), by=Array.from({length:12},()=>[]); for (let i=0; i<count; i++) by[POSES[i%POSES.length]*3+(near?0:i<fine?1:2)].push(i);
    by.forEach((l,q)=>{ const p=q/3|0; if (l.length||packs[q]) pack(p,q%3).update(l.length,(o,j)=>{
      const i=l[j]; spot(i,big,m,at); const grow=Math.min(1,Math.max(.05,(now-i)*.4+(now===want?1:.1)));
      o.position.set(at.x,.012,at.y); o.rotation.y=at.x*-.05+(rnd(i*3+1)-.5)*(p===2?2.4:1.2)+(p===2?.5:0);
      const s=m.size*(.94+.2*rnd(i+5))*grow; o.scale.set(s,s*(2-grow),s); return PAINT[Math.floor(rnd(i*13+4)*PAINT.length)]; }); });
    dots.count=Math.min(count,900); for (let i=0; i<dots.count; i++) { spot(i,big,m,at); one.position.set(at.x,.016,at.y); one.scale.set(m.size*.42,1,m.size*.4); one.updateMatrix(); dots.setMatrixAt(i,one.matrix); } dots.instanceMatrix.needsUpdate=true;
  }
  return {
    height:7.0,width:8.7,dir:[.4,4.5,10],look:[0,-.75,0],halo:'#ffc08f',
    set(n) { want=tamed(n,900,1900); now=Math.min(now,want); },
    update(t,dt) {
      glow(); now+=(want-now)*glide(dt,6); if (want-now<.04) now=want; if (now!==drawn) { drawn=now; lay(); }
      clock.value=t; nest.scale.set(big,big*(1+.008*Math.sin(t*1.7)),big); under.scale.set(.95*big,1,.95*big);
      head.rotation.set(.08+.06*Math.sin(t*.8),.2+.4*Math.sin(t*.43),.05*Math.sin(t*.6),'YXZ');
      all.rotation.y=.05*Math.sin(t*.4);
    },
  };
}
