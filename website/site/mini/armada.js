/* Zonsopkomst op de open oceaan: precies zoveel schepen als de gok, op weg naar het westen, met de zon door de zeilen.
   Eén is een eenzaam schip, honderden varen tot aan de kim, en wie heel gek gokt ziet vanuit de ruimte een oceaan van hout en zeildoek.
   Zonder gok: een mistige haven bij dageraad, met touwen en meeuwen en geen schip te zien. Alles in meters, kijkrichting -z is het oosten. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { matte } from '../studio.js';
import { join } from '../clay.js';
import { shared as earth } from './earthview.js';
import { gullParts } from './fluyt.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens, ripples } from './optics.js';
import { facing, portions } from './portions.js';
import * as boat from './caravel.js';

const mix=(a,b,k)=>a+(b-a)*k, R=6371000, num=v=>v.toFixed(5);
const HEAD=Math.PI+.92; // koers van de schepen: naar ons toe en naar links

/* ---------- licht ---------- */
const DAY=[ // log van de gok; nevel, gloed bij de zon, midden, boven, zonlicht, kracht, hemellicht, zicht in km, hoogte van de zon
  [0,'#d99a80','#ffc678','#c9a0a4','#4f6f9c','#ffb66a',5.2,1.25,5.2,.135],
  [2,'#dfa283','#ffcd80','#bfa3ae','#466c9e','#ffbd74',5.2,1.35,8,.15],
  [4,'#e3b195','#ffd590','#a9a7bd','#3b679f','#ffca88',5.0,1.45,13,.20],
  [6,'#c9c3c4','#ffe0ac','#7f9fc6','#2d5c9e','#ffdca6',4.8,1.5,120,.34],
  [9,'#a9c6e6','#ffe9c4','#4f86c4','#1b3f86','#fff0d2',4.6,1.5,4000,.36]];
const DAWN=[0,'#c98f86','#ffc98a','#b48f9c','#566a90','#ffc07c',4.6,1.55,.115,.125]; // de mistige haven

const WAVES=[[.35,.94,92,1.45,.0],[-.55,.84,54,.80,1.7],[.80,.60,27,.36,.6],[.18,-.98,12.5,.13,2.9],[-.90,.43,7.1,.065,4.1]].map(([x,z,l,a,p])=>({ x,z,k:tau/l,l,a,p,w:Math.sqrt(9.81*tau/l)*.62 }));
const SWELL=`uniform float uSwell, uTime, uEyeH, uLog; uniform vec2 uFoot;
  // hoogte en helling; wat kleiner is dan het net van de zee verdwijnt in de verte
  vec3 swell(vec2 p,float cell){ vec3 o=vec3(0.); float f,e; ${WAVES.map(w=>`f=dot(p,vec2(${num(w.x*w.k)},${num(w.z*w.k)}))-uTime*${num(w.w)}+${num(w.p)}; e=exp(sin(f)-1.)*${num(w.a*1.55)}*smoothstep(${num(1/2.2)},${num(1/4.6)},cell/${num(w.l)}); o+=vec3(e-${num(w.a*.72)}*smoothstep(${num(1/2.2)},${num(1/4.6)},cell/${num(w.l)}),vec2(${num(w.x*w.k)},${num(w.z*w.k)})*e*cos(f));`).join('\n')} return o*uSwell; }
  float cellAt(float r){ return (r+.35*uEyeH)*uLog/104.; }\n`;
const AIR=`uniform vec3 uEye, uSun, uLow, uGlow, uMid, uTop, uBeam; uniform float uVis, uDip, uHigh, uMist, uClock; uniform sampler2D uGrit; ${HEX}
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),6.); }
  vec3 haze(vec3 d){ return mix(uLow,uGlow,toward(d)*(.80+.15*uMist)); }
  float thick(float t){ return (1.-exp(-pow(t/uVis,1.25)))*(1.-.96*uHigh); }\n`;
const SKY=`${AIR} vec3 heaven(vec3 d){ float e=asin(clamp(d.y,-1.,1.))+uDip, h=max(e,0.), s=toward(d), disc=max(dot(d,uSun),0.); vec3 c=mix(haze(d),mix(uMid,uGlow,s*.35),smoothstep(.0,.20,h)); c=mix(c,uTop,smoothstep(.12,.80,h));
    // Banken en slierten, van onderen aangelicht.
    vec2 p=vec2(atan(d.x,-d.z),h*2.6); vec2 q=p*vec2(.34,1.0)+vec2(uClock*.0006,.17), w=p*vec2(.95,3.1)+vec2(uClock*.0011,.41); float n=texture2D(uGrit,q).r*.60+texture2D(uGrit,w).g*.28+texture2D(uGrit,p*vec2(3.1,9.)).r*.12, m=texture2D(uGrit,q+vec2(0.,.030)).r*.60+texture2D(uGrit,w+vec2(0.,.05)).g*.28+.06;
    float k=smoothstep(.47,.64,n+.05*s)*smoothstep(.02,.10,h)*(1.-smoothstep(.55,1.1,h))*(1.-.65*uMist)*(1.-uHigh); vec3 lit=mix(mix(uMid,uTop,.45)*.82,mix(uGlow*1.12,uLow,.25),clamp(.45+(n-m)*5.+.45*s,0.,1.)); c=mix(c,lit,k*.82);
    float soft=mix(1.,.16,uMist); c+=uBeam*(pow(disc,26.)*.20+pow(disc,220.)*.38+pow(disc,1800.*soft)*.8); c=mix(c,vec3(1.35,1.18,.92),smoothstep(.99982-.00030*uMist,.99990-.00022*uMist,disc)*(1.-uHigh));
    if (uHigh>0.) { vec3 g=d*150., id=floor(g); float r=fract(sin(dot(id,vec3(12.98,78.23,37.72)))*43758.5), star=step(.976,r)*smoothstep(.26,.02,length(fract(g)-.5))*(.25+.75*fract(r*77.)); vec3 v=hex(5.,8.,28.)+star*vec3(.9,.95,1.); v+=hex(84.,150.,250.)*exp(-h*20.)*(.10+.75*s)+hex(255.,206.,140.)*exp(-h*58.)*(.05+.95*s); v+=uBeam*(pow(disc,60.)*.35+pow(disc,900.)*1.2)+vec3(2.)*smoothstep(.99972,.99988,disc); c=mix(c,v,uHigh); }
    return c; }\n`;

/* ---------- zee ---------- : een waaier rond het punt onder de camera, tot voorbij de kim, op een echte bol */
const RINGS=104, SPOKES=92;
function* waters() { const pos=[], idx=[], w=SPOKES+1; for (let i=0; i<=RINGS; i++) { if (i%20===19) yield; for (let j=0; j<w; j++) pos.push(facing(j/SPOKES*tau-Math.PI,.80),i/RINGS,0); } for (let i=0; i<RINGS; i++) for (let j=0; j<SPOKES; j++) { const p=i*w+j; idx.push(p,p+1,p+w,p+1,p+w+1,p+w); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); return g; }
const SEA={ v:`varying vec3 vR; varying vec2 vP; varying float vH; ${SWELL} void main(){ float r=.35*uEyeH*(exp(position.y*uLog)-1.); vec2 a=vec2(sin(position.x),-cos(position.x)); vP=uFoot+a*r; vec3 w=r<9000.?swell(vP,cellAt(r)):vec3(0.); vH=w.x; float s=sin(r/${R}.*.5); vR=vec3(a.x*sin(r/${R}.)*${R}.,-2.*${R}.*s*s+w.x,a.y*sin(r/${R}.)*${R}.); gl_Position=projectionMatrix*modelViewMatrix*vec4(vR,1.); }`,
  f:`varying vec3 vR; varying vec2 vP; varying float vH; uniform sampler2D uRip, uDecks, uWorld; uniform vec4 uField; uniform vec4 uNear[5]; uniform vec2 uCell; uniform float uFar, uSea; ${SKY} ${SWELL}
    float veil(vec2 p){ return texture2D(uGrit,p).r*.55+texture2D(uGrit,p*2.7+.31).g*.28+texture2D(uGrit,p*7.1+.7).r*.17; }
    float stream(vec2 p,float S,vec2 gx,vec2 gy){ vec2 b=(textureGrad(uGrit,p/(S*9.),gx/(S*9.),gy/(S*9.)).rg-.5)*2.6; return textureGrad(uGrit,p/S*vec2(.42,1.)+b,gx/S,gy/S).r; }
    void main(){ vec3 v=vR-vec3(0.,uEyeH,0.); float t=length(v), r0=length(vR.xz); vec3 d=v/t, up=normalize(vR+vec3(0.,${R}.,0.)); vec2 p=vP, gx=dFdx(vP), gy=dFdy(vP);
      vec3 w=r0<9000.?swell(p,max(cellAt(r0)*.6,t*.012)):vec3(0.); float near=1./(1.+t*.012); vec2 g=(texture2D(uRip,p*.043+vec2(uClock*.011,uClock*.017)).rg-.5)*.85+(texture2D(uRip,p*.013-vec2(uClock*.004,uClock*.006)).rg-.5)*.55; g+=(texture2D(uRip,p*.19+vec2(-uClock*.03,uClock*.05)).rg-.5)*.55*near; g*=(.35+.65*uSwell)*mix(.32,1.,near);
      vec3 n=normalize(up+vec3(-w.y-g.x*.62,0.,-w.z-g.y*.62)); float face=dot(n,-d); if (face<.02) n=normalize(n-d*(.02-face)*1.02); face=max(dot(n,-d),.0);
      float fres=.025+.975*pow(1.-face,4.6); vec3 r=reflect(d,n); r.y=abs(r.y)+.015; r=normalize(r); float s=toward(d), tall=clamp(w.x/(2.2*uSwell+.2)+.35,0.,1.);
      vec3 sky=mix(haze(r),uMid,smoothstep(.0,.20,r.y)); sky=mix(sky,uTop,smoothstep(.12,.75,r.y)); float disc=max(dot(r,uSun),0.); sky+=uBeam*(pow(disc,30.)*.22);
      vec3 body=mix(hex(8.,30.,46.),hex(16.,62.,78.),.35+.4*tall)*(1.+.5*uHigh); body+=hex(40.,150.,128.)*pow(tall,2.4)*(.16+.55*s)*uSwell; body=mix(body,hex(14.,52.,110.),uHigh);
      vec3 o=mix(body,sky,fres*.92*(1.-.45*uHigh));
      // Glinsterpad naar de zon.
      float spark=pow(disc,260.)*2.6+pow(disc,46.)*.30; vec3 rf=normalize(vec3(r.x,r.y*.42+uSun.y*.58,r.z)); float path=pow(max(dot(rf,uSun),0.),240.)*smoothstep(.50,.70,texture2D(uRip,p*vec2(.021,.055)+vec2(0.,uClock*.012)).b*.55+texture2D(uRip,p*vec2(.07,.17)).b*.45+.10*s)*smoothstep(20.,140.,t); o+=uBeam*(spark+path*1.1)*(1.-uHigh)*(1.-.35*uMist);
      if (uHigh>0.) o+=uBeam*pow(max(dot(reflect(d,up),uSun),0.),14.)*.5*uHigh;
      // Schuimkoppen.
      vec4 f=texture2D(uRip,p*.052+vec2(uClock*.004,0.)); vec4 f2=texture2D(uRip,p*vec2(.31,.17)+f.rg*.5); float cap=smoothstep(.80,1.06,tall+(f.b-.5)*.8)*smoothstep(.46,.66,f.b*.35+f2.b*.65+.10*smoothstep(.22,.02,f.a))*uSwell*smoothstep(1400.,200.,t); o=mix(o,mix(uLow,vec3(1.),.45)*.95,cap*.55);
      // De dichtstbijzijnde schepen spiegelen in de golven.
      float hl=length(r.xz); vec2 rd=r.xz/hl; for (int i=0; i<5; i++) { vec4 q=uNear[i]; if (q.w<=0.) continue; vec2 c=q.xy-p; float along=dot(c,rd), side=dot(c,vec2(-rd.y,rd.x))+g.x*26., y=r.y/hl*along*(1.+g.y*1.5); if (along<0.||along>120.) continue; float hull=smoothstep(9.,4.,abs(side))*smoothstep(7.,3.,y), sail=smoothstep(7.5,2.5,abs(side+.8)+max(y-12.,0.)*.5)*smoothstep(3.4,6.6,y)*smoothstep(19.,14.,y); o=mix(o,uBeam*vec3(.80,.62,.40)*.55,sail*.50*q.w*min(1.,fres*2.2)); o=mix(o,hex(44.,26.,18.),hull*.70*q.w*min(1.,.2+fres*2.2)); }
      float land=0.;
      if (uHigh>0.||uEyeH>9000.) { // vanuit de ruimte: de kusten, zon en nacht
        const vec3 U=vec3(.6533,-.5865,.4787), E=vec3(.6680,.7441,0.), S=vec3(.3562,-.3198,-.8780); vec3 N=normalize(U*up.y-E*up.z+S*up.x); vec2 at=vec2(atan(N.y,N.x)/6.28318+.5,asin(clamp(N.z,-1.,1.))/3.14159+.5); vec2 z=at+(texture2D(uGrit,at*vec2(34.,17.)).rg-.5)*.003; land=smoothstep(.42,.58,textureLod(uWorld,z,0.).r); float lt=abs(N.z), a=texture2D(uGrit,at*vec2(9.,5.)).r, b=texture2D(uGrit,at*vec2(27.,15.)+.4).g; vec3 dry=mix(hex(214.,180.,122.),hex(186.,138.,86.),b), lush=mix(hex(58.,98.,54.),hex(120.,140.,76.),a*.7+b*.5), soil=mix(lush,dry,smoothstep(.16,.30,lt)*smoothstep(.62,.46,lt)*smoothstep(.36,.54,a+.12*b)); soil=mix(soil,hex(236.,242.,248.),smoothstep(.86,.93,lt+.05*(b-.5))); o=mix(o,soil*(.7+.5*b),land*uHigh); }
      // Schepen die te ver weg zijn om los te tekenen: een dek van hout en zeil.
      if (uField.x>0.&&r0>uFar*.86) { float deep=-p.y+uField.y, wide=abs(p.x)-max(deep,0.)*uField.z-uField.w, span=uField.x; vec2 big=p/span; float edge=(veil(big*.31+.2)-.5)*1.1*span, round=span*.62-length(vec2(p.x,p.y-uField.y+span*.5)); float inside=smoothstep(-.02,.06,mix(min(min(deep,span-deep),-wide)+edge*.16,round+edge*.7,uSea)/span+.02);
        vec2 b0=p-vec2(11.*sin(p.y*.0105+p.x*.004)+5.*sin(p.y*.031+1.),12.*sin(p.x*.0115+p.y*.003)+5.*sin(p.x*.027+2.)); b0.y-=110.*(1.-1./(1.+p.x*p.x/3e5)); vec4 c=texture2D(uDecks,vec2(b0.x/uCell.x,-b0.y/uCell.y)/8.); float away=smoothstep(5000.,30000.,t), S1=exp2(floor(log2(max(t,1.)*.55))), kf=fract(log2(max(t,1.)*.55)); float lane=mix(stream(p,S1,gx,gy),stream(p,S1*2.,gx,gy),kf), S3=S1*.16, fleck=mix(textureGrad(uGrit,p/S3,gx/S3,gy/S3).a,textureGrad(uGrit,p/(S3*2.),gx/(S3*2.),gy/(S3*2.)).a,kf); float k1=smoothstep(.36,.62,lane); float a=mix(c.a,mix(.62+.30*uHigh,.98,k1),away); vec3 col=mix(c.rgb/max(c.a,.05),mix(hex(104.,62.,36.),hex(250.,224.,174.),clamp(smoothstep(.40,.66,lane)*.72+.9*smoothstep(.54,.74,fleck),0.,1.)),away); float day=max(dot(up,uSun),0.)*.55+.55; col*=mix(uBeam*1.42+uTop*.16,vec3(1.18,1.05,.90),uHigh)*day; o=mix(o,col,a*inside*(1.-land)*smoothstep(uFar*.86,uFar,r0)); }
      float hi=smoothstep(3000.,16000.,uEyeH); if (hi>0.) { float span=mix(5.2e4,2.6e6,smoothstep(2e4,1.6e6,uEyeH)); vec2 q=p/span+uClock*.0004; float c=veil(q*.9), c2=veil(q*.9+uSun.xz*.022), k=smoothstep(.53,.66,c)*hi; o*=1.-.30*smoothstep(.53,.66,veil(q*.9-uSun.xz*.03))*hi*(1.-k); o=mix(o,mix(uMid*.95,vec3(1.04,1.,.94),clamp(.55+(c-c2)*7.,0.,1.)),k*.80); }
      o*=mix(1.,.05+.95*smoothstep(-.16,.42,dot(up,uSun)),uHigh); o=mix(o,haze(d),thick(t)); if (uHigh>0.) { float graze=max(dot(up,-d),0.); o=mix(o,hex(120.,176.,240.)*(.4+.6*s),pow(1.-graze,4.)*.75*uHigh*smoothstep(-.2,.3,dot(up,uSun))); } gl_FragColor=vec4(o,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` };

// Schepen van boven gezien, acht bij acht, naadloos.
function decks() {
  const S=1024, c=document.createElement('canvas'); c.width=c.height=S; const x=c.getContext('2d'), U=S/8; for (let j=10; j>=-2; j--) for (let i=-1; i<9; i++) { const m=(j+8)%8, q=(i+8)%8, k=q*8+m, ox=(i+.5+(m%2)*.5+(rnd(k)-.5)*.18)*U, oy=(8-j-.5+(rnd(k+9)-.5)*.18)*U, me=U/21; x.save(); x.translate(ox,oy); x.rotate(-HEAD); const L=U/22*10.2, W=U/22*3.2; x.fillStyle='rgba(20,30,40,.45)'; x.beginPath(); x.ellipse(-L*.05,W*.5,L*1.05,W*1.25,0,0,tau); x.fill(); x.fillStyle=['#6d4529','#7a4f30','#5f3b24'][k%3]; x.beginPath(); x.moveTo(-L,-W*.6); x.quadraticCurveTo(0,-W*1.35,L*1.15,0); x.quadraticCurveTo(0,W*1.35,-L,W*.6); x.fill(); x.fillStyle='#b48a5c'; x.beginPath(); x.ellipse(-L*.02,0,L*.80,W*.68,0,0,tau); x.fill(); x.restore(); const l=.80+.34*rnd(k+3), tint=(r,g,b)=>`rgb(${[r,g,b].map(v=>Math.min(255,Math.round(v*l)))})`; for (const [a,w,lo,hi] of [[-7.5,3.2,7,14],[0,5.6,5,14.4],[7,3.7,5,11.3]]) { const cx=ox+a*Math.cos(HEAD)*me, cy=oy-a*Math.sin(HEAD)*me, sx=w*.98*me, sy=w*.62*me, t=1.62*me, g=x.createLinearGradient(0,cy-lo*t,0,cy-hi*t); g.addColorStop(0,tint(196,152,98)); g.addColorStop(.35,tint(240,205,150)); g.addColorStop(1,tint(250,226,178)); x.fillStyle=g; x.beginPath(); x.moveTo(cx-sx,cy-sy-lo*t); x.quadraticCurveTo(cx,cy-lo*t-me*1.6,cx+sx,cy+sy-lo*t); x.lineTo(cx+sx*.84,cy+sy*.84-hi*t); x.lineTo(cx-sx*.84,cy-sy*.84-hi*t); x.fill(); } }
  const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; t.premultiplyAlpha=true; return t;
}

/* ---------- materiaal ---------- : hout en doek in de nevel; door het doek schijnt de zon */
const BOB=`#ifdef USE_INSTANCING
  { vec2 c0=instanceMatrix[3].xz; float r1=length(c0-uFoot); vec3 w=swell(c0,max(cellAt(r1),9.)); vec2 ax=normalize(instanceMatrix[0].xz), az=normalize(instanceMatrix[2].xz); float pitch=dot(w.yz,ax)*.85, roll=dot(w.yz,az)*.55+uHeel*(.8+.4*sin(uTime*.7+c0.x*.07+c0.y*.05)); vec3 q0=transformed; transformed=vec3(q0.x-q0.y*pitch,q0.y+q0.x*pitch+q0.z*roll,q0.z-q0.y*roll); lift=w.x-.12-r1*r1/${2*R}.; }
#endif`;
const PLACE=`#include <project_vertex>
  { vec4 q1=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    q1=instanceMatrix*q1; q1.y+=lift; mvPosition=modelViewMatrix*q1; gl_Position=projectionMatrix*mvPosition;
  #endif
  vM=(modelMatrix*q1).xyz; }`;
function misty(m,u,key,{ vert='', move='', color='', out='', sail=false }={}) {
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); Object.assign(s.uniforms,u); s.vertexShader=`uniform float uHeel; varying vec3 vM, vL; ${SWELL} ${vert}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvL=position; float lift=0.;\n${move}\n`).replace('#include <project_vertex>',PLACE).replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(vM,1.);');
    s.fragmentShader=`varying vec3 vM, vL; ${AIR}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n { ${color} }`)
      .replace('#include <lights_physical_pars_fragment>',sail?`#include <lights_physical_pars_fragment>
        void RE_Sail(const in IncidentLight directLight,const in vec3 geometryPosition,const in vec3 geometryNormal,const in vec3 geometryViewDir,const in vec3 geometryClearcoatNormal,const in PhysicalMaterial material,inout ReflectedLight reflectedLight){ RE_Direct_Physical(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight); reflectedLight.directDiffuse+=step(.9,vGloss)*pow(saturate(-dot(geometryNormal,directLight.direction)),.7)*directLight.color*material.diffuseColor*vec3(.36,.30,.235); }
        #undef RE_Direct
        #define RE_Direct RE_Sail`:'#include <lights_physical_pars_fragment>')
      .replace('#include <opaque_fragment>',`${out}\n { vec3 v1=vM-uEye; float t1=length(v1); outgoingLight=mix(outgoingLight,haze(v1/t1),thick(t1)); }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'vloot'+key; return m;
}
const GRAIN=`float near1=smoothstep(130.,25.,length(vM-uEye)); if (vGloss>.9) { vec4 a=texture2D(uGrit,vL.zy*vec2(.09,.05)+vL.x*.02), b=texture2D(uGrit,vL.zy*vec2(1.7,2.3)); diffuseColor.rgb*=mix(.60,1.06,smoothstep(3.5,14.,vL.y))*mix(1.,.90,smoothstep(3.4,6.2,abs(vL.z))); float seam=abs(fract(vL.z/.82)-.5)*2., reef=abs(fract(vL.y/2.3+.2)-.5)*2.; diffuseColor.rgb*=.86+.26*a.r; diffuseColor.rgb*=mix(1.,(.93+.12*b.a)*(1.-.26*smoothstep(.93,.99,seam))*(1.-.16*smoothstep(.955,.985,reef)),near1); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.86,.74,.58),smoothstep(.56,.72,a.g)*.55); }
  else { vec4 a=texture2D(uGrit,vec2(vL.x*.05,vL.y*.9)+vL.z*.03), b=texture2D(uGrit,vec2(vL.x*.6,vL.y*4.)+vL.z); float row=fract(vL.y/.30); diffuseColor.rgb*=mix(1.,(.74+.50*a.r)*(.86+.28*b.a)*(1.-.42*smoothstep(.10,.0,min(row,1.-row))),near1); diffuseColor.rgb*=mix(.55,1.,smoothstep(-.4,1.3,vL.y)); }`;
const PLANKS='vec4 a=texture2D(uGrit,vec2(vL.x*1.9+vL.y*1.3,vL.z*.16)), b=texture2D(uGrit,vec2(vL.x*7.,vL.z*.7)+vL.y*2.); diffuseColor.rgb*=(.70+.55*a.r)*(.82+.36*b.g); diffuseColor.rgb*=1.-.30*smoothstep(.60,.72,a.g);';

/* ---------- kustlijn in de mist ---------- : twee lagen silhouet met huizen, een toren en cipressen */
function shore() {
  const pos=[], lay=[], idx=[], put=(pts,z,k)=>{ const o=pos.length/3; for (const [x,y] of pts) { pos.push(x,y,z); lay.push(k); } for (let i=1; i<pts.length-1; i++) idx.push(o,o+i,o+i+1); }, rect=(x,y,w,h,z,k,roof=0)=>{ put([[x-w/2,y],[x+w/2,y],[x+w/2,y+h],[x-w/2,y+h]],z,k); if (roof) put([[x-w/2-.4,y+h],[x+w/2+.4,y+h],[x+w*.1,y+h+roof]],z,k); };
  const hill=(from,to,z,top,k,seed)=>{ const n=46; for (let i=0; i<n; i++) { const f=q=>{ const e=q/n; return [mix(from,to,e),top*Math.sin(Math.PI*Math.min(1,.04+e*.96))**.7*(.75+.25*Math.sin(e*9+seed)+.10*Math.sin(e*31+seed*2))]; }, a=f(i), b=f(i+1); put([[a[0],-2],[b[0],-2],b,a],z,k); } };
  hill(16,120,-112,7,0,1); for (let i=0; i<17; i++) { const x=22+i*4.4+2*rnd(i*3), w=4+3*rnd(i*5); rect(x,.6,w,4.5+4.5*rnd(i*7)+3*Math.sin(i/17*3),-108+rnd(i)*3,0,1.1+rnd(i*11)); } rect(45,2,3.8,12.5,-109,0); rect(45,14.5,2.9,2.6,-109,0,3.4); rect(27,-1,.35,13,-96,0); rect(33.5,-1,.3,10,-94,0);
  hill(-150,-34,-235,15,1,4); for (const [x,h] of [[-88,9],[-84,11],[-79,8],[-71,10]]) put([[x-1.2,8],[x+1.2,8],[x+.9,11],[x,11+h],[x-.9,11]],-232,1); rect(-60,6,6,11,-231,1); rect(-60,17,7.4,1.6,-231,1); hill(-40,230,-420,26,2,7);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aLay',new THREE.Float32BufferAttribute(lay,1)); g.setIndex(idx); return g;
}

const stock=portions({ grit,ripples,world:()=>earth().world.value,sea:waters,decks,shore,s0:()=>boat.ship(0),s1:()=>boat.ship(1),s2:()=>boat.ship(2),s3:()=>boat.ship(3),quay:boat.quay,cargo:boat.cargo,lamp:boat.lantern,gull:gullParts,glider:boat.glider });

const PORT=V(0,1.75,190), MANY=[3,34,420,3100], SLOTS=8000;
// Zo hoog hangt de camera en zo ver kijkt hij onder de kim door, vanaf een paar honderd schepen.
const FLY=[[1.9,42,.150],[2.5,56,.165],[3,74,.18],[3.5,105,.20],[4,190,.23],[5,620,.26],[6,5200,.25],[7,9.5e4,.22],[8,9e5,.20],[9,8.4e6,.165]];
const track=(T,x,j,log)=>{ let i=1; while (i<T.length-1&&T[i][0]<x) i++; const a=T[i-1], b=T[i], q=clamp((x-a[0])/(b[0]-a[0])), k=q*q*(3-2*q)*.35+q*.65; return log?Math.exp(mix(Math.log(a[j]),Math.log(b[j]),k)):mix(a[j],b[j],k); };

export function armada(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const tone=()=>({ value:new THREE.Color() }), val=v=>({ value:v }), S=stock();
  const u={ uEye:val(V()),uSun:val(V(0,.1,-1)),uLow:tone(),uGlow:tone(),uMid:tone(),uTop:tone(),uBeam:tone(),uVis:val(5000),uDip:val(0),uHigh:val(0),uMist:val(0),uClock:val(0),uTime:val(0),uSwell:val(1),uHeel:val(.05),uEyeH:val(10),uLog:val(8),uFoot:val(new THREE.Vector2()),uGrit:val(S.grit),uRip:val(S.ripples),uDecks:val(S.decks),uWorld:val(S.world),uField:val(new THREE.Vector4()),uCell:val(new THREE.Vector2(20,22)),uFar:val(1e9),uSea:val(0),uNear:val(Array.from({ length:5 },()=>new THREE.Vector4())) };
  dome(root,SKY,u); const land=group(root), O=new THREE.Object3D();
  const hemi=new THREE.HemisphereLight('#ffffff','#ffffff',1.4), sun=new THREE.DirectionalLight('#ffffff',4); scene.add(hemi,sun,sun.target); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0016; sun.shadow.normalBias=.03; sun.shadow.radius=2.5;
  const sea=mesh(land,S.sea,new THREE.ShaderMaterial({ uniforms:u,vertexShader:SEA.v,fragmentShader:SEA.f,side:2 })); sea.frustumCulled=false; sea.renderOrder=-5;

  /* ---------- de vloot ---------- */
  const skin=misty(matte({ roughness:.82,side:2 }),u,'schip',{ move:BOB,color:GRAIN,sail:true }), dark=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking,side:2 }); dark.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=`uniform float uHeel; ${SWELL}`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nfloat lift=0.;\n${BOB}\n`).replace('#include <project_vertex>','vec4 mvPosition=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nmvPosition=instanceMatrix*mvPosition; mvPosition.y+=lift;\n#endif\nmvPosition=modelViewMatrix*mvPosition; gl_Position=projectionMatrix*mvPosition;'); }; dark.customProgramCacheKey=()=>'vlootschaduw';
  const fleet=[S.s0,S.s1,S.s2,S.s3].map((g,i)=>{ const m=new THREE.InstancedMesh(g,skin,MANY[i]); m.count=0; m.frustumCulled=false; m.customDepthMaterial=dark; m.castShadow=i<1; m.receiveShadow=i<2; m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MANY[i]*3).fill(1),3); land.add(m); return m; });
  // Kielzog en boeggolf op het water.
  const foam=new THREE.InstancedMesh((()=>{ const g=new THREE.PlaneGeometry(64,21,16,7).rotateX(-Math.PI/2).translate(-17,0,0); return g; })(),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:u,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,vertexShader:`varying vec2 vQ, vP; varying vec3 vM; ${SWELL} void main(){ vec4 q=instanceMatrix*vec4(position,1.); vQ=position.xz; vP=q.xz; float r=length(q.xz-uFoot); q.y=swell(q.xz,cellAt(r)).x+.05+r*.0012; vM=q.xyz; gl_Position=projectionMatrix*modelViewMatrix*q; }`,
    fragmentShader:`varying vec2 vQ, vP; varying vec3 vM; uniform sampler2D uRip; ${AIR} void main(){ float x=vQ.x, z=abs(vQ.y); vec4 a=texture2D(uRip,vQ*vec2(.045,.13)+vec2(uClock*.10,0.)), b=texture2D(uRip,vP*vec2(.33,.29)+a.rg*.35), b2=texture2D(uRip,vP*.83+a.gr*.3); float hull=x>0.?3.5*sqrt(max(0.,1.-pow(x/10.4,2.4))):3.5-.10*max(0.,-x-0.), behind=-10.-x; if (x<-10.) hull=0.;
      float side=smoothstep(1.5,.0,abs(z-hull-.25))*step(-10.,x)*step(x,10.8)*(.55+.45*smoothstep(-4.,9.,x)), bow=smoothstep(1.6,.1,abs(z-(11.5-x)*.34-.3))*smoothstep(-16.,9.,x)*step(x,11.5), trail=smoothstep(3.6+behind*.05,.8,z)*smoothstep(-1.,3.,behind)*smoothstep(38.,4.,behind), arm=smoothstep(1.3,.0,abs(z-2.6-behind*.17))*smoothstep(0.,4.,behind)*smoothstep(36.,6.,behind); float f=clamp(max(max(side,bow*.85),max(trail*.62,arm*.5))*(.12+1.15*smoothstep(.42,.64,a.b*.30+b.b*.42+b2.b*.28+.16*smoothstep(.18,.0,b.a))),0.,1.); float under=smoothstep(2.6,.0,z-hull)*step(-11.,x)*step(x,11.); vec3 d=normalize(vM-uEye); float t=length(vM-uEye); vec3 c=mix(hex(18.,26.,34.),mix(uLow,vec3(1.),.5)*1.02,clamp(f*1.6,0.,1.)); c=mix(c,haze(d),thick(t)); gl_FragColor=vec4(c,max(f*.86,under*.55)*smoothstep(700.,250.,t));
      #include <colorspace_fragment>
    }` }),37); foam.count=0; foam.frustumCulled=false; foam.renderOrder=-4; land.add(foam);

  /* ---------- de haven ---------- */
  const port=group(land,PORT.x,PORT.y,PORT.z), wood=misty(matte({ roughness:.86 }),u,'kade',{ color:PLANKS }), stuff=misty(matte({ roughness:.8 }),u,'spul',{ color:'vec4 a=texture2D(uGrit,vL.xy*2.1+vL.z*1.3), b=texture2D(uGrit,vL.zy*vec2(9.,1.3)+vL.x*7.); diffuseColor.rgb*=(.80+.36*a.r)*(.84+.30*b.g);' }), cast=m=>{ m.castShadow=m.receiveShadow=true; return m; };
  cast(mesh(port,S.quay,wood)); cast(mesh(port,S.cargo,stuff)); const lamp=group(port,1.90,.905,-1.0); cast(mesh(lamp,S.lamp,stuff)); lamp.rotation.y=.4;
  const flame=mesh(lamp,new THREE.SphereGeometry(1,12,10),new THREE.MeshBasicMaterial({ color:new THREE.Color(2.6,1.7,.7) }),0,.20,0); flame.scale.set(.016,.034,.016); const glass=mesh(lamp,new THREE.CylinderGeometry(.078,.078,.28,16,1,true),new THREE.MeshBasicMaterial({ color:new THREE.Color(1.15,.62,.20),transparent:true,opacity:.62,depthWrite:false }),0,.18,0), light=new THREE.PointLight('#ffb45e',.9,3.2,1.8); light.position.set(0,.22,.14); lamp.add(light);
  const perch=(x,y,z,turn,size)=>{ const g=group(port,x,y,z), h=group(g,0,.27,.085); g.rotation.y=turn; g.scale.setScalar(size); cast(mesh(g,S.gull.rest,stuff)); cast(mesh(h,S.gull.head,stuff)); return { g,h,turn }; };
  const birds=[perch(boat.POST[0],boat.TOP,boat.POST[1],-.75,1.12),perch(boat.SIDE-.02,.32,1.7,.9,1.0),perch(2.86,.54,-.62,-1.9,.96)];
  const coastline=mesh(land,S.shore,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:{ ...u,uShow:val(1) },vertexShader:'attribute float aLay; varying vec3 vM; varying float vK; void main(){ vK=aLay; vec4 q=modelMatrix*vec4(position,1.); vM=q.xyz; gl_Position=projectionMatrix*viewMatrix*q; }',fragmentShader:`varying vec3 vM; varying float vK; uniform float uShow; ${AIR} void main(){ vec3 d=normalize(vM-uEye); vec3 c=mix(hex(92.,72.,96.),haze(d),vK<.5?.50:vK<1.5?.70:.86); vec2 q=vec2(vM.x*.42,vM.y*.36); if (vK<.5&&vM.y>2.) { vec2 i=floor(q), f=fract(q); float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5); c=mix(c,vec3(1.25,.60,.16),step(.86,r)*smoothstep(.16,.08,abs(f.x-.5))*smoothstep(.22,.14,abs(f.y-.5))); } float low=smoothstep(9.,-1.,vM.y+3.*(texture2D(uGrit,vM.xz*.004+vec2(uClock*.002,0.)).r-.5)); c=mix(c,haze(d),low*.88); gl_FragColor=vec4(c,uShow);
      #include <colorspace_fragment>
    }` }),0,-1.75,PORT.z); coastline.renderOrder=-3; coastline.frustumCulled=false;
  // Mistflarden boven het havenwater.
  const fog=mesh(land,(()=>{ const g=new THREE.InstancedBufferGeometry(), p=new THREE.PlaneGeometry(1,1); g.index=p.index; g.attributes.position=p.attributes.position; const a=[]; for (let i=0; i<16; i++) a.push(rnd(i*3),rnd(i*5+1),i/16,rnd(i*7+2)); g.setAttribute('aAt',new THREE.InstancedBufferAttribute(new Float32Array(a),4)); g.instanceCount=16; return g; })(),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...u,uShow:coastline.material.uniforms.uShow },vertexShader:`attribute vec4 aAt; varying vec2 vU; varying vec3 vM; varying float vS; uniform float uClock; void main(){ float z=mix(-95.,-9.,aAt.z), w=mix(60.,13.,aAt.z); vec3 c=vec3((fract(aAt.x+uClock*.003*(.6+aAt.y))-.5)*w*3.4,mix(3.6,.5,aAt.z)+aAt.y,z+${PORT.z}.); vec3 m=c+vec3(position.x*w,position.y*w*.16,0.); vU=position.xy*2.; vS=aAt.w; vM=m; gl_Position=projectionMatrix*viewMatrix*vec4(m,1.); }`,fragmentShader:`varying vec2 vU; varying vec3 vM; varying float vS; uniform float uShow; ${AIR} void main(){ float n=texture2D(uGrit,vU*vec2(.16,.10)+vS*3.+uClock*.002).r*.7+texture2D(uGrit,vU*vec2(.5,.3)+vS).g*.3; float a=smoothstep(1.,.1,length(vU))*smoothstep(.36,.66,n); vec3 d=normalize(vM-uEye); gl_FragColor=vec4(mix(haze(d),vec3(1.,.93,.84),.22),a*.50*uShow);
      #include <colorspace_fragment>
    }` })); fog.renderOrder=3; fog.frustumCulled=false;
  // Vliegende meeuwen, in de haven en rond het voorste schip.
  const flock=new THREE.InstancedMesh(S.glider,misty(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:2 }),u,'meeuw',{ vert:'attribute float aBeat;',move:'{ float k=max(abs(transformed.x)-.05,0.), a=aBeat; transformed.y+=k*(.10+.62*a)-k*k*(.30+.35*a); transformed.z-=k*k*.10; }' }),9); flock.frustumCulled=false; land.add(flock); const beats=new THREE.InstancedBufferAttribute(new Float32Array(9),1); S.glider.setAttribute('aBeat',beats);
  // De rekentekens van het startscherm: in het hout gebrand.
  if (item.signs) { const burn='#5a3a22', a=kit.sign(port,burn,'×',1.98-.14,.335,.52,.20,.02); a.position.set(1.98,.335,.52).add(V(Math.sin(-.30)*.03,0,Math.cos(-.30)*.03)); a.rotation.y=-.30; const b=kit.sign(port,burn,'+',0,0,0,.24,.02); b.position.set(2.95,.33,-.42).add(V(Math.sin(-.42)*.345,0,Math.cos(-.42)*.345)); b.rotation.y=-.42; const c=kit.sign(port,'#4d3828','÷',boat.POST[0],.40,boat.POST[1]+.18,.13,.02); c.position.y=.56; const d=kit.sign(port,'#54402f','=',1.62,.0,1.22,.26,.012); d.rotation.x=-Math.PI/2; for (const s of [a,b,c,d]) s.traverse(m=>{ if (m.isMesh) { m.material=misty(new THREE.MeshStandardMaterial({ color:m.material.color,roughness:.9 }),u,'teken'); m.receiveShadow=true; } }); }

  const view=lens(scene,item,{ near:.5,far:1e5,room:.95,after:c=>{ const e=c.position; u.uEye.value.copy(e); u.uFoot.value.set(e.x,e.z); } });
  // De zee, de schepen en het licht horen bij de camera: pas bekend vlak voor het tekenen.
  const fitted=scene.onBeforeRender, c2=new THREE.Color(), tones=[[1,u.uLow],[2,u.uGlow],[3,u.uMid],[4,u.uTop],[5,u.uBeam]]; let n=0, first=true, laid='', wide=1; const s={ x:.6,on:0 }, dip=H=>Math.acos(R/(R+Math.max(.5,H)));
  scene.onBeforeRender=(r,q,c)=>{ fitted(r,q,c); wide=view.wide; const H=Math.max(1.2,c.position.y), reach=R*dip(H)*1.04+40; u.uEyeH.value=H; u.uLog.value=Math.log(1+reach/(.35*H)); u.uDip.value=dip(H); sea.position.set(c.position.x,0,c.position.z); c.near=clamp(H*.12,.35,1e5); c.far=Math.max(3000,(reach+H)*1.35); c.updateProjectionMatrix(); arrange(c); sea.updateMatrixWorld(true); };

  // Rij voor rij van de camera af: precies n schepen, dichtbij met alle touwen en ver weg als stipje.
  const M=new THREE.Matrix4();
  function arrange(c) {
    const on=s.on>.3, x=s.x, N=on?(Math.abs(x-Math.log10(Math.max(1,n)))<1e-6?n:Math.round(10**x)):0, e=c.position, key=[N,on,Math.round(e.x*20/Math.max(1,e.y*.05)),Math.round(e.z*20/Math.max(1,e.y*.05)),Math.round(e.y*20/Math.max(1,e.y*.05)),wide.toFixed(2)].join(); if (key===laid) return; laid=key;
    const pack=smooth(2.2,3.7,x), A=mix(clamp(33*wide,27,50),20,pack), C=mix(40,22,pack), count=[0,0,0,0], use=N>0&&x<5.6, tan=Math.tan(c.fov*Math.PI/360)*c.aspect*1.25, F=c.getWorldDirection(new THREE.Vector3()), low=-F.y/Math.hypot(F.x,F.z), J=(Math.sqrt(8*Math.min(N,SLOTS)+1)-1)/2, over=N>SLOTS, D=126*C*Math.sqrt(Math.max(1,N/SLOTS)), side=over?D*.5*smooth(3.9,5,x):0, front=over?D*.6*smooth(3.9,5,x):0; let far=1e9, near=0;
    u.uCell.value.set(A,C); const nearest=u.uNear.value; for (const q of nearest) q.w=0;
    if (use) { let j=over?Math.max(-Math.floor(front/C),Math.floor(-(e.z-e.y*.3)/C)):0, room=true; const last=over?1e6:Math.ceil(J);
      for (; j<=last&&room; j++) { const z=-j*C, away=e.z-z; if (away>9000||over&&-z>D) break; if (away<-30) continue; const half=Math.max(away,8)*tan+60, m=over?Math.floor(((Math.max(j,0)*A*.5)+side)/A)*2+1:j+1, base=over?0:j*(j+1)/2, x0=-(m-1)/2*A+(over&&j%2?A/2:0), k0=Math.max(0,Math.floor((e.x-half-x0)/A)), k1=Math.min(over?m-1:Math.min(m-1,N-base-1),Math.ceil((e.x+half-x0)/A));
        for (let k=k0; k<=k1; k++) { const id=base+k, X=x0+k*A, w=(1-pack*.55)*(id?1:0), far1=smooth(60,500,-z), px=X+(rnd(id*3+j)-.5)*9*w+far1*(11*Math.sin(z*.0105+X*.004)+5*Math.sin(z*.031+1)), pz=z+(rnd(id*5+j*3)-.5)*11*w+far1*(12*Math.sin(X*.0115+z*.003)+5*Math.sin(X*.027+2)+110*(1-1/(1+X*X/3e5))), dist=Math.hypot(px-e.x,pz-e.z,e.y); let q=dist<170?0:dist<Math.max(560,e.y*3)?1:dist<Math.max(1500,e.y*6)?2:3; while (q<4&&count[q]>=MANY[q]) q++; if (q>3) { room=false; break; }
          const i=count[q]++, a=HEAD+(rnd(id*7+j)-.5)*.10*w, z1=.97+.06*rnd(id*11+j); M.makeRotationY(a).scale(O.scale.setScalar(z1)).setPosition(px,0,pz); M.toArray(fleet[q].instanceMatrix.array,i*16); const l=.76+.34*rnd(id*13+j), h=rnd(id*17+j)**2*.34; fleet[q].instanceColor.array.set([l,l*(1-h*.42),l*(1-h)],i*3); if (q<2&&near<37) { M.toArray(foam.instanceMatrix.array,near*16); if (near<5&&dist<260) nearest[near].set(px,pz,0,1); near++; } } if (!room) far=away; else if (over) far=away; } }
    fleet.forEach((m,i)=>{ m.count=count[i]; m.visible=count[i]>0; m.instanceMatrix.needsUpdate=true; m.instanceColor.needsUpdate=true; }); foam.count=near; foam.visible=near>0; foam.instanceMatrix.needsUpdate=true;
    if (over) { const boost=mix(1,9,smooth(6,9,x)); u.uSea.value=smooth(4.8,6.4,x); u.uField.value.set((D+front)*boost,front*boost,.5*A/C,side*boost); u.uFar.value=use?Math.min(far,1e9):1; } else u.uField.value.set(0,0,0,0);
  }

  return { width:4,height:4,dir:[0,.1,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=first?1:glide(dt,2.6), go=(key,to)=>{ s[key]+=(to-s[key])*k; if (Math.abs(to-s[key])<6e-4) s[key]=to; }; first=false; go('x',n?Math.log10(n):.6); go('on',n?1:0); const x=s.x, on=s.on, home=1-on;
      let i=1; while (i<DAY.length-1&&DAY[i][0]<x) i++; const P=DAY[i-1], Q=DAY[i], q=smooth(P[0],Q[0],x), at=j=>mix(DAWN[j],mix(P[j],Q[j],q),on); for (const [j,c] of tones) c.value.set(P[j]).lerp(c2.set(Q[j]),q).lerp(c2.set(DAWN[j]),home);
      const rise=at(9), az=mix(-.05,-.17,on)+.4*smooth(6,9,x); u.uSun.value.set(Math.sin(az)*Math.cos(rise),Math.sin(rise),-Math.cos(az)*Math.cos(rise)); u.uVis.value=Math.exp(mix(Math.log(DAWN[8]),Math.log(mix(P[8],Q[8],q)),on))*1000; u.uMist.value=home; u.uHigh.value=smooth(6.2,7.8,x); u.uClock.value=t; u.uTime.value=t; u.uSwell.value=mix(.055,1,on)*(1-smooth(5,6,x)); u.uHeel.value=.045;
      sun.color.copy(u.uBeam.value); sun.intensity=at(6); hemi.color.copy(u.uTop.value).lerp(c2.set('#ffffff'),.42); hemi.groundColor.copy(u.uLow.value).lerp(c2.set('#6d5b58'),.45); hemi.intensity=at(7);
      const there=home>.01; port.visible=there; coastline.visible=fog.visible=home>.01; coastline.material.uniforms.uShow.value=home;
      if (there) { sun.target.position.set(PORT.x+1,PORT.y+.2,PORT.z-.2); sun.position.copy(sun.target.position).addScaledVector(u.uSun.value,14); } else { sun.target.position.set(0,7,0); sun.position.copy(sun.target.position).addScaledVector(u.uSun.value,60); }
      const reach=there?3.6:19, cam=sun.shadow.camera; if (cam.right!==reach) { Object.assign(cam,{ left:-reach,right:reach,top:reach,bottom:-reach,near:1,far:there?30:110 }); cam.updateProjectionMatrix(); sun.shadow.bias=there?-.0009:-.0018; sun.shadow.normalBias=there?.012:.05; }
      // Meeuwen kijken rond; in de lucht cirkelen ze traag.
      birds.forEach((b,j)=>{ const q=t*.23+j*1.7, e=Math.sin(q)+Math.sin(q*2.3+1)*.5; b.h.rotation.set(.05*Math.sin(t*.9+j),clamp(e*1.4,-1,1)*.75+(j===0?.35:0),0); b.g.position.y=[boat.TOP,.32,.54][j]; b.g.scale.y=b.g.scale.x*(1+.008*Math.sin(t*2.1+j)); }); flame.scale.y=.034*(1+.10*Math.sin(t*9)+.06*Math.sin(t*23)); light.intensity=.9*(1+.07*Math.sin(t*9));
      const C0=there&&on<.5?V(PORT.x,PORT.y,PORT.z):V(0,15,0), big=there&&on<.5?1:4.2; for (let j=0; j<9; j++) { const a=t*(.13+.05*rnd(j*3))*(j%2?1:-1)+j*2.1, sea1=!(there&&on<.5), r=sea1?4+3.4*rnd(j*5):1.6+1.2*rnd(j*5), far=sea1?0:-9-3*j; O.position.set(C0.x+Math.cos(a)*r*big*.8+(sea1?0:[-3.2,2.6,-5.6,5.4,-.6,8.6,-9.5,13,-14][j]),C0.y+(sea1?(2.1+2.4*rnd(j*9))*1.6:2.0+.34*j+.8*rnd(j*9))+.3*Math.sin(t*.7+j),C0.z+far+Math.sin(a)*r*big*.5); O.rotation.set(0,Math.atan2(-Math.sin(a)*.8,Math.cos(a)*.5)+(j%2?0:Math.PI),(j%2?-1:1)*.35,'YXZ'); O.scale.setScalar(there&&on<.5?1.25:1.7); O.updateMatrix(); flock.setMatrixAt(j,O.matrix); const beat=Math.sin(t*(5+rnd(j))+j*2), rest=smooth(-.2,.5,Math.sin(t*.5+j*1.9)); beats.array[j]=mix(beat,.15,rest*.8); } flock.instanceMatrix.needsUpdate=beats.needsUpdate=true; flock.visible=x<2.6||there;

      // Kader: eerst de kade, dan alle rijen, dan een vlucht omhoog.
      view.used=0; const J=Math.min(6,(Math.sqrt(8*10**x+1)-1)/2), pts=[], add=(X,Y,Z)=>pts.push(V(X,Y,Z)); const slim=smooth(1.05,.62,wide), A=clamp(33*wide,27,50);
      const W=(J-1)/2*A+13, Z=-(J-1)*40; add(-12.5,3,0); add(11,3,0); add(0,-3.2,3); add(0,23.5,0); add(-W,8,Z); add(W,8,Z);
      const h=track(FLY,Math.max(x,1.9),1,true), down=dip(h)+track(FLY,Math.max(x,1.9),2), tilt=mix(.050+.095*smooth(0,1.5,x),down,smooth(1.5,2.6,x)), fly=smooth(1.45,2.5,x), dist=h*2.4, E=V(0,h,mix(40,h*.2,smooth(3,5,x))), aim=E.clone().add(V(0,-Math.sin(down)*dist,-Math.cos(down)*dist)), span=dist*.300, ux=V(0,Math.cos(down),-Math.sin(down));
      if (fly>0) [[-.8,0],[.8,0],[0,-1],[0,1],[-.8,0],[.8,0]].forEach(([a,b],j)=>pts[j].lerp(aim.clone().addScaledVector(ux,b*span).add(V(a*span*Math.min(1,wide),0,0)),fly));
      const idle=item.signs?[[-1.15,.8,0],[3.0,.8,0],[.8,-.42,.7],[.8,1.86,-.5],[-1.15,.6,0],[3.0,.6,0]]:[[mix(-1.75,-.85,slim),.7,0],[mix(3.35,2.35,slim),.7,0],[.8,mix(-.34,-.62,slim),.9],[.8,mix(1.72,2.1,slim),-.6],[mix(-1.75,-.85,slim),.6,0],[mix(3.35,2.35,slim),.6,0]];
      pts.forEach((p,j)=>{ const a=V(...idle[j]).add(PORT); if (home) p.lerp(a,home*home*(3-2*home)); view.put(p.x,p.y,p.z); });
      view.turn=mix((-.13+.07*smooth(.5,1.4,x))*(1-.9*slim),.0,home)*(1-smooth(2,4,x)*on)+.012*Math.sin(t*.17); view.tilt=mix(tilt,.115,home)+.006*Math.sin(t*.23)*(1-smooth(4,6,x));
    }};
}
armada.pieces=stock.pieces;
