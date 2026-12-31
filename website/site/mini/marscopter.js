// De kleine helikopter die op Mars vloog: romp in folie, vier dunne poten en twee rotors boven elkaar. Het landschap staat in bluesunset.js.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

// 1 eenheid is ongeveer 30 cm.
export const LEG=1.62;

export const hull=()=>bake((g,{ box,ball,rod,disc,ring,curve,group })=>{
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
export const leg=()=>bake((g,{ rod,ball,disc })=>{ shine(rod(g,'#2f2d38',[0,0,0],[0,-LEG,0],.024),.5); for (const y of [-.12,-.78,-1.42]) shine(disc(g,'#dcb45e',0,y,0,.032,.07,.032,12),.8); shine(ball(g,'#dcb45e',0,-LEG,0,.045),.6); });
// Een rotorblad met een brede voet en een spitse punt, iets getordeerd.
export function blade() {
  const pos=[], idx=[], N=16, M=8, P=[[0,.05],[.1,.07],[.2,.15],[.34,.185],[.55,.15],[.8,.105],[.96,.07],[1,.025]], w=u=>{ let i=1; while (i<P.length-1&&P[i][0]<u) i++; const [a,p]=P[i-1],[b,q]=P[i]; return p+(q-p)*(u-a)/(b-a); };
  for (let i=0;i<=N;i++) { const u=i/N, x=.08+1.95*u, c=w(u), tw=.5*(1-u)+.12; for (let j=0;j<M;j++) { const a=j/M*tau, z=Math.cos(a)*c, y=Math.sin(a)*(.022-.012*u)+.018*(1-(z/c)**2); pos.push(x,y*Math.cos(tw)-z*Math.sin(tw)*.6,z*Math.cos(tw)); if (i<N) { const p=i*M+j, q=i*M+(j+1)%M; idx.push(p,p+M,q,q,p+M,q+M); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
