// De smiley op het tekenbord. Voor elke minuut werk ligt er één verfrommeld blad.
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
// Met viltstift getekend: banen geel over elkaar, daarna de zwarte lijnen.
function drawing() {
  const W=896, H=1024, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), X=W/2, Y=H*.49, R=352;
  x.fillStyle='#fffdf6'; x.fillRect(0,0,W,H); const wob=(a,k)=>1+.008*Math.sin(a*3+k)+.005*Math.sin(a*7+k*2);
  const loop=(r,k)=>{ x.beginPath(); for (let i=0; i<=90; i++) { const a=i/90*tau; x[i?'lineTo':'moveTo'](X+Math.sin(a)*r*wob(a,k),Y+Math.cos(a)*r*wob(a,k)); } x.closePath(); };
  x.save(); loop(R-4,1); x.clip(); x.fillStyle='#ffd51f'; x.fillRect(0,0,W,H); x.translate(X,Y); x.rotate(-.42); x.globalCompositeOperation='multiply'; for (let i=-13; i<=13; i++) { x.strokeStyle=`rgba(255,${196+Math.round(18*rnd(i+40))},40,.42)`; x.lineWidth=38; x.lineCap='round'; x.beginPath(); x.moveTo(-420,i*30+8*rnd(i+20)); x.quadraticCurveTo(0,i*30+14*(rnd(i+30)-.5)*2,420,i*30+8*rnd(i+50)); x.stroke(); } x.restore();
  x.strokeStyle='#17131c'; x.lineCap=x.lineJoin='round'; x.lineWidth=17; loop(R,1); x.stroke(); x.lineWidth=7; loop(R+3,1.6); x.stroke();
  x.fillStyle='#17131c'; for (const [s,h] of [[-1,66],[1,62]]) { x.beginPath(); x.ellipse(X+s*106,Y-96,30,h,s*.03,0,tau); x.fill(); }
  x.lineWidth=19; x.beginPath(); x.moveTo(X-222,Y+70); x.bezierCurveTo(X-150,Y+262,X+150,Y+266,X+224,Y+66); x.stroke(); x.lineWidth=13; for (const s of [-1,1]) { x.beginPath(); x.moveTo(X+s*250,Y+82); x.quadraticCurveTo(X+s*222,Y+48,X+s*196,Y+56); x.stroke(); }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8; return map;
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
  shapes ??= { near:[0,1,2].map(s=>wad(s,7)),far:[0,1,2].map(s=>wad(s,2)),map:null };
  shapes.map??=drawing(); mood(root,{sky:1.35,key:2.8,rim:2.0,keyColor:'#fff0d8',groundColor:'#a0503f',from:[-5,8,8]});
  const { group,mesh,box,rod,disc }=kit, floor=group(root,0,-2.75,0), dark=col('#8a3040'), light=col('#b14a52'), tone=col('#000');
  ground(floor,{rx:9,rz:6,fade:.75,color:(x,z)=>tone.copy(dark).lerp(light,noise(x*.8,1,z*.8))});
  const world=group(floor), desk=group(world), lean=group(desk,0,.05,0); lean.rotation.x=-.20;
  const wood=(a,b)=>(x,y,z)=>col(a).lerp(col(b),.65*noise(x*7+2*noise(x,y*1.5,z),y*.7,z*7)+.25*noise(x*34,y*2,z*34));
  mesh(lean,tint(new THREE.BoxGeometry(4.15,4.75,.14,42,26,2).translate(0,2.42,-.09),wood('#d9a05f','#a86a34')),matte({roughness:.7})); mesh(lean,tint(new THREE.BoxGeometry(4.35,.17,.42,44,2,3).translate(0,.11,.10),wood('#c88c4c','#955a2a')),matte({roughness:.7}));
  for (const s of [-1,1]) mesh(desk,tint(new THREE.BoxGeometry(.16,4.5,.16,2,22,2).rotateX(.24).translate(s*1.5,2.05,-1.55),wood('#b87c40','#8a5226')),matte({roughness:.7}));
  // Het vel buigt onderaan licht om.
  const sheet=new THREE.PlaneGeometry(3.55,4.05,24,28), P=sheet.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i)/1.775, y=P.getY(i)/2.025; P.setZ(i,.012+.24*Math.max(0,x*.55-y-.55)**2+.05*Math.max(0,-x*.6-y-.8)); } sheet.computeVertexNormals(); mesh(lean,sheet,new THREE.MeshStandardMaterial({map:shapes.map,roughness:.82,side:THREE.DoubleSide}),0,2.42,0);
  box(lean,'#c8d0d8',0,4.52,.06,1.15,.20,.12,.05); box(lean,'#8f99a5',0,4.68,.03,.62,.26,.06,.05);
  // De zwarte viltstift ligt in het goot­je.
  const pen=group(lean,.55,.27,.17); pen.rotation.z=Math.PI/2; disc(pen,'#1d1923',0,0,0,.085,1.25,.085,22); disc(pen,'#fff4dc',0,.05,0,.089,.55,.089,22); disc(pen,'#1d1923',0,.72,0,.050,.22,.065,16); disc(pen,'#17131c',0,.87,0,.018,.10,.034,12); const under=blot(desk,2.5,1.5,'#3a0a18',.7,.012); under.position.z=-.5;
  const paint=matte({roughness:.9,flatShading:true}), near=shapes.near.map(g=>new THREE.InstancedMesh(g,paint,FINE)), far=shapes.far.map(g=>new THREE.InstancedMesh(g,paint,SHELL)); for (const m of [...near,...far]) { m.count=0; m.frustumCulled=false; world.add(m); }
  const pile=[...near,...far], core=mesh(world,new THREE.LatheGeometry(Array.from({length:22},(_,i)=>new THREE.Vector2(i/21+1e-4,K*hill(i/21))),40),new THREE.MeshStandardMaterial({color:'#e9ddcd',roughness:1,side:THREE.DoubleSide})); core.visible=false;
  const shades=new THREE.InstancedMesh(under.geometry,under.material.clone(),24); shades.material.opacity=.5; shades.count=0; shades.frustumCulled=false; shades.renderOrder=1; world.add(shades);
  const O=new THREE.Object3D(), amount=follow(5); let seen=-1, fit=0, front=2.3;
  // De eerste proppen liggen los op tafel, verder komen ze op een hoop die steeds dezelfde plekken vult.
  const spot=i=>{ const s=wide(i), few=smooth(26,10,i), q=Math.sqrt((i*.7548776662+.31)%1)*.98, a=i*2.39996+.7*rnd(i), x=Math.sin(a)*q*s, z=Math.cos(a)*q*s, y=s*K*hill(q); const A=[[-1.25,.0],[1.05,.35],[.0,.95],[-2.35,.75],[2.25,-.35],[-.75,1.55],[1.75,1.25],[2.95,.65],[-1.75,1.75],[.75,1.95],[-3.05,-.15],[2.6,1.9],[-.2,2.5],[-2.75,1.85],[3.4,-.5],[1.6,2.6]][i]||[Math.sin(a)*2.6,Math.cos(a)*1.4+.8]; return [x+(A[0]-x)*few,Math.max(.24,y+.10)*(1-few)+.24*few,z+(A[1]-z)*few]; };
  const lay=n=>{
    const end=Math.ceil(n), start=Math.max(0,end-SHELL), used=pile.map(()=>0), big=end<=FINE; front=1.05*(1-smooth(3,7,wide(n))); let blots=0;
    for (let i=start; i<end; i++) { const k=i%3+(big?0:3), m=pile[k], [x,y,z]=spot(i), born=clamp(n-i), s=born*(1+.95*clamp((i-1500)/7000))*(.88+.26*rnd(i+4)); O.position.set(x,y+.5*(1-born),z+front); O.rotation.set(rnd(i+1)*6,rnd(i+2)*6,rnd(i+3)*6); O.scale.setScalar(Math.max(1e-3,s)); O.updateMatrix(); m.setMatrixAt(used[k]++,O.matrix);
      if (i<24&&end<60) { O.position.set(x,.014,z+front); O.rotation.set(0,0,0); O.scale.set(.44*s,1,.36*s); O.updateMatrix(); shades.setMatrixAt(blots++,O.matrix); } }
    pile.forEach((m,k)=>{ m.count=used[k]; m.instanceMatrix.needsUpdate=true; }); shades.count=blots; shades.instanceMatrix.needsUpdate=true; core.visible=start>0; if (core.visible) core.scale.setScalar(wide(start)*.96); core.position.z=front;
  };
  return {
    height:7.7,width:7.6,dir:[1.4,3.3,10],look:[0,.1,0],halo:'#fff4a8',
    set:n=>amount.set(tamed(n,6000,16000)),
    update(t,dt) {
      const n=amount.step(dt), low=n?-2.05:-2.75; floor.position.y+=(low-floor.position.y)*(dt&&fit?1-Math.exp(-dt*6):1); if (n!==seen) { seen=n; lay(n); }
      const s=n?wide(n):0, k=dt&&fit?1-Math.exp(-dt*6):1, up=smooth(3.2,7,s), h=s*K*up; desk.position.y+=((h*.93)-desk.position.y)*k; desk.position.z+=((-1.0*(1-up)-.15*s*up)-desk.position.z)*k; under.visible=up<.5;
      const tall=5.0+h*.93, goal=Math.min((n?5.35:6.2)/tall,7.3/Math.max(6.2+.9*smooth(0,6,n),s*2.3)); fit+=(goal-fit)*k; world.scale.setScalar(fit); desk.rotation.y=.05*Math.sin(t*.5); desk.rotation.z=up*.02*Math.sin(t*.9);
    },
  };
}
