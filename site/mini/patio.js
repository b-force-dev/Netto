/* Een binnenplaats aan de Middellandse Zee: gestuukte muren, tegelvloer, een blauwe deur, bougainville en een citroenboom, met het dorp erachter.
   Maten in meters, vloer op y=0. Het water staat op uLevel en is eerst een plas, dan een bad, dan een zee. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, ripples } from './optics.js';
import { mirror } from './mirror.js';

export const KEY=V(-.44,.74,.51).normalize(), WALL=2.55, X=2.0, BACK=-1.5; // muurhoogte, halve breedte en plek van de achtermuur
const mix=(a,b,k)=>a+(b-a)*k;
export const shared=()=>({ uSun:{ value:KEY },uTime:{ value:0 },uLevel:{ value:0 },uPlas:{ value:0 },uSea:{ value:0 },uGrit:{ value:grit() },uWave:{ value:ripples() } });
export const SKY=`uniform vec3 uSun; uniform float uTime; uniform sampler2D uGrit; ${HEX}
  vec3 haze(vec3 d){ return hex(206.,230.,238.); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.); vec3 c=mix(haze(d),hex(120.,190.,230.),smoothstep(.0,.20,h)); c=mix(c,hex(38.,116.,196.),smoothstep(.12,.62,h)); c=mix(c,hex(20.,78.,160.),smoothstep(.55,1.,h));
    vec2 p=d.xz/(h+.22); float a=texture2D(uGrit,p*.060+vec2(uTime*.0012,.35)).r, b=texture2D(uGrit,p*.21+vec2(uTime*.002,0.)).g; float k=smoothstep(.56,.78,a+.38*(b-.5))*smoothstep(.02,.10,h); c=mix(c,mix(hex(214.,226.,238.),hex(255.,252.,244.),smoothstep(.58,.86,a+.3*(b-.5))),k*.88);
    float s=max(dot(d,uSun),0.); return c+hex(255.,236.,200.)*(pow(s,10.)*.25+pow(s,400.)*3.); }`;
export const RELIEF='vec3 relief(vec3 N,vec3 p,float h){ vec3 a=dFdx(p), b=dFdy(p); float u=dFdx(h), v=dFdy(h); vec3 r=cross(b,N), s=cross(N,a); float t=dot(a,r); return normalize(abs(t)*N-sign(t)*(u*r+v*s)); }';
export const CAUSTIC='float caustic(vec2 p){ vec2 a=texture2D(uWave,p*.42+uTime*vec2(.020,.013)).rg-.5, b=texture2D(uWave,p*.42*mat2(.8,.6,-.6,.8)-uTime*vec2(.017,.021)).rg-.5; float q=length(a+b)*3.2; return pow(clamp(1.-q,0.,1.),3.)*2.2; }';

/* ---------- muren en vloer ---------- : één vorm; de shader tekent stucwerk, bakstenen plekken en tegels. aKind: 0 oker, 1 witkalk, 2 vloer. */
function shell() {
  const L=[], box=(x0,x1,y0,y1,z0,z1,kind)=>L.push([new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0).translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),[kind,0,0]]);
  box(-X-.3,X+.3,0,WALL,BACK-.3,BACK,0); box(-X-.3,-X,0,WALL,BACK,5.2,1); box(X,X+.3,0,WALL,BACK,5.2,1); box(-X-.3,X+.3,-.2,0,BACK,5.2,2);
  return join(L);
}
export function walls(parent,u) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.93 });
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vW, vM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz; vM=normal;');
    s.fragmentShader=`varying vec3 vW, vM; uniform sampler2D uGrit, uWave; uniform float uTime, uLevel, uPlas; float lift, sheen; vec2 step_=vec2(0.); ${HEX} float worn(vec2 q){ return texture2D(uGrit,q*.09+.6).r*.7+texture2D(uGrit,q*.23).r*.45+.16*(texture2D(uGrit,q*.83+.3).g-.5)+.07*(texture2D(uGrit,q*1.9).g-.5); } ${CAUSTIC} ${RELIEF}\n`+s.fragmentShader.replace('#include <color_fragment>',`float kind=vColor.r; vec2 q=abs(vM.y)>.5?vW.xz:abs(vM.x)>.5?vW.zy:vW.xy; float a=texture2D(uGrit,q*.23).r, b=texture2D(uGrit,q*.83+.3).g, e=texture2D(uGrit,q*3.1).a, g=texture2D(uGrit,q*.09+.6).r; vec3 c; sheen=0.;
      if (kind>1.5) { vec2 t=vW.xz/.26, id=floor(t), f=fract(t)-.5, n=abs(f); float r=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), corner=.5-n.x+.5-n.y, gap=min(.5-max(n.x,n.y),abs(corner-.20)*.7), dot_=step(corner,.20); c=mix(hex(172.,86.,56.),hex(214.,130.,88.),r*.75+.35*(b-.3)); c=mix(c,mix(hex(28.,92.,140.),hex(48.,128.,164.),r),dot_); float seam=smoothstep(.030,.012,gap); c=mix(c,hex(196.,176.,150.),seam*.8); c*=.80+.30*e; lift=-.006*seam+.0015*e; c*=1.-.25*smoothstep(.45,.75,g)*(1.-dot_); sheen=.25*(1.-seam); }
      else { c=kind<.5?mix(hex(214.,132.,78.),hex(236.,172.,112.),a*.9+.3*(b-.5)):mix(hex(226.,214.,192.),hex(248.,240.,224.),a*.9+.3*(b-.5)); c=mix(c,kind<.5?hex(246.,206.,156.):hex(255.,250.,238.),.55*smoothstep(.54,.70,b*.6+a*.5)); lift=.010*a+.004*b;
        // Waar het stuc eraf is, komt baksteen tevoorschijn.
        float edge=worn(q), off=smoothstep(.684,.698,edge); step_=vec2(worn(q+vec2(.007,0.)),worn(q+vec2(0.,.007))); step_=-.013*(smoothstep(.672,.708,step_)-smoothstep(.672,.708,edge))/.007; if (off>0.) { vec2 k=vec2(q.x/.27,q.y/.085); k.x+=.5*mod(floor(k.y),2.); vec2 j=fract(k); float mortar=max(smoothstep(.05,.02,min(j.x,1.-j.x)),smoothstep(.14,.06,min(j.y,1.-j.y))), r=fract(sin(dot(floor(k),vec2(12.9898,78.233)))*43758.5453); vec3 z=mix(mix(hex(166.,88.,60.),hex(206.,140.,98.),r),hex(204.,184.,154.),mortar); c=mix(c,z*(.75+.4*e),off); lift=mix(lift,-.003*mortar,off); } c*=1.-.35*smoothstep(.700,.676,edge)*smoothstep(.640,.690,edge)*0.;
        c*=.88+.16*e; c=mix(c,c*hex(196.,190.,170.),.6*smoothstep(.55,.0,vW.y+.4*(a-.5))); c*=1.-.22*smoothstep(.42,.60,texture2D(uGrit,vec2(q.x*.9,q.y*.05)).r)*smoothstep(1.2,2.5,vW.y); }
      float under=smoothstep(uLevel+.004,uLevel-.004,vW.y)*step(.001,uLevel), damp_=smoothstep(uLevel+.16+.10*(b-.5),uLevel+.02,vW.y)*step(.012,uLevel); c*=1.-.34*max(damp_,under); sheen=max(sheen,.55*damp_); c*=1.+under*1.15*caustic(vW.xz+vW.y*vec2(.5,.7))*smoothstep(.0,.12,uLevel); diffuseColor.rgb=c;`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(roughness-sheen,.2,1.);').replace('#include <normal_fragment_maps>','normal=relief(normal,-vViewPosition,lift); if (vColor.r<1.5) normal=normalize(normal-(viewMatrix*vec4((abs(vM.x)>.5?vec3(0.,0.,1.):vec3(1.,0.,0.))*step_.x+vec3(0.,step_.y,0.),0.)).xyz);'); };
  const o=new THREE.Mesh(shell(),m); o.receiveShadow=o.castShadow=true; parent.add(o); return o;
}

/* ---------- spullen ---------- */
export const TUB={ r0:.32,r1:.385,h:.30,z:.10 }, LINE=2.06;
export const litres=y=>{ const { r0,r1,h }=TUB, r=mix(r0,r1,y/h); return Math.PI*y*(r0*r0+r0*r+r*r)/3*1000; }; // zoveel zit er in de teil tot hoogte y
export const FULL=litres(TUB.h-.012);
export const tub=()=>bake((g,{ lathe,ring,ball,curve })=>{ const { r0,r1,h }=TUB, Z='#a9b7be'; shine(lathe(g,Z,[[0,.012],[r0-.01,.012],[r0,0],[mix(r0,r1,.32),h*.32],[mix(r0,r1,.34)+.007,h*.35],[mix(r0,r1,.40),h*.39],[mix(r0,r1,.68),h*.67],[mix(r0,r1,.7)+.007,h*.70],[mix(r0,r1,.76),h*.74],[r1,h],[r1+.012,h+.008],[r1+.010,h+.022],[r1-.006,h+.020],[r1-.010,h-.004],[r0-.012,.022],[0,.022]],56),.62);
  for (const s of [-1,1]) { shine(curve(g,'#8f9ea6',[[s*(r1+.006),h-.05,-.075],[s*(r1+.045),h-.035,-.06],[s*(r1+.052),h-.03,0],[s*(r1+.045),h-.035,.06],[s*(r1+.006),h-.05,.075]],.0085),.7); for (const z of [-.075,.075]) ball(g,'#8f9ea6',s*(r1-.004),h-.05,z,.012); } });
export const bottle=()=>bake((g,{ lathe })=>{ shine(lathe(g,'#ffffff',[[0,0],[.036,0],[.0405,.006],[.0415,.02],[.0415,.185],[.038,.205],[.024,.235],[.0155,.255],[.0145,.292],[.0170,.294],[.0170,.304],[.0135,.305]],28),1); });
export const cork=()=>bake((g,{ disc,curve })=>{ disc(g,'#f2ece0',0,.312,0,.0125,.020,.0145,16); curve(g,'#8b949a',[[-.016,.285,0],[-.019,.300,0],[-.013,.322,0],[0,.326,0],[.013,.322,0],[.019,.300,0],[.016,.285,0]],.0014); });
export const wood=()=>bake((g,{ box,rod,curve,ball,lathe,disc,ring,mesh,group })=>{
  const DOOR='#2f8f9c', DARK='#1f6d7c', STONE='#e6d3b2', IRON='#2b2b30', POT='#c26a42';
  // Deur met stenen boog.
  const d=group(g,-1.02,0,BACK); const arch=(w,h,n=18)=>[[-w,0],[-w,h],...Array.from({ length:n+1 },(_,i)=>{ const a=Math.PI-i/n*Math.PI; return [Math.cos(a)*w,h+Math.sin(a)*w*.72]; }),[w,h],[w,0]];
  { const s=new THREE.Shape(arch(.60,1.44).map(p=>new THREE.Vector2(...p))); s.holes.push(new THREE.Path(arch(.455,1.44).reverse().map(p=>new THREE.Vector2(...p)))); mesh(d,new THREE.ExtrudeGeometry(s,{ depth:.085,bevelEnabled:true,bevelSize:.010,bevelThickness:.010,bevelSegments:2 }),STONE); const f=new THREE.Shape(arch(.46,1.44).map(p=>new THREE.Vector2(...p))); mesh(d,new THREE.ShapeGeometry(f,16).translate(0,0,.006),DARK); }
  for (let i=0; i<7; i++) { const x=-.39+i*.13, h=1.42+Math.sqrt(Math.max(0,1-(x/.455)**2))*.455*.72-.03; box(d,i%2?DOOR:'#36a0ab',x,h/2+.02,.022,.122,h,.03,.008); } for (const y of [.42,1.28]) { box(d,DARK,0,y,.045,.86,.075,.022,.006); for (let i=0; i<6; i++) ball(d,IRON,-.36+i*.144,y,.060,.011); } shine(rod(d,'#c9a257',[.33,.92,.05],[.33,.92,.09],.012),.7); shine(ball(d,'#d9b266',.33,.92,.105,.030),.8); box(g,'#d9c5a2',-1.02,.045,BACK+.16,1.32,.09,.34,.02);
  // Raam met luiken en een bloembak.
  const w=group(g,1.02,1.36,BACK); box(w,STONE,0,0,.02,.66,.90,.07,.012); box(w,'#28455c',0,0,.058,.50,.74,.01); for (const x of [-.13,.13]) for (const y of [-.19,.18]) shine(box(w,'#3f6a86',x,y,.065,.215,.33,.006),.95); for (const x of [-.255,0,.255]) box(w,'#f3ead8',x,0,.072,.032,.76,.024,.005); for (const y of [-.375,0,.375]) box(w,'#f3ead8',0,y,.072,.52,.030,.024,.005); box(w,STONE,0,-.475,.07,.80,.055,.17,.012);
  for (const s of [-1,1]) { const l=group(w,s*.505,0,.05); l.rotation.y=-s*.16; for (const x of [-.135,.135]) box(l,DOOR,x,0,0,.045,.84,.034,.006); for (const y of [-.40,0,.40]) box(l,DOOR,0,y,0,.30,.05,.034,.006); for (let i=0; i<18; i++) if (i!==9) { const b=box(l,DARK,0,-.36+i*.0415,0,.235,.036,.010); b.rotation.x=.55; } }
  box(w,POT,0,-.385,.135,.62,.13,.15,.018);
  // Dakpannen op de muren.
  const tile=(x,y,z,turn,k)=>{ const t=mesh(g,new THREE.CylinderGeometry(.082,.098,.46,10,1,true,0,Math.PI),['#c8683f','#b85a36','#d57c4d','#c97250'][k%4],x,y,z); t.rotation.order='YXZ'; t.rotation.set(Math.PI/2-.30,turn,0); t.rotation.z=Math.PI/2; return t; };
  for (let i=0; i<24; i++) tile(-X-.22+i*.193,WALL+.075+.008*rnd(i),BACK-.08,0,Math.floor(rnd(i*3)*4)); for (const s of [-1,1]) for (let i=0; i<30; i++) tile(s*(X+.08),WALL+.075+.008*rnd(i+40),BACK+.12+i*.193,-s*Math.PI/2,Math.floor(rnd(i*5+s)*4));
  box(g,'#e9d3ad',0,WALL-.005,BACK-.10,X*2+.6,.05,.46,.01); for (const s of [-1,1]) box(g,'#e9d3ad',s*(X+.10),WALL-.005,1.8,.46,.05,6.6,.01);
  // Potten.
  const pot=(x,z,s,c=POT)=>{ const p=group(g,x,0,z); p.scale.setScalar(s); lathe(p,c,[[0,0],[.20,0],[.225,.03],[.29,.30],[.305,.42],[.335,.43],[.340,.50],[.300,.505],[.285,.44],[0,.44]],36); disc(p,'#4a3526',0,.445,0,.28,.02); return p; };
  pot(-1.52,-.62,.92); pot(1.60,-1.02,.70,'#b85f3a'); pot(1.26,-1.20,.44,'#d5cbb8'); pot(1.70,-.50,.40,'#3b8b98'); pot(-.30,-1.30,.36,'#c9774c');
  // Stam van de citroen en van de bougainville.
  curve(g,'#7b6248',[[-1.52,.38,-.62],[-1.50,.70,-.61],[-1.55,1.02,-.60],[-1.52,1.32,-.60]],.024); for (const [x,y,z] of [[-1.80,1.55,-.52],[-1.30,1.62,-.70],[-1.50,1.72,-.36],[-1.62,1.70,-.86]]) curve(g,'#7b6248',[[-1.53,1.18,-.60],[(x-1.53)/2,(y+1.2)/2+.04,(z-.6)/2],[x,y,z]],.012);
  for (const p of [[[1.60,.30,-1.02],[1.68,.9,-1.20],[1.60,1.5,-1.36],[1.74,2.1,-1.38],[1.55,2.6,-1.40],[1.1,2.72,-1.42]],[[1.62,.30,-1.04],[1.78,.8,-1.22],[1.80,1.6,-1.34],[1.88,2.2,-1.30],[1.92,2.7,-1.0]]]) curve(g,'#80684f',p,.018);
  // Kruk met een mandje knijpers.
  { const k=group(g,1.12,0,.02); k.rotation.y=.4; shine(disc(k,'#c08a55',0,.43,0,.165,.035,.17,32),.15); for (let i=0; i<4; i++) { const a=i/4*tau+.78; rod(k,'#a8743f',[Math.cos(a)*.11,.42,Math.sin(a)*.11],[Math.cos(a)*.17,0,Math.sin(a)*.17],.014); } for (let i=0; i<4; i++) { const a=i/4*tau+.78, b=a+tau/4; rod(k,'#a8743f',[Math.cos(a)*.146,.17,Math.sin(a)*.146],[Math.cos(b)*.146,.17,Math.sin(b)*.146],.009); } lathe(k,'#d8b27c',[[0,.45],[.082,.45],[.105,.53],[.112,.535],[.100,.535],[.078,.465],[0,.465]],28); for (let i=0; i<12; i++) { const a=i*2.4, r=.018+.05*rnd(i); const b=box(k,i%3?'#e3c08c':'#d9a066',Math.cos(a)*r,.515+.02*rnd(i*3),Math.sin(a)*r,.012,.072,.010,.002); b.rotation.set(rnd(i)*1.4-.7,a,rnd(i*7)*1.6-.8); } }
  // Waslijn: van muur tot muur, met een zakje in het midden.
  for (const s of [-1,1]) { shine(ring(g,'#4a4d55',s*(X-.035),LINE+.115,0,.022,.006),.6).rotation.y=.4; shine(rod(g,'#4a4d55',[s*X,LINE+.115,0],[s*(X-.02),LINE+.115,0],.008),.6); }
});
export const lineAt=x=>LINE+.115*Math.min(1,Math.max(0,(Math.abs(x)-.16)/(X-.2)))**1.08;
export const cord=()=>bake((g,{ curve })=>{ curve(g,'#f4ecd8',Array.from({ length:25 },(_,i)=>{ const x=mix(-X+.05,X-.05,i/24); return [x,lineAt(x),0]; }),.0045); });
export const peg=()=>bake((g,{ box,ring })=>{ for (const s of [-1,1]) { const b=box(g,s>0?'#dcb680':'#cfa66e',0,-.006,s*.007,.0125,.082,.0085,.002); b.rotation.x=s*.075; } shine(ring(g,'#9aa3a8',0,.008,0,.0095,.0022),.8); });

/* ---------- blad en bloem ---------- : losse blaadjes die schaduw geven en een beetje bewegen. */
function leaf(long,wide,fold) { const p=[[0,0,0],[-wide,fold,long*.42],[0,0,long*.45],[wide,fold,long*.42],[0,-fold*.4,long]], g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p.flat(),3)); g.setIndex([0,2,1,0,3,2,1,2,4,2,3,4]); g.computeVertexNormals(); return g; }
function bract() { const L=[]; for (let i=0; i<3; i++) L.push([leaf(.030,.0165,.007).rotateX(-.75).rotateY(i/3*tau),[1,1,1]]); L.push([new THREE.OctahedronGeometry(.0042).translate(0,.010,0),'#fff6c8']); return join(L); }
export function greenery(parent,u) {
  const o=new THREE.Object3D(), tint=new THREE.Color(), green=['#4f8a3c','#6aa348','#3f7634','#86b557'], pink=['#d92f86','#c21f74','#ef5a9f','#e2408f','#f07ab0'], lush=['#3f7f3a','#5a9c44','#2f6a34','#79b04e'];
  const sway=c=>{ const m=new THREE.MeshStandardMaterial({ vertexColors:c,side:2,roughness:.66 }); m.onBeforeCompile=s=>{ s.uniforms.uTime=u.uTime; s.uniforms.uSun=u.uSun; s.vertexShader='uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\n transformed.xz+=.0045*sin(uTime*1.7+instanceMatrix[3].xy*7.+instanceMatrix[3].z*9.);\n#endif'); s.fragmentShader='uniform vec3 uSun;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n{ vec3 L=normalize((viewMatrix*vec4(uSun,0.)).xyz); totalEmissiveRadiance+=diffuseColor.rgb*(.10+.42*max(-dot(normalize(vNormal)*(gl_FrontFacing?1.:-1.),L),0.)); }'); }; return m; };
  const put=(geo,mat,list,colors)=>{ const m=new THREE.InstancedMesh(geo,mat,list.length); list.forEach(([x,y,z,s,out],i)=>{ o.position.set(x,y,z); o.rotation.set((rnd(i*3+1)-.5)*2.2-.5,out+(rnd(i*5)-.5)*1.8,(rnd(i*7)-.5)*1.6,'YXZ'); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,tint.set(colors[Math.floor(rnd(i*11)*colors.length)])); }); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; parent.add(m); return m; };
  const cloud=(balls,count,seed,size,skin=.55)=>{ const out=[], sum=balls.reduce((s,b)=>s+b[3]**2,0); balls.forEach(([x,y,z,r,flat=1],k)=>{ for (let i=0; i<count*r*r/sum; i++) { const q=seed+k*997+i*13, a=rnd(q)*tau, e=Math.acos(1-2*rnd(q+1)), d=r*(skin+(1-skin)*rnd(q+2)**.6)*(.82+.4*noise(a*1.3+k,e*2,1)), X0=Math.sin(e)*Math.cos(a), Z0=Math.sin(e)*Math.sin(a), Z=z+Z0*d*flat; if (Z<BACK+.03&&y+Math.cos(e)*d<WALL) continue; out.push([x+X0*d,y+Math.cos(e)*d*.85,Z,size*(.7+.6*rnd(q+3)),Math.atan2(X0,Z0)]); } }); return out; };
  const vine=[[1.62,2.62,-1.28,.42,.7],[1.10,2.70,-1.34,.32,.7],[.66,2.68,-1.36,.24,.7],[1.80,2.10,-1.26,.30,.7],[1.86,2.72,-.80,.36],[1.92,2.60,-.30,.24],[1.72,1.62,-1.32,.20,.6],[.36,2.62,-1.38,.14,.7]], soft=sway(false), petal=sway(true);
  put(leaf(.062,.022,.008),soft,cloud(vine,900,5,1,.35),green); put(bract(),petal,cloud(vine,1250,77,1.35,.72),pink);
  put(leaf(.088,.024,.008),soft,cloud([[-1.52,1.62,-.60,.36],[-1.72,1.44,-.50,.22],[-1.32,1.50,-.72,.22],[-1.50,1.92,-.62,.20]],620,300,1,.35),lush);
  put(leaf(.07,.026,.006),soft,[...cloud([[1.70,.33,-.50,.17]],110,800,.8,.3),...cloud([[1.26,.34,-1.20,.16]],110,900,.8,.3),...cloud([[-.30,.28,-1.30,.13]],80,950,.7,.3),...cloud([[.86,1.10,-1.33,.12],[1.02,1.12,-1.33,.12],[1.20,1.10,-1.33,.12]],190,980,.62,.3)],green);
  put(bract(),petal,[...cloud([[1.26,.42,-1.20,.14]],36,1200,1.4,.8),...cloud([[.86,1.16,-1.30,.11],[1.02,1.18,-1.30,.11],[1.20,1.16,-1.30,.11]],110,1300,1.25,.8)],['#e8402f','#f25a3c','#d62f2a']); put(bract(),petal,cloud([[1.70,.40,-.50,.15]],40,1400,1.4,.8),['#fff5e2','#ffe9b8']);
}
export const lemon=()=>join([[new THREE.SphereGeometry(.036,18,14).scale(1,1.22,1),'#f5c927',{ gloss:.3 }],[new THREE.SphereGeometry(.011,10,8).translate(0,-.046,0),'#efc020',{ gloss:.3 }],[new THREE.CylinderGeometry(.003,.004,.02,6).translate(0,.050,0),'#5b7a36']]);
export const HANG=[[-1.30,1.50,-.36],[-1.62,1.36,-.32],[-1.42,1.74,-.32],[-1.80,1.66,-.34],[-1.22,1.68,-.56],[-1.56,1.98,-.44],[-1.86,1.42,-.42],[-1.44,1.30,-.52]];

/* ---------- het dorp ---------- : witte en okeren huizen op een heuvel, een klokkentoren, cipressen; verderop eilanden. */
const land=(x,z)=>{ const r=Math.hypot((x+4)/62,(z+66)/46); return 13*smooth(1.05,.0,r)+1.2*(noise(x*.06+4,1,z*.06)-.5)*smooth(1.1,.6,r)-1.0*smooth(.95,1.2,r)-.3; };
export const village=()=>{
  const pos=[], clr=[], idx=[], c=new THREE.Color(), n=44; for (let i=0; i<=n; i++) for (let j=0; j<=n; j++) { const x=-74+140*i/n, z=-122+116*j/n, y=land(x,z); pos.push(x,y,z); c.set('#8fa05a').lerp(new THREE.Color('#d2bd86'),clamp(noise(x*.12,3,z*.12)*1.3-.2)).multiplyScalar(.85+.3*noise(x*.4,1,z*.4)); clr.push(c.r,c.g,c.b); if (i<n&&j<n) { const a=i*(n+1)+j, b=a+1, d=a+n+1, e=d+1; idx.push(a,b,d,b,e,d); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(clr,3)); g.setIndex(idx); g.computeVertexNormals();
  const isles=[[-420,-900,210,46],[260,-1100,260,60],[620,-800,150,30],[-820,-1000,240,52]].map(([x,z,r,h])=>[new THREE.SphereGeometry(1,40,12,0,tau,0,Math.PI/2).scale(r,h,r*.5).translate(x,-4,z),'#9db7c4']); for (const [q] of isles) { const p=q.attributes.position; for (let i=0; i<p.count; i++) p.setY(i,-4+(p.getY(i)+4)*(.55+.9*noise(p.getX(i)*.018,2,p.getZ(i)*.018))); q.computeVertexNormals(); }
  const houses=bake((g,{ box,mesh,group,disc,ball,rod })=>{
    const spots=[]; for (let i=0; spots.length<62&&i<2600; i++) { const x=-50+92*rnd(i*3+1), z=-96+84*rnd(i*7+2); if (land(x,z)<.5||z>-24||Math.hypot(x+11,z+44)<7||spots.some(q=>Math.hypot(q[0]-x,q[1]-z)<6.4)) continue; spots.push([x,z]); }
    spots.forEach(([x,z],i)=>{ const h=group(g,x,land(x,z)-1.2,z), w=4.2+2.4*rnd(i*5), d=4+2*rnd(i*9), t=4.4+3.4*rnd(i*11), P=['#f7efe0','#f3e2c4','#efc79a','#f8f3ea','#e9b084'][Math.floor(rnd(i*13)*5)]; h.rotation.y=(rnd(i*17)-.5)*.7; box(h,P,0,t/2,0,w,t,d); const r=mesh(h,new THREE.CylinderGeometry(.01,1,1,4,1).rotateY(Math.PI/4),['#c46a42','#b85c38','#cf7a4e'][i%3],0,t+.55,0); r.scale.set(w*.78,1.3,d*.78); for (let k=0; k<3; k++) for (let y=1.9; y<t-1; y+=2.3) if (rnd(i*31+k*7+y)>.22) { box(h,'#3f5568',-w/2+w*(k+.5)/3,y+.3,d/2+.01,.62,1.05,.08); if (rnd(i+k)>.4) box(h,i%2?'#3f8f98':'#6f8f5a',-w/2+w*(k+.5)/3+.48,y+.3,d/2+.03,.32,1.05,.06); } });
    // Klokkentoren.
    const T=group(g,-11,land(-11,-44)-1,-44); box(T,'#f6ead2',0,8,0,4.4,16,4.4); box(T,'#e3cfa8',0,16.1,0,5,.5,5); for (const x of [-1.6,1.6]) for (const z of [-1.6,1.6]) box(T,'#f6ead2',x,18,z,1.1,3.6,1.1); box(T,'#e3cfa8',0,20,0,5,.5,5); mesh(T,new THREE.SphereGeometry(2.2,24,12,0,tau,0,Math.PI/2),'#3d8d9c',0,20.2,0).scale.y=1.15; rod(T,'#d9b266',[0,22.6,0],[0,24.6,0],.10); rod(T,'#d9b266',[-.6,23.9,0],[.6,23.9,0],.09); ball(T,'#b98a3c',0,18.1,0,.75,.85,.75); box(T,'#f0dcb4',5.4,5,-1,8,10,6.4); for (const x of [3.4,5.6,7.8]) box(T,'#3f5568',x,6.6,2.22,.8,2.0,.1); const n=mesh(T,new THREE.CylinderGeometry(.01,1,1,4,1).rotateY(Math.PI/4),'#c0643e',5.4,10.8,-1); n.scale.set(6.2,1.8,5.0);
    for (let i=0,k=0; k<46&&i<900; i++) { const x=-56+104*rnd(i*3+500), z=-90+82*rnd(i*7+500); if (land(x,z)<.6||z>-8||spots.some(q=>Math.hypot(q[0]-x,q[1]-z)<4.0)||Math.hypot(x+8,z+44)<8) continue; k++; const h=5+4.5*rnd(i*5), y=land(x,z)-.3; if (rnd(i*13)>.35) mesh(g,new THREE.SphereGeometry(1,9,8),['#2f5a3c','#3a6844','#2a5038'][k%3],x,y+h*.52,z).scale.set(.75,h*.52,.75); else { rod(g,'#77604a',[x,y,z],[x,y+2.2,z],.16); mesh(g,new THREE.IcosahedronGeometry(1.7,1),['#7f9a62','#6d8c56'][k%2],x,y+3.1,z).scale.y=.8; } }
  });
  return join([[g,null],[houses],...isles]);
};

/* ---------- water ---------- : je kijkt erin tot op de tegels; hoe langer de weg door het water, hoe blauwer. */
export function water(parent,u) {
  const m=mirror(parent,{ geometry:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),uniforms:u,skip:.004,head:`uniform sampler2D uWave; uniform float uLevel, uPlas, uSea; ${SKY}`,shade:`
      vec2 p=w.xz; float l=log2(max(1.,far*.30)), f=fract(l), z=exp2(-floor(l)); vec2 A=texture2D(uWave,p*z*vec2(.42,.50)+uTime*vec2(.017,.023)*z).rg, B=texture2D(uWave,p*z*vec2(.21,.25)+uTime*vec2(-.012,.015)*z).rg, W=texture2D(uWave,p*vec2(.030,.045)+uTime*vec2(.006,.011)).rg, n=(mix(A,B,f)-.5)*(.30+.9*uSea)*smoothstep(.0,.10,uLevel+.03)+(W-.5)*1.5*uSea; float down=clamp(-d.y,.0,1.), slope=clamp(down+n.y*.10+.10*uSea*n.y,.02,1.);
      vec3 r=mirrored(g,vec2(n.x*.022,n.y*.045)); float fres=.030+.97*pow(1.-slope,4.2); vec3 t=refract(d,normalize(vec3(-n.x*.12,1.,-n.y*.12)),.752); float path=uLevel/max(-t.y,.05), room=1.-smoothstep(${(WALL-.15).toFixed(2)},${(WALL+.35).toFixed(2)},uLevel); path=mix(60.,min(path,min((w.z+${(-BACK).toFixed(2)})/max(-t.z,.001),(${X.toFixed(2)}-w.x*sign(t.x))/max(abs(t.x),.001))),room);
      float T=exp(-max(path,0.)*.46); vec3 body=mix(hex(38.,190.,204.),hex(6.,96.,156.),clamp(path*.16+.4*uSea,0.,1.)); body=mix(body,hex(8.,74.,130.),uSea*.7); body+=hex(120.,230.,220.)*.10*uSea*smoothstep(.1,.5,n.y);
      a=1.-(1.-fres)*T; c=(fres*r+(1.-fres)*(1.-T)*body)/max(a,.02); vec3 e=normalize(vec3(-n.x*.34,1.,-n.y*.34)); float s=max(dot(reflect(d,e),uSun),0.); c+=hex(255.,244.,214.)*(pow(s,340.)*2.6+pow(s,40.)*.10)*(.4+.6*uSea); c=mix(c,haze(d),smoothstep(300.,1500.,far)*.85);
      if (uPlas<1.) { float q=texture2D(uGrit,p*.16+.2).r*.62+texture2D(uGrit,p*.55).g*.2+.50*smoothstep(2.6,.2,length(p-vec2(0.,.15))), k=smoothstep(0.,.035,q-1.12+1.05*uPlas); c=mix(c,vec3(.02,.05,.07),.0); a=mix(a,1.-(1.-a)*.72,1.)*k; }` });
  return m;
}
export { dome,tau };
