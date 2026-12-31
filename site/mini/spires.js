/* Bouwstenen voor een kerk die lijkt te zijn gegroeid: torens als termietenheuvels, een gegolfd schip, een porch van druipend zandsteen,
   steigers met doek, en de huizenblokken van Barcelona eromheen. Alles in meters, voorkant naar +z. */
import * as THREE from 'three';
import { bake } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { Body, noise } from './anatomy.js';
import { smooth } from './diorama.js';
import { shadows } from './optics.js';

/* Steen, mozaïek en glas met echte schaduw en nevel. kind: GLSL die diffuseColor.rgb en shine vult; vL = plek op de vorm, vM = plek in de wereld, part = aGloss. */
export function mason(u,glsl,kind,{ key,side=THREE.FrontSide,move='',extra={},rough=.86,plain=false }={}) {
  const m=new THREE.MeshStandardMaterial({ roughness:rough,side,vertexColors:!plain });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u,extra); const names=Object.keys(extra).map(k=>`uniform float ${k};`).join(' ');
    s.vertexShader=`${plain?'':'attribute float aGloss;'} varying vec3 vL, vM, vQ; varying float part; ${names} uniform float unit, time; uniform vec3 origin;\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvL=position; vQ=normal; part=${plain?'0.':'aGloss'}; ${move}
      { vec4 w=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        w=instanceMatrix*w;
      #endif
      vM=(modelMatrix*w).xyz; }`);
    s.fragmentShader=`varying vec3 vL, vM, vQ; varying float part; ${names} ${glsl}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\nfloat shine=0.; vec3 glow=vec3(0.); { vec3 cam=cameraPosition-origin; float far=length(vM-cameraPosition); ${kind} }`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.28,shine);')
      .replace('#include <opaque_fragment>',`outgoingLight+=glow; outgoingLight+=shine*heaven(inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix),.35)*(.10+.5*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),4.)); outgoingLight=misty(outgoingLight,vM-cameraPosition,max(0.,cameraPosition.y-origin.y));\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'gaudi'+key; shadows(m); return m;
}
const SAND=`vec3 sand(vec3 p,float t){ vec4 a=texture2D(grain,vec2(p.x+p.z*.7,p.y*.32)*.021), b=texture2D(grain,vec2(p.x-p.z*.6,p.y*.45)*.13), c=mix(vec4(.5),texture2D(grain,vec2(p.x+p.z,p.y)*.61),smoothstep(260.,40.,t)); vec3 s=mix(hex(200.,160.,130.),hex(244.,220.,190.),a.r*.5+b.g*.5); s*=.72+.40*b.r+.22*(c.g-.5); return s*mix(1.,.80,smoothstep(.55,.68,texture2D(grain,vec2(p.x-p.z,p.y*.12)*.09).r)); }`;

/* ---------- toren ---------- : hoogte 1, straal 1 aan de voet. part 0 steen, 1 mozaïek, 2 goud. */
const PROFILE=[[1.0,0],[1.03,.04],[1.0,.14],[.955,.27],[.87,.42],[.745,.57],[.59,.70],[.445,.795],[.40,.815],[.50,.822],[.50,.838],[.33,.846]], CAP=[[.30,.850],[.25,.866],[.37,.893],[.40,.905],[.27,.925],[.165,.940],[.235,.952],[.215,.962],[.09,.975],[.012,1]];
export function spire(rang) {
  const seg=[28,14,7,5,4][rang], pick=[PROFILE,PROFILE.filter((_,i)=>i%2===0||i>8),[PROFILE[0],PROFILE[4],PROFILE[6],PROFILE[9],PROFILE[11]],[PROFILE[0],PROFILE[5],PROFILE[11]],[PROFILE[0],PROFILE[5],PROFILE[11]]][rang], cap=[CAP,CAP.filter((_,i)=>![1,3,7].includes(i)),[CAP[0],CAP[3],CAP[5],CAP[9]],[CAP[0],CAP[3],CAP[9]],[CAP[0],CAP[3],CAP[9]]][rang];
  const pos=[], part=[], idx=[]; for (const [list,k] of [[pick,0],[cap,1]]) { const base=pos.length/3; list.forEach(([r,y],i)=>{ for (let j=0; j<=seg; j++) { const a=j/seg*tau; let q=r*(k?1+(rang<2?.24*Math.cos(a*4)*smooth(.86,.90,y)*smooth(1,.93,y):0):1+(rang?0:.028*Math.cos(a*14))); if (k&&rang>2) q*=1.45; pos.push(Math.sin(a)*q,y,Math.cos(a)*q); part.push(k?(y>.962?2:1):0); if (i<list.length-1&&j<seg) { const p=base+i*(seg+1)+j, w=p+seg+1; idx.push(p,p+1,w,p+1,w+1,w); } } }); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(part,1)); g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(pos.length).fill(1),3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const spireStone=(u,glsl,crowd)=>mason(u,glsl+SAND,`float a=atan(vL.x,vL.z)/6.28318+.5, y=vL.y, tall=max(1.,length(dFdx(vM))/max(1e-5,length(dFdx(vL)))); vec3 tint=diffuseColor.rgb; float px=fwidth(y)*1.4+1e-4, pa=fwidth(vL.x)+fwidth(vL.z);
    if (part<.5) { diffuseColor.rgb=sand(vM,far); float col=a*14., row=y*30.+floor(col)*.5, u=abs(fract(col)-.5), v=fract(row); float on=smoothstep(.07,.09,y)*smoothstep(.80,.77,y), soft=clamp(pa*3.2,.0,1.); float slot=smoothstep(.27+soft*.3,.21-soft*.2,u)*smoothstep(.0,.10,v)*smoothstep(.86,.74,v); float blade=smoothstep(.35,.65,fract(v*4.)); blade=mix(blade,.5,clamp(px*140.,0.,1.));
      slot=mix(slot,.30,clamp(pa*2.2-.25,0.,1.)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.085,.055,.050),diffuseColor.rgb*.62,blade),slot*on*.92); diffuseColor.rgb*=1.+.20*(smoothstep(.02,.0,abs(fract(y*7.5)-.5)-.45)-.3)*on; diffuseColor.rgb*=mix(.66+.34*smoothstep(0.,.16,y),.42+.62*smoothstep(.2,.9,y),crowd); }
    else if (part<1.6) { vec2 c=vec2(a*46.,y*230.), id=floor(c+vec2(.5*step(1.,mod(c.y,2.)),0.)); float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); r=mix(r,.5,clamp(px*110.,0.,1.)); float band=smoothstep(.30,.34,fract(y*26.)); vec3 lo=tint, hi=mix(vec3(.93,.88,.76),vec3(.96,.70,.18),step(.5,tint.r)); diffuseColor.rgb=mix(hi,lo,band)*(.72+.5*r); shine=.75; }
    else { diffuseColor.rgb=vec3(.92,.60,.16); shine=1.; }`,{ key:'toren',extra:{ crowd } });

/* ---------- schip ---------- : ovaal met straal 1, muur tot hoogte 1 en een golvend dak erboven. */
export function nave(BAYS) {
  const S=BAYS*8, prof=[[1.05,0],[1.04,.06],[1.0,.10],[.985,.5],[.965,.80],[1.012,.84],[1.012,.90],[.975,.915],[.93,.90],[.80,1.0],[.62,1.12],[.36,1.22],[0.001,1.28]], peak=[0,0,0,0,.45,1,1,.9,.25,.1], pos=[], idx=[], part=[]; prof.forEach(([r,y],i)=>{ for (let j=0; j<=S; j++) { const a=j/S*tau, f=(j/8)%1, rib=Math.exp(-((Math.min(f,1-f)/.13)**2)), wall=i<8, q=r*(1+(wall?.040*rib*(1-.45*y):.022*rib*(1.4-y)*2)), top=y+.21*(peak[i]||0)*(1-Math.abs(f*2-1))**1.25; pos.push(Math.sin(a)*q,top,Math.cos(a)*q); part.push(wall?0:1); if (i<prof.length-1&&j<S) { const p=i*(S+1)+j, w=p+S+1; idx.push(p,p+1,w,p+1,w+1,w); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(part,1)); g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(pos.length).fill(1),3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export const naveStone=(u,glsl,bays)=>mason(u,glsl+SAND,`float a=atan(vL.x,vL.z)/6.28318+1., f=fract(a*bays)-.5, id=floor(a*bays), y=vL.y; diffuseColor.rgb=sand(vM,far); float e=fwidth(f)*1.3+.004;
    if (part<.5) { // hoge ramen als kettinglijnen, met een roos erboven
      float w=.27*sqrt(clamp(1.-(y-.16)/.50,0.,1.)), win=smoothstep(w+e,w-e,abs(f))*step(.16,y); float rose=smoothstep(.115+e,.115-e,length(vec2(f,(y-.755)*1.5))); float lead=min(abs(fract(f*9.)-.5),abs(fract(y*22.+f*3.)-.5)); float cell=fract(sin(dot(vec2(floor(f*9.+.5),floor(y*22.+f*3.)),vec2(12.9,78.2))+id)*437.5); vec3 cool=mix(vec3(.04,.30,.42),vec3(.10,.52,.30),cell), hot=mix(vec3(.85,.30,.06),vec3(.95,.62,.10),cell); vec3 g=mix(cool,hot,smoothstep(-.3,.3,sin(id*2.1+y*3.)))*(.35+.9*cell); float in1=max(win,rose), rim=max(smoothstep(w+.055+e,w+.055-e,abs(f))*step(.13,y),smoothstep(.16+e,.16-e,length(vec2(f,(y-.755)*1.5))));
      diffuseColor.rgb*=1.+.22*(rim-in1); diffuseColor.rgb=mix(diffuseColor.rgb,g*smoothstep(.02,.10,lead)*.8+.02,in1); shine=in1*.8; glow+=in1*g*.10; diffuseColor.rgb*=.60+.40*smoothstep(0.,.22,y); }
    else diffuseColor.rgb*=mix(vec3(1.02,.94,.90),vec3(.80,.74,.76),smoothstep(.0,.2,abs(f)-.28));`,{ key:'schip',extra:{ bays } });

/* ---------- porch ---------- : drie bogen als grotten, 26 meter breed en 18 hoog; de voorkant ligt op z=0. */
export function porch() {
  const c=new Body('#ffffff',1.1); c.bin=2.6; const A=[[0,4.2,13.2],[-9.1,3.3,9.8],[9.1,3.3,9.8]];
  c.slab([0,5.2,-6.2],[26,10.4,9],1.2).slab([0,10.6,-5.6],[11,7,7.6],1.4);
  for (const [x,w,h] of A) { // spitse gevel van druipend steen, met een dikke rand om de opening
    const arc=(s,z,r)=>c.tube(Array.from({ length:11 },(_,i)=>{ const k=i/5-1; return [x+k*w*s,h*s*(1-k*k)+(1-Math.abs(k))*.8,z]; }),[r*1.25,r*1.1,r,r,r,r*1.1,r,r,r,r*1.1,r*1.25],{ k:.9 }); arc(1.16,-1.1,.42); arc(1.02,-2.0,.36); arc(1.0,-3.2,.34);
    for (const s of [-1,1]) c.limb([x+s*w*1.26,h*.56,-1.7],[x,h*1.42,-2.5],.50,.28,{ k:.5 }); c.ball([x,h*1.12,-2.1],[w*.62,h*.24,.8],{ k:1.0 }).ball([x,h*1.44,-2.5],[.55,.95,.55],{ k:.4 });
    c.ball([x,0,-2.4],[w*.92,h*.98,4.2],{ cut:true,k:.35 }); }
  for (const x of [-5.05,5.05,-13.0,13.0]) c.limb([x,0,-.6],[x*.99,8.2,-1.3],.52,.36,{ k:.4 }).ball([x,.3,-.6],[.90,.42,.86],{ k:.3 }).ball([x*.99,8.4,-1.2],[.85,.6,.8],{ k:.5 }).limb([x*.99,8.6,-1.4],[x*.985,12.4,-1.8],.5,.14,{ k:.4 });
  c.rough((x,y,z)=>.34*(noise(x*1.1,y*.34,z*1.1)-.5)+.34*(noise(x*2.1+4,y*.8,z*2.1)-.5)+.07*Math.sin(x*5+3*noise(x,y*.4,z)));
  const g=c.build({ cell:.38,box:[-15,-.6,-11.2,15,20.6,1.6],shade:.75,floor:0,reach:6 }); const doors=bake((g,{ box,ball })=>{ for (const [x,w,h] of A) { for (const s of [-1,1]) { box(g,'#5b7263',x+s*w*.33,h*.30,-3.9,w*.62,h*.60,.3,.06); for (let i=0; i<5; i++) for (let j=0; j<3; j++) box(g,j%2^i%2?'#6f8a74':'#4c6355',x+s*w*(.13+.20*j),h*(.06+.115*i),-3.72,w*.17,h*.095,.1,.03); ball(g,'#d9ac52',x+s*w*.07,h*.26,-3.6,.14); } } });
  const n=g.attributes.position.count, m=doors.attributes.position.count, out=new THREE.BufferGeometry(); for (const [k,s] of [['position',3],['normal',3],['color',3]]) { const a=new Float32Array((n+m)*s); a.set(g.attributes[k].array); a.set(doors.attributes[k].array,n*s); out.setAttribute(k,new THREE.BufferAttribute(a,s)); } out.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n+m).fill(1,n),1)); out.setIndex([...g.index.array,...Array.from(doors.index.array,i=>i+n)]); return out;
}
export const porchStone=(u,glsl)=>mason(u,glsl+SAND,`vec3 ao=diffuseColor.rgb; if (part<.5) { diffuseColor.rgb=sand(vL*1.0+3.,min(far,60.))*mix(vec3(.62,.50,.46),vec3(1.),ao); vec4 k=texture2D(grain,vec2(vL.x+vL.z,vL.y)*.9); diffuseColor.rgb*=.86+.28*k.r; } else shine=.35;`,{ key:'porch' });

/* ---------- steiger ---------- : buizen, vlonders en ladders, 32 breed en vier slagen hoog, vlak voor de porch. */
export const LEVELS=4, LIFT=3.55;
export const scaffold=()=>bake((g,{ box,mesh,group })=>{ const pipe=new THREE.CylinderGeometry(.062,.062,1,6,1,true), rod=(c,a,b)=>{ const d=V(...b).sub(V(...a)), m=mesh(g,pipe,c); m.position.set(...a).addScaledVector(d,.5); m.scale.set(1,d.length(),1); m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); };
  const X=[...Array(9).keys()].map(i=>-16+i*4), Z=[1.8,3.3], T=LEVELS*LIFT+1.4; for (const x of X) for (const z of Z) rod('#a9aeb2',[x,0,z],[x,T-(rnd(x+z)*.8),z]); for (let l=1; l<=LEVELS; l++) { const y=l*LIFT; for (const z of Z) { rod('#b7bbbd',[-16.4,y-.12,z],[16.4,y-.12,z]); if (z>3) for (const q of [.55,1.1]) rod('#b7bbbd',[-16.4,y+q,z],[16.4,y+q,z]); } for (const x of X) rod('#9da2a6',[x,y-.12,1.5],[x,y-.12,3.6]);
    for (let i=0; i<8; i++) for (let k=0; k<4; k++) { const b=box(g,['#c49a66','#b58a58','#d0aa78'][(i+k+l)%3],-14+i*4,y,1.98+k*.37,3.96,.06,.33); b.rotation.y=.006*(rnd(i*5+k+l*9)-.5); } }
  for (let l=0; l<LEVELS; l++) { const x=X[(l*3+1)%8]; rod('#8f9498',[x,l*LIFT,3.3],[x+4,(l+1)*LIFT,3.3]); const lx=X[(l*2+2)%8]+1.2; for (const s of [0,.5]) rod('#cfa05c',[lx+s,l*LIFT,2.9],[lx+s+.5,(l+1)*LIFT+.9,2.2]); for (let i=1; i<12; i++) { const k=i/12, h=LIFT+.9; rod('#cfa05c',[lx+.5*k,l*LIFT+h*k,2.9-.7*k],[lx+.5+.5*k,l*LIFT+h*k,2.9-.7*k]); } }
  // Blokken zandsteen klaar op de grond, met een houten hijsraam.
  for (const [x,z,w,h,d,a] of [[-13,7,2.2,1.3,1.6,.2],[-10.6,7.6,1.7,1.0,1.4,-.3],[-12.4,6.9,1.5,1.0,1.2,.5],[11.8,6.6,2.0,1.2,1.7,-.2],[13.9,7.8,1.6,.9,1.5,.4]]) { const b=box(g,'#dcb98f',x,h/2+(x===-12.4?1.3:0),z,w,h,d,.08); b.rotation.y=a; } });
// Doek: één grote lap die van de bovenste buizen hangt en zachtjes bolt.
export const cloth=(w,h)=>{ const g=new THREE.PlaneGeometry(w,h,44,20), P=g.attributes.position, n=P.count; for (let i=0; i<n; i++) { const x=P.getX(i), y=P.getY(i)/h+.5, k=1-y; P.setY(i,-k*h-.5*Math.sin((x/4+.5)*Math.PI)**2*(1-k)*1.1-.8*k*(noise(x*.5,3,1)-.5)); P.setZ(i,.45*Math.sin(x*1.55+.6*Math.sin(x*.7))*(.25+k)+.7*k*noise(x*.3,k*2,4)); } g.computeVertexNormals(); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n),1)); g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3)); return g; };

/* ---------- stad ---------- : een blok met afgeschuinde hoeken en een binnenhof, zijde 1, hoogte 1. */
export function block() {
  const ring=(r,c)=>[[-r+c,-r],[r-c,-r],[r,-r+c],[r,r-c],[r-c,r],[-r+c,r],[-r,r-c],[-r,-r+c]], O=ring(.5,.13), I=ring(.29,.05), P=[], N=[], G=[], tri=(a,b,c,g)=>{ const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize(); for (const q of [a,b,c]) { P.push(...q); N.push(n.x,n.y,n.z); G.push(g); } }, quad=(a,b,c,d,g)=>{ tri(a,b,c,g); tri(a,c,d,g); };
  for (let i=0; i<8; i++) { const j=(i+1)%8, [a,b]=O[i], [c,d]=O[j], [e,f]=I[i], [g,h]=I[j]; quad([a,1,b],[c,1,d],[c,0,d],[a,0,b],0); quad([g,1,h],[e,1,f],[e,0,f],[g,0,h],0); quad([a,1,b],[e,1,f],[g,1,h],[c,1,d],1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(G,1)); g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(P.length).fill(1),3)); return g;
}
export const blockStone=(u,glsl)=>mason(u,glsl,`vec3 tint=diffuseColor.rgb; vec2 q=vec2(abs(vQ.x)>.8?vM.z:abs(vQ.z)>.8?vM.x:(vM.x-vM.z*sign(vQ.x*vQ.z))*.707,vM.y); float house=floor(q.x/14.), r=fract(sin(house*91.7+floor(vM.x/133.)*7.+floor(vM.z/133.)*13.)*437.5); if (part<.5) { diffuseColor.rgb=tint*mix(vec3(1.05,.92,.80),vec3(.94,.80,.72),r)*(.86+.2*fract(r*7.)); vec2 w=fract(q/vec2(3.5,3.9))-.5; float bay=step(.55,fract(r*5.3+floor(q.x/3.5)*.37)); diffuseColor.rgb*=1.-.16*step(vM.y,4.6)-.10*step(.47,abs(fract(q.x/14.)-.5)); float near=smoothstep(900.,200.,far), win=step(abs(w.x),.17)*step(abs(w.y+.02),.31)*step(1.,q.y); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.17,.14,.15),win*mix(.35,.85,near)); diffuseColor.rgb*=1.-.25*step(.44,abs(w.y))*near; float rail=step(abs(w.x),.36)*step(abs(w.y+.30),.09)*bay*step(4.6,vM.y)*near; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.15,.15),rail*.7); }
    else { vec4 a=texture2D(grain,vM.xz*.02), b=texture2D(grain,vM.xz*.11); diffuseColor.rgb=mix(vec3(.62,.35,.25),vec3(.74,.56,.44),step(.5,fract(sin(floor(vM.x/14.)*17.+floor(vM.z/14.)*31.)*77.)))*(.7+.3*a.r+.3*b.g); }`,{ key:'blok' });
