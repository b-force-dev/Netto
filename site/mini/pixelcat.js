// Een eigen spelfiguur (een kat met een sjaal) die uit een oude televisie stapt. Je gok is het aantal rijen pixels.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { Clay, join, wire, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { mood } from './growth.js';

const col=c=>new THREE.Color(c), TALL=2.86, CUBES=96;
const INK={ o:'#f58a2c', d:'#c95f1b', w:'#fff3dc', k:'#1b1626', p:'#ff8f8a', b:'#2f8fe0', n:'#1f66b4', g:'#7dff9a' };
// De kat, getekend op een raster van 16 bij 16 vakken; elk ander aantal rijen is een nieuwe bemonstering hiervan.
let drawing;
function cat() {
  if (drawing) return drawing; const n=512, u=n/16, c=document.createElement('canvas'); c.width=c.height=n; const x=c.getContext('2d',{willReadFrequently:true}); x.scale(u,u);
  const blob=(s,pts)=>{ x.fillStyle=s; x.beginPath(); pts.forEach((p,i)=>i?x.lineTo(...p):x.moveTo(...p)); x.closePath(); x.fill(); }, oval=(s,a,b,w,h,r=0)=>{ x.fillStyle=s; x.beginPath(); x.ellipse(a,b,w,h,r,0,tau); x.fill(); }, box=(s,a,b,w,h,r=.4)=>{ x.fillStyle=s; x.beginPath(); x.roundRect(a,b,w,h,r); x.fill(); };
  x.strokeStyle=INK.d; x.lineWidth=1.25; x.lineCap='round'; x.beginPath(); x.moveTo(5.5,13.2); x.bezierCurveTo(1.6,13.6,1.2,11,2.6,9.2); x.stroke(); oval(INK.w,2.6,9.1,.66,.7);
  box(INK.o,5,8.6,6,6,1.4); oval(INK.w,8,12.1,1.55,2.1); box(INK.d,5,14,2.1,2,.5); box(INK.d,8.9,14,2.1,2,.5); box(INK.w,5,15.2,2.1,.8,.3); box(INK.w,8.9,15.2,2.1,.8,.3); box(INK.o,3.9,9.7,1.6,3,.7); box(INK.o,10.5,9.7,1.6,3,.7);
  blob(INK.o,[[3,3.6],[3.05,0],[4,0],[6.4,2.6]]); blob(INK.o,[[13,3.6],[12.95,0],[12,0],[9.6,2.6]]); blob(INK.p,[[3.75,2.4],[3.8,1.05],[5.1,2.4]]); blob(INK.p,[[12.25,2.4],[12.2,1.05],[10.9,2.4]]);
  box(INK.o,2.9,2,10.2,6.3,2.6); box(INK.d,7.4,2,1.2,1.5,.3); oval(INK.w,8,7.05,2.9,1.35);
  box(INK.b,4,8.05,8,1.75,.7); box(INK.n,4,9.2,8,.6,.3); box(INK.b,10.1,9,1.75,3.2,.45); box(INK.n,10.1,11.5,1.75,.7,.25);
  
  // Ogen en neus horen alleen bij het fijne beeld; op een grof raster worden ze apart gezet.
  const bare=x.getImageData(0,0,n,n).data; oval(INK.k,5.5,5.05,.62,1.12); oval(INK.k,10.5,5.05,.62,1.12); oval('#ffffff',5.68,4.6,.2,.28); oval('#ffffff',10.68,4.6,.2,.28); blob(INK.k,[[7.05,6.05],[8.95,6.05],[8,7.0]]);
  return drawing={ c,data:x.getImageData(0,0,n,n).data,bare,n };
}
// Op elk grof raster staan de ogen even groot en recht tegenover elkaar, met de neus precies in het midden.
function features(n) {
  const u=n/16, set=new Set(), fill=(x,y,w,h)=>{ for (let j=0; j<h; j++) for (let i=0; i<w; i++) { set.add((y+j)*n+x+i); set.add((y+j)*n+n-1-x-i); } };
  const w=Math.max(1,Math.round(1.2*u)), h=Math.max(1,Math.round(2.2*u)), x=Math.max(1,Math.round(5.5*u-w/2)), y=Math.round(5.05*u-h/2); fill(Math.min(x,Math.floor((n-1)/2)-w),y,w,h);
  if (n>7) { const half=Math.max(1,Math.round(.95*u+(n%2)*.5)), tall=Math.max(1,Math.round(.95*u)), top=Math.max(y+h,Math.round(6.05*u)); for (let j=0; j<tall; j++) { const wide=Math.max(1,half-j); fill(Math.ceil(n/2)-wide,top+j,wide,1); } }
  return set;
}
// Eén raster van n rijen: per vak wint de kleur die er het meest in voorkomt.
function sample(n) {
  const all=cat(), { n:N }=all, own=n>4&&n<40, data=own?all.bare:all.data, q=N/n, S=6, out=[], dark=own?features(n):null;
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
    if (dark?.has(j*n+i)) { out.push([i,j,.106,.086,.149]); continue; }
    const votes=new Map(); for (let b=0; b<S; b++) for (let a=0; a<S; a++) { const p=4*(Math.floor((j+(b+.5)/S)*q)*N+Math.floor((i+(a+.5)/S)*q)), key=data[p+3]<128?-1:(data[p]>>3)<<10|(data[p+1]>>3)<<5|data[p+2]>>3; const v=votes.get(key)||{ c:0,p }; v.c++; votes.set(key,v); }
    let best=null, solid=0; for (const [key,v] of votes) if (key>=0) { solid+=v.c; if (!best||v.c>best.c) best=v; }
    if (solid>=S*S*.5||n===1) out.push([i,j,data[best.p]/255,data[best.p+1]/255,data[best.p+2]/255]);
  }
  return out;
}
function tint(geo,fn) { const g=geo.index?geo.toNonIndexed():geo, P=g.attributes.position, c=[]; for (let i=0; i<P.count; i++) { const t=fn(P.getX(i),P.getY(i),P.getZ(i)); c.push(t.r,t.g,t.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); return g; }

const SX=-.62, SY=.28, SW=3.75, SH=3.35;
function television() {
  const f=new Clay('#8a4f2a',.06); f.slab([0,.2,-.25],[5.9,4.5,2.5],.34).slab([0,.2,-1.5],[4.4,3.4,1.2],.5,{k:.3}).slab([0,.2,1.12],[5.45,4.05,.55],.26,{cut:true,k:.05});
  const g=f.build({cell:.062,box:[-3.1,-2.2,-2.3,3.1,2.6,1.2],shade:.6}), P=g.attributes.position, C=g.attributes.color, a=col('#a9632f'), b=col('#6b3518'), t=new THREE.Color();
  for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), side=Math.abs(x)>2.8, v=noise(x*.7+3,(side?y:z)*9+2*noise(x*1.3,y,z*1.3),side?z*.7:y*.7); t.copy(a).lerp(b,v*.75+.15*noise(x*3,y*30,z*30)); const k=C.getX(i)/.254; C.setXYZ(i,t.r*Math.min(1.1,k),t.g*Math.min(1.1,k),t.b*Math.min(1.1,k)); }
  const list=[[g,null,{gloss:.35}]];
  // Roomkleurige voorkant met een bolle rand om het glas.
  const m=new Clay('#efe2c4',.05); m.slab([0,.2,.86],[5.36,3.96,.34],.16).slab([SX,SY,.98],[SW+.42,SH+.38,.36],.17,{k:.06}).slab([SX,SY,1.22],[SW,SH,.80],.30,{cut:true,k:.05}); list.push([m.build({cell:.05,box:[-2.8,-1.9,.6,2.8,2.3,1.35],shade:.7}),null,{gloss:.3}]);
  const x=2.18, knob=(y,r,a)=>{ list.push([new THREE.CylinderGeometry(r*1.16,r*1.2,.06,36).rotateX(Math.PI/2).translate(x,y,1.05),'#3a2f36'],[new THREE.CylinderGeometry(r*.88,r,.22,28).rotateX(Math.PI/2).translate(x,y,1.17),'#d9b45a',{gloss:.6}],[new THREE.BoxGeometry(.05,r*1.5,.07).rotateZ(a).translate(x,y,1.30),'#8a6420']); };
  knob(1.62,.27,.5); knob(.78,.27,-.7); for (let i=0; i<7; i++) list.push([new THREE.CapsuleGeometry(.032,.52,3,8).rotateZ(Math.PI/2).translate(x,-.08-i*.165,1.035),'#3a2f36']);
  for (const s of [-1,1]) for (const z of [-1,.6]) list.push([wire([[s*2.1,-1.95,z],[s*2.42,-2.85,z*1.15]],.085,10,3),'#5c2f18',{gloss:.3}],[new THREE.CylinderGeometry(.1,.1,.09,12).translate(s*2.43,-2.86,z*1.15),'#d9b45a',{gloss:.6}]);
  for (const s of [-1,1]) list.push([wire([[s*.10,2.42,-.4],[s*1.25,3.95,-.55]],.024,8,3),'#cfd6dd',{gloss:.8}],[new THREE.SphereGeometry(.06,12,8).translate(s*1.25,3.95,-.55),'#cfd6dd',{gloss:.8}]); list.push([new THREE.SphereGeometry(.30,24,12,0,tau,0,Math.PI/2).scale(1,.62,1).translate(0,2.42,-.4),'#3a2f36',{gloss:.4}]);
  return join(list);
}
function stick() {
  const f=new Clay('#2c2733',.05); f.slab([0,.20,0],[1.25,.40,1.05],.13); const list=[[f.build({cell:.045,box:[-.75,-.05,-.65,.75,.48,.65],shade:.5}),null,{gloss:.3}]];
  list.push([new THREE.CylinderGeometry(.20,.25,.10,28).translate(-.16,.43,.02),'#17141c'],[wire([[-.16,.42,.02],[-.20,.95,.04]],.055,10,3),'#cfd6dd',{gloss:.7}],[new THREE.SphereGeometry(.19,28,18).translate(-.21,1.06,.04),'#e2382d',{gloss:.8}],[new THREE.CylinderGeometry(.13,.14,.10,26).translate(.38,.43,.26),'#e2382d',{gloss:.7}],[wire([[-.1,.14,-.5],[-.3,.05,-.9],[-1.1,.045,-1.1],[-1.5,.05,-1.7]],.035,8,26),'#17141c']); return join(list);
}

let shapes;
export function pixels(root,kit) {
  shapes ??= { tv:television(),stick:stick() };
  mood(root,{sky:1.15,key:2.5,rim:2.5,keyColor:'#ffeccd',from:[-5,8,8]});
  const { group,mesh }=kit, all=group(root,.05,.02,0), skin=matte({roughness:.62}); all.scale.setScalar(.90); mesh(all,shapes.tv,skin); mesh(all,shapes.stick,skin,1.9,-2.90,1.75).rotation.y=-.35; const shade=blot(all,3.4,2.0,'#0d0726',.6,-2.89); blot(all,.95,.8,'#0d0726',.6,-2.885).position.set(1.9,-2.885,1.75);
  // Bol glas met beeldlijnen.
  const u={ t:{value:0},lit:{value:0} }, glass=new THREE.PlaneGeometry(SW+.1,SH+.1,30,26), G=glass.attributes.position; for (let i=0; i<G.count; i++) { const x=G.getX(i)/SW*2, y=G.getY(i)/SH*2; G.setZ(i,.16*(1-.5*x*x)*(1-.5*y*y)); }
  mesh(all,glass,new THREE.ShaderMaterial({uniforms:u,vertexShader:'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec2 q;uniform float t,lit;
    void main(){ float r=dot(q*vec2(.9,1.),q*vec2(.9,1.)); float w=fwidth(q.y)*26.; float line=mix(.5+.5*sin(q.y*165.),.5,smoothstep(.5,2.4,w*2.)); vec3 c=mix(vec3(.040,.085,.200),vec3(.010,.018,.060),smoothstep(.05,1.5,r)); c+=vec3(.05,.16,.26)*lit*exp(-r*1.6); c*=.78+.34*line; c+=vec3(.05,.10,.16)*exp(-pow((fract(t*.09)*2.8-1.4-q.y)*5.,2.))*.35;
      vec2 h=(q-vec2(-.52,.62))*mat2(.93,.36,-.36,.93)/vec2(.42,.14); c+=vec3(.55,.68,.80)*exp(-dot(h,h)*1.8)*.20; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}),SX,SY,.84);
  const stage=group(all,SX,SY,1.02), cubes=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshPhongMaterial({shininess:40,specular:'#333333'}),4800); cubes.count=0; cubes.frustumCulled=false; stage.add(cubes);
  const fine=document.createElement('canvas'); fine.width=fine.height=512; const fx=fine.getContext('2d'), map=new THREE.CanvasTexture(fine); map.colorSpace=THREE.SRGBColorSpace; const flat=mesh(stage,new THREE.PlaneGeometry(TALL,TALL),new THREE.MeshBasicMaterial({map,transparent:true}),0,0,.18); flat.visible=false;
  const O=new THREE.Object3D(), tone=new THREE.Color(); let list=[], n=0, age=1, seen=-1;
  const pose=()=>{ const px=TALL/n, deep=Math.max(.16,Math.min(.62,px)); list.forEach(([i,j],k)=>{ const late=clamp(age*1.6-.6*(1-j/n)), pop=late*(1+.25*Math.sin(late*Math.PI)); O.position.set((i+.5-n/2)*px,(n/2-j-.5)*px,deep/2*pop); O.scale.set(px*.94*Math.max(.001,pop),px*.94*Math.max(.001,pop),deep*Math.max(.001,pop)); O.updateMatrix(); cubes.setMatrixAt(k,O.matrix); }); cubes.instanceMatrix.needsUpdate=true; };
  return {
    height:7.9,width:7.4,dir:[2.4,1.5,10],look:[0,.0,0],halo:'#f693df',
    set(v) {
      if (v===n&&seen===v) return; n=v; seen=v; age=0; list=n>0&&n<=CUBES?sample(n):[]; cubes.count=list.length; flat.visible=n>CUBES; u.lit.value=n?1:0;
      list.forEach((q,k)=>{ tone.setRGB(q[2],q[3],q[4],THREE.SRGBColorSpace).multiplyScalar(.94+.10*rnd(k+n)); cubes.setColorAt(k,tone); }); if (cubes.instanceColor) cubes.instanceColor.needsUpdate=true;
      if (flat.visible) { const m=Math.min(512,n), small=document.createElement('canvas'); small.width=small.height=m; small.getContext('2d').drawImage(cat().c,0,0,m,m); fx.imageSmoothingEnabled=false; fx.clearRect(0,0,512,512); fx.drawImage(small,0,0,512,512); map.needsUpdate=true; }
      if (n) pose();
    },
    update(t,dt) { u.t.value=t; if (list.length&&age<1) { age=dt?Math.min(1,age+dt*2.6):1; pose(); } stage.position.z=1.02+.03*Math.sin(t*1.1); all.rotation.y=.07*Math.sin(t*.45); },
  };
}
