/* Een telefoon op een fluwelen kussen, op een marktkraam in het blauwe uur. Hij is zo zwaar als de gok.
   Heel licht zweeft hij als een veertje. Zwaarder zakt hij steeds dieper weg, tot het kussen barst, de sokkel doormidden breekt en de planken knappen;
   op het laatst leunt het hele plein naar de kuil toe.
   Er staat niets naast waarvan je het gewicht kent: het kussen verklapt dus niets. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { join, noise, orb, wire } from '../clay.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit, lens } from './optics.js';
import { LAMP, market, sack, sheen } from './nightmarket.js';

const BRASS='#e0a23c', PALE='#ffd884', WOOD='#6b2f1c', DARK='#43190f', mix=(a,b,k)=>a+(b-a)*k, NUT=.60;
const TOP=5.65, HALF=4.0, PUFF=11.6, WIDE=17.5, LONG=12.6; // bovenkant van de sokkel; het kussen eronder, erboven, half breed en half diep
// Hoe diep iets zakt bij tien tot de macht w gram: overal even geleidelijk, zonder opvallend punt.
const along=list=>w=>{ let i=1; while (i<list.length-1&&list[i][0]<w) i++; const [a,b]=[list[i-1],list[i]]; return a[1]+(b[1]-a[1])*clamp((w-a[0])/(b[0]-a[0])); };
const HEFT=w=>clamp((w-1.1)/2.5), SAG=along([[3.7,0],[4.5,5],[5.5,17],[6.5,31],[7.6,46],[9,60]]), REACH=along([[3.5,34],[5.5,42],[7.6,60],[9,70]]);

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

function nut(sides,rows) { // een druppel met een lichte onderkant en streepjes naar de punt
  const pos=[], col=[], glo=[], idx=[], a=new THREE.Color('#b5662c'), b=new THREE.Color('#7a3a17'), pale=new THREE.Color('#e3bd86'), c=new THREE.Color();
  for (let i=0; i<=rows; i++) for (let j=0; j<=sides; j++) { const v=i/rows, e=j/sides*tau, th=v*Math.PI, r=Math.sin(th)*(1-.10*Math.cos(th))*NUT, y=(Math.cos(th)*(1+.20*Math.max(0,Math.cos(th))**5)*1.06)*NUT; pos.push(Math.sin(e)*r,y,Math.cos(e)*r); c.copy(a).lerp(b,sides>9?.65*noise(Math.sin(e)*4+3,v*1.3,Math.cos(e)*4+3)+.15*(j%2):.35); if (v>.74) c.lerp(pale,smooth(.74,.80,v)); if (v<.12) c.lerp(pale,.45); col.push(c.r,c.g,c.b); glo.push(v>.75?.05:.34); if (i<rows&&j<sides) { const p=i*(sides+1)+j, q=p+sides+1; if (i) idx.push(p,q,p+1); if (i<rows-1) idx.push(p+1,q,q+1); } }
  const g=new THREE.BufferGeometry(); for (const [k,d,n] of [['position',pos,3],['color',col,3],['aGloss',glo,1]]) g.setAttribute(k,new THREE.Float32BufferAttribute(d,n)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- sokkel en kussen ---------- */
const plinth=()=>bake((g,{ box,disc,ball })=>{
  shine(box(g,DARK,0,.9,0,35,1.4,24,.5),.35); shine(box(g,WOOD,0,2.9,0,32.4,3.2,21.8,.5),.42); shine(box(g,DARK,0,4.75,0,34,.7,23.2,.34),.4); shine(box(g,WOOD,0,5.3,0,30,.7,19.6,.3),.45);
  for (const x of [-16,16]) for (const z of [-10.6,10.6]) shine(ball(g,BRASS,x,.35,z,1,.6,1),.9);
  shine(box(g,'#7a3a22',0,2.95,10.98,8.6,2.2,.3,.12),.45); shine(ball(g,BRASS,0,2.95,11.45,.5,.5,.42),1); shine(disc(g,BRASS,0,2.95,11.18,.72,.12,.6,20),1).rotation.x=Math.PI/2;
});
// Dezelfde sokkel, doormidden gebroken: twee helften met een rafelige breuk.
const broken=s=>bake((g,{ box,ball })=>{
  for (const [c,y,h,w,d,r,l] of [[DARK,.9,1.4,35,24,.3,.35],[WOOD,2.9,3.2,32.4,21.8,.3,.42],[DARK,4.75,.7,34,23.2,.25,.4],[WOOD,5.3,.7,30,19.6,.25,.45]]) { shine(box(g,c,s*w/4,y,0,w/2,h,d,r),l); for (let i=0; i<9; i++) { const q=.5+1.9*rnd(i*3+y*7+s); box(g,i%3?'#b9743e':'#8a4c26',-s*q*.35,y+(rnd(i+y)-.5)*h*.5,(i-4)*d/9.4,q*1.5,h*(.25+.4*rnd(i*5+s)),d/9*.8).rotation.set(0,(rnd(i*7)-.5)*.5,(rnd(i*9+s)-.5)*.5); } }
  for (const z of [-10.6,10.6]) shine(ball(g,BRASS,s*16,.35,z,1,.6,1),.9);
});
// Een pluk vulling en een geknapte plank.
const cotton=()=>{ const c=document.createElement('canvas'), n=c.width=c.height=128, x=c.getContext('2d'); for (let i=0; i<46; i++) { const a=i*2.4, r=34*Math.sqrt(rnd(i*3)), X=64+Math.sin(a)*r, Y=66+Math.cos(a)*r*.8, R=15+13*rnd(i*5), g=x.createRadialGradient(X-R*.3,Y-R*.4,1,X,Y,R), l=Math.round(196+52*(1-Y/n)+14*rnd(i)); g.addColorStop(0,`rgba(${l+12},${l+4},${l-14},.85)`); g.addColorStop(.6,`rgba(${l},${l-10},${l-34},.5)`); g.addColorStop(1,`rgba(${l-20},${l-36},${l-62},0)`); x.fillStyle=g; x.fillRect(0,0,n,n); } const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; return t; };
const plank=()=>{ const s=new THREE.Shape([[-9,-2.6],[5,-2.6],[9.5,-1.7],[6,-.8],[11,.4],[7,1.2],[9,2.6],[-9,2.6]].map(p=>new THREE.Vector2(...p))); return join([[new THREE.ExtrudeGeometry(s,{ depth:1.5,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:1 }).rotateX(-Math.PI/2),'#9a5a30']]); };
const edge=(s,t)=>[WIDE*s*(1-.085*(1-t*t)*s*s),LONG*t*(1-.085*(1-s*s)*t*t)]; // de zijden zijn iets naar binnen getrokken, de punten steken uit
const plump=(s,t)=>Math.max(0,(1-s*s)*(1-t*t))**.40;
function trimming() { // gouden koord langs de naad en een kwast aan elke punt
  const L=[], line=[]; for (let i=0; i<4; i++) for (let k=0; k<14; k++) { const q=k/7-1, [s,t]=[[q,1],[1,-q],[-q,-1],[-1,q]][i], [x,z]=edge(s,t); line.push(V(x*1.004,0,z*1.004)); }
  const path=new THREE.CatmullRomCurve3(line,true), P=V(); for (let i=0; i<250; i++) { path.getPointAt(i/250,P); L.push([orb(P.x,P.y+.10*(i%2),P.z,.30,.25,.30,undefined,6),i%2?BRASS:PALE,{ gloss:.65 }]); }
  for (const s of [-1,1]) for (const t of [-1,1]) { const [x,z]=edge(s,t), a=Math.atan2(s*1.2,t); L.push([orb(x+s*.7,-.2,z+t*.5,.62,.62,.62),PALE,{ gloss:.8 }],[orb(x+s*1.2,-.9,z+t*.9,.46,.36,.46),BRASS,{ gloss:.8 }]); for (let i=0; i<16; i++) { const e=i*2.4, r=.42*Math.sqrt(i/16), X=x+s*1.35+Math.sin(e)*r, Z=z+t*1.0+Math.cos(e)*r; L.push([wire([[X,-1.0,Z],[X+Math.sin(a)*.3+Math.sin(e)*r*.6,-2.6,Z+Math.cos(a)*.3+Math.cos(e)*r*.6],[X+Math.sin(a)*.5+Math.sin(e)*r*.9,-3.7,Z+Math.cos(a)*.4+Math.cos(e)*r*.9]],.085,4,4),i%3?BRASS:PALE,{ gloss:.5 }]); } }
  return join(L);
}
const NS=68, NT=50;
function pillow() { // bovenkant beweegt mee, onderkant ligt stil
  const pos=[], col=[], idx=[], uv=[]; for (const up of [1,-1]) { const base=pos.length/3; for (let j=0; j<=NT; j++) for (let i=0; i<=NS; i++) { const s=Math.sin((i/NS*2-1)*Math.PI/2)*.35+(i/NS*2-1)*.65, t=Math.sin((j/NT*2-1)*Math.PI/2)*.35+(j/NT*2-1)*.65, [x,z]=edge(s,t); pos.push(x,up>0?0:-HALF*plump(s,t),z); uv.push(s,t); col.push(...VELVET); if (i<NS&&j<NT) { const p=base+j*(NS+1)+i, q=p+NS+1; up>0?idx.push(p,q,p+1,p+1,q,q+1):idx.push(p,p+1,q,p+1,q+1,q); } } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.st=uv; return g;
}
const VELVET=new THREE.Color('#8c0f28').toArray();
function velvet() { // fluweel licht op waar je er schuin langs kijkt
  const m=sheen({ roughness:.95 }), old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='varying vec3 vVel;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvVel=position;'); s.fragmentShader='varying vec3 vVel;\n'+s.fragmentShader.replace('#include <opaque_fragment>','{ float f=1.-max(dot(normal,normalize(vViewPosition)),0.); vec3 q=vVel*vec3(1.,1.,1.); float nap=fract(sin(dot(floor(q.xz*9.),vec2(12.9898,78.233)))*43758.5453)*.10+.06*sin(q.x*.9+1.4*sin(q.z*.7))+.05*sin(q.z*1.3+q.x*.5); outgoingLight*=(.40+.70*f)*(.95+nap); outgoingLight+=diffuseColor.rgb*vec3(1.5,1.2,1.35)*pow(f,2.6)*.42; }\n#include <opaque_fragment>'); }; m.customProgramCacheKey=()=>'fluweel'; return m;
}
const down=()=>{ // een donsveer: gebogen blad aan een schacht, met een paar kiertjes
  const pos=[], idx=[], N=13; for (let i=0; i<=N; i++) { const k=i/N, x=-.95+2.1*k, w=.40*Math.sin(Math.PI*Math.min(1,.10+.86*k))**.65*(i===5||i===9?.72:1), y=.30*Math.sin(k*2.6)-.1; for (const [s,lift] of [[-1,.16],[-.4,.05],[0,0],[.4,.05],[1,.16]]) pos.push(x+.24*Math.abs(s),y+lift*w*2,s*w); if (i<N) for (let j=0; j<4; j++) { const p=i*5+j; idx.push(p,p+1,p+5,p+1,p+6,p+5); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return join([[g,'#fff4e2'],[wire([[-1.25,-.22,0],[-.5,.06,0],[.2,.20,0],[1.1,.06,0]],.028,4,8),'#e0c79c']]); };

let shapes; const make={ plinth,left:()=>broken(-1),right:()=>broken(1),cotton,plank,trimming,pillow,down,nuts:()=>nut(9,6),bag:()=>sack() };
export function velvetPhone(root,kit,item) {
  shapes??={}; for (const k in make) shapes[k]??=make[k]();
  const scene=root.parent, { group,mesh,sign }=kit, u={ uGrit:{ value:grit() },uSag:{ value:0 },uReach:{ value:40 },uPull:{ value:0 } }, glow=glowTexture(); scene.fog=null;
  mood(root,{ sky:.95,skyColor:'#6f8ee6',groundColor:'#5c3524',key:0,rim:1.5,rimColor:'#7aa0ff' }); const [,sun,rim]=scene.children.filter(o=>o.isLight); sun.visible=false; rim.position.set(-6,5,-9);
  const lamp=new THREE.SpotLight('#ffc27a',26000,0,1.02,.7,1.9); lamp.position.copy(LAMP).add(V(0,-3,0)); lamp.target.position.set(0,0,-2); lamp.castShadow=true; lamp.shadow.mapSize.set(1024,1024); lamp.shadow.bias=-.0012; lamp.shadow.normalBias=.12; lamp.shadow.radius=4; Object.assign(lamp.shadow.camera,{ near:18,far:240 }); root.add(lamp,lamp.target);
  const front=new THREE.PointLight('#ffb27a',5200,0,1.8); front.position.set(-34,34,64); root.add(front); // de kraam aan de overkant schijnt ook een beetje mee
  const { skin,roof,lamp:pendant }=market(root,u,glow), cast=m=>{ m.castShadow=m.receiveShadow=true; return m; }, all=group(root);
  const foot=group(all); cast(mesh(foot,shapes.plinth,skin)); if (item.signs) for (const [m,x] of [['+',-9.4],['−',-6.6],['×',6.6],['÷',9.4]]) sign(foot,'#d79a3a',m,x,2.95,10.94,1.7,.22);
  const halves=[shapes.left,shapes.right].map((g,i)=>{ const q=group(all,i?17:-17); cast(mesh(q,g,skin,i?-17:17)); return q; });
  const cushion=group(all), soft=shapes.pillow.clone(); soft.st=shapes.pillow.st; const cloth=cast(mesh(cushion,soft,velvet())), cord=cast(mesh(cushion,shapes.trimming,skin)); cloth.frustumCulled=cord.frustumCulled=false;
  const float=group(all), mobile=phone(float,kit,skin); mobile.position.y=7.38;
  const o=new THREE.Object3D(), many=(shape,cap,mat=skin)=>{ const m=new THREE.InstancedMesh(shape,mat,cap); m.frustumCulled=false; root.add(cast(m)); return m; };
  // De zak met hazelnoten staat ernaast; wat er los ligt, rolt naar de kuil toe.
  const bag=group(all,50,0,-24); bag.rotation.y=.6; cast(mesh(bag,shapes.bag,skin)); { const dark=mesh(bag,new THREE.CircleGeometry(13.4,30).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color:'#2b150b' }),0,20.7,0); dark.frustumCulled=false; } const stock=new THREE.InstancedMesh(shapes.nuts,skin,230); stock.receiveShadow=true; stock.frustumCulled=false; bag.add(stock); for (let i=0; i<230; i++) { const r=13.2*Math.sqrt((i+.5)/230), a=i*2.399963; o.position.set(Math.sin(a)*r,20.6+2.6*(1-(r/13.2)**2)+.5*rnd(i),Math.cos(a)*r); o.rotation.set(rnd(i+1)*tau,rnd(i+2)*tau,rnd(i+3)*tau); o.updateMatrix(); stock.setMatrixAt(i,o.matrix); }
  const loose=many(shapes.nuts,34), white=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1,emissive:'#7a6040',emissiveIntensity:.5,side:2 }), fluff=many(shapes.down,46,white), boards=many(shapes.plank,13); fluff.castShadow=false;
  const WOOL=64, wool=new THREE.BufferGeometry(); wool.setAttribute('position',new THREE.BufferAttribute(new Float32Array(WOOL*3),3)); const stuffing=new THREE.Points(wool,new THREE.PointsMaterial({ map:shapes.cotton,color:'#fff0d8',size:8,transparent:true,depthWrite:false,alphaTest:.02 })); stuffing.material.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('gl_PointSize = size;','gl_PointSize = size*(.62+1.0*fract(float(gl_VertexID)*.618));'); }; stuffing.frustumCulled=false; stuffing.renderOrder=3; root.add(stuffing);
  // Barsten in het tafelblad: ze volgen de kuil en worden langer naarmate hij zwaarder is.
  const RAYS=15, SEG=9, ray=[], rayAt=new Float32Array(RAYS*(SEG+1)*6); for (let k=0; k<RAYS; k++) for (let i=0; i<SEG; i++) { const p=(k*(SEG+1)+i)*2; ray.push(p,p+2,p+1,p+1,p+2,p+3); } const crackGeo=new THREE.BufferGeometry(); crackGeo.setAttribute('position',new THREE.BufferAttribute(rayAt,3)); crackGeo.setIndex(ray); const cracks=mesh(root,crackGeo,new THREE.MeshBasicMaterial({ color:'#140703',side:2,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2 })); cracks.frustumCulled=false;

  const P=soft.attributes.position, flat=P.array.slice(), K=cord.geometry=cord.geometry.clone(), KP=K.attributes.position, taut=KP.array.slice(), half=(NS+1)*(NT+1); let made='';
  // Hoe zwaarder, hoe dieper de telefoon wegzakt en hoe hoger de punten van het kussen om hem heen komen.
  const cup=(x,z,a)=>a*(13*Math.min(1.2,(x/WIDE)**2)+2.4*Math.min(1.2,(z/LONG)**2)), tuck=(x,a)=>x*(1-.19*a*Math.min(1.2,(x/WIDE)**2));
  function press(D,thick,a) {
    const k=D.toFixed(3)+thick.toFixed(3)+a.toFixed(3); if (k===made) return; made=k; const spread=2.6+.22*D;
    for (let i=0; i<P.count; i++) { const x=flat[i*3], z=flat[i*3+2], up=cup(x,z,a); if (i>=half) { P.setXYZ(i,tuck(x,a),flat[i*3+1]*mix(1,.5,1-(thick-.42)/.58)+up,z); continue; }
      const s=soft.st[i*2], t=soft.st[i*2+1], full=PUFF*plump(s,t), dx=Math.max(0,Math.abs(x)-3.7), dz=Math.max(0,Math.abs(z)-1.0), q=Math.hypot(dx,dz), n=Math.atan2(z*1.6,x), e=Math.exp(-((q/spread)**1.25)), fold=.075*D*Math.sin(n*13+2*Math.sin(n*3))*Math.exp(-(((q-spread*.9)/(spread*.7))**2))*(1-e); let y=full-D*e*(full/PUFF)**.5; if (q<.4) y=Math.min(y,PUFF-D); P.setXYZ(i,tuck(x,a),(y+fold+.05*Math.sin(s*38)*(1-plump(s,t)))*thick+up*(1-e),z); }
    P.needsUpdate=true; soft.computeVertexNormals(); for (let i=0; i<KP.count; i++) { const x=taut[i*3], z=taut[i*3+2]; KP.setXYZ(i,tuck(x,a),taut[i*3+1]+cup(x,z,a),z); } KP.needsUpdate=true;
  }
  const view=lens(scene,item,{ near:4,far:16000,room:.95 }), s={ w:1.6,on:0,v:0 }; let n=0, first=true;
  return { width:6,height:5,dir:[0,.3,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      const start=first; if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      // Zwaarder is trager: de telefoon veert in het kussen na.
      const goal=n?Math.log10(n):1.6; if (dt&&!start) for (let i=0; i<3; i++) { const h=dt/3, stiff=mix(70,26,clamp(s.w/9)); s.v+=((goal-s.w)*stiff-s.v*mix(9,8.6,clamp(s.w/9)))*h; s.w+=s.v*h; } else { s.w=goal; s.v=0; } s.on+=((n?1:0)-s.on)*(start||!dt?1:glide(dt,5)); if (Math.abs((n?1:0)-s.on)<.003) s.on=n?1:0;
      const w=clamp(s.w,0,9.3), on=s.on, light=on*(1-smooth(.1,.95,w)), free=Math.max(1-on,light), heft=HEFT(w)*(1-free), D=(.2+14.6*HEFT(w))*(1-free), burst=smooth(3.4,4.1,w), snap=smooth(4.1,4.6,w), thick=mix(1,.42,smooth(3.45,4.6,w))+.07*light, S=SAG(w), R=REACH(w), pull=smooth(6.6,9,w)*.98; u.uSag.value=S; u.uReach.value=R; u.uPull.value=pull;
      const crush=mix(1,.55,smooth(5.2,7.4,w)); foot.position.y=-S; foot.visible=snap<=0; halves.forEach((h,i)=>{ h.visible=snap>0; h.position.y=-S; h.scale.y=crush; h.rotation.z=(i?1:-1)*.27*snap; }); cushion.position.y=-S+(TOP-4.2*snap)*crush+HALF*mix(1,.5,1-(thick-.42)/.58); cushion.rotation.z=.05*snap; press(D,thick,heft*mix(1,.34,burst));
      float.position.set(light*3*Math.sin(t*.9),cushion.position.y+(PUFF-D)*thick-.05+free*(2.3+.25*Math.sin(t*1.3))+light*(13+2.4*Math.sin(t*1.1)),0); float.rotation.set(-.13*(1-light)+light*.22*Math.sin(t*1.0+1),(1-on)*.22*Math.sin(t*.5)-.06+light*.35*Math.sin(t*.7),light*(-.62+.34*Math.sin(t*.8))+.10*snap,'YXZ');
      const at=(x,z)=>S/(1+(x*x+(z>0?z*.42:z)**2)/(R*R)); { const k=smooth(4.2,7.6,w), x=mix(50,41,k), z=mix(-24,-19,k); bag.position.set(x,-at(x,z)-.5*k,z); bag.rotation.z=.42*k; }
      for (let i=0; i<34; i++) { const a=i*2.399963+.6, far=27+44*rnd(i*3+1), k=smooth(4+.8*rnd(i),6.2+.8*rnd(i+5),w), r=mix(far,21+5*rnd(i+9),k), x=Math.sin(a)*r*1.05, z=Math.cos(a)*r*.9+3; o.position.set(x,NUT*.95-at(x,z)+(k>.5?.35*(i%3):0),z<-44?-44:z); o.rotation.set(rnd(i)*tau+(far-r)*.9,a,rnd(i+2)*tau); o.scale.setScalar(1); o.updateMatrix(); loose.setMatrixAt(i,o.matrix); } loose.instanceMatrix.needsUpdate=true;
      fluff.visible=light>.02||burst>0; if (fluff.visible) { fluff.count=burst>0?46:9; for (let i=0; i<fluff.count; i++) {
          if (burst<=0) { const a=i*2.4+t*.16*(i%2?1:-1), r=13+8*rnd(i), y=19+24*rnd(i*3)+2.4*Math.sin(t*.6+i*2); o.position.set(Math.sin(a)*r,y,Math.cos(a)*r*.5+2); o.rotation.set(.9+.5*Math.sin(t*.8+i),t*.3+i,.6*Math.sin(t*.7+i*2)); o.scale.setScalar(3.1*light); }
          // Gebarsten: een derde dwarrelt rond, de rest ligt op tafel.
          else { const a=i*2.399963+.3, air=i%3===0, e=burst*(.55+.45*rnd(i*7)), r=(air?10+15*rnd(i):19+19*rnd(i*3))*e+4, x=Math.sin(a)*r*1.12, z=Math.max(-40,Math.cos(a)*r*.8+4); o.position.set(x+(air?1.5*Math.sin(t*.5+i):0),air?cushion.position.y+4+26*rnd(i*5)*burst+1.8*Math.sin(t*.7+i*2):.5-at(x,z),z); o.rotation.set(air?.9+.5*Math.sin(t*.8+i):.1,i*1.7+(air?t*.25:0),air?.6*Math.sin(t*.6+i):.1); o.scale.setScalar((air?2.3:2.7)*Math.min(1,burst*2)); }
          o.updateMatrix(); fluff.setMatrixAt(i,o.matrix); } fluff.instanceMatrix.needsUpdate=true; }
      // Vulling puilt uit de naden en uit de scheur rond de telefoon.
      stuffing.visible=burst>0; if (stuffing.visible) { const Q=wool.attributes.position, a=heft*mix(1,.34,burst), y0=cushion.position.y; stuffing.material.size=mix(2,8.4,burst); for (let i=0; i<WOOL; i++) { if (i<22) { const x=(i/21*2-1)*9+1.2*(rnd(i)-.5); Q.setXYZ(i,x,y0+(PUFF*.74-D*.80*Math.exp(-x*x/46))*thick+cup(x,3,a)+.5+1.5*rnd(i*5)*burst,2.6+2.2*rnd(i*7)); } else { const u=(i-22)/(WOOL-23)*2-1, side=Math.abs(u)>.7, [x,z]=edge(side?Math.sign(u):u/.7,side?1-(Math.abs(u)-.7)*4.6:1); Q.setXYZ(i,tuck(x,a)*1.01,y0+cup(x,z,a)+.5+.9*(rnd(i*5)-.5),z+.9); } } Q.needsUpdate=true; }
      // De tafel: eerst barsten, dan planken die omhoog knappen.
      cracks.visible=snap>0; if (snap>0) { const long=mix(20,58,smooth(4.2,7.5,w)); for (let k=0; k<RAYS; k++) { const a0=(k+.6*rnd(k*3))/RAYS*tau, l=long*(.55+.6*rnd(k*5))*snap; for (let i=0; i<=SEG; i++) { const q=i/SEG, r=13+q*l, a=a0+(i?(rnd(k*17+i*3)-.5)*.34*(1-.4*q):0), x=Math.sin(a)*r*1.25, z=Math.min(70,Math.max(-44,Math.cos(a)*r)), b=(1-q)**.8*(.5+1.5*smooth(4.2,7,w))*(.5+rnd(k*7)); const p=(k*(SEG+1)+i)*6, cx=Math.cos(a)*b, cz=-Math.sin(a)*b; rayAt[p]=x+cx; rayAt[p+1]=.10-at(x+cx,z+cz); rayAt[p+2]=z+cz; rayAt[p+3]=x-cx; rayAt[p+4]=.10-at(x-cx,z-cz); rayAt[p+5]=z-cz; } } crackGeo.attributes.position.needsUpdate=true; }
      const pop=smooth(4.35,5.2,w); boards.visible=pop>0; if (pop>0) { for (let i=0; i<13; i++) { const a=(i+.5*rnd(i))/13*tau, r=25+7*rnd(i*3)+4*smooth(5,8,w), x=Math.sin(a)*r*1.12, z=Math.max(-40,Math.cos(a)*r*.86), k=Math.min(1,Math.max(0,pop*1.7-.7*rnd(i*7))); o.position.set(x,-at(x,z)-.9+k*2.2,z); o.rotation.set(0,Math.atan2(z,-x)+(rnd(i*5)-.5)*.5,(.16+.55*rnd(i*9))*k,'YXZ'); o.scale.set(.75+.4*rnd(i*11),1,.9+.5*rnd(i*13)); if (k<=0) o.scale.setScalar(1e-4); o.updateMatrix(); boards.setMatrixAt(i,o.matrix); } boards.instanceMatrix.needsUpdate=true; }
      roof.visible=w<4.8; pendant.forEach(q=>{ q.visible=w<4.8; });
      // Kader: telefoon en kussen; bij heel zwaar de hele kuil en het plein dat meebuigt.
      const slim=smooth(.95,.42,view.wide), deep=smooth(4.1,7.6,w); view.turn=-.15+.02*Math.sin(t*.2); view.tilt=mix(.20,mix(.23,.28,pull),deep); view.used=0; const X=mix(20,mix(38,22,slim),deep)*mix(1,.40,slim);
      view.put(-X,mix(3,-at(X,0),deep),8); view.put(X,mix(3,-at(X,0),deep),8); view.put(0,-S-mix(1,3,slim),12); view.put(0,mix(40.5+11*light,mix(25,2,pull),deep),0);
    } };
}
velvetPhone.pieces=Object.keys(make).map(k=>()=>{ (shapes??={})[k]??=make[k](); });
