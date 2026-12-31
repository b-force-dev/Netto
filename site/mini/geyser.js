/* Een stomende vallei bij koude zonsopkomst: terrassen van kalk en algen, sparren, berijpt gras en besneeuwde bergen. In het midden een geiser.
   De zuil is precies zo hoog als de gok, van een zielig boertje dat één steen natmaakt tot een straal die de maan opzij duwt.
   Alles staat in meters met de bron op nul. De camera zoomt mee, dus de omgeving vertelt hoe hoog het is; pas ver voorbij de dampkring is de hoogte samengedrukt. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { join } from '../clay.js';
import { bake } from '../craft.js';
import { matte } from '../studio.js';
import { LAND } from '../land.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { noise } from './anatomy.js';
import { HEX, dome, grit, lens, ripples } from './optics.js';
import { facing, portions, shadowPart } from './portions.js';

const SUN=V(-.74,.25,.42).normalize(), EARTH=6.371e6, IDLE=11, SIZE=8;
const mix=(a,b,k)=>a+(b-a)*k, num=v=>v.toArray().map(k=>k.toFixed(4)).join(',');

/* ---------- terrassen ----------
   Elke rand is een krans van schelpvormige bekkens. De punten van het net liggen precies op de randen, dus die blijven scherp op elke afstand. */
const RIMS=15, GAP=.292, FIRST=.18, FOOT=-13.6;
const wave=(a,s)=>noise(Math.cos(a)*1.5+20,Math.sin(a)*1.5+20,s);
function rim(i,a) { // ln van de straal van rand i in richting a
  const k=[7,9,8,11,10,13,12,14,13,16,15,17,16,18,17,19][i], u=a+.34*Math.sin(a*2+i*1.7)+.2*Math.sin(a*3+i*2.9), scallop=Math.abs(Math.sin(u*k/2+i*1.3));
  return FIRST+i*GAP+.26*(wave(a,2)-.5)*smooth(0,5,i)+GAP*(.36*scallop**.7+.42*(wave(a,i*.9+7)-.5)-.18);
}
const level=(i,a)=>FOOT*((Math.exp(i*GAP)-1)/(Math.exp(RIMS*GAP)-1))**.92*(1+.34*(noise(Math.cos(a)*2.1+5,Math.sin(a)*2.1+5,i*1.3)-.5)*smooth(RIMS,RIMS-3,i));
// 0 op de rand, daarna de wand naar beneden en het vlakke bekken tot de volgende rand.
const STEPS=[0,.05,.10,.17,.23,.52,.84,.92,.97];
function terrace(i,k,a) {
  const f=STEPS[k], r=Math.exp(mix(rim(i,a),rim(i+1,a),f)), hi=level(i,a), lo=level(i+1,a), lip=.012*r;
  const y=k===0?hi+lip:k===1?hi+lip*.4:k===2?mix(lo,hi,.5):k===3?mix(lo,hi,.10):k===7?lo+lip*.35:k===8?lo+lip*.8:lo; return [Math.sin(a)*r,y,Math.cos(a)*r,i+f];
}
const field=(x,z)=>{ const r=Math.hypot(x,z), back=smooth(-.5,.35,-z/r), up=smooth(620,3300,r)*(.16+.84*back)*(1-.75*smooth(9e3,3e4,r)); let h=FOOT+7*(noise(x*.011,1,z*.011)-.5)*smooth(70,240,r)+38*(noise(x*.0021,3,z*.0021)-.36)*smooth(240,900,r);
  if (up>0) { let m=0, amp=.52, q=1/2300; for (let i=0; i<5; i++) { m+=amp*(1-Math.abs(2*noise(x*q+i*7.3,2+i,z*q+i*3.1)-1)); amp*=.5; q*=2.13; } h+=up*1650*Math.max(0,m-.28)**1.35; } return h-r*r/(2*EARTH); };
const stream=z=>70+46*Math.sin(z*.0115+.5)+22*Math.sin(z*.031)-z*.16;

const C=(...a)=>a.map(k=>new THREE.Color(k)), T1=new THREE.Color(), T2=new THREE.Color(), MEADOW=['#9ba67c','#dcd5ae'];
function* mounds() { // het binnenste net: bron, kraag en terrassen; fijner aan de voorkant
  const S=176, pos=[], step=[], idx=[], cast=[]; let rows=0; const row=(f,main=true)=>{ if (main) cast.push(rows); for (let j=0; j<S; j++) { const [x,y,z,s]=f(facing(j/S*tau,.30)); pos.push(x,y,z); step.push(s); } rows++; };
  for (const [r,y] of [[.01,-1.4],[.30,-1.2],[.50,-.62],[.62,-.18],[.70,.02],[.80,.115],[.90,.10],[1.02,.03]]) row(a=>{ const k=r*(1+.20*(wave(a,4)-.5)+.05*Math.sin(a*5)); return [Math.sin(a)*k,y+(y>0?.09*(noise(Math.cos(a)*5+9,Math.sin(a)*5+9,r*3)-.4):0),Math.cos(a)*k,-1]; });
  for (let i=0; i<RIMS; i++) { yield; for (let k=0; k<STEPS.length; k++) row(a=>terrace(i,k,a),[0,2,3,6,8].includes(k)); }
  for (const r of [1,1.12,1.35,1.7]) row(a=>{ const q=Math.exp(rim(RIMS,a))*r, x=Math.sin(a)*q, z=Math.cos(a)*q; return [x,mix(FOOT,field(x,z),smooth(1,1.7,r)),z,-2]; });
  const strip=(a,b)=>{ for (let j=0; j<S; j++) { const k=(j+1)%S; idx.push(a*S+j,b*S+j,a*S+k,a*S+k,b*S+j,b*S+k); } }; for (let i=0; i<rows-1; i++) strip(i,i+1); const main=idx.length; yield;
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aStep',new THREE.Float32BufferAttribute(step,1)); g.setAttribute('color',new THREE.Float32BufferAttribute(step.flatMap((s,i)=>s>-2?[1,1,1]:T1.set(MEADOW[0]).lerp(T2.set(MEADOW[1]),noise(pos[i*3]*.03,1,pos[i*3+2]*.03)).toArray()),3)); g.setIndex(idx); g.computeVertexNormals(); yield;
  // Voor de schaduw volstaan de randen en de bodems; die staan achteraan in dezelfde lijst.
  for (let i=0; i<cast.length-1; i++) strip(cast[i],cast[i+1]); g.setIndex(idx); g.userData={ main,cast:idx.length-main }; g.setDrawRange(0,main); return g;
}
const woods=(x,z)=>{ const r=Math.hypot(x,z); return smooth(.43,.56,noise(x*.0062+3,2,z*.0062)*.6+noise(x*.021,5,z*.021)*.4+.10*smooth(120,900,r)); };
function* valley() { // dal en bergen, tot waar de aardbol het overneemt; fijn in de verte, grof achter de kijker
  const S=236, R=80, pos=[], col=[], idx=[], P=C(...MEADOW,'#1f4a40','#46507a','#7f86ae','#f6f8ff');
  for (let i=0; i<=R; i++) for (let j=0; j<S; j++) { if (!j&&i%5===4) yield; const r=70*Math.exp(i/R*6.75), a=Math.PI+facing(j/S*tau,.42), x=Math.sin(a)*r, z=Math.cos(a)*r; pos.push(x,field(x,z)-(i?0:2.5),z); }
  for (let i=0; i<R; i++) for (let j=0; j<S; j++) { const p=i*S+j, q=i*S+(j+1)%S; idx.push(p,p+S,q,q,p+S,q+S); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const N=g.attributes.normal; yield;
  for (let i=0; i<N.count; i++) { if (i%2500===2499) yield; const x=pos[i*3], y=pos[i*3+1], z=pos[i*3+2], r=Math.hypot(x,z), h=y+r*r/(2*EARTH), up=N.getY(i), n=noise(x*.004,7,z*.004), rock=smooth(130,330,h+260*(n-.5)), snow=smooth(170,400,h+330*(n-.5))*smooth(.46,.70,up);
    T1.copy(P[0]).lerp(P[1],noise(x*.03,1,z*.03)).lerp(P[2],woods(x,z)*.92*smooth(80,200,r)).lerp(P[2],.86*smooth(420,1100,r+500*(n-.5))); T1.lerp(P[3],rock).lerp(P[4],rock*noise(x*.0031,h*.02,z*.0031)*.9).lerp(P[5],snow*(1-.6*smooth(1.4e4,3e4,r))); col.push(T1.r,T1.g,T1.b); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('aStep',new THREE.Float32BufferAttribute(new Float32Array(N.count).fill(-2),1)); return g;
}

/* ---------- lucht ---------- */
const AIR=`uniform vec3 uEye; uniform float uTime, uSpace; uniform sampler2D uGrit; ${HEX} const vec3 SUN=vec3(${num(SUN)});
  float warm(vec3 d){ return smoothstep(-1.,.35,dot(normalize(d.xz+1e-5),normalize(SUN.xz))); }
  vec3 haze(vec3 d){ return mix(hex(190.,204.,238.),hex(255.,222.,204.),warm(d)); }
  vec3 dawn(vec3 d,float e){ e=max(e,0.); float s=warm(d); vec3 c=haze(d);
    c=mix(c,mix(hex(240.,178.,200.),hex(255.,186.,154.),s),smoothstep(.0,.13,e)); c=mix(c,mix(hex(156.,170.,224.),hex(222.,176.,206.),s),smoothstep(.11,.30,e)); c=mix(c,hex(100.,150.,214.),smoothstep(.24,.54,e)); return mix(c,hex(40.,80.,152.),smoothstep(.40,1.05,e)); }
  // Hoeveel lucht er tussen zit: verte, en een lage nevel die in het dal hangt.
  float airy(vec3 m){ vec3 v=m-uEye; float t=length(v), low=exp(-max(m.y+12.,0.)/7.), n=texture2D(uGrit,m.xz*.0011+uTime*.0004).r; return clamp((1.-exp(-t/mix(8800.,5.2e4,smoothstep(250.,5000.,uEye.y))))*.90+low*(1.-exp(-max(t-40.,0.)/640.))*(.10+1.1*n)*.60,0.,.92)*(1.-uSpace); }\n`;
const GLOBE=`uniform sampler2D uWorld; uniform mat3 uSpot; const float R=${EARTH.toFixed(1)};
  vec3 country(vec2 p){ float a=texture2D(uGrit,p/26000.).r*.6+texture2D(uGrit,p/7300.+.3).g*.4, b=texture2D(uGrit,p/61000.+.6).r; vec3 c=mix(hex(58.,78.,74.),hex(150.,146.,122.),smoothstep(.42,.66,a)); return mix(c,hex(206.,208.,226.),smoothstep(.60,.74,b*.7+a*.3)*.8); }\n`;
const SKY=`${AIR}${GLOBE}
  vec3 heaven(vec3 d){ vec3 cam=uEye, P=vec3(cam.x/R,1.+cam.y/R,cam.z/R); float C=max(cam.y,.3)/R*(2.+cam.y/R)+dot(cam.xz/R,cam.xz/R), q=C/(1.+sqrt(1.+C)), h=q*R, dip=acos(1./(1.+q)), e=asin(clamp(dot(d,normalize(P)),-1.,1.))+dip, s=warm(d);
    vec3 c=dawn(d,e); vec2 w=vec2(atan(d.x,-d.z)*.8,e*2.6); float k=texture2D(uGrit,w*vec2(.42,1.2)+vec2(uTime*.0005,.1)).r*.62+texture2D(uGrit,w*vec2(1.4,3.6)+.4).g*.38;
    k=smoothstep(.50,.68,k)*smoothstep(.03,.12,e)*(1.-smoothstep(.40,.75,e)); c=mix(c,mix(hex(204.,164.,204.),hex(255.,206.,186.),s),k*.62);
    if (uSpace>0.) { vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*46., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), f=fract(b*91.7); float star=smoothstep(.10,0.,length(fract(g)-.3-.4*vec2(f,fract(f*37.)))/(.35+b*b*b))*step(.70,b)*(.75+.25*sin(uTime*1.1+b*60.));
      float B=dot(P,d), above=B>0.?(length(P)-1.)*R:max((sqrt(max(dot(P,P)-B*B,0.))-1.)*R,0.), thick=5.2e4+.034*min(h,2e7); vec3 rim=hex(110.,170.,255.)*exp(-above/thick*2.2)*1.05+hex(255.,190.,170.)*exp(-above/thick*7.)*.6;
      c=mix(c,hex(6.,10.,34.)+star*uSpace*uSpace*uSpace*vec3(.92,.95,1.)+rim,uSpace); }
    float B=dot(P,d), D=B*B-C;
    if (B<0.&&D>0.) { float t=C/(-B+sqrt(D)), far=t*R; vec3 N=normalize(P+d*t); vec2 p=cam.xz+d.xz*far; float away=length(p), globe=max(smoothstep(3e4,2.6e5,away*(N.y>0.?1.:9.)),smoothstep(5e4,3e5,h)); vec3 g=country(p);
      if (globe>0.) { vec3 E=uSpot*N; vec2 at=vec2(atan(E.y,E.x)/6.28318+.5,.5+asin(clamp(E.z,-1.,1.))/3.14159); float land=smoothstep(.35,.65,textureLod(uWorld,at,0.).r), n=texture2D(uGrit,E.xy*1.7+E.z*.9).r; vec3 dry=mix(hex(74.,112.,72.),hex(196.,172.,124.),smoothstep(.35,.62,n+.35*smoothstep(.5,.2,abs(E.z))-.2)); dry=mix(dry,hex(240.,244.,255.),smoothstep(.80,.88,abs(E.z)+.12*(n-.5)));
        g=mix(g,mix(mix(hex(22.,64.,138.),hex(30.,92.,166.),n),dry,land),globe); }
      float hang=smoothstep(5e3,3e4,h), close=smoothstep(4e5,6e4,h), cl=texture2D(uGrit,N.xz*1.35+N.y*.7+uTime*.0003).r*.6+texture2D(uGrit,N.xz*4.1-N.y).g*.4; cl=mix(cl,texture2D(uGrit,p/2.6e5+.2).r*.6+texture2D(uGrit,p/6.1e4).g*.4,close); g=mix(g,vec3(.93,.95,1.),smoothstep(.50,.66,cl)*hang*.92);
      float lit=dot(N,SUN); g*=mix(1.,.16+1.25*smoothstep(-.18,.75,lit),uSpace); float edge=1.-max(dot(N,-d),0.); g=mix(g,hex(140.,186.,255.),pow(edge,3.)*.72*uSpace*smoothstep(-.4,.2,lit));
      c=mix(mix(g,haze(d),(1.-exp(-far/mix(9000.,5e5,smoothstep(6e3,3e5,h))))*.985*(1.-uSpace)),g,uSpace); }
    return c; }\n`;
const world=()=>{ const W=1024, H=512, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.fillStyle='#000'; x.fillRect(0,0,W,H); x.fillStyle='#fff'; x.beginPath(); for (const ring of LAND.split('|')) { const v=ring.split(' ').map(Number); let a=0, b=0; for (let i=0; i<v.length; i+=2) { a+=v[i]; b+=v[i+1]; x[i?'lineTo':'moveTo']((a/4+180)/360*W,(90-b/4)/180*H); } x.closePath(); } x.fill(); const t=new THREE.CanvasTexture(c); t.wrapS=THREE.RepeatWrapping; t.generateMipmaps=false; t.minFilter=THREE.LinearFilter; return t; };

// Gewone materialen krijgen de verte en de nevel erbij. vM is de plek in meters.
function airborne(m,u,key,{ head='', color='', rough='', out='', vertHead='', vertBody='' }={}) {
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); Object.assign(s.uniforms,u); s.vertexShader=`uniform float uUnit; varying vec3 vM; ${vertHead}\n`+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vM=(modelMatrix*q).xyz/uUnit; } ${vertBody}`);
    s.fragmentShader=`varying vec3 vM; ${AIR} ${head}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n { ${color} }`).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+rough).replace('#include <opaque_fragment>',`${out}\n outgoingLight=mix(outgoingLight,haze(normalize(vM-uEye)),airy(vM));\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'geiser'+key; return m;
}
const EARTHY={ vertHead:'attribute float aStep; varying float vS;',vertBody:'vS=aStep;',
  head:`varying float vS; uniform float uWet, uFlow; uniform sampler2D uWave; float gPool, gWet;
    vec4 speck(vec2 p,float t){ float l=log2(max(t,1.)*.22), f=fract(l), z=exp2(-floor(l)); return mix(texture2D(uGrit,p*z*.9),texture2D(uGrit,p*z*.45),f); }\n`,
  color:`float r=length(vM.xz), away=length(vM-uEye); vec4 g=speck(vM.xz+vM.y*.7,away); vec2 dirn=vM.xz/max(r,.001); vec3 k=diffuseColor.rgb; gPool=0.;
    if (vS>-1.5) { float i=floor(vS), f=fract(vS); vec2 q=dirn*.23+(g.rg-.5)*.012; float streak=texture2D(uGrit,dirn*1.15+log(r+.4)*.03).r*.55+texture2D(uGrit,dirn*3.1+log(r+.4)*.05).g*.45, patchy=texture2D(uGrit,vM.xz*.021+.37).g;
      vec3 lime=mix(hex(214.,196.,178.),hex(250.,240.,226.),g.r), ochre=mix(hex(214.,142.,58.),hex(240.,184.,92.),g.g), rust=mix(hex(142.,62.,36.),hex(196.,96.,48.),g.r); float wall=vS<0.?0.:smoothstep(0.,.05,f)*smoothstep(.24,.14,f);
      float stain=smoothstep(.44,.66,streak*.62+patchy*.40+.12*wall+.05*(g.g-.5))*smoothstep(1.2,3.4,r); k=mix(lime,ochre,stain*.80); k=mix(k,rust,smoothstep(.55,.74,streak*.62+patchy*.42+.12*wall-.02*g.b)*smoothstep(1.6,4.5,r)*.80); k=mix(k,hex(168.,160.,120.),smoothstep(34.,62.,r+18.*(g.r-.5))*.7);
      k*=1.-.26*wall*(.4+g.b); k=mix(k,hex(255.,248.,236.),smoothstep(.05,.0,f)*step(0.,vS)*.7); k*=.90+.24*g.r;
      float cell=texture2D(uGrit,q+i*.371+.13).g*.6+texture2D(uGrit,q*2.3-i*.217).r*.4, on=smoothstep(.425,.45,cell)*step(0.,vS)*step(vS,${(RIMS-1.05).toFixed(2)}); float shore=smoothstep(.205,.225,f+(g.r-.5)*.03)*smoothstep(.885,.862,f+(g.g-.5)*.02); gPool=on*shore;
      float deep=smoothstep(.22,.42,f)*smoothstep(.86,.60,f)*smoothstep(.43,.52,cell); vec3 pool=mix(mix(hex(214.,190.,120.),hex(150.,226.,214.),smoothstep(.0,.35,deep)),mix(hex(44.,176.,186.),hex(16.,104.,146.),smoothstep(.55,1.,deep)),smoothstep(.2,.8,deep)); k=mix(k,pool,gPool);
      k=mix(k,k*vec3(1.25,.80,.5),on*(1.-shore)*smoothstep(.17,.215,f)*smoothstep(.93,.87,f)*.8);
      float run=uFlow*step(0.,vS)*smoothstep(.40,.62,texture2D(uGrit,dirn*2.7+vec2(log(r)*.5-uTime*.05,i*.31)).r)*(.35+.65*wall)*smoothstep(uWet*1.1,uWet*.5,r); k=mix(k,vec3(.86,.93,.97),run*.75);
    } else { vec4 w=speck(vec2(vM.x+vM.z*.6,vM.y*1.7),away*.7); float bush=smoothstep(.20,.06,k.r), high=smoothstep(40.,240.,vM.y); k*=mix(.70+.37*g.r+.25*g.g,.45+1.25*smoothstep(.30,.75,g.a*.55+w.a*.45)+.25*g.r,bush); k=mix(k,mix(hex(58.,68.,112.),hex(112.,116.,154.),w.g),smoothstep(.50,.62,w.r*.62+w.g*.38+.10*(w.a-.5))*high*.82*(1.-bush)); float rv=abs(vM.x-(70.+46.*sin(vM.z*.0115+.5)+22.*sin(vM.z*.031)-vM.z*.16))+3.*(g.r-.5), near=smoothstep(2600.,1500.,r); gPool=smoothstep(7.,5.4,rv)*near; k=mix(k,hex(150.,140.,124.),smoothstep(12.,7.,rv)*near*.8); k=mix(k,hex(70.,110.,140.),gPool); k=mix(k,vec3(.80,.82,.86),smoothstep(.50,.72,g.g)*.34*smoothstep(300.,60.,r)*(1.-gPool)); }
    gWet=smoothstep(uWet*1.08,uWet*.8,r+uWet*.35*(texture2D(uGrit,dirn*.6+.2).r-.5))*(1.-gPool); k*=1.-.34*gWet; diffuseColor.rgb=k;`,
  rough:'roughnessFactor=mix(.94,.30,max(gPool,gWet*.8));',
  out:`{ vec3 d=normalize(vM-uEye); float shine=max(gPool,gWet*.42); if (shine>.001) { float t=length(vM-uEye); vec2 w=(texture2D(uWave,vM.xz*.9/max(1.,t*.05)+uTime*.02).rg-.5); vec3 n=normalize(mix(normalize(inverseTransformDirection(normal,viewMatrix)),vec3(0.,1.,0.),gPool)+vec3(w.x,0.,w.y)*mix(.35,.10,gPool)), v=reflect(d,n); v.y=abs(v.y); float fres=mix(.05,1.,pow(1.-clamp(dot(n,-d),0.,1.),mix(3.,3.6,gPool))); outgoingLight=mix(outgoingLight,dawn(v,v.y),clamp(fres*1.1,0.,.85)*shine); } }` };

/* ---------- sparren, stenen en gebleekte stammen ---------- */
function pine(N,M) {
  const pos=[], col=[], K=C('#123430','#2f6a56','#d3e4ea'), put=(x,y,z,k,f)=>{ pos.push(x,y,z); T1.copy(K[0]).lerp(K[1],k).lerp(K[2],f); col.push(T1.r,T1.g,T1.b); };
  for (let t=0; t<N; t++) { const q=t/(N-1), y=.10+.84*q**.92, R=(.205*(1-q)**.80+.018)*(.88+.24*rnd(t*5)), tall=(1.45/N)*(1-.45*q); for (let j=0; j<M*2; j++) { const at=o=>{ const a=(j+o)/(M*2)*tau+t*1.7, tip=(j+o)%2===0, r=R*(tip?.84+.42*rnd(t*17+(j+o)%(M*2)):.46); return [Math.sin(a)*r,y-(tip?(.045+.03*rnd(j+t*7))*(1-q)+.010:-.014),Math.cos(a)*r,tip]; }, a=at(0), b=at(1); put(0,y+tall,0,.25,0); put(a[0],a[1],a[2],a[3]?1:.05,a[3]?.30:0); put(b[0],b[1],b[2],b[3]?1:.05,b[3]?.30:0); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); const n=g.attributes.normal; for (let i=0; i<n.count; i++) { const v=V(pos[i*3],0,pos[i*3+2]).normalize().multiplyScalar(.9).add(V(n.getX(i),n.getY(i)*.6+.35,n.getZ(i))).normalize(); n.setXYZ(i,v.x,v.y,v.z); }
  return join([[g],[new THREE.CylinderGeometry(.012,.02,.2,4,1,true).translate(0,.06,0),'#5a4438']]);
}
function boulder() {
  const g=new THREE.IcosahedronGeometry(1,4), p=g.attributes.position, v=V(); for (let i=0; i<p.count; i++) { v.fromBufferAttribute(p,i); const c=Math.max(Math.abs(v.x)*.9+Math.abs(v.y)*.35,Math.abs(v.y)*1.05+Math.abs(v.z)*.25,Math.abs(v.z)*.95+Math.abs(v.x)*.3), k=.86*(.45+.55/c)*(.80+.34*noise(v.x*1.5+4,v.y*1.5+4,v.z*1.5+4)+.09*noise(v.x*5,v.y*5+8,v.z*5)); p.setXYZ(i,v.x*k*1.15,v.y*k*.62,v.z*k*.85); } g.computeVertexNormals();
  // De punten staan los van elkaar; dezelfde plek krijgt één normaal, dan is de steen rond.
  const n=g.attributes.normal, name=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(a=>Math.round(a*2e3)).join(), sum=new Map(); for (let i=0; i<p.count; i++) { const k=name(i); sum.set(k,(sum.get(k)||V()).add(v.fromBufferAttribute(n,i))); } for (let i=0; i<p.count; i++) { const s=v.copy(sum.get(name(i))).normalize(); n.setXYZ(i,s.x,s.y,s.z); }
  return join([[g,'#ffffff']]);
}
const snag=seed=>bake((g,{ rod })=>{ const W='#d9d2cc', D='#a59a96', lean=.5*(rnd(seed)-.5); let p=[0,-.2,0]; for (let i=1; i<=6; i++) { const q=[lean*i*i*.10+.10*(rnd(seed+i)-.5),i*1.25,.12*(rnd(seed+i*3)-.5)]; rod(g,i<2?'#f3ebe2':i%2?W:D,p,q,.17*(1-i/7.2)+.015); p=q; if (i>1) for (let k=0; k<3; k++) { const a=rnd(seed+i*7+k*3)*tau, l=(1.25-.15*i)*(.5+.7*rnd(seed+i+k*11)), m=[q[0]+Math.sin(a)*l*.6,q[1]-.12-.25*rnd(k+i),q[2]+Math.cos(a)*l*.6], e=[m[0]+Math.sin(a+.5)*l*.5,m[1]+.10,m[2]+Math.cos(a+.5)*l*.5]; rod(g,W,q,m,.032); rod(g,D,m,e,.018); } } });
// Kraag van kalkbolletjes rond de bron.
const crust=()=>{ const L=[]; for (let i=0; i<620; i++) { const a=i*2.39996, q=rnd(i*3), r=(.70+.44*q)*(1+.20*(wave(a,4)-.5)+.05*Math.sin(a*5)), s=(.016+.040*rnd(i*7)**1.6)*(1.3-.5*q); L.push([new THREE.SphereGeometry(1,7,5).scale(s*1.2,s*.9,s*1.2).translate(Math.sin(a)*r,.112-s*.42-.26*Math.max(0,q-.28)-.30*Math.max(0,.10-q)+.05*(noise(Math.cos(a)*5+9,Math.sin(a)*5+9,r*3)-.4),Math.cos(a)*r),['#f3e9db','#efe4d2','#fbf5ec','#ead8bb'][Math.floor(4*rnd(i*11))]]); } return join(L); };

/* ---------- maan ---------- */
function* moon() {
  const g=new THREE.SphereGeometry(1,112,72), p=g.attributes.position, v=V(), col=[], pits=Array.from({ length:70 },(_,i)=>[V(rnd(i*3)-.5,rnd(i*5+1)-.5,rnd(i*7+2)-.5).normalize(),.05+.20*rnd(i*11)**4]);
  for (let i=0; i<p.count; i++) { if (i%1200===1199) yield; v.fromBufferAttribute(p,i); let h=.012*noise(v.x*9,v.y*9,v.z*9), k=.80+.20*noise(v.x*6+3,v.y*6,v.z*6); const sea=smooth(.50,.62,noise(v.x*1.7+8,v.y*1.7+3,v.z*1.7+1)*.7+.3*noise(v.x*5,v.y*5,v.z*5+4)); k*=1-.38*sea; for (const [c,r] of pits) { const d=v.distanceTo(c)/r; if (d<1.5) { h+=r*(d<1?-.16*(1-d*d):0)+r*.09*Math.exp(-(((d-1)/.17)**2)); k*=d<.85?.86:1+.22*Math.exp(-(((d-1.05)/.2)**2)); } } p.setXYZ(i,v.x*(1+h),v.y*(1+h),v.z*(1+h)); col.push(k,k*.975,k*.93); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.computeVertexNormals(); return g;
}

/* ---------- water en stoom ---------- */
let sheet;
function* vapour() { // links een dichte pluk water, midden losse druppels, rechts een zachte wolk
  if (sheet) return sheet; const n=128, W=n*3, d=new Uint8Array(W*n*4);
  for (let j=0; j<n; j++) for (let i=0; i<W; i++) { if (!i&&j%10===9) yield; const k=Math.floor(i/n), u=(i%n+.5)/n*2-1, v=(j+.5)/n*2-1, q=(j*W+i)*4; let a, l;
    if (k===2) { const w=noise(u*2.3+9,v*2.3+9,3)*.6+noise(u*5.6+3,v*5.6+5,1)*.27+noise(u*12,v*12,6)*.13; a=smooth(1,.10,Math.hypot(u,v)+(w-.5)*.85); l=.55+.55*noise(u*2.6+2,v*2.6+7,6)+.18*(noise(u*8,v*8,2)-.5); }
    else { const s=noise(u*5+30*k,v*2.6,3)*.45+noise(u*13+4,v*6,5+k)*.33+noise(u*30,v*15,8)*.22, e=1-Math.hypot(u*1.05,v)**2; a=k?smooth(.62,.80,s*.72+.28*noise(u*34+9,v*17,2)+.10*e)*smooth(0,.35,e)*1.2:smooth(.30,.72,s*.8+.62*e-.18)*smooth(0,.3,e); l=.62+.6*(s-.2); }
    d[q]=d[q+1]=d[q+2]=clamp(l)*255; d[q+3]=clamp(a)*255; }
  sheet=new THREE.DataTexture(d,W,n); sheet.magFilter=THREE.LinearFilter; sheet.minFilter=THREE.LinearMipmapLinearFilter; sheet.generateMipmaps=true; sheet.anisotropy=4; sheet.needsUpdate=true; return sheet;
}
function sprites(parent,u,count,body,frag,own={},at) {
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]);
  const a=new Float32Array(count*4), b=new Float32Array(count*4); for (let i=0; i<count; i++) { a.set([(i+.5*rnd(i))/count,rnd(i*3+1),rnd(i*5+2),rnd(i*7+3)],i*4); if (at) b.set(at(i),i*4); }
  g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,4)); if (at) g.setAttribute('aAt',new THREE.InstancedBufferAttribute(b,4)); g.instanceCount=count;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...u,uMap:{ value:sheet },...own },
    vertexShader:`attribute vec4 aSeed; ${at?'attribute vec4 aAt;':''} uniform float uTime, uUnit, uH, uPhase, uBurp, uSpace, uSmall; uniform vec2 uLean; varying vec2 vUv; varying vec3 vK, vM; varying float vA; const float TAU=6.28318;
      ${Object.keys(own).map(k=>`uniform float ${k};`).join(' ')}
      void bill(vec3 m,vec2 size,float turn){ vM=m; vec4 e=viewMatrix*modelMatrix*vec4(m,1.); float c=cos(turn), s=sin(turn); e.xy+=mat2(c,s,-s,c)*(position.xy*size)*uUnit; gl_Position=projectionMatrix*e; }
      void main(){ vUv=position.xy*.5+.5; ${body} }`,
    fragmentShader:`uniform sampler2D uMap; varying vec2 vUv; varying vec3 vK, vM; varying float vA; ${AIR} vec4 tile(float k){ return texture2D(uMap,vec2((clamp(vUv.x,.01,.99)+k)/3.,vUv.y)); }
      void main(){ ${frag}
        #include <colorspace_fragment>
      }` })); m.frustumCulled=false; parent.add(m); return m;
}
// Zijlicht van links: warm aan de zonkant, blauw in de schaduw. Boven de dampkring helder wit.
const LIGHT='float lit=smoothstep(-.95,.85,-vK.x*.95-(vUv.x-.5)*1.1+(vUv.y-.5)*.75+(t.r-.6)*.7); vec3 c=mix(hex(128.,152.,204.),hex(255.,242.,228.),lit); c=mix(c,mix(hex(70.,110.,190.),vec3(1.),lit),uSpace);';

const stock=portions({ grit,ripples,vapour,mounds,valley,pine:()=>pine(13,10),spar:()=>pine(6,6),sprig:()=>pine(4,4),boulder,snagA:()=>snag(3),snagB:()=>snag(17),snagC:()=>snag(29),crust,moon,world });
export function geyser(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const lat=44.46*Math.PI/180, lon=-110.83*Math.PI/180, spot=new THREE.Matrix3().set(-Math.sin(lon),Math.cos(lat)*Math.cos(lon),Math.sin(lat)*Math.cos(lon), Math.cos(lon),Math.cos(lat)*Math.sin(lon),Math.sin(lat)*Math.sin(lon), 0,Math.sin(lat),-Math.cos(lat));
  const u={ uEye:{ value:V() },uTime:{ value:0 },uSpace:{ value:0 },uGrit:{ value:grit() },uWave:{ value:ripples() },uUnit:{ value:1 },uWet:{ value:.6 },uFlow:{ value:0 },uH:{ value:1 },uPhase:{ value:0 },uBurp:{ value:0 },uSmall:{ value:0 },uFade:{ value:1 },uLean:{ value:new THREE.Vector2() },uWorld:{ value:null },uSpot:{ value:spot } };
  const shapes=stock(), snags=[shapes.snagA,shapes.snagB,shapes.snagC]; u.uWorld.value=shapes.world;
  dome(root,SKY,u);
  const hemi=new THREE.HemisphereLight('#b8d0ff','#9a94b4',1.95), sun=new THREE.DirectionalLight('#ffcba0',5.4); scene.add(hemi,sun,sun.target); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=3; sun.shadow.autoUpdate=false; Object.assign(sun.shadow.camera,{ left:-9,right:9,top:7,bottom:-6,near:1,far:60 });

  const land=group(root), soil=airborne(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.94 }),u,'grond',EARTHY);
  const outer=airborne(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.94,transparent:true }),u,'dal',{ ...EARTHY,out:EARTHY.out+' diffuseColor.a=(1.-smoothstep(1.4e4,5.6e4,length(vM.xz)))*uFade;',head:EARTHY.head+'uniform float uFade;' });
  const inner=mesh(land,shapes.mounds,soil), far=mesh(land,shapes.valley,outer); inner.castShadow=inner.receiveShadow=far.receiveShadow=true; far.renderOrder=-5; for (const m of [inner,far]) m.frustumCulled=false; shadowPart(inner,()=>[shapes.mounds.userData.main,shapes.mounds.userData.cast]);
  const stony=(key,wet)=>airborne(matte({ roughness:.88 }),{ ...u,uSoak:wet },key,{ head:'uniform float uSoak;',color:'vec4 g=texture2D(uGrit,vM.xz*1.9+vM.y*1.3); diffuseColor.rgb*=.62+.45*g.r+.2*g.a; diffuseColor.rgb*=1.-.64*uSoak;',rough:'roughnessFactor=mix(roughnessFactor,.16,uSoak);',out:'if (uSoak>.01) { vec3 d=normalize(vM-uEye), n=normalize(inverseTransformDirection(normal,viewMatrix)), v=reflect(d,n); outgoingLight=mix(outgoingLight,dawn(v,abs(v.y)),uSoak*(.10+.7*pow(1.-clamp(dot(n,-d),0.,1.),3.))); }' });
  const soak={ value:0 }, soaked={ value:0 }; const collar=mesh(land,shapes.crust,stony('steen',soaked));
  // De ene steen die altijd nat wordt, en een paar verderop.
  const [lx,ly,lz]=terrace(0,6,.62), lucky=mesh(land,shapes.boulder,stony('steen',soak),lx,ly+.03,lz); lucky.scale.setScalar(.20); lucky.rotation.y=.7; lucky.castShadow=lucky.receiveShadow=true; lucky.material.color.set('#b3a9a6');
  const rocks=kit.batch(land,shapes.boulder,stony('steen',soaked),13), list=Array.from({ length:13 },(_,i)=>{ const k=2+Math.floor(rnd(i*3+5)*12), a=(rnd(i*7+2)*2-1)*2.6, [x,y,z]=terrace(k,5,a), s=Math.exp(k*GAP)*(.05+.05*rnd(i*5)); return [x,y+s*.1,z,s,i*2.1]; }); rocks.update(13,(o,i)=>{ const [x,y,z,s,t]=list[i]; o.position.set(x,y,z); o.scale.setScalar(s); o.rotation.y=t; return ['#a79c98','#8f8790','#c2b4a4'][i%3]; }); rocks.mesh.castShadow=true;
  const wood=airborne(matte({ roughness:.85 }),u,'hout'); [[-15,-17,0,1.15],[-22,-6,1,.95],[17,-22,2,1.2],[24,-3,0,.9],[-30,14,2,1]].forEach(([x,z,k,s],i)=>{ const a=Math.atan2(x,z), r=Math.log(Math.hypot(x,z)); let j=0; while (j<RIMS-1&&rim(j+1,a)<r) j++; const m=mesh(land,snags[k],wood,x,level(j+1,a)-.1,z); m.scale.setScalar(s); m.rotation.y=i*1.9; m.castShadow=true; });
  const TREES=1700, spots=[]; for (let i=0; spots.length<TREES&&i<9000; i++) { const r=70*Math.exp(3.35*rnd(i*3+1)**.82), a=rnd(i*7+3)*tau, x=Math.sin(a)*r, z=Math.cos(a)*r; if (z>20&&Math.abs(x)<34+.62*z||Math.abs(x-stream(z))<13||rnd(i*11)>woods(x,z)*1.05+.10||field(x,z)>330) continue; spots.push([x,field(x,z)-.4,z,11+15*rnd(i*13)*(.6+.4*woods(x,z)),rnd(i*17)*tau,T1.setHSL(.30+.10*rnd(i*19),.18,.70+.28*rnd(i*23)).toArray()]); }
  /* Drie soorten sparren: hoe kleiner in beeld, hoe eenvoudiger. Wat achter de kijker of buiten beeld staat doet niet mee.
     In elke rij staan de bomen vooraan die in het schaduwvlak vallen. */
  const needle=airborne(matte({ roughness:.86 }),u,'spar'), woodland=[[shapes.pine,150],[shapes.spar,700],[shapes.sprig,TREES]].map(([g,most])=>{ const m=new THREE.InstancedMesh(g,needle,most); m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(most*3),3); m.count=0; m.dark=0; m.castShadow=true; m.frustumCulled=false; land.add(m); shadowPart(m,()=>m.dark); return m; }), stand=new THREE.Object3D(), planted=V(0,-1e9,0);
  const plant=(eye,unit)=>{ const tall=SIZE/unit; if (planted.distanceTo(eye)<.05*tall&&Math.abs(planted.unit/unit-1)<.05) return; planted.copy(eye); planted.unit=unit; const seen=[[],[],[]], box=11/unit; for (const q of spots) { const depth=eye.z-q[2]; if (depth<-q[3]||Math.abs(q[0]-eye.x)>.95*depth+q[3]*2) continue; const big=q[3]/Math.max(1,Math.hypot(depth,q[0]-eye.x,eye.y-q[1])); seen[big>.105?0:big>.034?1:2].push(q); }
    seen.forEach((list,k)=>{ const m=woodland[k], most=m.instanceMatrix.count, spill=list.length>most&&k<2; if (spill) { list.sort((a,b)=>Math.hypot(a[0]-eye.x,a[2]-eye.z)-Math.hypot(b[0]-eye.x,b[2]-eye.z)); seen[k+1].push(...list.splice(most)); } const inside=q=>Math.abs(q[0])<box&&Math.abs(q[2])<box*1.4; list.sort((a,b)=>inside(b)-inside(a)); m.count=list.length; m.dark=tall>900?0:Math.min(1000,list.filter(inside).length);
      list.forEach(([x,y,z,s,t,c],i)=>{ stand.position.set(x,y,z); stand.scale.setScalar(s); stand.rotation.y=t; stand.updateMatrix(); m.setMatrixAt(i,stand.matrix); m.instanceColor.setXYZ(i,...c); }); m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true; }); };

  /* ---------- het water zelf ---------- */
  mesh(land,new THREE.SphereGeometry(1,40,20,0,tau,0,Math.PI/2),new THREE.ShaderMaterial({ transparent:true,uniforms:u,
    vertexShader:'uniform float uTime, uUnit, uBurp, uFlow; varying vec3 vM, vN; void main(){ vec3 p=position; float a=.012*sin(p.x*9.+uTime*3.1)+.012*sin(p.z*8.-uTime*2.7)+.010*sin((p.x+p.z)*13.+uTime*4.3), h=.05+.42*uBurp; p.y=p.y*h+a*(1.+3.*uFlow); p.xz*=.66; vN=normalize(vec3(position.x*h*1.5+a*8.,.55,position.z*h*1.5-a*8.)); vec4 w=modelMatrix*vec4(p+vec3(0.,-.03,0.),1.); vM=w.xyz/uUnit; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec3 vM, vN; ${AIR} void main(){ vec3 d=normalize(vM-uEye), n=normalize(vN), v=reflect(d,n); float r=length(vM.xz)/.66, f=pow(1.-clamp(dot(n,-d),0.,1.),2.6); vec3 c=mix(hex(14.,96.,140.),hex(96.,214.,212.),smoothstep(.1,1.,r)); c=mix(c,dawn(v,abs(v.y)),clamp(.08+f,0.,.85)); c+=vec3(1.,.86,.7)*pow(max(dot(v,SUN),0.),90.)*1.4; gl_FragColor=vec4(c,.94);
      #include <colorspace_fragment>
    }` }));
  const spray=sprites(land,u,1150,`float A=mix(.20,1.,pow(aSeed.y,.44)), l=mix(fract(aSeed.x*7.+uPhase*(.9+.25*aSeed.z)),clamp((fract(uPhase+.32)-aSeed.x*.42)/.58,0.,1.),uSmall), a=aSeed.z*TAU, q=sqrt(aSeed.w), h=uH, fine=step(.62,fract(aSeed.w*31.)); A*=1.-.20*q*q-.12*(.5+.5*sin(uTime*1.7+aSeed.x*40.))*step(.4,1.-aSeed.y)-.12*(.5+.5*sin(a*3.+uTime*.6))*q;
      float wide=min(.24,.40/h)+.012, x=q*mix(1.,.62,uSmall)*(wide+(.060+.052*fine)*l+(.085+.10*fine)*l*l); vec3 m=vec3(sin(a)*x*h+(.055*l*l+.02*l)*h,A*h*4.*l*(1.-l),cos(a)*x*h); m.xz+=uLean*l;
      vec2 v=vec2((sin(a)*q*.10+.05)*h,A*4.*(1.-2.*l)*h); float s=(mix(.020,.062,l)*(.50+.80*aSeed.w)+.020/(1.+h*.2))*h*mix(1.,.62+.8*l,uSmall), reach=1.+2.3*clamp(abs(v.y)/(4.*h),0.,1.);
      vK=vec3((sin(a)*x)/(.03+.11*l)-.5*uSmall,fine,l); vA=step(aSeed.w*7.7-floor(aSeed.w*7.7),mix(1.,.16,uSmall))*smoothstep(0.,.008,l)*smoothstep(1.,mix(.74,.93,uSmall),l)*mix(.80,.50,fine)*mix(1.,.62,smoothstep(.45,.8,l)); bill(m,vec2(s,s*reach),atan(-v.x,abs(v.y)+.001)*sign(v.y));`,
    `vec4 t=tile(vK.y); ${LIGHT} float deep=smoothstep(.16,.0,vK.z)*(1.-uSpace); c=mix(c,hex(150.,204.,220.),deep*.45); gl_FragColor=vec4(mix(c,haze(normalize(vM-uEye)),airy(vM)*.6),t.a*vA);`);
  spray.renderOrder=6;
  // Losse glanzende druppels, voor de kleine boertjes waar je dichtbij staat.
  const drops=sprites(land,u,130,`float A=.35+.65*aSeed.y, l=mix(fract(aSeed.x*5.+uPhase*(.9+.2*aSeed.z)),clamp((fract(uPhase+.32)-aSeed.x*.42)/.58,0.,1.),uSmall), a=aSeed.z*TAU; vec3 m=vec3(sin(a)*.30*sqrt(aSeed.w)*l*uH,A*uH*4.*l*(1.-l),cos(a)*.30*sqrt(aSeed.w)*l*uH); m.xz+=uLean*l*(.8+.4*aSeed.w); float s=(.005+.012*aSeed.w*aSeed.w*aSeed.w)*(1.+.25*uH); vK=vec3(0.); vA=smoothstep(0.,.05,l)*smoothstep(1.,.95,l)*smoothstep(20.,4.,uH); float v=4.*A*(1.-2.*l); bill(m,vec2(s,s*(1.+.35*abs(v))),0.);`,
    `vec2 q=vUv*2.-1.; float r=length(q); if (r>1.) discard; vec3 c=mix(hex(84.,150.,190.),hex(226.,240.,252.),smoothstep(-.7,.7,-q.y*.8+q.x*.35)); c=mix(c,hex(255.,250.,242.),smoothstep(.50,.20,length(q-vec2(-.38,.38)))); gl_FragColor=vec4(c,vA*smoothstep(1.,.80,r)*.92);`); drops.renderOrder=7;
  // Stoom: waait met de ochtendwind naar rechts weg.
  const PUFF=`vec4 t=tile(2.); ${LIGHT} gl_FragColor=vec4(mix(c,haze(normalize(vM-uEye)),airy(vM)*.75),t.a*vA);`;
  const steam=sprites(land,u,96,`float l=fract(aSeed.x*3.+uTime*uPace*(.7+.6*aSeed.z)), h=uTall, b=aSeed.y; vec3 m=vec3((.05*(aSeed.w-.5)*2.+.10*b+.80*pow(l,1.25))*h,(uLow*.12+b*uLow+(.55-.30*uLow)*pow(l,.8))*h+.12,(aSeed.w*2.-1.)*(.05+.16*l)*h); vK=vec3((aSeed.z-.5)*.8,0.,l); vA=uThick*smoothstep(0.,.14,l)*pow(1.-l,1.25); bill(m,vec2(h*(.055+.30*l)*(.75+.5*aSeed.w)),aSeed.z*TAU+l*.7);`,PUFF,{ uTall:{ value:4 },uLow:{ value:0 },uThick:{ value:.4 },uPace:{ value:.08 } }); steam.renderOrder=5;
  const vents=[[-26,-30,5],[34,-46,8],[-70,-120,16],[120,-210,22],[-190,-260,26],[60,-330,30],[-12,-38,5]], wisps=sprites(land,u,vents.length*11,'float l=fract(aSeed.x*3.7+aSeed.y+uTime*.045), h=aAt.w; vec3 m=aAt.xyz+vec3((.1*(aSeed.z-.5)+.75*l*l)*h,(.05+1.5*l)*h,0.); vK=vec3((aSeed.z-.5),0.,l); vA=.34*smoothstep(0.,.12,l)*(1.-l); bill(m,vec2(h*(.10+.42*l)),aSeed.z*TAU+l*.5);',PUFF,{},i=>{ const [x,z,s]=vents[i%vents.length], r=Math.hypot(x,z); return [x,r<66?level(Math.round(Math.log(r)/GAP),Math.atan2(x,z)):field(x,z),z,s]; }); wisps.renderOrder=3;
  const clouds=sprites(land,u,150,'vec3 m=aAt.xyz; vK=vec3((aSeed.z-.5)*.9,0.,0.); vA=.9*uShow; bill(m,vec2(aAt.w*1.35,aAt.w*.72),0.);',PUFF,{ uShow:{ value:0 } },i=>{ const c=Math.floor(i/5), a=c*2.39996+.5, r=2600+26000*(c/30)**1.1, s=520+900*rnd(c*3)+r*.03, k=i%5-2; return [Math.sin(a)*r+k*s*.62,2500+500*rnd(c*7)+(2-Math.abs(k))*s*.22,Math.cos(a)*r+s*.4*(rnd(i)-.5),s*(1.05-.22*Math.abs(k))]; }); clouds.renderOrder=4;
  const bow=mesh(root,new THREE.RingGeometry(.80,1,96,1,0,Math.PI),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,depthTest:false,uniforms:{ show:{ value:0 } },vertexShader:'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 p; uniform float show; void main(){ float k=(length(p)-.8)/.2, w=(k-.2)/.6; vec3 c=clamp(abs(fract(vec3(.74)-w*.78+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.); c=mix(c,vec3(1.),.24); gl_FragColor=vec4(c,smoothstep(0.,.45,k)*smoothstep(1.,.62,k)*show*smoothstep(.04,.34,p.y)); }' })); bow.renderOrder=2;

  /* ---------- de maan, die in de weg hangt ---------- */
  const RM=1.75e6, HIT=1.02e7, lune=mesh(land,shapes.moon,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95,color:'#aaa7a2' })); lune.frustumCulled=false; lune.scale.setScalar(RM);
  const crash=sprites(land,u,260,`float l=fract(aSeed.x*9.+uTime*(.22+.16*aSeed.y)), a=mix(-2.6,1.25,aSeed.z); vec2 d=vec2(sin(a),-cos(a)*.75+.1); float r=(.12+1.5*l)*(.6+.6*aSeed.w); vec3 m=vec3(uX,uY,1.2e6)+vec3(d*r-vec2(0.,1.1*l*l),(aSeed.y-.5)*l)*1.7e6; vK=vec3(d.x*.8,step(.5,aSeed.w),l); vA=uSplash*smoothstep(0.,.05,l)*pow(1.-l,.8)*.8; bill(m,vec2((.10+.30*l)*(.6+.6*aSeed.w)*1.3e6),aSeed.y*TAU);`,`vec4 t=tile(vK.y); ${LIGHT} gl_FragColor=vec4(c,t.a*vA);`,{ uSplash:{ value:0 },uX:{ value:0 },uY:{ value:HIT } }); crash.renderOrder=7;

  const view=lens(scene,item,{ near:.35,far:4e5,room:.95,after:c=>{ u.uEye.value.copy(c.position).divideScalar(u.uUnit.value); } });
  const vis=n=>{ if (n<=3e5) return n; const k=(Math.log10(n)-5.4771)/3.103; return k<1?10**mix(5.4771,Math.log10(HIT),.5*smooth(0,1,k)+.5*k):HIT; };
  const s={ l:0,on:0,shove:0 }; let n=0, first=true, phase=0;
  return { width:4,height:4,dir:[0,.2,1],look:[0,.8,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=first?1:glide(dt,3.6), go=(key,to)=>{ s[key]+=(to-s[key])*k; if (Math.abs(to-s[key])<1e-4) s[key]=to; }; first=false;
      go('l',n?Math.log10(vis(n)):.4); go('on',n?1:0); go('shove',n>3.8e8?.35+.65*smooth(8.58,9,Math.log10(n)):0);
      const H=10**s.l, tall=mix(IDLE,H*1.10+13*(1-Math.exp(-H/11))+1.7,s.on), unit=u.uUnit.value=SIZE/tall, up=smooth(4.3,5.6,s.l)*s.on; land.scale.setScalar(unit); u.uSpace.value=up; u.uTime.value=t; sun.color.set('#ffcba0').lerp(T1.set('#fff6ec'),up);
      // Een klein boertje komt met horten en stoten, een grote zuil blijft staan.
      const small=smooth(5,1.6,H)*s.on, beat=((phase+.32)%1+1)%1, puls=1; phase+=dt/clamp(1.9*Math.sqrt(2*H/9.8),1.9,7.5); u.uSmall.value=small; u.uPhase.value=phase; u.uH.value=Math.max(.001,H*s.on); u.uBurp.value=mix(.30,.85*Math.max(0,Math.cos((beat-.02)*tau))**2,small)*s.on+.05*Math.sin(t*1.3); u.uLean.value.set(lx,lz).multiplyScalar(small*1.06);
      spray.visible=s.on>.02; drops.visible=spray.visible&&H<26; soak.value=s.on; soaked.value=smooth(3,14,H)*s.on; u.uWet.value=mix(.3,1.15+(H>1.5?H*.34:0),s.on); u.uFlow.value=smooth(5,60,H)*s.on;
      const S=steam.material.uniforms, big=smooth(2,30,H)*s.on; S.uTall.value=mix(mix(5.5,3.2,s.on),H*1.02,big); S.uLow.value=big*.72; S.uThick.value=mix(.34,.70,big)*(1-.45*smooth(600,4000,H))*(1-up); S.uPace.value=mix(.085,.05,big); steam.visible=up<.98; wisps.visible=H<2500; const cover=clouds.material.uniforms.uShow; cover.value=smooth(700,2400,H)*(1-smooth(6e3,2.4e4,H))*s.on; clouds.visible=cover.value>.01;
      u.uFade.value=1-smooth(4.15,4.8,s.l)*s.on; far.visible=inner.visible=u.uFade.value>.01; for (const m of woodland) m.visible=H<9000; if (H<9000) plant(u.uEye.value.y?u.uEye.value:V(0,tall*.6,tall*2.2),unit); collar.castShadow=tall<30; const arc=bow.material.uniforms.show; arc.value=.36*smooth(12,70,H)*(1-smooth(7e2,3e3,H))*s.on; bow.visible=arc.value>.01; bow.position.set(2.1,-1.0,-1.5); bow.scale.setScalar(5.6);
      lune.visible=crash.visible=H>1.2e6; if (lune.visible) { const w=s.shove; lune.position.set(mix(.15e6,2.35e6,w),HIT+RM*mix(1.05,.72,w)+mix(1.2e6,0,smooth(6.4,7,s.l)),-.3e6); lune.rotation.set(.3,-.6+.9*w,-.55*w); const c=crash.material.uniforms; c.uSplash.value=smooth(6.96,7.005,s.l); c.uX.value=mix(.15e6,.75e6,w); c.uY.value=HIT+.05e6; }
      // Kader: de zuil met wat lucht erboven en de grond eronder.
      const planet=smooth(6.1,6.95,s.l)*s.on; view.used=0; view.turn=0; view.tilt=mix(.115,mix(.20,.075,smooth(0,1.7,s.l))+.16*smooth(3,4.6,s.l)-.16*smooth(6.2,7,s.l),s.on)+.05*smooth(1.1,.7,view.wide)*(1-planet);
      const half=mix(3.9,mix(3.5,3.2,smooth(0,2,s.l)),s.on), top=mix(6.0,(H*1.05+.25)*unit,s.on), low=mix(-2.5,mix(-.6,-1,smooth(0,1.6,s.l)),s.on);
      view.put(-half,0,0); view.put(half,0,0); view.put(0,top+.1,0); view.put(0,low,1.2); if (planet>0) { const e=EARTH*unit; view.put(0,mix(low,-e*1.35,planet),0); for (const q of [-1,1]) view.put(q*e*.9*planet,-e,0); view.put(0,(HIT+RM*2)*unit*planet,0); view.put(4.4e6*unit*planet,HIT*unit,0); }
      sun.target.position.set(0,1,0); sun.position.copy(sun.target.position).addScaledVector(SUN,26); if (sun.last!==unit) { sun.last=unit; sun.shadow.needsUpdate=true; }
    }};
}
geyser.pieces=stock.pieces;
