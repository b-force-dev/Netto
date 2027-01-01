// De dolfijn van Cuvier en het onderzoeksbootje uit het duikbeeld (zie plunge.js).
import * as THREE from 'three';
import { Clay, join, orb, wire, noise } from '../clay.js';
import { bake, loft } from '../craft.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';

const BACK='#a3806a', PALE='#fbe9cf', BELLY='#c9ab92', DARK='#4d4148';

/* Zes meter wordt 6 eenheden: neus naar +z, rug naar +y. Klein stompe snavel, lichte kop, kleine rugvin ver naar achteren. */
export function* whale() {
  const c=new Clay(BACK,.25), S=[]; let eye;
  // Middellijn met halve hoogte en breedte: sigaarvormig, het dikst net voor het midden.
  const line=[[2.62,-.05,.2,.2],[2.35,0,.36,.33],[2.0,.03,.49,.45],[1.5,.03,.6,.56],[.9,.01,.7,.66],[.2,0,.74,.7],[-.5,.01,.68,.63],[-1.15,.03,.55,.48],[-1.75,.06,.4,.32],[-2.25,.09,.27,.19],[-2.65,.11,.17,.105],[-2.95,.12,.115,.07]];
  line.forEach(([z,y,h,w],i)=>{ const l=i&&i<line.length-1?(line[i-1][0]-line[i+1][0])*.5:.3; c.ball([0,y,z],[w,h,Math.max(l*1.25,h*.9)],{k:.3}); });
  // Voorhoofd loopt vloeiend af naar een korte snavel; de onderkaak steekt iets uit.
  c.ball([0,.17,2.3],[.27,.25,.36],{k:.2}).limb([0,-.1,2.6],[0,-.17,2.98],.165,.075,{k:.16}).limb([0,-.2,2.4],[0,-.235,3.05],.15,.055,{k:.08});
  const pale=(p,r,o)=>c.paint(p,r,PALE,o);
  pale([0,.12,2.5],[.7,.62,.95],{soft:.45,power:.95}); pale([0,.45,1.35],[.34,.42,.95],{soft:.7,power:.7});
  c.paint([0,-.75,.2],[.85,.5,2.6],BELLY,{soft:.6,power:.6}).paint([0,.1,-2.6],[.5,.6,.9],DARK,{soft:.8,power:.5}).paint([.27,.07,2.22],[.1,.11,.14],DARK,{both:true,soft:.8,power:.75});
  c.rough((x,y,z)=>(noise(x*2.2,y*2.2,z*1.4)-.5)*.018);
  const color=c.colorAt.bind(c);
  c.colorAt=(x,y,z,out)=>{ color(x,y,z,out); const m=.88+.24*noise(x*3+2,y*3,z*2); out[0]*=m; out[1]*=m; out[2]*=m; };
  S.push([yield* c.sculpt({cell:.075,box:[-.95,-1.0,-3.3,.95,1.0,3.25],shade:.45})]);
  yield;
  // Lange bleke krassen van andere dolfijnen en ovale littekens van koekjeshaaien.
  const onSkin=(z,a,lift=.004,mid=0)=>{ let r=1; const dx=Math.sin(a), dy=Math.cos(a); for (let i=0; i<24; i++) { const d=c.distance(dx*r,mid+dy*r,z); r-=d*.9; if (Math.abs(d)<.002) break; } return [dx*(r+lift),mid+dy*(r+lift),z]; };
  const mark='#d9c9b6';
  for (const [z,a,l,t,r] of [[1.0,.75,.95,.35,.009],[.72,1.05,.8,-.3,.007],[.2,.6,1.1,.22,.008],[-.35,1.15,.8,.32,.007],[-.9,.8,.7,-.28,.006],[.5,1.45,.7,.18,.006],[1.45,1.2,.6,-.42,.007]]) for (const s of [-1,1]) { yield;
    S.push([wire(Array.from({length:7},(_,i)=>{ const k=i/6-.5; return onSkin(z*(s>0?1:.9)+k*l,s*(a+k*t+.05*Math.sin(k*5)),.0); }),r,5,16),mark]); } yield;
  for (let i=0; i<16; i++) { const p=onSkin(1.3-rnd(i)*3.1,(i%2?1:-1)*(.5+1.5*rnd(i+4))), o=.022+.018*rnd(i+9); S.push([orb(p[0]*.968,p[1]*.968,p[2],o,o,o*1.5,[0,0,0],9),mark]); }
  for (const s of [-1,1]) {
    const e=onSkin(2.24,s*1.38);
    S.push([orb(e[0]*.95,e[1],e[2],.05,.088,.09,[0,0,0],18),'#fff8ec',{gloss:1}],[orb(e[0]*1.03,e[1]-.008,e[2]+.018,.04,.056,.058,[0,0,0],16),'#17121a',{gloss:1}],[orb(e[0]*1.125,e[1]+.02,e[2]+.03,.008,.016,.016,[0,0,0],8),[4,4,4],{gloss:1}]);
    if (s>0) eye=[e[0]*.95,e[1],e[2]];
    S.push([wire([[2.98,1.72],[2.86,1.72],[2.72,1.7],[2.58,1.62],[2.46,1.5],[2.38,1.38]].map(([z,a])=>onSkin(z,s*a,.0,-.19)),.009,5,20),'#5d4a48']);
    // Kleine borstvin, laag en vooraan.
    S.push([blade([[0,0],[.26,-.03],[.5,-.17],[.66,-.36],[.62,-.41],[.38,-.33],[.12,-.22]],.05,s).rotateZ(-s*.62).rotateY(-s*.12).translate(s*.46,-.36,1.33),DARK]);
  }
  yield;
  // Rugvin op twee derde van het lijf, laag en naar achteren gebogen.
  S.push([fin().translate(0,.52,-1.02),'#63545a']);
  yield; const fluke=join([1,-1].map(s=>[blade([[0,.24],[.3,.13],[.72,-.1],[1.03,-.38],[1.07,-.47],[.78,-.41],[.4,-.36],[0,-.33]],.06,s),DARK]));
  // Drie plekken op de flank voor de rekentekens van het startscherm: punt en richting.
  const marks=[[.98,1.02],[.12,.98],[-.72,.95]].map(([z,a])=>{ const p=onSkin(z,a), e=.05, f=(x,y,q)=>c.distance(p[0]+x,p[1]+y,p[2]+q); return [p,[f(e,0,0)-f(-e,0,0),f(0,e,0)-f(0,-e,0),f(0,0,e)-f(0,0,-e)]]; });
  return { body:join(S),fluke,marks,eye };
}
// Vlakke vin in het vlak x-z met een dikke voorrand; de punten staan als [opzij, naar voren].
function blade(points, thick, side) {
  const shape=new THREE.Shape(); shape.moveTo(...points[0]); shape.splineThru(points.slice(1).map(p=>new THREE.Vector2(...p)));
  const g=new THREE.ExtrudeGeometry(shape,{depth:thick*.25,bevelEnabled:true,bevelSize:thick*.45,bevelThickness:thick*.5,bevelSegments:4,curveSegments:16});
  g.translate(0,0,-thick*.125).rotateX(-Math.PI/2).scale(1,1,-1);
  if (side<0) g.scale(-1,1,1);
  const i=Array.from({length:g.attributes.position.count},(_,k)=>k);
  if (side>0) for (let k=0; k<i.length; k+=3) [i[k],i[k+1]]=[i[k+1],i[k]];
  g.setIndex(i); g.computeVertexNormals();
  return g;
}
function fin() {
  const outline=t=>{ const y=.4*t, lead=.32-.62*t**1.25, back=-.3-.13*Math.sin(t*2.2); return [y,lead,back]; };
  return loft(Array.from({length:9},(_,i)=>{ const [y,a,b]=outline(i/8), w=.055*(1-i/8)+.008; return Array.from({length:14},(_,j)=>{ const q=j/14*tau, k=(1+Math.cos(q))/2; return [Math.sin(q)*w*(k*.6+.55),y-.06,b+(a-b)*k]; }); }));
}
// Een klein onderzoeksbootje, van onderen gezien.
export const boat = () => bake((g,{plate,box,rod,disc,ball})=>{
  const h=plate(g,'#c8453c',[[-1,0],[-.95,-.16],[.55,-.2],[1.05,.06],[-1,.06]],.5,.08); h.position.z=0; box(g,'#f5f1e6',0,.13,0,2.05,.14,.66,.05);
  box(g,'#ffffff',-.25,.42,0,.75,.46,.46,.05); for (let i=0; i<3; i++) box(g,'#234a72',-.48+i*.24,.47,.24,.14,.14,.02,.01); rod(g,'#e8e8e8',[-.1,.6,0],[-.1,1.05,0],.025); ball(g,'#ff9b3d',-.1,1.08,0,.045);
  disc(g,'#6b727c',-.95,-.14,0,.13,.05,.13,14).rotation.z=Math.PI/2;
});
