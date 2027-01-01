/* Een kust in de orkaan: steiger, palmen en een strandhuis onder een draaiende wolkenmuur. De wind waait zo hard als de gok, altijd van links naar rechts.
   Bij 1 hangt de vlag slap, daarna zwaaien de palmen, vliegt het spul langs, en wie heel gek gokt blaast de zee en het hele strand uit beeld. Alles in meters. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { matte } from '../studio.js';
import { bake } from '../craft.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { noise } from './anatomy.js';
import { leaves } from './hawaii.js';
import { HEX, dome, grit, lens, ripples } from './optics.js';
import * as coast from './seaside.js';
import { portions } from './portions.js';

const mix=(a,b,k)=>a+(b-a)*k, SIZE=8, { TALL }=coast, frac=x=>x-Math.floor(x);
// Strand en zeebodem: d is hoe ver je het land op bent.
const inland=(x,z)=>z+4.2+.36*x, slope=d=>d>0?1.9*(1-Math.exp(-d*.075)):-7.5*(1-Math.exp(d*.022));
const bed=(x,z)=>slope(inland(x,z))+(noise(x*.35+5,1,z*.35)-.5)*.22+(noise(x*.09,4,z*.09)-.5)*.5*smooth(1,9,inland(x,z));
const BED='float inland(vec2 p){ return p.y+4.2+.36*p.x; } float bedAt(vec2 p){ float d=inland(p); return d>0.?1.9*(1.-exp(-d*.075)):-7.5*(1.-exp(d*.022)); }\n';

/* ---------- lucht ---------- */
const DAY=[ // log van de wind; kim, gloed, midden, boven, wolk donker, wolk licht, zonlicht, kracht, hemellicht, zicht, bewolking
  [0,'#e8b795','#ffd290','#7fa3b4','#31557a','#43586f','#d9c1b2','#ffd0a0',4.9,1.35,1500,.80],
  [1.5,'#dcb092','#ffcb86','#6f929f','#2b4b69','#3a4d61','#c4b2a8','#ffd2a6',4.5,1.35,1000,.90],
  [2.1,'#b9aa98','#ffc67c','#587a86','#223c52','#2c3d4e','#9aa2a4','#ffdcb6',3.7,1.40,420,1],
  [2.7,'#8f9f9b','#eed09a','#45646d','#182d3b','#1f2e3a','#81908f','#f4e8d0',2.9,1.45,190,1],
  [3.5,'#93978c','#f2cf92','#4b5f64','#1a2833','#24303a','#8a8f88','#ffe6c0',3.0,1.40,170,1],
  [4.7,'#c9a47c','#ffd796','#7a6a64','#2b2a3a','#3a3440','#b39a80','#ffdca8',3.9,1.35,420,.9],
  [6.3,'#ff9c70','#ffd08e','#6a4f86','#17153c','#3a2c56','#f08f80','#ffc48c',4.6,1.3,4000,.35],
  [9,'#30358c','#8c96f0','#14174e','#04050f','#1a1a52','#a9b8ff','#cfe0ff',4.0,1.3,9000,0]];
const AIR=`uniform vec3 uEye, uSun, uLow, uGlow, uMid, uHigh, uDark, uLit; uniform float uTime, uSpin, uRun, uFog, uCover, uForce, uWarp; uniform sampler2D uGrit; ${HEX}
  float toward(vec3 d){ return pow(max(dot(normalize(d.xz+1e-5),normalize(vec2(-.42,-.90)))*.5+.5,0.),7.); }
  vec3 haze(vec3 d){ return mix(uLow,uGlow,toward(d)*.55); }
  float thick(vec3 m){ return 1.-exp(-pow(length(m-uEye)/uFog,1.2)); }\n`;
const SKY=`${AIR} vec3 heaven(vec3 d){ float e=asin(clamp(d.y,-1.,1.)), h=max(e,0.), s=toward(d); vec3 c=mix(haze(d),uMid,smoothstep(.0,.26,h)); c=mix(c,uHigh,smoothstep(.20,.95,h)); c+=uGlow*exp(-pow(h/.10,2.))*s*.35;
    // Wolkenmuur: slierten die rond het oog aan de kim draaien.
    vec2 p=vec2(atan(d.x,-d.z)+.40,(e-.13)*1.75); float r=length(p)+.015, l=log(r), a=atan(p.y,p.x)/6.28318; vec2 q=vec2(a*2.+l*.62-uSpin,l*.42), w=vec2(a*5.+l*1.5-uSpin*1.6,l*1.0+.3), f=vec2(a*11.+l*3.1-uSpin*2.3,l*2.1);
    float n=textureLod(uGrit,q,1.).r*.54+textureLod(uGrit,w,1.).g*.30+textureLod(uGrit,f,1.).r*.16, m=textureLod(uGrit,q+vec2(.018,.030),1.).r*.54+textureLod(uGrit,w+vec2(.02,.035),1.).g*.30+textureLod(uGrit,f+vec2(.02,.035),1.).r*.16;
    float body=smoothstep(.36,.56,n), lit=clamp(.42+(n-m)*5.5+.35*(n-.5),0.,1.), up=smoothstep(.035,.12,h+(n-.5)*.10); vec3 k=mix(uDark,uLit,lit*(.35+.65*exp(-r*.9))); k=mix(k,uDark*.8,smoothstep(.45,1.2,h)*.7); k+=uGlow*(.55*exp(-r*3.2)+.20*s*exp(-h*5.))*(.35+.65*lit);
    c=mix(c,k,up*(.55+.45*body)*uCover); c=mix(c,uGlow*1.08,smoothstep(.20,.03,r+(n-.5)*.16)*.85*min(uCover*1.4,1.));
    if (uWarp>.01) { for (int i=0; i<3; i++) { float v=(d.y/length(d.yz))*(130.+70.*float(i))+float(i)*.37, id=floor(v)+float(i)*400., b=fract(sin(id*78.233)*43758.5), x=atan(d.x,-d.z)*(1.1+1.6*fract(b*5.3))-uRun*(.05+.12*b)+b*9.; float g=fract(x), t=smoothstep(.45+.4*fract(b*3.7),.97,g)*smoothstep(1.,.985,g)*smoothstep(.45,.0,abs(fract(v)-.5))*step(.42,fract(b*37.)); c+=mix(vec3(1.),mix(vec3(.50,.72,1.),vec3(1.,.74,.55),fract(b*11.)),.7)*t*uWarp*smoothstep(.0,.08,e)*(.35+.9*fract(b*19.)); } }
    return c; }\n`;
const AT=`#include <project_vertex>
  { vec4 q=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    q=instanceMatrix*q;
  #endif
  vM=(modelMatrix*q).xyz/uUnit; }`;
function airy(m,u,key,{ vert='', head='', move='', color='', normal='', out='' }={}) {
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); Object.assign(s.uniforms,u); s.vertexShader=`uniform float uUnit; varying vec3 vM;\n${vert}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${move}`).replace('#include <project_vertex>',AT);
    s.fragmentShader=`varying vec3 vM; ${AIR} ${head}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n { ${color} }`).replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n { ${normal} }`).replace('#include <opaque_fragment>',`${out}\n outgoingLight=mix(outgoingLight,haze(normalize(vM-uEye)),thick(vM));\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'kust'+key; return m;
}

/* ---------- zand en rots ---------- */
// Een net als een waaier voor de kijker: dichtbij smal en fijn, in de verte breed.
const rows=(n,from,far,p)=>Array.from({ length:n+1 },(_,i)=>from-far*(i/n)**p);
function* grid(n,zs,height) { const pos=[], idx=[], w=n+1; for (let j=0; j<zs.length; j++) { const z=zs[j], half=16+.95*Math.max(0,40-z); if (j%12===11) yield; for (let i=0; i<w; i++) { const q=i/n*2-1, x=half*Math.sign(q)*Math.abs(q)**1.5; pos.push(x,height?height(x,z):0,z); } } for (let j=0; j<zs.length-1; j++) for (let i=0; i<w-1; i++) { const p=j*w+i; idx.push(p,p+1,p+w,p+1,p+w+1,p+w); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }
const crag=(x,z)=>{ const a=Math.abs(noise(x*.13+3,1,z*.13)*2-1), b=Math.abs(noise(x*.42+7,2,z*.42)*2-1), step=noise(x*.06,7,z*.06)*7; return -3.0+1.1*(Math.floor(step)+smooth(.72,1,step%1))*.55-1.5*Math.exp(-a*9)-.55*Math.exp(-b*8)+.35*noise(x*.9,3,z*.9); };

/* ---------- zee ---------- : golven die van links aanrollen, met schuim langs de kruinen; de wind schuift het water weg vanaf uEdge */
const WAVES=`uniform float uSwell, uRoll, uEdge, uLevel; ${BED}
  float crest(float s){ return exp(sin(s)-1.)*1.25-.46; }
  float swell(vec2 p){ float deep=smoothstep(.3,-16.,inland(p)), k=mix(.15,1.,deep); vec2 w=p+vec2(2.2*sin(p.y*.11),1.8*sin(p.x*.09+1.)); float h=.52*crest(dot(w,vec2(.60,.80))*.24-uRoll*1.1)+.30*crest(dot(w,vec2(.93,.36))*.41-uRoll*1.7+1.3)+.17*crest(dot(w,vec2(.30,.95))*.78-uRoll*2.3+.7)+.09*crest(dot(w,vec2(.80,-.60))*1.5-uRoll*3.1);
    float gone=p.x-uEdge+1.2*sin(p.y*.35)+.6*sin(p.y*.9); return uLevel+h*uSwell*k+(6.5*exp(-pow((gone-6.)/4.6,2.))*step(-400.,uEdge)-9.*smoothstep(3.4,-.4,gone))*smoothstep(-190.,-50.,p.y); }\n`;
const SEA={ v:`uniform float uUnit; varying vec3 vM, vN; varying float vH; ${WAVES} void main(){ vec2 p=position.xz; float e=.35, h=swell(p); vN=normalize(vec3(h-swell(p+vec2(e,0.)),e,h-swell(p+vec2(0.,e)))); vH=h; vM=vec3(p.x,h,p.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(vM,1.); }`,
  f:`varying vec3 vM, vN; varying float vH; uniform sampler2D uRip; ${AIR} ${WAVES} void main(){ float gone=vM.x-uEdge+1.2*sin(vM.z*.35)+.6*sin(vM.z*.9); if (gone<0.) discard; vec3 d=normalize(vM-uEye); float t=length(vM-uEye), near=1./(1.+t*.03); vec2 p=vM.xz, go=vec2(uRoll*.55,uRoll*.22);
    vec4 a=texture2D(uRip,p*.115-go*.30), b=texture2D(uRip,p*vec2(.030,.055)-go*.10), c=texture2D(uRip,p*vec2(.022,.115)-vec2(uRun*.030,0.)); vec2 g=(a.rg-.5)*(.55+.5*uForce)*near+(b.rg-.5)*.55; vec3 n=normalize(vN+vec3(-g.x,0.,-g.y)*1.4); if (dot(n,d)>-.02) n=normalize(n-d*(dot(n,d)+.02));
    float fres=.03+.97*pow(1.-max(dot(n,-d),0.),4.2); vec3 r=reflect(d,n); r.y=abs(r.y); vec3 sky=mix(haze(r),mix(uMid,uDark,.45*uCover),smoothstep(.02,.40,r.y)); float depth=max(vM.y-bedAt(p),0.), high=clamp((vH-uLevel)/(uSwell+.15),0.,1.);
    vec3 body=mix(mix(vec3(.10,.42,.42),vec3(.012,.105,.15),smoothstep(.2,3.6,depth)),vec3(.03,.14,.16),uForce*.55); body*=.55+.6*dot(uMid,vec3(.33))*2.; body+=vec3(.05,.34,.30)*pow(high,2.2)*(.35+.65*toward(d))*smoothstep(.4,2.4,uSwell+depth*.3); vec3 o=mix(body,sky,fres*.88); o+=uGlow*pow(max(dot(r,uSun),0.),60.)*.8*(1.-.6*uForce); o+=uGlow*toward(d)*pow(max(1.-abs(r.y-.10)*5.,0.),2.)*.22;
    float shore=smoothstep(.55,.02,depth+(a.b-.5)*.35), swash=smoothstep(.62,.80,.5+.5*sin(depth*7.+uRoll*1.6+b.b*6.)+.25*(a.a-.4))*smoothstep(1.6,.1,depth); float cap=smoothstep(.62-.22*uForce,.95,high+(a.b-.5)*.55+(b.b-.5)*.35)*smoothstep(.35,1.4,uSwell)*(.35+.65*a.a), streak=smoothstep(.60-.12*uForce,.80,c.a*.6+c.b*.5)*uForce*.55, wall=smoothstep(4.5,.4,gone+2.*(a.b-.5));
    float foam=clamp(max(max(shore,swash*.8)*(.45+.75*a.a),max(cap,max(streak,wall))),0.,1.); vec3 white=mix(uLow,vec3(1.),.45)*(.62+.45*dot(n,uSun))*mix(1.,.82,uForce); o=mix(o,white,foam*.92); o=mix(o,haze(d),thick(vM)); gl_FragColor=vec4(o,max(smoothstep(.0,.16,depth)*(.55+.45*smoothstep(.1,1.2,depth)),foam*smoothstep(0.,.05,depth))*smoothstep(0.,.25+t*.03,gone)*(1.-smoothstep(-60.,-10.,uEdge)*smoothstep(130.,250.,t)));
      #include <colorspace_fragment>
    }` };

/* ---------- stuifwater, zand en regen ---------- */
let puffy; const cloudlet=()=>{ const n=96, d=new Uint8Array(n*n*4); for (let j=0; j<n; j++) for (let i=0; i<n; i++) { const u=(i+.5)/n*2-1, v=(j+.5)/n*2-1, w=noise(u*2.3+9,v*2.3+9,3)*.6+noise(u*5.6+3,v*5.6+5,1)*.27+noise(u*12,v*12,6)*.13, q=(j*n+i)*4; d[q]=255*clamp(.55+.55*noise(u*2.6+2,v*2.6+7,6)); d[q+3]=255*smooth(1,.05,Math.hypot(u,v)+(w-.5)*.9); } const t=new THREE.DataTexture(d,n,n); t.magFilter=THREE.LinearFilter; t.minFilter=THREE.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true; return t; };
function swarm(parent,u,count,own,body,paint) { // losse vlakjes, plaats en maat in de shader
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); const a=new Float32Array(count*4); for (let i=0; i<count; i++) a.set([(i+.5*rnd(i))/count,rnd(i*3+1),rnd(i*5+2),rnd(i*7+3)],i*4); g.setAttribute('aSeed',new THREE.InstancedBufferAttribute(a,4)); g.instanceCount=count;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...u,uMap:{ value:puffy??=cloudlet() },...own },
    vertexShader:`attribute vec4 aSeed; uniform float uTime, uRun, uUnit, uForce; ${Object.keys(own).map(k=>`uniform float ${k};`).join(' ')} varying vec2 vUv; varying vec3 vM; varying float vA; ${BED} void bill(vec3 m,vec2 size,vec2 along){ vM=m; vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), p=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); vec2 q=position.xy*size; vec3 w=m+r*(q.x*along.x-q.y*along.y)+p*(q.x*along.y+q.y*along.x); gl_Position=projectionMatrix*viewMatrix*vec4(w*uUnit,1.); } void main(){ vUv=position.xy*.5+.5; ${body} }`,
    fragmentShader:`uniform sampler2D uMap; varying vec2 vUv; varying vec3 vM; varying float vA; ${AIR} void main(){ vec4 t=texture2D(uMap,vUv); vec3 d=normalize(vM-uEye); vec3 c; float al; ${paint} gl_FragColor=vec4(c,al*vA);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; parent.add(m); return m;
}
const BEND=`uniform float uForce, uRun, uTime; const float TOP=${TALL.toFixed(2)};
  float lean(float f){ return .16+1.62*uForce+(.025+.075*uForce)*sin(uRun*1.35+f*3.1)+.035*uForce*sin(uRun*4.3+f*1.7); }
  vec3 bow(vec3 p,float b){ float s=clamp(p.y/TOP,0.,1.), f=b*s, R=TOP/b, c=cos(f), k=sin(f); vec3 o=vec3(p.x,p.y-s*TOP,p.z); return vec3(R*(1.-c)+o.x*c+o.y*k,R*k-o.x*k+o.y*c,o.z); }
  #ifdef USE_INSTANCING
    #define ROOT instanceMatrix[3].x
  #else
    #define ROOT 0.
  #endif\n`;
const FROND=`{ float f=ROOT, b=lean(f), L=length(transformed)+1e-4, k=smoothstep(0.,.92,uForce)*.95; vec3 w=transformed/L, to=normalize(vec3(1.,-.12+.30*w.y+.13*L*.4*sin(uRun*6.5+w.z*6.-L*1.6+f)*uForce,.42*w.z)); w=normalize(mix(w,to,k*smoothstep(.1,.9,L))); w.y+=.05*sin(uTime*1.3+w.x*4.+w.z*3.+f)*(1.-k); transformed=bow(vec3(0.,TOP,0.),b)+w*L; }`;

const gone=(x,a,b)=>smooth(a,b,x);
// Los spul: thuis, baan (hoogte, diepte), fase, periode, wanneer het opstijgt en wanneer het voorgoed weg is.
const LOOSE=[
  { name:'ball',home:[-4.7,.30,3.4],turn:[0,.4,0],lane:[2.3,5.4],phase:.70,time:3.4,up:[1.28,1.62],off:[3.6,4.0],spin:[.3,.2,-5] },
  { name:'chair',home:[3.15,0,2.55],turn:[0,-.45,0],lane:[4.9,4.4],phase:.36,time:4.3,up:[1.78,2.06],off:[3.9,4.3],spin:[1.1,.7,-2.4] },
  { name:'board',home:[-5.0,.75,.5],turn:[-1.35,.35,.1],lane:[6.9,3.7],phase:.19,time:3.8,up:[2.0,2.28],off:[4.0,4.4],spin:[.5,1.4,-1.7] },
  { name:'boat',home:[-2.35,.02,2.35],turn:[.10,.42,0],lane:[8.1,2.1],phase:.545,time:5.6,up:[2.12,2.42],off:[4.2,4.6],spin:[.35,.25,-.75],size:1.12 }];
const PALMS=[[-5.6,-1.2,1.05],[-3.5,-2.6,.86],[1.9,-4.2,.98],[10.6,-5.2,1.12],[12.6,.2,.92],[-8.6,1.6,.95]];

const stock=portions({ grit,ripples,cloudlet:()=>puffy??=cloudlet(),sand:()=>grid(110,rows(104,30,205,1.5),bed),rock:()=>grid(124,rows(104,30,205,1.5),crag),sea:()=>grid(122,rows(128,9,1500,2.9)),stem:coast.stem,crown:coast.crown,house:coast.house,tile:coast.tile,tiles:coast.tiles,pier:coast.pier,plank:coast.plank,boat:coast.boat,chair:coast.chair,board:coast.board,ball:coast.ball,crab:coast.crab,fish:coast.fish,whale:coast.whale });
export function hurricane(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o);
  const tone=()=>({ value:new THREE.Color() }), val=v=>({ value:v }), u={ uEye:val(V()),uSun:val(V(-.74,.50,.45).normalize()),uLow:tone(),uGlow:tone(),uMid:tone(),uHigh:tone(),uDark:tone(),uLit:tone(),uTime:val(0),uSpin:val(0),uRun:val(0),uRoll:val(0),uFog:val(900),uCover:val(1),uForce:val(0),uWarp:val(0),uUnit:val(1),uSwell:val(.2),uEdge:val(-500),uLevel:val(0),uStrip:val(-500),uGrit:val(grit()),uRip:val(ripples()) };
  const S=stock(); dome(root,SKY,u); const land=group(root), O=new THREE.Object3D(), NONE=new THREE.Matrix4().makeScale(0,0,0);
  const hemi=new THREE.HemisphereLight('#ffffff','#ffffff',1.4), sun=new THREE.DirectionalLight('#ffffff',4); scene.add(hemi,sun,sun.target); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.04; sun.shadow.radius=3; sun.shadow.autoUpdate=false; Object.assign(sun.shadow.camera,{ left:-10,right:10,top:8,bottom:-7,near:1,far:60 });

  /* ---------- bodem ---------- */
  const STRIP='uniform float uStrip; float bare(vec2 p){ return smoothstep(3.,-3.,p.x-uStrip+1.5*sin(p.y*.5)+.8*sin(p.y*1.3)); }\n';
  const sand=mesh(land,S.sand,airy(new THREE.MeshStandardMaterial({ roughness:.92 }),u,'zand',{ vert:STRIP,move:'transformed.y-=9.*bare(position.xz);',head:`uniform float uLevel, uUnit; ${BED} float gWet;`,
    color:`vec2 p=vM.xz; vec4 a=texture2D(uGrit,p*.31), b=texture2D(uGrit,p*vec2(.05,.09)), g=texture2D(uGrit,p*1.7), s=texture2D(uGrit,p*vec2(.035,.22)-vec2(uRun*.055,0.)); float y=vM.y-uLevel; gWet=smoothstep(.62,.10,y+(b.r-.5)*.5); vec3 c=mix(hex(214.,184.,142.),hex(243.,220.,180.),a.r*.6+b.r*.4); c*=.90+.18*g.a; c=mix(c,c*vec3(.56,.52,.50),gWet); c=mix(c,hex(150.,140.,112.),smoothstep(.0,-3.,y)*.55); float drift=smoothstep(.50,.74,s.r*.7+s.g*.4)*(1.-gWet)*smoothstep(.04,.5,uForce); c=mix(c,hex(255.,240.,208.),drift*.55); diffuseColor.rgb=c;`,
    normal:`vec2 p=vM.xz; float e=.05, r=texture2D(uGrit,p*vec2(.10,.42)).r; vec2 g=vec2(texture2D(uGrit,(p+vec2(e,0.))*vec2(.10,.42)).r-r,texture2D(uGrit,(p+vec2(0.,e))*vec2(.10,.42)).r-r)*2.4+vec2(texture2D(uGrit,p*1.4+vec2(.01,0.)).g-texture2D(uGrit,p*1.4).g,texture2D(uGrit,p*1.4+vec2(0.,.01)).g-texture2D(uGrit,p*1.4).g)*1.6; normal=normalize(normal-mat3(viewMatrix)*vec3(g.x,0.,g.y)*smoothstep(34.,8.,length(vM-uEye))*(1.-.7*gWet));`,
    out:`{ vec3 d=normalize(vM-uEye); float f=gWet*pow(1.+min(d.y,0.),3.)*smoothstep(-.3,.05,vM.y-uLevel); outgoingLight=mix(outgoingLight,mix(haze(d),uMid,.35),f*.75); }` })); sand.receiveShadow=true;
  const rock=mesh(land,S.rock,airy(new THREE.MeshStandardMaterial({ roughness:.85 }),u,'rots',{ color:'vec2 p=vM.xz+vM.y*.6; vec4 a=texture2D(uGrit,p*.12), b=texture2D(uGrit,p*.5), s=texture2D(uGrit,vM.xz*vec2(.03,.4)); vec3 c=mix(hex(58.,50.,60.),hex(134.,112.,104.),a.r*.6+b.r*.4); c=mix(c,hex(178.,146.,118.),smoothstep(.55,.75,s.r)*.5); c*=.65+.5*b.g+.3*smoothstep(-4.,0.,vM.y); diffuseColor.rgb=c;',normal:'vec2 p=vM.xz; float r=texture2D(uGrit,p*.33).r; vec2 g=vec2(texture2D(uGrit,p*.33+vec2(.012,0.)).r-r,texture2D(uGrit,p*.33+vec2(0.,.012)).r-r)*4.; normal=normalize(normal-mat3(viewMatrix)*vec3(g.x,0.,g.y)*smoothstep(60.,10.,length(vM-uEye)));' })); rock.receiveShadow=true; for (const m of [sand,rock]) m.frustumCulled=false;
  const sea=mesh(land,S.sea,new THREE.ShaderMaterial({ transparent:true,uniforms:u,vertexShader:SEA.v,fragmentShader:SEA.f })); sea.frustumCulled=false; sea.renderOrder=1;
  // Landtong in de verte, met palmen als kartelrand.
  const headland=mesh(land,(()=>{ const pos=[], idx=[], N=260; for (let i=0; i<=N; i++) { const q=i/N, x=mix(-10,420,q), tip=smooth(0,.22,q), top=tip*(15+20*noise(q*5,1,1)+9*noise(q*17,2,4))+tip*5*Math.max(0,noise(q*120,4,2)-.35); for (const [y,z] of [[-3,16],[top*.45,5],[top,-8]]) pos.push(x,y,-330+z-50*q); if (i<N) { const p=i*3; idx.push(p,p+3,p+1,p+1,p+3,p+4,p+1,p+4,p+2,p+2,p+4,p+5); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g; })(),airy(new THREE.MeshStandardMaterial({ color:'#3e6246',roughness:1,side:2 }),u,'verte',{ color:'vec4 a=texture2D(uGrit,vM.xy*.035); diffuseColor.rgb*=.55+.9*a.r; diffuseColor.rgb=mix(hex(206.,182.,142.),diffuseColor.rgb,smoothstep(.6,2.4,vM.y));' }));

  /* ---------- gebouwd ---------- */
  const skin=airy(matte({ roughness:.72 }),u,'spul'), both=airy(matte({ roughness:.75,side:2 }),u,'spul2'), cast=(m,receive=true)=>{ m.castShadow=true; m.receiveShadow=receive; return m; };
  const HX=6.7, HZ=-2.7, HT=-.34, home=group(land), body=group(home); cast(mesh(body,S.house,skin)); const roof=S.tiles, bits=cast(new THREE.InstancedMesh(S.tile,airy(new THREE.MeshStandardMaterial({ roughness:.62,side:2 }),u,'pan'),roof.length)); bits.frustumCulled=false; land.add(bits); { const c=new THREE.Color(); roof.forEach((_,i)=>bits.setColorAt(i,c.set(['#d9684a','#c9563c','#e27d58','#bf4d38'][Math.floor(4*rnd(i*7))]))); }
  const seat=[HX,bed(HX,HZ)-.05,HZ], jetty=group(land); cast(mesh(jetty,S.pier.frame,skin)); const PN=Math.floor(S.pier.len/.335), deck=cast(new THREE.InstancedMesh(S.plank,airy(new THREE.MeshStandardMaterial({ roughness:.85 }),u,'plank'),PN)); deck.frustumCulled=false; land.add(deck); { const c=new THREE.Color(); for (let i=0; i<PN; i++) deck.setColorAt(i,c.set(['#b3987a','#a1866a','#c0a688','#937a61'][Math.floor(4*rnd(i*5))])); }
  /* ---------- palmen ---------- */
  const swayed=(mat,move,key)=>airy(mat,u,key,{ vert:BEND,move }), shade=move=>{ const m=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking,side:2 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader=BEND+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+move); }; m.customProgramCacheKey=()=>'schaduw'+move.length; return m; }, TRUNK='transformed=bow(transformed,lean(ROOT));';
  const palms=[[S.stem,TRUNK,'stam',{ roughness:.9 }],[S.crown,FROND,'kroon',{ roughness:.62,side:2 }]].map(([g,move,key,o])=>{ const mat=swayed(new THREE.MeshStandardMaterial({ vertexColors:true,...o }),move,key), m=cast(new THREE.InstancedMesh(g,mat,PALMS.length),key==='stam'); m.customDepthMaterial=shade(move); m.frustumCulled=false; land.add(m); return m; });
  /* ---------- mast, vlag en krab ---------- */
  const MX=.55, MZ=.1, MY=bed(MX,MZ), PH=6.4, mast=group(land,MX,MY,MZ); cast(mesh(mast,bake((g,{ rod,ball,disc })=>{ rod(g,'#f4efe2',[0,-6,0],[0,PH,0],.055); ball(g,'#e2b04a',0,PH+.06,0,.10,.10,.10); disc(g,'#8f8a86',0,-.02,0,.26,.16,.26,20); }),skin));
  const cloth=new THREE.PlaneGeometry(1,1,34,14).translate(.5,-.5,0), FLAG=`uniform float uRag, uLift, uRun, uTime; varying vec2 vF; vec3 fly(vec2 q){ float s=q.x, a=mix(.10,1.52,uLift), W=2.05, H=1.32, f=1.-uLift; float wave=(.05+.20*uLift)*sin(s*(5.+4.*uLift)-uRun*(3.2+2.*uLift)+q.y*1.6)*s+.05*uLift*sin(s*17.-uRun*8.+q.y*5.)*s; float drop=s*W; return vec3(.05+drop*sin(a)+f*.10*sin(q.y*9.+s*4.)*s,q.y*H*mix(1.,.86+.14*uLift,s)-drop*cos(a)*(1.-.28*(-q.y))+.10*uLift*sin(s*6.-uRun*4.)*s,wave+f*(.16*sin(s*11.+q.y*2.)*smoothstep(0.,.3,s))); }`;
  const own={ ...u,uLift:val(0),uRag:val(0) }, paint=airy(new THREE.MeshStandardMaterial({ roughness:.8,side:2 }),own,'vlag',{ vert:FLAG,move:'vF=vec2(position.x,-position.y); transformed=fly(position.xy); { float e=.02; vec3 a=fly(position.xy+vec2(e,0.))-transformed, b=fly(position.xy+vec2(0.,e))-transformed; vec3 n=normalize(cross(a,b)); vNormal=normalize(normalMatrix*n); }',head:'varying vec2 vF; uniform float uRag;',color:'vec4 g=texture2D(uGrit,vF*vec2(.22,.8)), k=texture2D(uGrit,vF*vec2(3.,2.)); if (vF.x>1.02-uRag*(.35+1.1*abs(g.r-.25))) discard; vec2 q=abs(vF-.5); float box=smoothstep(.185,.175,q.x)*smoothstep(.215,.205,q.y); vec3 c=mix(hex(214.,44.,36.),hex(30.,28.,36.),box); diffuseColor.rgb=c*(.90+.16*k.r);',out:'outgoingLight+=diffuseColor.rgb*uGlow*.10;' });
  const flag=mesh(mast,cloth,paint,0,PH-.12,0); flag.castShadow=false; flag.frustumCulled=false; const crab=cast(mesh(land,S.crab,skin)); crab.scale.setScalar(1.25);
  const loose=LOOSE.map(o=>{ const m=cast(mesh(land,S[o.name],o.name==='boat'?both:skin)); m.scale.setScalar(o.size||1); return { ...o,m,home:[o.home[0],bed(o.home[0],o.home[2])+o.home[1],o.home[2]] }; });
  const whale=cast(mesh(land,S.whale,skin)), fishes=new THREE.InstancedMesh(S.fish,airy(matte({ roughness:.35 }),u,'vis'),46); fishes.frustumCulled=false; land.add(fishes); { const c=new THREE.Color(); for (let i=0; i<46; i++) fishes.setColorAt(i,c.set(['#8fb8d0','#f08a4a','#f2c14a','#c9d6de','#6fa7b8'][i%5])); }
  // Afgewaaid blad en hout.
  const LN=70, litter=new THREE.InstancedMesh(new THREE.PlaneGeometry(.55,.10,4,1),airy(new THREE.MeshStandardMaterial({ roughness:.8,side:2 }),u,'blad'),LN); litter.frustumCulled=false; land.add(litter); { const p=litter.geometry.attributes.position; for (let i=0; i<p.count; i++) p.setZ(i,.10*Math.cos(p.getX(i)*5)); litter.geometry.computeVertexNormals(); const c=new THREE.Color(); for (let i=0; i<LN; i++) litter.setColorAt(i,c.set(['#7ea546','#b79a5c','#5c8a42','#8c6b4a'][i%4])); }

  // Helmgras en schelpen op het zand.
  const TUFTS=Array.from({ length:30 },(_,i)=>{ const x=i<16?3.0+8*rnd(i*3):-9+17*rnd(i*3), z=i<16?3.4+3.6*rnd(i*5):4.6+3.2*rnd(i*5); return [x,bed(x,z)-.03,z,2.0+1.7*rnd(i*7),rnd(i*11)*tau]; }), grass=new THREE.InstancedMesh(leaves(Array.from({ length:26 },(_,i)=>({ turn:i*2.4,reach:.05+.17*rnd(i),rise:.17+.15*rnd(i*4),drop:.03+.07*rnd(i*6),wide:.0058,steps:4,color:['#c9c07e','#a9b26a','#d8cb92'][i%3],dark:'#6d7a48' }))),airy(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:2 }),u,'gras',{ color:'' }),TUFTS.length); cast(grass,false); grass.frustumCulled=false; land.add(grass);
  const shells=mesh(land,bake((g,{ ball,rod })=>{ for (let i=0; i<34; i++) { const x=-8.5+17*rnd(i*3+1), z=3.2+4.6*rnd(i*5+2), y=bed(x,z), r=.035+.05*rnd(i*7); if (i%9===0) { for (let k=0; k<5; k++) { const a=k/5*tau+i; rod(g,'#e0784a',[x,y+.03,z],[x+Math.sin(a)*.17,y+.015,z+Math.cos(a)*.17],.034); } continue; } const m=ball(g,['#f6e9dc','#e8bfa8','#d9cbbd','#a8968a'][i%4],x,y+r*.3,z,r*1.3,r*.6,r); m.rotation.y=i; } }),skin); shells.receiveShadow=true;
  const drops=swarm(land,u,1500,{ uMuch:val(0),uTilt:val(0),uFast:val(1) },`float z=mix(-9.,11.5,aSeed.z), W=30.; vec2 v=normalize(vec2(sin(uTilt),-cos(uTilt))); vec3 m=vec3(mod(aSeed.x*W*7.+uRun*uFast*(3.+aSeed.w)*v.x*4.+aSeed.w*9.,W)-W*.5,mod(aSeed.y*14.+(uRun*3.+uTime*2.5)*(3.+aSeed.w)*v.y,14.)-1.2,z); vA=step(aSeed.x,uMuch)*(.36+.40*aSeed.w)*smoothstep(-.4,.3,m.y-bedAt(m.xz)); float l=mix(.22,.62,uForce)*(.7+.6*aSeed.w); bill(m,vec2(l,.0085+.004*aSeed.w),v);`,'c=mix(haze(d),vec3(1.),.45); al=smoothstep(0.,.5,vUv.x)*smoothstep(1.,.8,vUv.x)*smoothstep(0.,.5,vUv.y)*smoothstep(1.,.5,vUv.y);'); drops.renderOrder=6;
  const spray=swarm(land,u,150,{ uBlow:val(0) },`float l=fract(aSeed.x*7.+uRun*(.10+.09*aSeed.y)), z=mix(-26.,3.,aSeed.z), out0=smoothstep(-3.,-9.,z+4.2); vec3 m=vec3(mix(-17.,19.,l)*(1.+max(-z,0.)*.045),0.,z); float g=max(bedAt(m.xz),0.); m.y=g+.15+(.5+2.8*aSeed.w*aSeed.w)*(.3+uForce)+.4*sin(l*9.+aSeed.y*6.); vA=uBlow*mix(.42,1.,smoothstep(-22.,-3.,z))*(.13+.22*aSeed.y)*smoothstep(0.,.12,l)*smoothstep(1.,.85,l); float s=(.6+1.3*aSeed.y)*(1.+max(-z,0.)*.05); bill(m,vec2(s*(1.4+3.2*uForce),s*.55),vec2(1.,.04));`,'c=mix(haze(d),vec3(1.),.30)*(.80+.25*t.r); al=t.a;'); spray.renderOrder=5;
  const streaks=swarm(land,u,110,{ uBlow:val(0) },'float l=fract(aSeed.x*5.+uRun*(.25+.2*aSeed.y)), z=mix(-16.,9.,aSeed.z); vec3 m=vec3(mix(-22.,24.,l),-2.5+15.*aSeed.w,z); vA=uBlow*(.12+.3*aSeed.y); bill(m,vec2(1.5+4.*aSeed.y,.018+.03*aSeed.w),vec2(1.,.02));','c=mix(haze(d),vec3(1.),.4); al=smoothstep(0.,.7,vUv.x)*smoothstep(1.,.92,vUv.x)*smoothstep(0.,.5,vUv.y)*smoothstep(1.,.5,vUv.y);'); streaks.renderOrder=6;

  const view=lens(scene,item,{ near:.3,far:6000,room:.97,after:c=>{ u.uEye.value.copy(c.position).divideScalar(u.uUnit.value); } });
  // In een smalle strook dichterbij: vlag, krab en de voorkant van het huis.
  let tallNow=14; const fitted=scene.onBeforeRender; scene.onBeforeRender=(r,q,c)=>{ const v=c.view?.enabled&&c.view; let wide=c.aspect; if (v) { const px=v.fullWidth/2-v.offsetX, py=v.fullHeight/2-v.offsetY; wide=Math.min(px,v.fullWidth-px)/Math.max(1,Math.min(py,v.fullHeight-py)); } const k=smooth(.95,.45,wide), H=tallNow, unit=u.uUnit.value, L=(X,Y,Z)=>view.put(X*unit,Y*unit,Z*unit); view.used=0; L(-.55*H+1.5+3.4*k,1,0); L(.55*H+1.5-2.6*k,1,0); L(.6,.70*H,0); L(.6,-.105*H,3.2); fitted(r,q,c); };
  const c2=new THREE.Color(), tones=[[1,u.uLow],[2,u.uGlow],[3,u.uMid],[4,u.uHigh],[5,u.uDark],[6,u.uLit]]; let n=0, first=true, last='', beat=0, run=0; const s={ x:1.08,on:0 };
  return { width:4,height:4,dir:[0,.1,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=first?1:glide(dt,2.8), go=(key,to)=>{ s[key]+=(to-s[key])*k; if (Math.abs(to-s[key])<5e-4) s[key]=to; }; first=false; go('x',n?Math.log10(n):1.08); go('on',n?1:0); const x=s.x, v=10**x, force=v*v/(v*v+400*400), look=mix(0,x,smooth(0,1,s.on)); // zonder gok: een briesje bij zonsondergang
      let i=1; while (i<DAY.length-1&&DAY[i][0]<look) i++; const P=DAY[i-1], Q=DAY[i], q=smooth(P[0],Q[0],look), at=j=>mix(P[j],Q[j],q); for (const [j,c] of tones) c.value.set(P[j]).lerp(c2.set(Q[j]),q);
      const pace=.35+2.1*force+.5*smooth(3,6,x); run+=dt*pace; u.uTime.value=t; u.uRun.value=run; u.uSpin.value+=dt*(.0025+.018*force+.03*smooth(3,6,x)); u.uRoll.value+=dt*(.75+1.1*force); u.uForce.value=force; u.uFog.value=at(10); u.uCover.value=at(11); u.uWarp.value=smooth(6.4,8.6,x);
      u.uSwell.value=.28+.25*smooth(0,1.6,x)+3.3*force; u.uLevel.value=.62*force; u.uEdge.value=x<3.3?-500:mix(-62,95,smooth(3.35,5.3,x)**1.0); u.uStrip.value=x<4.4?-500:mix(-60,110,smooth(4.5,6.5,x)); sea.visible=x<5.28; sand.visible=x<6.48; rock.visible=x>3.2; headland.position.x=1500*smooth(4.6,5.8,x); headland.visible=x<5.75;
      const tall=mix(14.2,16.2,smooth(3.2,5.5,x)), unit=u.uUnit.value=SIZE/tall; land.scale.setScalar(unit);
      sun.color.set(P[7]).lerp(c2.set(Q[7]),q); sun.intensity=.80*at(8); hemi.color.copy(u.uMid.value).lerp(c2.set('#ffffff'),.40); hemi.groundColor.copy(u.uLow.value).lerp(c2.set('#c9a678'),.5); hemi.intensity=at(9)*1.15;
      // Vlag en krab.
      own.uLift.value=v/(v+20); own.uRag.value=.80*smooth(2.9,5.2,x); const hold=smooth(1.72,2.16,x), jig=Math.sin(run*5.1)*force; crab.position.set(mix(MX+1.25,MX+.70,hold),mix(bed(MX+1.25,MZ+1.3)-.01,MY+1.05+.05*jig,hold),mix(MZ+1.3,MZ,hold)); crab.rotation.set(mix(0,.55+.25*jig,hold),mix(1.95,0,hold),mix(0,.10*jig,hold)); mast.rotation.z=-.10*force-.06*smooth(3,5,x)+.006*Math.sin(run*6)*force;
      // Los spul gaat de lucht in en komt telkens van links weer langs.
      const fly=(phase,time,wide=17,hang=0)=>{ const q=frac(phase+run/(time*1.7))*2-1; return 1+(wide+1)*(q*(1-hang)+hang*q*q*q); }; // hang: blijft langer in beeld
      for (const o of loose) { const f=gone(x,...o.up), off=gone(x,...o.off), X=fly(o.phase,o.time,17,.5); o.m.position.set(mix(o.home[0],X,f)+70*off,mix(o.home[1],o.lane[0]+.7*Math.sin(X*.33+o.phase*9),f)+.5*Math.sin(Math.PI*f),mix(o.home[2],o.lane[1],f)); o.m.rotation.set(o.turn[0]+f*(o.phase*5+run*o.spin[0]),o.turn[1]+f*(run*o.spin[1]+.5),o.turn[2]+f*(run*o.spin[2]-.35)); o.m.visible=off<1; }
      // Dakpannen laten los van linksboven af, een voor een; één op de zes blijft rondvliegen.
      const up=gone(x,3.02,3.42), away=gone(x,4.35,4.75), hx=mix(seat[0],fly(.93,7.5,24,.6),up)+80*away; home.position.set(hx,mix(seat[1],5.4+Math.sin(run*.7),up)+3.2*Math.sin(Math.PI*up),mix(HZ,-5.6,up)); home.rotation.set(up*(.25+run*.21),HT+up*.5*run*.3,-up*(.45+run*.33)); home.visible=away<1; home.updateMatrix(); const M=new THREE.Matrix4();
      roof.forEach(([X,Y,Z,a],j)=>{ const e=1.98+1.02*clamp(.62*(X/7+.5)+.38*rnd(j*3)), f=gone(x,e-.03,e+.09), ring=j%6===0; if (f>=1&&(!ring||x>4.3)) return bits.setMatrixAt(j,NONE); O.position.set(X,Y,Z); O.rotation.set(a,0,0); O.scale.setScalar(1); O.updateMatrix(); if (f<=0) return bits.setMatrixAt(j,M.multiplyMatrices(home.matrix,O.matrix)); O.position.applyMatrix4(home.matrix); const W=ring?fly(rnd(j*7),2.2+1.4*rnd(j*5)):26; O.position.set(mix(O.position.x,W,f),mix(O.position.y,.9+7.6*rnd(j*11),f)+1.2*Math.sin(Math.PI*f),mix(O.position.z,3.4+2.9*rnd(j*13),f)); O.rotation.set(a+f*(run*3+j),HT*(1-f)+f*(run*2.1+j),f*(-run*4+j)); O.updateMatrix(); bits.setMatrixAt(j,O.matrix); }); bits.instanceMatrix.needsUpdate=true;
      // Steiger: planken gaan vanaf het eind, het geraamte volgt met de zee.
      const lost=gone(x,3.45,3.95), turn=S.pier.turn; jetty.position.set(60*lost,5*Math.sin(Math.PI*lost*.7),0); jetty.rotation.z=-.25*lost; jetty.visible=lost<1; for (let j=0; j<PN; j++) { const b=(j+.5)/PN, e=2.80+.62*(1-b)+.10*rnd(j*3), f=gone(x,e-.03,e+.12), ring=j%9===0; if (f>=1&&(!ring||x>4.3)) { deck.setMatrixAt(j,NONE); continue; } const X=mix(coast.PIER.from[0],coast.PIER.to[0],b), Z=mix(coast.PIER.from[1],coast.PIER.to[1],b); O.position.set(mix(X,ring?fly(rnd(j*5),3.1):30,f),mix(coast.PIER.deck+.012*(j%3),1.5+6*rnd(j*7),f),mix(Z,ring?3.4+2.6*rnd(j*9):Z,f)); O.rotation.set(f*(run*2+j),turn+f*run,-f*(run*3+j)); O.scale.setScalar(1); O.updateMatrix(); deck.setMatrixAt(j,O.matrix); } deck.instanceMatrix.needsUpdate=true;
      // Palmen: ontworteld ver boven orkaankracht.
      PALMS.forEach(([X,Z,size],j)=>{ const f=gone(x,2.95+.09*j,3.28+.10*j); O.position.set(X+46*f*f,bed(X,Z)-.12+6*Math.sin(Math.PI*Math.min(1,f*.8))*f,Z); O.rotation.set(0,0,-1.3*f); O.scale.setScalar(f>=1?1e-4:size); O.updateMatrix(); for (const m of palms) m.setMatrixAt(j,O.matrix); }); for (const m of palms) m.instanceMatrix.needsUpdate=true;
      { const f=gone(x,3.7,4.3); shells.visible=x<4.3; shells.scale.setScalar(1); shells.position.y=-.4*f; grass.visible=f<1; TUFTS.forEach(([X,Y,Z,size,a],j)=>{ O.position.set(X+30*f*f,Y+3*f,Z); O.rotation.set(0,0,-(.06+1.05*force+(.03+.10*force)*Math.sin(run*4+j*2))); O.scale.setScalar(size); O.updateMatrix(); grass.setMatrixAt(j,O.matrix.multiply(M.makeRotationY(a))); }); grass.instanceMatrix.needsUpdate=true; }
      { const show=smooth(1.25,2.7,x)*(1-smooth(4.2,4.8,x)); for (let j=0; j<LN; j++) { const b=clamp((show*1.1-j/LN)*12); if (b<=0) { litter.setMatrixAt(j,NONE); continue; } O.position.set(fly(rnd(j*3+1),1.9+1.6*rnd(j*5)),bed(0,2)+.25+(.5+7.5*force)*rnd(j*7)**1.3+.35*Math.sin(run*2+j),3.3+3.4*rnd(j*9)); O.rotation.set(run*2.2+j,run*1.4+j*2,run*3.1+j*3); O.scale.setScalar(b*(.6+.8*rnd(j*13))); O.updateMatrix(); litter.setMatrixAt(j,O.matrix); } litter.instanceMatrix.needsUpdate=true; litter.visible=show>0; }
      { const w=gone(x,4.42,4.85), off=gone(x,5.5,6.0); whale.visible=w>0&&off<1; whale.position.set(2.2+3.4*Math.sin(run*.13)-40*(1-w)+60*off,6.6+.8*Math.sin(run*.8),-2.4); whale.rotation.set(.35+.2*Math.sin(run*.6),.30,-.16+.12*Math.sin(run)); fishes.visible=x>3.45&&off<1; if (fishes.visible) { for (let j=0; j<46; j++) { const b=clamp((smooth(3.45,4.2,x)*1.1-j/46)*9); O.position.set(fly(rnd(j*3+2),2.6+1.8*rnd(j*5))+60*off,2.1+7.0*rnd(j*7)+.3*Math.sin(run*2+j),1.3+4.4*rnd(j*9)); O.rotation.set(run*1.8+j,.4*Math.sin(j),-.3+1.1*Math.sin(run*1.6+j)); O.scale.setScalar(Math.max(1e-4,b*(.8+1.1*rnd(j*11)))); O.updateMatrix(); fishes.setMatrixAt(j,O.matrix); } fishes.instanceMatrix.needsUpdate=true; } }
      const calm=1-smooth(4.0,5.0,x); drops.material.uniforms.uMuch.value=smooth(1.35,2.75,x)*calm; drops.material.uniforms.uTilt.value=1.50*v/(v+55); drops.material.uniforms.uFast.value=1+1.2*force; drops.visible=calm>0&&x>1.35; spray.material.uniforms.uBlow.value=(.05+.95*force)*smooth(1.2,2.6,x)*(1-.85*smooth(4.8,6,x)); streaks.material.uniforms.uBlow.value=.9*smooth(2.3,4.2,x)*(1-.5*smooth(6,8,x)); streaks.visible=x>2.3;
      // Kader.
      tallNow=tall; view.turn=.0; view.tilt=mix(.085,.10,force);
      sun.position.copy(u.uSun.value).multiplyScalar(26); const key=[Math.round(unit*400),Math.round(x*200)].join(); if (key!==last||(dt&&++beat%2===0)) { last=key; sun.shadow.needsUpdate=true; }
    }};
}
hurricane.pieces=stock.pieces;
