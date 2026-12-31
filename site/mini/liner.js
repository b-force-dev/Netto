/* Een verkeersvliegtuig dat rustig op het water ligt: deuren en nooduitgangen open, de glijbaan drijft als vlot naast de voordeur.
   Maten in meters, neus naar -x, de vleugels langs z. y=0 is het hart van de romp. */
import * as THREE from 'three';
import { bake, loft, shine } from '../craft.js';
import { join, mirror, wire } from '../clay.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';

const MID=18, WHITE='#f6f4ef', CORAL='#d9472f', DEEP='#1d3f63', GREY='#b9c4d0', DARK='#1a2433', rgb=c=>new THREE.Color(c).toArray();
// Vloeiende lijn door de maten van de romp, zonder doorschieten.
const flow=list=>{ const n=list.length, d=[], m=[]; for (let i=0; i<n-1; i++) d.push((list[i+1][1]-list[i][1])/(list[i+1][0]-list[i][0])); for (let i=0; i<n; i++) m.push(!i?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return x=>{ let i=0; while (i<n-2&&list[i+1][0]<x) i++; const h=list[i+1][0]-list[i][0], t=Math.min(1,Math.max(0,(x-list[i][0])/h)), a=t*t, b=a*t; return (2*b-3*a+1)*list[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*list[i+1][1]+(b-a)*h*m[i+1]; }; };
const TOP=flow([[0,-.50],[.12,-.24],[.45,.05],[1.0,.36],[1.6,.66],[2.3,1.18],[3.0,1.62],[4.0,1.92],[5.4,2.06],[7,2.07],[28,2.07],[32,1.98],[35,1.76],[37.5,1.42]]);
const LOW=flow([[0,-.56],[.12,-.80],[.45,-1.12],[1.0,-1.42],[1.8,-1.70],[3,-1.93],[4.6,-2.05],[6,-2.07],[23.5,-2.07],[26.5,-1.84],[30,-1.02],[34,.14],[37.5,1.02]]);
const WIDE=flow([[0,.04],[.12,.30],[.45,.66],[1.0,1.02],[1.8,1.38],[3,1.74],[4.6,1.94],[6,1.975],[25,1.975],[28.5,1.80],[32,1.28],[35,.70],[37.5,.18]]);
const hull=(x,a,off=0)=>{ const t=TOP(x), l=LOW(x); return [x-MID,(t+l)/2+Math.sin(a)*((t-l)/2+off),Math.cos(a)*(WIDE(x)+off)]; };
const angle=(x,y)=>{ const t=TOP(x), l=LOW(x); return Math.asin(Math.max(-1,Math.min(1,(y-(t+l)/2)/((t-l)/2)))); };
function onHull(g,x,a,s=1,off=.012) {
  const v=q=>new THREE.Vector3(...q), dx=v(hull(x+.1,a)).sub(v(hull(x-.1,a))).normalize(), up=v(hull(x,a+.03)).sub(v(hull(x,a-.03))).normalize(), n=new THREE.Vector3().crossVectors(dx,up).normalize(); up.crossVectors(n,dx);
  g.applyMatrix4(new THREE.Matrix4().makeBasis(dx,up,n).setPosition(v(hull(x,a,off)))); return s>0?g:flip(g);
}
const flip=g=>mirror(g.clone().rotateY(Math.PI/2)).rotateY(-Math.PI/2);
const outward=g=>{ const p=g.attributes.position, q=g.index.array, [a,b,c]=[0,1,2].map(()=>new THREE.Vector3()); let v=0; for (let i=0; i<q.length; i+=3) { a.fromBufferAttribute(p,q[i]); b.fromBufferAttribute(p,q[i+1]); c.fromBufferAttribute(p,q[i+2]); v+=a.dot(b.cross(c)); } if (v<0) for (let i=0; i<q.length; i+=3) [q[i],q[i+1]]=[q[i+1],q[i]]; g.computeVertexNormals(); return g; };
const FOIL=[0,.012,.05,.13,.27,.45,.64,.80,.803,1];
const wing=(list,color)=>outward(loft(list.map(([z,le,te,y,t])=>{ const c=te-le, h=u=>t*2.7*Math.sqrt(u)*(1-u)**.85+.012; return [...FOIL.map(u=>[le+u*c-MID,y+h(u),z]),...FOIL.slice(1,-1).reverse().map(u=>[le+u*c-MID,y-h(u)*.7,z])]; }),{ color }));
// [z, voorrand, achterrand, hoogte, dikte] van romp naar tip.
const SPAN=[[1.7,11.4,18.9,-1.22,.46],[3.4,12.5,18.95,-1.12,.42],[6.3,14.0,19.05,-.90,.33],[9.5,15.55,19.75,-.62,.26],[13,17.2,20.5,-.28,.20],[16.9,19.1,21.35,.12,.12]];
const at=z=>{ let i=1; while (i<SPAN.length-1&&SPAN[i][0]<z) i++; const a=SPAN[i-1], b=SPAN[i], k=(z-a[0])/(b[0]-a[0]); return a.map((v,q)=>v+(b[q]-v)*k); };
// Hoogte van de bovenkant van de vleugel, of niets waar je niet kunt staan.
export const onWing=(x,z)=>{ const [,le,te,y,t]=at(Math.abs(z)), u=(x+MID-le)/(te-le); return u<.10||u>.86?null:y+t*2.7*Math.sqrt(u)*(1-u)**.85+.012; };
export const FLOAT=1.52, FIN=[33.4-MID,5.5], SLIDE=[-13.45,-1.10]; // zo hoog ligt het hart boven het water; plek van het staartvlak en van de glijbaan

function body() {
  const xs=[0,.05,.12,.25,.45,.7,1,1.35,1.8,2.3,2.9,3.6,4.5,5.4], W=52, pos=[], clr=[], idx=[], c=new THREE.Color(); for (let x=7; x<24; x+=2) xs.push(x); xs.push(24,25,26,27,27.7,28.299,28.301,28.749,28.751,29.199,29.201); for (let x=29.8; x<37.4; x+=.6) xs.push(x); xs.push(37.5);
  const paint=(k,y)=>k>29.2?CORAL:k>28.75?WHITE:k>28.3?DEEP:y<-1.35?'#c8d0d8':WHITE;
  for (const x of xs) for (let j=0; j<=W; j++) { let p=hull(x,j/W*tau); const lean=smooth(23,27,x)*(1-smooth(30,36.5,x)); for (let q=0; q<3&&lean; q++) p=hull(x+lean*.62*p[1],j/W*tau); pos.push(...p); c.set(paint(x,p[1])); clr.push(c.r,c.g,c.b); }
  for (let i=0; i<xs.length-1; i++) for (let j=0; j<W; j++) { const a=i*(W+1)+j, b=a+1, d=a+W+1, e=d+1; idx.push(a,b,d,b,e,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); return outward(g);
}
const slab=(w,h,r=.08)=>{ const s=new THREE.Shape(), x=w/2, y=h/2; s.moveTo(-x+r,-y).lineTo(x-r,-y).quadraticCurveTo(x,-y,x,-y+r).lineTo(x,y-r).quadraticCurveTo(x,y,x-r,y).lineTo(-x+r,y).quadraticCurveTo(-x,y,-x,y-r).lineTo(-x,-y+r).quadraticCurveTo(-x,-y,-x+r,-y); return new THREE.ShapeGeometry(s,3); };
// Een vlak dat met de ronding van de romp meebuigt.
function patch(x0,x1,y0,y1,color,s,off=.02) {
  const nx=4, ny=8, pos=[], clr=[], idx=[]; for (let i=0; i<=nx; i++) for (let j=0; j<=ny; j++) { const x=x0+(x1-x0)*i/nx, y=y0+(y1-y0)*j/ny, p=hull(x,angle(x,y),off); pos.push(p[0],p[1],p[2]); clr.push(...color(i/nx,j/ny)); if (i<nx&&j<ny) { const a=i*(ny+1)+j, b=a+1, c=a+ny+1, d=c+1; idx.push(a,c,b,b,c,d); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals(); return s>0?g:flip(g);
}
export function liner() {
  const list=[[body(),null,{ gloss:.62 }]], W=rgb('#e9ebec'), L=rgb('#d5dade'), M=rgb('#f7f7f5'), U=rgb('#8f9dac');
  const right=wing(SPAN,(x,y,z,nx,ny)=>{ const [,le,te]=at(z), u=(x+MID-le)/(te-le); return ny<-.15?U:u<.035?M:u>.802?L:W; }); list.push([right,null,{ gloss:.4 }],[flip(right),null,{ gloss:.4 }]);
  const tail=wing([[.4,31.6,35.6,.95,.17],[3,33.3,36.0,1.20,.12],[6.2,35.3,36.7,1.52,.06]],(x,y,z,nx,ny)=>ny<-.15?U:W); list.push([tail,null,{ gloss:.4 }],[flip(tail),null,{ gloss:.4 }]);
  const fin=wing([[1.5,26.6,35.9,0,.10],[2.0,28.9,35.95,0,.20],[3.2,30.4,36.1,0,.20],[5.6,32.1,36.5,0,.15],[7.9,33.8,36.95,0,.09]],(x,y,z)=>rgb(x+MID>34.4+z*.18?'#b93623':CORAL)).rotateX(-Math.PI/2); fin.computeVertexNormals(); list.push([fin,null,{ gloss:.5 }]);
  // Schotjes op de vleugelpunten.
  const cap=wing([[.10,19.35,21.4,0,.05],[1.0,20.3,21.7,0,.04],[2.3,21.5,22.35,0,.02]],()=>rgb(CORAL)).rotateX(-Math.PI/2); cap.computeVertexNormals(); cap.rotateX(.16).translate(0,.02,16.86); list.push([cap,null,{ gloss:.5 }],[flip(cap),null,{ gloss:.5 }]);
  for (const s of [1,-1]) {
    for (let x=6.0; x<30.6; x+=.533) { if (Math.abs(x-15.0)<.40||Math.abs(x-16.05)<.40) continue; list.push([onHull(slab(.235,.345,.10),x,angle(x,.42),s),DARK,{ gloss:.9 }]); }
    // Deuren open: warm licht binnen, de deur zelf ernaast.
    for (const [x,w,y0,y1,leaf] of [[4.55,.84,-.72,1.14,1],[31.3,.78,-.30,1.40,1],[15.0,.52,-.42,.62,0],[16.05,.52,-.42,.62,0]]) {
      const inside=rgb('#ffd9a0'), dim=rgb('#241d1c');
      list.push([patch(x-w/2-.07,x+w/2+.07,y0-.07,y1+.07,()=>rgb('#9aa6b4'),s,.016),null,{ gloss:.4 }],[patch(x-w/2,x+w/2,y0,y1,(i,j)=>dim.map((v,q)=>v+(inside[q]*.95-v)*smooth(.15,1,j)*(1-.45*i)),s,.028),null]);
      if (leaf) { const d=patch(x-w*1.62,x-w*.62,y0,y1,()=>rgb(x>28?CORAL:'#fbfaf6'),s,.20), e=patch(x-w*1.62,x-w*.62,y0,y1,()=>rgb('#8d99a6'),s,.15); list.push([d,null,{ gloss:.5 }],[e,null],[onHull(slab(.17,.24,.07),x-w*1.12,angle(x-w*1.12,.55),s,.215),DARK,{ gloss:.9 }]); }
    }
    for (const [x0,x1,y] of [[7.4,9.2,-1.18],[22.6,24.0,-1.12]]) list.push([wire([[x0,y-.45],[x1,y-.45],[x1,y+.45],[x0,y+.45],[x0,y-.45]].map(([x,q])=>{ const p=hull(x,angle(x,q),.012); return [p[0],p[1],p[2]*s]; }),.012,4,40),'#8794a1']);
    for (const z of [6.35,9.7,13.0]) { const [,,te,y]=at(z); list.push([new THREE.SphereGeometry(1,12,8).scale(1.15,.17,.15).translate(te-.55-MID,y-.12,s*z),GREY,{ gloss:.3 }]); }
  }
  // Cockpit: zes ruiten om de neus heen.
  const front=(y,z)=>{ let a=.3, b=5; for (let i=0; i<26; i++) { const x=(a+b)/2, t=TOP(x), l=LOW(x), q=((y-(t+l)/2)/((t-l)/2))**2+(z/WIDE(x))**2; if (q<1) b=x; else a=x; } return b; };
  for (const s of [1,-1]) for (const [z0,z1,a0,a1,b0,b1] of [[.05,.72,.62,1.20,.60,1.16],[.80,1.20,.59,1.14,.56,1.08],[1.27,1.50,.55,1.05,.62,.98]]) { const pos=[], idx=[], n=6; for (let i=0; i<=n; i++) for (let j=0; j<=n; j++) { const k=i/n, z=z0+(z1-z0)*k, lo=a0+(b0-a0)*k, hi=a1+(b1-a1)*k, y=lo+(hi-lo)*j/n; pos.push(front(y,z)-.028-MID,y+.022,s*(z+.014)); if (i<n&&j<n) { const a=i*(n+1)+j, b=a+1, c=a+n+1, d=c+1; if (s>0) idx.push(a,c,b,b,c,d); else idx.push(a,b,c,b,d,c); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); list.push([g,DARK,{ gloss:.95 }]); }
  const rest=bake((g,{ lathe,ball,rod,curve,box,group })=>{
    shine(ball(g,'#dfe4e8',14.9-MID,-1.35,0,5.2,.92,2.15),.4);
    for (const s of [-1,1]) { const e=group(g,12.3-MID,-2.02,s*5.75); shine(lathe(e,WHITE,[[.80,-2.2],[.94,-2.36],[1.06,-2.2],[1.17,-1.4],[1.19,-.2],[1.08,1.0],[.86,1.9],[.78,1.9],[.74,.6],[.80,-2.2]],36),.5).rotation.z=-Math.PI/2; shine(lathe(e,'#dce2e8',[[.86,-2.18],[.94,-2.37],[1.055,-2.2],[1.07,-2.05]],36),.9).rotation.z=-Math.PI/2; ball(e,'#2a3442',-1.3,0,0,.12,.80,.80); lathe(e,'#56616f',[[.735,.6],[.785,-2.14]],36).rotation.z=-Math.PI/2; shine(ball(g,WHITE,14.0-MID,-1.08,s*5.75,2.1,.22,.17),.4); }
    // Glijbanen van de voordeuren, die als vlot blijven drijven.
    for (const s of [-1,1]) { const e=group(g,SLIDE[0],0,0), Y='#f0b323', w=.98, low=SLIDE[1]-.16, side=(x,y)=>[[x,-.70+y,s*2.0],[x,-.95+y,s*2.8],[x,SLIDE[1]-.10+y,s*3.7],[x,low+y,s*5.0],[x,low+y,s*7.2],[x,low+y,s*8.9]], tube=(y,r,c)=>curve(e,c,[...side(-w,y),[-w*.80,low+y,s*9.45],[0,low+y,s*9.68],[w*.80,low+y,s*9.45],...side(w,y).reverse()],r);
      tube(0,.27,Y); tube(.40,.22,'#f6c545');
      box(e,'#e08a1a',0,SLIDE[1]-.22,s*6.6,1.8,.10,5.9); box(e,'#e08a1a',0,-.98,s*2.95,1.8,.10,1.9).rotation.x=s*.22; for (const z of [4.4,6.6,8.6]) rod(e,'#c9761a',[-.95,SLIDE[1]-.12,s*z],[.95,SLIDE[1]-.12,s*z],.075); }
    curve(g,'#c7ced6',[[9.6-MID,2.05,0],[9.75-MID,2.35,0],[10.0-MID,2.42,0]],.05); curve(g,'#c7ced6',[[20-MID,2.05,0],[20.2-MID,2.4,0],[20.5-MID,2.46,0]],.05);
  });
  return join([...list,[rest]]);
}
// Zitplekken op de drijvende glijbanen, in de maten van het toestel.
export const slides=()=>{ const out=[]; for (const s of [1,-1]) for (let i=0; i<11; i++) for (const x of [-.52,.52]) out.push([SLIDE[0]+x,SLIDE[1]-.17,s*(4.35+i*.46)]); return out; };
