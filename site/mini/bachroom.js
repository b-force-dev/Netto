// Het huis van Bach: de muziekkamer bij kaarslicht met een huisorgel, en buiten de gevel, de stoep en de stad bij maanlicht. Maten in meters.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { join, orb } from '../clay.js';
import { bake, shine } from '../craft.js';
import { smooth } from './diorama.js';
import { paint } from './viewpoint.js';

export const FRONT=5, DROP=-.7, PITCH=.46, GOLD='#e3b352', WALNUT='#5a321e';
const tau=Math.PI*2, mix=(a,b,k)=>a+(b-a)*k;

export const parquet=()=>paint(512,512,(c,w)=>{ // vlechtwerk: blokken van vier planken, om en om gedraaid
  const n=4, s=w/n; for (let i=0;i<n;i++) for (let j=0;j<n;j++) for (let k=0;k<4;k++) { const q=rnd(i*17+j*5+k*3+1), t=s/4, turn=(i+j)%2; c.fillStyle=`hsl(${22+q*8} ${40+q*10}% ${25+q*13}%)`; const x=i*s+(turn?k*t:0), y=j*s+(turn?0:k*t), W=turn?t:s, H=turn?s:t; c.fillRect(x,y,W,H);
    c.lineWidth=1; for (let l=0;l<7;l++) { c.strokeStyle=`rgba(50,22,8,${.06+.12*rnd(l+k*9+i*3)})`; c.beginPath(); const o=(l+.5)/7*t; if (turn) { c.moveTo(x+o,y); c.bezierCurveTo(x+o+3,y+s*.3,x+o-3,y+s*.6,x+o,y+s); } else { c.moveTo(x,y+o); c.bezierCurveTo(x+s*.3,y+o+3,x+s*.6,y+o-3,x+s,y+o); } c.stroke(); }
    c.strokeStyle='rgba(28,10,4,.75)'; c.lineWidth=2; c.strokeRect(x,y,W,H); }
},{repeat:[5.5,6.3]});
export const cobbles=()=>paint(512,512,(c,w)=>{ c.fillStyle='#1b2136'; c.fillRect(0,0,w,w); const n=12, s=w/n; for (let j=0;j<n;j++) for (let i=0;i<=n;i++) { const q=rnd(i%n*7+j*13), x=(i+(j%2)*.5-.5)*s, y=j*s, g=c.createRadialGradient(x+s*.42,y+s*.36,1,x+s*.5,y+s*.5,s*.62); g.addColorStop(0,`hsl(${222+q*16} 20% ${46+q*14}%)`); g.addColorStop(1,`hsl(228 26% ${20+q*8}%)`); c.fillStyle=g; c.beginPath(); c.roundRect(x+2,y+2,s-4,s-4,s*.28); c.fill(); } },{repeat:[26,20]});
// Het uitzicht door de ramen: maanlicht boven besneeuwd blauwe daken.
export const view=()=>paint(512,512,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#14266a'); g.addColorStop(.55,'#3c62b4'); g.addColorStop(1,'#8fb2e6'); c.fillStyle=g; c.fillRect(0,0,w,h);
  for (let i=0;i<60;i++) { c.fillStyle=`rgba(255,255,255,${.3+.6*rnd(i)})`; c.fillRect(rnd(i*3)*w,rnd(i*5)*h*.5,1.6,1.6); }
  const m=c.createRadialGradient(372,120,4,372,120,150); m.addColorStop(0,'rgba(255,250,225,1)'); m.addColorStop(.17,'rgba(255,248,215,1)'); m.addColorStop(.2,'rgba(200,220,255,.5)'); m.addColorStop(1,'rgba(160,190,255,0)'); c.fillStyle=m; c.fillRect(0,0,w,h);
  for (let r=0;r<2;r++) { c.fillStyle=['#2c4888','#16264f'][r]; for (let i=0;i<9;i++) { const x=i*66-30+r*30, y=h-150+r*62+rnd(i*7+r)*34; c.beginPath(); c.moveTo(x-6,h); c.lineTo(x-6,y); c.lineTo(x+36,y-46); c.lineTo(x+78,y); c.lineTo(x+78,h); c.fill(); if (i%2) c.fillRect(x+50,y-48,10,30); } }
  c.fillStyle='#22396f'; c.fillRect(120,250,44,200); c.beginPath(); c.moveTo(114,252); c.lineTo(142,130); c.lineTo(170,252); c.fill(); });
/* ---------- huis, kamer en stad ---------- */
export const WINDOWS=[-2.75,2.75], ARCH=2.65;
const arched=(w,y0,y1,rise,shape=new THREE.Path())=>{ shape.moveTo(-w,y0); shape.lineTo(w,y0); shape.lineTo(w,y1); for (let i=1;i<=14;i++) { const a=i/14*Math.PI; shape.lineTo(w*Math.cos(a),y1+rise*Math.sin(a)); } return shape; };
const outline=(w,y0,y1,rise,r,x,z)=>{ const p=[[w,y0,0],[w,y1,0]]; for (let i=1;i<14;i++) { const a=i/14*Math.PI; p.push([w*Math.cos(a),y1+rise*Math.sin(a),0]); } p.push([-w,y1,0],[-w,y0,0]); const path=new THREE.CurvePath(); for (let i=1;i<p.length;i++) path.add(new THREE.LineCurve3(new THREE.Vector3(...p[i-1]),new THREE.Vector3(...p[i]))); return new THREE.TubeGeometry(path,60,r,6).translate(x,0,z); };
export function room() {
  const wall='#3f7378', dado='#35626a', back=new THREE.Shape([[-4.4,0],[4.4,0],[4.4,5],[-4.4,5]].map(p=>new THREE.Vector2(...p)));
  for (const x of WINDOWS) { const h=arched(.62,.75,3.3,.55); h.curves.forEach(q=>{ q.v1&&(q.v1=q.v1.clone(),q.v2=q.v2.clone(),q.v1.x+=x,q.v2.x+=x); }); back.holes.push(h); }
  const L=[[new THREE.ShapeGeometry(back).translate(0,0,-4.6),wall],[new THREE.PlaneGeometry(8.8,9.6).rotateX(Math.PI/2).translate(0,4.95,.2),'#cbb896']];
  for (const s of [-1,1]) L.push([new THREE.PlaneGeometry(9.6,5).rotateY(-s*Math.PI/2).translate(s*4.4,2.5,.2),wall]);
  L.push([bake((g,{ box,curve })=>{ const s=(m,k=.8)=>shine(m,k);
    for (const x of [-4.12,-1.375,1.375,4.12]) { box(g,dado,x,.42,-4.56,x>2||x<-2?.5:1.3,.66,.05,.01); const w=Math.abs(x)>2?.36:1.12; for (const [y,h] of [[.42,.46],[2.5,2.9]]) for (const [dx,dy,W,H] of [[0,h/2,w,.022],[0,-h/2,w,.022],[w/2,0,.022,h],[-w/2,0,.022,h]]) s(box(g,GOLD,x+dx,y+dy,-4.53,W,H,.022)); }
    for (const x of WINDOWS) { box(g,'#e9dfc6',x,.70,-4.48,1.5,.09,.28,.02); box(g,'#e9dfc6',x,.36,-4.55,1.3,.6,.06,.01); for (const dx of [-.21,.21]) box(g,'#e9dfc6',x+dx,2.2,-4.62,.04,3.1,.05); for (let i=0;i<5;i++) box(g,'#e9dfc6',x,1.28+i*.53,-4.62,1.24,.035,.05); }
    box(g,'#e9dfc6',0,.09,-4.52,8.8,.18,.08,.02); for (const s2 of [-1,1]) { box(g,'#e9dfc6',s2*4.35,.09,.2,.08,.18,9.6,.02); s(box(g,GOLD,s2*4.36,.80,.2,.05,.05,9.6)); for (let k=0;k<4;k++) for (const [dy,dz,H,D] of [[1.45,0,.025,1.9],[-1.45,0,.025,1.9],[0,.95,2.9,.025],[0,-.95,2.9,.025]]) s(box(g,GOLD,s2*4.375,2.5+dy,-3.4+k*2.35+dz,.03,H,D)); }
    s(box(g,GOLD,0,4.72,-4.5,8.8,.07,.12,.02)); box(g,'#efe5cc',0,4.86,-4.44,8.8,.2,.3,.05); for (const s2 of [-1,1]) box(g,'#efe5cc',s2*4.25,4.86,.2,.3,.2,9.6,.05);
  }),null]);
  for (const x of WINDOWS) L.push([outline(.66,.75,3.3,.57,.05,x,-4.53),'#e9dfc6'],[outline(.735,.75,3.3,.635,.02,x,-4.52),GOLD,{gloss:.8}]);
  return join(L);
}
// Zware gordijnen, opgebonden met een koord.
export function drapes() {
  const L=[]; for (const x of WINDOWS) for (const s of [-1,1]) { const w=9,h=22,g=new THREE.PlaneGeometry(1,1,w*3,h), P=g.attributes.position; for (let i=0;i<P.count;i++) { const u=P.getX(i)+.5, v=.5-P.getY(i), y=4.15-v*3.95, t=smooth(0,.62,v), low=smooth(.62,1,v), wide=mix(mix(.62,.17,t**1.4),.36,low), inner=mix(.10,.72,t**1.3)-.05*low; P.setXYZ(i,x+s*(inner+u*wide),y,-4.36+.055*Math.sin(u*21)*(1-.4*t)+.05*Math.sin(v*3.1)); } g.computeVertexNormals(); const c=[], k=new THREE.Color('#b77b2a'), d=new THREE.Color(); for (let i=0;i<P.count;i++) { const u=(i%(w*3+1))/(w*3); d.copy(k).multiplyScalar(.68+.42*(.5+.5*Math.sin(u*21))); c.push(d.r,d.g,d.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); L.push([g,null,{gloss:.15}],[orb(x+s*.80,1.70,-4.33,.13,.05,.08,undefined,10),GOLD,{gloss:.8}]); }
  return join(L);
}
export const BALCONY=[[-5.45,4.94],[-1.8,4.94],[1.8,4.94],[5.45,4.94],[-5.45,.08],[5.45,.08]];
export function facade() {
  const stone='#c9b48f', s=new THREE.Shape([[-7.6,DROP],[-ARCH,DROP],[-ARCH,2.6]].map(p=>new THREE.Vector2(...p))); for (let i=1;i<=18;i++) { const a=Math.PI-i/18*Math.PI; s.lineTo(ARCH*Math.cos(a),2.6+1.3*Math.sin(a)); } s.lineTo(ARCH,DROP); s.lineTo(7.6,DROP); s.lineTo(7.6,9.2); s.lineTo(-7.6,9.2); s.closePath();
  const steps=[]; for (let i=0;i<5;i++) steps.push([new THREE.BoxGeometry(7.3,.14,PITCH*(i+1)).translate(0,-.07-.14*i,FRONT+.5+PITCH*(i+1)/2),i%2?'#8f8677':'#a0967f']);
  const round=new THREE.Shape(); arched(ARCH+.42,DROP+.02,2.6,1.72,round); round.holes.push(arched(ARCH+.02,DROP+.02,2.6,1.32));
  return join([[new THREE.ExtrudeGeometry(round,{depth:.12,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:1}).translate(0,0,FRONT+.5),'#eadcb8'],[new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false}).translate(0,0,FRONT),stone],...steps,
    [bake((g,{ box,ball })=>{ for (const y of [4.55,9.2]) box(g,'#e4d5b2',0,y,FRONT+.62,15.4,.28,.4,.05); for (const x of [-7.3,-3.6,3.6,7.3]) { box(g,'#ddcda8',x,4.3,FRONT+.56,.5,9.8,.2,.03); }
      for (const x of [-5.45,-1.8,1.8,5.45]) for (const y of [6.7]) { box(g,'#efe2c2',x,y,FRONT+.52,1.72,2.7,.14,.04); box(g,'#efe2c2',x,y+1.5,FRONT+.6,2.0,.18,.36,.05); } for (const x of [-5.45,5.45]) { box(g,'#efe2c2',x,1.9,FRONT+.52,1.72,2.9,.14,.04); box(g,'#efe2c2',x,3.5,FRONT+.6,2.0,.18,.36,.05); }
      for (const [x,y] of BALCONY) { box(g,'#e6d6b0',x,y+.30,FRONT+.84,1.9,.60,.52,.04); box(g,'#f2e7ca',x,y+.62,FRONT+.84,2.02,.08,.62,.03); }
      box(g,'#f2e7ca',0,4.14,FRONT+.62,.42,.62,.34,.05); }),null],
    [(()=>{ const r=new THREE.BufferGeometry(), y=9.3, t=12.4; const v=[[-7.8,y,FRONT+.8],[7.8,y,FRONT+.8],[6.4,t,1.6],[-6.4,t,1.6],[-7.8,y,-5],[7.8,y,-5],[6.4,t,-1.6],[-6.4,t,-1.6]], f=[[0,1,2],[0,2,3],[1,5,6],[1,6,2],[4,0,3],[4,3,7],[3,2,6],[3,6,7]]; r.setAttribute('position',new THREE.Float32BufferAttribute(f.flat().flatMap(i=>v[i]),3)); r.computeVertexNormals(); return r; })(),'#46506f'],
    ...[-4.4,0,4.4].flatMap(x=>[[new THREE.BoxGeometry(1.5,1.7,2).translate(x,10.35,FRONT-1.0),'#d8c8a4'],[new THREE.CylinderGeometry(.02,1.25,.9,4).rotateY(Math.PI/4).translate(x,11.6,FRONT-1.0),'#3a4362']]),[new THREE.BoxGeometry(.8,2.2,.8).translate(-3,13,-.2),'#7a4a3c'],[new THREE.BoxGeometry(.8,2.2,.8).translate(3.4,13,-.2),'#7a4a3c'],
    ...[-1,1].map(q=>[new THREE.PlaneGeometry(10,10).rotateY(q*Math.PI/2).translate(q*7.6,4.3,.2),'#8f8270'])]);
}
// Plek van elk lichtje achter een raam: x, y, z, breedte, hoogte.
export const PANES=[...[-5.45,-1.8,1.8,5.45].map(x=>[x,6.7,FRONT+.6,1.3,2.3]),...[-5.45,5.45].map(x=>[x,1.95,FRONT+.6,1.3,2.5]),...[-4.4,0,4.4].map(x=>[x,10.4,FRONT+.02,.8,1.1])];
export function town() {
  const L=[], tint=['#6f7fae','#8a86a8','#75809c','#94869a'], box=(x,y,z,w,h,d,c)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,y+h/2,z),c]);
  const house=(x,z,w,h,q,face)=>{ const c=tint[Math.floor(q*4)], s=face; box(x,DROP,z,w,h,7,c); const r=new THREE.CylinderGeometry(.01,1,1,4,1).rotateY(Math.PI/4).scale(w*.76,w*.46+1.4,5.4).translate(x,DROP+h+(w*.46+1.4)/2,z); L.push([r,'#333f6c']); box(x+w*.25,DROP+h+1,z,.6,2.4,.6,'#4c3a4c');
    const nx=Math.max(2,Math.round(w/2)); for (let i=0;i<nx;i++) for (let j=0;j<Math.floor(h/2.7);j++) if (rnd(x*3+i*7+j*5+z)>.42) { const a=x-w/2+(i+.5)*w/nx; PANES.push(s?[x+s*(w/2+.03),DROP+1.7+j*2.6,z-3.5+(i+.5)*7/nx,1,1.5,s]:[a,DROP+1.7+j*2.6,z+3.53,.95,1.5]); } };
  [[-12.4,1.6,8.4,8.6],[-21,1,8,10],[12.3,1.4,8.2,9.6],[20.8,.6,8.2,8],[-30,0,9,9],[30,0,9,10.5]].forEach(([x,z,w,h],i)=>house(x,z,w,h,rnd(i*3+1)));
  [[-23,13,7,9],[-24,21.5,7,10.5],[23,12.5,7,10],[24,21,7,8.8]].forEach(([x,z,w,h],i)=>house(x,z,w,h,rnd(i*5+9),x<0?1:-1));
  for (let i=0;i<34;i++) { const x=(i%17-8)*7.4+rnd(i)*3, z=-14-Math.floor(i/17)*11-rnd(i*3)*3, h=9+rnd(i*7)*5; house(x,z,7,h,rnd(i*11)); }
  // Een kerk met hoge toren en uivormige spits.
  box(12.6,DROP,-13,5.2,24,5.2,'#8b8fb4'); L.push([new THREE.LatheGeometry([[3.9,0],[4.0,.5],[2.6,1.2],[3.1,2.4],[2.9,4],[1.3,5.6],[.8,6.6],[1.2,7.2],[1.1,8.2],[.22,10],[.06,14],[0,14]].map(p=>new THREE.Vector2(...p)),8).translate(12.6,23.3,-13),'#3b6b72',{gloss:.4}]); box(12.6,DROP,-24,9,15,17,'#7d82a8'); L.push([new THREE.CylinderGeometry(.01,1,1,4).rotateY(Math.PI/4).scale(7.4,7,13.5).translate(12.6,DROP+18.5,-24),'#333f6c']);
  for (const y of [9,15]) PANES.push([12.6,y,-10.36,1.2,3]);
  return join(L);
}
export const petals=n=>{ const g=new THREE.SphereGeometry(1,8,8), P=g.attributes.position; for (let i=0;i<P.count;i++) { const y=P.getY(i), k=y>0?1-.62*y*y:1; P.setXYZ(i,P.getX(i)*k,y,P.getZ(i)*k); } return g; };

// Gevels krijgen hun licht vast in de kleur: maan van links voor, en warme gloed bij de deur.
export function moonlit(g,glow) {
  const P=g.attributes.position, N=g.attributes.normal, C=g.attributes.color, m=V(-.55,.55,.63).normalize();
  for (let i=0;i<P.count;i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), d=Math.max(0,N.getX(i)*m.x+N.getY(i)*m.y+N.getZ(i)*m.z), w=glow?1.5*Math.exp(-(x*x)/16-((y-1)**2)/14-((z-7)**2)/12):0, inner=glow&&z<FRONT+.51&&Math.abs(N.getZ(i))<.5&&Math.abs(x)<ARCH+.1&&y<4.2?1.1:0;
    C.setXYZ(i,C.getX(i)*(.10+.33*d+w+inner),C.getY(i)*(.13+.40*d+w*.62+inner*.58),C.getZ(i)*(.27+.60*d+w*.26+inner*.2)); }
  return g;
}


/* ---------- huisorgel ----------
   Kast van notenhout met goud, drie torens en twee velden met tinnen pijpen. Bovenop is plek om te staan. */
export const LOFT=[[-1.50,3.93],[1.50,3.93],[-.80,3.42],[.80,3.42]];
function pipe(x,z,y,h,r) {
  const g=new THREE.LatheGeometry([[r*.30,0],[r*.96,h*.17],[r,h*.18],[r,h],[r*.86,h],[r*.84,h*.97]].map(p=>new THREE.Vector2(...p)),14), P=g.attributes.position, c=[];
  for (let i=0;i<P.count;i++) { const a=Math.atan2(P.getX(i),P.getZ(i)), q=.50+.62*Math.exp(-(((a+.55)/.42)**2))+.24*Math.exp(-(((a-.95)/.30)**2)); c.push(.80*q,.77*q,.70*q); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); const m=y+h*.18;
  return [[g.translate(x,y,z),null,{gloss:.85}],[new THREE.BoxGeometry(r*1.25,r*.55,r*.3).translate(x,m+r*.55,z+r*.90),'#1c1213'],[new THREE.CylinderGeometry(r*.72,r*.72,.006,10,1,false,-.8,1.6).scale(1,r*60,1).translate(x,m+r*1.05,z+r*.34),'#e6dcc2',{gloss:.6}]];
}
export function organ() {
  const L=[], Z=-4.02, wood='#7a3f22', deep='#4b2413', row=(x,w,n,y,h,bow,slope)=>{ for (let i=0;i<n;i++) { const u=n>1?i/(n-1)*2-1:0, r=w/n*.93; L.push(...pipe(x+u*(w-r),Z+.18+bow*Math.cos(u*1.35),y,h*(1-slope(u)),r)); } };
  row(0,.42,7,2.02,2.05,.20,u=>.20*Math.abs(u)); for (const s of [-1,1]) { row(s*1.50,.32,5,2.02,1.66,.15,u=>.16*Math.abs(u)); row(s*.80,.33,8,2.02,1.08,-.04,u=>.13*(1+s*u)); }
  L.push([bake((g,{ box,ball,disc,curve,lathe,rod })=>{ const s=(m,k=.45)=>shine(m,k), gold=m=>shine(m,.9);
    s(box(g,wood,0,.98,Z-.12,3.72,1.94,.66,.02)); s(box(g,deep,0,.07,Z-.08,3.86,.14,.78,.02)); s(box(g,wood,0,1.94,Z-.02,3.96,.10,.86,.03)); gold(box(g,GOLD,0,2.005,Z-.01,4.02,.035,.90)); box(g,'#2a120c',0,3.0,Z-.26,3.5,2.0,.06);
    for (const x of [-1.42,-.86,.86,1.42]) { for (const [dx,dy,w,h] of [[0,.56,.44,.02],[0,-.56,.44,.02],[.22,0,.02,1.12],[-.22,0,.02,1.12]]) gold(box(g,GOLD,x+dx,1.06+dy,Z+.22,w,h,.02)); box(g,'#2f5a5e',x,1.06,Z+.212,.42,1.10,.012); curve(g,GOLD,[[x,.66,Z+.225],[x-.10,.92,Z+.23],[x+.09,1.14,Z+.23],[x-.05,1.38,Z+.23],[x+.03,1.5,Z+.225]],.011); for (const [dx,y] of [[-.11,.84],[.12,1.02],[-.10,1.22],[.08,1.40]]) gold(ball(g,GOLD,x+dx,y,Z+.225,.036,.022,.01)); }
    box(g,'#21100a',0,1.16,Z+.18,1.16,.74,.10); for (let m=0;m<2;m++) { box(g,'#f1e6cc',0,.90+m*.07,Z+.36-m*.11,1.02,.024,.15); for (let i=0;i<30;i++) if (![2,6].includes(i%7)) box(g,'#1c1210',-.49+i*.034,.915+m*.07,Z+.33-m*.11,.018,.016,.09); } s(box(g,deep,0,.86,Z+.32,1.16,.06,.30)); for (const q of [-1,1]) { s(box(g,deep,q*.60,1.0,Z+.30,.07,.34,.34,.02)); for (let i=0;i<4;i++) { rod(g,'#1c1210',[q*.50,1.18+i*.085,Z+.2],[q*.50,1.18+i*.085,Z+.28],.010); ball(g,'#f1e6cc',q*.50,1.18+i*.085,Z+.29,.022,.022,.012); } }
    s(box(g,deep,0,1.28,Z+.27,.56,.30,.02)).rotation.x=-.22; box(g,'#f1e3bf',-.13,1.28,Z+.285,.22,.25,.006).rotation.x=-.22; box(g,'#f1e3bf',.12,1.28,Z+.285,.22,.25,.006).rotation.x=-.22;
    const post=(x,h,w=.085)=>{ s(box(g,wood,x,2.02+h/2,Z+.10,w,h,.34)); gold(box(g,GOLD,x,2.02+h/2,Z+.275,.022,h-.1,.012)); }; for (const q of [-1,1]) { post(q*.47,2.28); post(q*1.13,1.78); post(q*1.87,1.78); }
    const cap=(x,y,w,d)=>{ s(box(g,wood,x,y,Z+.06,w,.13,d,.02)); gold(box(g,GOLD,x,y-.085,Z+.06,w+.03,.03,d+.03)); gold(box(g,GOLD,x,y+.085,Z+.06,w+.10,.045,d+.10)); };
    cap(0,4.33,1.06,.82); for (const q of [-1,1]) { cap(q*1.50,3.82,.84,.72); cap(q*.80,3.31,.60,.52); }
    for (const [x,y,w] of [[0,4.18,.40],[-1.5,3.68,.30],[1.5,3.68,.30],[-.8,3.18,.28],[.8,3.18,.28]]) for (const q of [-1,1]) { gold(curve(g,GOLD,[[x+q*w,y-.20,Z+.33],[x+q*w*.92,y-.03,Z+.36],[x+q*w*.5,y+.02,Z+.38],[x+q*w*.18,y-.07,Z+.38],[x+q*w*.34,y-.13,Z+.38]],.017)); gold(ball(g,GOLD,x+q*w*.3,y-.10,Z+.38,.03)); }
    gold(ball(g,GOLD,0,4.20,Z+.40,.055)); s(lathe(g,GOLD,[[0,0],[.10,0],[.07,.05],[.03,.08],[.07,.14],[.10,.22],[.05,.30],[.015,.36],[0,.40]],16),.9).position.set(0,4.42,Z+.06);
    s(box(g,WALNUT,0,.60,Z+.92,1.0,.05,.28)); for (const q of [-1,1]) s(box(g,WALNUT,q*.44,.29,Z+.92,.05,.58,.24));
  }),null]); return join(L);
}
