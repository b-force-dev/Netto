/* Het Witte Huis van de noordkant, in meters: 51 breed, de voorgevel op z = 0 en de grond op y = 0. Zuilen, driehoekig fronton, elf vensterassen en een vlag die apart wappert. */
import * as THREE from 'three';
import { baking } from '../craft.js';
import { slow } from '../slow.js';
import { lean } from './leanparts.js';
import { tau } from './kit.js';

const WALL='#fbfaf8', TRIM='#ffffff', SHADE='#dcdde0', GLASS='#3d4f66', ROOF='#9aa3ae', HALF=25.6, DEEP=26;
const box3=new THREE.BoxGeometry(1,1,1);
export const mansion=slow(function*() { return yield* baking((g,{ mesh,disc,plate,lathe,ring,group })=>{
  const box=(c,x,y,z,w,h,d)=>{ const m=mesh(g,box3,c,x,y,z); m.scale.set(w,h,d); return m; };
  // Romp, plint, lijsten en dak.
  box(WALL,0,7,-DEEP/2,HALF*2,14,DEEP); box('#e6e4de',0,.9,-DEEP/2,HALF*2+.5,1.8,DEEP+.5); box(TRIM,0,1.9,-DEEP/2,HALF*2+.7,.24,DEEP+.7); box(SHADE,0,7.55,-DEEP/2,HALF*2+.25,.22,DEEP+.25);
  const cornice=(x,z,w,d)=>{ box(TRIM,x,12.75,z,w+.3,.5,d+.3); box(SHADE,x,13.15,z,w+.6,.3,d+.6); box(TRIM,x,13.5,z,w+1.5,.4,d+1.5); }; cornice(0,-DEEP/2,HALF*2,DEEP);
  for (let i=0; i<74; i++) { const x=-HALF+.35+i*.695; if (Math.abs(x)>8.9) box(TRIM,x,13.15,.42,.30,.30,.30); }
  box(WALL,0,16,-DEEP/2-1,HALF*2-5,3.4,DEEP-7); box(TRIM,0,17.75,-DEEP/2-1,HALF*2-4.4,.3,DEEP-6.4); { const s=plate(g,ROOF,[[-HALF+2.3,0],[-HALF+6,1.9],[HALF-6,1.9],[HALF-2.3,0]],DEEP-7,0); s.position.set(0,17.9,-DEEP/2-1); }
  for (const x of [-16,-8.4,8.4,16]) { box(WALL,x,19.6,-12,2.7,3.6,1.5); box(TRIM,x,21.4,-12,3.1,.35,1.9); for (const s of [-1,0,1]) disc(g,'#b98a72',x+s*.8,21.9,-12,.28,.7,.24,8); }
  // Balustrade.
  for (const s of [-1,1]) { const a=8.9, b=HALF+.1; box(TRIM,s*(a+b)/2,13.95,.1,b-a,.28,.5); box(TRIM,s*(a+b)/2,15.05,.1,b-a,.22,.5); for (let i=0; i<34; i++) { const x=a+.3+i*.495; if (i%8===0) box(TRIM,s*x,14.5,.1,.62,1.1,.55); else disc(g,TRIM,s*x,14.5,.1,.13,.95,.10,5); } }
  // Vensters: beneden met een kroonlijst, om en om spits en rond.
  const pane=(x,y,w,h,z=0)=>{ box(TRIM,x,y,z+.07,w+.55,h+.45,.20); box(GLASS,x,y,z+.14,w,h,.14); box('#8fa9c6',x-w*.22,y+h*.2,z+.16,w*.40,h*.46,.12); for (const k of [-1,0,1]) box(TRIM,x+k*w*.25*(k?1:0),y,z+.20,.07,h,.06); for (const k of [-1,0,1]) box(TRIM,x,y+k*h*.25,z+.20,w,k?.06:.12,.06); box(TRIM,x,y-h/2-.28,z+.24,w+.8,.18,.48); };
  const BAYS=[10.9,14.95,19.0,23.05];
  for (const s of [-1,1]) BAYS.forEach((b,i)=>{ const x=s*b; pane(x,4.55,1.5,3.4); pane(x,10.25,1.5,2.5); pane(x,16,1.15,1.5,-4.45); box(TRIM,x,6.72,.3,2.7,.2,.7); for (const q of [-1,1]) box(SHADE,x+q*1.0,6.42,.24,.22,.45,.4);
    if (i%2) plate(g,TRIM,[[-1.4,0],[0,.78],[1.4,0]],.55,0).position.set(x,6.8,.3); else plate(g,TRIM,Array.from({ length:11 },(_,k)=>{ const a=Math.PI*(.16+.68*k/10); return [1.62*Math.cos(a),1.62*Math.sin(a)-.80]; }),.55,0).position.set(x,6.82,.3);
    // Pilasters met een kapiteel.
    const p=s*(b+2.02); box(TRIM,p,7.1,.16,.78,10.2,.34); box(TRIM,p,12.25,.22,1.1,.42,.5); box(TRIM,p,2.25,.22,1.0,.5,.5); });
  for (const s of [-1,1]) { const p=s*8.9; box(TRIM,p,7.1,.16,.78,10.2,.34); pane(s*4.9,10.25,1.5,2.5); pane(s*4.9,4.55,1.5,3.4); } pane(0,10.25,1.5,2.5);
  // Voordeur met een waaiervenster.
  box(TRIM,0,4.2,.12,3.6,5.2,.34); box('#35435a',0,3.5,.24,2.0,3.5,.24); for (const q of [-1,1]) { box('#4b5b74',q*.5,3.5,.34,.86,3.3,.1); box(GLASS,q*1.42,3.5,.26,.44,3.2,.2); } { const f=plate(g,GLASS,Array.from({ length:13 },(_,k)=>[1.55*Math.cos(Math.PI*k/12),1.05*Math.sin(Math.PI*k/12)]),.16,0); f.position.set(0,5.42,.3); for (let i=1; i<6; i++) { const a=i/6*Math.PI, q=box(TRIM,.72*Math.cos(a),5.42+.5*Math.sin(a),.42,1.15,.07,.05); q.rotation.z=a; } }
  // Zuilengang: vloer, trap, acht zuilen, lijst en fronton.
  const OUT=10.5, W=17.4; box('#eceae4',0,.9,OUT/2,W,1.8,OUT); box(TRIM,0,1.86,OUT/2,W+.4,.16,OUT+.3); for (let i=0; i<6; i++) box(i%2?'#efece5':'#e2dfd8',0,.15+i*.29,OUT+2.4-i*.38,W-3,.29,.9);
  const column=(x,z)=>{ box(TRIM,x,2.12,z,1.55,.36,1.55); const r=ring(g,TRIM,x,2.42,z,.60,.14); r.rotation.x=Math.PI/2; lathe(g,WALL,[[.64,2.4],[.66,5],[.60,9],[.54,11.5]],18).position.set(x,0,z); box(TRIM,x,12.3,z,1.5,.34,1.4); for (const q of [-1,1]) { const v=disc(g,TRIM,x+q*.62,11.86,z,.34,1.25,.34,12); v.rotation.x=Math.PI/2; const e=disc(g,SHADE,x+q*.62,11.86,z+.64,.15,.04,.15,8); e.rotation.x=Math.PI/2; } box(TRIM,x,11.9,z,1.1,.35,1.15); };
  for (const x of [-7.6,-2.55,2.55,7.6]) column(x,OUT-.9); for (const s of [-1,1]) column(s*7.6,OUT/2-.3);
  box('#d9dade',0,12.55,OUT/2,W-.6,.1,OUT); cornice(0,OUT/2,W-1,OUT); for (let i=0; i<25; i++) box(TRIM,-8.34+i*.695,13.15,OUT+.42,.30,.30,.30);
  plate(g,WALL,[[-8.7,0],[0,3.75],[8.7,0]],OUT+.2,0).position.set(0,13.7,OUT/2); for (const s of [-1,1]) { const b=box(TRIM,s*4.65,15.75,OUT/2+.25,10.6,.42,OUT+1.3); b.rotation.z=-s*.407; } box(TRIM,0,13.78,OUT/2+.3,W+1.2,.3,OUT+1.2); ring(g,SHADE,0,15.1,OUT+.16,.82,.13); disc(g,GLASS,0,15.1,OUT+.12,.78,.1,.78,18).rotation.x=Math.PI/2;
  // Lantaarn onder het dak, vlaggenmast en borders.
  disc(g,'#3a3a40',0,11.2,OUT/2+1,.05,2.6,.05,6); disc(g,'#3a3a40',0,10.0,OUT/2+1,.10,.35,.5,8); disc(g,'#ffdf9a',0,9.0,OUT/2+1,.42,1.6,.52,8); disc(g,'#3a3a40',0,8.1,OUT/2+1,.10,.25,.46,8);
  disc(g,'#e9ebee',0,22.1,-9,.11,5.4,.07,8); disc(g,'#e0b04a',0,24.9,-9,.22,.3,.1,8);
}); });
// Haag en rode tulpen langs de voet van de gevel.
export const borders=slow(function*() { return lean({ round:9,ball:[7,5,7,5] })((g,{ ball,box })=>{ for (const s of [-1,1]) { for (let i=0; i<17; i++) ball(g,['#3f7a35','#356b30','#4a863b'][i%3],s*(10.2+i*.95),.75,1.7+.15*Math.sin(i*2),.80,.95+.12*Math.sin(i*3),.72); for (let i=0; i<46; i++) ball(g,i%5?'#e0402e':'#ffd2c4',s*(9.9+i*.36),.42+.1*Math.sin(i*5),3.0+.42*Math.sin(i*2.3),.20,.24,.20); box(g,'#4f8a3c',s*18,.14,3.0,16.6,.28,1.5); } }); });

/* De vlag wappert in de shader. */
export function flag(parent,u) {
  const c=document.createElement('canvas'); c.width=380; c.height=200; const x=c.getContext('2d'); for (let i=0; i<13; i++) { x.fillStyle=i%2?'#fbf8f2':'#c0313c'; x.fillRect(0,i*200/13,380,16); } x.fillStyle='#2c3f78'; x.fillRect(0,0,152,108); x.fillStyle='#fff'; for (let r=0; r<9; r++) for (let k=0; k<(r%2?5:6); k++) { x.beginPath(); x.arc(13+k*25+(r%2?12.5:0),12+r*10.5,3.4,0,tau); x.fill(); }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; const m=new THREE.MeshStandardMaterial({ map,side:2,roughness:.85 }); m.onBeforeCompile=s=>{ s.uniforms.uTime=u.uTime; s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nfloat k=uv.x; transformed.z+=k*.34*sin(k*7.-uTime*4.2)+k*.16*sin(k*12.+uv.y*2.-uTime*6.); transformed.y-=k*k*.35;'); };
  const f=new THREE.Mesh(new THREE.PlaneGeometry(3.9,2.1,18,4).translate(2.0,0,0),m); f.position.set(.1,23.6,-9); f.rotation.y=.25; f.castShadow=true; parent.add(f); return f;
}
