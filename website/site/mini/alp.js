/* De steile berg achter de trap: weide, bos, rots en sneeuw, van grasspriet tot horizon in één net. Meters; de trap begint op 0 en klimt naar -z.
   Ook het chalet, de sparren en de rode kabelbaan staan hier. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';

export const RUN=.30, RISE=.20, SLOPE=RISE/RUN, TOP=880;
const mix=(a,b,k)=>a+(b-a)*k, step=(a,b,x)=>{ const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const hash=(i,j)=>{ let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0; h=Math.imul(h^h>>>13,1274126177); return ((h^h>>>16)>>>0)/4294967296; };
const vn=(x,y)=>{ const i=Math.floor(x), j=Math.floor(y); let u=x-i, v=y-j; u=u*u*(3-2*u); v=v*v*(3-2*v); return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v); };
const fbm=(x,y,o=3)=>{ let s=0, a=.5, t=0; for (let i=0; i<o; i++) { s+=a*vn(x,y); t+=a; a*=.5; x=x*2.03+7.1; y=y*2.03+3.7; } return s/t; };
const ridge=(x,y,o=4)=>{ let s=0, a=.5, t=0, w=1; for (let i=0; i<o; i++) { const n=(1-Math.abs(2*vn(x,y)-1))**2; s+=a*n*w; t+=a; w=clamp(n*1.6); a*=.5; const q=x; x=x*1.7+y*1.05+5.3; y=y*1.7-q*1.05+1.9; } return s/t; };
const lower=(a,b,k)=>{ const h=clamp(.5+.5*(b-a)/k); return mix(b,a,h)-k*h*(1-h); };
export const PADS=[]; // vlakke plekken voor koeien en huisjes: [x, z, straal]

function bare(x,z) {
  const a=-z, b=x, r=Math.hypot(x,z), side=step(8+.05*r,30+.36*r,Math.abs(b)+Math.max(0,-a)*.7), up=step(-220,420,a);
  let h=a>0?SLOPE*a:-15*(1-Math.exp(a/90))+.012*a; const crest=lower(h,690+side*620*(fbm(b/760+4.2,1.7,3)-.36)-.50*(a-1020),130); h=a>0?crest:h;
  if (a>1100) h=Math.max(h,120);
  if (a>0) h*=1-.80*step(40+.10*a,520+.35*a,-b)*(1-step(2600,5200,r)); // links loopt de berg af naar een dal
  // Bulten, geulen en ribben, nooit onder de trap zelf.
  const mid=Math.min(.10*r,52)*(fbm(x/85+3.1,z/85+9.2,3)-.5)*2, big=Math.min(.26*r,330)*(ridge(x/980+2.2,z/980+.4,4)-.42)*up*(1-.75*step(120,600,-b)*(1-step(2600,5200,r))), small=Math.min(1,r/9)*.55*(fbm(x/5.5,z/5.5,2)-.5);
  h+=side*(mid+big)-Math.min(210,step(16,120,-b)*.30*Math.max(0,-b-16))*(1-step(260,900,a))+small*step(5.5+.04*r,11+.12*r,Math.abs(b)+Math.max(0,-a)*2);
  // Hoge toppen aan de horizon.
  const far=step(2300,6200,r); if (far>0) h=mix(h,-10+2150*ridge(x/5200+.7,z/5200+3.3,5)**1.35+260*fbm(x/900,z/900,3)*far,far*step(-.25,.35,Math.max(-z,-x*.9+z*.2)/r+.1));
  return h*step(14600,9000,r);
}
const flat=PADS;
export function height(x,z) { let h=bare(x,z); if (Math.hypot(x,z)<1200) for (const p of flat) { const d=Math.hypot(x-p[0],z-p[1]); if (d<p[2]*2.2) h=mix(p[3]??=bare(p[0],p[1]),h,step(p[2],p[2]*2.2,d)); } return h; }

// Een net dat met de afstand grover wordt.
export function mountain() {
  const A=216, rows=[0]; let r=.45; while (r<15000) { rows.push(r); r*=r<3?1.35:r<60?1.125:1.074; } const pos=new Float32Array(rows.length*A*3), nor=new Float32Array(pos.length), idx=[]; let k=0; const n=V();
  for (const q of rows) for (let i=0; i<A; i++) { // meer punten aan de kant van de berg
    const t=i/A*tau, a=t-.42*Math.sin(t), x=-Math.sin(a+Math.PI)*q, z=Math.cos(a+Math.PI)*q, h=height(x,z), e=Math.max(.12,q*.018), hx=height(x+e,z)-height(x-e,z), hz=height(x,z+e)-height(x,z-e); n.set(-hx,2*e,-hz).normalize(); pos.set([x,h,z],k); nor.set([n.x,n.y,n.z],k); k+=3; }
  for (let j=0; j<rows.length-1; j++) for (let i=0; i<A; i++) { const a=j*A+i, b=j*A+(i+1)%A; idx.push(a,b,a+A,b,b+A,a+A); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.BufferAttribute(nor,3)); g.setIndex(idx); return g;
}

/* ---------- chalet ---------- : stenen voet, donker hout, balkon met geraniums en een breed dak met stenen erop. Voorkant naar +z. */
export const chalet=()=>bake((g,{ mesh })=>{
  const unit=new THREE.BoxGeometry(1,1,1), lump=new THREE.IcosahedronGeometry(1,0), ball=(p,c,x,y,z,w,h,d)=>{ const m=mesh(p,lump,c,x,y,z); m.scale.set(w,h,d); return m; }, B=(c,x,y,z,w,h,d,rx=0,rz=0)=>{ const m=mesh(g,unit,c,x,y,z); m.scale.set(w,h,d); m.rotation.set(rx,0,rz); return m; };
  B('#cfc8bc',0,.4,0,6,2.8,5.4); B('#8a5530',0,3.0,0,6.3,2.6,5.6); B('#7a4826',0,4.5,0,6.3,.5,5.6);
  const s=new THREE.Shape(); s.moveTo(-3.15,0); s.lineTo(3.15,0); s.lineTo(0,1.9); const gable=new THREE.ExtrudeGeometry(s,{ depth:5.6,bevelEnabled:false }); mesh(g,gable,'#8a5530',0,4.7,-2.8);
  for (const k of [-1,1]) { B('#6d5a50',k*2.02,5.62,0,4.95,.2,7.4,0,-k*.545); for (let i=0; i<7; i++) ball(g,'#b9b2a8',k*(.7+(i%3)*1.15),6.6-(.7+(i%3)*1.15)*.60,-2.9+i*.95,.20,.12,.17); }
  for (let i=0; i<6; i++) B('#744322',0,1.95+i*.44,2.82,6.36,.05,.05);
  // Balkon.
  B('#744322',0,2.05,3.35,6.5,.14,1.2); for (const y of [2.55,3.0]) B('#9a6238',0,y,3.9,6.5,.12,.08); for (let i=0; i<17; i++) B('#9a6238',-3.1+i*.3875,2.55,3.9,.16,.9,.05); for (let i=0; i<13; i++) ball(g,i%3?'#e0342e':'#f0584a',-2.9+i*.483,3.12,4.02,.21,.17,.17); for (let i=0; i<7; i++) ball(g,'#4f8a3c',-2.8+i*.93,2.95,4.02,.34,.14,.16);
  for (const [x,y] of [[-1.9,3.3],[0,3.3],[1.9,3.3],[-1.7,.8],[1.7,.8],[0,5.2]]) { shine(B('#33475c',x,y,2.86,.72,.95,.06),.8); B('#f4eee2',x,y,2.89,.06,.95,.05); B('#f4eee2',x,y+.02,2.89,.72,.05,.05); for (const k of [-1,1]) B('#3f8a55',x+k*.56,y,2.88,.32,1.0,.07); }
  B('#5e3920',0,.55,2.75,1.0,2.0,.1); for (const k of [-1,1]) for (const z of [-1.3,1.1]) { shine(B('#33475c',k*3.17,3.3,z,.06,.95,.72),.8); for (const q of [-1,1]) B('#3f8a55',k*3.18,3.3,z+q*.56,.07,1.0,.32); }
  B('#bdb4a8',1.5,6.7,-1.2,.7,1.5,.7);
});
/* Spar met drie kransen. */
export function spruce() {
  const P=[], N=[], C=[], tier=(y0,y1,r,n,c0,c1)=>{ for (let i=0; i<n; i++) { const a=i/n*tau, b=(i+1)/n*tau, m=(a+b)/2, k=Math.cos(Math.PI/n); const A=[Math.cos(a)*r,y0,Math.sin(a)*r], B=[Math.cos(b)*r,y0,Math.sin(b)*r]; P.push(...A,0,y1,0,...B); for (let q=0; q<3; q++) N.push(Math.cos(m)*.86*k,.5,Math.sin(m)*.86*k); C.push(...c0,...c1,...c0); } };
  const c=(h)=>new THREE.Color(h).toArray(); tier(.10,.52,.23,9,c('#274f38'),c('#4d7f4a')); tier(.32,.74,.175,8,c('#2d5a3d'),c('#5a8f50')); tier(.56,1.0,.115,7,c('#336542'),c('#6ba35a'));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); return g;
}
/* Rood wagentje van de kabelbaan: drie afdelingen als een trap, elk waterpas. Rijdt langs +z omhoog; de helling zit in de vorm. */
export const wagon=()=>bake((g,{ mesh })=>{
  const unit=new THREE.BoxGeometry(1,1,1), B=(c,x,y,z,w,h,d,r=0)=>{ const m=mesh(g,unit,c,x,y,z); m.scale.set(w,h,d); m.rotation.x=r; return m; };
  for (let i=0; i<3; i++) { B('#a81d22',0,.92+(i-1)*2.3*SLOPE,(i-1)*2.3+.25,1.9,.9,1.8); const y=1.62+(i-1)*2.3*SLOPE, z=i*2.3-2.3; shine(B('#d3262b',0,y,z,2.2,1.5,2.34),.5); B('#f3ead8',0,y+.84,z,2.24,.18,2.36); shine(B('#33475c',0,y+1.45,z,2.08,1.06,2.2),.85); for (const x of [-1,1]) for (const q of [-1.1,0,1.1]) B('#d3262b',x*1.05,y+1.45,z+q,.12,1.1,.13); for (const x of [-1.05,1.05]) B('#d3262b',x,y+1.45,z+1.12,.13,1.1,.1); shine(B('#f7f2e6',0,y+2.06,z,2.4,.2,2.62),.4); }
  B('#39424e',0,.66,0,1.7,.34,7.9,-Math.atan(SLOPE)); for (const z of [-2.3,2.3]) for (const x of [-.55,.55]) { const m=mesh(g,new THREE.CylinderGeometry(.33,.33,.16,14),'#2a3038',x,.34+z*SLOPE,z); m.rotation.z=Math.PI/2; }
});
