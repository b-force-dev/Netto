/* Een antieke balans op een marktkraam. Links leunt een telefoon tegen de ketting, rechts liggen hazelnoten van precies één gram, op ware grootte.
   Eén noot, een schaal vol, een toonbank vol, en daarna groeit er op het plein een berg. De balans blijft zacht wiegen; hij verklapt niets. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit, lens, shadows } from './optics.js';
import { EDGE, GROUND, LAMP, market, sack } from './nightmarket.js';

const ARM=14.6, PIVOT=38.4, DROP=27.2, PAN=9.2, DEEP=3.2, NUT=.60, GRAM=1.42, LAYER=4.2; // GRAM: ruimte in cm³ die een losse noot inneemt
const BRASS='#e0a23c', PALE='#ffd884', WOOD='#6b2f1c', DARK='#43190f', mix=(a,b,k)=>a+(b-a)*k;

/* ---------- de balans ---------- */
const stand=()=>bake((g,{ box,disc,lathe,ball,rod,plate })=>{
  shine(box(g,DARK,0,.9,0,24,1.4,15.4,.5),.35); shine(box(g,WOOD,0,2.9,0,21.6,3.2,13.4,.5),.42); shine(box(g,DARK,0,4.75,0,23,.7,14.6,.34),.4); shine(box(g,WOOD,0,5.3,0,19,.7,11.4,.3),.45);
  for (const x of [-11,11]) for (const z of [-6.6,6.6]) shine(ball(g,BRASS,x,.35,z,1,.6,1),.9);
  shine(box(g,'#7a3a22',0,2.95,6.78,8.6,2.2,.3,.12),.45); shine(ball(g,BRASS,0,2.95,7.25,.5,.5,.42),1); shine(disc(g,BRASS,0,2.95,6.98,.72,.12,.6,20),1).rotation.x=Math.PI/2;
  shine(lathe(g,BRASS,[[0,5.6],[4.4,5.6],[4.5,6.0],[3.9,6.4],[2.3,7.0],[1.5,8.1],[1.25,9.2],[1.7,9.9],[1.75,10.4],[1.2,11.0],[.95,12.5],[1.02,20],[.92,28],[.86,33.6],[1.35,34.1],[1.4,34.6],[.9,35.2],[.8,36.6],[1.2,37.1],[1.2,39.4],[.75,40],[.6,41.2],[1.15,42.2],[1.25,43.1],[.9,44.1],[.3,44.7],[.12,45.8],[0,46]],40),1);
  // Ivoren plaatje waar de wijzer voor langs gaat, met streepjes zonder getallen.
  const dial=shine(plate(g,'#efe2c2',Array.from({ length:17 },(_,i)=>{ const a=(i-8)*.052; return [Math.sin(a)*13.6,38.4-Math.cos(a)*13.6]; }).concat(Array.from({ length:17 },(_,i)=>{ const a=(8-i)*.052; return [Math.sin(a)*11.2,38.4-Math.cos(a)*11.2]; })),.12,.05),.2); dial.position.z=1.15;
  for (let i=-6; i<=6; i++) { const a=i*.058; rod(g,'#3a2418',[Math.sin(a)*(i%3?12.6:12.1),38.4-Math.cos(a)*(i%3?12.6:12.1),1.26],[Math.sin(a)*13.2,38.4-Math.cos(a)*13.2,1.26],.05); }
});
const beam=()=>bake((g,{ plate,disc,ball,rod,curve,ring })=>{
  const up=[], low=[]; for (let i=0; i<=40; i++) { const x=(i/20-1)*ARM, q=Math.abs(x)/ARM, rise=.9*Math.sin(q*Math.PI)*.8, w=.34+1.05*(1-q)**1.4; up.push([x,rise+w]); low.unshift([x,rise-w*.75]); } shine(plate(g,BRASS,[...up,...low],.42,.14),1);
  for (const s of [-1,1]) { shine(ball(g,PALE,s*ARM,.1,0,.62,.62,.62),1); curve(g,BRASS,[[s*3.0,1.8,0],[s*4.6,3.0,0],[s*6.4,2.9,0],[s*6.7,1.9,0],[s*5.8,1.6,0]],.17); shine(g.children.at(-1),1); shine(ring(g,PALE,s*ARM,-.75,0,.52,.13),1).rotation.y=Math.PI/2; }
  shine(disc(g,PALE,0,0,.1,1.15,2.5,1.15,28),1).rotation.x=Math.PI/2; shine(ball(g,BRASS,0,0,1.45,.5,.5,.3),1); shine(rod(g,PALE,[0,-.6,1.5],[0,-11.6,1.5],.13),.9); shine(ball(g,PALE,0,-7.2,1.5,.34,.8,.16),1); shine(ball(g,BRASS,0,2.0,0,.7,1.0,.5),1);
});
const FEET=[[Math.sin(1.34),Math.cos(1.34)],[-Math.sin(1.34),Math.cos(1.34)],[0,-1]]; // waar de kettingen aan de schaal zitten
const bowl=r=>-DEEP*Math.max(0,1-(r/PAN)**2)**.8;
// Nul is de rand van de schaal; de haak zit op DROP.
const pan=()=>bake((g,{ lathe,ring,ball,group })=>{
  const inside=[], out=[]; for (let i=0; i<=18; i++) { const r=PAN*i/18; inside.push([r,bowl(r)]); out.unshift([r,bowl(r)-.20]); } shine(lathe(g,BRASS,[[0,-DEEP-.2],...out.reverse(),[PAN+.12,-.12]],64),.9); shine(lathe(g,PALE,inside.reverse(),64),.82); shine(lathe(g,PALE,[[PAN-.05,-.16],[PAN+.26,-.10],[PAN+.34,.10],[PAN+.18,.28],[PAN-.05,.16]],64),1); shine(ball(g,BRASS,0,-DEEP-.35,0,.9,.5,.9),1);
  const link=new THREE.TorusGeometry(.40,.105,5,9).scale(.72,1.25,1), top=V(0,DROP-1.6,0), up=V(0,1,0); for (const [x,z] of FEET) { const a=V(x*PAN,.35,z*PAN), d=top.clone().sub(a), n=Math.round(d.length()/.78), box=group(g); box.position.copy(a); box.quaternion.setFromUnitVectors(up,d.normalize()); for (let i=0; i<=n; i++) { const m=new THREE.Mesh(link,new THREE.MeshStandardMaterial({ color:PALE })); m.position.y=i*.78; m.rotation.y=i%2*Math.PI/2; box.add(shine(m,1)); } shine(ball(g,PALE,x*PAN,.25,z*PAN,.42),1); }
  shine(ring(g,PALE,0,DROP-1.0,0,.55,.14),1); shine(ball(g,BRASS,0,DROP-1.75,0,.45,.35,.45),1);
});

/* ---------- de telefoon ---------- : 7,2 bij 14,8 cm, een eigen ontwerp */
function pane(w,h,r) { const s=new THREE.Shape(), a=w/2, b=h/2; s.moveTo(-a+r,-b); s.lineTo(a-r,-b); s.absarc(a-r,-b+r,r,-tau/4,0); s.lineTo(a,b-r); s.absarc(a-r,b-r,r,0,tau/4); s.lineTo(-a+r,b); s.absarc(-a+r,b-r,r,tau/4,tau/2); s.lineTo(-a,-b+r); s.absarc(-a+r,-b+r,r,tau/2,tau*.75); return s; }
const sheet=(w,h,r)=>{ const g=new THREE.ShapeGeometry(pane(w,h,r),12), { position:p,uv }=g.attributes; for (let i=0; i<p.count; i++) uv.setXY(i,p.getX(i)/w+.5,p.getY(i)/h+.5); return g; };
function wallpaper() { // een meer bij zonsopkomst
  const c=document.createElement('canvas'), W=c.width=320, H=c.height=660, x=c.getContext('2d'), s=x.createLinearGradient(0,0,0,H*.62); [[0,'#2a3f9c'],[.35,'#7d63c4'],[.68,'#f58ba0'],[1,'#ffd49a']].forEach(q=>s.addColorStop(...q)); x.fillStyle=s; x.fillRect(0,0,W,H); const q=x.createRadialGradient(206,372,4,206,372,150); q.addColorStop(0,'#fff6d8'); q.addColorStop(.2,'#ffe9b8cc'); q.addColorStop(1,'#ffd49a00'); x.fillStyle=q; x.fillRect(0,0,W,H*.64);
  const hill=(y,a,f,p,col)=>{ x.fillStyle=col; x.beginPath(); x.moveTo(0,H*.64); for (let i=0; i<=W; i+=4) x.lineTo(i,y+a*(noise(i*f+p,1,2)-.5)*2+a*.4*(noise(i*f*3.3+p,4,2)-.5)); x.lineTo(W,H*.64); x.fill(); }; hill(356,46,.012,3,'#b77fb4'); hill(386,34,.018,9,'#7c5aa0'); hill(408,20,.03,21,'#46407f');
  const w=x.createLinearGradient(0,H*.64,0,H); [[0,'#f3a9a4'],[.3,'#a878b8'],[1,'#24306f']].forEach(q=>w.addColorStop(...q)); x.fillStyle=w; x.fillRect(0,H*.64,W,H); for (let i=0; i<70; i++) { const y=H*.645+(i/70)**1.5*H*.34, l=10+60*rnd(i); x.fillStyle=`rgba(255,226,190,${.30*(1-i/80)})`; x.fillRect(206-l/2+(rnd(i+9)-.5)*50*(i/30),y,l,1.4+i*.03); }
  x.fillStyle='#05060a'; x.beginPath(); x.roundRect(W/2-34,17,68,19,10); x.fill(); x.fillStyle='#ffffffd0'; x.beginPath(); x.roundRect(W/2-52,H-15,104,5,3); x.fill(); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
function phone(parent,{ mesh,group },skin) {
  const W=7.16, H=14.76, D=.78, R=1.2, all=group(parent), rim=new THREE.ExtrudeGeometry(pane(W-.2,H-.2,R-.1),{ depth:D-.2,bevelEnabled:true,bevelSize:.1,bevelThickness:.1,bevelSegments:4,curveSegments:14 }).translate(0,0,-(D-.2)/2);
  const metal=mesh(all,bake((g)=>{ g.add(shine(new THREE.Mesh(rim,new THREE.MeshStandardMaterial({ color:'#9fc4d6' })),.95)); for (const [x,y,h] of [[W/2,2.4,1.9],[-W/2,3.6,1.0],[-W/2,2.2,1.0]]) { const b=shine(new THREE.Mesh(new THREE.BoxGeometry(.12,h,.26),new THREE.MeshStandardMaterial({ color:'#86aabd' })),.9); b.position.set(x,y,0); g.add(b); } }),skin); metal.castShadow=true;
  mesh(all,sheet(W-.16,H-.16,R-.08),new THREE.MeshBasicMaterial({ color:'#05060a' }),0,0,D/2+.012); const glass=new THREE.MeshBasicMaterial({ map:wallpaper(),color:'#f4f4f4' });
  glass.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvQ=uv;'); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vQ;').replace('#include <opaque_fragment>','{ float k=vQ.x*.55+vQ.y; outgoingLight+=vec3(.95,.86,.76)*(.10*smoothstep(1.0,1.02,k)*smoothstep(1.34,1.32,k)+.06*smoothstep(1.36,1.38,k)*smoothstep(1.44,1.42,k)); }\n#include <opaque_fragment>'); };
  mesh(all,sheet(W-.58,H-.58,R-.29),glass,0,0,D/2+.03); return all;
}

/* ---------- hazelnoten ---------- */
export function nut(sides,rows) { // een druppel met een lichte onderkant en streepjes naar de punt
  const pos=[], col=[], glo=[], idx=[], a=new THREE.Color('#b5662c'), b=new THREE.Color('#7a3a17'), pale=new THREE.Color('#e3bd86'), c=new THREE.Color();
  for (let i=0; i<=rows; i++) for (let j=0; j<=sides; j++) { const v=i/rows, e=j/sides*tau, th=v*Math.PI, r=Math.sin(th)*(1-.10*Math.cos(th))*NUT, y=(Math.cos(th)*(1+.20*Math.max(0,Math.cos(th))**5)*1.06)*NUT; pos.push(Math.sin(e)*r,y,Math.cos(e)*r); c.copy(a).lerp(b,sides>9?.65*noise(Math.sin(e)*4+3,v*1.3,Math.cos(e)*4+3)+.15*(j%2):.35); if (v>.74) c.lerp(pale,smooth(.74,.80,v)); if (v<.12) c.lerp(pale,.45); col.push(c.r,c.g,c.b); glo.push(v>.75?.05:.34); if (i<rows&&j<sides) { const p=i*(sides+1)+j, q=p+sides+1; if (i) idx.push(p,q,p+1); if (i<rows-1) idx.push(p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); for (const [k,d,n] of [['position',pos,3],['color',col,3],['aGloss',glo,1]]) g.setAttribute(k,new THREE.Float32BufferAttribute(d,n)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* Noten vallen één voor één op het laagste vrije plekje, tot de kop op de schaal net niet afrolt. Zo klopt de stapel bij elk getal. */
const FILL=(()=>{ let list; return ()=>{ if (list) return list; list=[]; const cells=new Map(), S=NUT*2, D=S*.97, key=(x,z)=>Math.floor(x/S)*64+Math.floor(z/S), limit=r=>(PAN-r)*.60+.25; let seed=1;
  for (let fail=0; fail<14&&list.length<900;) { let best=null; for (let t=0; t<26; t++) { const r=Math.sqrt(rnd(seed*1.37+t*7.1))*(PAN-NUT*.9), a=rnd(seed*2.11+t*3.7+40)*tau, x=Math.sin(a)*r, z=Math.cos(a)*r; let y=bowl(r)+NUT*(1+.25*r/PAN); for (let u=-1; u<2; u++) for (let v=-1; v<2; v++) for (const p of cells.get(key(x+u*S,z+v*S))||[]) { const d=(p[0]-x)**2+(p[2]-z)**2; if (d<D*D) y=Math.max(y,p[1]+Math.sqrt(D*D-d)); } if (y-NUT>limit(r)) continue; const cost=y+.10*r; if (!best||cost<best[3]) best=[x,y,z,cost]; } seed++; if (!best) { fail++; continue; } fail=0; list.push(best); const k=key(best[0],best[2]); cells.has(k)?cells.get(k).push(best):cells.set(k,[best]); }
  return list; }; })();
function skinOfNuts() { // van een afstand: een huid vol noten
  const n=512, c=document.createElement('canvas'), h=document.createElement('canvas'); c.width=c.height=h.width=h.height=n; const x=c.getContext('2d'); x.fillStyle='#2a1208'; x.fillRect(0,0,n,n);
  for (let i=0; i<1500; i++) { const X=rnd(i)*n, Y=rnd(i+900)*n, r=11.5+2*rnd(i+4), t=rnd(i+3), a=rnd(i+8)*tau; for (const dx of [0,-n,n]) for (const dy of [0,-n,n]) { const px=X+dx, py=Y+dy; if (px<-20||px>n+20||py<-20||py>n+20) continue; const g=x.createRadialGradient(px-r*.3,py-r*.35,1,px,py,r); const q=t<.33?['#dc9450','#a45a26']:t<.7?['#cb7d3c','#8c4519']:['#b5682f','#733412']; g.addColorStop(0,q[0]); g.addColorStop(.55,q[1]); g.addColorStop(1,'#341508'); x.fillStyle=g; x.beginPath(); x.ellipse(px,py,r,r*(.82+.18*rnd(i+5)),a,0,tau); x.fill(); if (rnd(i+6)<.13) { x.fillStyle='#dab37c'; x.beginPath(); x.ellipse(px+Math.cos(a)*r*.42,py+Math.sin(a)*r*.42,r*.42,r*.34,a,0,tau); x.fill(); } } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t;
}

let shapes;
export function nutScale(root,kit,item) {
  const scene=root.parent, { group,mesh,sign }=kit, u={ uGrit:{ value:grit() } }, glow=glowTexture(); scene.fog=null;
  mood(root,{ sky:.95,skyColor:'#6f8ee6',groundColor:'#5c3524',key:0,rim:1.5,rimColor:'#7aa0ff' }); const [,sun,rim]=scene.children.filter(o=>o.isLight); sun.visible=false; rim.position.set(-6,5,-9);
  const lamp=new THREE.SpotLight('#ffc27a',26000,0,1.02,.7,1.9); lamp.position.copy(LAMP).add(V(0,-3,0)); lamp.target.position.set(0,0,-2); lamp.castShadow=true; lamp.shadow.mapSize.set(1024,1024); lamp.shadow.bias=-.0012; lamp.shadow.normalBias=.12; lamp.shadow.radius=4; Object.assign(lamp.shadow.camera,{ near:18,far:240 }); root.add(lamp,lamp.target);
  const front=new THREE.PointLight('#ffb27a',5200,0,1.8); front.position.set(-34,34,64); root.add(front); // de kraam aan de overkant schijnt ook een beetje mee
  shapes??={ stand:stand(),beam:beam(),pan:pan(),nuts:[nut(12,8),nut(7,5),nut(5,4)],sack:sack(),skin:skinOfNuts() };
  const { skin,roof,lamp:pendant }=market(root,u,glow), all=group(root), cast=m=>{ m.castShadow=m.receiveShadow=true; return m; };
  cast(mesh(all,shapes.stand,skin)); const lever=group(all,0,PIVOT,0); cast(mesh(lever,shapes.beam,skin)); const pans=[-1,1].map(()=>{ const p=group(all); cast(mesh(p,shapes.pan,skin)); return p; });
  const mobile=phone(pans[0],kit,skin); { const lean=.33; mobile.rotation.set(-lean,.0,0); mobile.position.set(0,bowl(1.6)+.35+7.38*Math.cos(lean),1.7-7.38*Math.sin(lean)); }
  if (item.signs) for (const [m,x] of [['+',-8.6],['−',-6.1],['×',6.1],['÷',8.6]]) sign(all,'#d79a3a',m,x,2.95,6.74,1.7,.22);

  const nuts=(cap,shape,parent)=>{ const m=new THREE.InstancedMesh(shape,skin,cap); m.count=0; m.frustumCulled=false; parent.add(cast(m)); return m; }, o=new THREE.Object3D(), tone=new THREE.Color(), shade=(m,i,k)=>m.setColorAt(i,tone.setScalar(.72+.5*rnd(k*3+5)));
  const fill=FILL(), MOST=fill.length, near=nuts(260,shapes.nuts[0],pans[1]), many=nuts(MOST,shapes.nuts[1],pans[1]); for (const m of [near,many]) for (let i=0; i<m.instanceMatrix.count; i++) shade(m,i,i);
  const turn=i=>o.rotation.set(rnd(i+1)*tau,rnd(i+2)*tau,rnd(i+3)*tau);
  // De zak naast de balans is altijd vol.
  const bag=group(all,47,0,-20); bag.rotation.y=.6; cast(mesh(bag,shapes.sack,skin)); const stock=nuts(230,shapes.nuts[1],bag); stock.count=230; stock.castShadow=false; for (let i=0; i<230; i++) { const r=13.2*Math.sqrt((i+.5)/230), a=i*2.399963; o.position.set(Math.sin(a)*r,20.6+2.6*(1-(r/13.2)**2)+.5*rnd(i),Math.cos(a)*r); turn(i); o.updateMatrix(); stock.setMatrixAt(i,o.matrix); shade(stock,i,i+7); }
  // Een paar losse noten op het hout.
  const loose=nuts(5,shapes.nuts[0],all); loose.count=5; [[31,3,1],[33.4,6.2,2],[29.6,-7,3],[36.5,-1,4],[60,4,5]].forEach(([x,z,s],i)=>{ o.position.set(x,NUT*.95,z); turn(s*7); o.updateMatrix(); loose.setMatrixAt(i,o.matrix); shade(loose,i,i); });

  /* ---------- de rest loopt over de toonbank en dan het plein op ---------- */
  const wood=new THREE.MeshStandardMaterial({ map:shapes.skin,roughness:.7 }), W=60, D=36, spread=new THREE.PlaneGeometry(460,150,W,D).rotateX(-Math.PI/2).translate(0,0,EDGE+75), SP=spread.attributes.position, SU=spread.attributes.uv; for (let i=0; i<SP.count; i++) SU.setXY(i,SP.getX(i)/26,SP.getZ(i)/26); shadows(wood);
  const slab=cast(mesh(all,spread,wood)); slab.frustumCulled=false; const TOP=2100, crowd=nuts(TOP,shapes.nuts[2],all); crowd.castShadow=slab.castShadow=false; for (let i=0; i<TOP; i++) shade(crowd,i,i+31);
  const lie=(x,z,R)=>{ const q=Math.hypot((x-ARM),(z-1)*1.05)*(1+.16*(noise(x*.06+9,3,z*.06+9)-.5)), e=Math.max(0,R-q); return Math.min(LAYER*(.86+.28*noise(x*.09,7,z*.09)),e*.55); };
  let shown=-1; function flood(n) { // dikte van de laag op de toonbank
    if (n===shown) return; shown=n; const on=n>0; slab.visible=crowd.visible=on; if (!on) return; const vol=n*GRAM, R=vol<900?Math.cbrt(vol*3/Math.PI/.55):Math.sqrt(vol/LAYER/Math.PI)+LAYER*.9, wide=Math.min(R,270);
    for (let i=0; i<SP.count; i++) { const x=SP.getX(i), z=SP.getZ(i), h=lie(x,z,R); SP.setY(i,h>.9?h-.75:-.8); } SP.needsUpdate=true; spread.computeVertexNormals();
    const count=Math.min(TOP,Math.ceil(n)); let k=0; for (let i=0; i<count; i++) { const r=Math.min(wide,62)*Math.sqrt(rnd(i*1.31+3)), a=rnd(i*2.17+8)*tau, x=ARM*(wide<62?1:.3)+Math.sin(a)*r*1.06, z=1+Math.cos(a)*r; if (z<EDGE+.6||(Math.abs(x)<11.6&&Math.abs(z)<8)) continue; const h=lie(x,z,R); if (h<=0) continue; o.position.set(x,Math.max(NUT*.9,h-.25+.5*rnd(i)),z); turn(i); o.updateMatrix(); crowd.setMatrixAt(k++,o.matrix); } crowd.count=k; crowd.instanceMatrix.needsUpdate=true; }
  // De berg op het plein: een kegel van losse noten met straal 1 en hoogte 1.
  const cone=new THREE.PlaneGeometry(1,1,96,34), CP=cone.attributes.position, CU=cone.attributes.uv; for (let i=0; i<CP.count; i++) { const a=(CU.getX(i))*tau, r=1.12*CU.getY(i), bump=.10*(noise(Math.sin(a)*r*3+5,1,Math.cos(a)*r*3+5)-.5)+.045*(noise(Math.sin(a)*r*9+5,4,Math.cos(a)*r*9+5)-.5); CP.setXYZ(i,Math.sin(a)*r,Math.max(-.02,Math.sqrt((1-r)**2+.012)-.03+bump*Math.min(1,(1.12-r)*4)*(r<1?1:0))-(r>1?(r-1)*2:0),Math.cos(a)*r); CU.setXY(i,Math.sin(a)*r,Math.cos(a)*r+CP.getY(i)*.3); } cone.computeVertexNormals(); { const N=cone.attributes.normal; for (let i=0; i<N.count; i++) if (N.getY(i)<0) N.setXYZ(i,-N.getX(i),-N.getY(i),-N.getZ(i)); }
  const pattern=shapes.skin.clone(), hill=new THREE.MeshBasicMaterial({ map:pattern,side:2 }); hill.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vN, vW;').replace('#include <begin_vertex>','#include <begin_vertex>\nvN=normalize(normal*vec3(.5,1.,.5)); vW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vN, vW;').replace('#include <opaque_fragment>',`{ float key=max(dot(vN,normalize(vec3(.55,.45,.75))),0.), up=vN.y*.5+.5; outgoingLight=outgoingLight*(vec3(2.5,1.62,.86)*key*key*1.35+vec3(.16,.24,.62)*up*.7)+vec3(.006,.008,.03); }\n#include <opaque_fragment>`); };
  const mount=mesh(root,cone,hill); mount.frustumCulled=false; mount.visible=false;

  const view=lens(scene,item,{ near:4,far:16000,room:.95 }); let n=0, count=0, was=0, fall=1, tilt=.155, speed=0, still=false, first=true; const s={ l:0 };
  return { width:6,height:5,dir:[0,.3,1],look:[0,0,0],
    set(v,real) { still=!!real; if (v!==n) { was=v>n?Math.min(MOST,n):0; if (n>MOST||!n) was=Math.min(was,v); fall=0; } n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      // Leeg hangt de telefoon laag. Daarna wiegt de balans; pas bij de onthulling staat hij stil.
      const goal=!n?.150:still?0:.055*Math.sin(t*1.2+.9); if (dt) for (let i=0; i<3; i++) { const h=dt/3; speed+=((goal-tilt)*36-speed*4.2)*h; tilt+=speed*h; } else { tilt=goal; speed=0; }
      lever.rotation.z=tilt; pans.forEach((p,i)=>{ const q=i?1:-1; p.position.set(q*ARM*Math.cos(tilt),PIVOT+q*ARM*Math.sin(tilt)-DROP-.3,0); p.rotation.z=-speed*.05; });
      if (fall<1||n!==count) { fall=dt?Math.min(1,fall+dt*1.7):1; count=n; const c=Math.min(MOST,n), few=c<=260, m=few?near:many; near.visible=few; many.visible=!few; m.count=c; for (let i=0; i<c; i++) { const [x,y,z]=fill[i], late=i<was?1:Math.min(1,Math.max(0,fall*1.8-.8*(i-was)/Math.max(1,c-was))); o.position.set(x,y+(1-late)**2*13,z); turn(i); o.updateMatrix(); m.setMatrixAt(i,o.matrix); } m.instanceMatrix.needsUpdate=true; }
      const lg=n?Math.log10(n):0; s.l+=(lg-s.l)*glide(dt,4); if (Math.abs(lg-s.l)<.002) s.l=lg; const now=s.l===lg?n:10**s.l, over=Math.max(0,now-MOST), full=88000; flood(Math.round(Math.min(over,full)));
      const rest=Math.max(0,now-MOST-full), vol=rest*GRAM, R=Math.cbrt(vol*3/Math.PI/.52), H=R*.52; mount.visible=R>12; mount.scale.set(R,H,R); mount.position.set(R*.12,GROUND,EDGE-20-R*mix(1.02,1.6,smooth(150,900,R))); pattern.repeat.setScalar(Math.max(2,Math.min(R/70,3+R/170)));
      // Steekt de berg boven het zeil uit, dan rolt dat op zodat je hem kunt zien.
      const roll=smooth(7.5,8.1,s.l); roof.scale.z=1-.97*roll; roof.position.z=-69*.97*roll; pendant.forEach(q=>{ q.visible=roll<.5; });
      // Kader: de hele balans; in een smalle strook vooral de telefoon.
      const slim=smooth(.95,.42,view.wide), high=smooth(6.4,9,s.l); view.turn=-.30+.02*Math.sin(t*.2); view.tilt=mix(mix(.25,.16,n?smooth(.3,1.9,s.l):1),.12,high); view.used=0; const right=mix(ARM+PAN,-ARM+PAN+1,slim);
      view.put(-ARM-PAN-.5,9,3); view.put(right,9,3); view.put(mix(0,-9,slim),0,8); view.put(mix(-4,-14,slim),mix(45,36,slim)+6*high,0); if (mount.visible&&H>95&&slim<.5) view.put(mount.position.x,GROUND+H*1.06,mount.position.z); view.put(-ARM,2,8);
    } };
}
