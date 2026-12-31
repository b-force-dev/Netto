// Een vierdeurs auto uit het midden van de jaren dertig, zonder merk. In meters, neus naar +z, wielen op y = 0.
import * as THREE from 'three';
import { Clay, join } from '../clay.js';
import { bake, shine } from '../craft.js';
import { tau } from './kit.js';

const LACK=20, PAINT='#24535a', BLACK='#17191d', CHROME='#d4d6d8', CREAM='#efe2c4';
export function sedan() {
  const c=new Clay(PAINT,.09); c.bin=.14;
  // Koets, motorkap en een schuin vlak naar achteren.
  c.slab([0,.86,-.72],[1.38,.62,2.1],.16).slab([0,1.36,-.66],[1.26,.62,1.55],.24,{ k:.12 }).ball([0,.95,-1.62],[.6,.5,.42],{ k:.2 }).slab([0,.88,.86],[.72,.5,1.3],.19,{ k:.1 }).slab([0,.58,-.25],[.95,.24,2.9],.06,{ k:.06 });
  // Spatborden: lange bogen over de wielen, met een treeplank ertussen.
  const arch=(z,r,a,b,w0,w1)=>{ let last=null; for (let i=0;i<=9;i++) { const k=i/9, t=a+(b-a)*k, p=[.735,.36+Math.sin(t)*r,z+Math.cos(t)*r]; if (last) c.limb(last,p,w0+(w1-w0)*(i-1)/9,w0+(w1-w0)*k,{ both:true,k:.055,c:PAINT }); last=p; } };
  arch(1.28,.46,-.1,2.7,.085,.12); arch(-1.32,.47,.35,3.35,.12,.085); c.limb([.76,.55,.83],[.79,.35,.42],.115,.055,{ both:true,k:.05 }).slab([.8,.31,-.22],[.27,.05,1.5],.02,{ both:true,c:BLACK,k:.015,edge:.004 });
  for (const z of [1.28,-1.32]) c.add((x,y,Z)=>Math.max(Math.hypot(y-.36,Z-z)-.385,Math.abs(Math.abs(x)-.78)-.19),[0,.36,z,1.05],{ cut:true,k:.02 });
  const L=[[c.build({ cell:.041,box:[-1.0,.2,-2.2,1.0,1.8,1.95],shade:.55 }),null,{ gloss:LACK }]];
  L.push([bake((g,{ box,disc,ball,rod,ring,plate,lathe,mesh })=>{
    const s=(m,k=.8)=>shine(m,k), glass='#1e2a33';
    // Ruiten, iets op de koets.
    const w=(pts,x,rot)=>{ for (const q of [-1,1]) { const m=s(plate(g,glass,pts,.03,.012),2); m.rotation.y=q*Math.PI/2; m.position.set(q*x,0,0); if (q<0) m.scale.x=-1; } };
    w([[.02,1.2],[-.1,1.53],[.52,1.56],[.56,1.2]],.632); w([[.64,1.2],[.62,1.56],[1.05,1.55],[1.22,1.2]],.632);
    for (const q of [-1,1]) { const m=s(box(g,glass,q*.27,1.38,.135,.46,.3,.03,.03),2); m.rotation.x=-.2; } s(box(g,glass,0,1.4,-1.43,.62,.2,.03,.03),2).rotation.x=.12;
    s(box(g,CHROME,0,.86,1.51,.5,.62,.08,.07)); for (let i=0;i<9;i++) s(box(g,i%2?'#e8eaec':'#3a3d42',(i-4)*.048,.86,1.557,.024,.52,.02),.9); s(ball(g,CHROME,0,1.2,1.5,.05,.05,.09),1);
    for (const q of [-1,1]) { const h=s(lathe(g,PAINT,[[0,-.2],[.05,-.17],[.1,-.05],[.125,.04],[.125,.06]],28),.9); h.rotation.x=Math.PI/2; h.position.set(q*.45,.93,1.42); s(ring(g,CHROME,q*.45,.93,1.485,.123,.013),1); const f=s(ball(g,'#fff1cc',q*.45,.93,1.47,.115,.115,.04),1); f.scale.z=.035; rod(g,CHROME,[q*.43,.72,1.4],[q*.45,.84,1.4],.022); }
    s(box(g,CHROME,0,.46,1.92,1.55,.085,.04,.02),.9); s(box(g,CHROME,0,.46,-2.12,1.5,.085,.04,.02),.9); for (const q of [-1,1]) for (const z of [[1.92,1.6],[-2.12,-1.8]]) rod(g,BLACK,[q*.36,.46,z[0]],[q*.36,.46,z[1]],.025);
    box(g,'#e6d9b0',0,.36,1.945,.34,.12,.015,.005); // lege kentekenplaat
    for (const q of [-1,1]) { s(box(g,CHROME,q*.7,1.1,-.3,.03,.025,.13,.01)); s(box(g,CHROME,q*.7,1.1,-1.02,.03,.025,.13,.01)); box(g,'#1b3f45',q*.694,.86,-.42,.006,.72,.008); s(box(g,CREAM,q*.697,1.13,-.6,.008,.012,1.7),.4); for (let i=0;i<7;i++) box(g,'#173439',q*.364,.9,.55+i*.1,.012,.28,.02).rotation.x=-.2; }
    for (const z of [1.28,-1.32]) for (const q of [-1,1]) {
      const t=mesh(g,new THREE.TorusGeometry(.275,.082,14,40),BLACK,q*.74,.357,z); t.rotation.y=Math.PI/2; const white=mesh(g,new THREE.TorusGeometry(.262,.045,8,40),CREAM,q*.79,.357,z); white.rotation.y=Math.PI/2; white.scale.z=.6;
      s(disc(g,'#c9a45a',q*.77,.357,z,.215,.05,.215,30),.4).rotation.z=Math.PI/2; const cap=s(ball(g,CHROME,q*.8,.357,z,.085,.085,.085),1); cap.scale.x=.045; for (let i=0;i<10;i++) { const a=i/10*tau; rod(g,'#8d6c34',[q*.8,.357+Math.sin(a)*.08,z+Math.cos(a)*.08],[q*.797,.357+Math.sin(a)*.205,z+Math.cos(a)*.205],.012); }
    }
    const spare=mesh(g,new THREE.TorusGeometry(.26,.075,12,32),BLACK,0,.85,-2.1); spare.rotation.x=-.12;
  })]);
  return join(L);
}
