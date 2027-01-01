/* Een sudoku in de krant, 's avonds laat onder de keukenlamp. Er staan precies zoveel cijfers in als de gok. De eerste zeventien vormen een echte puzzel met één oplossing.
   Meer dan eenentachtig past niet: de rest krijgt pootjes en loopt weg, in rijtjes over de krant, tegen de koffiekop op, over de hele tafel,
   tot de keuken onder de cijfers ligt. Zonder gok: een lege puzzel. Eén eenheid is één vakje; het tafelblad ligt op nul. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { bake, shine } from '../craft.js';
import { slow } from '../slow.js';
import { matte } from '../studio.js';
import { noise } from '../clay.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { HEX, grit, shadows } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { carpet, figures, legs } from './inkdigits.js';

const mix=(a,b,k)=>a+(b-a)*k, PAPER=.16, CLUES='000000010400000000020000000000050407008000300001090000300400200050100000000806000', ANSWER='693784512487512936125963874932651487568247391741398625319475268856129743274836159';
// De volgorde waarin de vakjes vol raken: eerst de echte puzzel, daarna de rest door elkaar.
const ORDER=(()=>{ const mixed=(l,s)=>l.map(i=>[rnd(i*7.3+s),i]).sort((a,b)=>a[0]-b[0]).map(q=>q[1]), all=[...Array(81).keys()]; return [...mixed(all.filter(i=>CLUES[i]!=='0'),3),...mixed(all.filter(i=>CLUES[i]==='0'),8)]; })();
const MUG=V(-8.9,0,-6.4), LAMP=V(-.50,.80,.33).normalize(), GAP=1.34, NEAR=420, FINE=560, MOST=2900;

/* ---------- looproute ---------- : één lange rij, van de rand van de puzzel in een steeds wijdere spiraal over de krant en de tafel */
const PITCH=1.36, PENCIL=[9.9,2.3,1.12], PLATE=[11.6,-9.6], onPaper=(x,z)=>PAPER*smooth(.15,-.1,Math.max(Math.abs(x)-7.9,-11.1-z,z-7.1));
// Hoe hoog de grond is: over het potlood en het bordje klimmen ze heen; bij de kop (show naar nul) gaan ze langs de wand omhoog.
function ground(x,z) { const a=x-PENCIL[0], b=z-PENCIL[1], c=Math.cos(PENCIL[2]), d=Math.sin(PENCIL[2]), u=Math.abs(a*c-b*d), v=Math.abs(a*d+b*c), p=.74*smooth(.95,.15,v)*smooth(5.6,4.6,u), q=Math.hypot(x-PLATE[0],z-PLATE[1]), k=Math.hypot(x-MUG.x,z-MUG.z); return Math.max(onPaper(x,z),p,q<4.6?smooth(4.5,3.9,q)*mix(.34,.76,smooth(2.4,3.9,q)):0,k<3.9?smooth(3.8,3.1,k)*mix(.26,.58,smooth(1.9,3.1,k)):0); }
const queue=slow(function*() { // punten op gelijke afstand: x, hoogte, z, zichtbaar
  const B=4.1, want=(MOST+4)*GAP, H=.22, out=[]; let u=0, o=.98, len=0, next=0, px=0, pz=0, first=true;
  while (len<want) { const arc=Math.PI*o/2, turn=8*B+4*arc; let q=(u%1)*turn, k=0; while (q>2*B+arc) { q-=2*B+arc; k++; } let x, z; if (q<2*B) { x=-B+q; z=B+o; } else { const a=(q-2*B)/o; x=B+Math.sin(a)*o; z=B+Math.cos(a)*o; } for (let i=0; i<k; i++) [x,z]=[z,-x];
    if (!first) len+=Math.hypot(x-px,z-pz); first=false; px=x; pz=z; while (len>=next) { const m=Math.hypot(x-MUG.x,z-MUG.z), c=Math.hypot(x-PLATE[0],z-PLATE[1]); out.push(x,ground(x,z),z,smooth(2.2,2.75,m)*smooth(1.9,2.6,c)*smooth(-28.6,-27.6,z)*smooth(41,40,Math.abs(x))*smooth(21.4,20.6,z)); next+=H; } const d=.06/turn; u+=d; o+=d*PITCH; if (out.length%4000<4) yield; }
  return { H,P:new Float32Array(out),n:out.length/4 }; });

/* ---------- krant ---------- */
const INK='#23212b';
// Koppen in een verzonnen schrift: stokken, bogen en rondjes.
function heading(x,X,Y,W,h,seed,tone='#3b3842') { x.save(); x.strokeStyle=tone; x.lineWidth=h*.17; x.lineCap='butt'; const w=h*.56; let q=X; for (let i=0; q<X+W-w; i++) { const k=Math.floor(rnd(seed+i*3.7)*6), b=Y+h, m=Y+h*.38, c=q+w*.42, r=w*.36; if (rnd(seed*2+i*5.3)<.17) { q+=w*.8; continue; } x.beginPath(); if (k===0) { x.moveTo(c,Y); x.lineTo(c,b); } else if (k===1) x.ellipse(c,(m+b)/2,r,(b-m)/2-h*.05,0,0,tau); else if (k===2) { x.moveTo(c-r,m); x.lineTo(c-r,b); x.moveTo(c-r,m+r); x.arc(c,m+r,r,Math.PI,0); x.lineTo(c+r,b); } else if (k===3) { x.moveTo(c-r,Y); x.lineTo(c-r,b); x.moveTo(c+r,(m+b)/2); x.ellipse(c,(m+b)/2,r,(b-m)/2-h*.05,0,0,tau); } else if (k===4) { x.moveTo(c-r,m); x.lineTo(c-r,b-r); x.arc(c,b-r,r,Math.PI,0,true); x.lineTo(c+r,m); } else x.ellipse(c,(m+b)/2,r,(b-m)/2-h*.05,0,.7,tau-.7); x.stroke(); q+=w*(k?1.18:.7); } x.restore(); }
function squiggle(x,X,Y,W,h,seed,tone=INK) { x.fillStyle=tone; for (let q=X,i=0; q<X+W-h*.4; i++) { const w=Math.min(X+W-q,h*(1.2+3.2*rnd(seed+i*3.1))); for (let k=q; k<q+w-h*.2; k+=h*.58) { const r=rnd(seed+k), t=r<.25?h*1.25:r<.35?h*.5:h*.86; x.fillRect(k,Y+h-t,h*.42,t); } q+=w+h*.42; } }
function newspaper() { // 16 breed en 20 hoog; de puzzel zelf komt op (0,0) in de wereld
  const s=90, W=16*s, H=18.4*s, c=document.createElement('canvas'), x=c.getContext('2d'), ox=8*s, oy=11.2*s; c.width=W; c.height=H; x.fillStyle='#f1e8d4'; x.fillRect(0,0,W,H);
  for (let i=0; i<2600; i++) { x.fillStyle=i%2?'rgba(120,100,70,.05)':'rgba(255,255,255,.10)'; x.fillRect(rnd(i*3)*W,rnd(i*5)*H,2+14*rnd(i),1.5); }
  const block=(X,Y,w,h,seed,lh=17)=>{ for (let y=Y,i=0; y<Y+h-lh*.6; y+=lh,i++) squiggle(x,X,y,(i%7===6?.45+.4*rnd(seed+i):1)*w,lh*.48,seed+i*17,'#a29a98'); };
  heading(x,70,52,W-140,82,5); x.fillStyle=INK; x.fillRect(60,160,W-120,5); x.fillRect(60,172,W-120,2);
  // Een foto van een berglandschap, in grijs.
  const px=70, py=205, pw=560, ph=300, g=x.createLinearGradient(0,py,0,py+ph); g.addColorStop(0,'#b9b4ae'); g.addColorStop(1,'#e2dccf'); x.fillStyle=g; x.fillRect(px,py,pw,ph); x.save(); x.beginPath(); x.rect(px,py,pw,ph); x.clip(); x.fillStyle='#f4efe2'; x.beginPath(); x.arc(px+420,py+80,34,0,tau); x.fill(); for (const [a,b,k,t] of [[.30,.5,90,'#8f8a88'],[.52,.8,60,'#6a666a'],[.74,1.7,36,'#454249']]) { x.fillStyle=t; x.beginPath(); x.moveTo(px,py+ph); for (let q=0; q<=pw; q+=8) x.lineTo(px+q,py+ph*a-k*(noise(q*.012*b+a*9,a*5,1)-.5)*2); x.lineTo(px+pw,py+ph); x.fill(); } x.restore();
  heading(x,670,206,W-740,50,31); heading(x,670,272,W-900,50,47); block(670,340,(W-760)/2,180,60); block(690+(W-760)/2,340,(W-760)/2,180,90); x.fillRect(60,548,W-120,2);
  const L=ox-4.5*s, R=ox+4.5*s, T=oy-4.5*s; block(70,590,L-120,H-660,200); block(R+50,590,W-R-120,H-660,500); heading(x,L+4,T-44,330,30,77); 
  // De puzzel zelf: dunne en dikke lijnen op wit.
  x.fillStyle='#fffaee'; x.fillRect(L,T,9*s,9*s); for (let i=0; i<=9; i++) { const w=i%3?2.4:7; x.fillStyle=i%3?'#8b8690':INK; for (const a of [0,1]) a?x.fillRect(L+i*s-w/2,T-3.5,w,9*s+7):x.fillRect(L-3.5,T+i*s-w/2,9*s+7,w); } for (const i of [0,3,6,9]) { x.fillStyle=INK; x.fillRect(L+i*s-3.5,T-3.5,7,9*s+7); x.fillRect(L-3.5,T+i*s-3.5,9*s+7,7); }
  block(L,T+9*s+30,9*s,H-T-9*s-80,900); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=8; return t;
}
const sheetGeo=(lift,seed)=>{ const g=new THREE.PlaneGeometry(16,18.4,40,46).rotateX(-Math.PI/2).translate(0,0,-2), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), z=P.getZ(i), q=Math.max(0,(x/8+(z+2)/9.2)-1.35), e=Math.max(0,(-x/8-(z+2)/9.2)-1.5); P.setY(i,lift+(q*q*2.3+e*e*2.0)*(seed?.55:1)+.05*Math.max(0,noise(x*.35+seed,z*.3,2)-.5)*smooth(4.6,6.5,Math.max(Math.abs(x),Math.abs(z)))); } g.computeVertexNormals(); return g; };

/* ---------- materialen ---------- : één warme lichtkring, daarbuiten blauwe nacht */
const POOL='uniform sampler2D uGrit; uniform float uPool; varying vec3 vP; float pool(vec3 p){ float r=length((p.xz-vec2(-.6,-.4))*vec2(1.,1.12)); return .035+1.05*exp(-pow(r/uPool,2.6))+.10*exp(-r/uPool*.9); }\n';
function lamplit(u,{ options={},glsl='',key='',vert='',head='' }={}) {
  const m=matte(options), old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP;\n'+head+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+vert).replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vP=(modelMatrix*q).xyz; }');
    s.fragmentShader=HEX+POOL+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{ float k=pool(vP); reflectedLight.directDiffuse*=k; reflectedLight.directSpecular*=k; }'); }; m.customProgramCacheKey=()=>'sudoku'+key; shadows(m); return m;
}
const tints=g=>{ const n=g.attributes.position.count; if (!g.attributes.color) g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3)); if (!g.attributes.aGloss) g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n),1)); return g; };
const things=slow(function*() { return bake((g,{ group,lathe,ring,rod,disc,ball,box,curve })=>{
  // Koffiekop op een schotel.
  const m=group(g,MUG.x,0,MUG.z); m.rotation.y=.5; shine(lathe(m,'#e9e1d6',[[0,.10],[1.9,.10],[2.0,.18],[3.1,.42],[3.25,.55],[3.12,.58],[1.95,.30],[0,.26]],56),.7); shine(lathe(m,'#c8473c',[[0,.30],[1.35,.30],[1.5,.42],[2.02,2.0],[2.16,3.55],[2.10,3.66],[1.98,3.55],[1.84,2.0],[1.3,.6],[0,.55]],56),.75); shine(disc(m,'#2a1510',0,3.02,0,1.96,.04,1.96,44),1); const h=shine(curve(m,'#c8473c',[[1.98,3.0,0],[3.0,3.05,0],[3.35,2.2,0],[2.8,1.35,0],[1.86,1.25,0]],.24),.75); h.rotation.y=0;
  shine(rod(m,'#cfd3dc',[-2.6,.66,1.4],[1.6,.50,2.45],.09),1); shine(ball(m,'#cfd3dc',2.0,.50,2.52,.55,.10,.34),1);
  // Potlood met gum, naast de puzzel.
  const p=group(g,9.9,.36,2.3); p.rotation.y=1.12; const Y='#e8a92e', Q=disc(p,Y,0,0,0,.34,7.6,.34,6); Q.rotation.z=Math.PI/2; const e=shine(disc(p,'#c9ccd4',-4.1,0,0,.36,.7,.36,20),1); e.rotation.z=Math.PI/2; const r=disc(p,'#e78b93',-4.75,0,0,.34,.7,.34,20); r.rotation.z=Math.PI/2; const w=disc(p,'#e6c79a',4.30,0,0,.34,1.0,.09,12); w.rotation.z=-Math.PI/2; const t=disc(p,'#26242c',4.92,0,0,.09,.26,.01,10); t.rotation.z=-Math.PI/2;
  // Bordje met koekjes, half in het donker.
  const k=group(g,11.6,0,-9.6); shine(lathe(k,'#dfe3ea',[[0,.12],[2.2,.12],[2.4,.22],[3.9,.62],[4.0,.74],[3.86,.76],[2.3,.36],[0,.30]],56),.7); for (const [x,y,z,a] of [[-.9,.55,.4,.1],[1.0,.55,-.5,.5],[.2,1.02,.35,.9]]) { const c=group(k,x,y,z); c.rotation.set(.06*a,a*3,.10); lathe(c,'#b9793c',[[0,-.24],[1.2,-.24],[1.34,-.08],[1.28,.14],[.9,.24],[0,.28]],26); for (let i=0; i<9; i++) { const q=i*2.4, d=.95*Math.sqrt(i/9); ball(c,'#3a2018',Math.sin(q)*d,.24-.05*d,Math.cos(q)*d,.15,.11,.14); } }
}); });
export function sudokuTable(root,kit,item) {
  const scene=root.parent, { mesh,group }=kit, u={ uGrit:{ value:grit() },uPool:{ value:13 },uTime:{ value:0 },uPile:{ value:0 } }; scene.background=new THREE.Color('#0d1030'); scene.fog=null; const [,sun]=scene.children.filter(o=>o.isLight);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02; sun.shadow.radius=3; scene.add(sun.target);
  const lay=(g,m,cast=false)=>{ const q=mesh(root,tints(g),m); q.castShadow=cast; q.receiveShadow=true; q.frustumCulled=false; return q; };
  lay(new THREE.BoxGeometry(84,1.6,52).translate(0,-.8,-4),lamplit(u,{ key:'tafel',options:{ roughness:.42 },glsl:'vec2 q=vP.zx; float pl=floor(q.x/5.2), h=fract(sin(pl*12.99)*43758.5); q.y+=h*37.; float a=texture2D(uGrit,vec2(q.y*.010,q.x*.11+h)).r, b=texture2D(uGrit,vec2(q.y*.05,q.x*.8)).a, r=.5+.5*sin((a*8.+q.x*.35)*5.), e=abs(fract(q.x/5.2)-.5); diffuseColor.rgb=mix(hex(104.,58.,34.),hex(166.,100.,58.),a*.6+.28*r+.25*(h-.5))*(.78+.34*b)*(1.-.6*smoothstep(.488,.497,e));' }));
  const pages=lamplit(u,{ key:'vel',options:{ roughness:.95 },glsl:'diffuseColor.rgb=hex(226.,216.,196.)*(.9+.1*texture2D(uGrit,vP.xz*.1).r);' }), p1=lay(sheetGeo(.03,5),pages,true), p2=lay(sheetGeo(.085,9),pages,true); p1.rotation.y=.045; p2.rotation.y=-.022; const news=lay(sheetGeo(PAPER-.012,0),lamplit(u,{ key:'krant',options:{ map:newspaper(),roughness:.92 } }),true);
  lay(things(),lamplit(u,{ key:'ding',options:{ roughness:.62 } }),true);
  // Keukenraam met de nacht erachter.
  const back=lay(new THREE.PlaneGeometry(150,70).translate(0,20,-32),lamplit(u,{ key:'wand',options:{ roughness:1 },glsl:`vec2 q=vP.xy-vec2(9.,19.); vec2 a=abs(q)-vec2(15.,11.); float in1=step(max(a.x,a.y),0.), rim=step(max(a.x,a.y),1.1); vec2 m=abs(vec2(abs(q.x)-7.5+7.5*step(abs(q.x),3.75),q.y-2.)); vec3 wall=mix(hex(62.,74.,128.),hex(72.,84.,140.),texture2D(uGrit,vP.xy*.03).r); diffuseColor.rgb=mix(wall,hex(196.,200.,226.),rim)*.9;`,
    }));
  const pane=mesh(root,new THREE.PlaneGeometry(30,22),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; uniform sampler2D uGrit; uniform float uTime; ${HEX} void main(){ float h=q.y/22.+.5; vec3 c=mix(hex(74.,96.,190.),hex(20.,28.,92.),smoothstep(.1,1.,h)); vec2 g=q*1.1, id=floor(g); float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); c+=step(.90,r)*smoothstep(.16,.0,length(fract(g)-.5))*(.5+.4*sin(uTime*1.5+r*90.)); float d=length(q-vec2(-7.,4.)); c+=hex(190.,200.,255.)*.35*exp(-d*.35); c=mix(c,hex(255.,246.,214.)*(.86+.14*texture2D(uGrit,q*.11).r),smoothstep(2.3,2.2,d)); float roof=-5.+2.6*abs(fract(q.x*.11+.2)-.5)*2.*step(.0,sin(q.x*.35))+1.2*texture2D(uGrit,vec2(q.x*.02,.3)).r; c=mix(c,hex(22.,24.,66.),smoothstep(roof+.05,roof,q.y)); vec2 w=abs(fract(vec2(q.x*.5,q.y*.45))-.5); c=mix(c,hex(255.,196.,104.),step(w.x,.22)*step(w.y,.28)*step(.72,fract(sin(dot(floor(vec2(q.x*.5,q.y*.45)),vec2(7.1,3.7)))*931.))*step(q.y,roof-1.)); c=mix(c,hex(150.,156.,196.),max(smoothstep(.36,.32,abs(abs(q.x)-7.5*step(3.75,abs(q.x)))),smoothstep(.36,.32,abs(q.y-1.5)))); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }` }),9,19,-31.9);
  // Damp boven de koffie.
  const steam=mesh(root,new THREE.PlaneGeometry(4.6,7.5,1,10).translate(0,3.7,0),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,vertexShader:'varying vec2 q; uniform float uTime; void main(){ q=uv; vec3 p=position; p.x+=.5*sin(uv.y*5.-uTime*.9)*uv.y; vec4 c=modelViewMatrix*vec4(0.,0.,0.,1.); vec4 e=viewMatrix*modelMatrix*vec4(0.,p.y,0.,1.); e.x+=p.x; gl_Position=projectionMatrix*e; }',fragmentShader:'varying vec2 q; uniform sampler2D uGrit; uniform float uTime; void main(){ float n=texture2D(uGrit,vec2(q.x*.34+.1*sin(q.y*4.),q.y*.30-uTime*.045)).r, a=smoothstep(.46,.74,n)*smoothstep(0.,.16,q.y)*smoothstep(1.,.45,q.y)*smoothstep(0.,.36,q.x)*smoothstep(1.,.64,q.x); gl_FragColor=vec4(1.,.88,.74,a*.30); }' }),MUG.x,3.1,MUG.z); steam.frustumCulled=false;

  /* cijfers */
  const ink=new THREE.MeshPhysicalMaterial({ color:'#14152b',roughness:.40,clearcoat:.35,clearcoatRoughness:.35 }); shadows(ink); { const old=ink.onBeforeCompile; ink.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvP=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;'); s.fragmentShader=POOL+s.fragmentShader.replace('#include <lights_fragment_end>','#include <lights_fragment_end>\n{ float k=pool(vP); reflectedLight.directDiffuse*=k; reflectedLight.directSpecular*=k; }').replace('#include <opaque_fragment>','outgoingLight+=vec3(.05,.06,.14)*.5*(1.-min(1.,pool(vP)));\n#include <opaque_fragment>'); }; }
  const sets=figures().map((g,i)=>{ const m=new THREE.InstancedMesh(g,ink,i<9?190:420); m.count=0; m.frustumCulled=false; m.castShadow=i<9; root.add(m); return m; });
  const walk=new THREE.MeshStandardMaterial({ color:'#1a1c3a',roughness:.6,side:2 }); walk.onBeforeCompile=s=>{ s.uniforms.uTime=u.uTime; s.vertexShader='attribute vec2 poot; uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float a=uTime*11.+poot.x+instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3; transformed.z+=.13*poot.y*sin(a); transformed.y+=.10*poot.y*poot.y*max(0.,cos(a)); }'); };
  const feet=new THREE.InstancedMesh(legs(),walk,NEAR+90); feet.count=0; feet.frustumCulled=false; root.add(feet);
  // De hoop: een berg cijfers die van buitenaf over de tafel groeit, met een gat rond de puzzel.
  const heap=new THREE.PlaneGeometry(96,60,120,76).rotateX(-Math.PI/2).translate(0,0,-4), HP=heap.attributes.position, hill=[]; for (let i=0; i<HP.count; i++) { const x=HP.getX(i), z=HP.getZ(i), r=Math.hypot(x,(z+.5)*1.12); hill.push(smooth(5.6,24,r)*mix(1,.16,smooth(0,9,z))*(.72+.7*noise(x*.14+3,1,z*.14))+.10*(noise(x*.9,3,z*.9)-.5)*smooth(6,9,r),r+3.5*(noise(x*.22,7,z*.22)-.5)); }
  const mound=mesh(root,tints(heap),lamplit(u,{ key:'hoop',options:{ roughness:.55 },head:'attribute float ver; uniform float uPile; varying float vRim;\n',vert:'vRim=ver;',glsl:'vec2 q=vP.xz*.045; if (vRim+22.*texture2D(uHeap,q).g<vShow) discard; diffuseColor.rgb=texture2D(uHeap,q).rgb*1.7+.6*texture2D(uHeap,q*1.37+.31).rgb;' })); mound.receiveShadow=true; mound.castShadow=true; mound.visible=false; mound.frustumCulled=false; heap.setAttribute('ver',new THREE.Float32BufferAttribute(hill.filter((_,i)=>i%2),1)); { const old=mound.material.onBeforeCompile; u.uHeap={ value:carpet() }; u.vShow={ value:99 }; mound.material.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader='uniform sampler2D uHeap; uniform float vShow; varying float vRim;\n'+s.fragmentShader; }; }
  if (item.signs) for (const [m,x,z,a] of [['+',-3.2,7.3,.9],['×',11,5.2,.9],['÷',-12.4,1.4,1.1]]) { const s=kit.sign(root,'#5f3820',m,x,z>7?.02:.03,z,a,.06); s.rotation.x=-Math.PI/2; }

  const T=queue(), R=81, O=new THREE.Object3D(), M=new THREE.Matrix4(), X=V(), Y=V(), Z=V(), P=V(), Q=V(), st={ l:-1,now:0 }, eye=V(), look=V(), used=new Int32Array(18); let n=0, first=true, drawn=-1, piled=-1;
  const put=(k,pos,ahead,up,size,stand)=>{ Z.copy(ahead).negate(); X.crossVectors(up,Z).normalize(); Z.crossVectors(X,up); M.makeBasis(X,up,Z).scale(Q.set(size,size,size)).setPosition(pos.x+up.x*stand,pos.y+up.y*stand,pos.z+up.z*stand); const m=sets[k-1]; if (used[k-1]<m.instanceMatrix.count) m.setMatrixAt(used[k-1]++,M); return M; };
  viewfinder(scene,w=>{ const far=smooth(1.95,5.2,st.l), end=smooth(4.2,8.6,st.l), slim=smooth(1.25,.75,w), tilt=mix(mix(.98,.64,far),.44,end), D=mix(24,44,far); look.set(mix(mix(.3,0,slim),1.0*(1-slim),far),mix(0,2.5,end),mix(mix(-1.0,-.5,slim),-4.5,far)); eye.set(look.x+.6*(1-far),D*Math.sin(tilt),look.z+D*Math.cos(tilt)); return { eye,look,half:mix(mix(.300,.265,slim),.315,far)*mix(1,1.10,end)*Math.max(1,mix(.90,.80,far)/w),near:2,far:160 }; });
  return { width:4,height:4,dir:[0,1,1],look:[0,0,0],halo:'#000000',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; }
      u.uTime.value=t; const lg=n?Math.log10(n):0; st.l+=(lg-st.l)*glide(dt,2.8); if (st.l<0||Math.abs(lg-st.l)<.0008) st.l=lg; const want=Math.min(n,R+MOST), goal=want?want+1:0; st.now+=(goal-st.now)*glide(dt,3)+(dt?Math.sign(goal-st.now)*Math.min(Math.abs(goal-st.now),dt*8):0); if (Math.abs(goal-st.now)<.02) st.now=goal; const count=Math.min(want&&st.now>want?want:Math.ceil(st.now),Math.ceil(st.now));
      used.fill(0); let on=0; const stand=(size,m)=>{ if (on<feet.instanceMatrix.count) { feet.setMatrixAt(on++,m); } };
      const walkers=Math.max(0,count-R), restless=smooth(40,90,st.now);
      for (let i=0; i<Math.min(count,R); i++) { const c=ORDER[i], k=clamp(st.now-i), pop=k*(1+.5*Math.sin(k*3.14)), turn=i*2.39, wake=dt?smooth(.965-.05*restless,1,Math.sin(t*.55+turn*3.1)):0; P.set(c%9-4,PAPER+.012,Math.floor(c/9)-4); const a=.05*(rnd(i+3)-.5)*2+.22*wake*Math.sin(t*9+i); Q.set(Math.sin(a),0,-Math.cos(a)); Y.set(0,1,0); const s=.76*pop, m=put(+ANSWER[c],P,V().copy(Q),Y,s,.17*wake*s); if (wake>.05) stand(s,m.clone().scale(Q.set(wake,wake,wake))); }
      // De weglopers: achter elkaar aan, voorop het verst weg. Telkens stapt er één de puzzel uit.
      const step=t*.85/GAP, gone=Math.floor(step), part=step-gone; for (let i=0; i<walkers; i++) { const a=(i+part)*GAP/T.H, q=Math.min(T.n-2,Math.floor(a)), f=Math.min(1,a-q), b=q*4, A=T.P; P.set(mix(A[b],A[b+4],f),mix(A[b+1],A[b+5],f),mix(A[b+2],A[b+6],f)); const show=mix(A[b+3],A[b+7],f)*(i?1:dt?smooth(0,.5,part):1)*(i===walkers-1&&dt?smooth(1,.6,part):1)*clamp(st.now-R-i); if (show<.05) continue;
        const e=Math.min(T.n-2,q+2)*4, id=i-gone; Z.set(A[e]-A[b],0,A[e+2]-A[b+2]).normalize(); const sway=.10*Math.sin(t*7+id*2)+.14*(rnd(id*3.3)-.5), size=.88*show, slope=clamp((A[e+1]-A[b+1])*1.2,-.6,.6); Y.set(-Z.x*slope,1,-Z.z*slope).normalize(); Q.set(Math.sin(sway),0,-Math.cos(sway)); const m=put((i<FINE?1:10)+Math.floor(rnd(id*7.7+1)*9),P,V().copy(Q),V().copy(Y),size,.22*size); if (i<NEAR) stand(size,m); }
      // Een paar klimmers tegen de koffiekop.
      const climb=Math.floor(46*smooth(2.25,3.3,st.l)); for (let i=0; i<climb; i++) { const s=(i/46+t*.006)%1, a=1.2+s*11, y=.75+s*2.7, r=1.62+.50*smooth(.4,3.5,y)+.02; P.set(MUG.x+Math.sin(a)*r,y,MUG.z+Math.cos(a)*r); Y.set(Math.sin(a),.22,Math.cos(a)).normalize(); Z.set(Math.cos(a),.16,-Math.sin(a)).normalize(); stand(.5,put(1+i%9,P,V().copy(Z),V().copy(Y),.52*smooth(0,.04,s)*smooth(1,.96,s)+.001,.10)); }
      sets.forEach((m,i)=>{ m.count=used[i]; m.visible=used[i]>0; m.instanceMatrix.needsUpdate=true; }); feet.count=on; feet.visible=on>0; feet.instanceMatrix.needsUpdate=true;
      // Boven de paar duizend groeit de hoop.
      const pile=smooth(3.35,9,st.l); mound.visible=st.l>3.35; if (mound.visible&&Math.abs(piled-st.l)>.002) { piled=st.l; u.vShow.value=mix(36,6.2,smooth(3.3,5.2,st.l)); const H=mix(.35,11,pile**1.25); for (let i=0; i<HP.count; i++) HP.setY(i,.12+hill[i*2]*H+.10); HP.needsUpdate=true; heap.computeVertexNormals(); }
      const far=smooth(1.95,5.2,st.l), q=mix(9.5,26,far), c=sun.shadow.camera; u.uPool.value=mix(11.5,22,far); if (c.right!==q) { Object.assign(c,{ left:-q,right:q,top:q,bottom:-q,near:1,far:90 }); c.updateProjectionMatrix(); } sun.target.position.set(0,0,-1); sun.position.copy(LAMP).multiplyScalar(45).add(sun.target.position);
      mood(root,{ sky:.85,skyColor:'#9a94c4',groundColor:'#4a3c50',key:4.4,keyColor:'#ffdcab',rim:.25,rimColor:'#6f8cff' });
    } };
}
sudokuTable.pieces=[figures,queue,things,grit];
