// De oudste kat: elk jaar groeit er een ring aan zijn staart, en die rolt hij netjes om zich heen.
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { clamp, calm } from '../worlds.js';
import { tau } from './kit.js';
import { mood, ground, follow } from './growth.js';
import { smooth } from './diorama.js';
import { tamed, glide } from './flow.js';
import { furred, brush } from './coat.js';

const COAT='#c79a68', DARK=[.075,.045,.032], CREAM='#f6e9d2', RING=.31, THICK=.155, GAP=.385, R0=1.0;

function sculpt() {
  const c=new Clay(COAT,.1);
  c.ball([0,.42,-.27],[.42,.42,.47])
    .limb([0,.52,-.18],[0,1.04,.06],.375,.255)
    .ball([0,.83,.17],[.25,.34,.2])
    .ball([.17,.87,.06],[.15,.25,.2],{both:true})
    .ball([.315,.33,-.1],[.165,.31,.34],{both:true,rot:[.35,0,-.08],k:.07})
    .limb([.33,.075,-.08],[.36,.07,.27],.09,.085,{both:true,k:.05})
    .ball([.365,.07,.33],[.09,.072,.12],{both:true,k:.04,c:CREAM,edge:.05})
    .limb([.125,.74,.2],[.115,.14,.33],.115,.082,{both:true,k:.06})
    .ball([.118,.072,.41],[.092,.074,.13],{both:true,k:.045,c:CREAM,edge:.05})
    .limb([0,1.0,.07],[0,1.27,.17],.235,.215,{k:.1})
    .paint([0,.84,.34],[.17,.36,.18],CREAM,{soft:.35});
  for (const s of [-1,1]) for (const k of [-.035,.03]) c.limb([s*.118+k,.075,.49],[s*.118+k*1.1,.045,.56],.012,.014,{cut:true,k:.03});
  const body=brush(c.build({cell:.036,box:[-.62,-.06,-.82,.62,1.46,.62],floor:0,shade:.75}),(x,y,z,q)=>{
    // Cypers: gebogen banden over flank en schouder, niet op de lichte borst.
    const side=clamp((Math.abs(x)-.09)*7+clamp(-z*4)), w=Math.sin((y*1.25-z*.75+.16*noise(x*4,y*4,z*4))*21+1.2*Math.abs(x)), k=smooth(.12,.62,w)*side*smooth(.13,.24,y)*.86;
    const leg=z>.1&&Math.abs(x)<.26&&y<.62?smooth(.35,.75,Math.sin(y*34))*.5*smooth(.15,.22,y):0, m=Math.max(k*(leg||z<.12?1:.8),leg);
    for (let i=0; i<3; i++) q[i]+=(DARK[i]-q[i])*m;
    const chest=clamp(1-Math.hypot(x/.24,(y-.9)/.42,(z-.36)/.25));
    return (y<.13?.22:.75)+.9*chest;
  });
  const h=new Clay(COAT,.06);
  h.ball([0,.1,-.03],[.285,.262,.29]).ball([.145,-.015,.075],[.165,.155,.165],{both:true})
    .limb([0,.13,.16],[0,.035,.285],.1,.058,{k:.06})
    .ball([.058,-.052,.262],[.083,.066,.082],{both:true,k:.035,c:CREAM,edge:.03}).ball([0,-.112,.225],[.082,.05,.07],{k:.04,c:CREAM,edge:.04})
    .limb([.165,.235,-.045],[.262,.5,-.085],.118,.016,{both:true,k:.05})
    .limb([.185,.25,.055],[.258,.455,-.03],.072,.006,{both:true,k:.02,cut:true})
    .ball([.128,.082,.262],[.062,.05,.06],{both:true,cut:true,k:.03})
    .paint([.19,.31,-.01],[.055,.13,.035],'#d99a86',{both:true,soft:.4})
    .paint([.128,.1,.25],[.098,.07,.06],'#ead2ac',{both:true,soft:.45,power:.8})
    .paint([0,-.16,.1],[.2,.08,.2],CREAM,{soft:.4});
  const face=brush(h.build({cell:.024,box:[-.44,-.28,-.42,.44,.6,.44],shade:.6}),(x,y,z,q)=>{
    const a=Math.abs(x), crown=smooth(.13,.2,y)*smooth(-.35,.1,z)*(1-smooth(.2,.25,a)), em=smooth(.25,.8,Math.cos(a*62-(y-.15)*6)), cheek=smooth(.15,.22,a)*(1-smooth(.12,.19,y))*smooth(-.18,-.05,z)*smooth(.3,.8,Math.sin((y+a*.55)*46+.6));
    const ear=y>.33&&z<-.03?.35:0, m=Math.max(crown*em*.85,cheek*.8,ear*.8);
    for (let i=0; i<3; i++) q[i]+=(DARK[i]-q[i])*m;
    const muzzle=clamp(1-Math.hypot(x/.15,(y+.06)/.12,(z-.3)/.13)), eye=clamp(1.6-Math.hypot((a-.128)/.07,(y-.082)/.06,(z-.26)/.09)), inner=y>.27&&z>-.06+(.5-y)*.1?.5:0;
    return clamp(.62-.6*muzzle*2-.75*eye-.35*inner+.9*smooth(.2,.3,a)*(1-smooth(.0,.12,y))+-.45*smooth(.3,.42,y),.03,1.4);
  });
  const bits=[[orb(0,.012,.348,.036,.024,.022,[.35,0,0],16),'#b5675c',{gloss:.5}],[wire([[0,-.008,.35],[0,-.045,.345]],.005,5,4),'#5b3a30']];
  for (const s of [-1,1]) {
    const x=s*.126;
    bits.push([orb(x,.08,.214,.066,.066,.056,[0,s*.18,0],24),'#1d1712',{gloss:.6}],[orb(x,.08,.222,.0605,.06,.052,[0,s*.18,0],24),'#b9b03c',{gloss:1}],[orb(x+s*.004,.08,.256,.015,.044,.022,[0,s*.1,0],14),'#0a0908',{gloss:1}],[orb(x-.018,.104,.274,.009,.009,.006,[0,0,0],8),[3,3,3]],
      [wire([[0,-.045,.345],[s*.03,-.068,.338],[s*.072,-.066,.318],[s*.1,-.045,.29]],.0055,5,14),'#5b3a30']);
    // Snorharen en wenkbrauwen: lang en wit.
    for (let i=0; i<5; i++) bits.push([wire([[s*.085,-.04-.014*i,.31],[s*.24,-.03-.03*i,.36-.02*i],[s*(.5+.03*(i%2)),.0-.075*i,.27-.03*i]],.0032,4,10),'#fffaf0']);
    for (let i=0; i<3; i++) bits.push([wire([[s*(.1+.02*i),.16,.23],[s*(.14+.05*i),.27,.29],[s*(.2+.08*i),.36-.03*i,.25]],.0026,4,8),'#fffaf0']);
  }
  // Zware oogleden: hij heeft alles al eens gezien.
  const lid=join([[new THREE.SphereGeometry(.074,24,12,0,tau,0,Math.PI*.5),'#a87c4e']]);
  return { body, face, bits:join(bits), lid };
}

/* De staart is één buis waarvan de plek in de spiraal in de tekenkaart wordt uitgerekend: s = afstand vanaf het lijf. */
const PATH=`uniform float len,plain;varying float vS;varying float vR;
  vec3 spiral(float l){ float th=(-${R0.toFixed(2)}+sqrt(${(R0*R0).toFixed(3)}+${(GAP/Math.PI).toFixed(5)}*l))*${(tau/GAP).toFixed(5)}; float r=${R0.toFixed(2)}+${(GAP/tau).toFixed(5)}*th-.42*exp(-l*1.5); float a=1.95-th; return vec3(sin(a)*r,${THICK.toFixed(3)}+.07*exp(-l*2.),cos(a)*r); }
  vec3 tn,tb; vec3 tail(float s,float a,out vec3 n){ float l=s*len; vec3 p=spiral(l),t=normalize(spiral(l+.02)-spiral(l-.0)); vec3 b=normalize(cross(vec3(0.,1.,0.),t)),u=cross(t,b); n=b*cos(a)+u*sin(a); float end=(len-l)/.22; float r=${THICK.toFixed(3)}*(.74+.26*smoothstep(0.,1.6,l))*sqrt(clamp(end*(2.-min(end,1.)),0.,1.)); vR=r; if(end<1.)n=normalize(n+t*(1.-end)*1.1); return p+(b*cos(a)+u*sin(a))*r; }`;
function tailGeo(steps=1000, sides=10) {
  const pos=[], idx=[];
  for (let i=0; i<=steps; i++) for (let j=0; j<sides; j++) { pos.push(i/steps,j/sides*tau,0); if (i<steps) { const a=i*sides+j,b=i*sides+(j+1)%sides; idx.push(a,b,a+sides,b,b+sides,a+sides); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(pos.length),3)); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1),3)); g.setIndex(idx); return g;
}

let cat;
export function oldestCat(root,kit) {
  cat ??= {...sculpt(),tail:tailGeo()};
  const { group,mesh }=kit;
  mood(root,{sky:1.35,key:3.0,rim:2.6,skyColor:'#fff0ee',groundColor:'#7a4a8c',keyColor:'#ffe6c2',rimColor:'#e3a8ff',from:[-5,8,7]});
  const all=group(root,0,-1.35,0), c1=new THREE.Color('#6f3189'), c2=new THREE.Color('#5f2680'), tone=new THREE.Color();
  const floor=ground(all,{rx:13,rz:9,fade:.95,rings:30,sides:70,color:(x,z)=>tone.copy(c2).lerp(c1,noise(x*.8,2,z*.8))}); floor.material.depthWrite=false;
  const sit=group(all); sit.rotation.y=.22;
  const grey={value:0}, age={ uniforms:{grey}, fragHead:'uniform float grey;', skin:'{ float g=dot(diffuseColor.rgb,vec3(.35,.5,.15)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(g*1.12+.07)*vec3(1.,.98,.95),grey); }' };
  furred(sit,cat.body,{long:.08,fine:58,layers:13,key:'kat',...age});
  const head=group(sit,0,1.32,.2);
  furred(head,cat.face,{long:.055,fine:78,layers:11,comb:[0,-.5,-1],key:'kop',...age});
  mesh(head,cat.bits,matte());
  const lids=[-1,1].map(s=>{ const l=mesh(head,cat.lid,matte({side:THREE.DoubleSide}),s*.126,.08,.216); l.scale.set(.96,1.02,.86); return l; });
  const len={value:1.6}, plain={value:1}, rgb=c=>{ const q=new THREE.Color(c); return `vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})`; };
  const tail=furred(all,cat.tail,{long:.07,fine:56,layers:9,comb:[0,-.5,0],key:'staart',uniforms:{...age.uniforms,len,plain},
    head:PATH+'vec3 tp;', normal:'tp=tail(position.x,position.y,objectNormal);', body:'transformed=tp;vS=position.x*len;vAt=vec3(cos(position.y)*.16,sin(position.y)*.16,vS);',
    fragHead:age.fragHead+'uniform float plain,len;varying float vS;',
    skin:`{ float k=fract(vS/${RING.toFixed(3)}+(strand-.5)*.12); float dark=smoothstep(.42,.5,k)*smoothstep(1.,.94,k)*(1.-plain); vec3 a=${rgb('#dcb482')},b=vec3(.07,.04,.028); diffuseColor.rgb=mix(a,b,max(dark,plain*(.25*smoothstep(-.3,.6,sin(vS*9.))+.0))); }`+age.skin});
  const shade=mesh(all,cat.tail,new THREE.MeshBasicMaterial({color:'#25062f',transparent:true,opacity:.34,depthWrite:false}),0,.012,0);
  shade.material.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,{len,plain}); sh.vertexShader=PATH+'\n'+sh.vertexShader.replace('#include <begin_vertex>','vec3 nn; vec3 transformed=tail(position.x,position.y,nn); vec3 mid=transformed-nn*vR; transformed=vec3(mid.x+nn.x*vR*1.5+.05,0.,mid.z+nn.z*vR*1.5-.03); vS=0.;'); };
  shade.frustumCulled=false; shade.renderOrder=1;
  blot(all,.95,.9,'#25062f',.62,.016).position.z=-.02;
  const walk=follow(6); let far=1, n=0, look=0;
  return {
    width:6.1,height:4.5,dir:[1.0,3.0,10],look:[.04,-.12,0],halo:'#000000',
    set(v) { n=v; walk.set(tamed(v,400,900)); },
    update(t,dt) {
      const now=walk.step(dt), k=glide(dt,6);
      plain.value+=((n?0:1)-plain.value)*k; if (!dt) plain.value=n?0:1;
      len.value=Math.max(.16,now*RING*(1-plain.value)+1.5*plain.value*(n?0:1));
      if (!n) len.value=Math.max(len.value,1.5);
      grey.value+=(.62*smooth(8,45,n)-grey.value)*k;
      const L=len.value, th=(-R0+Math.sqrt(R0*R0+GAP/Math.PI*L))*tau/GAP, r=Math.max(1.55,R0+GAP*th/tau+.3), want=Math.min(1.5,2.72/r);
      far+=(want-far)*k; all.scale.setScalar(far); all.position.y=-1.5+Math.max(0,1-far)*.95;
      look=calm()?0:Math.sin(t*.31)*.6+Math.sin(t*.83)*.4;
      head.rotation.set(-.02+.03*Math.sin(t*.7),-.06+.2*look,.05*Math.sin(t*.43)-.03);
      const blink=Math.max(0,Math.sin(t*.9)*60-59), droop=-.42+.2*smooth(5,50,n);
      lids.forEach(l=>{ l.rotation.x=droop+(1.3-droop)*blink; });
      sit.scale.y=1+.006*Math.sin(t*1.7);
    },
  };
}
