/* Een witte badkuip op gouden pootjes, vol schuim, in drie maten detail; en het gele badeendje. In meters, lengte langs x, grond op y = 0. */
import * as THREE from 'three';
import { Clay, join, orb } from '../clay.js';
import { slow } from '../slow.js';
import { lean } from './leanparts.js';
import { tau } from './kit.js';

const LONG=.90, WIDE=.44, GOLD='#e2ab3c', ENAMEL='#ffffff';
// De rand ligt aan het hoofdeinde hoger.
const rim=x=>.66+.15*Math.max(0,x/LONG)**2+.03*Math.max(0,-x/LONG)**2;
// Ringen van onder naar boven, over de rolrand naar binnen: [deel van de omtrek, hoogte 0..1, erbij naar buiten].
const RINGS=[[.0,.155,0],[.52,.16,0],[.74,.21,0],[.88,.36,0],[.95,.62,0],[1,.90,0],[1,.96,.035],[1,1.01,.055],[1,1.05,.040],[1,1.055,.005],[1,1.02,-.025],[.96,.84,-.03]];
function tub(sides,rings) {
  const P=[], C=[], I=[], n=sides; rings.forEach(([k,h,out],r)=>{ for (let i=0; i<n; i++) { const a=i/n*tau, c=Math.cos(a), s=Math.sin(a), x=(LONG*k+out)*Math.sign(c)*Math.abs(c)**.86, z=(WIDE*k+out)*Math.sign(s)*Math.abs(s)**.86; P.push(x,h*rim(x/Math.max(.4,k)*.9),z); const d=h<.2?.55:h<.4?.82:h<1?.97:1; C.push(d,d,d*1.01); if (r<rings.length-1) { const b=(i+1)%n; I.push(r*n+i,(r+1)*n+i,r*n+b,r*n+b,(r+1)*n+i,(r+1)*n+b); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const TOP=x=>rim(x)*.90;
function froth(cell) { const c=new Clay('#ffffff',.05); c.ball([0,.55,0],[.80,.17,.37]); for (let i=0; i<26; i++) { const a=i*2.4, r=Math.sqrt((i+.4)/26), x=Math.cos(a)*r*.72, z=Math.sin(a)*r*.33, s=.095+.075*Math.abs(Math.sin(i*4.7)); c.ball([x,TOP(x)+.03+.13*(1-r)*Math.abs(Math.sin(i*2.9)),z],s,{ k:.018 }); } return c.build({ cell,box:[-.95,.45,-.52,.95,1.05,.52],shade:.34 }); }
export const tubs=slow(function*() {
  const trim=(fine)=>lean({ round:9,ball:fine?[10,7,7,5]:[6,4,5,4],rod:fine?6:3,tube:fine?5:3 })((g,{ ball,rod,curve,disc })=>{ for (const a of [-1,1]) for (const b of [-1,1]) { const x=a*.58, z=b*.27; if (fine) { curve(g,GOLD,[[x*.92,.24,z*.9],[x*1.08,.17,z*1.14],[x*1.03,.08,z*1.10],[x*1.12,.035,z*1.22]],.034); ball(g,GOLD,x*1.13,.040,z*1.24,.060,.040,.055); } else rod(g,GOLD,[x*.94,.24,z*.9],[x*1.12,0,z*1.22],.045); }
    const X=-.84; if (fine) { curve(g,GOLD,[[X-.10,.52,0],[X-.10,.86,0],[X-.07,1.02,0],[X+.06,1.06,0],[X+.16,1.00,0],[X+.17,.90,0]],.030); for (const s of [-1,1]) { rod(g,GOLD,[X-.10,.84,0],[X-.10,.86,s*.17],.022); ball(g,ENAMEL,X-.10,.87,s*.19,.052,.052,.040); rod(g,GOLD,[X-.17,.87,s*.19],[X-.03,.87,s*.19],.016); rod(g,GOLD,[X-.10,.80,s*.19],[X-.10,.94,s*.19],.016); } } else { rod(g,GOLD,[X-.10,.5,0],[X-.08,1.03,0],.036); rod(g,GOLD,[X-.10,1.03,0],[X+.17,.98,0],.036); } });
  const near=join([[tub(32,RINGS)],[froth(.072)],[trim(true)]]); yield;
  const low=(n,a,b)=>{ const g=new THREE.SphereGeometry(1,n,a,0,tau,0,Math.PI*.5), p=g.attributes.position; for (let i=0; i<p.count; i++) { const x=p.getX(i)*.84, z=p.getZ(i)*.40; p.setXYZ(i,x,TOP(x)-.03+p.getY(i)*(.15+b*.10*Math.sin(i*2.7)),z); } g.computeVertexNormals(); return g; };
  const mid=join([[tub(14,RINGS.filter((_,i)=>[1,2,4,5,7,9,11].includes(i)))],[low(9,3,1),'#ffffff'],[trim(false)]]);
  const far=join([[tub(9,[RINGS[1],RINGS[4],[1,1.03,.05]])],[low(8,2,0),'#ffffff']]);
  return { near,mid,far };
});
// Handdoek over de rand, aan de kant van de kijker.
export const towel=slow(function*() { const g=new THREE.PlaneGeometry(.40,1,2,7), p=g.attributes.position; for (let i=0; i<p.count; i++) { const x=p.getX(i), v=p.getY(i)+.5, wave=.012*Math.sin(x*26); if (v<.72) p.setXYZ(i,x+.26,.70-(.72-v)*.62,.505+wave+.01*(1-v)); else { const k=(v-.72)/.28; p.setXYZ(i,x+.26,.735+.02*Math.sin(k*3),.50-.15*k); } } g.computeVertexNormals(); const C=new Float32Array(p.count*3).fill(1); for (let i=0; i<p.count; i++) { const v=Math.floor(i/3); if (v===6) C.set([1.5,1.5,1.5],i*3); } g.setAttribute('color',new THREE.BufferAttribute(C,3)); return g; });
// Badeend: snavel naar +z, een halve meter hoog bij maat 1; staat op y = 0.
const YEL='#ffcb1f';
export const duck=slow(function*() {
  const c=new Clay(YEL,.05); c.ball([0,.155,-.02],[.190,.150,.245]).ball([0,.20,-.20],[.095,.07,.10]).limb([0,.22,-.22],[0,.315,-.315],.055,.020,{ k:.05 }).ball([0,.27,.085],[.10,.10,.10],{ k:.07 }).ball([0,.395,.105],[.128,.122,.125],{ k:.03 }).ball([.170,.185,-.05],[.045,.082,.135],{ both:true,rot:[.25,.1,0],k:.018 }).ball([.03,.515,.08],[.020,.035,.024],{ k:.03 })
    .ball([0,.372,.235],[.062,.020,.062],{ k:.016,c:'#f4761c',edge:.008 }).ball([0,.356,.225],[.050,.016,.048],{ k:.008,c:'#e0601a',edge:.008 });
  const body=yield* c.sculpt({ cell:.022,box:[-.26,-.02,-.38,.26,.58,.34],floor:0,shade:.5 }), low=yield* c.sculpt({ cell:.095,box:[-.30,-.08,-.44,.30,.62,.40],floor:0,shade:.3 });
  const eyes=[-1,1].flatMap(s=>[[orb(s*.062,.425,.208,.022,.028,.016,[0,s*.45,0],10),'#1d1a1c',{ gloss:1 }],[orb(s*.060-.006,.435,.222,.007,.007,.005,undefined,6),[2.4,2.4,2.4]]]);
  return { near:join([[body],...eyes]),far:join([[low]]) };
});
