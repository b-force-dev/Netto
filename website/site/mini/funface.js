/* Een geschilderd zonnemasker aan een kermiskraam op een pier. Centimeters; het masker heeft zijn midden op nul en kijkt naar +z,
   de kraam en de pier staan met hun vloer op y = 0. Het masker is met opzet van geen enkele bekende maat. */
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';

export const FACE=170, COUNTER=104, LIP=-9.4; // hoogte van het masker en van de toonbank; LIP: mond onder het midden van het masker
const GOLD='#f2b43e', AMBER='#e0862c', RED='#d8433f', CREAM='#fbeccb', NAVY='#1f2f78', TEAL='#2f9a94', BROWN='#6d2f1c', mix=(a,b,k)=>a+(b-a)*k;

/* ---------- masker ---------- */
function ray(a,wavy) { // een straal met een nok, als uit hout gesneden
  const pos=[], idx=[], N=wavy?14:5, long=wavy?15.5:12.5; for (const side of [-1,1]) for (let i=0; i<=N; i++) { const t=i/N, r=20.7+t*long, w=(wavy?3.5:4.3)*(1-t)**(wavy?.75:1)+.10, o=wavy?1.9*Math.sin(t*6.4)*t**.4:0, put=(x,z)=>pos.push(Math.sin(a)*r+Math.cos(a)*x,Math.cos(a)*r-Math.sin(a)*x,z); put(o,2.6*(1-t*.75)-3.2); put(o+side*w,-4.4); if (i) { const p=pos.length/3-4; side>0?idx.push(p,p+2,p+1,p+1,p+2,p+3):idx.push(p,p+1,p+2,p+1,p+3,p+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function* mask() {
  const h=new Clay(GOLD,2.4); h.ball([0,0,-4.5],[21,21.5,9]).ball([12.2,-2.2,.9],[5.6,5.4,4.9],{ both:true }).ball([0,.4,4.8],[2.9,4.0,3.4],{ k:1.8 }).ball([0,-1.4,6.6],[3.0,2.6,2.7],{ k:1.2 }).ball([2.5,-2.0,5.2],[1.7,1.5,1.9],{ both:true,k:1 }).ball([0,-19.0,.4],[5.6,2.7,3.4],{ k:2 }).limb([3.4,10.6,3.6],[12.4,10.4,.8],1.5,1.0,{ both:true,k:2 }).ball([7.2,4.7,6.6],[5.0,4.6,4.6],{ both:true,cut:true,k:1.0 });
  h.paint([12.4,-2.2,5],[4.4,4.0,4],'#ec6f4e',{ both:true,soft:.8,power:.85 }).paint([0,14.5,3.5],[5.5,3.8,5],'#ffd672',{ soft:.8,power:.7 }).paint([7.2,4.7,2.5],[6.3,6.0,4.5],AMBER,{ both:true,soft:.5,power:.75 });
  const L=[[yield* h.sculpt({ cell:.72,box:[-22.5,-23,-8,22.5,23,11],shade:.62 }),null,{ gloss:.45 }]]; yield;
  for (let i=0; i<24; i++) L.push([ray(i/24*tau,i%2===0),[AMBER,GOLD][i%2],{ gloss:.5 }]); L.push([new THREE.TorusGeometry(20.6,1.5,8,64).translate(0,0,-2.2),'#c9652a',{ gloss:.5 }]); for (let i=0; i<36; i++) { const a=(i+.5)/36*tau; L.push([orb(Math.sin(a)*20.6,Math.cos(a)*20.6,-.6,.62,.62,.62,undefined,6),'#ffe9a8',{ gloss:.7 }]); }
  for (const k of [-1,1]) { L.push([wire([[k*3.3,12.3,5.2],[k*6.2,14.0,4.5],[k*9.9,13.4,3.2],[k*13.0,10.8,1.7]],.72,8,18),BROWN,{ gloss:.3 }],[orb(k*3.3,12.3,5.2,.74,.74,.74,undefined,10),BROWN,{ gloss:.3 }],[orb(k*13.0,10.8,1.7,.74,.74,.74,undefined,10),BROWN,{ gloss:.3 }]); for (let i=0; i<3; i++) { const a=.62+i*.36; L.push([wire([[k*(7.2+Math.sin(a)*4.3),4.7+Math.cos(a)*4.3,3.6],[k*(7.2+Math.sin(a)*5.6),4.7+Math.cos(a)*5.3,4.2],[k*(7.2+Math.sin(a)*6.6),4.7+Math.cos(a)*6.6,3.6]],.26,5,7),BROWN]); } } // wenkbrauwen en wimpers
  return join(L);
}
// Oogbol met iris, kijkt naar +z.
export function eye() { const g=new THREE.SphereGeometry(3.75,36,26).rotateX(Math.PI/2), p=g.attributes.position, c=[], q=new THREE.Color(), list=[[.36,'#17101c'],[.40,'#1d3f55'],[.62,'#2fa39c'],[.68,'#164a5c'],[9,'#fffaf0']]; for (let i=0; i<p.count; i++) { const a=Math.acos(Math.min(1,p.getZ(i)/3.75)); q.set(list.find(e=>a<e[0])[1]); c.push(q.r,q.g,q.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(p.count).fill(1),1)); return g; }
export const lid=()=>join([[new THREE.SphereGeometry(4.02,28,10,0,tau,0,Math.PI/2),AMBER,{ gloss:.4 }],[new THREE.TorusGeometry(4.02,.20,6,36).rotateX(Math.PI/2),BROWN]]);
export const glint=()=>join([[orb(-1.25,1.45,3.35,.62,.62,.3,undefined,10),[1.6,1.6,1.6]],[orb(1.1,-1.0,3.55,.28,.28,.2,undefined,8),[1.3,1.3,1.3]]]);

/* ---------- kraam ---------- */
const ARCH=[]; for (let i=0; i<=24; i++) { const a=(i/24-.5)*Math.PI; ARCH.push([Math.sin(a)*86,200+Math.cos(a)*74]); }
export const EDGE=[[-86,112],[-86,156],...ARCH,[86,156],[86,112]];
function twist(x,y0,y1,z,r) { const L=[], n=16, H=26; for (let k=0; k<2; k++) { const pos=[], nor=[], idx=[]; for (let j=0; j<n; j++) if ((j>>2)%2===k) for (let i=0; i<=H; i++) for (const e of [0,1]) { const a=(j+e)/n*tau+i/H*tau*1.6; pos.push(x+Math.sin(a)*r,mix(y0,y1,i/H),z+Math.cos(a)*r); nor.push(Math.sin(a),0,Math.cos(a)); if (i&&e) { const p=pos.length/3-4; idx.push(p,p+1,p+2,p+1,p+3,p+2); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx); L.push([g,[RED,CREAM][k],{ gloss:.5 }]); } return L; }
export function* booth() {
  const L=[], shape=new THREE.Shape([[-88,100],[-88,200],...ARCH.map(([x,y])=>[x*1.023,200+(y-200)*1.03]),[88,200],[88,100]].map(p=>new THREE.Vector2(...p))); L.push([new THREE.ExtrudeGeometry(shape,{ depth:7,bevelEnabled:false,curveSegments:4 }).translate(0,0,-13),NAVY,{ gloss:.25 }],[wire([[-88,104],...EDGE.slice(1,-1).map(([x,y])=>[x*1.023,200+(y-200)*1.03]),[88,104]].map(([x,y])=>[x,y,-6]),2.7,8,90),GOLD,{ gloss:.6 }]);
  // Gouden sterren op nachtblauw.
  const star=(x,y,r,t)=>{ const s=new THREE.Shape(); for (let i=0; i<10; i++) { const a=t+i/10*tau, q=i%2?r*.44:r; s[i?'lineTo':'moveTo'](x+Math.sin(a)*q,y+Math.cos(a)*q); } return new THREE.ShapeGeometry(s).translate(0,0,-5.7); }; for (let i=0; i<46; i++) { const a=i*2.4, r=43+Math.sqrt(i/46)*52, x=Math.sin(a)*r, y=FACE+Math.cos(a)*r*1.02; if (Math.abs(x)>78||y<112||y>200&&Math.hypot(x/80,(y-200)/68)>1) continue; L.push([star(x,y,1.3+2.2*rnd(i*3),rnd(i)*3),i%3?'#f0c665':'#fff0c4',{ gloss:.4 }]); } yield;
  for (const s of [-1,1]) L.push(...twist(s*98,8,214,-8,7)); yield;
  L.push([bake((g,{ box,rod,disc,ball })=>{
    for (const s of [-1,1]) { shine(ball(g,GOLD,s*98,224,-8,9.5,9.5,9.5),.7); disc(g,GOLD,s*98,213,-8,9.5,4,8,20); disc(g,GOLD,s*98,5,-8,9.5,10,8.5,20); }
    shine(box(g,'#c98a4a',0,COUNTER-3,18,214,6,56,1.6),.45); box(g,GOLD,0,COUNTER-8.5,42.5,212,4,3); for (let i=0; i<17; i++) box(g,[RED,CREAM][i%2],(i-8)*12.4,47,38,12.4,92,4); box(g,NAVY,0,5,40,214,10,7,1); for (const s of [-1,1]) for (let i=0; i<4; i++) box(g,[CREAM,RED][i%2],s*104.5,47,31-i*12.4,4,92,12.4);
    // Doek opzij en achter, dak als een tentje.
    for (let i=0; i<14; i++) for (const s of [-1,1]) box(g,[RED,CREAM][i%2],s*90,116,-20-i*13.4,3,232,13.4); for (let i=0; i<14; i++) box(g,[RED,CREAM][i%2],-83.5+i*12.9,116,-203,12.9,232,3); box(g,'#2a2350',0,116,-16,176,230,2);
    rod(g,GOLD,[0,372,-126],[0,420,-126],1.6); shine(ball(g,GOLD,0,376,-126,6.5,6.5,6.5),.7);
  }),null]); yield;
  { const N=24, P=k=>{ const a=k/N*tau; return [Math.sin(a),Math.cos(a)]; }; for (let c=0; c<2; c++) { const pos=[], idx=[]; for (let k=0; k<N; k++) if (k%2===c) { for (let i=0; i<=8; i++) { const t=i/8, r=mix(4,128,t**1.35), y=mix(374,236,t**.82); for (const e of [0,1]) { const [x,z]=P(k+e); pos.push(x*r,y,z*r*.80-126); } if (i) { const p=pos.length/3-4; idx.push(p,p+2,p+1,p+1,p+2,p+3); } } const o=pos.length/3, [x0,z0]=P(k), [x1,z1]=P(k+1); for (let i=0; i<=6; i++) { const t=i/6, x=mix(x0,x1,t)*128, z=mix(z0,z1,t)*128*.80-126; pos.push(x,236,z,x*1.01,236-6-13*Math.sin(t*Math.PI),z+(z+126)*.01); if (i) { const p=o+i*2-2; idx.push(p,p+1,p+2,p+1,p+3,p+2); } } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g,[CREAM,RED][c]]); } }
  { const pos=[], idx=[]; for (let i=0; i<=8; i++) { const t=i/8; for (const s of [-1,1]) pos.push(2+t*46,407+s*9*(1-t)-t*5+2.4*Math.sin(t*6),-126+4*Math.sin(t*5)); if (i) { const p=i*2; idx.push(p-2,p-1,p,p-1,p+1,p); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); L.push([g,TEAL]); }
  return join(L);
}
/* Lampjes: kring om het masker en langs de boog. */
export function bulbs() { const L=[]; for (let i=0; i<30; i++) { const a=(i+.5)/30*tau; L.push([Math.sin(a)*39.5,FACE+Math.cos(a)*39.5,-3.6,1.55]); } const E=EDGE.map(([x,y])=>V(x*.945,200+(y-200)*.94,-3.4)); let s=0; for (let i=1; i<E.length; i++) { const d=E[i].distanceTo(E[i-1]); while (s<d) { const p=E[i-1].clone().lerp(E[i],s/d); L.push([p.x,p.y,p.z,1.75]); s+=11.6; } s-=d; } return L; }

/* ---------- pier ---------- : balken, palen in het water en een leuning met touw */
export const PIER=430, BACK=-760, FRONT=2600;
export function pier() {
  return bake((g,{ box,rod,disc })=>{ for (const s of [-1,1]) { box(g,'#6a4a3c',s*(PIER-6),-16,(BACK+FRONT)/2,14,30,FRONT-BACK); for (let z=BACK+20; z<FRONT; z+=230) { disc(g,'#5b4036',s*(PIER-12),-60,z,13,330,11,10); disc(g,'#74513f',s*(PIER-14),52,z,7,104,6,10); disc(g,'#e8d6b4',s*(PIER-14),106,z,8.5,6,7,10); if (z+230<FRONT) for (const y of [92,54]) { let p=[s*(PIER-14),y,z]; for (let i=1; i<=6; i++) { const t=i/6, q=[s*(PIER-14),y-15*4*t*(1-t),z+230*t]; rod(g,'#d9c39c',p,q,1.9); p=q; } } } } box(g,'#6a4a3c',0,-16,BACK+6,PIER*2,30,14); });
}
