/* Rome in de oudheid, laat in de middag: lucht, plein, huizen met pannendaken, parasoldennen en wandelaars. Eén eenheid is ruim zes meter.
   Het bouwwerk is een ovaal (uOval, uAxis). Wat daarbinnen komt te staan, zakt in de grond: zo staat er nooit iets door elkaar. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { HEX, grit, shadows } from './optics.js';
import { smooth } from './diorama.js';
import { tau } from './kit.js';

export const SUN=V(-.78,.33,.50).normalize();
export const shared=()=>({ uTime:{ value:0 },uGrit:{ value:grit() },uHaze:{ value:260 },uNear:{ value:30 },uOval:{ value:new THREE.Vector4(0,-10,12,10) },uAxis:{ value:new THREE.Vector2(1,0) },uSpace:{ value:0 },uLamp:{ value:1 },uLit:{ value:0 } });
const F=v=>v.toFixed(4);
export const AIR=`uniform float uTime, uHaze, uNear, uSpace; uniform sampler2D uGrit; ${HEX}
  const vec3 SUN=vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)});
  float sunward(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),normalize(SUN.xz))*.5+.5,0.,1.),2.2); }
  vec3 dusk(vec3 d){ float h=max(d.y,0.), s=sunward(d); vec3 c=mix(hex(226.,164.,150.),hex(255.,212.,140.),s); c=mix(c,mix(hex(186.,142.,172.),hex(255.,188.,124.),s),smoothstep(.01,.12,h));
    c=mix(c,mix(hex(112.,120.,184.),hex(178.,156.,176.),s),smoothstep(.08,.30,h)); c=mix(c,hex(52.,84.,160.),smoothstep(.24,.62,h)); return mix(c,hex(24.,50.,122.),smoothstep(.5,1.,h)); }
  vec3 haze(vec3 c, vec3 p){ vec3 d=p-cameraPosition; float t=length(d); d/=t; float fog=(1.-exp(-max(0.,t-uNear)/uHaze))*(1.-uSpace); return mix(c,dusk(vec3(d.x,max(d.y,.012),d.z))*mix(.86,1.,fog),fog); }\n`;
const OVAL=`uniform vec4 uOval; uniform vec2 uAxis;
  float off(vec2 p){ vec2 q=p-uOval.xy; q=vec2(dot(q,uAxis),dot(q,vec2(-uAxis.y,uAxis.x))); vec2 r=uOval.zw; float a=length(q/r), b=length(q/(r*r)); return b<1e-5?-min(r.x,r.y):a*(a-1.)/b; }\n`;

/* ---------- lucht ---------- : wolkenbanken die links goud vangen, en blauwe heuvels */
export const SKY=`${AIR}
  float puff(vec2 q){ return texture2D(uGrit,q).r*.56+texture2D(uGrit,q*vec2(2.3,2.6)+.3).g*.28+texture2D(uGrit,q*5.1+.6).r*.16; }
  vec3 heaven(vec3 d){
    if (uSpace>.5) { vec3 sp=d*34., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), star=smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.25+.6*b*b*b))*step(.45,b); float o=acos(clamp(dot(d,SUN),-1.,1.)); return hex(9.,8.,28.)+hex(70.,40.,86.)*.35*texture2D(uGrit,d.xy*.4).r+vec3(1.,.95,.88)*star*(.7+.3*sin(uTime+b*60.))+vec3(1.,.8,.5)*exp(-o*5.)*.7; }
    vec3 c=dusk(d); float h=d.y, az=atan(d.x,-d.z), s=sunward(d);
    // Hoge sluiers en daaronder dikke stapelwolken.
    vec2 q=vec2(az*.62,h*2.6); float veil=texture2D(uGrit,q*vec2(.7,2.6)+vec2(uTime*.0004,.1)).r*.6+texture2D(uGrit,q*vec2(1.9,6.)+.5).g*.4; c=mix(c,mix(hex(240.,176.,178.),hex(255.,222.,170.),s),smoothstep(.50,.74,veil)*smoothstep(.16,.36,h)*smoothstep(.95,.5,h)*.55);
    vec2 w=vec2(az*.36+uTime*.0005,h*1.5); float base=.055+.05*texture2D(uGrit,vec2(az*.19,.4)).g, lift=smoothstep(base+.32,base,h), n=puff(w), m=puff(w+vec2(-.020,.016)); float a=smoothstep(.50,.565,n*(.62+.52*lift)+.07*lift)*smoothstep(base-.012,base+.03,h);
    float lit=clamp((n-m)*7.+.5,0.,1.); vec3 cl=mix(mix(hex(128.,108.,158.),hex(208.,140.,140.),s),mix(hex(255.,196.,160.),hex(255.,238.,196.),s),lit*smoothstep(base-.02,base+.16,h+.05)); c=mix(c,cl,a*.92);
    // Drie rijen heuvels in de nevel, de voorste met bomen erop.
    float H1=.030+.050*texture2D(uGrit,vec2(az*.13+.1,.3)).r+.010*texture2D(uGrit,vec2(az*.9,.7)).g, H2=.012+.046*texture2D(uGrit,vec2(az*.21+.45,.8)).g+.008*texture2D(uGrit,vec2(az*2.4,.2)).r, H3=.002+.030*texture2D(uGrit,vec2(az*.33+.7,.15)).r+.006*texture2D(uGrit,vec2(az*3.1,.5)).a+.004*texture2D(uGrit,vec2(az*11.,.8)).r;
    float low=smoothstep(.0,.055,h); vec3 mist=dusk(vec3(d.x,.012,d.z)); c=mix(c,mix(mist,mix(hex(152.,128.,176.),hex(246.,186.,140.),s),.45+.45*low),smoothstep(.0016,-.0016,h-H1)*.9); c=mix(c,mix(mist,mix(hex(120.,106.,152.),hex(222.,152.,112.),s),.25+.65*low),smoothstep(.0016,-.0016,h-H2)*.95); c=mix(c,mix(mist,mix(hex(104.,90.,122.),hex(190.,124.,92.),s),.04+1.*low),smoothstep(.0018,-.0018,h-H3)*.95);
    return c; }\n`;

/* ---------- materiaal ---------- : gewone verf, met de nevel van de avond; land: zakt weg onder het bouwwerk */
export function dusty(u,{ options={},land=false,glsl='',key='' }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.86,...options }), sink=s=>s.vertexShader=OVAL+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n { float keep=smoothstep(1.2,4.2,off(instanceMatrix[3].xz)); transformed*=keep; }\n#endif');
  shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); if (land) sink(s);
    s.vertexShader='varying vec3 vW, vL;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; vL=position; }');
    s.fragmentShader='varying vec3 vW, vL;\n'+AIR+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <opaque_fragment>','outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey=()=>'dusty'+land+key;
  if (land) { const d=m.userData.depth=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); sink(s); }; d.customProgramCacheKey=()=>'dustydepth'; }
  return m;
}
const O=new THREE.Object3D(), C=new THREE.Color();
function many(parent,geo,mat,spots,cast=true) { // spots: [x,y,z,turn,sx,sy,sz,color]
  const m=new THREE.InstancedMesh(geo,mat,spots.length); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=true; if (mat.userData.depth) m.customDepthMaterial=mat.userData.depth;
  spots.forEach(([x,y,z,a,sx,sy,sz,c],i)=>{ O.position.set(x,y,z); O.rotation.set(0,a,0); O.scale.set(sx,sy,sz); O.updateMatrix(); m.setMatrixAt(i,O.matrix); if (c) m.setColorAt(i,C.set(c)); }); parent.add(m); return m;
}

/* ---------- grond ---------- : groot plein van travertijn, daaromheen stoffige straten en gras */
export function ground(parent,u) {
  const g=new THREE.RingGeometry(.05,9000,48,36), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), r=Math.hypot(x,y), k=(.05+9000*(r/9000)**4)/r; P.setXY(i,x*k,y*k); } g.rotateX(-Math.PI/2); g.deleteAttribute('uv');
  const m=dusty({ ...u },{ key:'grond',options:{ vertexColors:false,roughness:.95 },glsl:`vec2 p=vW.xz; float t=length(vW-cameraPosition), D=off(p), fine=smoothstep(70.,14.,t); vec3 a=mix(texture2D(uGrit,p*.021).rgb,texture2D(uGrit,p*.0021).rgb,smoothstep(80.,400.,t)), b=texture2D(uGrit,p*.16+a.rg*.1).rgb, n=texture2D(uGrit,p*.9).rga;
      vec3 dirt=mix(hex(150.,116.,84.),hex(206.,170.,126.),a.r*.6+b.g*.4)*(.82+.36*n.y), grass=mix(hex(84.,88.,46.),hex(146.,134.,72.),b.r)*(.75+.5*n.z);
      vec3 far=mix(mix(dirt,grass,smoothstep(.50,.62,a.g*.7+b.b*.18+n.x*.12)),mix(hex(176.,142.,104.),hex(128.,118.,66.),.35),smoothstep(500.,2600.,t)*.85);
      // Platen steen in verspringende rijen, met versleten naden en stof in de hoeken.
      vec2 q=p*mat2(.966,-.259,.259,.966)/vec2(1.24,.74); q.x+=.5*floor(mod(q.y,2.)); vec2 id=floor(q), f=fract(q); vec2 e=min(f,1.-f)*vec2(1.24,.74); float w=max(length(fwidth(p))*.9,.018), seam=smoothstep(w*1.6,w*.4,min(e.x,e.y)), tone=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); vec3 slab=mix(hex(186.,172.,154.),hex(230.,216.,194.),tone*.45+.5*b.r)*(.84+.24*n.y)*(1.-.24*seam*smoothstep(.2,.03,w));
      float plaza=smoothstep(34.,24.,D+7.*(a.g-.5)+4.*(b.r-.5))*(1.-smoothstep(.56,.72,b.g*.6+a.b*.4)*.45); diffuseColor.rgb=mix(far,slab,plaza); diffuseColor.rgb*=1.-.35*exp(-max(D,0.)*1.1); diffuseColor.rgb+=vec3(1.,.44,.13)*.55*uLit*exp(-max(D,0.)/(1.1*uLamp));` });
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.fragmentShader=s.fragmentShader.replace('varying vec3 vW, vL;\n','varying vec3 vW, vL;\nuniform float uLamp, uLit;\n'+OVAL); };
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}

/* ---------- huizen ---------- : hoge woonblokken met pannendak; ramen en pannen zitten in de shader */
function insula() { // 1 breed, 1 hoog tot de goot, 1 diep; dak met overstek
  const pos=[], nor=[], rgb=[], tri=(a,b,c,k)=>{ const n=V(...b).sub(V(...a)).cross(V(...c).sub(V(...a))).normalize(); for (const p of [a,b,c]) { pos.push(...p); nor.push(n.x,n.y,n.z); rgb.push(k,k,k); } }, quad=(a,b,c,d,k)=>{ tri(a,b,c,k); tri(a,c,d,k); };
  const h=.5, T=1.30, o=.56; for (const [a,b] of [[[-h,h],[h,h]],[[h,h],[h,-h]],[[h,-h],[-h,-h]],[[-h,-h],[-h,h]]]) quad([a[0],0,a[1]],[b[0],0,b[1]],[b[0],1,b[1]],[a[0],1,a[1]],1);
  for (const s of [-1,1]) { tri([s*h,1,s*h],[s*h,1,-s*h],[s*h,T-.02,0],1); quad([-s*o,.97,s*o],[s*o,.97,s*o],[s*o,T,0],[-s*o,T,0],.4); quad([-s*o,.95,s*o],[-s*h,.95,s*h],[s*h,.95,s*h],[s*o,.95,s*o],.2); }
  const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',rgb]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3)); return g;
}
export function city(parent,u,open) {
  const spots=[], skin=dusty(u,{ land:true,key:'huis',options:{ side:2 },glsl:`float roof=step(vColor.r,.5), seed=fract(vSize.w*7.31), px=length(fwidth(vW)); vec3 wall=diffuseColor.rgb/max(vColor.r,.01), n=texture2D(uGrit,vW.xz*.31+vW.y*.23).rga;
      if (roof>.5) { float a=vL.x*vSize.x, r=abs(fract(a/.17)-.5), row=fract(length(vL.yz*vSize.yz)/.24); vec3 tile=mix(hex(168.,86.,56.),hex(214.,128.,84.),n.x*.6+.4*fract(sin(floor(a/.17)*91.7+floor(length(vL.yz*vSize.yz)/.24)*47.3)*437.5)); float k=smoothstep(.35,.05,px/.17*1.2); diffuseColor.rgb=tile*mix(1.,(.62+.62*sqrt(max(0.,1.-4.*r*r)))*(.82+.24*row),k)*(vColor.r<.3?.4:1.); }
      else { float side=step(.5,abs(vSide)); vec2 q=vec2(side>.5?vL.z*vSize.z:vL.x*vSize.x,vL.y*vSize.y)/vec2(.62,.78); q.x+=seed; vec2 id=floor(q), f=fract(q)-.5; float hole=smoothstep(.02,-.02,max(abs(f.x)-.17,abs(f.y)-.24)-min(.1,px*.6)*.0)*step(.30,fract(sin(dot(id,vec2(12.98,78.2))+seed*90.)*437.5))*step(q.y,vSize.y/.78-.35)*step(.8,q.y)*smoothstep(.55,.2,px); wall*=(.80+.34*n.y)*(1.-.25*smoothstep(.5,.0,vL.y*vSize.y)); wall=mix(wall,wall*vec3(.86,.62,.50),step(vL.y*vSize.y,.55)*.6); float warm=step(.84,fract(sin(dot(id,vec2(4.98,38.2))+seed*50.)*437.5)); diffuseColor.rgb=mix(wall,mix(hex(58.,38.,36.),vec3(1.9,.86,.30),warm),hole); }` });
  const old=skin.onBeforeCompile; skin.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='varying vec4 vSize; varying float vSide;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vSize=vec4(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz),fract(instanceMatrix[3].x*.371+instanceMatrix[3].z*.713)); vSide=normal.x;'); s.fragmentShader='varying vec4 vSize; varying float vSide;\n'+s.fragmentShader; };
  const tones=['#e6c49c','#d9a97c','#efd6b4','#cf9670','#e2b48e','#f0ddc0','#c98a66'];
  for (let i=0; i<9000&&spots.length<2300; i++) {
    const a=rnd(i*3+5)*tau, r=20+520*rnd(i*5+7)**1.9, x=Math.sin(a)*r, z=Math.cos(a)*r-12; if (!open(x,z)) continue;
    // Een schots en scheef stratenplan: elk blokje van de stad heeft zijn eigen richting.
    const gx=Math.floor(x/26), gz=Math.floor(z/26), turn=(rnd(gx*17+gz*131+3)-.5)*.9, big=r>170?1.5:1, w=(2.0+2.2*rnd(i+1))*big, d=(1.7+1.2*rnd(i+4))*big, h=(1.0+2.3*rnd(i+2)**1.7)*(r<60?1.05:.95), R=Math.max(w,d)*.62;
    if (spots.some(s=>(s[0]-x)**2+(s[2]-z)**2<(R+s[8])**2)) continue; spots.push([x,0,z,turn+(rnd(i+9)<.5?Math.PI/2:0),w,h,d,tones[Math.floor(rnd(i+8)*7)],R]);
  }
  return { mesh:many(parent,insula(),skin,spots),spots };
}

/* ---------- bomen ---------- */
// near: fijner gevormd, voor de bomen op het plein.
// De parasolden: een kale stam die zich splitst onder een plat scherm van naalden.
function parasol(seed,near) {
  const list=[], bark='#7a4f38', top=V((rnd(seed)-.5)*.5,3.1,(rnd(seed+1)-.5)*.5), at=[]; list.push([wire([[0,-.05,0],[top.x*.3+.08,1.2,top.z*.3],[top.x*.8,2.4,top.z*.8],top.toArray()],.115,near?6:4,near?8:4),bark]);
  for (let i=0; i<6; i++) { const a=i/6*tau+rnd(seed+i), r=.75+.55*rnd(seed+i+3), e=[top.x+Math.sin(a)*r,3.85+.15*rnd(i+seed),top.z+Math.cos(a)*r]; list.push([wire([[top.x*.85,2.5+.5*rnd(i),top.z*.85],[top.x+Math.sin(a)*r*.5,3.35,top.z+Math.cos(a)*r*.5],e],.045,near?4:3,near?6:3),bark]); at.push(e); }
  const needles=new THREE.Color(), blobs=[[top.x,4.05,top.z,1.0],...at.map(e=>[e[0],e[1]+.12,e[2],.82+.22*rnd(e[0]*9)])];
  for (let i=0; i<7; i++) { const a=i/7*tau+.4, r=1.62+.2*rnd(seed+i+30); blobs.push([top.x+Math.sin(a)*r,3.92+.16*rnd(i+seed*3),top.z+Math.cos(a)*r,.58+.18*rnd(i+seed+8)]); }
  for (const [x,y,z,r] of blobs) { const g=new THREE.SphereGeometry(1,near?10:6,near?6:4), P=g.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const v=V().fromBufferAttribute(P,i), n=noise(v.x*3.1+x*5+9,v.y*3.1+9,v.z*3.1+z*5+9), f=noise(v.x*9+x+30,v.y*9+30,v.z*9+z+30), k=.80+.30*n+.20*f, low=v.y<0?.34:.56; P.setXYZ(i,x+v.x*r*k,y+v.y*r*low*k,z+v.z*r*k); needles.setRGB(.052,.085,.024).multiplyScalar(.42+1.15*smooth(-.7,.8,v.y)+.9*(f-.4)); col.push(needles.r*1.25,needles.g,needles.b); }
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); g.computeVertexNormals(); list.push([g]); }
  return join(list);
}
function cypress() {
  const g=new THREE.SphereGeometry(1,9,13), P=g.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const v=V().fromBufferAttribute(P,i), t=v.y*.5+.5, n=noise(v.x*5+9,v.y*13,v.z*5+9), f=noise(v.x*13+40,v.y*26+40,v.z*13), r=.36*Math.sin(Math.PI*Math.min(1,.10+t*.9))**.62*(.78+.34*n+.16*f), l=Math.hypot(v.x,v.z)||1; P.setXYZ(i,v.x/l*r*Math.min(1,l*3),.12+3.3*t,v.z/l*r*Math.min(1,l*3)); const k=.45+.9*f+.35*t; col.push(.040*k,.062*k,.022*k); }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); g.computeVertexNormals(); return join([[g],[new THREE.CylinderGeometry(.05,.06,.4,6).translate(0,.1,0),'#5b3d2c']]);
}
export function trees(parent,u,spots,houses,open) {
  const skin=dusty(u,{ land:true,key:'boom',options:{ roughness:1 },glsl:'float g=texture2D(uGrit,vL.xz*1.7+vL.y*vec2(1.3,.9)).a; if (vL.y>3.2||vColor.g>vColor.r) diffuseColor.rgb*=.30+1.5*g*g*1.4;' }), pines=[[],[]], far=[], tall=[];
  for (const [x,z,s] of spots) pines[pines[0].length>pines[1].length?1:0].push([x,0,z,rnd(x*3+z)*tau,s,s*(.92+.2*rnd(x)),s]);
  for (let i=0; i<2600&&tall.length<150; i++) { const a=rnd(i*3+77)*tau, r=22+230*rnd(i*5+3)**1.5, x=Math.sin(a)*r, z=Math.cos(a)*r-10; if (!open(x,z)||houses.some(s=>(s[0]-x)**2+(s[2]-z)**2<(s[8]*.8+1.1)**2)) continue; const s=.8+.7*rnd(i+4); if (rnd(i+8)<.36) (r<52?pines[i%2]:far).push([x,0,z,rnd(i)*tau,s,s*(.9+.3*rnd(i+2)),s]); else tall.push([x,0,z,rnd(i)*tau,s,s*(.9+.5*rnd(i+3)),s]); }
  return [many(parent,parasol(3,true),skin,pines[0]),many(parent,parasol(11,true),skin,pines[1]),many(parent,parasol(7),skin,far),many(parent,cypress(),skin,tall)];
}

/* ---------- mensen ---------- : klein en zacht, in een toga of een mantel. Hoogte 1. */
let folk;
export function people() {
  if (folk) return folk;
  const robe=arm=>{ const b=new Clay('#ffffff',.05); b.limb([0,.10,0],[0,.52,0],.150,.112).limb([0,.52,0],[0,.76,0],.118,.098).ball([0,.775,0],[.150,.055,.088],{ k:.05 }).ball([0,.86,.0],[.040,.06,.040],{ k:.02,c:'#c88f68',edge:.02 });
    b.limb([-.13,.74,.03],[.10,.40,.085],.040,.052,{ k:.03 }).limb([.12,.40,.07],[.15,.22,.0],.05,.035,{ k:.04 }); // de sjerp van stof over de schouder
    b.limb([-.135,.755,0],[-.175,.58,.055],.042,.034,{ k:.03 }); if (arm) b.limb([.135,.755,0],[.185,.62,.05],.042,.034,{ k:.03 }).limb([.185,.62,.05],[.20,.74,.17],.030,.024,{ k:.02,c:'#c88f68',edge:.02 }); else b.limb([.135,.755,0],[.165,.56,.05],.044,.036,{ k:.03 }).limb([.165,.56,.05],[.05,.52,.13],.034,.026,{ k:.02 });
    b.slab([0,.03,0],[.30,.10,.30],.05,{ k:.05 }); b.rough((x,y,z)=>{ const a=Math.atan2(x,z); return .012*Math.sin(a*9+y*5+Math.sin(y*7))*smooth(.72,.30,y); });
    return b.build({ cell:.084,box:[-.30,-.05,-.26,.30,.95,.28],floor:0,shade:.8 }); };
  const head=hair=>{ const h=new Clay('#d29a72',.02); h.ball([0,.935,.004],[.052,.066,.058]).ball([0,.922,.062],[.011,.013,.014],{ k:.012 }).ball([0,.955,-.014],[.060,.060,.060],{ k:.008,c:hair,edge:.01 }).ball([0,.925,.05],[.047,.042,.04],{ k:.01,c:'#d29a72',edge:.01 }); if (hair==='#4a2d20') h.ball([0,.95,-.075],[.034,.032,.03],{ k:.02,c:hair,edge:.02 }); return h.build({ cell:.040,box:[-.09,.84,-.13,.09,1.03,.10],shade:.6 }); };
  return folk=[[robe(true),head('#2c1c16')],[robe(false),head('#4a2d20')]].map(([a,b])=>({ cloth:join([[a]]),head:join([[b]]) }));
}
// Vlammen en hun gloed: één plaatje dat naar je toe draait.
export function flames(parent,u,cap) {
  const g=new THREE.InstancedBufferGeometry(), base=new THREE.PlaneGeometry(1,1), at=new THREE.InstancedBufferAttribute(new Float32Array(cap*4),4); g.index=base.index; g.attributes.position=base.attributes.position; g.setAttribute('at',at); g.instanceCount=0; at.setUsage(THREE.DynamicDrawUsage);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:'attribute vec4 at; varying vec2 q; varying float k; void main(){ q=position.xy*2.; k=fract(at.x*3.17+at.z*1.71); vec4 p=viewMatrix*vec4(at.xyz,1.); p.xy+=position.xy*at.w*3.4; p.z+=at.w*.4; gl_Position=projectionMatrix*p; }',
    fragmentShader:`varying vec2 q; varying float k; ${AIR} void main(){ float t=uTime*(5.+3.*k)+k*40., f=.86+.14*sin(t)*sin(t*.63+2.); vec2 p=vec2(q.x+.05*sin(t*1.3)*max(0.,q.y+.1),q.y+.12)*3.4; float body=smoothstep(1.,.0,length(vec2(p.x*(1.3+.9*max(p.y,0.)),p.y*(p.y>0.?.62:1.2)))); vec3 c=mix(vec3(1.,.36,.07),vec3(1.,.86,.52),smoothstep(.2,.8,body))*smoothstep(.0,.45,body)*1.3; float r=length(q); c+=vec3(1.,.44,.13)*pow(max(0.,1.-r),2.6)*.36; gl_FragColor=vec4(c*f,1.);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; m.renderOrder=5; parent.add(m);
  return { mesh:m,put(i,x,y,z,s) { at.setXYZW(i,x,y,z,s); },done(n) { g.instanceCount=n; at.needsUpdate=true; } };
}
