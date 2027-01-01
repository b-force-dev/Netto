/* Een kinderkamer uit de jaren negentig in het blauwe uur: één schemerlamp links, een raam met avondlucht, een bont vloerkleed en een grijze spelcomputer.
   Maat: 1 is tien centimeter. De spelcomputer is zelf bedacht: een platte kiezel met draaiknop, drie knoppen op een rij en een draaglus. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { shine } from '../craft.js';
import { HEX, dome, grit } from './optics.js';
import { STARS } from './planetball.js';
import { lean } from './leanparts.js';

const bake=lean({ round:.10,ball:[14,10,9,6],rod:8,ring:[6,22] });
export const LAMP=V(-12.6,8.0,1.6), BACK=-11, SIDE=15, TOP=25;

/* De avondlucht: boven indigo, onderaan nog een streep zalmroze. */
export const DUSK=`uniform sampler2D uGrit; uniform float uTime, uSpace; ${HEX} ${STARS}
  vec3 heaven(vec3 d){ if (uSpace>.5) return stars(d); float h=d.y; vec3 c=mix(hex(250.,150.,120.),hex(178.,96.,150.),smoothstep(-.02,.13,h)); c=mix(c,hex(74.,62.,148.),smoothstep(.08,.30,h)); c=mix(c,hex(22.,26.,84.),smoothstep(.24,.75,h));
    float n=texture2D(uGrit,vec2(d.x*.22,h*1.4)).r*.65+texture2D(uGrit,vec2(d.x*.7,h*4.)+.3).g*.35; c=mix(c,mix(hex(255.,170.,130.),hex(110.,76.,150.),smoothstep(.05,.3,h)),smoothstep(.50,.64,n)*smoothstep(.5,.1,h)*.7);
    vec2 g=d.xy/max(.3,-d.z)*30., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453); c+=vec3(.9,.92,1.)*smoothstep(.10,0.,length(fract(g)-.5))*step(.93,b)*smoothstep(.25,.5,h)*(.7+.3*sin(uTime+b*90.)); vec3 mo=normalize(vec3(.15,.30,-1.)); float a=dot(d,mo), disc=smoothstep(.99895,.99912,a); c+=hex(255.,214.,190.)*.30*pow(max(0.,a),260.); c=mix(c,hex(255.,240.,214.)*(.86+.22*texture2D(uGrit,d.xy*5.).r),disc); return c; }\n`;

/* Lamplicht dat met de afstand afneemt, en de gloed van het schermpje. u.uLamp.w = 0 zet het afnemen uit. */
export function lamplit(m,u) {
  const old=m.onBeforeCompile, key=m.customProgramCacheKey(); m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); Object.assign(s.uniforms,u);
    s.vertexShader='varying vec3 vLw;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 lw=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nlw=instanceMatrix*lw;\n#endif\nvLw=(modelMatrix*lw).xyz; }');
    s.fragmentShader='varying vec3 vLw; uniform vec4 uLamp; uniform vec3 uGlowAt, uGlowTo, uGlowC; uniform float uGlow;\n'+s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
      if (uLamp.w>0.) { float d=length(vLw-uLamp.xyz)/uLamp.w, f=1.75/(1.+d*d); reflectedLight.directDiffuse*=f; reflectedLight.directSpecular*=f; }
      if (uGlow>0.) { vec3 L=uGlowAt-vLw; float d=length(L); L/=max(d,.001); totalEmissiveRadiance+=diffuseColor.rgb*uGlowC*uGlow*(.25+max(0.,dot(normal,normalize((viewMatrix*vec4(L,0.)).xyz))))*smoothstep(-.05,.65,dot(-L,uGlowTo))/(1.+d*d*.16); }`); };
  m.customProgramCacheKey=()=>'lamp'+key; return m;
}
/* Verf, hout en plastic in één stof: aGloss boven nul glanst, onder nul geeft het licht. */
export function paintwork(u) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.7 }); m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.vertexShader='attribute float aGloss; varying float vG; varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvG=aGloss; vP=position;');
    s.fragmentShader='uniform sampler2D uGrit; varying float vG; varying vec3 vP;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{ float a=texture2D(uGrit,vec2(vP.x+vP.z,vP.y*.7+vP.z*.3)*.16).r, b=texture2D(uGrit,vec2(vP.x+vP.z*.6,vP.y*4.)*.21).a; diffuseColor.rgb*=1.+(.30*(a-.5)+.22*(b-.5))*step(vG,.05); }').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.74,.18,clamp(vG,0.,1.));').replace('#include <lights_fragment_end>','#include <lights_fragment_end>\ntotalEmissiveRadiance+=diffuseColor.rgb*step(vG,-.01)*-vG*2.6;'); };
  m.customProgramCacheKey=()=>'kamerverf'; return lamplit(m,u);
}
const printed=(u,key,rough,colour)=>{ const m=new THREE.MeshStandardMaterial({ roughness:rough }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader=`varying vec3 vP; ${DUSK}\nfloat bit(vec2 i){ return fract(sin(dot(i,vec2(41.3,289.1)))*43758.5453); }\n`+s.fragmentShader.replace('#include <color_fragment>',`{ ${colour} }`); }; m.customProgramCacheKey=()=>key; return lamplit(m,u); };
// Losse figuurtjes op een raster: driehoek, kronkel, ring of blokje, elk in een eigen kleur.
const SHAPES=`vec2 id=floor(q), f=fract(q)-.5; float r=bit(id), a=r*6.28, k=bit(id+7.); f+=(vec2(bit(id+3.),bit(id+5.))-.5)*.28; f=mat2(cos(a),-sin(a),sin(a),cos(a))*f; float e; if (k<.28) e=max(abs(f.x)*.866+f.y*.5,-f.y)-.13; else if (k<.55) e=max(abs(f.y-.07*sin(f.x*26.))-.032,abs(f.x)-.27); else if (k<.78) e=abs(length(f)-.15)-.042; else e=max(abs(f.x),abs(f.y))-.12; float ink=smoothstep(.014,-.014,e);`;

export function ninetiesRoom(parent,u) {
  const all=new THREE.Group(); parent.add(all); const add=(g,m,cast=false)=>{ const q=new THREE.Mesh(g,m); q.receiveShadow=true; q.castShadow=cast; all.add(q); return q; };
  // Houten vloer.
  add(new THREE.PlaneGeometry(SIDE*2,62).rotateX(-Math.PI/2).translate(0,0,20),printed(u,'vloer',.5,`vec2 q=vP.xz; float lane=floor(q.y/1.25), x=q.x+lane*4.7, board=floor(x/9.); float r=bit(vec2(lane,board)); float g=texture2D(uGrit,vec2(x*.05+r,q.y*.42+r*3.)).r, h=texture2D(uGrit,vec2(x*.22+r,q.y*1.9)).a; vec3 c=mix(hex(122.,72.,40.),hex(176.,116.,66.),r*.55+.45*g); c*=.80+.4*h; float gap=min(abs(fract(q.y/1.25+.5)-.5)*1.25,abs(fract(x/9.+.5)-.5)*9.); c*=.30+.70*smoothstep(.0,.05,gap); diffuseColor.rgb=c;`));
  // Vloerkleed met figuurtjes en een rand.
  const rug=add(new THREE.PlaneGeometry(17,11.4,60,40).rotateX(-Math.PI/2),printed(u,'kleed',.98,`vec2 p=vP.xz, q=p*.52+20.; ${SHAPES} float pile=texture2D(uGrit,p*1.9).a*.6+texture2D(uGrit,p*.35).r*.4; vec3 c=hex(56.,40.,104.); vec3 pick=k<.28?hex(246.,188.,62.):k<.55?hex(64.,206.,190.):k<.78?hex(240.,92.,140.):hex(250.,126.,64.); c=mix(c,pick,ink); vec2 b=vec2(8.5,5.7)-abs(p); float side=min(b.x,b.y); c=mix(hex(60.,196.,182.),c,smoothstep(.42,.46,side)); c=mix(hex(244.,226.,190.),c,smoothstep(.16,.20,side)); if (side<.07*texture2D(uGrit,p*2.7).a) discard; diffuseColor.rgb=c*(.55+.85*pile);`)); rug.position.set(.3,.035,4.0); rug.rotation.y=.10;
  // Behang met een rand, en sterren die in het donker nagloeien.
  const paper=printed(u,'behang',.95,`float w=vNormalP.x!=0.?vP.z:vP.x; vec2 q=vec2(w,vP.y)*.42; vec3 c=mix(hex(74.,104.,176.),hex(64.,90.,160.),step(.5,fract(w*.40))); ${SHAPES} c=mix(c,hex(112.,146.,212.),ink*.5); float y=vP.y; if (y>12.2&&y<14.0) { vec2 g=vec2(fract(w*.36)-.5,(y-13.1)*.36); c=mix(hex(250.,206.,92.),hex(226.,80.,92.),smoothstep(.02,-.02,abs(g.x)*.9+abs(g.y)-.24)); c=mix(hex(244.,240.,226.),c,step(.14,min(y-12.2,14.-y))); } if (y<1.15) c=hex(236.,232.,222.)*(.9+.1*step(.08,abs(y-.98))); diffuseColor.rgb=c*(.90+.2*texture2D(uGrit,vec2(w,y)*.11).r);`); { const old=paper.onBeforeCompile; paper.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='varying vec3 vNormalP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvNormalP=step(.5,abs(normal));'); s.fragmentShader='varying vec3 vNormalP;\n'+s.fragmentShader; }; }
  const X0=1.6, X1=11.0, Y0=7.0, Y1=17.4, wall=[]; const sheet=(w,h,x,y)=>wall.push(new THREE.PlaneGeometry(w,h).translate(x,y,BACK)); sheet(SIDE+X0,TOP,(X0-SIDE)/2,TOP/2); sheet(SIDE-X1,TOP,(X1+SIDE)/2,TOP/2); sheet(X1-X0,Y0,(X0+X1)/2,Y0/2); sheet(X1-X0,TOP-Y1,(X0+X1)/2,(TOP+Y1)/2); for (const s of [-1,1]) wall.push(new THREE.PlaneGeometry(62,TOP).rotateY(-s*Math.PI/2).translate(s*SIDE,TOP/2,20)); for (const g of wall) add(g,paper); add(new THREE.PlaneGeometry(SIDE*2,62).rotateX(Math.PI/2).translate(0,TOP,20),new THREE.MeshStandardMaterial({ color:'#6a70a8',roughness:1 }));
  // Uitzicht: daken en een paar verlichte ramen onder de avondlucht.
  const view=new THREE.Mesh(new THREE.PlaneGeometry(30,24).translate(6,12,BACK-5),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 vP; ${DUSK} float bit(vec2 i){ return fract(sin(dot(i,vec2(41.3,289.1)))*43758.5453); } float roofs(float x,float w,float s){ float i=floor(x/w), f=fract(x/w)-.5; return (bit(vec2(i,s))-.5)*.9+max(0.,.5-abs(f))*w*.50+step(abs(f-.22),.05)*.9; }
    void main(){ vec2 p=vP.xy; vec3 c=heaven(normalize(vec3((p.x-6.)*.05,(p.y-8.6)*.055,-1.))); float a=p.y-8.6-roofs(p.x,3.1,2.); c=mix(hex(92.,64.,120.),c,smoothstep(-.03,.03,a)); a=p.y-7.3-roofs(p.x+1.,4.3,5.); vec3 near=hex(40.,32.,72.); vec2 g=vec2(p.x*1.1,p.y*1.0), id=floor(g), f=abs(fract(g)-.5); near=mix(near,hex(255.,190.,96.),step(max(f.x*1.2,f.y),.27)*step(.72,bit(id))*step(p.y,7.6)); c=mix(near,c,smoothstep(-.03,.03,a)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); all.add(view);
  // Dekbed met vlakken; de vorm golft en hangt over de rand.
  const quilt=new THREE.BoxGeometry(17.2,2.6,7.9,64,8,34); { const P=quilt.attributes.position; for (let i=0; i<P.count; i++) { let x=P.getX(i), y=P.getY(i), z=P.getZ(i); const e=Math.min(1,(8.6-Math.abs(x))/.8,(3.95-Math.abs(z))/.8), k=Math.sqrt(Math.max(0,1-(1-Math.max(0,e))**2)); if (y>0) y-=(1-k)*.55; const w=.07*Math.sin(x*1.1+z*1.7)+.05*Math.sin(x*2.3-z*1.1); if (y>0) y+=w*k; else if (y<-1.2) y+=.16*Math.sin(x*1.9)+.1*Math.sin(x*4.1); if (Math.abs(z)>3.9) z+=Math.sign(z)*.14*Math.sin(x*2.6+y)*(1.3-y)/2.6; P.setXYZ(i,x,y,z); } quilt.computeVertexNormals(); quilt.translate(-.4,3.35,-6.55); }
  add(quilt,printed(u,'dekbed',.96,`vec2 g=vec2(vP.x*.40,(vP.z+vP.y*.9)*.40)+30., i=floor(g), f=fract(g)-.5; float r=bit(i); vec3 c=r<.25?hex(232.,86.,92.):r<.5?hex(62.,120.,200.):r<.75?hex(248.,196.,84.):hex(70.,178.,160.); float m=bit(i+4.), d=m<.4?length(f)-.27:m<.7?abs(f.x+f.y)*.7-.10:max(abs(f.x),abs(f.y))-.20; c=mix(c,hex(246.,238.,222.),smoothstep(.012,-.012,d)); c*=.72+.28*smoothstep(.0,.04,.5-max(abs(f.x),abs(f.y))); diffuseColor.rgb=c*(.80+.4*texture2D(uGrit,vP.xz*.9).a);`),true);
  const paint=paintwork(u); add(bake((g,T)=>{ const { box,ball,rod,disc,curve,plate,ring,group }=T;
    // Bed: omranding, hoofdeinde, kussen en lade eronder.
    box(g,'#c98d52',-.4,1.25,-6.6,16.8,1.9,7.2,.12); box(g,'#b97d45',-9.3,3.6,-6.6,.45,6.0,8.0,.16); box(g,'#b97d45',8.5,2.7,-6.6,.45,4.3,8.0,.16); for (const x of [-4.6,3.6]) { box(g,'#d9a064',x,1.2,-2.96,7.6,1.35,.12,.05); ball(g,'#f2c14e',x,1.25,-2.82,.17); } const c=ball(g,'#f4ead4',-7.2,4.95,-6.6,1.55,.52,2.9); c.rotation.z=.12;
    // Raam: kozijn, vensterbank en gordijnen.
    const W='#f1ece0', mx=(X0+X1)/2, my=(Y0+Y1)/2; for (const x of [X0,X1]) box(g,W,x,my,BACK,.5,Y1-Y0+.5,.7,.08); for (const y of [Y0,Y1]) box(g,W,mx,y,BACK,X1-X0+.5,.5,.7,.08); box(g,W,mx,my,BACK-.1,.28,Y1-Y0,.3); box(g,W,mx,Y0+6.6,BACK-.1,X1-X0,.28,.3); box(g,W,mx,Y0-.15,BACK+.55,X1-X0+1.4,.26,1.5,.08); rod(g,'#d8a24a',[X0-2.4,Y1+1.1,BACK+.8],[X1+2.4,Y1+1.1,BACK+.8],.12);
    for (const [x,s] of [[X0-1.0,1],[X1+1.0,-1]]) { const pts=[]; for (let i=0; i<=26; i++) pts.push([(i/26-.5)*3.0,.24*Math.sin(i*1.25)+.05*Math.sin(i*3.1)]); const outline=[...pts.map(([a,b])=>[a,b+.06]),...pts.slice().reverse().map(([a,b])=>[a,b-.06])], m=plate(g,'#e0605c',outline,12.4,0); m.rotation.x=Math.PI/2; m.position.set(x,Y1-5.2,BACK+.85); box(g,'#f2c14e',x+s*.1,Y1-7.6,BACK+.86,2.9,.4,.82,.1); }
    // Nachtkastje met de schemerlamp en een glaasje.
    box(g,'#c98d52',-13.0,2.6,1.6,3.4,5.0,3.6,.14); box(g,'#dca768',-13.0,5.2,1.6,3.8,.3,4.0,.1); for (const y of [1.4,3.5]) { box(g,'#e2b074',-13.0,y,3.44,2.9,1.7,.12,.05); ball(g,'#3aa7a0',-13.0,y,3.58,.19); } shine(ball(g,'#3aa7a0',-12.6,6.05,1.6,.85,.75,.85),.7); rod(g,'#e8d9b8',[-12.6,6.6,1.6],[-12.6,7.3,1.6],.13); shine(disc(g,'#ffc978',-12.6,8.35,1.6,1.75,2.2,1.05,26),-.85); ring(g,'#c9733a',-12.6,7.27,1.6,1.75,.07).rotation.x=Math.PI/2;
    // Speelgoedkist met blokken ernaast.
    box(g,'#3f74b8',12.0,1.65,-1.2,4.4,3.1,3.0,.14); box(g,'#4f86cc',12.0,3.36,-1.2,4.7,.42,3.3,.14); for (const x of [10.6,13.4]) box(g,'#f2c14e',x,1.7,.34,.5,3.0,.12,.05); box(g,'#f2c14e',12.0,2.7,.36,.9,.7,.16,.06);
    for (const [x,y,z,a,k] of [[9.0,.45,1.6,.3,'#e2544c'],[9.95,.45,2.4,-.4,'#f2b93c'],[9.45,1.34,2.0,.8,'#3aa65a'],[-8.6,.45,-.9,.5,'#3aa7a0']]) { const b=box(g,k,x,y,z,.88,.88,.88,.10); b.rotation.y=a; }
    // Kleurpotloden, cassettebandjes en een tol.
    for (const [x,z,a,k] of [[-5.9,3.0,.5,'#e2453c'],[-5.3,4.5,-.3,'#f4b52e'],[-6.6,4.1,1.2,'#3aa65a'],[5.6,6.7,2.3,'#e86aa8'],[6.3,5.6,.9,'#2f8fd0']]) { const p=group(g,x,.16,z); p.rotation.y=a; rod(p,k,[-.85,0,0],[.62,0,0],.095); disc(p,'#f3d9ae',.77,0,0,.095,.30,.025,8).rotation.z=-Math.PI/2; disc(p,k,.935,0,0,.03,.05,.004,6).rotation.z=-Math.PI/2; }
    for (const [x,y,z,a,k] of [[5.3,.15,2.6,.35,'#f0862e'],[5.5,.41,2.5,-.15,'#4fb7c9'],[6.9,.15,3.5,-.7,'#e86aa8']]) { const t=group(g,x,y,z); t.rotation.y=a; shine(box(t,'#2c2a3a',0,0,0,1.06,.25,.68,.05),.5); box(t,k,0,.128,-.05,.92,.012,.42); box(t,'#f4efe2',0,.138,-.05,.56,.010,.17); for (const s of [-1,1]) disc(t,'#2c2a3a',s*.19,.150,-.05,.058,.008,.058,10); }
    { const t=group(g,-5.0,0,6.4); t.rotation.z=.42; shine(disc(t,'#e2453c',0,.50,0,.05,.55,.62,18),.6); shine(disc(t,'#f4b52e',0,.84,0,.62,.14,.50,18),.6); rod(t,'#f4efe2',[0,.9,0],[0,1.35,0],.07); }
    // Stapel boeken waar de spelcomputer tegen leunt.
    for (const [w,h,d,y,a,k] of [[3.1,.34,2.1,.20,.05,'#2f8f86'],[2.8,.28,1.95,.51,-.06,'#e2664c'],[2.6,.30,1.8,.80,.03,'#f0c04a']]) { const b=group(g,.15,y,1.42); b.rotation.y=a; box(b,k,0,0,0,w,h,d,.04); box(b,'#f2e9d4',.05,0,.03,w-.04,h*.62,d-.01); box(b,k,-w/2+.03,0,0,.06,h,d); }
    // Nagloeisterren op de muur, en een tekening.
    for (let i=0; i<11; i++) { const s=[]; for (let k=0; k<10; k++) { const a=k*Math.PI/5+rnd(i*3), r=(k%2?.17:.40)*(.7+.5*rnd(i)); s.push([Math.sin(a)*r,Math.cos(a)*r]); } const m=shine(plate(g,'#b9f0a0',s,.03,0),-.16); m.position.set(-13+rnd(i*5.1)*13.0,15.4+6.5*rnd(i*7.7),BACK+.05); }
    const d=group(g,-4.6,9.5,BACK+.06); d.rotation.z=-.05; box(d,'#f4efe0',0,0,0,4.0,2.9,.04); box(d,'#5aa84c',0,-1.05,.03,3.8,.6,.02); disc(d,'#f4b52e',1.25,.75,.03,.42,.02,.42,16).rotation.x=Math.PI/2; box(d,'#d9574a',-.5,-.25,.03,1.1,1.0,.02); const rf=plate(d,'#4a6fc0',[[-.75,0],[.75,0],[0,.75]],.02,0); rf.position.set(-.5,.25,.035); box(d,'#7a4a2c',-.5,-.5,.045,.3,.5,.02); for (const x of [-1.9,1.9]) { const t=box(d,'#f2dc8a',x,1.38,.05,.7,.26,.02); t.rotation.z=x>0?-.7:.7; }
  }),paint,true);
  return { all,paint };
}

/* De spelcomputer. De voorkant ligt op z = 0, de onderkant op y = 0; zet hem schuin met rotation.x. SCREEN is het midden van het schermpje. */
export const SCREEN=V(-.10,.80,.03);
export function handheld(parent,u,paint) {
  const all=new THREE.Group(), lip=(w,h,p,n=36)=>Array.from({ length:n },(_,i)=>{ const a=i/n*Math.PI*2, c=Math.cos(a), s=Math.sin(a), e=2/p; return [Math.sign(c)*Math.abs(c)**e*w,Math.sign(s)*Math.abs(s)**e*h]; }); parent.add(all);
  const body=new THREE.Mesh(bake((g,{ plate,disc,box,curve,rod,ball,ring,group })=>{ const G='#aeb0b8', at=(m,x,y,z)=>{ m.position.set(x,y,z); return m; };
    shine(at(plate(g,G,lip(1.28,.76,3.4),.26,.07),0,.78,-.25),.12); at(plate(g,'#8d9099',lip(1.22,.70,3.4),.10,.02),0,.78,-.41); shine(at(plate(g,'#2b2c3a',lip(.63,.55,6),.03,.012),-.10,.80,-.005),.75);
    // Draaiknop links, met ribbels.
    shine(at(disc(g,'#4a4c5a',0,0,0,.225,.09,.205,22),-.98,.95,.015),.3).rotation.x=Math.PI/2; for (let i=0; i<14; i++) { const a=i/14*Math.PI*2, m=box(g,'#343644',-.98+Math.cos(a)*.208,.95+Math.sin(a)*.208,.02,.034,.034,.085); m.rotation.z=a; } at(disc(g,'#f2c14e',0,0,0,.028,.02,.028,8),-.90,1.06,.065).rotation.x=Math.PI/2;
    for (let i=0; i<3; i++) shine(at(disc(g,'#35b8aa',0,0,0,.098,.09,.088,18),.86+i*.075,1.16-i*.285,.02),.55).rotation.x=Math.PI/2; for (let i=0; i<2; i++) { const m=shine(box(g,'#5c5f6e',-.98,.42-i*.13,.0,.26,.062,.06,.03),.3); m.rotation.z=.25; }
    for (let i=0; i<5; i++) { const m=box(g,'#6d707b',.72+i*.085,.28+i*.02,-.012,.030,.20,.02); m.rotation.z=-.35; } shine(at(disc(g,'#5a2030',0,0,0,.030,.03,.026,8),.62,1.28,.0),.6).rotation.x=Math.PI/2;
    // Draaglus en een sticker van een kind.
    curve(g,'#e86a5c',[[1.16,1.22,-.18],[1.42,1.42,-.14],[1.72,1.18,.02],[1.86,.66,.14],[1.66,.26,.10],[1.46,.44,-.02],[1.50,.92,-.10],[1.20,1.16,-.18]],.045); const s=[]; for (let k=0; k<10; k++) { const a=k*Math.PI/5+.2, r=k%2?.055:.125; s.push([Math.sin(a)*r,Math.cos(a)*r]); } at(plate(g,'#ffd45e',s,.012,0),-.76,1.33,-.012);
  }),paint); body.castShadow=body.receiveShadow=true; all.add(body);
  const k={ uOn:{ value:0 },uTime:u.uTime,uGrit:u.uGrit }, glass=new THREE.Mesh(new THREE.PlaneGeometry(1.00,.84),new THREE.ShaderMaterial({ uniforms:k,vertexShader:'varying vec2 q; varying vec3 vV; void main(){ q=uv-.5; vec4 e=modelMatrix*vec4(position,1.); vV=e.xyz-cameraPosition; gl_Position=projectionMatrix*viewMatrix*e; }',fragmentShader:`varying vec2 q; varying vec3 vV; uniform float uOn, uTime; uniform sampler2D uGrit; ${HEX}
    void main(){ vec2 p=q*vec2(1.19,1.), b=abs(q)-vec2(.455,.45); float e=length(max(b,0.))-.045; if (e>0.) discard; vec3 v=normalize(vV); float s=p.x*.8+p.y+v.x*.6+v.y*.4; vec3 off=hex(30.,34.,40.)+hex(96.,104.,190.)*(.55*smoothstep(-.20,.10,s)*smoothstep(.42,.16,s)+.25*smoothstep(.45,.50,s)*smoothstep(.62,.55,s)); off+=hex(255.,180.,110.)*.16*smoothstep(.5,-.3,p.x+p.y*.3);
      vec2 g=floor(p*44.)/44.; float r=max(abs(g.x)*.86,abs(g.y)), w=fract(r*3.6-uTime*.55); vec3 on=mix(hex(40.,170.,160.),hex(150.,246.,214.),smoothstep(.0,.9,w)); on=mix(on,hex(244.,255.,236.),smoothstep(.30,.02,r)); vec2 cell=abs(fract(p*44.)-.5); on*=.86+.14*step(max(cell.x,cell.y),.42); on*=1.15;
      gl_FragColor=vec4(mix(off,on,uOn),1.);\n#include <colorspace_fragment>\n}` })); glass.position.set(SCREEN.x,SCREEN.y,.034); all.add(glass);
  return { all,body,on:k.uOn };
}

/* Waar de wezentjes in de kamer kunnen staan, van dichtbij de spelcomputer naar ver weg. Gegarandeerd los van elkaar en van de meubels. */
export function roomSpots(step=.56) {
  const out=[], boxes=[[-9.8,9.0,-11,-2.45],[-15,-10.9,-.6,3.9],[9.4,14.6,-3.0,.6],[8.3,10.7,.9,3.1],[-9.3,-7.9,-1.6,-.2],[-7.6,-4.5,2.3,5.1],[-5.7,-4.3,5.7,7.1],[4.7,7.5,1.9,4.1],[5.0,7.0,5.0,7.4],[-1.75,1.95,.2,3.75]], tops=[[-5.6,7.9,-10.0,-3.3,4.66],[9.9,14.1,-2.6,.2,3.58],[2.4,10.2,-10.6,-10.1,6.99],[-15,-14.0,.2,3.2,5.36]];
  const grid=(x0,x1,z0,z1,y,ok)=>{ let j=0; for (let z=z0; z<=z1; z+=step*.88,j++) for (let x=x0+(j%2)*step/2; x<=x1; x+=step) { const i=out.length+j*7, a=x+(rnd(i*3.1)-.5)*step*.20, b=z+(rnd(i*5.3)-.5)*step*.16; if (ok(a,b)) out.push([a,y,b,Math.hypot(a*.92,(b-4.6)*1.05)+y*.9]); } };
  grid(-14.5,14.5,-10.6,16.5,.03,(x,z)=>!boxes.some(([a,b,c,d])=>x>a-.28&&x<b+.28&&z>c-.28&&z<d+.28)); for (const [a,b,c,d,y] of tops) grid(a,b,c,d,y,()=>true);
  return out.sort((a,b)=>a[3]-b[3]);
}
