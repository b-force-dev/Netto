/* Alles wat komt helpen: een veerboot, ronde vlotten en de lange pieren van Manhattan. Maten in meters, boeg naar -x, water op y=0. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { tau } from './kit.js';

// Dunne stangen zijn van veraf vijfkantig genoeg.
const POLE=new THREE.CylinderGeometry(1,1,1,5,1,true), UP=new THREE.Vector3(0,1,0), thin=mesh=>(g,c,a,b,r)=>{ const p=new THREE.Vector3(...a), d=new THREE.Vector3(...b).sub(p), m=mesh(g,POLE,c); m.position.copy(p).addScaledVector(d,.5); m.scale.set(r,d.length(),r); m.quaternion.setFromUnitVectors(UP,d.normalize()); return m; };
export const ferry=()=>bake((g,{ mesh,box,plate,ball,disc,ring })=>{ const rod=thin(mesh);
  const NAVY='#21466b', CREAM='#f3efe4', CORAL='#d9563a', GLASS='#22364a', RAIL='#e9edf0', STEEL='#9fb0bd';
  const top=[[-12.4,0],[-11.4,1.5],[-9.2,2.9],[-6.5,3.6],[11.6,3.7],[12.3,3.2],[12.3,-3.2],[11.6,-3.7],[-6.5,-3.6],[-9.2,-2.9],[-11.4,-1.5]];
  const deck=(c,y,h,k=1)=>{ const m=plate(g,c,top.map(([x,z])=>[x*k,z*k]),h,.05); m.rotation.x=Math.PI/2; m.position.y=y; return m; };
  shine(deck(NAVY,.55,1.7,.985),.4); shine(deck(CREAM,1.36,.12,1.0),.3); deck('#7f8e97',1.46,.10,.95); shine(deck(CORAL,.98,.16,.998),.3);
  // Hut met ruiten rondom, bovendek met reling en stuurhuis.
  shine(box(g,CREAM,2.7,2.75,0,17.4,2.5,6.3,.16),.35);
  for (const s of [-1,1]) for (let i=0; i<11; i++) shine(box(g,GLASS,-4.95+i*1.52,3.0,s*3.13,1.24,1.18,.09),.9);
  for (let i=0; i<4; i++) shine(box(g,GLASS,-6.02,3.0,-2.1+i*1.4,.09,1.18,1.12),.9); shine(box(g,GLASS,11.42,3.0,0,.09,1.2,3.6),.9);
  box(g,CORAL,2.7,1.85,0,17.45,.18,6.36); shine(box(g,'#dfe4e4',2.7,4.12,0,18.4,.22,7.0,.08),.2); box(g,'#8a98a0',2.9,4.245,0,17.8,.03,6.6);
  shine(box(g,CREAM,-4.0,5.25,0,3.2,2.1,3.9,.18),.35); for (const s of [-1,1]) for (const x of [-4.9,-3.4]) shine(box(g,GLASS,x,5.55,s*1.94,1.2,.95,.08),.9); for (const z of [-1.2,0,1.2]) shine(box(g,GLASS,-5.6,5.55,z,.08,.95,1.05),.9); shine(box(g,NAVY,-4.1,6.42,0,3.9,.16,4.4,.06),.3);
  rod(g,STEEL,[-3.6,6.5,0],[-3.6,8.6,0],.05); rod(g,STEEL,[-3.6,7.7,-.7],[-3.6,7.7,.7],.035); box(g,CREAM,-3.6,7.95,0,.18,.10,1.3); ball(g,'#f3efe4',-4.6,6.75,.8,.28); disc(g,'#ff6a4a',-3.6,8.66,0,.09,.14);
  for (const s of [-1,1]) { shine(box(g,CORAL,9.9,5.15,s*2.1,1.5,1.7,.85,.2),.3); box(g,'#22303d',9.9,6.03,s*2.1,1.1,.08,.55); }
  const rail=(pts,y,h)=>{
    for (const q of [.38,.7,1]) for (let i=1; i<pts.length; i++) rod(g,RAIL,[pts[i-1][0],y+h*q,pts[i-1][1]],[pts[i][0],y+h*q,pts[i][1]],q===1?.035:.02);
    for (let i=1; i<pts.length; i++) { const a=pts[i-1], b=pts[i], n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); for (let k=0; k<n; k++) { const x=a[0]+(b[0]-a[0])*k/n, z=a[1]+(b[1]-a[1])*k/n; rod(g,RAIL,[x,y,z],[x,y+h,z],.028); } }
  };
  rail([[-2.1,3.35],[11.7,3.35],[11.7,-3.35],[-2.1,-3.35]],4.23,1.05); rail([[-6.4,3.4],[-9.0,2.72],[-11.1,1.42],[-11.9,0],[-11.1,-1.42],[-9.0,-2.72],[-6.4,-3.4]],1.5,1.05);
  for (const s of [-1,1]) for (const x of [-1.2,5.4]) ring(g,'#ef6a34',x,4.78,s*3.43,.30,.075);
  for (const s of [-1,1]) for (let i=0; i<5; i++) shine(disc(g,'#28323c',-5+i*3.7,.72,s*3.78,.34,.2,.34,14),.2).rotation.x=Math.PI/2;
});
// Bovendek eerst, dan de boeg.
export const aboard=()=>{
  const out=[]; for (let i=0; i<17; i++) for (let j=0; j<8; j++) { const x=-1.6+i*.72+(j%2)*.3, z=-2.85+j*.81; if (x>8.8&&Math.abs(z)>1.4&&Math.abs(z)<2.8||x>11.2) continue; out.push([x,4.27,z]); }
  for (let i=0; i<6; i++) for (let j=0; j<7; j++) { const x=-10.6+i*.74, z=-2.6+j*.87; if (Math.abs(z)>(x+12.2)*.62-.35) continue; out.push([x,1.52,z]); } return out;
};

export const RAFT=2.75;
export const raft=()=>bake((g,{ disc,curve,box })=>{
  const loop=(r,y,w,c)=>curve(g,c,Array.from({ length:12 },(_,i)=>[Math.sin(i/12*tau)*r,y,Math.cos(i/12*tau)*r]),w,true);
  disc(g,'#df8518',0,.10,0,RAFT-.2,.10,RAFT-.2,32); loop(RAFT-.25,.16,.28,'#f0ae1c'); loop(RAFT-.27,.58,.24,'#f8c94c'); for (let i=0; i<12; i++) { const a=(i+.5)/12*tau; box(g,'#fff2c9',Math.sin(a)*(RAFT+.005),.56,Math.cos(a)*(RAFT+.005),.30,.10,.05).rotation.y=a; }
});
export const inRaft=()=>{ const out=[]; for (const [n,r] of [[13,1.92],[7,1.02]]) for (let i=0; i<n; i++) { const a=i/n*tau+.2; out.push([Math.sin(a)*r,.16,Math.cos(a)*r]); } out.push([0,.16,0]); return out; };

// Een pier op palen, vanaf de punt (z=0) naar de overkant (-z).
export const PIER={ w:17,l:470,y:2.35 };
export const pier=()=>bake((g,{ mesh,box })=>{ const rod=thin(mesh);
  const { w,l,y }=PIER; box(g,'#8d8479',0,y-.45,-l/2,w,.7,l,.04); box(g,'#d9e0e6',0,y-.045,-l/2,w-1.4,.09,l-1.4); for (const s of [-1,1]) box(g,'#6b5e52',s*(w/2-.2),y+.10,-l/2,.4,.35,l); box(g,'#6b5e52',0,y+.10,-.2,w,.35,.4);
  for (let i=0; i<40; i++) { const z=-.5-i*i*.29; if (z<-l) break; for (const x of i<6?[-8.2,-4.1,0,4.1,8.2]:[-8.2,8.2]) rod(g,i%2?'#5a4d43':'#665a4f',[x,-1,z],[x,y-.6,z],.27); }
  for (const x of [-7.6,7.6]) for (let i=0; i<9; i++) { const z=-1-i*7; box(g,'#2d3640',x,y+.35,z,.42,.6,.42); box(g,'#2d3640',x,y+.62,z,.62,.16,.5); }
});
