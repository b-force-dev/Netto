// Onderdelen van een vergulde zaal: marmeren wandvak, kroonluchter, kandelaar, plafond, parket, en het licht van de kaarsen. Alles in meters.
// De zaal loopt weg langs -z. De linkerwand staat op x=-W, de rechter op x=W; het gewelf begint op hoogte H.
import * as THREE from 'three';
import { place, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, grit, shadows } from './optics.js';

export const BAY=4.4, W=5.2, H=7.5, TOP=12.3, STEP=BAY*1.5, HALF=1.25, SPRING=4.3, SILL=.66;
const GOLD='#f0b64a', WHITE='#efe2cf', RED='#8c3b2c', GREEN='#3f5a49', WAX='#fff3d6';
// Glans per punt zegt ook welk materiaal het is: 0 mat, .5 marmer, .7 kristal, 1 goud, 2 vlam.
const gold=m=>shine(m,1), stone=m=>shine(m,.5), glass=m=>shine(m,.7), fire=m=>shine(m,2);
const flame=(g,k,x,y,z,s=1)=>fire(k.mesh(g,new THREE.SphereGeometry(1,5,4),'#ffd27a',x,y+.05*s,z)).scale.set(.018*s,.055*s,.018*s);

// Langs een boog: profiel [naar buiten, naar voren], met de rand als pad.
function sweep(half,spring,sill,profile,steps=12) {
  const path=[[-half,sill,-1,-1]]; for (let i=0; i<=steps; i++) { const a=Math.PI*(1-i/steps), c=Math.cos(a), s=Math.sin(a); path.push([c*half,spring+s*half,c,s]); } path.push([half,sill,1,-1]);
  const n=path.length, m=profile.length, pos=[], idx=[]; for (let i=0; i<=n; i++) { const [x,y,u,v]=path[i%n]; for (const [o,z] of profile) pos.push(x+u*o,y+v*o,z); }
  for (let i=0; i<n; i++) for (let j=0; j<m-1; j++) { const a=i*m+j, b=a+m; idx.push(a,b,a+1,b,b+1,a+1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); const f=g.toNonIndexed(); f.computeVertexNormals(); return f;
}
const opening=(half,spring,sill)=>{ const p=new THREE.Path(); p.moveTo(-half,sill); p.lineTo(-half,spring); p.absarc(0,spring,half,Math.PI,0,true); p.lineTo(half,sill); p.closePath(); return p; };
const leaf=(k,g,x,y,z,w,h,lean=.35,turn=0)=>{ const m=gold(k.mesh(g,new THREE.SphereGeometry(1,5,4),GOLD,x,y,z)); m.scale.set(w,h,.035); m.rotation.set(lean,0,turn); return m; };

/* ---------- wandvak: midden op nul, voorkant naar +z ---------- */
export const bay=fine=>bake((g,k)=>{
  const { box,disc,mesh,ball }=k, s=new THREE.Shape([[-BAY/2,0],[BAY/2,0],[BAY/2,H],[-BAY/2,H]].map(p=>new THREE.Vector2(...p))); s.holes.push(opening(HALF,SPRING,SILL));
  stone(mesh(g,new THREE.ShapeGeometry(s,fine?10:5),WHITE)); mesh(g,new THREE.PlaneGeometry(HALF*2+.1,HALF+SPRING-SILL+.1),'#d9c6a4',0,(HALF+SPRING+SILL)/2,-.16);
  gold(mesh(g,sweep(HALF,SPRING,SILL,fine?[[-.01,-.16],[-.01,.05],[.05,.10],[.12,.08],[.17,.02],[.21,.05],[.25,0]]:[[0,-.16],[0,.08],[.2,.06],[.24,0]],fine?14:6),GOLD));
  if (fine) gold(mesh(g,sweep(HALF+.36,SPRING,SILL-.0,[[0,0],[.015,.03],[.045,.03],[.06,0]],12),GOLD));
  // Lambrizering, zuil met vergulde voet en kapiteel.
  stone(box(g,GREEN,0,.24,.05,BAY,.48,.12)); gold(box(g,GOLD,0,.50,.07,BAY,.05,.16)); const x=-BAY/2;
  stone(box(g,WHITE,x,.34,.14,.92,.68,.30)); gold(box(g,GOLD,x,.73,.12,.84,.10,.28)); gold(box(g,GOLD,x,.84,.10,.74,.10,.22)); stone(box(g,RED,x,3.2,.08,.60,4.68,.18));
  if (fine) for (const u of [-.21,.21]) gold(box(g,GOLD,x+u,3.2,.175,.022,4.3,.02));
  gold(box(g,GOLD,x,5.56,.10,.68,.07,.24)); gold(disc(g,GOLD,x,5.83,.07,.30,.46,.42,fine?10:6)).scale.z=.5; gold(box(g,GOLD,x,6.10,.13,.90,.09,.34));
  if (fine) { for (let i=0; i<5; i++) leaf(k,g,x+(i-2)*.145,5.76,.24-.03*Math.abs(i-2),.085,.20); for (let i=0; i<4; i++) leaf(k,g,x+(i-1.5)*.17,5.94,.27-.03*Math.abs(i-1.5),.075,.15,.6); for (const u of [-1,1]) gold(ball(g,GOLD,x+u*.36,5.98,.22,.09,.09,.07)); }
  // Lijst met tandjes en een fries met kransen.
  stone(box(g,WHITE,0,6.28,.08,BAY,.26,.20)); gold(box(g,GOLD,0,6.43,.12,BAY,.05,.28)); stone(box(g,GREEN,0,6.72,.05,BAY,.54,.12)); gold(box(g,GOLD,0,7.03,.14,BAY,.08,.32)); stone(box(g,WHITE,0,7.24,.24,BAY,.14,.52)); gold(box(g,GOLD,0,7.38,.31,BAY,.14,.66));
  if (fine) {
    for (let i=0; i<14; i++) gold(box(g,GOLD,(i-6.5)*BAY/14,7.12,.26,.15,.10,.28)); gold(mesh(g,new THREE.TorusGeometry(.19,.045,5,14),GOLD,0,6.72,.13)); gold(ball(g,GOLD,0,6.72,.13,.09,.09,.05));
    for (const u of [-1,1]) { gold(mesh(g,wire([[u*.26,6.86,.13],[u*.62,6.60,.15],[u*1.0,6.86,.13]],.042,5,8),GOLD)); gold(mesh(g,wire([[u*1.0,6.86,.13],[u*1.36,6.60,.15],[u*1.72,6.86,.13]],.042,5,8),GOLD)); for (const v of [1.0,1.74]) gold(ball(g,GOLD,u*v,6.85,.14,.07,.07,.05)); gold(mesh(g,new THREE.TorusGeometry(.13,.03,5,12),GOLD,u*1.42,5.62,.02)); for (let i=0; i<3; i++) leaf(k,g,u*(1.52+.10*i),5.42-.17*i,.03,.05,.13,0,-u*.6); }
    for (let i=0; i<9; i++) { const a=(i-4)*.30; leaf(k,g,Math.sin(a)*.24,5.66+Math.cos(a)*.27,.14,.05,.22,.12,-a); } gold(ball(g,GOLD,0,5.62,.18,.12,.10,.08));
  } else { gold(ball(g,GOLD,0,5.80,.10,.21,.24,.10)); }
});
// Dichte dubbele deur, wit met goud, voor een boog waar nooit een spiegel komt.
export const door=()=>bake((g,k)=>{ const { box,mesh }=k; mesh(g,new THREE.PlaneGeometry(HALF*2,HALF+SPRING-SILL),'#f1e6d2',0,(HALF+SPRING+SILL)/2,-.10); for (const u of [-1,1]) { for (const [y,h] of [[1.30,.9],[2.95,1.9],[4.50,.6]]) { gold(box(g,GOLD,u*.62,y,-.08,.92,h,.05)); box(g,'#f7eddc',u*.62,y,-.06,.80,h-.12,.05); } gold(k.ball(g,GOLD,u*.10,2.2,-.01,.05)); } gold(box(g,GOLD,0,2.9,-.05,.05,4.5,.05)); });
// Eindwand met een open boog naar de volgende zaal.
export const finish=()=>bake((g,k)=>{ const { box,mesh }=k, s=new THREE.Shape(); s.moveTo(-W,0); s.lineTo(W,0); s.lineTo(W,H); s.absellipse(0,H,W,TOP-H,0,Math.PI,false,0); s.closePath(); s.holes.push(opening(1.9,4.4,.02)); stone(mesh(g,new THREE.ShapeGeometry(s,16),WHITE));
  gold(mesh(g,sweep(1.9,4.4,.02,[[0,-.5],[0,.10],[.12,.16],[.26,.08],[.34,0]],16),GOLD)); for (const u of [-1,1]) { stone(box(g,RED,u*2.85,3.3,.12,.62,4.9,.24)); gold(box(g,GOLD,u*2.85,.75,.14,.8,.24,.3)); gold(box(g,GOLD,u*2.85,5.95,.16,.86,.44,.36)); stone(box(g,GREEN,u*4.3,3.2,.03,1.4,4.4,.06)); gold(mesh(g,new THREE.TorusGeometry(.55,.06,5,20),GOLD,u*4.3,4.2,.08)); }
  gold(box(g,GOLD,0,7.38,.3,W*2,.16,.6)); stone(box(g,WHITE,0,7.15,.2,W*2,.3,.4)); gold(box(g,GOLD,0,6.95,.15,W*2,.08,.3)); gold(mesh(g,new THREE.TorusGeometry(1.25,.12,6,28),GOLD,0,9.6,.1)); for (let i=0; i<16; i++) { const a=i/16*tau, m=leaf(k,g,Math.sin(a)*1.75,9.6+Math.cos(a)*1.75,.08,.09,.42,0,-a); m.scale.y=i%2?.30:.46; } });

/* ---------- kroonluchter: het hart op nul ---------- */
export const lustre=fine=>bake((g,k)=>{
  const { mesh,disc }=k, G='#ffc861', rings=fine?[[1.02,-.10,14],[.62,.42,8]]:[[1.0,-.1,8]];
  gold(mesh(g,new THREE.LatheGeometry([[0,-.95],[.07,-.9],[.15,-.72],[.05,-.6],[.09,-.35],[.24,-.18],[.09,0],[.07,.35],[.17,.5],[.05,.7],[.09,1.0],[.02,1.15]].map(p=>new THREE.Vector2(...p)),fine?10:5),G)); gold(disc(g,G,0,3.6,0,.022,5,.022,4));
  for (const [r,y,n] of rings) { if (fine) gold(mesh(g,new THREE.TorusGeometry(r*.86,.022,4,28).rotateX(Math.PI/2),G,0,y-.06,0)); for (let i=0; i<n; i++) { const a=(i+.5)/n*tau, X=Math.sin(a), Z=Math.cos(a), at=(q,h)=>[X*q,h,Z*q];
    if (fine) gold(mesh(g,wire([at(.08,y-.30),at(r*.55,y-.42),at(r,y-.16),at(r,y)],.018,3,6),G)); gold(disc(g,G,X*r,y+.01,Z*r,.03,.03,.07,5)); disc(g,WAX,X*r,y+.13,Z*r,.022,.22,.022,4); flame(g,k,X*r,y+.24,Z*r,1.15);
    if (fine) for (let j=0; j<3; j++) glass(mesh(g,new THREE.OctahedronGeometry(1,0),'#fff',X*r*(1-.02*j),y-.12-.125*j,Z*r*(1-.02*j))).scale.set(.026,.062,.026); } }
  if (fine) { for (let i=0; i<18; i++) { const a=i/18*tau; for (let j=0; j<4; j++) { const t=(j+.5)/4, r=.14+.44*Math.sin(t*1.5)*t; glass(mesh(g,new THREE.OctahedronGeometry(1,0),'#fff',Math.sin(a)*r,1.02-t*.72+.1*(1-t)*(1-t),Math.cos(a)*r)).scale.set(.022,.06,.022); } } for (let i=0; i<12; i++) { const a=i/12*tau; for (let j=0; j<3; j++) { const t=(j+.5)/3; glass(mesh(g,new THREE.OctahedronGeometry(1,0),'#fff',Math.sin(a)*(.80-.62*t),-.34-.46*t,Math.cos(a)*(.80-.62*t))).scale.set(.026,.075,.026); } } glass(mesh(g,new THREE.OctahedronGeometry(1,0),'#fff',0,-1.04,0)).scale.set(.06,.13,.06); }
  else for (let i=0; i<10; i++) { const a=i/10*tau; glass(mesh(g,new THREE.OctahedronGeometry(1,0),'#fff',Math.sin(a)*.6,-.3-.2*(i%2),Math.cos(a)*.6)).scale.set(.06,.16,.06); }
});
// Vergulde kandelaar op een voet, tegen de zuilen.
export const torch=fine=>bake((g,k)=>{ const { mesh,disc }=k; gold(mesh(g,new THREE.LatheGeometry([[.27,0],[.26,.07],[.13,.13],[.07,.24],[.13,.42],[.16,.60],[.07,.78],[.05,1.05],[.08,1.22],[.24,1.34],[.25,1.40],[0,1.41]].map(p=>new THREE.Vector2(...p)),fine?14:6),GOLD)); gold(disc(g,GOLD,0,1.66,0,.05,.5,.03,6)); const n=fine?6:4; for (let i=0; i<=n; i++) { const a=i/n*tau, r=i===n?0:.24, y=i===n?1.98:1.78, X=Math.sin(a)*r, Z=Math.cos(a)*r; if (fine&&r) gold(mesh(g,wire([[0,1.62,0],[X*.7,1.60,Z*.7],[X,y,Z]],.014,3,5),GOLD)); gold(disc(g,GOLD,X,y,Z,.02,.03,.05,5)); disc(g,WAX,X,y+.12,Z,.02,.22,.02,4); flame(g,k,X,y+.23,Z); } });

/* ---------- handspiegel: het glas is een losse schijf, ovaal .30 bij .38 ---------- */
export const hand=()=>bake((g,k)=>{ const { mesh,disc }=k, bead=(c,x,y,z,r)=>{ const m=mesh(g,new THREE.SphereGeometry(1,7,5),c,x,y,z); m.scale.set(r,r,r*.8); return m; }, ring=(r,t,z)=>{ const m=gold(mesh(g,new THREE.TorusGeometry(1,t,6,36),GOLD,0,0,z)); m.scale.set(.30*r,.38*r,1); return m; }; ring(1.03,.045,.02).scale.z=.7; ring(1.16,.02,.01); const back=gold(disc(g,GOLD,0,0,-.012,1,.02,1,32)); back.rotation.x=Math.PI/2; back.scale.set(.33,1,.41);
  for (let i=0; i<20; i++) { const a=i/20*tau; gold(bead(GOLD,Math.sin(a)*.352,Math.cos(a)*.445,.012,.026)); } for (let i=0; i<7; i++) { const a=(i-3)*.36; leaf(k,g,Math.sin(a)*.11,.47+Math.cos(a)*.10,.02,.032,.10,0,-a); } bead('#d8475a',0,.47,.045,.032);
  gold(mesh(g,new THREE.LatheGeometry([[0,-1.02],[.05,-1.0],[.062,-.95],[.03,-.90],[.042,-.80],[.055,-.68],[.036,-.56],[.05,-.50],[.09,-.44],[.05,-.40]].map(p=>new THREE.Vector2(...p)),14),GOLD)).scale.z=.7; for (const u of [-1,1]) gold(mesh(g,wire([[u*.04,-.50,0],[u*.15,-.52,.01],[u*.19,-.43,.01],[u*.13,-.39,.01]],.018,5,10),GOLD));
  gold(mesh(g,new THREE.TorusGeometry(.045,.012,5,14),GOLD,0,.62,.01)); disc(g,'#4a3a30',0,.665,.02,.014,.09,.014,6).rotation.x=Math.PI/2; });

/* ---------- plaatjes ---------- */
const sheet=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; };
// Geschilderd gewelf: luchten met wolken en gewaden in vergulde lijsten. Breedte is de boog, hoogte is dertien meter zaal.
function fresco() {
  return sheet(1024,1024,(x,w)=>{
    x.fillStyle='#8a4a2c'; x.fillRect(0,0,w,w); for (let i=0; i<900; i++) { x.fillStyle=['#a3622f','#74381f','#c08a45','#5d3a35'][i%4]; x.globalAlpha=.35; x.beginPath(); x.ellipse(rnd(i)*w,rnd(i+.5)*w,4+18*rnd(i+.2),3+8*rnd(i+.7),rnd(i)*6,0,tau); x.fill(); } x.globalAlpha=1;
    // Slingers van bladgoud op de achtergrond.
    for (let i=0; i<150; i++) { const a=rnd(i+3)*w, b=rnd(i+8)*w; x.strokeStyle=i%3?'#d9a548':'#ffe09a'; x.lineWidth=2+2*rnd(i); x.beginPath(); x.arc(a,b,10+14*rnd(i+5),rnd(i)*6,rnd(i)*6+4); x.stroke(); }
    const scene=(path,cx,cy,rx,ry,seed)=>{ x.save(); x.beginPath(); path(); x.save(); x.clip(); const sky=x.createLinearGradient(0,cy-ry,0,cy+ry); sky.addColorStop(0,'#5d8fca'); sky.addColorStop(.5,'#a9c9e4'); sky.addColorStop(1,'#ffd9a6'); x.fillStyle=sky; x.fillRect(cx-rx,cy-ry,rx*2,ry*2);
        const puff=(px,py,r,c,a)=>{ const q=x.createRadialGradient(px,py,0,px,py,r); q.addColorStop(0,c+a); q.addColorStop(1,c+'00'); x.fillStyle=q; x.fillRect(px-r,py-r,r*2,r*2); };
        for (let i=0; i<70; i++) { const a=rnd(seed+i)*tau, q=.45+.75*rnd(seed+i*1.7), px=cx+Math.cos(a)*rx*q, py=cy+Math.sin(a)*ry*q, r=Math.min(rx,ry)*(.22+.3*rnd(seed+i*2.1)); puff(px+r*.12,py+r*.2,r,'#7a5f7c','66'); puff(px,py,r*.9,i%3?'#fff1dc':'#ffc99a','aa'); }
        // Gewaden in de wolken: zachte vegen kleur, met een wolk ervoor.
        for (let i=0; i<11; i++) { const a=rnd(seed+i*3.1)*tau, q=.56+.30*rnd(seed+i*1.3), px=cx+Math.cos(a)*rx*q, py=cy+Math.sin(a)*ry*q, L=Math.min(rx,ry)*(.17+.17*rnd(seed+i)), c=['#a8443c','#35539c','#c98f3a','#8c4a6c','#4d7a78'][i%5]; x.save(); x.translate(px,py); x.rotate(rnd(seed+i*9)*3); x.scale(1.7,.62); puff(0,0,L*1.2,c,'dd'); puff(-L*.3,-L*.25,L*.7,'#ffd9b0','77'); puff(L*.35,L*.3,L*.6,'#40243c','66'); x.restore(); puff(px+L*.7,py+L*.5,L*1.1,'#fff0dc','cc'); }
        puff(cx,cy,Math.min(rx,ry)*.75,'#fff4c8','dd'); x.restore(); for (const [lw,c] of [[22,'#4a2614'],[17,'#b87a2a'],[10,'#e9bd62'],[3,'#fff0b8']]) { x.lineWidth=lw; x.strokeStyle=c; x.stroke(); } x.restore(); };
    const arch=(a,b,c,d)=>()=>{ const r=(c-a)/2*.55; x.moveTo(a,b+r); x.arcTo(a,b,a+r,b,r); x.lineTo(c-r,b); x.arcTo(c,b,c,b+r,r); x.lineTo(c,d-r); x.arcTo(c,d,c-r,d,r); x.lineTo(a+r,d); x.arcTo(a,d,a,d-r,r); x.closePath(); };
    scene(arch(290,40,734,660),512,350,222,310,4); scene(()=>x.ellipse(512,846,200,116,0,0,tau),512,846,200,116,31);
    for (const s of [0,1]) { const X=v=>s?w-v:v, m=X(140); scene(arch(Math.min(X(40),X(240)),60,Math.max(X(40),X(240)),400),m,230,100,170,50+s*17); scene(()=>x.ellipse(m,560,92,92,0,0,tau),m,560,92,92,80+s*13); scene(arch(Math.min(X(40),X(240)),720,Math.max(X(40),X(240)),970),m,845,100,125,110+s*19); }
    for (const u of [0,268,756,1024]) { x.fillStyle='#e9b75a'; x.fillRect(u-7,0,14,w); x.fillStyle='#fff0b4'; x.fillRect(u-2,0,4,w); } x.fillStyle='#e9b75a'; x.fillRect(0,696,w,10); x.fillRect(0,1000,w,16);
  });
}
// Parket van Versailles: schuine vlechten in een vierkant raam.
function parquet() {
  return sheet(512,512,(x,w)=>{
    const plank=(a,b,l,d,turn,i)=>{ x.save(); x.translate(a,b); x.rotate(turn); const t=rnd(i+2); x.fillStyle=`rgb(${168+46*t|0},${104+34*t|0},${52+22*t|0})`; x.fillRect(-l/2,-d/2,l,d); for (let j=0; j<7; j++) { x.fillStyle=j%2?'rgba(80,38,14,.16)':'rgba(255,214,150,.12)'; x.fillRect(-l/2,-d/2+rnd(i+j*.3)*d,l,1.5); } x.strokeStyle='rgba(58,26,10,.75)'; x.lineWidth=2.2; x.strokeRect(-l/2,-d/2,l,d); x.restore(); };
    x.fillStyle='#8a5426'; x.fillRect(0,0,w,w); x.save(); x.beginPath(); x.rect(34,34,444,444); x.clip(); const D=44, S=3*D; let i=0; for (let u=-6; u<7; u++) for (let v=-6; v<7; v++) { const p=(u*S), q=(v*S), c=Math.SQRT1_2, X=256+(p-q)*c, Y=256+(p+q)*c; plank(X,Y,S*.94,D*.9,Math.PI/4,i++); plank(X+S*.5*c*2,Y,S*.94,D*.9,-Math.PI/4,i++); plank(X,Y+S*.5*c*2,D*1.9,D*1.9,Math.PI/4,i++); } x.restore();
    for (const [a,b,l,d,t] of [[256,17,512,34,0],[256,495,512,34,0],[17,256,444,34,Math.PI/2],[495,256,444,34,Math.PI/2]]) plank(a,b,l,d,t,90+a);
  });
}
// Een kroonluchter van ver, voor in de spiegels.
function flat() {
  return sheet(256,256,(x,w)=>{ x.clearRect(0,0,w,w); x.lineCap='round'; x.strokeStyle='#c98a34'; x.lineWidth=5; x.beginPath(); x.moveTo(128,0); x.lineTo(128,230); x.stroke(); for (const [y,r,n] of [[158,104,9],[104,64,6]]) { x.strokeStyle='#e8ac4a'; x.lineWidth=5; x.beginPath(); x.ellipse(128,y+8,r,14,0,0,tau); x.stroke(); for (let i=0; i<n; i++) { const X=128+(i/(n-1)*2-1)*r; x.lineWidth=3; x.beginPath(); x.moveTo(128,y+34); x.quadraticCurveTo((X+128)/2,y+40,X,y+6); x.stroke(); x.fillStyle='#fff'; for (let j=0; j<4; j++) { x.globalAlpha=.8; x.beginPath(); x.ellipse(X,y+18+j*10,2.6,5,0,0,tau); x.fill(); } x.globalAlpha=1; x.fillStyle='#fff3d6'; x.fillRect(X-2.5,y-20,5,24); const q=x.createRadialGradient(X,y-28,0,X,y-28,20); q.addColorStop(0,'#fffbe6'); q.addColorStop(.3,'#ffd27acc'); q.addColorStop(1,'#ff9a3000'); x.fillStyle=q; x.fillRect(X-20,y-48,40,40); } } });
}

/* ---------- licht ----------
   Eén stukje rekenwerk geeft het kaarslicht overal in de zaal, en ook wat een spiegel, het parket of het goud terugkaatst. */
export const light=()=>({ uGrit:{ value:grit() },uVault:{ value:fresco() },uWood:{ value:parquet() },uLustre:{ value:flat() },uFlare:{ value:1 },uGlass:{ value:0 },uTilt:{ value:.02 },uTime:{ value:0 },uHaze:{ value:.006 },uFog:{ value:new THREE.Color('#a8622c') } });
export const HALL=`uniform sampler2D uGrit, uVault, uWood, uLustre; uniform float uFlare, uGlass, uTilt, uTime, uHaze; uniform vec3 uFog; ${HEX}
  const float BAY=${BAY.toFixed(2)}, W=${W.toFixed(2)}, H=${H.toFixed(2)}, STEP=${STEP.toFixed(3)};
  float h21(vec2 p){ return fract(sin(dot(p,vec2(12.98,78.23)))*43758.54); }
  float arch(float u,float y){ return y>${SPRING.toFixed(2)}?length(vec2(u,y-${SPRING.toFixed(2)}))-${HALF.toFixed(2)}:max(abs(u)-${HALF.toFixed(2)},${SILL.toFixed(2)}-y); }
  vec3 dusk(vec2 q){ float y=clamp(q.y/6.2,0.,1.); vec3 c=mix(hex(255.,146.,86.),hex(150.,104.,168.),smoothstep(.20,.52,y)); c=mix(c,hex(48.,62.,140.),smoothstep(.46,1.,y)); float tree=1.05+1.3*texture2D(uGrit,vec2(q.x*.013,.31)).r+.35*texture2D(uGrit,vec2(q.x*.09,.7)).g; return mix(hex(26.,28.,58.),c,smoothstep(tree-.06,tree+.06,q.y)); }
  vec3 candle(vec3 p,vec3 n){ float z=p.z/STEP, k=floor(z)+.5, far=z>k?1.:-1.; vec3 L=vec3(-p.x,6.0-p.y,(k-z)*STEP), M=L+vec3(0.,0.,far*STEP); float a=dot(L,L), b=dot(M,M); float s=(max(dot(n,L),0.)/sqrt(a)*.78+.22)/(a+7.)+(max(dot(n,M),0.)/sqrt(b)*.78+.22)/(b+7.); return hex(255.,216.,166.)*(s*23.*uFlare)+hex(120.,140.,235.)*.16*max(0.,n.x)*smoothstep(7.,1.,abs(p.y-2.8)); }
  vec3 gilt(vec3 r){ float a=.5+.5*sin(r.y*4.4+r.x*1.7+.6), b=pow(.5+.5*sin(r.z*3.1+r.y*2.2),3.); return hex(118.,66.,28.)*.5+hex(255.,214.,150.)*(.95*a*a*a+.30*b)+hex(130.,130.,220.)*.10*max(0.,r.x); }
  vec3 room(vec3 p,vec3 d){ d+=vec3(equal(d,vec3(0.)))*1e-4; float tx=((d.x>0.?W:-W)-p.x)/d.x, ty=((d.y>0.?10.4:0.)-p.y)/d.y, t=min(tx,ty); vec3 q=p+d*t, c;
    if(tx<ty&&q.y<H){ float u=mod(-q.z,BAY)-BAY*.5, a=arch(u,q.y); c=hex(236.,216.,186.); c=mix(c,hex(140.,58.,42.),step(1.88,abs(u))*step(.7,q.y)*step(q.y,5.6)); c=mix(c,hex(255.,196.,92.)*1.2,max(smoothstep(.26,.20,a),step(5.6,q.y)*step(.35,fract(q.y*1.9)))); c*=candle(q,vec3(d.x>0.?-1.:1.,0.,0.)); c+=hex(255.,190.,110.)*.9*exp(-3.6*length(vec2(abs(u)-2.2,(q.y-2.1)*.8)));
      if(a<0.){ vec2 g=abs(fract(vec2(u/.625,(q.y-.66)/.61))-.5); c=d.x>0.?mix(dusk(vec2(q.z,q.y))*1.15,hex(120.,76.,40.),smoothstep(.43,.46,max(g.x,g.y))):mix(hex(196.,130.,70.),hex(92.,64.,72.),q.y/6.)*(.55+.5*texture2D(uGrit,q.zy*.05).r); } }
    else if(d.y>0.) c=texture2D(uVault,vec2(q.x/(2.*W)+.5,q.z/13.2)).rgb*candle(vec3(q.x*.8,9.6,q.z),vec3(0.,-1.,0.))*1.5;
    else c=texture2D(uWood,q.xz/2.2).rgb*candle(q,vec3(0.,1.,0.));
    float e=-p.x/d.x; if(e>0.&&e<t){ vec3 v=p+d*e; float k=v.z/STEP; k=(k-floor(k)-.5)*STEP; vec2 m=vec2(k/2.5+.5,(v.y-4.85)/2.5); if(m.x>0.&&m.x<1.&&m.y>0.&&m.y<1.){ vec4 l=texture2D(uLustre,m); c=mix(c,l.rgb*1.35,l.a); } c+=hex(255.,196.,120.)*.42*exp(-1.15*length(vec2(k,v.y-5.9))); t=e+4.; }
    return mix(uFog,c,exp(-t*uHaze*1.3)); }
  // Een spiegelruit: elk glas hangt een haar anders en heeft een geslepen rand. m loopt van nul tot één over de ruit.
  vec3 pane(vec3 p,vec3 n,vec3 a,vec3 b,vec2 m,float seed,float size){ vec2 r=vec2(h21(vec2(seed,1.7)),h21(vec2(seed,5.1)))-.5, e=.5-abs(m-.5); float edge=min(e.x,e.y), cut=smoothstep(.075,.055,edge); vec2 s=e.x<e.y?vec2(sign(m.x-.5),0.):vec2(0.,sign(m.y-.5)); vec3 k=normalize(n+(a*r.x+b*r.y)*uTilt+(a*s.x+b*s.y)*cut*.26), eye=normalize(p-cameraPosition);
    vec3 c=room(p+n*.03,reflect(eye,k))*hex(238.,240.,232.)*(1.+.45*cut); return mix(hex(74.,44.,22.),c,smoothstep(.004,.018,edge)); }\n`;
const FOGGED='gl_FragColor.rgb=mix(uFog,gl_FragColor.rgb,exp(-length(vP-cameraPosition)*uHaze)); #include <colorspace_fragment>'.replace(' #','\n#');

// Marmer, goud, hout en gewelf. kind: wall, floor, vault.
export function palace(u,kind='wall',options={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:kind==='wall',roughness:.6,...options });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u);
    s.vertexShader=(kind==='wall'?'attribute float aGloss;\n':'')+'varying float vG; varying vec3 vP, vNw;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vG=${kind==='wall'?'aGloss':'0.'}; vec4 wp=vec4(transformed,1.); vec3 wn=objectNormal;
      #ifdef USE_INSTANCING
      wp=instanceMatrix*wp; wn=mat3(instanceMatrix)*wn;
      #endif
      vP=(modelMatrix*wp).xyz; vNw=mat3(modelMatrix)*wn;`);
    s.fragmentShader='varying float vG; varying vec3 vP, vNw;\n'+HALL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 nw=normalize(vNw)*(gl_FrontFacing?1.:-1.), eye=normalize(vP-cameraPosition); float marble=step(.4,vG)*step(vG,.6), bright=step(.9,vG)*step(vG,1.2);
      ${kind==='wall'?'if(marble>.5){ vec2 q=vec2(vP.z+vP.x,vP.y); float a=texture2D(uGrit,q*.11).r, b=texture2D(uGrit,q*.23+a*.35).g, v=smoothstep(.07,.0,abs(b-.5)); diffuseColor.rgb*=.80+.42*a; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.r>diffuseColor.b*2.2?hex(232.,196.,170.):hex(150.,118.,92.),v*.22); }':''}
      ${kind==='floor'?'diffuseColor.rgb=texture2D(uWood,vP.xz/2.2).rgb*(.82+.4*texture2D(uGrit,vP.xz*.04).r);':''}
      ${kind==='vault'?`float ang=acos(clamp(vP.x/W,-1.,1.))/3.14159; diffuseColor.rgb=texture2D(uVault,vec2(1.-ang,vP.z/13.2)).rgb;`:''}`)
      .replace('#include <emissivemap_fragment>',`vec3 lit=candle(vP,nw); ${kind==='vault'?'lit=lit*1.25/(1.+.35*lit)+hex(255.,190.,130.)*.10;':''}
      totalEmissiveRadiance+=diffuseColor.rgb*(lit+hex(120.,110.,160.)*.10)*(1.-.72*bright);
      if(bright>.5){ totalEmissiveRadiance+=diffuseColor.rgb*gilt(reflect(eye,nw))*(.42+.62*lit.r); diffuseColor.rgb*=.4; }
      else if(vG>1.5) { totalEmissiveRadiance=hex(255.,236.,180.)*1.5; diffuseColor.rgb*=0.; }
      else if(vG>.65) { vec3 r=reflect(eye,nw); totalEmissiveRadiance=mix(hex(150.,96.,60.),hex(255.,244.,224.)*1.25,pow(.5+.5*sin(r.x*9.+r.y*13.+r.z*7.),2.)); diffuseColor.rgb*=0.; }
      ${kind==='floor'?'{ vec2 w=(texture2D(uGrit,vP.xz*.35).rg-.5)*.045*exp(-.05*length(vP-cameraPosition)); vec3 r=normalize(reflect(eye,normalize(vec3(w.x,1.,w.y)))); float f=pow(1.-max(0.,-eye.y),3.); totalEmissiveRadiance+=room(vP+vec3(0.,.02,0.),r)*(.10+.62*f); }':''}
      ${kind==='wall'?'if(marble>.5){ vec3 r=reflect(eye,nw); totalEmissiveRadiance+=room(vP+nw*.05,r)*.09; }':''}`)
      .replace('#include <opaque_fragment>',`if(uGlass>0.&&vG<1.5){ vec2 q=${kind==='wall'?'vec2(vP.z,vP.y)':kind==='floor'?'vP.zx':'vec2(vP.z,ang*13.)'}/.61, id=floor(q); if(h21(id*1.3)*.72+.28*texture2D(uGrit,id*.031).r<uGlass*1.04-.02){ vec3 a=vec3(0.,0.,1.), b=normalize(cross(nw,a)); outgoingLight=pane(vP,nw,a,b,fract(q),dot(id,vec2(1.,57.)),.61); } }
      #include <opaque_fragment>
      gl_FragColor.rgb=mix(uFog,gl_FragColor.rgb,exp(-length(vP-cameraPosition)*uHaze));`); };
  m.customProgramCacheKey=()=>'paleis'+kind; shadows(m); return m;
}
// Een boog netjes vol met precies q ruiten: rijen van boven tot onder, en in de ronding minder naast elkaar.
function tiles(q) {
  const high=SPRING+HALF-SILL, rows=Math.max(1,Math.min(q,Math.round(Math.sqrt(q*high/(HALF*2)*.94)))), h=high/rows, wide=Array.from({ length:rows },(_,r)=>{ const d=SILL+r*h-SPRING; return d<=0?HALF*2:2*Math.sqrt(Math.max(.04,HALF*HALF-d*d)); }), sum=wide.reduce((a,b)=>a+b,0), per=wide.map(w=>Math.max(1,Math.floor(w/sum*q))); let rest=q-per.reduce((a,b)=>a+b,0);
  for (let r=0; rest>0; r=(r+1)%rows) if (wide[r]>HALF*1.9||rows<3) { per[r]++; rest--; } for (let r=rows-1; rest<0; r=(r+rows-1)%rows) if (per[r]>1) { per[r]--; rest++; }
  const out=[]; per.forEach((c,r)=>{ for (let i=0; i<c; i++) out.push(((i+.5)/c-.5)*wide[r],SILL+(r+.5)*h,wide[r]/c,h); }); return out;
}
// Alle ruiten samen, zo eerlijk mogelijk over de bogen verdeeld.
export function panes(u,most,arches) {
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(1,1); g.setAttribute('position',q.attributes.position); g.setAttribute('uv',q.attributes.uv); g.setIndex(q.index); g.instanceCount=0; const rect=new THREE.InstancedBufferAttribute(new Float32Array(most*4),4), bow=new THREE.InstancedBufferAttribute(new Float32Array(most),1); g.setAttribute('rect',rect); g.setAttribute('bow',bow); let shown=-1;
  const v=u, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:v,vertexShader:`attribute vec4 rect; attribute float bow; varying vec2 vM, vL; varying vec3 vP; flat varying float vI; void main(){ vL=rect.xy+position.xy*rect.zw; vM=uv; vI=float(gl_InstanceID);
      vP=vec3(${(-W-.085).toFixed(3)},vL.y,-(bow+.5)*${BAY.toFixed(2)}-vL.x); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
    fragmentShader:`varying vec2 vM, vL; varying vec3 vP; flat varying float vI; ${HALL} void main(){ if(arch(vL.x,vL.y)>-.004) discard; gl_FragColor=vec4(pane(vP,vec3(1.,0.,0.),vec3(0.,0.,-1.),vec3(0.,1.,0.),vM,vI,.61),1.); ${FOGGED} }` })); m.frustumCulled=false;
  return { mesh:m,show(n) { n=Math.min(most,Math.round(n)); m.visible=n>0; if (n===shown) return; shown=n; let at=0; for (let a=0; a<arches; a++) { const q=Math.floor((a+1)*n/arches+1e-9)-Math.floor(a*n/arches+1e-9); if (!q) continue; rect.array.set(tiles(q),at*4); bow.array.fill(a,at,at+q); at+=q; } rect.needsUpdate=bow.needsUpdate=true; g.instanceCount=at; } };
}
// Het glas van een handspiegel, als schijf.
export const oval=u=>{ shadows; return new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vP; varying vec2 vM; flat varying float vI; void main(){ vM=position.xy; vec4 p=instanceMatrix*vec4(position*vec3(.30,.38,1.),1.); vI=p.x*7.+p.y*3.; vP=(modelMatrix*p).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
  fragmentShader:`varying vec3 vP; varying vec2 vM; flat varying float vI; ${HALL} void main(){ float r=length(vM); vec3 n=normalize(vec3(1.,vM.y*.10+(h21(vec2(vI,2.))-.5)*.10,-vM.x*.10+(h21(vec2(vI,6.))-.5)*.14)); n=normalize(n+vec3(0.,vM.y,-vM.x)*.35*smoothstep(.86,.92,r)); vec3 c=room(vP+vec3(.05,0.,0.),reflect(normalize(vP-cameraPosition),n)); c+=.10*smoothstep(.12,.0,abs(vM.x+vM.y*.6-.25))+.06*smoothstep(.06,.0,abs(vM.x+vM.y*.6-.02)); gl_FragColor=vec4(c*1.15,1.); ${FOGGED} }` }); };
// Avond achter de ramen, met roeden.
export const windows=u=>new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vP; varying vec2 vL; void main(){ vL=position.xy; vP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }',
  fragmentShader:`varying vec3 vP; varying vec2 vL; ${HALL} void main(){ if(arch(vL.x,vL.y)>0.) discard; vec2 g=abs(fract(vec2(vL.x/.625,(vL.y-.66)/.61))-.5); gl_FragColor=vec4(mix(dusk(vec2(vP.z,vL.y))*1.1,hex(214.,170.,110.)*candle(vP,vec3(-1.,0.,0.)),smoothstep(.43,.46,max(g.x,g.y))),1.); ${FOGGED} }` });
// Velours voor een boog: valt in plooien, en gaat als een gordijn omhoog.
export function drape(u) {
  const g=new THREE.PlaneGeometry(HALF*2,1,40,8), m=new THREE.ShaderMaterial({ side:THREE.DoubleSide,uniforms:{ ...u,uOpen:{ value:0 } },vertexShader:`uniform float uOpen; varying vec3 vP, vN; varying vec2 vL, vQ; void main(){ vec2 q=position.xy; float d=.5-q.y, k=q.x*13.+sin(q.x*5.)*1.6, deep=.075+.03*sin(q.x*3.+1.); float fall=mix(4.84,.05,uOpen); vec3 p=vec3(q.x,5.55-d*fall,-.03+deep*sin(k+d*.7)*(.45+.55*d)); vL=vec2(k+d*.7,d); vec3 n=normalize(vec3(-cos(k+d*.7)*deep*13.*(.45+.55*d),.12,1.)); vQ=p.xy; vec4 w=modelMatrix*instanceMatrix*vec4(p,1.); vN=mat3(modelMatrix)*mat3(instanceMatrix)*n; vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying vec3 vP, vN; varying vec2 vL, vQ; ${HALL} void main(){ if(arch(vQ.x,vQ.y+.04)>0.) discard; vec3 n=normalize(vN), v=normalize(cameraPosition-vP); vec3 c=hex(150.,22.,40.); float rim=pow(1.-abs(dot(n,v)),2.); float fringe=smoothstep(.945,.95,vL.y); c=mix(c,hex(255.,196.,92.)*(.7+.3*sin(vP.z*160.)),max(fringe,smoothstep(.012,.0,abs(vL.y-.90))));
      vec3 l=candle(vP,n)*1.25; c=c*(l+.05)+hex(255.,120.,110.)*rim*l*.35; c*=(.72+.28*sin(vL.x))*(1.-.45*smoothstep(-.35,.0,arch(vQ.x,vQ.y))); gl_FragColor=vec4(c,1.); ${FOGGED} }` }); return { g,m };
}
export { FOGGED };
