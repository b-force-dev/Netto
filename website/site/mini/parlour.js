/* Een zonnige huiskamer met een open raam, en het huis en de straat eromheen. Centimeters; vloer op y = 0, het nulpunt ligt waar de hond ligt.
   De kamer loopt van z = -215 (achterwand) tot het raam op z = 435; buiten ligt het maaiveld op y = GROUND. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';

export const GROUND=-14, WALL=435, HIGH=262, SILL=66, HEADER=218, HALF=80;
const WHITE='#f7f1e4', OAK='#b98350', mix=(a,b,k)=>a+(b-a)*k;
// Een plaat met gaten, dik van z0 tot z1.
const slab=(outline,holes,z0,z1)=>{ const s=new THREE.Shape(outline.map(p=>new THREE.Vector2(...p))); for (const [x0,y0,x1,y1] of holes) s.holes.push(new THREE.Path([[x0,y0],[x0,y1],[x1,y1],[x1,y0]].map(p=>new THREE.Vector2(...p)))); return new THREE.ExtrudeGeometry(s,{ depth:z1-z0,bevelEnabled:false }).translate(0,0,z0); };
const plane=(w,h)=>new THREE.PlaneGeometry(w,h);
const WIN=[-HALF,SILL,HALF,HEADER], LEFT=[-70,66,120,220]; // het raam links laat de zon binnen: [z0,y0,z1,y1]

export const floor=()=>plane(500,650).rotateX(-Math.PI/2).translate(0,0,110);
export const rug=()=>{ const g=new THREE.CylinderGeometry(118,120,1.6,72,1).translate(0,.8,-22); return g; };
export function walls() {
  const L=[[plane(500,HIGH).translate(0,HIGH/2,-215),'#e8c9a4'],[plane(650,HIGH).rotateY(-Math.PI/2).translate(250,HIGH/2,110),'#e8c9a4'],[plane(500,650).rotateX(Math.PI/2).translate(0,HIGH,110),'#fbf4e8']];
  L.push([slab([[-250,0],[250,0],[250,HIGH],[-250,HIGH]],[WIN],WALL-8,WALL),'#eed3b0'],[slab([[-435,0],[215,0],[215,HIGH],[-435,HIGH]],[[-LEFT[2],LEFT[1],-LEFT[0],LEFT[3]]],-14,0).rotateY(Math.PI/2).translate(-250,0,0),'#e8c9a4']);
  return join(L);
}
export function* furniture() {
  const L=[]; L.push([bake((g,{ box,rod,disc,ball,plate })=>{
    // Lambrisering, plinten, raamkozijn links.
    box(g,WHITE,0,44,-212,500,88,4); box(g,WHITE,0,90,-210.5,500,5,8); box(g,WHITE,0,7,-209,500,14,4); for (let i=0; i<12; i++) box(g,'#efe6d4',-229+i*41.6,48,-209.6,33,62,1.6); box(g,WHITE,247,44,110,4,88,650); box(g,WHITE,245.5,90,110,8,5,650); box(g,WHITE,-247,7,110,4,14,650);
    for (const [y,h] of [[64,6],[222,7]]) box(g,WHITE,-252,y,25,18,h,206); for (const z of [-73,25,123]) box(g,WHITE,-256,143,z,z===25?6:9,154,z===25?5:9); for (const y of [118,170]) box(g,WHITE,-256,y,25,4,3.2,190);
    // Bank.
    const sofa=new THREE.Group(); g.add(sofa); sofa.position.set(-52,0,-158); box(sofa,'#3f7f7a',0,28,0,212,26,86,9); box(sofa,'#3f7f7a',0,62,-34,212,66,24,11); for (const s of [-1,1]) { box(sofa,'#376f6b',s*106,38,2,26,54,90,11); box(sofa,'#4a8f89',s*47,47,6,90,18,72,8); box(sofa,'#4a8f89',s*47,72,-17,88,42,18,9); for (const z of [-34,34]) rod(sofa,OAK,[s*96,16,z],[s*99,0,z*1.05],3); }
    const pad=(x,c,a)=>{ const p=box(sofa,c,x,74,0,44,42,14,7); p.rotation.set(-.22,0,a); }; pad(-74,'#e9a23f',.12); pad(-40,'#f3e6d0',-.10); pad(76,'#d9593f',-.14);
    // Boekenkast met boeken, en een plant erop.
    const kast=new THREE.Group(); g.add(kast); kast.position.set(158,0,-190); box(kast,OAK,0,108,-14,132,216,3); for (const s of [-1,1]) box(kast,OAK,s*66,108,0,4,216,32); for (let i=0; i<6; i++) box(kast,OAK,0,3+i*42.4,0,130,4,32); const inks=['#c4503c','#3e6d8f','#e6b04a','#4d8a63','#f0e4cc','#7a4a78','#2f4656','#d98452']; for (let r=0; r<5; r++) { let x=-61; let i=r*20; while (x<56) { i++; if (rnd(i*7)<.10) { x+=9+8*rnd(i); continue; } const w=2.6+4.2*rnd(i*3), h=22+12*rnd(i*5); const b=box(kast,inks[Math.floor(8*rnd(i*11))],x+w/2,5+r*42.4+h/2,-1+2*rnd(i),w,h,21); if (rnd(i*13)<.08) b.rotation.z=.12; x+=w+.35; } }
    // Lijsten aan de wand: verf, geen tekst.
    for (const [x,y,w,h,a,b] of [[-104,176,62,46,'#7fb2c4','#e7c07a'],[-34,182,40,54,'#e07b58','#f3d9b0'],[22,172,48,36,'#5d8f74','#cfe0c0']]) { box(g,'#7d5636',x,y,-211,w+7,h+7,4); box(g,'#fdf8ec',x,y,-208.6,w,h,1.4); box(g,a,x,y+h*.10,-207.7,w*.78,h*.50,.8); box(g,b,x,y-h*.22,-207.6,w*.78,h*.24,.9); ball(g,b,x+w*.16,y+h*.14,-207.3,h*.10,h*.10,.8); }
    // Vloerlamp, bijzettafel met mok.
    rod(g,'#c69a4c',[-186,0,-172],[-186,150,-172],1.5); disc(g,'#c69a4c',-186,1.5,-172,17,3,16); disc(g,'#fbe9c4',-186,166,-172,27,36,18,28); disc(g,OAK,92,44,-150,26,4,26,28); for (let i=0; i<3; i++) { const a=i*2.1; rod(g,OAK,[92+Math.cos(a)*8,43,-150+Math.sin(a)*8],[92+Math.cos(a)*21,0,-150+Math.sin(a)*21],2); } shine(disc(g,'#e8edf0',88,51,-146,4.6,10,5,18),.5); box(g,'#c4503c',98,47.6,-154,20,3,15); box(g,'#3e6d8f',97,50.6,-154,18,3,14);
    // Speelgoed van de hond en de poef van de kat.
    shine(ball(g,'#d8e04a',62,3.8,20,3.6,3.6,3.6),.1); for (const s of [-1,1]) for (const q of [-1,1]) ball(g,'#f4ead6',-66+s*6.5,2.6,34+s*2.5+q*2,2.6,2.4,2.4); rod(g,'#f4ead6',[-72,2.6,31.5],[-60,2.6,36.5],1.6);
    disc(g,'#d9593f',56,17,196,25,30,27,40); disc(g,'#e57a5a',56,33.5,196,27,4,25.5,40); for (let i=0; i<20; i++) { const a=i/20*tau; rod(g,'#b9452f',[56+Math.cos(a)*25.4,3,196+Math.sin(a)*25.4],[56+Math.cos(a)*27.2,32,196+Math.sin(a)*27.2],.5); }
    disc(g,'#c96f4a',202,20,-120,17,40,22,24); disc(g,'#4a3226',202,38.6,-120,20,2,20,24);
  }),null]); yield;
  // Een grote vijgenplant bij het raam rechts achter.
  const leaf=(p,d,size)=>{ const pos=[], idx=[], D=V(...d).normalize(), S=V().crossVectors(D,V(0,1,0)).normalize(), U=V().crossVectors(S,D); for (let i=0; i<=5; i++) { const q=i/5, w=Math.sin(Math.PI*Math.min(1,q*.93+.05))**.8*size*.42, c=V(...p).addScaledVector(D,q*size).addScaledVector(V(0,1,0),-q*q*size*.34); for (const s of [-1,0,1]) { const v=c.clone().addScaledVector(S,s*w).addScaledVector(U,Math.abs(s)*w*.22); pos.push(v.x,v.y,v.z); } if (i) { const a=(i-1)*3; idx.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  for (let i=0; i<40; i++) { const a=i*2.4, h=46+i*3.6, r=5+3*rnd(i); L.push([leaf([202+Math.sin(a)*r,h,-120+Math.cos(a)*r],[Math.sin(a),.35+.4*rnd(i*3),Math.cos(a)],26+10*rnd(i*5)),['#4f8a4a','#3f7842','#65a056'][i%3],{ gloss:.12 }]); } for (const [x,z] of [[0,0],[6,3],[-5,4]]) L.push([wire([[202+x*.4,38,-120+z*.4],[202+x,110,-120+z],[202+x*2,180,-120+z*2]],1.4,5,8),'#7d5a3a']);
  return join(L);
}
// Buitenkant van het eigen huis: gevel met open raam, dak, bloembak en heg.
export const facade=()=>join([[slab([[-390,GROUND-20],[390,GROUND-20],[390,330],[0,640],[-390,330]],[WIN,[-318,SILL,-178,HEADER],[-58,392,58,512],[186,GROUND+6,292,216]],WALL,WALL+22),'#ffffff'],[plane(700,360).rotateY(Math.PI/2).translate(390,150,WALL-350),'#ffffff'],[plane(700,360).rotateY(-Math.PI/2).translate(-390,150,WALL-350),'#ffffff']]);
export function* outside() {
  const L=[]; L.push([bake((g,{ box,rod,disc,ball })=>{
    const F=WALL+22, frame=(x0,y0,x1,y1,glass)=>{ const w=x1-x0, h=y1-y0, x=(x0+x1)/2, y=(y0+y1)/2; for (const s of [-1,1]) { box(g,WHITE,x+s*(w/2-3),y,F-4,6,h,12); box(g,WHITE,x,y+s*(h/2-3),F-4,w,6,12); } box(g,'#e9dfcc',x,y0-4,F+3,w+18,8,20); box(g,'#d8c3a2',x,y1+8,F+.5,w+22,16,3); if (glass) { shine(box(g,'#5f7f92',x,y,F-14,w,h,2),.95); box(g,WHITE,x,y,F-10,5,h,6); box(g,WHITE,x,y+h*.16,F-10,w,4,6); box(g,'#f3e2c6',x-w*.36,y,F-16.5,w*.22,h,1.5); box(g,'#f3e2c6',x+w*.36,y,F-16.5,w*.22,h,1.5); } };
    frame(-HALF,SILL,HALF,HEADER); frame(-318,SILL,-178,HEADER,true); frame(-58,392,58,512,true);
    for (const s of [-1,1]) { const k=new THREE.Group(); g.add(k); k.position.set(s*(HALF-4),(SILL+HEADER)/2,F+2); k.rotation.y=s>0?-1.22:-1.92; const W=70, H=HEADER-SILL-14; for (const q of [0,1]) box(k,WHITE,q*W+(q?-3:3),0,0,6,H,5); for (const q of [-1,0,1]) box(k,WHITE,W/2,q*(H/2-3),0,W,q?6:3.4,5); shine(box(k,'#a9c8d6',W/2,0,0,W-8,H-8,1),.9); }
    // Deur, stoep, lamp, huisgevelbak.
    box(g,'#2f6b63',239,97,F-8,100,214,6); for (const y of [50,150]) for (const s of [-1,1]) box(g,'#3b8177',239+s*24,y,F-4,36,74,3); shine(ball(g,'#e0b04a',200,100,F+1,4,4,4),.7); box(g,WHITE,239,214,F-2,112,10,14); for (const s of [-1,1]) box(g,WHITE,239+s*53,100,F-2,8,228,14); box(g,'#b8aea2',239,GROUND+5,F+30,140,14,62); box(g,'#c6bcae',239,GROUND+2,F+68,170,8,30); box(g,'#3f8a7e',239,240,F+26,150,6,60); shine(ball(g,'#ffdf9a',172,176,F+10,7,9,7),.2);
    box(g,'#a9653c',0,47,F+24,150,20,20); box(g,'#4a3428',0,56.6,F+24,144,2,16); 
    // Dak met schoorsteen.
    for (const s of [-1,1]) { const r=box(g,'#a5482f',s*208,494,WALL-330,520,14,760); r.rotation.z=-s*Math.atan2(310,390); box(g,WHITE,s*206,484,F+26,516,16,5).rotation.z=-s*Math.atan2(310,390); } box(g,'#9a5a44',210,600,120,62,170,62); box(g,'#c9bba8',210,688,120,72,10,72);
    // Heg, tuinhek en brievenbus.
    for (const s of [-1,1]) { for (let i=0; i<5; i++) box(g,['#55893f','#4c7d39'][i%2],s*(150+i*62),GROUND+32,905,64,66,44,14); for (let i=0; i<4; i++) box(g,'#4c7d39',s*430,GROUND+32,520+i*100,44,66,104,14); box(g,WHITE,s*100,GROUND+42,905,12,86,12); } shine(box(g,'#d8433a',128,GROUND+98,935,30,24,42,8),.4); rod(g,'#6b4a34',[128,GROUND,935],[128,GROUND+90,935],3.4);
  }),null]); yield; for (let i=0; i<30; i++) { const x=-70+i*4.8, F=WALL+22; for (let j=0; j<4; j++) L.push([orb(x+5*(rnd(i*7+j)-.5),58+7*rnd(i*3+j*5),F+24+15*(rnd(i*5+j*3)-.5),3.6,.7,2.8,[.9*(rnd(i+j*9)-.3),i*2.1+j*1.7,.9*(rnd(i*9+j)-.5)],7),['#5d9a4c','#4c8542','#6fae58'][(i+j)%3],{ gloss:.15 }]); if (i%3===2) continue; const c=['#e2433c','#f2705e','#e2433c','#f7b9ae'][i%4], y=68+5*rnd(i*7), z=F+25+10*(rnd(i*9)-.5); L.push([wire([[x,58,z],[x+.4,63,z],[x,y,z]],.25,3,4),'#6a9a4c']); for (let j=0; j<9; j++) { const a=j*2.4, q=.4+.6*rnd(i*11+j); L.push([orb(x+Math.sin(a)*2.5*q,y+1.6*(1-q)+.5*Math.cos(a*3),z+Math.cos(a)*2.5*q,1.25,.75,1.15,[Math.cos(a)*.7*q,a,-Math.sin(a)*.7*q],6),c]); } } return join(L);
}
export const curtain=()=>{ const g=new THREE.PlaneGeometry(1,1,18,12).translate(.5,-.5,0); return g; };
// Buurhuis: doos met puntdak, ramen en stenen komen uit de shader. aGloss: 0 = muur, 1 = dak.
export function house() {
  const pos=[], nor=[], roof=[], idx=[], quad=(a,b,c,d,n,k)=>{ const o=pos.length/3; for (const p of [a,b,c,d]) { pos.push(...p); nor.push(...n); roof.push(k); } idx.push(o,o+1,o+2,o,o+2,o+3); }, W=380, D=330, H=330, T=620, E=26, q=Math.hypot(W,T-H), nx=(T-H)/q, ny=W/q;
  quad([-W,-20,D],[W,-20,D],[W,H,D],[-W,H,D],[0,0,1],0); quad([-W,H,D],[W,H,D],[0,T,D],[0,T,D],[0,0,1],0); quad([W,-20,-D],[-W,-20,-D],[-W,H,-D],[W,H,-D],[0,0,-1],0); quad([W,H,-D],[-W,H,-D],[0,T,-D],[0,T,-D],[0,0,-1],0); quad([W,-20,D],[W,-20,-D],[W,H,-D],[W,H,D],[1,0,0],0); quad([-W,-20,-D],[-W,-20,D],[-W,H,D],[-W,H,-D],[-1,0,0],0);
  for (const s of [-1,1]) { const e=[s*(W+36),H-28], z=D+E; const A=[e[0],e[1],z], B=[e[0],e[1],-z], C=[0,T+8,-z], F=[0,T+8,z]; s>0?quad(A,B,C,F,[nx,ny,0],1):quad(B,A,F,C,[-nx,ny,0],1); }
  quad([140,470,60],[200,470,60],[200,690,60],[140,690,60],[0,0,1],2); quad([200,470,60],[200,470,0],[200,690,0],[200,690,60],[1,0,0],2); quad([140,470,0],[140,470,60],[140,690,60],[140,690,0],[-1,0,0],2); quad([140,690,60],[200,690,60],[200,690,0],[140,690,0],[0,1,0],2);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(roof,1)); g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(pos.length).fill(1),3)); g.setIndex(idx); return g;
}
export function tree() {
  const L=[[new THREE.CylinderGeometry(9,17,240,6,1,true).translate(0,120,0),'#7a5a44']]; for (const [x,y,z,r,c] of [[0,330,0,132,'#6ea14c'],[70,280,40,92,'#5f9244'],[-78,290,-20,96,'#629546'],[10,280,-80,88,'#548640'],[-6,425,6,86,'#83b45a']]) { const g=new THREE.IcosahedronGeometry(1,1), p=g.attributes.position; for (let i=0; i<p.count; i++) { const k=r*(.82+.40*noise(p.getX(i)*2.4+x,p.getY(i)*2.4+y,p.getZ(i)*2.4)); p.setXYZ(i,x+p.getX(i)*k,y+p.getY(i)*k*.86,z+p.getZ(i)*k); } g.computeVertexNormals(); const N=g.attributes.normal, v=V(); for (let i=0; i<p.count; i++) { v.set(p.getX(i),(p.getY(i)-300)*1.1,p.getZ(i)).normalize().multiplyScalar(.8).add(V((p.getX(i)-x)/r,(p.getY(i)-y)/r,(p.getZ(i)-z)/r)).normalize(); N.setXYZ(i,v.x,v.y,v.z); } L.push([g,c]); } return join(L);
}
