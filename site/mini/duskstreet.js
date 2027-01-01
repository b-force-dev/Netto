/* Een rijtje huizen in de avondschemering. Uit het slaapkamerraam in het midden komt het licht van de spelcomputer. Maten in meters. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { shine } from '../craft.js';
import { lean } from './leanparts.js';

const bake=lean({ round:.10,ball:[14,10,9,6],rod:8 });
export const PORTAL=V(0,4.55,-7.2), FRONT=-7.6;
export function duskStreet(parent,paint) {
  const all=new THREE.Group(); parent.add(all); const mesh=new THREE.Mesh(bake((g,{ box,ball,rod,disc,plate,group })=>{
    box(g,'#54506a',0,-.12,6,120,.2,13); box(g,'#8d8698',0,-.02,-2.6,120,.26,4.2); box(g,'#a59eae',0,.02,-.42,120,.30,.25); for (let i=0; i<40; i++) box(g,'#776f86',-39+i*2,.115,-2.6,.05,.012,4.1); for (let i=-7; i<8; i++) box(g,'#d8d2d8',i*4.2,-.012,6.2,1.9,.02,.14); box(g,'#4c5a4a',0,-.05,-6.2,120,.3,3.0);
    for (let i=-5; i<=5; i++) { const x=i*6.1, k=i+5, mid=i===0, h=group(g,x,0,FRONT-4), brick=['#a8594a','#b8705a','#94556a','#c08a68','#9c4f46'][k%5]; box(h,brick,0,2.9,0,6.04,5.8,8); box(h,'#e9e2da',0,5.85,4.05,6.1,.22,.3);
      const tile=['#5a4a6c','#6a4a5c','#4c4a72'][k%3], gable=k%2===0; if (gable) { plate(h,brick,[[-3.0,0],[3.0,0],[0,3.3]],7.9,0).position.y=5.9; for (const s of [-1,1]) { const r=box(h,tile,s*1.62,7.66,.1,4.75,.20,8.6); r.rotation.z=-s*.833; const b=box(h,'#e9e2da',s*1.60,7.58,4.42,4.7,.26,.08); b.rotation.z=-s*.833; } box(h,'#e9e2da',0,7.25,4.0,1.25,1.25,.12); shine(box(h,rnd(k*9.1)<.6?'#ffbe6a':'#3d4674',0,7.25,4.08,1.0,1.0,.03),rnd(k*9.1)<.6?-.55:.8); box(h,'#e9e2da',0,7.25,4.12,.07,1.0,.04); } else { const r=plate(h,tile,[[-4.5,0],[4.5,0],[0,2.7]],6.06,0); r.position.y=5.9; r.rotation.y=Math.PI/2; } box(h,brick,2.6,8.4,-.6,.8,2.3,.8); box(h,'#e9e2da',2.6,9.5,-.6,.95,.14,.95); for (const s of [-.18,.18]) disc(h,'#c98460',2.6+s,9.75,-.6,.11,.45,.09,8);
      const lit=(s,w)=>rnd(k*5.3+s)<.6||w, pane=(px,py,w,hh,on)=>{ box(h,'#efe9e2',px,py,4.03,w+.28,hh+.28,.12); const q=box(h,on?'#ffbe6a':'#3d4674',px,py,4.10,w,hh,.03); if (on) shine(q,-.55); else shine(q,.8); box(h,'#efe9e2',px,py,4.13,.07,hh,.04); box(h,'#efe9e2',px,py+hh*.18,4.13,w,.07,.04); box(h,'#efe9e2',px,py-hh/2-.18,4.14,w+.45,.10,.3); };
      if (mid) { box(h,'#efe9e2',0,PORTAL.y,4.03,2.3,1.9,.12); shine(box(h,'#8ff5dc',0,PORTAL.y,4.10,2.0,1.6,.03),-.42); for (const s of [-1,1]) { const w=group(h,s*1.02,PORTAL.y,4.12); w.rotation.y=-s*1.9; box(w,'#efe9e2',-s*.5,0,0,1.0,1.62,.06); shine(box(w,'#57639a',-s*.5,0,.02,.80,1.40,.05),.8); } } else for (const s of [-1,1]) pane(s*1.45,4.5,1.15,1.45,lit(s));
      pane(-1.35,1.75,1.9,1.5,lit(4,mid)); box(h,'#efe9e2',1.65,1.22,4.02,1.34,2.5,.14); box(h,['#3a6ea8','#d9a13a','#3f8a6a','#b8404a','#6a4a9a'][k%5],1.65,1.15,4.10,1.05,2.2,.08); ball(h,'#f2c14e',2.0,1.15,4.18,.05); box(h,'#b9b2c0',1.65,.05,4.5,1.5,.2,.9);
      for (const s of [-1,1]) if (rnd(k*3.7+s)<.75) ball(h,rnd(k+s)<.5?'#3f6a4c':'#4b7a50',s*2.6-.2,.45,5.0,.62,.60+.2*rnd(k*2+s),.55); box(h,'#7a5a62',-1.0,.35,6.5,4.0,.55,.16); }
    for (const x of [-16,-5.6,6.6,17]) { rod(g,'#3a3a52',[x,0,-.75],[x,4.5,-.75],.055); rod(g,'#3a3a52',[x,4.5,-.75],[x,4.75,.05],.045); shine(ball(g,'#ffd08a',x,4.62,.10,.24,.15,.24),-1); }
    for (const [x,c,z] of [[9.6,'#d95a4a',1.35],[-11.4,'#4a7fb8',1.35]]) { const a=group(g,x,0,z); box(a,c,0,.62,0,4.0,.62,1.66,.20); const t=plate(a,c,[[-1.25,0],[1.15,0],[.72,.66],[-.95,.66]],1.42,.05); t.position.y=.92; for (const s of [-1,1]) { shine(box(a,'#3a4470',-.05,1.22,s*.755,1.55,.42,.03),.8); for (const w of [-1.25,1.25]) disc(a,'#1e1c2a',w,.34,s*.76,.34,.22,.34,16).rotation.x=Math.PI/2; shine(box(a,'#ffe2a8',2.0,.70,s*.58,.06,.2,.3),-.3); } }
  }),paint); mesh.castShadow=mesh.receiveShadow=true; all.add(mesh); return { all };
}
const CARS=[[7.3,11.9,.3,2.4],[-13.7,-9.1,.3,2.4]];
/* Een berg die vanuit het raam groeit: elk punt heeft een voorrang, dus de eerste n plekken zijn altijd een hele berg. */
export const RISE=3.2, GAP=.60, LAYER=.42, away=(x,z)=>Math.hypot(x*.80,z-FRONT-.4);
export function streetSpots(max) {
  const out=[]; for (let j=0; j<17; j++) { let row=0; for (let z=FRONT+.45; z<17; z+=GAP*.87,row++) for (let x=-27+((row+j)%2)*GAP/2; x<27; x+=GAP) { const y=.10+j*LAYER, p=away(x,z)+(y-.1)*RISE; if (p>23) continue; if (y<1.9&&CARS.some(([a,b,c,d])=>x>a&&x<b&&z>c&&z<d)) continue; if (z<-4.4&&y<1.0&&(Math.abs(x%6.1)>1.9||z<FRONT+1.2)) continue; const i=out.length; out.push([x+(rnd(i*3.1)-.5)*.16,y+(z>-4.6&&z<-.3?.02:-.1)+(j?rnd(i*7.7)*.08:0),z+(rnd(i*5.3)-.5)*.14,p+rnd(i*1.3)*.5]); } }
  return out.sort((a,b)=>a[3]-b[3]).slice(0,max);
}
// De plekken aan het oppervlak als de berg niet meer te tellen is.
export const surface=()=>{ const out=[]; let row=0; for (let z=FRONT+.45; z<24; z+=GAP*.87,row++) for (let x=-32+(row%2)*GAP/2; x<32; x+=GAP) { const i=out.length; out.push([x+(rnd(i*3.1)-.5)*.2,z+(rnd(i*5.3)-.5)*.18,away(x,z)+rnd(i*1.3)*.6]); } return out; };
