/* De top van de Everest bij het eerste licht, boven een zee van wolken. Hoe langer de gok, hoe meer sporen van een verblijf:
   één minuut is een voetspoor heen en terug met een mok die nog dampt, een paar dagen een tent met waslijn en leunstoel, en wie heel gek gokt vindt er een dorp met een hotel.
   De tijd van de dag schuift mee. Alles in meters, het hoogste punt op nul. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { join } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { noise } from './anatomy.js';
import { HEX, dome, grit, lens } from './optics.js';
import * as camp from './campsite.js';
import { facing, portions, shadowPart } from './portions.js';

const mix=(a,b,k)=>a+(b-a)*k, SIZE=8, SEA=-300, FLAT=11;

/* ---------- berg ----------
   Drie graten lopen van de top af. Dicht bij de top is de sneeuw bijna vlak, verder weg wordt het steil met rots. */
const CRESTS=[[.44,1.10,.40],[-1.75,1.0,.50],[2.05,.95,.56]]; // richting, breedte, hoe flauw de graat daalt
const crest=(a,k)=>{ let d=a-CRESTS[k][0]; d-=Math.round(d/tau)*tau; return Math.max(0,1-Math.abs(d)/CRESTS[k][1]); };
export function top(x,z,soft=0) { // soft: dezelfde top met flauwe, ondergesneeuwde hellingen, waar een dorp op past
  const r=Math.hypot(x,z), a=Math.atan2(x,z)+.13*Math.sin(r*.06)*smooth(8,40,r); const face=mix(1.62,.56,soft); let S=face; for (let k=0; k<3; k++) S-=(face-mix(CRESTS[k][2],.36,soft))*crest(a,k)**.8;
  const calm=1-.72*soft, steep=1.7*Math.log(1+Math.exp((r-6.2)/1.7))-.044, flute=Math.abs(noise(Math.cos(a)*5+7,Math.sin(a)*5+7,r*.018)*2-1), far=smooth(5,24,r), rib=Math.abs(noise(x*.045+4,2,z*.045)*2-1), rib2=Math.abs(noise(x*.13+9,5,z*.13)*2-1);
  return -(Math.sqrt(r*r+FLAT*FLAT)-FLAT)*Math.min(S,.95)*.62-steep*S*.72-far*calm*(flute*Math.min(5,r*.10)+rib*Math.min(8,r*.11)+rib2*Math.min(2.4,r*.09))+far*calm*(noise(x*.35,3,z*.35)-.5)*.9+.16*(noise(x*.55+2,1,z*.55)-.5)*smooth(0,2,r)+.035*(noise(x*2.1,4,z*2.1+x*.7)-.5);
}
// Zolang er niets is ingevuld: een scherpe piek met messcherpe graten, op dezelfde plek.
const EDGES=[[.62,1.25,.46],[-1.62,1.0,.66],[2.5,1.0,.62]];
export function spire(x,z) {
  const r=Math.hypot(x,z), a=Math.atan2(x,z)+.26*Math.sin(r*.085+.3)*smooth(2,22,r); let S=1.72, c=0; for (const [d,w,s] of EDGES) { let e=a-d; e-=Math.round(e/tau)*tau; const q=Math.max(0,1-Math.abs(e)/w); S-=(1.72-s)*q**.8; c=Math.max(c,q); }
  const cut=(q,k)=>Math.abs(noise(x*q+k,k,z*q+k)*2-1), flute=Math.abs(noise(Math.cos(a)*7+7,Math.sin(a)*7+7,r*.03)*2-1), far=smooth(1,9,r)*(1-.72*c*c);
  const u=x+2.6*(noise(x*.16+3,8,z*.16)-.5)*far, v=z+2.6*(noise(x*.16+9,1,z*.16)-.5)*far, arete=(q,k)=>{ const n=Math.abs(noise(u*q+k,k+1,v*q+k)*2-1); return Math.min(1,n*1.7); };
  return -(Math.sqrt(r*r+2.2)-1.483)*S-far*(flute*Math.min(2.2,r*.09)+arete(.075,4)*Math.min(10,r*.26)+arete(.19,9)*Math.min(4.2,r*.17)+arete(.47,6)*Math.min(1.5,r*.075))+.10*(noise(x*.9,2,z*.9)-.5);
}
function* massif() {
  const S=162, pos=[], idx=[]; const rings=[0]; for (let r=.16; r<900; r*=1.056+.05*smooth(130,300,r)) rings.push(r); const R=rings.length;
  for (let i=0; i<R; i++) for (let j=0; j<S; j++) { const a=facing((j+.5*(i%2))/S*tau,.38), r=rings[i], x=Math.sin(a)*r, z=Math.cos(a)*r; pos.push(x,0,z); }
  for (let i=0; i<R-1; i++) for (let j=0; j<S; j++) { const p=i*S+j, q=i*S+(j+1)%S; if (i%2) idx.push(p,p+S,p+S+(j+1)%S-j,p,p+S+(j+1)%S-j,q); else idx.push(p,p+S,q,q,p+S,q+S); }
  const make=function*(k) { const p=new Float32Array(pos); for (let i=0; i<p.length; i+=3) { p[i+1]=k<2?top(p[i],p[i+2],k):spire(p[i],p[i+2]); if (i%1500===0) yield; } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.BufferAttribute(p,3)); g.setIndex(idx); g.computeVertexNormals(); yield; return g; }, a=yield* make(0), b=yield* make(1), c=yield* make(2), g=a.clone(); let was=0; g.reach=r=>{ let i=1; while (i<R-1&&rings[i]<r) i++; return i*S*6; };
  g.melt=k=>{ if (k===was) return; was=k; for (const n of ['position','normal']) { const A=a.attributes[n].array, B=(k<0?c:b).attributes[n].array, G=g.attributes[n]; for (let i=0; i<A.length; i++) G.array[i]=A[i]+(B[i]-A[i])*Math.abs(k); G.needsUpdate=true; } }; return g;
}
function* peak(seed,turn) { // een buurberg: hoogte 1, steekt boven de wolken uit; alleen de kant naar ons toe
  const S=96, R=46, pos=[], idx=[]; for (let i=0; i<=R; i++) for (let j=0; j<=S; j++) { if (!j&&i%6===5) yield; const r=(i/R)**1.25*1.75, a=turn+(j/S-.5)*4.3, x=Math.sin(a)*r, z=Math.cos(a)*r, arm=.5+.5*Math.cos(a*3+seed)+.30*Math.sin(a*2+seed*3), rib=1-Math.abs(noise(x*2.6+seed,1,z*2.6)*2-1), fine=1-Math.abs(noise(x*6+seed,3,z*6)*2-1), q=1-Math.abs(noise(x*15+seed,6,z*15)*2-1), wall=1-Math.abs(noise(Math.cos(a)*3.4+seed,Math.sin(a)*3.4+5,r*.7)*2-1); pos.push(x,1-(r*(1.16-.46*arm))**.86+Math.min(1,r*9)*((rib-.6)*.24+(fine-.6)*.13+(q-.6)*.055+(wall-.6)*.30*Math.min(1,r*3.5)),z); }
  const W=S+1; for (let i=0; i<R; i++) for (let j=0; j<S; j++) { const p=i*W+j, q=p+1; idx.push(p,p+W,q,q,p+W,q+W); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Bloemkool van boven: halve bollen in vier maten, naadloos. Eén blad voor het net en voor de pixels.
let curds;
function* puffing() { if (curds) return curds; const n=256, h=new Float32Array(n*n), d=new Uint8Array(n*n*4); for (const [f,w,s] of [[4,.50,1],[9,.27,2],[19,.15,3],[41,.08,4]]) { const P=Array.from({ length:f*f },(_,i)=>[rnd(i*3+s*77),rnd(i*7+s*31),.55+.45*rnd(i*5+s*13)]); for (let j=0; j<n; j++) for (let i=0; i<n; i++) { if (!i&&j%16===0) yield; const x=i/n*f, y=j/n*f, X=Math.floor(x), Y=Math.floor(y); let m=0; for (let b=-1; b<2; b++) for (let a=-1; a<2; a++) { const p=P[(Y+b+f)%f*f+(X+a+f)%f], u=X+a+p[0]-x, v=Y+b+p[1]-y, q=1-(u*u+v*v)/.95; if (q>0) m=Math.max(m,Math.sqrt(q)*p[2]); } h[j*n+i]+=w*m; } }
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) { const q=j*n+i; d[q*4]=255*clamp(h[q]); d[q*4+1]=clamp(.5+(h[j*n+(i+1)%n]-h[j*n+(i+n-1)%n])*2.6)*255; d[q*4+2]=clamp(.5+(h[(j+1)%n*n+i]-h[(j+n-1)%n*n+i])*2.6)*255; d[q*4+3]=255; } const map=new THREE.DataTexture(d,n,n); map.wrapS=map.wrapT=THREE.RepeatWrapping; map.magFilter=THREE.LinearFilter; map.minFilter=THREE.LinearMipmapLinearFilter; map.generateMipmaps=true; map.anisotropy=8; map.needsUpdate=true;
  const at=(x,y)=>{ x=(x%1+1)%1*n; y=(y%1+1)%1*n; const i=Math.floor(x), j=Math.floor(y), u=x-i, v=y-j, g=(a,b)=>h[(b%n)*n+a%n]; return mix(mix(g(i,j),g(i+1,j),u),mix(g(i,j+1),g(i+1,j+1),u),v); }; return curds={ map,at }; }
const puffs=()=>{ const job=puffing(); for (;;) { const bit=job.next(); if (bit.done) return bit.value; } };
function* billows() { // de wolkenzee als bollend net, van dichtbij tot de kim; achter de kijker niets
  const S=156, R=88, W=S+1, pos=[], idx=[], { at }=yield* puffing(); for (let i=0; i<=R; i++) for (let j=0; j<=S; j++) { if (!j&&i%6===5) yield; const r=160*Math.exp(i/R*5.9), a=Math.PI+((j+.5*(i%2))/S-.5)*3.9, x=Math.sin(a)*r, z=Math.cos(a)*r, big=noise(x/2600+3,1,z/2600);
    pos.push(x,SEA+(big-.5)*190+(at(x/5200,z/5200)*230+at(x/1500+.3,z/1500)*80*smooth(9e3,2e3,r))*(.45+big)-150,z); }
  for (let i=0; i<R; i++) for (let j=0; j<S; j++) { const p=i*W+j, q=p+1; if (i%2) idx.push(p,p+W,q+W,p,q+W,q); else idx.push(p,p+W,q,q,p+W,q+W); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* ---------- licht van de dag ---------- */
const DAY=[ // log van de minuten, zon (richting, hoogte), kleur en kracht, lucht (zonkant, overkant, midden, boven), wolk (licht, schaduw), sterren, hemellicht
  [0,-1.22,.17,'#ffb47a',5.4,'#ffc68a','#e8a8b4','#8ea2dc','#2b4c9e','#ffd2a6','#7480bc',.10,1.12],
  [2,-1.15,.36,'#ffe0b6',4.7,'#ffeccb','#cddcf2','#78b0ec','#2461b6','#fff3e0','#8ea8da',0,1.25],
  [2.5,-1.0,.62,'#fff5e2',4.7,'#eaf4ff','#cfe4fa','#60a4ea','#17509f','#ffffff','#96b2e0',0,1.3],
  [2.78,.52,.085,'#ff8f52',4.4,'#ffa35a','#d57f9e','#8a64b4','#2b2f82','#ffab84','#6d609f',.08,1.5],
  [3.05,-1.2,.74,'#a9c2ff',2.3,'#40599f','#2f4489','#18296a','#080f34','#93a8e2','#2f4083',1,1.35],
  [3.35,-1.2,.74,'#a9c2ff',2.3,'#40599f','#2f4489','#18296a','#080f34','#93a8e2','#2f4083',1,1.35],
  [3.75,-1.18,.19,'#ffb47c',4.7,'#ffc986','#e4aebc','#8aa6e0','#2b50a2','#ffd6ac','#7884c0',.05,1.15],
  [4.7,-1.16,.21,'#ffc48c',4.7,'#ffd498','#dab6ca','#86a8e4','#2a56aa','#ffdcb8','#7c8ac6',0,1.2],
  [5.6,.50,.16,'#e89ab0',2.7,'#ff9c80','#8a80c0','#4354a8','#161f64','#d8a0c0','#48549a',.5,1.5],
  [9,.50,.16,'#c892c4',2.3,'#ff9080','#7878bc','#38489c','#111956','#c694c4','#3f4b92',.75,1.45]];
const AIR=`uniform vec3 uEye, uSun, uNear, uAway, uMid, uHigh; uniform float uStar, uTime, uDisc; uniform sampler2D uGrit; ${HEX}
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),3.); }
  vec3 haze(vec3 d){ return mix(uAway,uNear,toward(d)); }
  float thick(vec3 m){ return 1.-exp(-pow(length(m-uEye)/14000.,1.15)); }\n`;
const SKY=`${AIR} vec3 heaven(vec3 d){ float e=asin(clamp(d.y,-1.,1.)), h=max(e+.02,0.), s=toward(d); vec3 c=haze(d); c=mix(c,mix(uMid,uNear,.35*s),smoothstep(0.,.20,h)); c=mix(c,uMid,smoothstep(.08,.34,h)); c=mix(c,uHigh,smoothstep(.22,.95,h));
    vec2 w=vec2(atan(d.x,-d.z)*.7,e*3.4); float k=texture2D(uGrit,w*vec2(.4,1.5)+vec2(uTime*.0007,.6)).r*.6+texture2D(uGrit,w*vec2(1.3,5.)+.2).g*.4; k=smoothstep(.52,.70,k)*smoothstep(.05,.14,e)*(1.-smoothstep(.34,.6,e)); c=mix(c,mix(uAway,uNear,.35+.65*s),k*.55*(1.-.7*uStar));
    float sun=max(dot(d,uSun),0.); c+=uNear*(pow(sun,26.)*.40+pow(sun,220.)*.55)*(1.-.7*uStar); c=mix(c,mix(uNear*1.2+.35,vec3(.90,.94,1.),smoothstep(.8,1.,uStar)),smoothstep(.99955,.99972,sun)*uDisc);
    if (uStar>.02) { vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*46., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), f=fract(b*91.7); c+=vec3(.88,.92,1.)*smoothstep(.10,0.,length(fract(g)-.3-.4*vec2(f,fract(f*37.)))/(.35+b*b*b))*step(.68,b)*(.75+.25*sin(uTime*1.3+b*60.))*uStar*smoothstep(.06,.4,e); }
    return c; }\n`;
function airy(m,u,key,{ head='', color='', normal='', rough='', out='' }={}) {
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); Object.assign(s.uniforms,u); s.vertexShader='uniform float uUnit; varying vec3 vM, vW;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      { vec4 q=vec4(transformed,1.); vec3 w=objectNormal;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q; w=mat3(instanceMatrix)*w;
      #endif
      mat3 M=mat3(modelMatrix); vM=(modelMatrix*q).xyz/uUnit; vW=M*(w/vec3(dot(M[0],M[0]),dot(M[1],M[1]),dot(M[2],M[2]))); }`);
    s.fragmentShader=`varying vec3 vM, vW; ${AIR} ${head}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n { ${color} }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n { ${normal} }`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough).replace('#include <opaque_fragment>',`${out}\n outgoingLight=mix(outgoingLight,haze(normalize(vM-uEye)),thick(vM));\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'top'+key; return m;
}
/* Sneeuw met windribbels en blauwe schaduw, en gelaagd gesteente waar het steil is. uPitch: hoe groot de berg is ten opzichte van de ruis. */
const ALPINE={ head:`uniform float uPitch; float gBare;
    vec4 wear(vec2 p,float t){ float l=log2(max(t,1.5)*.16), f=fract(l), z=exp2(-floor(l)); vec2 a=dFdx(p)*z*.40, b=dFdy(p)*z*.40; return mix(textureGrad(uGrit,p*z*.62,a,b),textureGrad(uGrit,p*z*.31,a*.5,b*.5),f); }
    float lift(vec2 p,float t){ vec4 a=wear(p,t); return a.r*.6+a.g*.3+a.a*.1; }`,
  color:`float t=length(vM-uEye); vec3 n=normalize(vW); vec4 a=wear(vM.xz*vec2(1.,.45)+vM.y*.2,t), b=wear(vec2((vM.x+vM.z*.7)*.8,vM.y*1.9),t*.55), c=wear(vec2((vM.x+vM.z*.7)*.8+4.,vM.y*1.5),t*2.4);
    float steep=1.-n.y; gBare=smoothstep(-.04,.07,steep*1.25+(c.r-.5)*.50+(b.r-.5)*.55-.60-.0*c.g)*smoothstep(uPitch*2.2,uPitch*6.,length(vM.xz)+uPitch*8.*step(40.,uPitch));
    float band=fract(vM.y/uPitch*.16+c.g*.8); vec3 rock=mix(hex(48.,52.,78.),hex(118.,116.,138.),c.g*.6+b.g*.4); rock=mix(rock,hex(160.,140.,128.),smoothstep(.55,.72,band)*smoothstep(.98,.82,band)*.28); rock*=.55+.65*b.r+.25*b.a;
    vec3 snow=mix(hex(208.,219.,240.),hex(240.,241.,244.),a.r*.7+.3*a.a); diffuseColor.rgb=mix(snow,rock,gBare);`,
  normal:`float t=length(vM-uEye), e=max(t,1.5)*.0022; vec2 p=vM.xz*vec2(1.,.45)+vM.y*.2, q=vec2((vM.x+vM.z*.7)*.8,vM.y*1.9); float h=lift(p,t), j=lift(q,t); vec2 g=vec2(lift(p+vec2(e,0.),t),lift(p+vec2(0.,e),t))-h, w=vec2(lift(q+vec2(e,0.),t),lift(q+vec2(0.,e),t))-j; vec3 n=normalize(vW); n=normalize(n-mix(vec3(g.x,0.,g.y*.5)*2.6,vec3(w.x*.6,w.y*1.5,w.x*.4)*6.,gBare)); normal=normalize(mat3(viewMatrix)*n);`,
  rough:'roughnessFactor=mix(.72,.95,gBare);',
  out:`{ vec3 d=normalize(vM-uEye); float back=pow(max(dot(d,uSun),0.),6.); outgoingLight+=uNear*back*.16*(1.-gBare)*(1.-uStar); float t=length(vM-uEye); vec2 p=vM.xz*mix(110.,34.,smoothstep(2.,14.,t)); vec2 id=floor(p); float h=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453); float glint=step(.985,h)*smoothstep(.40,.10,length(fract(p)-.5))*.8*pow(.5+.5*sin(h*900.+dot(d,vec3(170.,90.,130.))),6.)*smoothstep(26.,7.,t)*(1.-gBare); outgoingLight+=glint*uNear*.9*(1.-.6*uStar); }` };

/* ---------- vlaggetjes, voetstappen en stuifsneeuw ---------- */
const TONES=['#2f6fc4','#f6f1e6','#d9402f','#2f9a57','#f3b832'];
function flags(lines) { // elke lijn: van, tot, doorhang, aantal
  const pos=[], uv=[], col=[], own=[], idx=[], c=new THREE.Color(), rope=[]; let q=0;
  for (const [A,B,sag,n] of lines) { const at=u=>[mix(A[0],B[0],u),mix(A[1],B[1],u)-sag*4*u*(1-u),mix(A[2],B[2],u)], pts=Array.from({ length:25 },(_,i)=>V(...at(i/24))); rope.push([new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),48,.008,5),'#d8cdb8']);
    for (let f=0; f<n; f++) { const u=(f+.6)/(n+.2), P=at(u-.40/(n+.2)), Q=at(u+.40/(n+.2)), H=.30+.03*rnd(q*3), K=6, M=5; c.set(TONES[q%5]).multiplyScalar(.82+.2*rnd(q*7)); for (let i=0; i<=K; i++) for (let j=0; j<=M; j++) { const x=i/K, y=j/M; pos.push(mix(P[0],Q[0],x),mix(P[1],Q[1],x)-y*H*(1-.10*rnd(q*11+i)*(j===M?1:0)),mix(P[2],Q[2],x)); uv.push(x,1-y); col.push(c.r,c.g,c.b); own.push(q*1.7,y); if (i<K&&j<M) { const p=pos.length/3-1; idx.push(p,p+1,p+M+1,p+1,p+M+2,p+M+1); } } q++; } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('aOwn',new THREE.Float32BufferAttribute(own,2)); g.setIndex(idx); g.computeVertexNormals(); return { cloth:g,rope:join(rope) };
}
const print=()=>{ // houtdruk: regels schrift met een paardje in het midden, alleen als vage inkt
  const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,128,128); x.fillStyle='#3a3448'; x.globalAlpha=.75; for (let r=0; r<9; r++) for (let i=0; i<17; i++) { const X=12+i*6.2, Y=14+r*12; if (r>2&&r<6&&i>4&&i<12) continue; x.fillRect(X,Y,3.4,1.6); x.fillRect(X+rnd(r*17+i)*2.4,Y,1.4,3+5*rnd(r*7+i*3)); } x.beginPath(); x.ellipse(64,64,15,6.5,0,0,tau); x.fill(); x.fillRect(51,66,3,14); x.fillRect(58,67,3,12); x.fillRect(69,67,3,12); x.fillRect(75,66,3,14); x.beginPath(); x.ellipse(80,53,4.5,10,.5,0,tau); x.fill(); x.lineWidth=2; x.strokeStyle='#3a3448'; x.strokeRect(6,7,116,114); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; };
// Hoogte van een zoolafdruk: rand omhoog, zool omlaag met profiel.
const sole=()=>{ const W=48, H=96, d=new Uint8Array(W*H*4); for (let j=0; j<H; j++) for (let i=0; i<W; i++) { const u=(i+.5)/W*2-1, v=(j+.5)/H*2-1, X=u*.5, wob=.014*(noise(u*5+3,v*8+4,7)-.5), disc=(x,y,r)=>Math.hypot(X-x,v-y)-r, bar=(y0,r0,y1,r1)=>{ const q=clamp((v-y0)/(y1-y0)); return Math.hypot(X-.02*Math.sin(q*3),v-mix(y0,y1,q))-mix(r0,r1,q); }, s=Math.min(disc(0,-.58,.24),bar(-.58,.23,-.05,.205),bar(-.05,.205,.40,.285),bar(.40,.285,.62,.21))+wob, deep=smooth(.07,-.11,s), lip=Math.exp(-(((s-.095)/.075)**2))*(.35+.9*noise(u*6+4,v*9+4,2)), lug=smooth(-.2,.5,Math.sin((v+Math.abs(X)*.25)*34))*smooth(-.07,-.12,s)*(v>-.38&&v<.08?.15:1); const q=(j*W+i)*4; d[q]=clamp(.5-.36*deep+.14*lip+.045*lug)*255; d[q+1]=clamp(Math.max(deep,lip*1.1))*255; d[q+3]=255; } const t=new THREE.DataTexture(d,W,H); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.anisotropy=4; t.needsUpdate=true; return t; };
const cloudlet=()=>{ const n=128, d=new Uint8Array(n*n*4); for (let j=0; j<n; j++) for (let i=0; i<n; i++) { const u=(i+.5)/n*2-1, v=(j+.5)/n*2-1, w=noise(u*2.3+9,v*2.3+9,3)*.6+noise(u*5.6+3,v*5.6+5,1)*.27+noise(u*12,v*12,6)*.13, q=(j*n+i)*4; d[q]=255*clamp(.55+.55*noise(u*2.6+2,v*2.6+7,6)); d[q+3]=255*smooth(1,.08,Math.hypot(u,v)+(w-.5)*.85); } const t=new THREE.DataTexture(d,n,n); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true; return t; };
let puffy;
function sprites(parent,u,count,body,own={},at) { // zachte plukken die door de zon worden aangelicht
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); const a=new Float32Array(count*4), b=new Float32Array(count*4); for (let i=0; i<count; i++) { a.set([(i+.5*rnd(i))/count,rnd(i*3+1),rnd(i*5+2),rnd(i*7+3)],i*4); b.set(at?at(i):[0,0,0,1],i*4); } g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,4)); g.setAttribute('aAt',new THREE.InstancedBufferAttribute(b,4)); g.instanceCount=count;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...u,uMap:{ value:puffy??=cloudlet() },...own },
    vertexShader:`attribute vec4 aSeed, aAt; uniform float uTime, uUnit; varying vec2 vUv; varying vec3 vM; varying float vA; const float TAU=6.28318; ${Object.keys(own).map(k=>`uniform float ${k};`).join(' ')} void bill(vec3 m,vec2 size,float turn){ vM=m; vec4 e=viewMatrix*modelMatrix*vec4(m,1.); float c=cos(turn), s=sin(turn); e.xy+=mat2(c,s,-s,c)*(position.xy*size)*uUnit; gl_Position=projectionMatrix*e; } void main(){ vUv=position.xy*.5+.5; ${body} }`,
    fragmentShader:`uniform sampler2D uMap; uniform vec3 uLit, uShade; varying vec2 vUv; varying vec3 vM; varying float vA; ${AIR} void main(){ vec4 t=texture2D(uMap,vUv); vec3 d=normalize(vM-uEye); float s=toward(d), lit=smoothstep(-.5,.9,(vUv.x-.5)*uSun.x*1.4+(vUv.y-.5)*1.2+(t.r-.6)+.45*s+.15); vec3 c=mix(mix(uShade,uLit,.30),uLit*1.06,lit); c=mix(c,haze(d),thick(vM)); gl_FragColor=vec4(c,t.a*vA);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; parent.add(m); return m;
}

/* ---------- wat er op de top komt te staan ----------
   [vanaf (log van minuten), vorm, x, z, draai, schaal]; vlak bij het antwoord komt er niets bij. De sneeuwpop staat er vanaf het begin en groeit met elke minuut. */
const THINGS=[[0,'mug',.42,1.55,2.5,1.32],[.50,'axe',-.62,.62,.5,1],[.58,'axe',-.36,.40,-.4,1],[.64,'pack',-1.05,.42,.35,1],[.88,'flask',.60,1.34,0,1.15],[1.50,'stove',-.10,1.75,.4,1.25],[1.68,'chairA',-1.95,1.35,.62,1],[1.80,'chairB',-2.75,.62,.80,1],[.02,'snowman',1.50,.24,-.25,1],[2.22,'parasol',-2.65,1.25,0,1],
  [2.55,'tent',.55,-2.35,.32,1.12],[2.83,'line',3.55,-.95,-.42,1.05],[3.06,'parlour',-4.35,.35,.62,1],[3.30,'gnome',1.15,1.10,-.28,1.15],[3.48,'mailbox',3.10,1.35,-.35,1]];
// Huizen in kransen om de top, op de helling die je ziet. Eerst de hut vlakbij, dan steeds lager.
const HOUSES=(()=>{ const out=[]; for (let ring=0; ring<8; ring++) { const r=21+ring*13.5, n=Math.round(3.6*r/17); for (let i=0; i<n; i++) { const a=mix(-2.0,2.05,(i+.5+.30*(ring%2))/n)+.10*(rnd(ring*31+i)-.5), q=r+4*(rnd(ring*17+i*3)-.5), x=Math.sin(a)*q, z=Math.cos(a)*q; if (Math.hypot(x-Math.sin(-.55)*34,z-Math.cos(-.55)*34)<14||out.some(h=>Math.hypot(h[0]-x,h[2]-z)<12.6)) continue; out.push([x,top(x,z,1)-.9,z,a+.35*(rnd(i*7+ring)-.5),Math.floor(2*rnd(i*5+ring*3)),.92+.22*rnd(i*11+ring)]); } } return out; })();

const FAR=[[1.3,-3300,-5600,1500,1900,.4],[4.1,4100,-6000,1800,2200,2.1],[4.1,-900,-11800,1750,3000,4.0],[1.3,10800,-12000,2300,3400,5.0]]; // zaad, plek, hoogte, breedte, draai
const stock=portions({ grit,sea:billows,rock:massif,peaks0:()=>peak(FAR[0][0],-FAR[0][5]-Math.atan2(FAR[0][1],-FAR[0][2])),peaks1:()=>peak(FAR[1][0],-FAR[1][5]-Math.atan2(FAR[1][1],-FAR[1][2])),peaks2:()=>peak(FAR[2][0],-FAR[2][5]-Math.atan2(FAR[2][1],-FAR[2][2])),peaks3:()=>peak(FAR[3][0],-FAR[3][5]-Math.atan2(FAR[3][1],-FAR[3][2])),print,sole,mug:camp.mug,axe:camp.axe,pack:camp.pack,flask:camp.flask,stove:camp.stove,chairA:()=>camp.deckchair('#d8452f','#fff0d8'),chairB:()=>camp.deckchair('#2f7f8f','#fff0d8'),snowman:camp.snowman,parasol:camp.parasol,tent:camp.tent,tentSnow:camp.tentSnow,line:camp.linePoles,laundry:camp.laundry,parlour:camp.parlour,parlourSnow:camp.parlourSnow,shade:camp.shade,gnome:camp.gnome,mailbox:camp.mailbox,
  chaletA:()=>camp.chalet(0),chaletB:()=>camp.chalet(1),chapel:camp.chapel,hotel:camp.hotel,letters:()=>camp.letters(),gondola:camp.gondola,cloudlet:()=>puffy??=cloudlet() });
export function everest(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const tone=()=>({ value:new THREE.Color() }), u={ uEye:{ value:V() },uSun:{ value:V(0,1,0) },uNear:tone(),uAway:tone(),uMid:tone(),uHigh:tone(),uLit:tone(),uShade:tone(),uStar:{ value:0 },uDisc:{ value:1 },uTime:{ value:0 },uUnit:{ value:1 },uPuff:{ value:puffs().map },uGrit:{ value:grit() } };
  const S=stock(); dome(root,SKY,u);
  const hemi=new THREE.HemisphereLight('#ffffff','#ffffff',1.5), sun=new THREE.DirectionalLight('#ffffff',4.5), front=new THREE.DirectionalLight('#ffffff',.6); front.position.set(3,5,9); scene.add(hemi,sun,sun.target,front); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.035; sun.shadow.radius=3; sun.shadow.autoUpdate=false; Object.assign(sun.shadow.camera,{ left:-9,right:9,top:8,bottom:-8,near:1,far:70 });

  const land=group(root), snowy=(key,pitch)=>airy(new THREE.MeshStandardMaterial({ roughness:.8 }),{ ...u,uPitch:{ value:pitch } },'berg'+(pitch>40),ALPINE);
  const ground=mesh(land,S.rock,snowy('a',1)); ground.receiveShadow=ground.castShadow=true; ground.frustumCulled=false; let wide=42; shadowPart(ground,()=>[0,S.rock.reach(wide*1.2)]);
  const far=snowy('b',170); FAR.forEach(([,x,z,h,w,t],k)=>{ const m=mesh(land,S['peaks'+k],far,x,SEA-520,z); m.scale.set(w,h,w); m.rotation.y=t; });
  mesh(land,S.sea,new THREE.ShaderMaterial({ uniforms:u,vertexShader:'uniform float uUnit; varying vec3 vM, vN; void main(){ vec4 w=modelMatrix*vec4(position,1.); vM=w.xyz/uUnit; vN=normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec3 vM, vN; uniform vec3 uLit, uShade; uniform sampler2D uPuff; ${AIR} void main(){ vec3 d=normalize(vM-uEye); float t=length(vM-uEye); vec2 p=vM.xz+vec2(uTime*1.2,uTime*.4); vec4 a=texture2D(uPuff,vM.xz/1500.+vec2(.3,0.)), b=texture2D(uPuff,p/620.+.37); vec2 g=(a.gb-.5)*2.6*smoothstep(16000.,4000.,t)+(b.gb-.5)*1.7*smoothstep(6000.,1000.,t);
        vec3 n=normalize(normalize(vN)-vec3(g.x,0.,g.y)); float s=toward(d), k=dot(n,normalize(uSun+vec3(0.,.34,0.))), high=smoothstep(${(SEA-120).toFixed(1)},${(SEA+90).toFixed(1)},vM.y+90.*(b.r-.4)); float lit=smoothstep(.10,.98,k*.72+.20*high+.75*(a.r-.42)+.40*(b.r-.42)+.05*s); vec3 white=mix(uLit,vec3(1.),.42*(1.-uStar)); vec3 c=mix(mix(uShade,uAway,.18)*(.84+.28*high),white*1.04,lit); c+=uNear*pow(max(dot(d,uSun),0.),9.)*.24*high; c=mix(c,haze(d),1.-exp(-pow(t/15000.,1.25))); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })).frustumCulled=false;
  const wisps=sprites(land,u,90,'vec3 m=aAt.xyz+vec3(18.*sin(uTime*.05+aSeed.y*9.),0.,0.); vA=.75; bill(m,vec2(aAt.w*1.5,aAt.w*.62),0.);',{},i=>{ const a=mix(-1.9,1.9,rnd(i*3+1))+Math.PI, r=260+5600*(1-(i/90))**1.6; return [Math.sin(a)*r,SEA+10+70*rnd(i*7),Math.cos(a)*r,60+110*rnd(i*5)+r*.06]; }); wisps.renderOrder=1;

  /* ---------- top ---------- */
  const cairn=[0,top(0,-.55),-.55], hi=cairn[1]+2.35, post=(x,z,h=.35)=>[x,top(x,z)+h,z], line=flags([[[0,hi,-.55],post(-13,-4.6,.5),.85,30],[[0,hi,-.55],post(12,-7.5,.5),.85,30],[[0,hi-.12,-.55],post(-1.6,-7.5),.3,11]]);
  const flagSkin=airy(new THREE.MeshStandardMaterial({ vertexColors:true,side:2,roughness:.85,map:S.print }),u,'vlag',{ out:'outgoingLight+=diffuseColor.rgb*uNear*.24*(1.-.75*uStar);' }), wave=flagSkin.onBeforeCompile; flagSkin.onBeforeCompile=(s,r)=>{ wave(s,r); s.vertexShader='attribute vec2 aOwn; uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n { float k=aOwn.y; transformed.z+=k*(.10*sin(uTime*6.3+aOwn.x-uv.x*3.2)+.05*sin(uTime*9.7+aOwn.x*2.+uv.x*4.)); transformed.x+=k*(.17+.05*sin(uTime*4.1+aOwn.x)); transformed.y+=k*k*(.13+.07*sin(uTime*5.2+aOwn.x*1.3)); }'); };
  const skin=airy(matte({ roughness:.78 }),u,'spul'), both=airy(matte({ roughness:.82,side:2 }),u,'doek'), lone=airy(matte({ roughness:.82,side:2,emissive:'#ff8a34',emissiveIntensity:0 }),u,'tent',{ out:'' });
  const pennons=group(land); mesh(pennons,line.cloth,flagSkin).castShadow=true; mesh(pennons,line.rope,skin); mesh(pennons,bake((g,{ rod,ball })=>{ rod(g,'#a07850',[0,-.6,0],[0,2.40,0],.030); ball(g,'#d9b04e',0,2.44,0,.05); for (let i=0; i<17; i++) { const a=i*2.4, q=.16+.10*rnd(i*3); ball(g,['#8d8490','#a59a9c','#77707f'][i%3],Math.sin(a)*q*1.1,.02+.10*rnd(i*7),Math.cos(a)*q*1.1,.07+.05*rnd(i),.05+.03*rnd(i*9),.08); if (i%2) ball(g,'#f7faff',Math.sin(a)*q*1.05,.075+.10*rnd(i*7),Math.cos(a)*q*1.05,.075,.028,.07); } }),skin,...cairn).castShadow=true;
  const tip=[0,spire(0,0),0], post2=(x,z)=>[x,spire(x,z)+.5,z], wild=flags([[[0,tip[1]+4.1,0],post2(-10,.6),.7,18],[[0,tip[1]+4.1,0],post2(9.5,-8),.7,18],[[0,tip[1]+4.0,0],post2(6.0,8.2),.8,18]].map(([a,b,s,n])=>[a,b,s,n]).slice(0,3)), lonely=group(land); mesh(lonely,wild.cloth,flagSkin).castShadow=true; mesh(lonely,wild.rope,skin); mesh(lonely,bake((g,{ rod,ball })=>{ rod(g,'#a07850',[0,-.6,0],[0,4.15,0],.045); ball(g,'#d9b04e',0,4.2,0,.08); }),skin,...tip).castShadow=true;
  // Voetstappen: heen over de graat en langs dezelfde weg terug, daarna steeds meer rondom.
  const STEP=340, steps=[]; { const [ra]=CRESTS[0]; for (let i=0; i<30; i++) { const q=i/29, r=mix(9.5,1.0,q), a=ra-.30+.10*Math.sin(q*5), s=i%2?.13:-.13; steps.push([Math.sin(a)*r+Math.cos(a)*s,Math.cos(a)*r-Math.sin(a)*s+.30,a+Math.PI,q]); } for (let i=0; i<30; i++) { const q=i/29, r=mix(1.25,9.5,q), a=ra-.02+.08*Math.sin(q*4+1), s=i%2?.13:-.13; steps.push([Math.sin(a)*r+Math.cos(a)*s,Math.cos(a)*r-Math.sin(a)*s+.10,a,q]); }
    for (let i=0; steps.length<STEP; i++) { const a=i*.36, r=1.15+2.9*(i/290)+.35*Math.sin(a*2.7), s=i%2?.12:-.12; steps.push([Math.sin(a)*(r+s)*1.25,.35+Math.cos(a)*(r+s)*.72,a+Math.PI/2+.4*(rnd(i*3)-.5),0]); } }
  const tracks=new THREE.InstancedMesh(new THREE.PlaneGeometry(.21,.42,3,5).rotateX(-Math.PI/2).rotateY(Math.PI),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-6,uniforms:{ ...u,uSole:{ value:S.sole } },
    vertexShader:'uniform float uUnit; varying vec2 vUv; varying vec3 vM, vT, vB; void main(){ vUv=uv; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vT=normalize((instanceMatrix*vec4(-1.,0.,0.,0.)).xyz); vB=normalize((instanceMatrix*vec4(0.,0.,1.,0.)).xyz); vM=w.xyz/uUnit; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec2 vUv; varying vec3 vM, vT, vB; uniform sampler2D uSole; uniform vec3 uShade, uLit; ${AIR} void main(){ vec4 a=texture2D(uSole,vUv); vec2 e=vec2(.030,.016); float x=texture2D(uSole,vUv+vec2(e.x,0.)).r-texture2D(uSole,vUv-vec2(e.x,0.)).r, y=texture2D(uSole,vUv+vec2(0.,e.y)).r-texture2D(uSole,vUv-vec2(0.,e.y)).r; vec3 l=normalize(uSun+vec3(0.,.12,0.)); float k=-(x*dot(vT,l)+y*dot(vB,l)*-1.)*1.9, pit=smoothstep(.45,.12,a.r); vec3 dark=uShade*.70, light=uLit*1.15; float shade=clamp(pit*.52-k*1.0,0.,1.), glow=clamp(k,0.,1.); float A=clamp(max(shade,glow)*a.g*1.2,0.,.72)*smoothstep(60.,26.,length(vM-uEye)); gl_FragColor=vec4(mix(dark,light,glow/(glow+shade+.001)),A);
      #include <colorspace_fragment>
    }` }),STEP); tracks.frustumCulled=false; tracks.renderOrder=1; land.add(tracks); { const o=new THREE.Object3D(), N=V(), q=new THREE.Quaternion(), up=V(0,1,0); steps.forEach(([x,z,a],i)=>{ const h=.12; N.set(top(x-h,z)-top(x+h,z),2*h,top(x,z-h)-top(x,z+h)).normalize(); o.position.set(x,top(x,z)+.006,z); o.quaternion.setFromUnitVectors(up,N).multiply(q.setFromAxisAngle(up,a)); o.updateMatrix(); tracks.setMatrixAt(i,o.matrix); }); }

  const kitOf={ tent:lone,line:both,parasol:both,chairA:both,chairB:both }, stuff=THINGS.map(([from,name,x,z,turn,size])=>{ const g=group(land,x,top(x,z)-.015,z); g.rotation.y=turn; if (name==='parlour') { const h=1.2; g.position.y-=.07; g.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),V(top(x-h,z)-top(x+h,z),2*h,top(x,z-h)-top(x,z+h)).normalize())); } const m=mesh(g,S[name],kitOf[name]||skin); m.castShadow=m.receiveShadow=true; if (name==='line') { m.children.length=0; g.sway=mesh(g,S.laundry,both,0,1.62,0); g.sway.castShadow=true; } if (name==='tent') { g.snow=mesh(g,S.tentSnow,skin); g.snow.receiveShadow=true; } if (name==='parlour') { mesh(g,S.parlourSnow,skin).castShadow=true; g.shade=mesh(g,S.shade,new THREE.MeshBasicMaterial({ color:'#ffdca0',side:2 })); } if (name==='chairA'||name==='chairB') g.rotation.x=0; return { g,from,name,size }; });
  const spot=name=>stuff.find(s=>s.name===name).g, glowA=new THREE.PointLight('#ff9040',0,9,1.8), glowB=new THREE.PointLight('#ffc070',0,8,1.8); scene.add(glowA,glowB);
  const aura=(parent,x,y,z,size)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ff9e48',transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false })); s.position.set(x,y,z); s.scale.setScalar(size); parent.add(s); return s; }, lampAura=aura(spot('parlour'),.62,1.55,-.2,1.7), tentAura=aura(spot('tent'),0,.6,1.3,3.2);
  // Damp uit de mok en de pan, en sneeuw die van de graat waait.
  const smoke=(name,h)=>{ const p=spot(name).position; return sprites(land,u,16,`float l=fract(aSeed.x*3.+uTime*.16), h=uTallness; vec3 m=vec3(${p.x.toFixed(3)},${p.y.toFixed(3)},${p.z.toFixed(3)})+vec3((.05+.55*l*l)*h*.8+.05*sin(l*9.+uTime+aSeed.y*3.)*h,uFoot+l*h,0.); vA=uOn*.50*smoothstep(0.,.12,l)*(1.-l); bill(m,vec2(h*(.07+.20*l)),aSeed.z*TAU+l*2.);`,{ uTallness:{ value:h },uFoot:{ value:name==='mug'?.16:.44 },uOn:{ value:0 } }); }, steamA=smoke('mug',.62), steamB=smoke('stove',.8); steamA.renderOrder=steamB.renderOrder=5;
  const plume=sprites(land,u,190,`float l=fract(aSeed.x*5.+uTime*(.055+.04*aSeed.y)); vec3 m=aAt.xyz*uReach+vec3((.5+13.*l)*uReach,(.25+1.7*l*(.4+aSeed.w)+.5*sin(l*7.+aSeed.y*6.))*uReach,(aSeed.z-.6)*4.*l*uReach); vA=.62*uGale*smoothstep(0.,.10,l)*pow(1.-l,1.3); bill(m,vec2((.55+2.6*l)*uReach,(.22+.95*l)*uReach),.10+.25*(aSeed.w-.5));`,{ uReach:{ value:1 },uGale:{ value:1 } },i=>{ const q=rnd(i*3)*2-1, x=q*2.4; return [x,-.10*q*q-.15,-.8-.7*Math.abs(q),1]; }); plume.renderOrder=3;
  const grains=sprites(land,u,170,'float l=fract(aSeed.x*7.+uTime*(.22+.2*aSeed.y)); vec3 m=vec3(mix(-1.,1.,l)*uReach*1.1,(aSeed.y*aSeed.y*.9+.03*sin(l*20.+aSeed.w*9.))*uReach,(aSeed.z-.35)*uReach*1.1); vA=.55*smoothstep(0.,.1,l)*smoothstep(1.,.85,l); bill(m,vec2(uReach*.010,uReach*.0035),.06);',{ uReach:{ value:4 } }); grains.renderOrder=6;

  /* ---------- het dorp ---------- */
  const town=group(land), wood=airy(matte({ roughness:.84 }),u,'huis'), panel=new THREE.MeshBasicMaterial({ vertexColors:true }), O=new THREE.Object3D();
  const rows=[0,1].map(k=>{ const list=HOUSES.map((h,i)=>[h,i]).filter(([h])=>h[4]===k), make=(g,m)=>{ const b=new THREE.InstancedMesh(g,m,list.length); b.frustumCulled=false; town.add(b); return b; }, shape=k?S.chaletB:S.chaletA, body=make(shape.body,wood), glass=make(shape.glass,panel); body.castShadow=body.receiveShadow=true; return { list,body,glass }; });
  const place=(name,x,z,a,s=1)=>{ const g=group(town,x,top(x,z,1)+(name==='hotel'?.4:-.9),z), b=mesh(g,S[name].body,wood); mesh(g,S[name].glass,panel); b.castShadow=b.receiveShadow=true; g.rotation.y=a; g.big=s; return g; }, church=place('chapel',Math.sin(-.55)*34,Math.cos(-.55)*34,-.45), grand=place('hotel',0,-1.5,.0), sign=mesh(grand,new THREE.PlaneGeometry(13,3.25),new THREE.MeshBasicMaterial({ map:S.letters,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending }),0,S.hotel.top+6.6,1.6); sign.renderOrder=4; mesh(grand,bake((g,{ rod })=>{ for (let i=0; i<5; i++) rod(g,'#59606e',[(i-2)*2.35,S.hotel.top+4.2,1.3],[(i-2)*2.35,S.hotel.top+7.4,1.3],.06); for (const y of [5.6,7.4]) rod(g,'#59606e',[-5.6,S.hotel.top+y,1.3],[5.6,S.hotel.top+y,1.3],.06); }),wood);
  const lights=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#ffb45e',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending }),HOUSES.length*2); lights.frustumCulled=false; lights.renderOrder=4; town.add(lights);
  // Kabelbaan van het hotel naar beneden, de wolken in.
  const A=V(12.5,12.5,-2), B=V(900,60,-1300), cable=group(town), wires=new THREE.CatmullRomCurve3([A,A.clone().lerp(B,.05).add(V(0,-4,0)),A.clone().lerp(B,.33).add(V(0,-50,0)),A.clone().lerp(B,.66).add(V(0,-55,0)),B]); mesh(cable,new THREE.TubeGeometry(wires,90,.16,5),new THREE.MeshStandardMaterial({ color:'#3c4258',roughness:.6 })); const cars=[.018,.042,.075].map(q=>{ const g=group(cable); mesh(g,S.gondola.body,wood).castShadow=true; mesh(g,S.gondola.glass,panel); g.q=q; g.rotation.y=-.6; g.scale.setScalar(2.1); return g; });
  let dealt=-1; const deal=(x,scale)=>{ const key=Math.round(x*200)+scale*1e4; if (key===dealt) return; dealt=key; const born=i=>smooth(0,1,(x-3.86-2.75*(i/HOUSES.length)**.72)/.16), spin=new THREE.Quaternion(); let q=0; for (const { list,body,glass } of rows) { let k=0; list.forEach(([[X,Y,Z,a,,s],i])=>{ const b=born(i); if (b<=0) return; O.position.set(X,Y-(1-b)*2,Z); O.rotation.set(0,a,0); O.scale.setScalar(Math.max(1e-4,s*b)); O.updateMatrix(); body.setMatrixAt(k,O.matrix); glass.setMatrixAt(k++,O.matrix); for (const y of [2.2]) { O.position.set(X+Math.sin(a)*5.2,Y+y,Z+Math.cos(a)*5.2); O.rotation.set(0,0,0); O.scale.setScalar(Math.max(1e-4,4.6*b)); O.updateMatrix(); lights.setMatrixAt(q++,O.matrix); } }); body.count=glass.count=k; body.instanceMatrix.needsUpdate=glass.instanceMatrix.needsUpdate=true; } lights.count=q; lights.instanceMatrix.needsUpdate=true; };

  const view=lens(scene,item,{ near:.3,far:2e5,room:.97,after:c=>{ u.uEye.value.copy(c.position).divideScalar(u.uUnit.value); } });
  const c1=new THREE.Color(), c2=new THREE.Color(), tones=[[5,u.uNear],[6,u.uAway],[7,u.uMid],[8,u.uHigh],[9,u.uLit],[10,u.uShade]]; let n=0, first=true, last='', tick=0; const s={ x:0,on:0 };
  const read=(T,x)=>{ let i=1; while (i<T.length-1&&T[i][0]<x) i++; return mix(T[i-1][1],T[i][1],smooth(T[i-1][0],T[i][0],x)); };
  const TALL=[[0,3.4],[.8,3.7],[1.6,4.5],[2.3,5.6],[3.5,6.8],[3.95,17],[4.35,36],[4.7,46],[5.6,62],[6.6,98],[9,112]];
  return { width:4,height:4,dir:[0,.1,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite&&q!==lampAura); if (pool) pool.visible=false; }
      const k=first?1:glide(dt,3.2), go=(key,to)=>{ s[key]+=(to-s[key])*k; if (Math.abs(to-s[key])<5e-4) s[key]=to; }; first=false; go('x',n?Math.log10(n):0); go('on',n?1:0); const x=s.x, on=s.on;
      // Licht van dit uur.
      let i=1; while (i<DAY.length-1&&DAY[i][0]<x) i++; const P=DAY[i-1], Q=DAY[i], q=smooth(P[0],Q[0],x), at=j=>mix(P[j],Q[j],q); for (const [j,c] of tones) c.value.set(P[j]).lerp(c2.set(Q[j]),q);
      const az=mix(-1.98,at(1),smooth(0,1,on)), el=mix(.27,at(2),on); u.uSun.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el)); u.uStar.value=at(11); u.uDisc.value=Math.abs(P[1]-Q[1])>.5?Math.abs(q*2-1)**4:1; u.uTime.value=t; sun.color.set(P[3]).lerp(c2.set(Q[3]),q); sun.intensity=.86*at(4)*(Math.abs(P[1]-Q[1])>.5?.35+.65*Math.abs(q*2-1):1); hemi.color.copy(u.uMid.value).lerp(c1.set('#ffffff'),.45); hemi.groundColor.copy(u.uLit.value).lerp(u.uShade.value,.5); hemi.intensity=at(12); front.color.copy(u.uAway.value); front.intensity=mix(.55,.45,at(11));
      const tall=wide=mix(42,read(TALL,x),on), unit=u.uUnit.value=SIZE/tall, night=at(11); land.scale.setScalar(unit);
      const inn=smooth(6.15,5.75,x), busy=smooth(3.95,3.70,x); // het kamp maakt plaats voor de hut, en later voor het hotel
      for (const o of stuff) { const b=on*smooth(o.from-(o.from?.05:.05),o.from+.05,x+(o.from?0:.05))*(o.name==='tent'?1:1)*mix(busy,1,o.name==='mug'?0:0); o.g.scale.setScalar(Math.max(1e-4,(o.name==='snowman'?.22+.58*Math.min(x,2.6):o.size)*b)); o.g.visible=b>.002; }
      tracks.count=on<.02?0:Math.round(mix(0,mix(60,STEP,smooth(.3,3.0,x)),on)); tracks.visible=x<4.4; tracks.material.uniforms.uSole.value=S.sole;
      const cloth=spot('line'); if (cloth.sway) cloth.sway.rotation.x=.22+.13*Math.sin(t*1.7)+.05*Math.sin(t*3.1); { const q=smooth(3.2,3.42,x); spot('tent').snow.scale.set(1,mix(.9,1,q),1); spot('tent').snow.visible=q>0; }
      const T=spot('tent'), P2=spot('parlour'), dim=smooth(.12,.9,night); lone.emissiveIntensity=.05+.42*dim; tentAura.material.opacity=.55*dim*busy; lampAura.material.opacity=(.35+.5*dim); glowA.position.set(T.position.x+.4,T.position.y+.55,T.position.z+1.7).multiplyScalar(unit); glowA.intensity=T.visible?(1.4+2.4*dim)*busy*unit*unit:0; glowA.distance=9*unit; const lx=Math.cos(.55)*.62+Math.sin(.55)*-.2, lz=-Math.sin(.55)*.62+Math.cos(.55)*-.2; glowB.position.set(P2.position.x+lx,P2.position.y+1.5,P2.position.z+lz+.15).multiplyScalar(unit); glowB.intensity=P2.visible?(3+7*dim)*busy*unit*unit:0; glowB.distance=8*unit;
      steamA.material.uniforms.uOn.value=on*smooth(2.4,1.6,x); steamA.visible=on>.02&&x<2.4; steamB.material.uniforms.uOn.value=spot('stove').visible?busy:0; steamB.visible=spot('stove').visible;
      plume.material.uniforms.uReach.value=mix(2.0,clamp(tall/22,.5,3.2),on); plume.material.uniforms.uGale.value=mix(1,mix(.30,.55,smooth(3.6,5,x)),on); grains.material.uniforms.uReach.value=tall*.62;
      const settled=smooth(.05,.55,on); ground.geometry.melt(settled<1?settled-1:smooth(3.72,4.35,x)); lonely.visible=settled<.6; town.visible=x>3.84; if (town.visible) { deal(x,1); grand.scale.setScalar(Math.max(1e-4,1-inn)); grand.visible=inn<.999; church.scale.setScalar(Math.max(1e-4,smooth(4.75,4.95,x))); cable.visible=x>6.3; for (const g of cars) { const w=.012+(g.q+t*.0012)%.09; wires.getPointAt(w,g.position); g.position.y-=.1; } const day=mix(.62,1,smooth(4.9,5.7,x)); panel.color.setScalar(day*1.12); lights.material.color.set('#ffb45e').multiplyScalar(.42*smooth(4.8,5.8,x)); sign.material.opacity=smooth(6.05,6.3,x); }
      pennons.visible=settled>=.6&&(inn>.5||x<6); pennons.scale.setScalar(1);
      // Kader.
      view.used=0; view.turn=mix(.0,mix(.10,0,smooth(2.5,4,x)),on); view.tilt=mix(.05,read([[0,.27],[1,.23],[2.3,.17],[3.5,.15],[4.5,.13],[6.6,.115],[9,.11]],x),on); const w=tall*unit, L=(X,Y,Z)=>view.put(X*unit,Y*unit,Z*unit);
      if (on<1) { const f=1-on; L(-17*f,-3,0); L(15*f,-3,0); L(0,10.5*f,0); L(0,-25*f,0); }
      if (on>0) { const f=on, H=tall, cx=mix(.45,0,smooth(0,1.4,x)), cz=mix(1.1,.2,smooth(0,2.2,x)), bottom=read([[0,-.18],[1.6,-.22],[3.5,-.20],[4.6,-.62],[6.6,-.86],[9,-.90]],x), upper=read([[0,.42],[1.6,.50],[3.5,.52],[4.6,.42],[6.0,.30],[6.4,.36],[9,.36]],x), side=read([[0,.42],[1.6,.50],[2.6,.62],[3.5,.78],[4.6,.56],[9,.60]],x); L((cx-side*H)*f,0,cz*f); L((cx+side*H)*f,0,cz*f); L(cx*f,upper*H*f,0); L(cx*f,bottom*H*f,(cz+.4)*f); }
      sun.target.position.set(0,0,0); sun.position.copy(u.uSun.value).multiplyScalar(34); const key=[Math.round(unit*400),Math.round(x*300),Math.round(on*100)].join(); if (key!==last||(cloth.visible&&x<4&&dt&&++tick%5===0)) { last=key; sun.shadow.needsUpdate=true; }
    }};
}
everest.pieces=stock.pieces;
