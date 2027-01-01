// Het voorschip van de Titanic in het licht van een duikbootje. De gok is het aantal jaren op de zeebodem, op een schaal van machten van tien:
// eerst glanst de verf nog, dan komen roestpegels en koraal, dan wordt het een rif en een heuvel. Ten slotte zakt de zee weg en staat de boeg als monument in de woestijn.
import * as THREE from 'three';
import { noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { V, rnd, clamp } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';
import * as life from './sealife.js';
import { BAR, MUD, boulder, diver, facing, gear, hull, icicle, icicles, mast, reef, skin, top } from './prow.js';

const YAW=.76, TINY=.8, DOWN=-MUD*20.4, SUN=V(-.50,.17,-1).normalize(), mix=(a,b,k)=>a+(b-a)*k;
// Water per macht van tien: boven, midden, onder, hoe troebel, licht van boven, en de kleur van het slik.
const TINTS=[
  [0,'#0e4a72','#082c47','#031320',.0140,.00,'#968d7a'],
  [2.6,'#0e4a72','#082c47','#031320',.0140,.00,'#968d7a'],
  [3,'#0f5878','#083448','#03141f',.0145,.05,'#9a907c'],
  [4,'#2a9dbd','#0d5f82','#06304a',.0115,.45,'#c2b490'],
  [4.7,'#7fe0e4','#2ea6c0','#14708a',.0080,1.0,'#ead9ab'],
].map(r=>r.map(v=>typeof v==='string'?new THREE.Color(v):v));

const SKY=`uniform vec3 uTop,uMid,uLow,uSun; uniform float uRay,uDry,uTime; uniform sampler2D uGrit; ${HEX}
  vec3 sea(vec3 d){
    vec3 c=mix(uMid,uTop,smoothstep(-.05,.62,d.y)); c=mix(c,uLow,smoothstep(.0,-.40,d.y)); float az=atan(d.x,-d.z);
    c*=.86+.30*texture2D(uGrit,vec2(az*.35,d.y*.55+uTime*.0012)).r;
    float a=(az+.30)/(1.5-d.y), s=pow(max(0.,sin(a*31.+uTime*.10)),5.)*.5+pow(max(0.,sin(a*53.-uTime*.13+1.7)),7.)*.45+pow(max(0.,sin(a*17.+uTime*.06+4.)),4.)*.5;
    return c+vec3(.42,.86,1.)*s*uRay*.34*smoothstep(-.25,.7,d.y); }
  vec3 dusk(vec3 d){
    float h=max(d.y,0.), near=pow(max(dot(normalize(d.xz+1e-5),normalize(uSun.xz))*.5+.5,0.),4.); vec3 c=mix(hex(226.,142.,118.),hex(255.,198.,120.),near);
    c=mix(c,mix(hex(180.,92.,112.),hex(244.,142.,94.),near),smoothstep(0.,.14,h)); c=mix(c,hex(104.,58.,116.),smoothstep(.10,.36,h)); c=mix(c,hex(38.,30.,84.),smoothstep(.30,.85,h));
    vec2 q=vec2(atan(d.x,-d.z)*.5,h*2.6); c=mix(c,mix(hex(150.,84.,120.),hex(255.,190.,140.),near),smoothstep(.50,.74,texture2D(uGrit,q).r*.65+texture2D(uGrit,q*vec2(2.1,2.8)+.3).g*.35)*smoothstep(.02,.09,h)*smoothstep(.55,.2,h)*.6);
    vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*44., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7);
    c+=vec3(1.,.94,.88)*smoothstep(.08,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.74,b)*smoothstep(.22,.55,h);
    float o=acos(clamp(dot(d,uSun),-1.,1.)); c+=hex(255.,176.,96.)*(.34*exp(-o*7.)+.10*exp(-o*2.)); return mix(c,vec3(1.,.90,.64)*1.15,smoothstep(.052,.046,o)); }
  vec3 heaven(vec3 d){ return mix(sea(d),dusk(d),uDry); }\n`;

/* ---------- staal dat ouder wordt ----------
   Eén materiaal voor romp en uitrusting: verf, roest, slik, aanslag en steenkoraal, met licht van de golven zodra de zee ondiep wordt. */
function steel(U,own) {
  const m=new THREE.MeshStandardMaterial({ color:'#fff',vertexColors:!own,roughness:.5,metalness:0,bumpMap:grit(),bumpScale:1 });
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U);
    sh.vertexShader=(own?'attribute vec2 aSkin; varying vec2 vSkin;':'attribute vec3 aMore; varying float vShine;')+'uniform float uAge; varying vec3 vP,vNl;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vNl=objectNormal; vP=position; ${own?'vSkin=aSkin;':'float lost=smoothstep(aMore.x,aMore.x+.35,uAge); transformed.y=mix(transformed.y,min(transformed.y,aMore.y),lost); transformed+=objectNormal*.05*smoothstep(1.,2.6,uAge); vShine=aMore.z;'}`);
    sh.fragmentShader=(own?'varying vec2 vSkin; uniform sampler2D uName;':'varying float vShine;')+`uniform float uAge,uRust,uSilt,uLife,uReef,uDry,uRay,uTime; uniform sampler2D uGrit,uNet; varying vec3 vP,vNl; float worn; ${HEX}\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        { vec3 N=normalize(vNl); vec4 a=texture2D(uGrit,vec2(vP.x+vP.z*.5,vP.y+vP.z*.2)*.052), b=texture2D(uGrit,vec2(vP.x-vP.z*.3,vP.y-vP.z*.3)*.19+.3);
          float st=texture2D(uGrit,vec2(vP.x*.30+vP.z*.22,vP.y*.016)).r*.55+texture2D(uGrit,vec2(vP.x*.83+vP.z*.5,vP.y*.035)).g*.45; vec3 c=diffuseColor.rgb;
          ${own?`float d=vSkin.x, deck=vSkin.y, seam=0.;
          if (deck<.5) {
            c=mix(hex(24.,25.,31.),hex(232.,226.,212.),smoothstep(2.02,1.98,d)); c=mix(c,hex(222.,168.,58.),smoothstep(.12,.08,abs(d-2.12)));
            c=mix(c,hex(140.,42.,30.),smoothstep(9.9,9.8,vP.y)); c=mix(c,hex(225.,218.,204.),smoothstep(.12,.08,abs(vP.y-9.95)));
            vec2 q=vec2((vP.x-1.5)/8.0,1.-(d-2.42)/1.12); if (vP.z>0.&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.) c=mix(c,hex(240.,196.,96.),texture2D(uName,q).r*(1.-.85*smoothstep(.5,2.3,uAge)));
            // Platen, overlappend geklonken: een naad per gang en een verspringende stuiknaad.
            float g=d/1.75, row=floor(g), y=abs(fract(g)-.5), x=fract((vP.x+row*4.3)/8.7); seam=smoothstep(.470,.492,y); seam=max(seam,smoothstep(.006,.002,abs(x-.5)));
            float rivet=smoothstep(.36,.22,length(vec2(fract(vP.x/.34)-.5,(abs(y-.5)*1.75-.11)/.30)))*step(abs(y-.5)*1.75,.17); c*=1.-.45*seam; c+=(c+.02)*.55*rivet;
          } else { float w=abs(fract(vP.z/.34)-.5); c=mix(hex(176.,132.,86.),hex(120.,84.,54.),smoothstep(.40,.47,w))*(.78+.5*b.g); }`:''}
          // Roest vreet zich door de verf, in vlekken en lange strepen; de naden gaan voor.
          float m=clamp((.46*st+.32*a.r+.22*b.g-.32)/.36,0.,1.)${own?'+.22*seam':''}, w=uRust*1.28, rust=smoothstep(1.10-w,1.38-w,m+.10*b.a); worn=rust;
          vec3 r=mix(hex(74.,34.,22.),hex(176.,88.,38.),smoothstep(.30,.68,st)); r=mix(r,hex(224.,142.,70.),smoothstep(.56,.72,.5*st+.5*b.r)*.8); r=mix(r,hex(38.,18.,16.),smoothstep(.46,.34,.6*a.g+.4*b.g)*.75); c=mix(c,r,rust); c*=1.-.35*smoothstep(1.10-w-.12,1.10-w+.04,m)*(1.-rust);
          float up=smoothstep(.35,.92,N.y); c=mix(c,hex(142.,130.,108.)*(.75+.5*b.g),up*uSilt*smoothstep(.75-uSilt*.6,.95-uSilt*.6,.6*a.r+.4*b.r+.12));
          // Aanslag en koraalkorsten: eerst bleke vlekjes, later alles in kleur.
          float e=.55*a.g+.30*b.r+.15*st, k=smoothstep(.80-uLife*.52,.86-uLife*.52,e), hue=texture2D(uGrit,vP.xy*.021+vP.z*.03+.6).r;
          vec3 l=mix(hex(206.,196.,176.),mix(mix(hex(196.,84.,96.),hex(226.,150.,72.),smoothstep(.40,.50,hue)),mix(hex(112.,150.,98.),hex(150.,96.,168.),smoothstep(.62,.68,hue)),smoothstep(.52,.58,hue)),clamp(uLife*1.5-.35,0.,1.)); c=mix(c,l*(.45+.85*b.b)*(.72+.5*b.g),k*.92);
          c*=mix(1.,.55+.75*smoothstep(.2,.8,a.b*.5+b.b*.5),uReef);
          c=mix(c,mix(hex(150.,78.,44.),hex(222.,172.,118.),smoothstep(.36,.62,.6*st+.4*b.r))*(.66+.6*b.g),uDry*.34);
          diffuseColor.rgb=c; }`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=mix(${own?'.40':'mix(.55,.20,min(1.,vShine))'},.96,clamp(worn*1.2+uAge*.12+uReef,0.,1.));`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        { vec3 up=inverseTransformDirection(normal,viewMatrix); float l=min(texture2D(uNet,vP.xz*.10+uTime*.010).r,texture2D(uNet,vP.zx*.13-uTime*.012).r); totalEmissiveRadiance+=diffuseColor.rgb*vec3(.80,1.,.94)*l*max(0.,up.y+.15)*uRay*2.2; }`); };
  m.customProgramCacheKey=()=>'staal'+!!own;
  return m;
}
let plate; // de naam in gouden letters, zoals hij op de boeg stond
function name() {
  if (plate) return plate;
  const c=document.createElement('canvas'), x=c.getContext('2d'); c.width=768; c.height=96; x.fillStyle='#000'; x.fillRect(0,0,768,96); x.fillStyle='#fff'; x.font='bold 84px Georgia, serif'; x.textAlign='center'; x.textBaseline='middle';
  [...'TITANIC'].forEach((k,i)=>x.fillText(k,58+i*108,52)); plate=new THREE.CanvasTexture(c); plate.anisotropy=8; return plate;
}

/* ---------- bodem ---------- */
const COS=Math.cos(YAW), SIN=Math.sin(YAW), local=(x,z)=>[x*COS-z*SIN,x*SIN+z*COS]; // wereld naar schip
const beam=s=>Math.abs(skin(Math.max(0,s),MUD,1)[2]);
const away=(x,z)=>{ const [s,q]=local(x,z); return s<0?Math.hypot(s,q):Math.max(0,Math.abs(q)-beam(s)); };
const bed=(x,z)=>{ const d=away(x,z), far=smooth(14,60,Math.hypot(x,z)); return 2.0*Math.exp(-d/3.2)+(noise(x*.09+3,1,z*.09)-.5)*(1.5+5*far)+(noise(x*.33,4,z*.33)-.5)*.7+.09*Math.sin(x*1.9+z*.9+3*noise(x*.2,7,z*.2))-.2; };
const dune=(x,z)=>{ const d=away(x,z), [s]=local(x,z), r=Math.hypot(x,z), far=smooth(26,95,r), ridge=q=>1-Math.abs(2*noise(x*q+5,2,z*q*1.7+z*.004)-1); return 3.2*Math.exp(-d/7)+(ridge(.026)**2*11-3.2)*far+(noise(x*.07+3,1,z*.07)-.5)*2.2+13*smooth(30,60,s)*Math.exp(-((d/16)**2))+.06*Math.sin(x*2.3+z*1.2+4*noise(x*.15,7,z*.15))-.2; };
function ground() {
  const W=110, D=104, A=[], B=[], idx=[];
  for (let j=0; j<=D; j++) for (let i=0; i<=W; i++) { const q=j/D, z=72-278*q**1.6, x=(i/W-.5)*(76+(72-z)*1.55); A.push(x,bed(x,z),z); B.push(x,dune(x,z),z); if (i<W&&j<D) { const a=j*(W+1)+i, b=a+W+1; idx.push(a,a+1,b,b,a+1,b+1); } }
  const make=l=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(l,3)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(5000)<0) { for (let i=0; i<idx.length; i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } return g; }, g=make(A), r=make(B);
  g.morphAttributes.position=[r.attributes.position]; g.morphAttributes.normal=[r.attributes.normal]; return g;
}
function silt(U) {
  const m=new THREE.MeshStandardMaterial({ roughness:.98 });
  m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,U); sh.vertexShader='varying vec3 vP;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    sh.fragmentShader=`uniform float uRay,uDry,uTime,uRust; uniform vec3 uSand; uniform sampler2D uGrit,uNet; varying vec3 vP; ${HEX}\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        { vec4 a=texture2D(uGrit,vP.xz*.021), b=texture2D(uGrit,vP.zx*.17); float rip=sin((vP.x*.9+vP.z*2.1)+a.r*22.)*.5+.5; vec3 c=uSand*(.50+.50*a.r+.34*b.g+.10*rip);
          float s=vP.x*${COS.toFixed(4)}-vP.z*${SIN.toFixed(4)}, q=abs(vP.x*${SIN.toFixed(4)}+vP.z*${COS.toFixed(4)}); float near=exp(-max(0.,q-max(0.,s)*.30)/3.4)*smoothstep(-5.,3.,s); c=mix(c,hex(134.,72.,38.)*(.6+.7*b.r),near*uRust*.75*smoothstep(.30,.62,b.r*.5+a.g*.5)*(1.-uDry));
          vec3 e=mix(hex(236.,176.,118.),hex(206.,132.,84.),smoothstep(.35,.65,a.g))*(.84+.12*rip+.16*b.g); diffuseColor.rgb=mix(c,e,uDry); }`)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        { float l=min(texture2D(uNet,vP.xz*.085+uTime*.010).r,texture2D(uNet,vP.zx*.11-uTime*.012).r); totalEmissiveRadiance+=diffuseColor.rgb*vec3(.86,1.,.94)*l*uRay*2.0; }`); };
  return m;
}
// Een bleke anemoon: steel en een krans van tentakels, het eerste leven op diep staal.
function anemone() {
  const pos=[], col=[], idx=[], put=(rows,c,N=3)=>{ const at=pos.length/3; rows.forEach(([x,y,z,r],i)=>{ for (let j=0; j<N; j++) { const a=j/N*tau; pos.push(x+Math.sin(a)*r,y,z+Math.cos(a)*r); const q=c*(.55+.45*i/(rows.length-1)); col.push(q,q,q); if (i<rows.length-1) { const p=at+i*N+j, o=at+i*N+(j+1)%N; idx.push(p,o,p+N,o,o+N,p+N); } } }); };
  put([[0,0,0,.24],[0,.18,0,.15],[0,.5,0,.16],[0,.62,0,.27],[0,.60,0,.08]],.85,6);
  for (let i=0; i<11; i++) { const a=i*2.4, r=.20, R=.46+.10*rnd(i); put([[Math.sin(a)*r,.58,Math.cos(a)*r,.045],[Math.sin(a)*R*.8,.80+.1*rnd(i+3),Math.cos(a)*R*.8,.034],[Math.sin(a)*R*1.12,.86+.14*rnd(i+3),Math.cos(a)*R*1.12,.008]],1); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
/* ---------- de stad van later ---------- */
function city() {
  const pos=[], nor=[], uv=[], tone=[], idx=[];
  for (let k=0; k<150; k++) {
    const a=-1.05+2.1*((k*.618034)%1), c=Math.exp(-(((a+.02)/.55)**2)), r=330+240*rnd(k+3), h=(20+66*rnd(k)**2)*(.45+1.5*c), w=6+8*rnd(k+7), X=Math.sin(a)*r, Z=-Math.cos(a)*r, n=10, kind=k%4, levels=9;
    const at=pos.length/3; for (let i=0; i<=levels; i++) { const q=i/levels, R=w*(kind===0?1-.72*q**1.6:kind===1?.62+.38*Math.cos(q*5.2):kind===2?1-.9*q**3:(q>.8?.35:1-.18*q)); for (let j=0; j<=n; j++) { const u=j/n*tau+q*(kind===0?.9:0); pos.push(X+Math.sin(u)*R,q*h-6,Z+Math.cos(u)*R*.8); nor.push(Math.sin(u),.1,Math.cos(u)); uv.push(j/n*w*.9+k*7,q*h*.42); tone.push(rnd(k+31)); if (i<levels&&j<n) { const p=at+i*(n+1)+j, o=p+n+1; idx.push(p,p+1,o,o,p+1,o+1); } } }
  }
  const g=new THREE.BufferGeometry(); for (const [n,l,s] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['aTone',tone,1]]) g.setAttribute(n,new THREE.Float32BufferAttribute(l,s)); g.setIndex(idx); return g;
}

let shapes;
export function wreck(root,kit,item) {
  const scene=root.parent, { group,mesh }=kit;
  shapes??={ hull:hull(),gear:gear(),mast:mast(),drip:icicle(),diver:diver(),ground:ground(),anemone:anemone(),fan:life.seaFan(true),tube:life.tubeSponge(true),horn:life.staghorn(true),table:life.tableCoral(),brain:life.brainCoral(true),vase:life.glassSponge(),fish:life.fish(),rock:boulder(),city:city() };
  const col=c=>({ value:new THREE.Color(c) }), num=(v=0)=>({ value:v });
  const U={ uTop:col('#000'),uMid:col('#000'),uLow:col('#000'),uSand:col('#8a8272'),uSun:{ value:SUN },uTime:num(),uRay:num(),uDry:num(),uAge:num(),uRust:num(),uSilt:num(),uLife:num(),uReef:num(),uCity:num(),uGrit:{ value:grit() },uNet:{ value:life.caustics() },uName:{ value:name() } };
  dome(root,SKY,U); scene.fog=new THREE.FogExp2('#062236',.015);
  mood(root,{ sky:.6,key:0,rim:1 });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0008; sun.shadow.normalBias=.12; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-34,right:34,top:28,bottom:-24,near:10,far:190 });

  /* ---------- schip en bodem ---------- */
  const ship=group(root,0,DOWN,0); ship.rotation.y=YAW;
  const iron=steel(U,true), kitted=steel(U), body=mesh(ship,shapes.hull,iron), deck=mesh(ship,shapes.gear,kitted), pole=mesh(ship,shapes.mast,kitted,31.5,top(31.5),0);
  for (const m of [body,deck,pole]) { m.castShadow=m.receiveShadow=true; m.frustumCulled=false; }
  shadows(iron); shadows(kitted);
  const ghost=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); ghost.onBeforeCompile=sh=>{ sh.uniforms.uAge=U.uAge; sh.vertexShader='attribute vec3 aMore; uniform float uAge;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y=mix(transformed.y,min(transformed.y,aMore.y),smoothstep(aMore.x,aMore.x+.35,uAge));'); }; deck.customDepthMaterial=ghost;
  const land=mesh(root,shapes.ground,silt(U)); land.receiveShadow=true; land.frustumCulled=false;

  /* ---------- roestpegels ---------- */
  const RUST=['#b5602c','#8e4322','#d08444','#6d3420'], o=new THREE.Object3D(), tint=new THREE.Color(), M=new THREE.Matrix4(), DRIPS=icicles(640), drips=new THREE.InstancedMesh(shapes.drip,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.88 }),DRIPS.length);
  drips.receiveShadow=true; drips.frustumCulled=false; ship.add(drips); DRIPS.forEach((d,i)=>drips.setColorAt(i,tint.set('#fff')));

  /* ---------- leven ----------
     Elke plant heeft een plek op het schone staal en op het rif, en een leeftijd waarop hij verschijnt. */
  const up=V(0,1,0), spin=new THREE.Quaternion(), flora=[], lively=(geo,count,colors,{ size,from,to,where,rough=.75,lean=.5 })=>{
    const b=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:rough,side:THREE.DoubleSide }),count), spots=[]; b.frustumCulled=false; b.receiveShadow=true; root.add(b);
    for (let i=0; i<count; i++) { const q=i*7.3+from*31+size*17, side=rnd(q+1)<.93?1:-1, born=mix(from,to,((i+.5)/count)**.8), turn=rnd(q+4)*tau, s=size*(.6+.8*rnd(q+5)**1.5); let a,c,n;
      const onShip=rnd(q)<where; if (onShip) { const d=.4+38*rnd(q+2)**1.15, rail=rnd(q+3)<.42, v=rail?.985:mix(MUD+.10,.97,rnd(q+6)); a=V(...skin(d,v,side)); c=V(...reef(d,v,side)); n=facing(d,v,side).multiplyScalar(rail?.35:1).add(V(0,rail?1.2:lean,0)).normalize(); }
      else { let x,z,k=0; do { x=-24+50*rnd(q+k*3.1+8); z=20-34*rnd(q+k*1.7+9); k++; } while ((away(x,z)<.8||local(x,z)[1]<0&&local(x,z)[0]>0)&&k<30); a=V(x,bed(x,z)-.05,z); c=a; n=V(0,1,0); }
      const color=new THREE.Color(colors[i%colors.length]).multiplyScalar(.85+.3*rnd(q+7)); b.setColorAt(i,color); spots.push({ a,c,n,s,born,turn,onShip,color }); }
    flora.push({ b,spots }); };
  lively(shapes.anemone,100,['#fff4ea','#ffd9cf','#fff8e8','#f6c7c0'],{ size:.85,from:.85,to:2.9,where:.72 });
  lively(shapes.vase,10,['#eaf6ff','#ffe9cf'],{ size:1.7,from:1.1,to:3.0,where:.15,rough:.5 });
  lively(shapes.fan,18,['#ff7f8e','#ffb08a','#f4e3d4','#c77df0'],{ size:2.1,from:1.45,to:3.5,where:.86 });
  lively(shapes.tube,38,['#ffd25a','#ff9a6a','#ffc0d0','#ffe9b8'],{ size:1.4,from:1.9,to:3.7,where:.8,lean:1.4 });
  lively(shapes.brain,28,['#ffc46a','#b8e88a','#ffb8a0','#ffd9a0'],{ size:1.05,from:2.2,to:4.0,where:.66 });
  lively(shapes.horn,20,['#ffa070','#ffd06a','#ff90b0','#ffe2b0'],{ size:1.9,from:2.4,to:4.2,where:.7,lean:1.6 });
  lively(shapes.table,22,['#ffa0b0','#ffc080','#ffe0a8'],{ size:1.7,from:2.6,to:4.3,where:.74,lean:9 });
  const stones=new THREE.InstancedMesh(shapes.rock,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95 }),20); stones.frustumCulled=false; stones.castShadow=stones.receiveShadow=true; root.add(stones);
  for (let i=0; i<20; i++) { let x,z,k=0; do { x=-32+64*rnd(i+k*2.3+2); z=24-62*rnd(i*1.9+k+5); k++; } while (away(x,z)<4&&k<30); const s=.35+1.5*rnd(i+7)**2.5; o.position.set(x,bed(x,z)+s*.12,z); o.rotation.set(rnd(i),rnd(i+3)*tau,0); o.scale.setScalar(s); o.updateMatrix(); stones.setMatrixAt(i,o.matrix); stones.setColorAt(i,tint.set('#9a9a90')); }
  let grown=-1;
  function bloom(age,rise,gone) {
    const key=age+rise*10+gone*100; if (Math.abs(key-grown)<.004) return; grown=key;
    for (const { b,spots } of flora) {
      let n=0; if (gone<1) for (const p of spots) {
        const k=smooth(p.born-.05,p.born+.95,age)*(1-gone); if (k<.02) continue;
        if (p.onShip) { o.position.copy(p.a).lerp(p.c,rise*.94); o.quaternion.setFromUnitVectors(up,p.n).multiply(spin.setFromAxisAngle(up,p.turn)); } else { o.position.copy(p.a); o.quaternion.setFromAxisAngle(up,p.turn); }
        o.scale.setScalar(p.s*k*(1+.35*rise)); o.updateMatrix(); M.copy(o.matrix); if (p.onShip) M.premultiply(ship.matrix); b.setMatrixAt(n,M); b.setColorAt(n,p.color); n++;
      }
      b.count=n; b.visible=n>0; b.instanceMatrix.needsUpdate=b.instanceColor.needsUpdate=true;
    }
    let n=0; const less=1-smooth(.2,.6,rise);
    for (const d of DRIPS) { const k=smooth(d.born-.1,d.born+1.25,age)*less; if (k<.05) continue; o.position.copy(d.p); o.rotation.set(0,d.turn,0); o.scale.set(d.wide*(.4+.6*k)*(1+.8*rise),d.long*k,d.wide*(.4+.6*k)); o.updateMatrix(); drips.setMatrixAt(n,o.matrix); drips.setColorAt(n,tint.set(RUST[Math.floor(d.tone*3.99)]).multiplyScalar(.8+.5*d.tone)); n++; }
    drips.count=n; drips.visible=n>0; drips.instanceMatrix.needsUpdate=drips.instanceColor.needsUpdate=true;
  }
  const FISH=40, schools=['#ffd08a','#c4ecff','#ffae98'].map(color=>{ const m=matte({ roughness:.45,color,emissive:'#3a7088',emissiveIntensity:.6 },{ key:'wrakvis',uniforms:{ clock:U.uTime },head:'uniform float clock;\n',body:'transformed.z+=sin(clock*8.+instanceMatrix[3].x*3.-position.x*4.)*.07*smoothstep(-.4,.7,position.x);' }), b=new THREE.InstancedMesh(shapes.fish,m,FISH); b.frustumCulled=false; b.count=0; root.add(b); return b; });

  /* ---------- het duikbootje ---------- */
  const boat=group(root); boat.scale.setScalar(TINY); const sub=mesh(boat,shapes.diver,matte({ roughness:.5 })); sub.castShadow=true; sub.receiveShadow=true;
  const spot=new THREE.SpotLight('#ffe6bd',0,120,.50,.85,1.05); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.bias=-.0012; spot.shadow.normalBias=.10; spot.shadow.radius=3; spot.shadow.camera.near=1.2; root.add(spot,spot.target);
  const near=new THREE.PointLight('#ffcf9a',0,16,1.6); boat.add(near); near.position.set(4.2,3.4,2.6);
  const cone=new THREE.CylinderGeometry(.16,1,1,30,1,true).translate(0,-.5,0), beams=BAR.map(p=>{ const m=mesh(boat,cone,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{ power:num() },
    vertexShader:'varying vec3 n,e; varying float k; void main(){ k=-position.y; n=normalMatrix*normal; vec4 p=modelViewMatrix*vec4(position,1.); e=-p.xyz; gl_Position=projectionMatrix*p; }',
    fragmentShader:'varying vec3 n,e; varying float k; uniform float power; void main(){ float f=abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(vec3(1.,.86,.62)*pow(f,1.6)*pow(1.-k,1.9)*smoothstep(0.,.02,k)*power,1.);\n#include <colorspace_fragment>\n}' })); m.position.set(...p); m.renderOrder=6; return m; });
  const flares=BAR.map(p=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ffe2ae',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false })); s.position.set(p[0]+.12,p[1],p[2]); s.renderOrder=7; boat.add(s); return s; });
  // Zeesneeuw, die in de bundel oplicht.
  const SNOW=520, dust=(()=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(Array.from({ length:SNOW },(_,i)=>[(rnd(i)-.5)*72,rnd(i+400)*34,26-52*rnd(i+800)]).flat(),3)); g.setAttribute('seed',new THREE.Float32BufferAttribute(Array.from({ length:SNOW },(_,i)=>rnd(i*1.7+3)),1));
    const u={ uTime:U.uTime,map:{ value:glowTexture() },px:num(700),lamp:{ value:V() },aim:{ value:V(1,0,0) },show:num(1) }, m=new THREE.Points(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,
      vertexShader:'attribute float seed; uniform float uTime,px,show; uniform vec3 lamp,aim; varying vec4 c; void main(){ vec3 p=position; p.y=mod(p.y-uTime*(.10+.18*seed),34.); p.x+=.5*sin(uTime*.2+seed*40.); vec3 d=p-lamp; float r=length(d), hit=smoothstep(.80,.96,dot(d/r,aim))*exp(-r*.030); c=vec4(mix(vec3(.45,.75,.9),vec3(1.,.90,.70),hit),(.10+1.05*hit)*show*(.5+.5*seed)); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=px*(.07+.13*fract(seed*17.))/-q.z; }',
      fragmentShader:'uniform sampler2D map; varying vec4 c; void main(){ float r=max(0.,1.-length(gl_PointCoord-.5)*2.); gl_FragColor=vec4(c.rgb*r*r*c.a,1.); }' })); m.frustumCulled=false; m.renderOrder=5; root.add(m); m.onBeforeRender=r=>{ u.px.value=r.domElement.height*1.55; }; return { m,u }; })();

  /* ---------- droge tijd ---------- */
  const towers=mesh(root,shapes.city,new THREE.ShaderMaterial({ uniforms:U,vertexShader:'attribute float aTone; uniform float uCity; varying vec2 vUv; varying vec3 n; varying float vT,vH; void main(){ vUv=uv; n=normal; vT=aTone; vH=position.y; vec3 p=position; float k=smoothstep(aTone*.6,aTone*.6+.4,uCity); p.y=mix(-30.,p.y,k); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec2 vUv; varying vec3 n; varying float vT,vH; ${SKY} void main(){ vec3 N=normalize(n); vec3 c=mix(hex(74.,46.,92.),hex(150.,84.,112.),vT)*(.65+.35*N.x); c+=hex(255.,150.,90.)*max(0.,dot(N,normalize(vec3(uSun.x,0.,uSun.z))))*.6; vec2 g=floor(vUv*vec2(1.6,1.)), f=fract(vUv*vec2(1.6,1.)); float r=fract(sin(dot(g,vec2(12.9898,78.233)))*43758.5453); c+=mix(hex(255.,206.,120.),hex(130.,230.,230.),step(.8,fract(r*31.)))*step(.62,r)*smoothstep(.08,.16,f.x)*smoothstep(.92,.84,f.x)*smoothstep(.2,.3,f.y)*smoothstep(.8,.7,f.y)*.9; c=mix(hex(232.,146.,112.),c,smoothstep(-8.,60.,vH)*.55+.30); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); towers.frustumCulled=false;
  // Een ring van lage lichtpaaltjes om het monument.
  const POSTS=22, posts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.10,.14,1.1,8).translate(0,.55,0),new THREE.MeshStandardMaterial({ color:'#5a4038' }),POSTS), glows=new THREE.InstancedMesh(new THREE.SphereGeometry(.20,10,8),new THREE.MeshBasicMaterial({ color:'#ffe2a4',fog:false }),POSTS); posts.frustumCulled=glows.frustumCulled=false; root.add(posts,glows);
  const ringAt=i=>{ const a=mix(-2.15,1.25,i/(POSTS-1))-YAW, r=15.5; return [6*COS+Math.sin(a)*r*1.15-4,-6*SIN+Math.cos(a)*r+3]; };

  const view=lens(scene,item,{ near:.5,far:1500,room:.96 });
  let n=0, first=true; const s={ l:0,on:0,dry:0 }, lamp=V(), aim=V(), dir=V(), goal=V(), A=new THREE.Color();
  return { width:4,height:4,dir:[0,.2,1],look:[0,.5,0],halo:'#0f6eae',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), go=(key,to,speed)=>{ s[key]+=(to-s[key])*glide(dt,speed); if (Math.abs(to-s[key])<.0015) s[key]=to; };
      go('l',lg,4); go('on',n?1:0,3.2); go('dry',lg>5.02?1:0,3.4); const l=s.l, dry=s.dry, rise=smooth(2.6,4.15,l)*(1-.93*dry), old=mix(l,1.75,dry);
      let i=1; while (i<TINTS.length-1&&TINTS[i][0]<l) i++; const a=TINTS[i-1], b=TINTS[i], q=clamp((l-a[0])/(b[0]-a[0])), ray=mix(a[5],b[5],q)*(1-dry);
      U.uTop.value.copy(a[1]).lerp(b[1],q); U.uMid.value.copy(a[2]).lerp(b[2],q); U.uLow.value.copy(a[3]).lerp(b[3],q); U.uSand.value.copy(a[6]).lerp(b[6],q);
      U.uTime.value=t; U.uRay.value=ray; U.uDry.value=dry; U.uAge.value=old; U.uRust.value=clamp(.02+old/2.75); U.uSilt.value=clamp(.10+old/3); U.uLife.value=clamp((l-.7)/2.9)*(1-dry); U.uReef.value=rise; U.uCity.value=smooth(5.35,5.98,l)*dry;
      scene.fog.color.copy(U.uMid.value).lerp(U.uLow.value,.35).lerp(A.set('#eba27c'),dry); scene.fog.density=mix(mix(a[4],b[4],q),.0032,dry);
      body.morphTargetInfluences[0]=rise; land.morphTargetInfluences[0]=dry; iron.bumpScale=mix(1.2+2.6*clamp(l/2.6),7,rise); kitted.bumpScale=.6+2*clamp(l/2.6);
      ship.position.y=DOWN-1.2*smooth(1,4,l)*(1-dry); ship.updateMatrix(); pole.rotation.z=-mix(.10,1.36,smooth(.2,3.2,old)*(1-dry)); pole.visible=rise<.9;
      sub.castShadow=dry>.4; deck.castShadow=rise<.12; deck.visible=rise<.975; // wat verroest of overwoekerd is, hoeft niet meer mee
      bloom(l*s.on,rise,dry); stones.visible=dry<.5;

      // Licht: in de diepte alleen de lampen en een vleug blauw, daarna steeds meer dag, en ten slotte de avondzon.
      hemi.color.set('#7fc4ea').lerp(A.set('#c9b6e0'),dry); hemi.groundColor.set('#0d2a3a').lerp(A.set('#2f7f92'),ray).lerp(A.set('#b0705a'),dry); hemi.intensity=mix(mix(.52,1.5,ray),1.25,dry);
      sun.castShadow=dry>.5; sun.color.set('#dff6ff').lerp(A.set('#ffb673'),dry); sun.intensity=mix(ray*1.9,3.6,dry); sun.position.set(mix(-6,-46,dry),mix(40,30,dry),mix(14,34,dry)).multiplyScalar(1.4);
      back.color.set('#3f9ad0').lerp(A.set('#ff9a5c'),dry); back.intensity=mix(mix(1.15,.8,s.on),2.2,dry); back.position.set(mix(6,SUN.x*20,dry),mix(12,7,dry),-14);

      // Het bootje hangt voor de boeg. Zonder gok is het nog verder weg en strijkt het licht alleen langs de steven.
      const slim=smooth(1.05,.70,view.wide), bob=.35*Math.sin(t*.5)*(1-dry), home=1-s.on; goal.set(mix(-11,-6.5,slim),mix(9.8,19.5,slim),mix(13,14,slim)).lerp(lamp.set(mix(-12,-7,slim),mix(8.4,18.5,slim),mix(12,13,slim)),home);
      goal.y+=bob; const gx=mix(-10.5,-6,slim), gz=mix(8,14,slim); if (dry) goal.lerp(lamp.set(gx,dune(gx,gz)+1.72*TINY,gz),dry); boat.position.copy(goal);
      aim.set(mix(5.5,3,slim)+.8*Math.sin(t*.23),mix(9.2,9.0,slim)+.5*Math.sin(t*.31),mix(0,2,slim)); dir.copy(aim).sub(boat.position); const yaw=Math.atan2(-dir.z,dir.x); boat.rotation.set(.03*Math.sin(t*.6)*(1-dry)+.10*dry,mix(yaw+.18,yaw+.55,dry),.03*Math.sin(t*.43)*(1-dry)-.42*slim*(1-dry)-.05*dry,'YXZ'); boat.updateMatrixWorld();
      lamp.set(2.5,1.46,0).applyMatrix4(boat.matrixWorld); spot.position.copy(lamp); spot.target.position.copy(aim); const water=1-dry, power=water*(1-.75*ray); spot.intensity=mix(170,520,s.on)*power; spot.angle=mix(.40,.56,s.on)+.05*slim; spot.shadow.autoUpdate=dry<.5; near.intensity=mix(22,30,s.on)*power+9*ray+4*dry;
      dir.copy(aim).sub(lamp); const far=dir.length(); dir.normalize(); dust.u.lamp.value.copy(lamp); dust.u.aim.value.copy(dir); dust.u.show.value=water; dust.m.visible=dry<.9;
      beams.forEach((m,k)=>{ const w=.30*(k%3?1:.85); m.scale.set(far*w,far*1.05,far*w).divideScalar(TINY); lamp.set(...BAR[k]).applyMatrix4(boat.matrixWorld); goal.copy(aim).sub(lamp).normalize(); m.quaternion.setFromUnitVectors(V(0,-1,0),goal).premultiply(spin.copy(boat.quaternion).invert()); m.material.uniforms.power.value=mix(.014,.021,s.on)*power; m.visible=power>.02; });
      flares.forEach((f,k)=>{ f.scale.setScalar((k%3?1.7:1.4)*mix(1,.35,dry)); f.material.opacity=.6*mix(1,.4,ray)*mix(1,.5,dry); });

      // Vissen trekken in zodra er iets te eten valt.
      const many=smooth(1.5,3.3,l)*s.on*water;
      schools.forEach((m,k)=>{ const count=Math.round(many*FISH*[1,.8,.6][k]); m.visible=count>0; m.count=count; for (let i=0; i<count; i++) { const v=.12+.03*k, a=t*v*(k%2?-1:1)+k*2.1, cx=[-1,13,4][k]+Math.sin(a)*[7,8,10][k], cy=[17,9.5,20][k]+.5*Math.sin(t*.4+k), cz=[8,8,-2][k]+Math.cos(a)*[3.5,3,5][k], r=1.2+3.0*Math.sqrt(rnd(i*3+k)), p=rnd(i*7+k)*tau+t*.1; o.position.set(cx+Math.cos(p)*r*1.6,cy+Math.sin(p)*r*.55,cz+(rnd(i*11+k)-.5)*4); const w=Math.cos(a)*(k%2?-1:1)>0?Math.PI:0; o.rotation.set(0,w+.3*Math.sin(t*.7+i),.12*Math.sin(t+i*2)); o.scale.setScalar([.72,.6,.85][k]*(.7+.5*rnd(i+5))); o.updateMatrix(); m.setMatrixAt(i,o.matrix); } m.instanceMatrix.needsUpdate=true; });

      towers.visible=posts.visible=glows.visible=U.uCity.value>.001;
      if (posts.visible) { for (let i=0; i<POSTS; i++) { const [x,z]=ringAt(i), k=smooth(i/44,i/44+.5,U.uCity.value)*smooth(4.2,5.2,Math.hypot(x-boat.position.x,z-boat.position.z)); o.position.set(x,dune(x,z)-1.4*(1-k),z); o.rotation.set(0,0,0); o.scale.setScalar(Math.max(.001,k)); o.updateMatrix(); posts.setMatrixAt(i,o.matrix); o.position.y+=1.22; o.updateMatrix(); glows.setMatrixAt(i,o.matrix); } posts.instanceMatrix.needsUpdate=glows.instanceMatrix.needsUpdate=true; }

      view.turn=.03*Math.sin(t*.07); view.tilt=mix(mix(.03,.05,slim),.05,dry); view.used=0;
      view.put(mix(-15.6,-9.5,slim),mix(8,15,slim),13); view.put(mix(25,11,slim),12,mix(-19,-7,slim)); view.put(0,mix(16.4,17,slim),0); view.put(0,-.6,mix(8,8,slim)); if (slim>.3) view.put(-5,24,10);
    } };
}
