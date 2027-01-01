/* Een ouderwetse huiskamer in de schemering: pruimkleurig behang, een schemerlamp, schilderijtjes en een raam met vitrage. De kamer ligt
   uit de scherpte, zoals op een foto. Ervoor staat een ronde tafel met een kanten kleed. De tafel ligt op y = 0; één eenheid is vijf centimeter. */
import * as THREE from 'three';
import { join, wire } from '../clay.js';
import { bake, shine } from '../craft.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, grit, shadows } from './optics.js';

export const LEG=15, TABLE=15.5; const FAR=-27, WIDE=150, TALL=60;
function wallpaper() {
  const c=document.createElement('canvas'), x=c.getContext('2d'), k=2048/WIDE; c.width=2048; c.height=Math.round(TALL*k); x.setTransform(k,0,0,-k,1024,c.height); const R=(col,a,b,w,h)=>{ x.fillStyle=col; x.fillRect(a,b,w,h); };
  R('#5b2f4c',-75,0,WIDE,TALL); for (let i=-25; i<25; i++) R(i%2?'#623453':'#55293f',i*3,14,1.5,42);
  for (let i=-25; i<26; i++) for (let j=0; j<11; j++) { x.save(); x.translate(i*3+.75,16+j*3.8+(i%2?1.9:0)); x.fillStyle='#8a5570'; for (const s of [-1,1]) { x.beginPath(); x.ellipse(s*.34,.1,.22,.62,s*-.5,0,tau); x.fill(); } x.beginPath(); x.ellipse(0,.55,.22,.62,0,0,tau); x.fill(); x.beginPath(); x.arc(0,-.65,.24,0,tau); x.fill(); x.restore(); }
  // Lambrisering, plint en kroonlijst.
  R('#3b2230',-75,0,WIDE,13.6); for (let i=-13; i<13; i++) { R('#4a2c3a',i*6+.6,2.6,4.8,9.4); R('#331c29',i*6+1.1,3.1,3.8,8.4); } R('#6d4350',-75,13.2,WIDE,.8); R('#2a1722',-75,0,WIDE,1.6); R('#c9a9a0',-75,55.4,WIDE,1.1); R('#a3827f',-75,56.5,WIDE,3.5);
  // Schemerlamp met zijn plas licht op het behang.
  const pool=(a,b,r,col,s)=>{ const g=x.createRadialGradient(a,b,0,a,b,r); for (let i=0; i<=8; i++) g.addColorStop(i/8,`rgba(${col},${s*(1-i/8)**2})`); x.fillStyle=g; x.fillRect(a-r,b-r,2*r,2*r); };
  x.globalCompositeOperation='lighter'; pool(-17,27,30,'255,150,70',.85); pool(-17,36,16,'255,170,90',.4); x.globalCompositeOperation='source-over';
  const frame=(a,b,w,h,f)=>{ R('rgba(20,8,16,.45)',a-w/2+.4,b-h/2-.6,w,h); R('#a97b3a',a-w/2,b-h/2,w,h); R('#6d4a22',a-w/2+.45,b-h/2+.45,w-.9,h-.9); R('#eadcc0',a-w/2+.65,b-h/2+.65,w-1.3,h-1.3); x.save(); x.beginPath(); x.rect(a-w/2+1.2,b-h/2+1.2,w-2.4,h-2.4); x.clip(); x.translate(a,b); f(w-2.4,h-2.4); x.restore(); };
  frame(-7.6,29.5,7.2,8.8,(w,h)=>{ R('#8fb3bd',-w/2,-h/2,w,h); x.fillStyle='#5f8a5e'; x.beginPath(); x.ellipse(1,-h/2,w*.8,2.4,0,0,tau); x.fill(); x.fillStyle='#e6c56a'; x.beginPath(); x.arc(-1,1.4,.7,0,tau); x.fill(); });
  frame(-7.4,21.2,5.2,4.4,(w,h)=>{ R('#d9b48a',-w/2,-h/2,w,h); x.fillStyle='#7a4632'; x.beginPath(); x.ellipse(0,-.5,.9,.6,0,0,tau); x.fill(); }); frame(-29,30,8,10,(w,h)=>{ R('#6f7f9c',-w/2,-h/2,w,h); R('#c9a27a',-w/2,-h/2,w,h*.4); });
  R('#7a5a34',-17.3,1,.6,20); x.fillStyle='#ffd99a'; x.beginPath(); x.moveTo(-21.2,21.4); x.lineTo(-12.8,21.4); x.lineTo(-14.6,28.6); x.lineTo(-19.4,28.6); x.fill(); pool(-17,23.4,5,'255,250,220',.95); R('#c98a4a',-21.2,21.1,8.4,.5);
  // Raam met avondblauw, vitrage en zware gordijnen.
  const dusk=x.createLinearGradient(0,15,0,44); dusk.addColorStop(0,'#e79a8c'); dusk.addColorStop(.22,'#a87fb0'); dusk.addColorStop(.55,'#5a6fb4'); dusk.addColorStop(1,'#2f4590'); R('#d9c3b4',9,14.6,17,31); x.fillStyle=dusk; x.fillRect(10,15.6,15,29); x.fillStyle='#3a3f6c'; x.beginPath(); x.moveTo(10,15.6); for (let i=0; i<=15; i++) x.lineTo(10+i,18.6+1.6*rnd(i*3)+(i>8&&i<12?2.4:0)); x.lineTo(25,15.6); x.fill(); R('#ffd27a',19.2,18.6,.5,.7); R('#ffd27a',14.1,17.4,.5,.6);
  R('#d9c3b4',17.1,15.6,.8,29); R('#d9c3b4',10,29.4,15,.8); for (let i=0; i<30; i++) { x.fillStyle=`rgba(255,236,226,${.10+.14*(i%3===0)})`; x.fillRect(10+i*.5,30,.34,14.6); } R('rgba(255,236,226,.22)',10,30,15,.8);
  for (const a of [6.2,23.4]) for (let i=0; i<7; i++) { const g=x.createLinearGradient(a+i*.76,0,a+i*.76+.76,0); g.addColorStop(0,'#5c1f33'); g.addColorStop(.45,'#9c3f52'); g.addColorStop(1,'#58203a'); x.fillStyle=g; x.fillRect(a+i*.76,3,.8,44); } R('#a97b3a',4.6,46.6,26,.7);
  // Lichtjes in de verte, als zachte schijfjes.
  x.globalCompositeOperation='lighter'; for (let i=0; i<34; i++) { const u=i/33, a=-42+84*u, b=39-5.2*Math.sin(u*Math.PI*4)**2-1.4*rnd(i), q=.62+.18*rnd(i*3); x.fillStyle=['rgba(255,196,110,.50)','rgba(255,150,120,.42)','rgba(255,220,160,.46)'][i%3]; x.beginPath(); x.arc(a,b,q,0,tau); x.fill(); }
  const out=document.createElement('canvas'), y=out.getContext('2d'); out.width=c.width; out.height=c.height; y.filter='blur(4px)'; y.drawImage(c,0,0); const t=new THREE.CanvasTexture(out); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=THREE.MirroredRepeatWrapping; t.repeat.x=2; t.offset.x=-.5; t.anisotropy=4; return t;
}
/* Het kleed: geweven linnen met een rand van kant, dat in plooien over de rand valt. */
function cloth() {
  const N=192, rows=[[0,0],[6,0],[TABLE-1,0],[TABLE-.1,-.03],[TABLE+.14,-.22],[TABLE+.25,-1.2],[TABLE+.5,-4],[TABLE+.7,-8.2]], P=[], I=[]; rows.forEach(([r,y],j)=>{ for (let i=0; i<=N; i++) { const a=i/N*tau, f=j>4?Math.sin(a*22+.8*Math.sin(a*5))*.42*Math.min(1,-y/3):0; P.push(Math.sin(a)*(r+f),y,Math.cos(a)*(r+f)); if (j&&i<N) { const p=(j-1)*(N+1)+i; I.push(p,p+N+1,p+1,p+1,p+N+1,p+N+2); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
function linen() {
  const m=new THREE.MeshStandardMaterial({ color:'#f1e2d6',roughness:.95,side:THREE.DoubleSide }); m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit; float hole(vec2 p,float r,float a){ return 1.-smoothstep(r-a,r+a,length(p)); }\n'+HEX+s.fragmentShader.replace('#include <color_fragment>',`float r=length(vP.xz), a=atan(vP.x,vP.z), run=r-vP.y, aa=clamp(length(fwidth(vP))*.7,.02,.5); vec4 n=texture2D(uGrit,vP.xz*.11); vec2 w=vP.xz*7.; float weave=(sin(w.x*6.2832)*sin(w.y*6.2832))*smoothstep(.16,.04,aa);
      diffuseColor.rgb*=.93+.09*n.r+.025*weave; vec3 rose=hex(196.,92.,104.);
      // Kantpatroon in twee banden: gaatjes, bloemetjes en een geschulpte rand.
      for (int i=0;i<2;i++) { float mid=i==0?11.4:19.6, k=i==0?64.:96.; float u=fract(a/6.2832*k)-.5, v=run-mid, s=mid*6.2832/k; if (i==1) s=${TABLE.toFixed(1)}*6.2832/k; vec2 q=vec2(u*s,v); float b=0.; for (int j=0;j<5;j++) { float t=float(j)*1.2566; b=max(b,hole((q-vec2(sin(t),cos(t))*.27)*vec2(1.,1.),.10,aa)); } b=max(b,hole(vec2((fract(a/6.2832*k*2.)-.5)*s*.5,abs(v)-.72),.10,aa)); diffuseColor.rgb=mix(diffuseColor.rgb,rose*.62,b*.55*smoothstep(.4,.1,aa)); diffuseColor.rgb=mix(diffuseColor.rgb,rose,.5*(1.-smoothstep(.035,.035+aa,abs(abs(v)-1.02)))); }`); }; m.customProgramCacheKey=()=>'kantkleed'; shadows(m); return m;
}
// Op tafel: twee cadeaus, een stapel bordjes met vorkjes en een theekop.
const treats=()=>bake((q,{ box,rod,lathe,group,curve })=>{
  const gift=(x,z,a,w,h,d,paper,ribbon)=>{ const g=group(q,x,0,z); g.rotation.y=a; box(g,paper,0,h/2,0,w,h,d,.08); box(g,ribbon,0,h/2,0,w*.16,h+.03,d+.03,.01); box(g,ribbon,0,h/2,0,w+.03,h+.03,d*.16,.01); for (let i=0; i<6; i++) { const t=i/6*tau+.3, r=.62; curve(g,ribbon,[[0,h+.05,0],[Math.sin(t)*r*.6,h+.55,Math.cos(t)*r*.6],[Math.sin(t)*r*1.15,h+.42,Math.cos(t)*r*1.15],[Math.sin(t)*r*.7,h+.12,Math.cos(t)*r*.7],[0,h+.05,0]],.085); } };
  gift(-8.6,-4.6,.45,3.6,2.5,3.2,'#4f8fc4','#ffe3a0'); gift(-11.2,.2,-.3,2.5,1.5,2.2,'#c8485e','#fff0da'); gift(9.6,-5.4,-.4,3.0,3.3,3.0,'#5b9a86','#ff9a8a');
  const p=group(q,9.4,0,.6); for (let i=0; i<5; i++) { shine(lathe(p,'#f8f0e6',[[0,.05+i*.17],[1.0,.05+i*.17],[1.65,.20+i*.17],[1.7,.24+i*.17],[1.0,.12+i*.17],[0,.12+i*.17]],40),.7); lathe(p,'#4b6fae',[[1.62,.20+i*.17],[1.72,.235+i*.17],[1.62,.25+i*.17]],40); }
  for (const [x,a] of [[-.25,.12],[.25,-.1]]) { const f=group(p,x,.93,0); f.rotation.y=a; shine(rod(f,'#d8c7a0',[0,0,1.2],[0,.02,-.35],.045),.9); for (const s of [-.11,0,.11]) shine(rod(f,'#d8c7a0',[s,.02,-.3],[s,.05,-.95],.026),.9); } });
// Papieren vlaggetjes aan een koord, dat tussen de muren hangt.
const bunting=()=>{ const L=[], at=(s,u)=>[s*44+u*44-22,12.8-6.2*(1-(2*u-1)**2)*.55+(s?.6:0),-16-2*s]; for (const s of [-1,0,1]) { L.push([wire(Array.from({ length:13 },(_,i)=>at(s,i/12)),.045,4,40),'#e9d6c4']); for (let i=0; i<15; i++) { const [x,y,z]=at(s,(i+.5)/15), g=new THREE.BufferGeometry(), b=(rnd(i+s*9)-.5)*.5; g.setAttribute('position',new THREE.Float32BufferAttribute([x-.95,y,z,x+.95,y,z,x+b*.4,y-2.3,z+b],3)); g.setIndex([0,2,1]); g.computeVertexNormals(); L.push([g,['#d9596a','#f0b65a','#5f93a8','#efe0cc','#8a6bb0'][(i+s*2+10)%5]]); } } return join(L); };

let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); };
export const PARLOUR_PARTS=[part('wall',wallpaper),part('cloth',cloth),part('treats',treats),part('flags',bunting)];
// uFire: hoeveel licht de kaarsjes geven.
export function parlour(parent,kit,uFire,skin) {
  PARLOUR_PARTS.forEach(f=>f()); const { group,mesh }=kit, all=group(parent);
  const wall=new THREE.MeshBasicMaterial({ map:made.wall }); wall.onBeforeCompile=s=>{ s.uniforms.uFire=uFire; s.fragmentShader='uniform float uFire;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb*=vec3(.74,.70,.80)+vec3(.62,.36,.16)*uFire;'); }; wall.customProgramCacheKey=()=>'behang';
  mesh(all,new THREE.PlaneGeometry(WIDE*2,TALL).translate(0,TALL/2-LEG,FAR),wall); mesh(all,new THREE.PlaneGeometry(300,120).rotateX(Math.PI/2).translate(0,TALL-LEG,FAR+60),new THREE.MeshBasicMaterial({ color:'#7a5a5c' })); mesh(all,new THREE.PlaneGeometry(300,120).rotateX(-Math.PI/2).translate(0,-LEG,FAR+60),new THREE.MeshStandardMaterial({ color:'#4a2a26',roughness:.8 }));
  const top=mesh(all,made.cloth,linen()); top.receiveShadow=true; const t=mesh(all,made.treats,skin); t.castShadow=t.receiveShadow=true; const flags=mesh(all,made.flags,new THREE.MeshBasicMaterial({ vertexColors:true,side:THREE.DoubleSide,color:'#dcb0a6' })); return { all,flags };
}
