// De smiley op het tekenbord. Hoe langer eraan gewerkt is, hoe verder de tekening: van een paar lijnen tot een schilderij in een gouden lijst.
// De mislukte bladen eromheen groeien mee.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { join, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { mood, ground, follow } from './growth.js';
import { smooth } from './diorama.js';
import { tamed } from './flow.js';

const col=c=>new THREE.Color(c);
function tint(geo,fn) { const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, c=[]; for (let i=0; i<P.count; i++) { const t=fn(P.getX(i),P.getY(i),P.getZ(i)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }
const W=896, H=1024, X=W/2, Y=H*.49, R=352, SCALE=.75;
// Hoe ver een laag is tussen twee tijden, gerekend op een schaal waarop elke verdubbeling evenveel telt.
const phase=(L,a,b)=>clamp((L-a)/(b-a));
// Van achter naar voren: blauwe lucht in streken, geel, schaduw, lijnen, glans. L = log10(1 + minuten).
function draw(x,L) {
  x.setTransform(SCALE,0,0,SCALE,0,0); x.fillStyle='#fffdf6'; x.fillRect(0,0,W,H); x.lineCap=x.lineJoin='round';
  const wob=(a,k)=>1+.008*Math.sin(a*3+k)+.005*Math.sin(a*7+k*2), loop=(r,k)=>{ x.beginPath(); for (let i=0; i<=90; i++) { const a=i/90*tau; x[i?'lineTo':'moveTo'](X+Math.sin(a)*r*wob(a,k),Y+Math.cos(a)*r*wob(a,k)); } x.closePath(); };
  const sky=phase(L,1.5,3.9), SKY=760; for (let i=0; i<sky*SKY; i++) { // korte streken in kringen om het gezicht heen
    const u=(i*.7548777+.2)%1, v=(i*.5698403+.4)%1, px=u*W, py=v*H, dx=px-X, dy=py-Y, d=Math.hypot(dx,dy); if (d<R-30) continue;
    const a=Math.atan2(dy,dx)+Math.PI/2+.5*Math.sin(px*.013)+.35*Math.sin(py*.017), l=34+26*rnd(i+3), late=clamp(sky*SKY-i); x.strokeStyle=['#2f6fc4','#5d9be0','#234f9e','#8fc0ec','#3d83cf','#f2cf63'][Math.floor(rnd(i+9)**1.5*5.99*(i%23?.83:1))]; x.lineWidth=15; x.beginPath(); x.moveTo(px-Math.cos(a)*l,py-Math.sin(a)*l); x.quadraticCurveTo(px+Math.sin(a)*7,py-Math.cos(a)*7,px+Math.cos(a)*l*(2*late-1),py+Math.sin(a)*l*(2*late-1)); x.stroke();
  }
  x.save(); loop(R-4,1); x.clip(); if (sky) { x.fillStyle='#fffdf6'; x.fillRect(0,0,W,H); }
  x.save(); x.translate(X,Y); x.rotate(-.42); const LINES=46, fill=phase(L,0,1.95)*LINES; for (let i=0; i<fill; i++) { const y=-385+i*17.2+7*rnd(i+20), end=-400+800*Math.min(1,fill-i); x.strokeStyle=['#ffd51f','#ffcb14','#ffdc3c'][i%3]; x.lineWidth=25; x.beginPath(); x.moveTo(-400,y); x.quadraticCurveTo((end-400)/2,y+12*(rnd(i+30)-.5),end,y+7*(rnd(i+50)-.5)); x.stroke(); } x.restore();
  const dark=phase(L,1.85,3.5), DARK=170; x.globalCompositeOperation='multiply'; for (let i=0; i<dark*DARK; i++) { // boogjes langs de rand maken er een bol van
    const q=(i*.618034)%1, deep=((i*.7548777)%1)**1.6, r=R*(1.0-.62*deep), a=.62+(q-.5)*2.7*(1-.35*deep), l=.10+.09*rnd(i+5); x.strokeStyle=deep<.25?'rgba(214,112,30,.30)':'rgba(245,160,40,.26)'; x.lineWidth=11; x.beginPath(); x.arc(X,Y,r,a-l,a+l); x.stroke(); }
  x.globalCompositeOperation='source-over'; const pink=phase(L,1.7,3.2); if (pink) for (const s of [-1,1]) { const g=x.createRadialGradient(X+s*208,Y+30,4,X+s*208,Y+30,72); g.addColorStop(0,`rgba(255,96,70,${.5*pink})`); g.addColorStop(1,'rgba(255,96,70,0)'); x.fillStyle=g; x.fillRect(0,0,W,H); }
  const shine=phase(L,1.9,3.6), SHINE=26; for (let i=0; i<shine*SHINE; i++) { const r=R*(.70+.17*rnd(i+2)), a=-2.25+(rnd(i+7)-.5)*.75; x.strokeStyle='rgba(255,252,214,.5)'; x.lineWidth=12; x.beginPath(); x.arc(X,Y,r,a-.09,a+.09); x.stroke(); } x.restore();
  x.strokeStyle='#17131c'; x.lineWidth=9+9*phase(L,.1,2); loop(R,1); x.stroke(); x.lineWidth=7*phase(L,.1,1.6)+.5; loop(R+3,1.6); x.stroke();
  x.fillStyle='#17131c'; for (const [s,h] of [[-1,66],[1,62]]) { x.beginPath(); x.ellipse(X+s*106,Y-96,30,h,s*.03,0,tau); x.fill(); if (shine) { x.fillStyle=`rgba(255,255,255,${.95*Math.min(1,shine*2)})`; x.beginPath(); x.ellipse(X+s*106-9,Y-122,8,17,.2,0,tau); x.fill(); x.fillStyle='#17131c'; } }
  x.lineWidth=19; x.beginPath(); x.moveTo(X-222,Y+70); x.bezierCurveTo(X-150,Y+262,X+150,Y+266,X+224,Y+66); x.stroke(); x.lineWidth=13; for (const s of [-1,1]) { x.beginPath(); x.moveTo(X+s*250,Y+82); x.quadraticCurveTo(X+s*222,Y+48,X+s*196,Y+56); x.stroke(); }
}
const RB=.34;
// Een prop papier: scherpe vouwen, hier en daar een stukje van een mislukte tekening.
function wad(seed,detail) {
  const g=new THREE.IcosahedronGeometry(1,detail), P=g.attributes.position, v=new THREE.Vector3(), cuts=Array.from({length:38},(_,i)=>{ const h=1-2*(i+.5)/38, a=i*2.39996+seed, q=Math.sqrt(1-h*h); return [new THREE.Vector3(Math.sin(a)*q+.5*(rnd(i+seed*40)-.5),h+.5*(rnd(i+seed*50)-.5),Math.cos(a)*q+.5*(rnd(i+seed*60)-.5)).normalize(),.70+.30*rnd(i+seed*70)]; });
  // Vlakke vouwen: elk punt ligt op het vlak dat daar het diepst snijdt; het op een na diepste vlak geeft de kreukels.
  const crease=[]; for (let i=0; i<P.count; i++) { v.fromBufferAttribute(P,i).normalize(); let r=2, next=2; for (const [n,d] of cuts) { const k=v.dot(n); if (k>.15) { const q=d/k; if (q<r) { next=r; r=q; } else if (q<next) next=q; } } const edge=smooth(.10,0,next-r); crease.push(edge); r=Math.min(r,1.12)+.05*edge+.05*(noise(v.x*5+seed*9+9,v.y*5+9,v.z*5+9)-.5); v.multiplyScalar(RB*r); P.setXYZ(i,v.x,v.y,v.z); }
  g.computeVertexNormals(); const N=g.attributes.normal, c=[], white=col('#fffaf0'), dim=col('#d9cdbf'), yellow=col('#ffd024');
  for (let i=0; i<P.count; i++) { const x=P.getX(i)/RB, y=P.getY(i)/RB, z=P.getZ(i)/RB, t=dim.clone().lerp(white,.35+.65*crease[i]), q=noise(x*1.1+seed*11,y*1.1+4,z*1.1+7); if (q>.66) t.lerp(yellow,.62); c.push(t.r,t.g,t.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g;
}
const SHELL=2100, FINE=260, K=.62, wide=n=>.76*Math.cbrt(n+.5), hill=q=>q<1?(1-q*q)**1.7:0;

let shapes;
export function sketch(root,kit) {
  shapes ??= { near:[0,1,2].map(s=>wad(s,7)),far:[0,1,2].map(s=>wad(s,2)) };
  const page=document.createElement('canvas'); page.width=W*SCALE; page.height=H*SCALE; const ink=page.getContext('2d'), map=new THREE.CanvasTexture(page); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8; draw(ink,0); mood(root,{sky:1.35,key:2.8,rim:2.0,keyColor:'#fff0d8',groundColor:'#a0503f',from:[-5,8,8]});
  const { group,mesh,box,rod,disc }=kit, floor=group(root,0,-2.75,0), dark=col('#8a3040'), light=col('#b14a52'), tone=col('#000');
  ground(floor,{rx:9,rz:6,fade:.75,color:(x,z)=>tone.copy(dark).lerp(light,noise(x*.8,1,z*.8))});
  const world=group(floor), desk=group(world), lean=group(desk,0,.05,0); lean.rotation.x=-.20;
  const wood=(a,b)=>(x,y,z)=>col(a).lerp(col(b),.65*noise(x*7+2*noise(x,y*1.5,z),y*.7,z*7)+.25*noise(x*34,y*2,z*34));
  mesh(lean,tint(new THREE.BoxGeometry(4.15,4.75,.14,42,26,2).translate(0,2.42,-.09),wood('#d9a05f','#a86a34')),matte({roughness:.7})); mesh(lean,tint(new THREE.BoxGeometry(4.35,.17,.42,44,2,3).translate(0,.11,.10),wood('#c88c4c','#955a2a')),matte({roughness:.7}));
  for (const s of [-1,1]) mesh(desk,tint(new THREE.BoxGeometry(.16,4.5,.16,2,22,2).rotateX(.24).translate(s*1.5,2.05,-1.55),wood('#b87c40','#8a5226')),matte({roughness:.7}));
  // Het vel buigt onderaan licht om.
  const sheet=new THREE.PlaneGeometry(3.55,4.05,24,28), P=sheet.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i)/1.775, y=P.getY(i)/2.025; P.setZ(i,.012+.24*Math.max(0,x*.55-y-.55)**2+.05*Math.max(0,-x*.6-y-.8)); } sheet.computeVertexNormals(); mesh(lean,sheet,new THREE.MeshStandardMaterial({map,roughness:.82,side:THREE.DoubleSide}),0,2.42,0);
  box(lean,'#c8d0d8',0,4.52,.06,1.15,.20,.12,.05); box(lean,'#8f99a5',0,4.68,.03,.62,.26,.06,.05);
  // Een gouden lijst, die pas dik wordt als het echt een schilderij is.
  const gilt=group(lean,0,2.42,.05), gold=matte({roughness:.42}), rim=[]; for (const s of [-1,1]) { rim.push([mesh(gilt,tint(new THREE.CylinderGeometry(.5,.5,1,4,24).rotateY(Math.PI/4).scale(1.414,1,1),(x,y)=>col('#c98a22').lerp(col('#ffdf83'),.5+.5*Math.sin(y*70+Math.abs(x)*6))),gold),s,0],[mesh(gilt,tint(new THREE.CylinderGeometry(.5,.5,1,4,24).rotateY(Math.PI/4).scale(1.414,1,1),(x,y)=>col('#c98a22').lerp(col('#ffdf83'),.5+.5*Math.sin(y*70+Math.abs(x)*6))),gold),0,s]); }
  const frame=t=>{ gilt.visible=t>.05; for (const [m,sx,sy] of rim) { if (sx) { m.position.set(sx*(1.76+t/2-.05),0,0); m.scale.set(t,4.0+2*t,.2+t*.5); } else { m.position.set(0,sy*(2.0+t/2-.05),.01); m.rotation.z=Math.PI/2; m.scale.set(t,3.5+2*t,.2+t*.5); } } };
  // De zwarte viltstift ligt in het goot­je.
  const pen=group(lean,.55,.27,.17); pen.rotation.z=Math.PI/2; disc(pen,'#1d1923',0,0,0,.085,1.25,.085,22); disc(pen,'#fff4dc',0,.05,0,.089,.55,.089,22); disc(pen,'#1d1923',0,.72,0,.050,.22,.065,16); disc(pen,'#17131c',0,.87,0,.018,.10,.034,12); const under=blot(desk,2.5,1.5,'#3a0a18',.7,.012); under.position.z=-.5;
  const paint=matte({roughness:.9,flatShading:true}), near=shapes.near.map(g=>new THREE.InstancedMesh(g,paint,FINE)), far=shapes.far.map(g=>new THREE.InstancedMesh(g,paint,SHELL)); for (const m of [...near,...far]) { m.count=0; m.frustumCulled=false; world.add(m); }
  const pile=[...near,...far], core=mesh(world,new THREE.LatheGeometry(Array.from({length:22},(_,i)=>new THREE.Vector2(i/21+1e-4,K*hill(i/21))),40),new THREE.MeshStandardMaterial({color:'#e9ddcd',roughness:1,side:THREE.DoubleSide})); core.visible=false;
  const shades=new THREE.InstancedMesh(under.geometry,under.material.clone(),24); shades.material.opacity=.5; shades.count=0; shades.frustumCulled=false; shades.renderOrder=1; world.add(shades);
  const O=new THREE.Object3D(), amount=follow(5); let seen=-1, fit=0, front=2.3, drawn=0, last=-1;
  // De proppen vormen van het begin af aan één hoop, die steeds dezelfde plekken vult.
  const spot=i=>{ const s=wide(i), k=smooth(25,110,i), q=Math.sqrt((i*.7548776662+.31)%1)*.98, r=.40*Math.sqrt(i+.3)*(1-k)+q*s*k, a=i*2.39996+.4*rnd(i)+1.2; return [Math.sin(a)*r*1.15,.24+Math.max(0,s*K*hill(q)-.14)*k,Math.cos(a)*r]; };
  const lay=n=>{
    const end=Math.ceil(n), start=Math.max(0,end-SHELL), used=pile.map(()=>0), big=end<=FINE; front=1.05*(1-smooth(3,7,wide(n))); let blots=0;
    for (let i=start; i<end; i++) { const k=i%3+(big?0:3), m=pile[k], [x,y,z]=spot(i), born=clamp(n-i), s=born*(1+.95*clamp((i-1500)/7000))*(.88+.26*rnd(i+4)); O.position.set(x,y+.5*(1-born),z+front); O.rotation.set(rnd(i+1)*6,rnd(i+2)*6,rnd(i+3)*6); O.scale.setScalar(Math.max(1e-3,s)); O.updateMatrix(); m.setMatrixAt(used[k]++,O.matrix);
      if (i<24&&end<60) { O.position.set(x,.014,z+front); O.rotation.set(0,0,0); O.scale.set(.44*s,1,.36*s); O.updateMatrix(); shades.setMatrixAt(blots++,O.matrix); } }
    pile.forEach((m,k)=>{ m.count=used[k]; m.instanceMatrix.needsUpdate=true; }); shades.count=blots; shades.instanceMatrix.needsUpdate=true; core.visible=start>0; if (core.visible) core.scale.setScalar(wide(start)*.96); core.position.z=front;
  };
  return {
    height:7.7,width:7.6,dir:[1.4,3.3,10],look:[0,.1,0],halo:'#fff4a8',
    set:n=>amount.set(tamed(n,1e5,1e6)),
    update(t,dt) {
      const time=amount.step(dt), n=tamed(time/5,6000,16000), L=Math.log10(1+time), low=n?-2.05:-2.75; floor.position.y+=(low-floor.position.y)*(dt&&fit?1-Math.exp(-dt*6):1); if (n!==seen) { seen=n; lay(n); frame(.5*smooth(2.7,4.7,L)); }
      if (Math.abs(L-drawn)>(dt?.012:0)||L!==drawn&&time===last) { drawn=L; draw(ink,L); map.needsUpdate=true; } last=time;
      const s=n?wide(n):0, k=dt&&fit?1-Math.exp(-dt*6):1, up=smooth(2,5,s), h=s*K*up; desk.position.y+=((h*.93)-desk.position.y)*k; desk.position.z+=((-1.0*(1-up)-.15*s*up)-desk.position.z)*k; under.visible=up<.5;
      const tall=5.0+h*.93, goal=Math.min((n?5.35:6.2)/tall,7.3/Math.max(6.2+.9*smooth(0,6,n),s*2.3)); fit+=(goal-fit)*k; world.scale.setScalar(fit); desk.rotation.y=.05*Math.sin(t*.5); desk.rotation.z=up*.02*Math.sin(t*.9);
    },
  };
}
