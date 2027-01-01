/* De Ronde van 1903 bij zonsopgang: precies zoveel renners als de gok komen op je af, met krulsnorren, wollen truien en een reserveband om de schouders.
   Een kip rent voor ze uit. Hoe meer renners, hoe breder het peloton door de zonnebloemen waaiert; bij miljoenen rijdt heel Frankrijk mee, tot aan de horizon.
   Zonder gok staat er één fiets tegen een kilometersteen, met de kip op het zadel. Alles in meters; de renners blijven op hun plek en de wereld schuift onder ze door naar -z. */
import * as THREE from 'three';
import { noise } from '../clay.js';
import { bake } from '../craft.js';
import { blotTexture, matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens } from './optics.js';
import { graining } from './macau.js';
import { portions } from './portions.js';
import { COATS, velo } from './velo.js';
import { LOOKS, kitSkin, racer, tiny } from './racer.js';
import { HEN_PARTS, roadHen } from './roadhen.js';

const mix=(a,b,k)=>a+(b-a)*k, SUN=V(.60,.46,.66).normalize(), DX=.94, DZ=2.3, DEEP=.40, MOST=12000, MID=27, TINY=185, GAP=8, SPAN=400, WRAP=1000, SPEED=4.2;
const vec=a=>`vec3(${a.map(v=>v.toFixed(4))})`;
const GLSL=`uniform sampler2D grain;
  const vec3 SUN=${vec(SUN.toArray())};
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  float dawn(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),normalize(vec2(.80,-.60)))*.5+.5,0.,1.),3.); }
  vec3 misty(vec3 d){ return mix(hex(196.,176.,186.),hex(255.,210.,156.),dawn(d)); }
  vec3 fogged(vec3 c,vec3 v){ float t=length(v); return mix(c,misty(v),1.-exp(-t*.0026-t*t*.0000060)); }`;
const land=(x,z)=>{ const a=Math.abs(x); return 13*smooth(-90,-380,z)-9*smooth(-420,-760,z)+(9*noise(x*.011,1,z*.011)-3.2)*smooth(40,160,a)*smooth(10,-60,z); };
const paint=(w,h,draw)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; };

/* ---------- plaatsen ---------- : een halve ellips met de kopman vooraan. De eerste n plekken vormen altijd zelf een mooi peloton. */
const nose=x=>(Math.sqrt(30+x*x)-5.477)*.55, half=n=>Math.sqrt(n*DX*DZ*2*DEEP/Math.PI);
function* places() {
  const R=half(MOST)+4, L=[]; for (let r=0; r<R/DEEP/DZ+1; r++) { for (let k=-Math.ceil(R/DX); k<=R/DX; k++) { const i=r*977+k*13, x=(k+(r%2)*.5)*DX, m=Math.hypot(x,r*DZ*DEEP); if (m>R) continue; L.push([x+(m?.14*(rnd(i)-.5):0),-r*DZ-nose(x)+(m?.5*(rnd(i+5)-.5):0),m+.35*rnd(i+9)*(m?1:0),rnd(i+3)]); } if (r%8===7) yield; }
  const bins=Array.from({ length:40 },()=>[]); for (const p of L) bins[Math.max(0,Math.min(39,Math.floor((p[2]/R)**2*40)))].push(p); yield; for (let i=0; i<40; i++) { bins[i].sort((a,b)=>a[2]-b[2]); if (i%8===7) yield; } return bins.flat().slice(0,MOST);
}
// Welke trui: buren verschillen.
const coat=i=>[0,1,2,3,1,0,3,2,0,2,1][(i*3+Math.floor(i/5))%11];

/* ---------- lucht ---------- */
function sky(parent,u) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({ side:2,depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time; ${GLSL}
      void main(){ vec3 d=normalize(dir); float h=max(d.y,0.), a=atan(d.x,-d.z), s=dawn(d); vec3 c=misty(d);
        c=mix(c,mix(hex(226.,164.,164.),hex(255.,184.,128.),s),smoothstep(.0,.10,h)); c=mix(c,mix(hex(150.,158.,200.),hex(226.,176.,170.),s),smoothstep(.07,.22,h)); c=mix(c,hex(82.,128.,190.),smoothstep(.16,.48,h));
        vec2 q=vec2(a*.55+time*.0007,d.y*2.6); float n=texture2D(grain,q).b*.6+texture2D(grain,q*vec2(2.1,2.9)+.3).b*.4, k=smoothstep(.48,.68,n)*smoothstep(.02,.10,h); c=mix(c,mix(hex(246.,186.,168.),hex(255.,234.,196.),s),k*.85);
        for (int i=0; i<3; i++) { float f=float(i), r=.062-.020*f+.030*(texture2D(grain,vec2(a*(.16+.10*f)+f*.37,.21*f+.1)).b-.5)*(1.+f*.2); c=mix(c,mix(misty(d),mix(hex(122.,126.,160.),hex(92.,112.,104.),f*.5),.46+.12*f),smoothstep(r+.0025,r-.0015,d.y)); c=mix(c,misty(d),.34*smoothstep(r,r-.035,d.y)); }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }` })); m.frustumCulled=false; m.renderOrder=-10; parent.add(m);
}
/* ---------- grond ---------- : een stoffige weg tussen zonnebloemvelden. `side` is waar het veld begint, `crowd` hoe ver het peloton reikt, `drawn` tot waar er echte renners staan. */
function ground() {
  const A=84, B=84, pos=[], idx=[]; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const v=j/B, z=90-210*v-900*v**3.4, e=i/A*2-1, x=Math.sign(e)*Math.abs(e)**1.6*(130+900*v**2); pos.push(x,land(x,z),z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
function soil(u) {
  const m=new THREE.MeshStandardMaterial({ roughness:.95 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    s.fragmentShader=`varying vec3 vAt; uniform float side, crowd, drawn, roll, line; ${GLSL}
      float avenue(float X){ float t=(X-vAt.x)/SUN.x; if (t<0.) return 0.; float z=vAt.z+SUN.z*t+roll, h=SUN.y*t, d=abs(mod(z,${GAP.toFixed(2)})-${(GAP/2).toFixed(2)}), w=h<1.3?.14:1.25*pow(sin(3.14*clamp((h-1.0)/10.2,0.,1.)),.6); return smoothstep(w+.10+t*.012,w-.10-t*.012,d)*smoothstep(11.3,10.,h); }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 p=vAt.xz+vec2(0.,roll); float t=length(vAt-cameraPosition), a=abs(p.x), big=texture2D(grain,p*.031).b, mid=texture2D(grain,p*.13).r, fine=texture2D(grain,p*.71).g, dot1=texture2D(grain,p*2.3).r, fade=smoothstep(90.,14.,t); fine=mix(.5,fine,fade); dot1=mix(.5,dot1,smoothstep(34.,8.,t));
      vec3 dust=mix(hex(192.,160.,122.),hex(240.,214.,172.),mid*.6+fine*.4)*(.80+.40*dot1); float rut=0.; for (int i=0; i<4; i++) { float c=abs(p.x+(texture2D(grain,vec2(p.y*.012,.1+.2*float(i))).b-.5)*1.4-(-2.1+float(i)*1.4)); rut+=smoothstep(.19,.05,c)*(.5+.5*mid); } dust*=1.-.22*min(rut,1.);
      vec3 grass=mix(hex(104.,122.,58.),hex(172.,176.,86.),fine*.6+mid*.4)*(.62+.76*dot1), stub=mix(hex(188.,158.,86.),hex(226.,196.,116.),mid*.5+fine*.5)*(.72+.56*dot1);
      float spots=texture2D(grain,p*1.9).g, rows=.5+.5*sin(p.x*5.2); vec3 sun=mix(hex(98.,124.,48.),hex(140.,156.,62.),fine); sun=mix(sun,hex(246.,186.,40.),smoothstep(.44,.60,mix(.56,spots*.7+rows*.3,fade))*mix(.72,1.,fade)); 
      float patchy=texture2D(grain,floor(vec2(p.x*.018,p.y*.011))*.37+.11).b; vec3 far=mix(mix(hex(132.,148.,76.),hex(176.,178.,98.),big),mix(hex(212.,172.,92.),hex(240.,202.,118.),big),step(.5,patchy)); vec3 field=mix(sun,far,smoothstep(60.,75.,a-side+10.*(mid-.5)));
      vec3 col=mix(mix(grass,stub,smoothstep(5.,7.,side)),field,smoothstep(side-.5,side+.4,a+(fine-.5)*.8)); col=mix(dust,col,smoothstep(3.55,4.05,a+(mid-.5)*1.1+(fine-.5)*.5));
      // Verder dan de getekende renners: nog meer petten en truien, rij na rij.
      float nose=(sqrt(30.+vAt.x*vAt.x)-5.477)*.55, far2=length(vec2(vAt.x,(vAt.z+nose)*${DEEP.toFixed(2)})); if (crowd>1.&&vAt.z<-nose) { float full=smoothstep(crowd,crowd*.94-1.,far2+(mid-.5)*crowd*.08)*smoothstep(drawn-3.,drawn+1.,far2); vec2 c=vAt.xz/vec2(${DX.toFixed(2)},1.2), id=floor(c); float q=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), close=smoothstep(900.,160.,t); vec3 shirt=q<.27?hex(206.,70.,56.):q<.5?hex(236.,222.,192.):q<.75?hex(62.,126.,96.):hex(240.,184.,64.); vec2 f=fract(c)-.5; float body=smoothstep(.5,.25,abs(f.x))*smoothstep(.5,.2,abs(f.y)); vec3 w=mix(hex(74.,60.,62.),shirt,body); w=mix(hex(158.,112.,92.)*(.62+.76*texture2D(grain,vAt.xz*vec2(.05,.09)).r),w*.85,close); col=mix(col,w,full); }
      float shade=max(avenue(line),avenue(-line)); shade*=.58+.42*smoothstep(.3,.5,mid*.5+fine*.5); diffuseColor.rgb=col*mix(vec3(1.),vec3(.50,.52,.68),shade);`).replace('#include <opaque_fragment>','outgoingLight=fogged(outgoingLight,vAt-cameraPosition);\n#include <opaque_fragment>'); }; return m;
}
/* ---------- plaatjes die rechtop staan ---------- : bomen, zonnebloemen, verre renners en alle schaduwen. place: glsl die p (plek) en s (maat) aanpast. */
function cards(parent,u,map,list,{ w,h,tiles=1,rows=1,place='',shadow=false,dark=.55,glow=1,vivid=0 }) {
  const g=new THREE.PlaneGeometry(w,h).translate(0,h/2,0), at=new Float32Array(list.length*4), tint=new Float32Array(list.length*2); list.forEach(([x,y,z,s=1,k=0,q=1],i)=>{ at.set([x,y,z,s],i*4); tint.set([k,q],i*2); });
  const b=new THREE.InstancedBufferGeometry(); b.index=g.index; b.attributes.position=g.attributes.position; b.attributes.uv=g.attributes.uv; b.setAttribute('at',new THREE.InstancedBufferAttribute(at,4)); b.setAttribute('tint',new THREE.InstancedBufferAttribute(tint,2)); b.instanceCount=list.length;
  const m=new THREE.ShaderMaterial({ side:2,transparent:shadow,depthWrite:!shadow,alphaToCoverage:!shadow,...(shadow?{}:{ blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor }),uniforms:{ ...u,map:{ value:map } },
    vertexShader:`attribute vec4 at; attribute vec2 tint; varying vec2 q; varying float lit; varying vec3 v; uniform float time, roll, trip, side, line, from; ${GLSL}
      void main(){ vec3 p=at.xyz; float s=at.w, row=0., bow=0.; ${place} q=vec2((uv.x+tint.x)/${tiles.toFixed(1)},(uv.y+row)/${rows.toFixed(1)}); lit=tint.y*${glow.toFixed(2)}; vec3 e=position*s; e.x+=bow*uv.y*uv.y;
        ${shadow?'e=vec3(e.x-max(e.y,0.)*SUN.x/SUN.y,.03,-max(e.y,0.)*SUN.z/SUN.y);':'vec2 f=normalize(cameraPosition.xz-vec2(0.,-30.)); e.xz=e.x*vec2(f.y,-f.x);'} p+=e; v=p-cameraPosition; gl_Position=s>0.?projectionMatrix*viewMatrix*vec4(p,1.):vec4(2.,2.,2.,1.); }`,
    fragmentShader:shadow?`varying vec2 q; varying vec3 v; uniform sampler2D map; void main(){ float a=texture2D(map,q,.5).a; gl_FragColor=vec4(.10,.05,.09,a*${dark.toFixed(2)}*exp(-length(v)*.006)); }`:`varying vec2 q; varying float lit; varying vec3 v; uniform sampler2D map; ${GLSL} void main(){ vec4 c=texture2D(map,q,-.6); float a=smoothstep(.15,.60,c.a*(1.+.010*length(v))); if (a<.06) discard; vec3 k=c.rgb/max(c.a,.001)*lit; ${vivid?`k=max(vec3(0.),mix(vec3(dot(k,vec3(.3,.5,.2))),k,${vivid.toFixed(2)}));`:''} gl_FragColor=vec4(fogged(k,v),a);
      #include <colorspace_fragment>
    }` });
  const o=new THREE.Mesh(b,m); o.frustumCulled=false; o.renderOrder=shadow?1:0; parent.add(o); return { mesh:o,show(n) { b.instanceCount=n; o.visible=n>0; } };
}
// Twee slanke populieren, blad voor blad, met de zon van rechts.
function* poplars() { const c=document.createElement('canvas'), w0=364, h0=728; c.width=w0; c.height=h0; const x=c.getContext('2d'), H=1024; x.scale(w0/512,h0/1024); for (let k=0; k<2; k++) { const X=128+256*k, w=u=>86*Math.sin(Math.PI*clamp(u*.97+.03))**.62*(1-.25*u)*(1+.22*Math.sin(u*19+k*2)+.12*Math.sin(u*43+k)); x.strokeStyle='#4c3d36'; x.lineWidth=13; x.globalAlpha=1; x.beginPath(); x.moveTo(X,H); x.lineTo(X+3,H*.70); x.stroke();
  for (let i=0; i<6400; i++) { const u=rnd(i*3+k*7), r=(rnd(i*5+k)+rnd(i*11+k)-1), y=H*.90-u*H*.88, px=X+r*w(u), front=i/6400, lit=clamp(.40+.55*r+.35*(rnd(i*13)-.5)+.20*Math.sin(u*31+r*4+k)), q=[mix(44,222,lit*(.35+.65*front)),mix(70,206,lit*(.35+.65*front)),mix(50,92,lit*front)]; x.fillStyle=`rgb(${q.map(Math.round)})`; x.globalAlpha=.9; x.beginPath(); x.ellipse(px,y,3.4+2.6*rnd(i*17),1.9+1.6*rnd(i*19),-1.2+r*1.1+.8*(rnd(i*23)-.5),0,tau); x.fill(); if (i%1100===1099) yield; } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
const blooms=()=>paint(384,256,(x,W,H)=>{ x.lineCap='round'; for (let k=0; k<3; k++) { const X=64+128*k, y=[62,78,54][k], r=[46,40,44][k], lean=[6,-8,2][k]; x.strokeStyle='#6f8a3a'; x.lineWidth=7; x.beginPath(); x.moveTo(X,H); x.quadraticCurveTo(X-lean,H*.6,X+lean,y+10); x.stroke();
  for (const [s,v,l] of [[-1,.80,46],[1,.66,48],[-1,.54,40],[1,.88,38]]) { const g=x.createLinearGradient(X,0,X+s*l,0); g.addColorStop(0,'#55762f'); g.addColorStop(1,'#9db54e'); x.fillStyle=g; x.beginPath(); x.moveTo(X,H*v); x.quadraticCurveTo(X+s*l*.5,H*v-30,X+s*l,H*v-2); x.quadraticCurveTo(X+s*l*.5,H*v+16,X,H*v); x.fill(); }
  for (let ring=0; ring<2; ring++) for (let i=0; i<19; i++) { const a=(i+ring*.5)/19*tau+.1*k, l=r*(1-.10*ring)*(.92+.14*rnd(i+k*7)); x.save(); x.translate(X+lean,y); x.rotate(a); x.fillStyle=ring?'#ffcf3a':'#f2a81e'; x.beginPath(); x.moveTo(r*.30,0); x.quadraticCurveTo(l*.72,-r*.20,l,0); x.quadraticCurveTo(l*.72,r*.20,r*.30,0); x.fill(); x.restore(); }
  x.fillStyle='#4d2a18'; x.beginPath(); x.arc(X+lean,y,r*.47,0,tau); x.fill(); for (let i=0; i<70; i++) { const a=i*2.4, q=r*.44*Math.sqrt(i/70); x.fillStyle=i%3?'#7a4a22':'#a8692c'; x.beginPath(); x.arc(X+lean+Math.cos(a)*q,y+Math.sin(a)*q,1.7,0,tau); x.fill(); } } });
// Een renner van voren, met het linker- of het rechterbeen omhoog. Kleur komt van LOOKS.
const sprites=()=>paint(512,512,x=>{ x.lineCap='round'; x.lineJoin='round'; const line=(c,w,...p)=>{ x.strokeStyle=c; x.lineWidth=w; x.beginPath(); p.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b)); x.stroke(); }, disc=(c,a,b,r,s=r)=>{ x.fillStyle=c; x.beginPath(); x.ellipse(a,b,r,s,0,0,tau); x.fill(); };
  for (let j=0; j<2; j++) LOOKS.forEach((l,k)=>{ x.save(); x.translate(k*128+64,(j+1)*256-4); const Y=v=>-v*126, X=v=>v*120, frame=COATS[k].frame; line('#6f6758',9,[0,Y(.05)],[0,Y(.66)]); line(frame,6,[0,Y(.3)],[0,Y(.95)]);
    for (const s of [1,-1]) { const up=(s>0)===!j, knee=up?.98:.70, foot=up?.44:.14; line('#efe6d2',12,[X(s*.10),Y(knee-.08)],[X(s*.10),Y(foot+.08)]); disc('#4a2c1e',X(s*.10),Y(foot),9,7); line('#2d2b38',19,[X(s*.09),Y(1.05)],[X(s*.11),Y(knee-.02)]); }
    x.fillStyle=l.a; x.beginPath(); x.moveTo(X(-.15),Y(1.02)); x.lineTo(X(-.23),Y(1.50)); x.quadraticCurveTo(0,Y(1.62),X(.23),Y(1.50)); x.lineTo(X(.15),Y(1.02)); x.fill(); x.save(); x.clip(); for (let i=0; i<6; i++) { x.fillStyle=l.b; x.fillRect(-40,Y(1.10+i*.105),80,7); } x.restore();
    for (const s of [1,-1]) { line(l.a,14,[X(s*.21),Y(1.46)],[X(s*.31),Y(1.20)],[X(s*.21),Y(1.03)]); line(l.b,14,[X(s*.27),Y(1.31)],[X(s*.285),Y(1.27)]); line(l.b,13,[X(s*.27),Y(1.13)],[X(s*.25),Y(1.10)]); disc(l.skin,X(s*.20),Y(1.0),7); } line('#8d8270',6,[X(.17),Y(1.50)],[X(-.15),Y(1.10)]); line('#c9c6c0',5,[X(-.21),Y(.97)],[X(.21),Y(.97)]);
    disc(l.skin,0,Y(1.72),17,20); disc('#d9745a',0,Y(1.70),5,5); if (l.style===2) disc(l.hair,0,Y(1.60),14,12); for (const s of [1,-1]) { line(l.hair,6,[X(s*.02),Y(1.655)],[X(s*.10),Y(1.645)],[X(s*.165),Y(1.69)]); disc('#2a1712',X(s*.05),Y(1.75),2.4,3); } disc(l.cap,0,Y(1.87),22,11); x.fillStyle=l.cap; x.fillRect(-20,Y(1.84),40,6); disc('#8fb9c4',X(-.05),Y(1.90),5); disc('#8fb9c4',X(.05),Y(1.90),5); x.restore(); }); });

/* ---------- kilometersteen ---------- */
const stone=()=>bake((g,{ box,plate })=>{ const arch=[[-.20,0],[.20,0],[.20,.52],...Array.from({ length:9 },(_,i)=>{ const a=(i+1)/10*Math.PI; return [Math.cos(a)*.20,.52+Math.sin(a)*.20]; }),[-.20,.52]]; plate(g,'#f4ecdb',arch,.22,.02); const cap=arch.slice(2).map(([x,y])=>[x*1.02,y+.004]); plate(g,'#f0b429',[...cap],.228,.021); box(g,'#cbbfa8',0,.02,0,.56,.07,.38,.02); });
const stock=portions({ grain:()=>graining(120),near:()=>racer(0,1),mid:function*(){ const L=[]; for (let k=0; k<4; k++) { L.push(yield* racer(k,2)); yield; } return L; },tiny:function*(){ const L=[]; for (let k=0; k<4; k++) { L.push(tiny(k)); yield; } return L; },bike:()=>velo(COATS[1],1),trunk:HEN_PARTS[0],wing:HEN_PARTS[1],leg:HEN_PARTS[2],poplar:poplars,bloom:blooms,art:sprites,spots:places,ground,stone });

export function* peloton(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null; for (const p of stock.pieces) while (!p.step()) yield; const S=stock(), spots=S.spots;
  const u={ grain:{ value:S.grain },time:{ value:0 },trip:{ value:0 },roll:{ value:0 },side:{ value:5 },line:{ value:9 },crowd:{ value:0 },drawn:{ value:half(MOST) },from:{ value:0 } };
  const hemi=new THREE.HemisphereLight('#d3dcf6','#a5835f',1.55), sun=new THREE.DirectionalLight('#ffd2a0',3.9), rim=new THREE.DirectionalLight('#ffb0a0',1.2); sun.position.copy(SUN).multiplyScalar(20); rim.position.set(-6,3,-5); scene.add(hemi,sun,rim); sky(root,u); mesh(root,S.ground,soil(u)).frustumCulled=false;
  // Populieren langs de weg en zonnebloemen ernaast; ze schuiven mee naar achteren en wijken als het peloton breder wordt.
  const trees=[]; for (const s of [-1,1]) for (let i=0; i<SPAN/GAP; i++) trees.push([s,0,i*GAP+GAP/2,.92+.18*rnd(i*7+s+2),(i+(s>0?1:0))%2,.95+.16*rnd(i*5)]); cards(root,u,S.poplar,trees,{ w:3.9,h:11.6,tiles:2,place:`p.x*=line; p.z=mod(p.z-roll,${SPAN.toFixed(1)})-${(SPAN-30).toFixed(1)}; p.y=step(40.,abs(p.x))*-.4; bow=.16*sin(time*.9+at.z*.3+at.x);` });
  const field=[]; for (let i=0; i<2400; i++) { const r=i%50, k=Math.floor(i/50); field.push([(i%2?1:-1)*(.4+(k>>1)*1.05+.3*rnd(i*3)),0,r*.8+.5*rnd(i*7),.92+.25*rnd(i*11),Math.floor(3*rnd(i*13)),.90+.22*rnd(i*17)]); } const flowers=cards(root,u,S.bloom,field,{ w:.80,h:1.6,tiles:3,place:'p.x+=sign(p.x)*side; p.z=mod(p.z-roll,40.)-30.; s*=smoothstep(.55,.78,distance(cameraPosition.xz,p.xz)/length(cameraPosition.xz)); bow=.06*sin(time*1.3+at.z*2.+at.x);' });

  /* ---------- renners ---------- */
  const skin=kitSkin(u,s=>{ s.vertexShader=s.vertexShader.replace('transformed=pedal;','transformed=pedal; transformed.x+=.07*sin(trip*.16+seed.x*50.)*seed.y; transformed.z+=.18*sin(trip*.10+seed.x*31.)*seed.y;'); });
  const o=new THREE.Object3D(), fleet=(geo,most,k)=>{ const g=geo.clone(), seed=new THREE.InstancedBufferAttribute(new Float32Array(most*2),2); g.setAttribute('seed',seed); const m=new THREE.InstancedMesh(g,skin,most); m.count=0; m.frustumCulled=false; root.add(m); return { m,seed,k }; };
  const near=[fleet(S.near,1,0)], mids=S.mid.map((g,k)=>fleet(g,MID,k)), small=S.tiny.map((g,k)=>fleet(g,TINY,k)), put=(f,i)=>{ const [x,z,,q]=spots[i]; o.position.set(x,0,z); o.rotation.set(0,0,0); o.scale.setScalar(1); o.updateMatrix(); f.m.setMatrixAt(f.m.count,o.matrix); f.seed.setXY(f.m.count++,i?q:.1,i?1:0); };
  const list=spots.map(([x,z,,q],i)=>[x,land(x,z),z,1,coat(i),.93+.14*q]), many=cards(root,u,S.art,list,{ w:128/120,h:256/126,tiles:4,rows:2,glow:.66,vivid:1.9,place:'if (float(gl_InstanceID)<from) s=0.; row=step(.5,fract(trip*.199+at.x*.37+at.z*.11)); bow=0.;' }), under=cards(root,u,S.art,list.slice(0,4000),{ w:128/120,h:256/126,tiles:4,rows:2,shadow:true,place:'row=step(.5,fract(trip*.199+at.x*.37+at.z*.11));' });
  const blot=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,1.9).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#1c0e14',transparent:true,opacity:.62,depthWrite:false }),600); blot.frustumCulled=false; blot.renderOrder=2; root.add(blot); spots.slice(0,600).forEach(([x,z],i)=>{ o.position.set(x,.02,z); o.rotation.set(0,0,0); o.updateMatrix(); blot.setMatrixAt(i,o.matrix); });
  // Stof achter het peloton.
  const DUST=40, dust=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#f0cfa4',transparent:true,opacity:.2,depthWrite:false }),DUST); dust.frustumCulled=false; dust.renderOrder=3; root.add(dust);

  /* ---------- rust: fiets, steen en kip ---------- */
  const paintwork=matte({ roughness:.7,side:2 }), rest=group(root), bike=mesh(rest,S.bike,paintwork), post=mesh(rest,S.stone,paintwork,-.50,0,-.06); bike.rotation.z=.165; bike.position.set(-.02,0,0); post.rotation.y=.9;
  const calmShade=new THREE.Mesh(new THREE.PlaneGeometry(1.1,2.3).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#1c0e14',transparent:true,opacity:.55,depthWrite:false })); calmShade.position.set(-.25,.022,-.05); rest.add(calmShade);
  const hen=roadHen(paintwork); root.add(hen.all); const henShade=new THREE.Mesh(new THREE.PlaneGeometry(.6,.7).rotateX(-Math.PI/2),calmShade.material); henShade.renderOrder=2; root.add(henShade);

  const view=lens(scene,item,{ near:.15,far:2600,room:.95 }), st={ l:0,on:0,w:0,d:0,v:0,step:0,trip:0 }; let n=0, first=true, shown=-1, glow;
  const layout=m=>{ for (const f of [...near,...mids,...small]) f.m.count=0; const a=m>260?0:1, b=m>260?8:m>60?16:MID, c=TINY; for (let i=0; i<Math.min(m,a+b+c); i++) { const k=coat(i); i<a?put(near[i],i):i<a+b?put(mids[k],i):put(small[k],i); } for (const { m:q,seed } of [...near,...mids,...small]) { q.visible=q.count>0; q.instanceMatrix.needsUpdate=seed.needsUpdate=true; } u.from.value=a+b+c; many.show(m>a+b+c?m:0); under.show(Math.min(m,4000)); blot.count=Math.min(m,600); blot.visible=m>0; };
  return { width:6,height:5,dir:[0,.1,1],look:[0,1,0],halo:'#ffcf9a',
    set(v) { n=v; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t; const still=first||!dt, lg=n?Math.log10(n):0; st.l+=(lg-st.l)*(still?1:glide(dt,4)); if (Math.abs(lg-st.l)<.0012) st.l=lg; const on=n?1:0; st.on+=(on-st.on)*(still?1:glide(dt,4.5)); if (Math.abs(on-st.on)<.004) st.on=on; const l=st.l, k=st.on;
      const count=l===lg?n:10**l, m=n?Math.max(1,Math.min(MOST,Math.round(count))):0; if (m!==shown) { shown=m; layout(m); }
      // Rijden: alleen de wereld schuift. In rust staat de steen weer vooraan.
      st.v+=(on*SPEED-st.v)*(still?1:glide(dt,2.5)); st.trip+=dt*st.v; if (!n&&k<.02) st.trip=0; u.trip.value=st.trip; u.roll.value=st.trip%WRAP; rest.visible=k<.98; rest.position.z=-Math.min(60,st.trip); bike.visible=k<.5;
      const R=half(Math.max(1,count)), wide=m?Math.max(.45,R):.45, deep=m?Math.max(.9,R/DEEP):.9, w=wide<15?wide:15+3*(1-Math.exp(-(wide-15)/20)); u.crowd.value=n>MOST*.8?R:0; u.side.value=Math.max(4.7,Math.min(R,140)+1.4); u.line.value=Math.max(8.6,Math.min(R,140)+4.5); flowers.mesh.visible=l<4.2;
      // De kip loopt zigzag voor de kopman uit; bij een groter peloton is ze zelf ook een slag groter.
      const big=1.05*10**(.10*Math.max(0,l)), run=smooth(.1,.8,k); st.step+=dt*(6+11*run)/Math.sqrt(big); hen.pose(st.step,run,t); const hx=(.50+.22*Math.sin(t*1.1))*big*run, hz=1.45+.55*big; hen.all.scale.setScalar(big); hen.all.position.set(mix(-.158,hx,run),mix(.875,0,run)+.5*Math.sin(run*Math.PI),mix(-.235,hz,run)); hen.all.rotation.y=run*.35*Math.cos(t*1.1); henShade.position.set(hx,.024,hz); henShade.scale.setScalar(big); henShade.visible=run>.6;
      const puff=k>.05&&t>0; dust.visible=puff; if (puff) { const q=Math.min(w,60); for (let i=0; i<DUST; i++) { const a=(t*.30+rnd(i*3))%1, s=(.4+2.0*a)*(.9+.10*q); o.position.set((rnd(i*5)*2-1)*q*.95,(.15+.7*a)*(.8+.05*q),-Math.min(deep,140)*(.35+.65*rnd(i*11))-.9-4*a); o.rotation.set(0,view.turn,0); o.scale.set(s*1.5,s*.8,s); o.updateMatrix(); dust.setMatrixAt(i,o.matrix); } dust.instanceMatrix.needsUpdate=true; dust.material.opacity=.15*k; }
      // Kader: het peloton vult het beeld, met de kip vooraan.
      st.w=w; st.d=deep<36?deep:36+14*(1-Math.exp(-(deep-36)/60)); const g=smooth(0,2.6,l); view.turn=mix(1.02,mix(.40,.14,g),k)+.02*Math.sin(t*.2); view.tilt=.07*smooth(1.1,.5,view.wide||1.4)+mix(.085,mix(.10,mix(.228,.175,smooth(3,5,l)),smooth(.3,2.0,l)),k); view.used=0; const top=mix(1.55,2.0,k); 
      for (const s of [-1,1]) { view.put(s*st.w*.55,0,.9); view.put(s*(st.w+.35),.5,-nose(st.w)); view.put(s*(st.w+.35),top,-nose(st.w)); view.put(s*st.w*.5,top,-st.d*.9); } view.put(0,top,0); view.put(hx*k,-.05,mix(.9,hz+.2*big,k)); view.put(hx*k+.3*big*k,.65*big*k,mix(.9,hz+.2*big,k)); view.put(0,0,-.95);
      first=false;
    } };
}
peloton.pieces=stock.pieces;
