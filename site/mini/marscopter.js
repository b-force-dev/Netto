/* De kleine helikopter die op Mars vloog. Hoe zwaarder de gok, hoe lager hij hangt. Veel te zwaar: hij landt, zakt door zijn poten
   en drukt een kuil in de grond. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotGeo, blotMaterial } from '../studio.js';
import { glowTexture } from '../models.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { framing, smooth } from './diorama.js';
import { mood } from './growth.js';
import { noise } from './anatomy.js';

// 1 eenheid is ongeveer 30 cm. HIP is de hoogte van de heupen als hij gewoon op zijn poten staat.
const DIR=[.5,.2,1], LEG=1.62, LEAN=.86, HIP=LEG*Math.cos(LEAN), TOUCH=60000, IDLE=250;
const height=g=>3.05*(1-Math.log(1+g/12)/Math.log(1+TOUCH/12));

const hull=()=>bake((g,{ box,ball,rod,disc,ring,curve,group })=>{
  // Romp in kreukelig folie, met randen, camera's en een warm lampje.
  shine(box(g,'#c9c2b6',0,0,0,.6,.5,.6,.05),.5); for (const s of [-1,1]) for (const q of [-1,1]) shine(rod(g,'#dcb45e',[s*.295,-.24,q*.295],[s*.295,.24,q*.295],.018),.8);
  for (const y of [-.24,.24]) for (const s of [-1,1]) { shine(rod(g,'#dcb45e',[-.295,y,s*.295],[.295,y,s*.295],.016),.8); shine(rod(g,'#dcb45e',[s*.295,y,-.295],[s*.295,y,.295],.016),.8); }
  for (let i=0;i<30;i++) { const f=i%4, a=(rnd(i)-.5)*.46, y=(rnd(i*3)-.5)*.38, w=.05+.1*rnd(i*5), p=group(g); p.rotation.y=f*Math.PI/2; const m=shine(box(p,['#e2dccf','#b3aca2','#d6cdbd','#c2a873'][i%4],a,y,.301,w,.04+.07*rnd(i*7),.012,.005),.75); m.rotation.set((rnd(i*2)-.5)*.3,(rnd(i*4)-.5)*.3,rnd(i*9)*3); }
  shine(disc(g,'#33323d',0,-.29,0,.17,.08,.2,24),.4); for (const [x,z,r] of [[.07,.08,.055],[-.08,.02,.04]]) { shine(disc(g,'#16141d',x,-.335,z,r,.03,r,18),1); ring(g,'#dcb45e',x,-.35,z,r,.009).rotation.x=Math.PI/2; }
  const eye=group(g,.12,-.12,.31); shine(box(eye,'#33323d',0,0,0,.17,.13,.05,.02),.4); const l=shine(disc(eye,'#0f0e16',0,0,.03,.042,.03,.042,18),1); l.rotation.x=Math.PI/2; ball(eye,'#dfe8ff',-.012,.016,.047,.009);
  // Mast met twee rotornaven en het zonnepaneel bovenop.
  shine(disc(g,'#4a4854',0,.31,0,.17,.14,.12,24),.4); shine(disc(g,'#8d8b96',0,1.06,0,.05,1.5,.05,18),.7); for (const y of [.66,1.16]) { shine(disc(g,'#3b3944',0,y-.1,0,.13,.05,.13,24),.4); shine(disc(g,'#a9a6b0',0,y,0,.1,.12,.1,24),.7); }
  shine(disc(g,'#4a4854',0,1.72,0,.09,.1,.13,20),.4); box(g,'#dcd6ca',0,1.79,0,.62,.035,1.22,.012); for (let i=0;i<4;i++) for (let j=0;j<8;j++) shine(box(g,(i+j)%2?'#2a3566':'#34417a',-.225+i*.15,1.812,-.525+j*.15,.138,.012,.138,.003),.95);
  rod(g,'#a9a6b0',[0,1.8,0],[0,2.2,0],.008); ball(g,'#dcb45e',0,2.2,0,.018);
  for (const s of [-1,1]) for (const q of [-1,1]) shine(box(g,'#4a4854',s*.27,.22,q*.27,.12,.1,.12,.02),.4);
});
const leg=()=>bake((g,{ rod,ball,disc })=>{ shine(rod(g,'#2f2d38',[0,0,0],[0,-LEG,0],.024),.5); for (const y of [-.12,-.78,-1.42]) shine(disc(g,'#dcb45e',0,y,0,.032,.07,.032,12),.8); shine(ball(g,'#dcb45e',0,-LEG,0,.045),.6); });
// Een rotorblad met een brede voet en een spitse punt, iets getordeerd.
function blade() {
  const pos=[], idx=[], N=16, M=8, P=[[0,.05],[.1,.07],[.2,.15],[.34,.185],[.55,.15],[.8,.105],[.96,.07],[1,.025]], w=u=>{ let i=1; while (i<P.length-1&&P[i][0]<u) i++; const [a,p]=P[i-1],[b,q]=P[i]; return p+(q-p)*(u-a)/(b-a); };
  for (let i=0;i<=N;i++) { const u=i/N, x=.08+1.95*u, c=w(u), tw=.5*(1-u)+.12; for (let j=0;j<M;j++) { const a=j/M*tau, z=Math.cos(a)*c, y=Math.sin(a)*(.022-.012*u)+.018*(1-(z/c)**2); pos.push(x,y*Math.cos(tw)-z*Math.sin(tw)*.6,z*Math.cos(tw)); if (i<N) { const p=i*M+j, q=i*M+(j+1)%M; idx.push(p,p+M,q,q,p+M,q+M); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const rock=k=>{ const g=new THREE.IcosahedronGeometry(1,3), p=g.attributes.position; for (let i=0;i<p.count;i++) { const v=V().fromBufferAttribute(p,i), a=noise(v.x*1.1+k*9,v.y*1.1,v.z*1.1), n=.72+.55*a; v.multiplyScalar(n); v.y=Math.max(-.3,v.y*.68); p.setXYZ(i,v.x,v.y,v.z); } g.computeVertexNormals(); return join([[g,'#ffffff']]); };
function desert(x,z) {
  const back=Math.max(0,-z-9), d=Math.hypot(x,z);
  return .42*(noise(x*.28,1,z*.28)-.5)*smooth(1.2,5,d)+.09*(noise(x*1.1,4,z*1.1)-.5)+.022*Math.sin(z*7+x*1.3+4*noise(x*.5,2,z*.5))*smooth(.35,.7,noise(x*.2+8,3,z*.2))+(1-Math.exp(-back*.05))*(5.2*noise(x*.055+2,7,z*.05)**1.5+1.5*noise(x*.2,9,z*.2)-.8);
}
const dent=(r,d)=>-d*Math.exp(-((r/1.75)**4))+.34*d*Math.exp(-(((r-2.25)/.5)**2));
function plain() {
  const A=170, B=130, pos=[], col=[], idx=[], c=new THREE.Color(), T=['#a8492c','#d9814a','#8c3a28','#e6a06a'].map(k=>new THREE.Color(k));
  for (let i=0;i<=B;i++) for (let j=0;j<=A;j++) { const v=i/B, u=j/A*2-1, z=8-16*v-46*Math.max(0,v-.4)**1.7*1.9, x=(Math.abs(u)**1.35*Math.sign(u))*(11+36*v), h=desert(x,z), k=noise(x*.7,2,z*.7)*.55+.45*noise(x*2.6,6,z*2.6); pos.push(x,h,z);
    c.copy(T[0]).lerp(T[1],smooth(.2,.8,k)).lerp(T[2],.7*smooth(.62,.8,noise(x*.35+5,8,z*.35))).lerp(T[3],.4*smooth(.55,.8,noise(x*1.6,3,z*.5))); col.push(c.r,c.g,c.b); if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

let shapes;
export function marsCopter(root,kit) {
  mood(root,{ sky:1.25,key:3.2,rim:2.2,skyColor:'#ffd9b8',groundColor:'#9c4a34',keyColor:'#ffe9cd',rimColor:'#ffb48c',from:[-5,7,6] });
  shapes??={ hull:hull(),leg:leg(),blade:blade(),rocks:[rock(1),rock(2),rock(3)],plain:plain() };
  const { group,mesh,batch }=kit, S=shapes, skin=matte({ roughness:.62 }), world=group(root), scene=root.parent;
  const fog=scene.fog=new THREE.Fog(scene.background,8,50); scene.onBeforeRender=(r,s,cam)=>{ if (cam.far<160) { cam.far=160; cam.updateProjectionMatrix(); } };
  const land=mesh(world,S.plain.clone(),new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.96 })), base=S.plain.attributes.position, soil=land.geometry.attributes.position, near=[]; for (let i=0;i<base.count;i++) { const r=Math.hypot(base.getX(i),base.getZ(i)); if (r<4) near.push([i,r]); }
  const list=[]; for (let i=0;i<420&&list.length<190;i++) { const z=6.5-26*rnd(i*3+1)**1.2, x=(rnd(i*7+2)*2-1)*(7+.75*(7-z)), s=.05+.34*rnd(i*5)**4*(z<-4?1.8:1); if (Math.hypot(x,z)<3.0+s) continue; list.push([x,z,s,i]); }
  S.rocks.forEach((g,k)=>{ const mine=list.filter((_,i)=>i%3===k); batch(world,g,matte({ roughness:.95 }),mine.length).update(mine.length,(o,j)=>{ const [x,z,s,i]=mine[j]; o.position.set(x,desert(x,z)+s*.12,z); o.rotation.set(0,i*1.7,(rnd(i)-.5)*.3); o.scale.set(s,s*(.7+.6*rnd(i*9)),s*(.8+.5*rnd(i*4))); return ['#a4553a','#8a4634','#bb6d48','#74392f'][i%4]; }); });
  const puff=glowTexture(), soft=(x,y,z,w,h,color,o)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:puff,color,transparent:true,opacity:o,depthWrite:false,fog:false })); m.position.set(x,y,z); m.scale.set(w,h,1); world.add(m); return m; };
  soft(4,3.2,-44,95,19,'#ffb27a',.85).renderOrder=-3; const sun=soft(-19,13,-46,9,9,'#fff0dc',.95); sun.renderOrder=-2; soft(-19,13,-46.5,26,26,'#ffc79a',.5).renderOrder=-3;
  const shade=mesh(world,blotGeo(),blotMaterial('#3a0f14',.55),0,.06,0), wing=mesh(world,blotGeo(),blotMaterial('#3a0f14',.3),0,.07,0);

  /* ---------- helikopter ---------- */
  const ship=group(world), body=mesh(ship,S.hull,skin), legs=[0,1,2,3].map(i=>{ const turn=group(ship,(i<2?1:-1)*.27,.2,(i%3?1:-1)*.27); turn.rotation.y=Math.atan2(i<2?1:-1,i%3?1:-1); return mesh(turn,S.leg,skin); });
  const droop={ value:0 }, carbon=new THREE.MeshStandardMaterial({ color:'#3a3743',roughness:.42 }); carbon.onBeforeCompile=sh=>{ sh.uniforms.droop=droop; sh.vertexShader='uniform float droop;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y-=droop*.3*transformed.x*transformed.x;'); };
  const rotors=[.66,1.16].map((y,k)=>{ const g=group(ship,0,y,0); for (const a of [0,Math.PI]) { const b=mesh(g,S.blade,carbon); b.rotation.y=a; if (k) b.scale.z=-1; } return g; }); carbon.side=THREE.DoubleSide;
  const haze=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{ k:{ value:1 } },vertexShader:'varying vec2 u; void main(){ u=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 u; uniform float k; void main(){ float r=length(u); float a=.16*smoothstep(.2,.7,r)*(1.-smoothstep(1.98,2.04,r))+.2*smoothstep(1.9,1.99,r)*(1.-smoothstep(2.,2.05,r)); gl_FragColor=vec4(1.,.9,.82,a*k); }' }); for (const y of [.67,1.17]) mesh(ship,new THREE.CircleGeometry(2.1,64).rotateX(-Math.PI/2),haze,0,y,0).renderOrder=4+y;
  const dust=Array.from({ length:26 },(_,i)=>{ const m=soft(0,0,0,1,1,i%3?'#e9a16c':'#f6c496',0); m.material.fog=true; m.renderOrder=3; return m; });

  const box=framing(world,DIR,5.7,5.9);
  let want=IDLE, now=IDLE, first=true, sunk=-1, spin=.5, last=0, glow;
  return {
    height:6.1,width:5.8,dir:DIR,look:[0,0,0],halo:'#ffb98f',
    set(n) { want=n?Math.max(1,n):IDLE; },
    update(t,dt) {
      glow??=scene.children.find(o=>o.isSprite); if (glow) glow.visible=false;
      now=now*(want/now)**(first?1:glide(dt,3)); if (Math.abs(now/want-1)<.002) now=want; first=false;
      const up=Math.max(0,height(now)), over=Math.max(0,Math.log(now/TOUCH)/Math.log(10)), k=1-Math.exp(-over*.62), air=smooth(0,.35,up), deep=1.02*Math.max(0,k-.32)/.68, lean=LEAN+(1.5-LEAN)*smooth(0,.62,k);
      if (Math.abs(deep-sunk)>.004||(deep===0&&sunk!==0)) { sunk=deep; for (const [i,r] of near) soil.setY(i,base.getY(i)+dent(r,deep)); soil.needsUpdate=true; land.geometry.computeVertexNormals(); }
      const bob=air*(.05*Math.sin(t*1.5)+.025*Math.sin(t*2.7)), hip=Math.max(.36,LEG*Math.cos(lean)-.2); ship.position.set(air*.09*Math.sin(t*.6),up+hip+.05-deep*.93+bob,air*.07*Math.sin(t*.47)); ship.rotation.set(air*.03*Math.sin(t*.9),-.35+air*.08*Math.sin(t*.31),air*.035*Math.sin(t*.7)+.1*smooth(.4,1,k)); for (const l of legs) l.rotation.x=-lean+.1*air;
      // Hoe zwaarder, hoe langzamer en slapper de rotors; op het laatst hangen ze stil.
      const rate=1-smooth(.1,.75,k); spin+=Math.min(.05,Math.max(0,t-last))*17*rate; last=t; rotors[0].rotation.y=spin; rotors[1].rotation.y=1.25-spin; droop.value=.03-.09*rate*air+.95*smooth(.15,.8,k)*.42; haze.uniforms.k.value=rate; body.position.y=0;
      const w=1.5+.55*up; shade.scale.set(.75+.1*up,1,.65+.1*up); shade.material.opacity=.62/(1+.32*up); shade.position.y=.09-deep*.97; wing.scale.set(w,1,w*.85); wing.material.opacity=.42/(1+.35*up)*(1-.6*k); wing.position.y=.1; wing.visible=deep<.1;
      const blow=rate*(1-smooth(.5,2.7,up)); dust.forEach((m,i)=>{ const p=((t*.28+i*.381)%1+1)%1, a=i*2.4, r=.7+3.1*p; m.visible=blow>.01; m.position.set(Math.cos(a)*r,.12+.5*p*p,Math.sin(a)*r*.85); m.scale.set(.5+1.7*p,.3+.85*p,1); m.material.opacity=.34*blow*Math.sin(Math.PI*p); });
      const s=box([[-2.15,2.15,-.7,5.45,-1.2,1.7]]); fog.near=9+s*5; fog.far=9+s*62;
    },
  };
}
