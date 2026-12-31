/* Een schip uit 1492 in meters: bolle romp, hoge kastelen voor en achter, volle zeilen van ongebleekt doek. Boeg naar +x, waterlijn op y = 0.
   Vier maten: 0 = van dichtbij met tuig, 3 = een stipje aan de kim. En de kade waar het allemaal begint. Glans 1 = zeildoek (daar schijnt de zon doorheen). */
import * as THREE from 'three';
import { join, orb, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';

const mix=(a,b,k)=>a+(b-a)*k, LEN=20, KEEL=-1.7, WOOD='#8f5c36', DARK='#3d2618', PALE='#b98a58', ROPE='#4a3826', CLOTH={ gloss:1 };
const beam=u=>u<.5?mix(2.1,3.4,Math.sin(u*Math.PI)):3.4*Math.sqrt(Math.max(0,1-((u-.5)/.5)**2.5));
export const sheer=u=>2.1+(u<.45?2.3*((.45-u)/.45)**2:2.1*((u-.45)/.55)**2.2);
const belly=f=>f<.42?.16+.84*Math.sin(f/.42*Math.PI/2):1-.13*smooth(.5,1,f);
const longOf=(u,y)=>-LEN/2+LEN*u+(u>.68?((u-.68)/.32)**2*Math.max(-1,y)*.52:0)-(u<.12?(1-u/.12)*Math.max(0,y)*.16:0);
export const place=(u,f,top=sheer(u))=>{ const y=KEEL+(top-KEEL)*f; return [longOf(u,y),y,beam(u)*belly(f)]; };
const tone=new THREE.Color();
// Een vel uit rijen punten [x,y,z,kleur].
function sheet(rows,flip) {
  const pos=[], tint=[], idx=[], m=rows[0].length; rows.forEach((r,i)=>r.forEach(([x,y,z,c],j)=>{ pos.push(x,y,z); tone.set(c); tint.push(tone.r,tone.g,tone.b); if (i&&j) { const a=(i-1)*m+j-1, b=i*m+j-1; flip?idx.push(a,a+1,b,a+1,b+1,b):idx.push(a,b,a+1,a+1,b,b+1); } }));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const many=(n,f)=>Array.from({ length:n+1 },(_,i)=>f(i/n,i));
export const bar=(a,b,r,color,sides=6,top=r)=>{ const p=V(...a), d=V(...b).sub(p), l=d.length(); return [new THREE.CylinderGeometry(top,r,l,sides,1,sides<5).applyMatrix4(new THREE.Matrix4().compose(p.addScaledVector(d,.5),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),V(1,1,1))),color]; };

const AFT=.35, FORE=.80, aft=u=>mix(6.7,5.6,u/AFT); // bovenkant van het achterkasteel
const MASTS=[{ x:-.6,y:20.5,r:.27 },{ x:6.6,y:14.2,r:.18 },{ x:-7.2,y:13.4,r:.15 }];
const SAILS=[ // mast, hoogte van de ra, breed boven en onder, hoog, bolling
  { x:-.1,y:14.4,a:9.6,b:12.2,h:9.6,f:3.3 },{ x:7.0,y:11.3,a:6.4,b:8.0,h:6.4,f:2.2 },{ x:-.3,y:19.0,a:3.8,b:6.6,h:3.5,f:1.1 }];

function canvas(L,[n,m]) {
  for (const s of SAILS) { if (m<4&&s.h<4) continue; L.push([sheet(many(n,v=>many(m,q=>{ const e=q*2-1, k=Math.sin(Math.PI*Math.min(1,.10+v*.76))*(1-.72*e*e), up=.95*v**3*(1-e*e); return [s.x+.35+s.f*k,s.y-s.h*v+up,e*mix(s.a,s.b,v)/2*(1-.05*Math.sin(Math.PI*v)),'#efe0bf']; }))),null,CLOTH]); }
  // Latijnzeil achterop: driehoek aan een lange schuine ra.
  L.push([sheet(many(n,v=>many(m,q=>{ const A=[-3.6,6.4], B=[-11.4,15.2], C=[-11.2,7.6], a=[mix(A[0],B[0],v),mix(A[1],B[1],v)], b=[mix(A[0],C[0],v),mix(A[1],C[1],v)]; return [mix(a[0],b[0],q),mix(a[1],b[1],q),.12+1.25*Math.sin(Math.PI*v)*Math.sin(Math.PI*Math.min(1,.1+q*.8))*(.5+.5*v),'#e9d6b0']; }))),null,CLOTH]);
}
function body(L,N,M,castles) {
  const color=(u,y,f,top)=>{ const under=top-y; if (y<.25) return '#5b4636'; for (const d of [.10,.95,1.75]) if (Math.abs(under-d)<.10) return DARK; return f>.9?'#a26a3e':f>.6?WOOD:'#7c4d2d'; };
  for (const s of [1,-1]) L.push([sheet(many(N,u=>{ const t=u, top=castles?sheer(t):t<AFT+.05?6.0:t>FORE?5.4:sheer(t); return many(M,f=>{ const [x,y,z]=place(t,f,top); return [x,y,z*s,color(t,y,f,top)]; }); }),s<0),null]);
  { const top=castles?sheer(0):6.0; L.push([sheet(many(Math.min(M,6),f=>{ const [x,y,z]=place(0,f,top); return [[x,y,z,WOOD],[x,y,-z,WOOD]]; })),null]); }
  if (!castles) { L.push([sheet(many(N,u=>{ const t=Math.min(.99,u), y=(t<AFT+.05?5.3:t>FORE?4.8:sheer(t)-.7), [x,,z]=place(t,.95); return [[x,y,z,'#9a7450'],[x,y,-z,'#9a7450']]; }),true),null]); }
}
function castle(L) {
  // Dek, met een lichte rand.
  L.push([sheet(many(26,u=>{ const t=.01+.97*u, y=sheer(t)-.85, [x,,z]=place(t,.9); return [[x,y,z*.97,'#8d6845'],[x,y,-z*.97,'#8d6845']]; }),true),null]);
  for (const s of [1,-1]) {
    L.push([sheet(many(8,q=>{ const u=q*AFT, [x,y,z]=place(u,1), H=aft(u); return many(8,f=>[x-.02,mix(y,H,f),s*(z+.05)*mix(1,.90,f),f>.93?PALE:f>.70?'#7e3226':f>.60?PALE:f>.30?WOOD:'#7c4d2d']); }),s<0),null]);
    for (let i=0; i<=9; i++) { const u=i/9*(AFT-.01), [x,,z]=place(u,1), H=aft(u); L.push(bar([x,H-.1,s*(z+.05)*.9],[x,H+.75,s*(z+.05)*.88],.045,PALE,4)); }
    for (const e of [0,.42]) L.push([wire(many(8,q=>{ const u=q*AFT, [x,,z]=place(u,1); return [x,aft(u)+.33+e,s*(z+.05)*.885]; }),.05,4,10),PALE]);
    // Verschansing midscheeps en huidknieën: rechtopstaande balken op de romp.
    for (let i=0; i<7; i++) { const u=.40+i*.062, a=place(u,1), b=place(u,.52), c=place(u,.75); L.push(bar([a[0],a[1],s*(a[2]+.05)],[c[0],c[1],s*(c[2]+.09)],.085,DARK,4),bar([c[0],c[1],s*(c[2]+.09)],[b[0],b[1],s*(b[2]+.05)],.085,DARK,4)); }
    L.push([wire(many(12,q=>{ const [x,y,z]=place(.36+q*.46,1); return [x,y+.04,s*z]; }),.09,5,18),PALE]);
    L.push([wire(many(20,q=>{ const [x,y,z]=place(q*.985,.80); return [x,y,s*(z+.05)]; }),.10,5,34),DARK],[wire(many(20,q=>{ const [x,y,z]=place(q*.980,.62); return [x,y,s*(z+.05)]; }),.09,5,34),DARK]);
    // Voorkasteel: steekt als een scherpe punt over de boeg.
    const P=[.76,.83,.90,.955].map(u=>{ const p=place(u,1); return [p[0],p[1]-.02,p[2]*1.04]; }); P.push([13.7,4.75,.07]);
    L.push([sheet(P.map(([x,y,z])=>many(5,f=>[x+f*.12,mix(y,y+1.75,f),s*z*mix(.9,1,f),f>.9?PALE:f>.55?'#7e3226':f>.4?PALE:WOOD])),s<0),null]); L.push([wire(P.map(([x,y,z])=>[x+.12,y+2.35,s*z]),.05,4,14),PALE]); for (let i=0; i<9; i++) { const q=i/9*4, k=Math.floor(q), e=q-k, p=P[k].map((v,j)=>mix(v,P[k+1][j],e)); L.push(bar([p[0]+.12,p[1]+1.7,s*p[2]],[p[0]+.12,p[1]+2.36,s*p[2]],.04,PALE,4)); }
    if (s>0) L.push([sheet(P.map(([x,y,z])=>[[x+.1,y+1.35,z,'#8d6845'],[x+.1,y+1.35,-z,'#8d6845']]),true),null],[sheet(P.map(([x,y,z])=>[[x,y,z*.9,DARK],[x,y,-z*.9,DARK]])),null]);
    // Anker aan de boeg.
    const [ax,ay,az]=place(.80,.86); L.push(bar([ax,ay+.7,s*(az+.25)],[ax+.1,ay-1.1,s*(az+.25)],.07,'#26221f',6),[wire([[ax-.62,ay-.6,s*(az+.27)],[ax-.3,ay-1.05,s*(az+.27)],[ax+.1,ay-1.18,s*(az+.27)],[ax+.5,ay-1.05,s*(az+.27)],[ax+.8,ay-.6,s*(az+.27)]],.07,5,14),'#26221f'],bar([ax-.55,ay+.62,s*(az+.05)],[ax+.55,ay+.62,s*(az+.45)],.09,WOOD,5));
  }
  L.push([bake((g,{ box,ball,disc,rod })=>{
    const x0=longOf(0,4), w=place(0,1)[2]; // spiegel, deur, luik, bootje op het dek, lantaarn, roer
    box(g,'#8d6845',-6.9,5.05,0,6.6,.14,4.3); box(g,WOOD,-3.2,4.1,0,.16,2.4,5.6); box(g,DARK,-3.1,3.6,.9,.06,1.6,.85); box(g,WOOD,x0+.1,5.2,0,.16,2.9,w*1.85); box(g,'#7e3226',x0+.0,5.9,0,.12,.55,w*1.72); box(g,DARK,x0-.35,1.6,0,.7,5.4,.2);
    for (const z of [-.95,.95]) { box(g,PALE,x0-.02,4.85,z,.12,.86,.74); shine(box(g,'#ffcf7a',x0-.05,4.85,z,.12,.62,.5),.3); }
    box(g,'#6a452a',2.2,1.75,0,2.2,.4,2.0); for (let i=0; i<4; i++) box(g,'#a07a50',1.4+i*.54,2.0,0,.44,.08,1.9); ball(g,'#7c5232',4.0,2.0,-1.5,.85,.42,.5); ball(g,'#9a6a3e',4.6,1.9,1.5,.42,.5,.42); ball(g,'#7c5232',5.3,2.0,1.1,.42,.5,.42);
    rod(g,DARK,[x0+.1,7.2,0],[x0-.35,7.9,0],.06); shine(disc(g,'#ffc765',x0-.35,8.2,0,.22,.55,.28,8),.3); disc(g,DARK,x0-.35,8.55,0,.31,.2,.05,8);
  }),null]);
}
export function ship(level) {
  const L=[], near=level===0, sides=near?10:level===1?4:3;
  body(L,[34,12,5,3][level],[16,5,2,1][level],near); if (near) castle(L);
  if (level===1) L.push([sheet([[-10.7,5.6,2.1],[-3.4,5.0,3.1]].map(([x,y,z])=>[[x,y,z,'#8d6845'],[x,y,-z,'#8d6845']]),true),null]);
  if (level<2) L.push([wire(many(8,f=>{ const [x,y]=place(1,f); return [x+.03,y,0]; }),near?.17:.2,near?6:3,near?12:4),DARK]);
  canvas(L,[[14,12],[5,4],[2,2],[1,1]][level]);
  if (level===3) return join(L);
  MASTS.forEach((m,i)=>{ L.push(bar([m.x,1.2,0],[m.x-.012*m.y,m.y,0],m.r*(level===2?1.5:1),WOOD,sides,m.r*.5)); });
  if (level===2) return join(L);
  for (const s of SAILS) L.push(bar([s.x+.25,s.y+.06,0],[s.x+.25,s.y+.06,s.a/2+.6],.13,DARK,near?6:3,.06),bar([s.x+.25,s.y+.06,0],[s.x+.25,s.y+.06,-s.a/2-.6],.13,DARK,near?6:3,.06));
  L.push(bar([-3.3,6.0,.1],[-11.8,15.7,.1],.11,DARK,near?6:3,.05),bar([10,4.6,0],[16.6,8.2,0],.17,WOOD,near?8:3,.08));
  // Kraaiennest.
  L.push([new THREE.CylinderGeometry(.98,.62,.95,near?14:6,1,true).translate(-.82,15.6,0),'#9a6a3e'],[new THREE.CylinderGeometry(.62,.62,.05,near?14:6).translate(-.82,15.15,0),WOOD]); if (near) L.push([new THREE.TorusGeometry(.98,.06,5,20).rotateX(Math.PI/2).translate(-.82,16.08,0),PALE]);
  const line=(a,b,r=.028)=>L.push(bar(a,b,near?r:r*2.2,ROPE,3));
  line([-.8,16,0],[6.5,13.8,0]); line([6.5,13.6,0],[16.4,8.1,0]); line([-.85,20.2,0],[6.4,14,0]); line([-7.3,13,0],[-.8,15.2,0]);
  if (near) { // want met weeflijnen, schoten en brassen
    for (const s of [-1,1]) { for (const [mx,my,u0,k] of [[-.8,14.9,.40,6],[6.5,12.6,.74,4],[-7.3,11.8,.05,3]]) { const T=[mx,my,s*.3], P=many(k-1,q=>{ const u=u0+q*.021*k, p=place(clamp(u,0,.95),1); return [p[0],u<AFT?aft(u):p[1]+(u>FORE-.03?1.2:.05),s*(p[2]+.16)]; }); P.forEach(p=>line(p,T,.034)); const steps=Math.round((my-P[0][1])/.62); for (let i=1; i<steps; i++) { const q=i/steps, at=p=>p.map((v,e)=>mix(v,T[e],q)); line(at(P[0]),at(P.at(-1)),.016); } }
      for (const S of SAILS.slice(0,2)) { line([S.x+.6+S.f*.6,S.y-S.h+.1,s*S.b/2],[S.x-6,S.x>3?3.2:5.4,s*2.9],.03); line([S.x+.25,S.y,s*(S.a/2+.5)],[S.x-7,S.x>3?9:7.2,s*.9],.022); } }
    L.push([orb(-.86,20.6,0,.16),'#d8a64c'],[orb(6.43,14.3,0,.12),'#d8a64c']);
  }
  return join(L);
}

/* ---------- de kade ---------- : planken naar +z, het water achter de rand (z < -1.6), dek op y = 0 */
export const EDGE=-1.55, SIDE=-1.75;
export function quay() {
  return bake((g,{ box,disc,rod,curve,ball,ring })=>{
    let x=SIDE; for (let i=0; i<36; i++) { const w=.235+.05*rnd(i*3), l=mix(6.6,7.2,rnd(i*5)), m=box(g,['#8d7460','#7d6653','#9b8168','#86705c'][Math.floor(4*rnd(i*7))],x+w/2,-.05-.012*rnd(i*11),EDGE-.16*rnd(i*13)+l/2,w-.016,.09,l,.012); m.rotation.z=(rnd(i*17)-.5)*.012; for (const z of [EDGE+.16,EDGE+2.4]) for (const s of [-1,1]) disc(g,'#3a3230',x+w/2+s*w*.26,.0,z+.02*rnd(i*s+9),.014,.012,.012,7); x+=w; }
    box(g,'#5a4636',3.2,-.25,EDGE+.14,10,.28,.24,.03); box(g,'#4e3c2f',3.2,-.26,2.4,10,.28,.24,.03); box(g,'#5a4636',SIDE+.10,-.24,1.9,.22,.26,6.9,.03);
    for (const [px,pz,y,r] of [[SIDE+.02,EDGE-.05,.62,.155],[SIDE-.02,1.7,.30,.15],[2.9,EDGE-.12,-.2,.15],[5.2,EDGE-.12,-.2,.15]]) { disc(g,'#6a5342',px,y/2-1.4,pz,r*1.08,y+2.8,r,14); disc(g,'#a08a72',px,y+.008,pz,r*.98,.02,r*.94,14); if (y>.4) ring(g,'#33302f',px,y-.12,pz,r*1.03,.018).rotation.x=Math.PI/2; }
  });
}
const twist=(pts,r,color='#c7a26a')=>{ // dik touw: drie strengen om elkaar heen
  const line=new THREE.CatmullRomCurve3(pts.map(p=>V(...p))), len=line.getLength(), n=Math.min(700,Math.ceil(len/(r*1.25))), F=line.computeFrenetFrames(n), out=[]; for (let k=0; k<3; k++) { const pos=[], idx=[], tint=[], S=5; for (let i=0; i<=n; i++) { const p=line.getPointAt(i/n), a=i*.42+k/3*tau, c=p.clone().addScaledVector(F.normals[i],Math.cos(a)*r*.50).addScaledVector(F.binormals[i],Math.sin(a)*r*.50); for (let j=0; j<S; j++) { const b=j/S*tau, d=V().addScaledVector(F.normals[i],Math.cos(b)).addScaledVector(F.binormals[i],Math.sin(b)); pos.push(c.x+d.x*r*.60,c.y+d.y*r*.60,c.z+d.z*r*.60); const l=.86+.2*rnd(i*3+k); tone.set(color).multiplyScalar(l); tint.push(tone.r,tone.g,tone.b); if (i<n) { const q=i*S+j, w=i*S+(j+1)%S; idx.push(q,w,q+S,w,w+S,q+S); } } }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); out.push([g,null]); } return out;
};
export const POST=[-.02,-1.02], TOP=.78; // de paal waar de meeuw op zit
export function* cargo() {
  const [px,pz]=POST, L=[];
  L.push([bake((g,{ disc,ring,ball })=>{ disc(g,'#6f5644',px,.24,pz,.185,1.0,.170,20); disc(g,'#8f7862',px,TOP-.025,pz,.170,.05,.150,20); for (const y of [.12,.66]) { const r=ring(g,'#37322f',px,y,pz,.182,.016); r.rotation.x=Math.PI/2; r.scale.z=2.2; } }),null]);
  // Touw: slagen om de paal, een lijn het water op, en een opgeschoten bos ernaast.
  const wrap=many(44,q=>{ const a=q*tau*3.2+2.2; return [px+Math.cos(a)*.222,.27+q*.23+.012*Math.sin(a*2),pz+Math.sin(a)*.222]; }); L.push(...twist(wrap,.036)); yield;
  L.push(...twist([[px-.12,.50,pz-.20],[px-.7,.40,pz-1.0],[px-2.0,-.05,pz-2.8],[px-4.4,-.62,pz-6.2],[px-8.5,-.95,pz-12],[px-13,-.9,pz-19]],.036)); yield;
  const cx=.92, cz=.02, spiral=[]; for (let i=0; i<=150; i++) { const a=i/16*tau, lap=i/16, layer=Math.floor(lap/3.2), q=(lap%3.2)/3.2, r=layer%2?mix(.20,.40,q):mix(.42,.20,q); spiral.push([cx+Math.cos(a)*(r+.012*Math.sin(a*3+layer)),.038+layer*.066+.008*Math.sin(a*5),cz+Math.sin(a)*(r+.010*Math.cos(a*2))]); } spiral.push([cx+.42,.15,cz+.30],[cx+.55,.05,cz+.52],[cx+.42,.038,cz+.86],[cx+.10,.038,cz+1.00],[cx-.24,.038,cz+.92],[cx-.50,.038,cz+1.10]); L.push(...twist(spiral,.036)); yield;
  // Tonnen: een staat, een ligt met de bodem naar ons toe.
  const cask=(tint)=>{ const pts=many(14,q=>{ const e=q*2-1; return new THREE.Vector2(.335-.075*e*e,q*.92); }), G=new THREE.LatheGeometry(pts,26), c=[], p=G.attributes.position; for (let i=0; i<p.count; i++) { const k=Math.floor((Math.atan2(p.getX(i),p.getZ(i))/tau+1)*13); tone.set(tint).multiplyScalar(.78+.34*rnd(k*3+1)); c.push(tone.r,tone.g,tone.b); } G.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); const P=[[G,null]]; for (const y of [.06,.26,.66,.86]) { const e=y/.92*2-1; P.push([new THREE.CylinderGeometry(.340-.075*e*e,.340-.075*e*e,.055,26,1,true).translate(0,y,0),'#3a3533',{ gloss:.35 }]); } for (const y of [.035,.885]) { P.push([new THREE.CylinderGeometry(.262,.262,.02,22).translate(0,y,0),'#a67f58']); for (let i=-2; i<3; i++) P.push([new THREE.BoxGeometry(.006,.022,.5*Math.sqrt(1-(i/3)**2)).translate(i*.095+.045,y+(y>.5?.001:-.001),0),'#4c3626']); } return P; };
  const put=(P,m)=>L.push(...P.map(([g,...r])=>[g.applyMatrix4(m),...r])), at=(x,y,z,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1));
  put(cask('#a8794c'),at(1.92,0,-.98,0,.4)); yield; put(cask('#9a6c42'),at(1.98,.335,.52,-Math.PI/2,-.30)); L.push([new THREE.BoxGeometry(.12,.10,.3).rotateY(-.3).translate(1.60,.045,.30),'#6a4d35'],[new THREE.BoxGeometry(.12,.10,.3).rotateY(-.3).translate(2.26,.045,.18),'#6a4d35']); yield;
  L.push([bake((g,{ box,rod,disc,ball,curve })=>{ // kist met een zeekaart, en een net met kurken
    const k=new THREE.Group(); g.add(k); k.position.set(2.95,0,-.42); k.rotation.y=-.42; box(k,'#7a5638',0,.03,0,.92,.05,.62); for (const s of [-1,1]) { for (let i=0; i<3; i++) { box(k,['#94694a','#a37652','#8a6144'][i],0,.12+i*.205,s*.32,1.0,.19,.035,.01); box(k,['#8a6144','#94694a','#a37652'][i],s*.48,.12+i*.205,0,.035,.19,.62,.01); } for (const q of [-1,1]) box(k,'#6e4d34',s*.44,.33,q*.345,.09,.66,.03,.01); }
    box(k,'#4a3626',0,.5,0,.92,.02,.6); for (const [x,z,a,c] of [[-.20,.02,.12,'#ead9b4'],[.02,.12,-.22,'#dcc594'],[.20,-.02,.10,'#f0e2c2']]) { rod(k,c,[x,.40,z],[x+a*.9,.96,z-.10],.048); rod(k,'#7e3226',[x+a*.50,.711,z-.056],[x+a*.56,.748,z-.062],.052); }
    for (let i=0; i<11; i++) { const a=i*1.3; ball(g,['#c98d4e','#b9783c'][i%2],2.62+.75*rnd(i*3)-.2,.05+.03*rnd(i),1.02+.55*rnd(i*5),.052,.040,.052); }
  }),null]); yield;
  const net=[]; for (let i=0; i<26; i++) { const a=rnd(i*3)*tau, b=a+1.6+rnd(i)*1.4, R=.44, h=.10+.14*rnd(i*7), p=q=>[2.78+Math.cos(q)*R*(.6+.4*rnd(i*11)),.02,1.30+Math.sin(q)*R*.62]; const A=p(a), B=p(b); net.push([wire([A,[(A[0]+B[0])/2+.1*(rnd(i*13)-.5),h,(A[2]+B[2])/2],B],.0075,3,9),i%4?'#5f7d78':'#86a096']); } L.push(...net);
  return join(L);
}
// Scheepslantaarn: ijzeren kooi en een kaars. Het glas gloeit in het beeld zelf.
export const lantern=()=>bake((g,{ disc,rod,ring,curve })=>{ disc(g,'#2f2a28',0,.02,0,.105,.04,.10,12); disc(g,'#2f2a28',0,.335,0,.11,.03,.10,12); disc(g,'#2f2a28',0,.39,0,.10,.09,.03,12); for (let i=0; i<6; i++) { const a=i/6*tau; rod(g,'#2f2a28',[Math.cos(a)*.088,.03,Math.sin(a)*.088],[Math.cos(a)*.088,.33,Math.sin(a)*.088],.007); } curve(g,'#2f2a28',[[-.05,.42,0],[-.06,.50,0],[0,.55,0],[.06,.50,0],[.05,.42,0]],.007); disc(g,'#efe3c4',0,.10,0,.028,.13,.026,10); });
/* Vliegende meeuw, neus naar +z, vleugels langs x: de slag gebeurt in de shader (x is de afstand tot het lijf). */
export function glider() {
  const pos=[], tint=[], idx=[], put=(x,y,z,c)=>{ pos.push(x,y,z); tone.set(c); tint.push(tone.r,tone.g,tone.b); return pos.length/3-1; };
  const rows=[[-.24,.012,.0],[-.14,.045,.01],[.0,.075,.015],[.12,.055,.03],[.20,.038,.045],[.25,.008,.035]]; rows.forEach(([z,r,y],i)=>{ for (let j=0; j<6; j++) { const a=j/6*tau; put(Math.cos(a)*r,y+Math.sin(a)*r*.9,z,i>4?'#e8a63a':Math.sin(a)>.5?'#dfe5ea':'#fbf8f0'); if (i) { const p=(i-1)*6+j, q=(i-1)*6+(j+1)%6; idx.push(p,q,p+6,q,q+6,p+6); } } });
  const tail=[put(0,.0,-.18,'#ffffff'),put(-.075,0,-.36,'#ffffff'),put(.075,0,-.36,'#ffffff')]; idx.push(...tail);
  for (const s of [-1,1]) { const W=[[.04,.09,-.08],[.22,.13,-.05],[.42,.10,-.06],[.60,.02,-.09],[.74,-.08,-.13]], a=[]; W.forEach(([x,f,b],i)=>{ a.push([put(s*x,.02,f,'#c3ccd4'),put(s*x,.02,b,i>2?'#2c3036':'#f3f4f2')]); if (i) idx.push(a[i-1][0],a[i][0],a[i-1][1],a[i][0],a[i][1],a[i-1][1]); }); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(tint,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
