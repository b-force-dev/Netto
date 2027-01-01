/* Een keizerspinguïn en zijn donzige kuiken. Maten in decimeters, voorkant naar +z, voeten op nul.
   De vader buigt vanuit zijn rug; zijn buikplooi wijkt precies om het kuiken heen, dus niets steekt ergens doorheen. */
import * as THREE from 'three';
import { Clay, join, noise, orb, wire } from '../clay.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { HEX, shadows } from './optics.js';
import { coat, pelt } from './fur.js';
import { portions } from './portions.js';
import { herds, slicesOf } from './sectors.js';

const mix=(a,b,k)=>a+(b-a)*k, C=c=>new THREE.Color(c);
const SLATE=C('#39465a'), INK=C('#0e1118'), CREAM=C('#fbf3e4'), LEMON=C('#ffd873'), GOLD=C('#ff9f1c'), WING=C('#28313f');
function* father() {
  const b=new Clay('#ffffff',.55);
  b.ball([0,3.0,.18],[2.02,2.75,1.80]).ball([0,5.5,.18],[1.78,2.5,1.55]).ball([0,7.25,.02],[1.34,1.6,1.20]).limb([0,7.9,0],[0,9.6,.02],1.04,.74,{ k:.5 }).ball([0,10.12,.10],[.76,.74,.90],{ k:.35 }).limb([0,10.12,.6],[0,10.10,1.10],.40,.20,{ k:.30 }).limb([0,1.0,-1.25],[0,.22,-2.25],.55,.16,{ k:.4 });
  b.ball([1.98,4.95,-.02],[.20,2.45,.66],{ rot:[.03,0,.17],both:true,k:.16 });
  // Zachte plooien van het verenkleed, en de losse huid onderaan de buik.
  b.rough((x,y,z)=>.045*(noise(x*1.3+4,y*.7,z*1.3)-.5)+.05*smooth(3.2,1.2,y)*smooth(0,1.2,z)*Math.sin(y*5.2+1.3*Math.sin(x*1.4)));
  const g=yield* b.sculpt({ cell:.135,box:[-2.9,-.1,-2.6,2.9,11.1,2.3],floor:0,shade:.6 }), P=g.attributes.position, N=g.attributes.normal, K=g.attributes.color, c=C();
  for (let i=0; i<P.count; i++) { if (i%1000===999) yield; const x=Math.abs(P.getX(i)), y=P.getY(i), z=P.getZ(i), nx=N.getX(i)*Math.sign(P.getX(i)||1), nz=N.getZ(i), ao=K.getX(i), wing=smooth(-.05,.06,x-(2.12-(y-4.95)*.17-.24))*smooth(2.4,2.9,y)*smooth(7.5,7.0,y)*(Math.abs(z)<.95?1:0), n=noise(x*2+3,y*2,z*2)-.5;
    const a=Math.atan2(x,z+.12), side=mix(1.62,1.95,smooth(1,5,y))+.10*n, back=smooth(side-.07,side+.07,a), rim=Math.exp(-(((a-side)/.13)**2))*smooth(8.4,7.4,y); c.copy(CREAM).lerp(LEMON,smooth(5.4,8.3,y)*.85*smooth(1.7,.2,a)); c.lerp(SLATE,back); c.lerp(INK,rim*.85);
    // Wangvlek: warm oranje achter het oog, omlaag vervagend naar de borst; de kop en de keel zijn zwart.
    const patch=Math.exp(-((((a-1.42)/.50)**2)+(((y-9.15)/.62)**2))*1.4)*smooth(8.0,8.7,y); const head=smooth(8.55,8.95,y+.35*smooth(1.0,.2,a)+.05*n+.55*smooth(1.7,2.4,a)); c.lerp(INK,head); c.lerp(GOLD,clamp(patch*1.7)*(1-smooth(2.1,2.4,a))); if (y>9.75) c.lerp(INK,smooth(9.75,9.95,y));
    if (wing>0) c.lerp(WING,wing); if (z<-1.35&&y<1.5) c.lerp(INK,.7); const k=.35+.65*ao; K.setXYZ(i,c.r*k,c.g*k*1.0,c.b*(k*.95+.05)); }
  yield; const list=[[g]];
  // Snavel: lang, slank en iets gebogen, met de roze streep langs de onderkant.
  list.push([wire([[0,10.19,.92],[0,10.20,1.30],[0,10.12,1.70],[0,9.97,2.02]],.105,10,22),'#12141b',{ gloss:.55 }],[wire([[0,10.05,.92],[0,10.04,1.30],[0,9.98,1.66],[0,9.90,1.93]],.075,9,18),'#1a1a20',{ gloss:.5 }],[orb(0,9.965,2.02,.095,.075,.07,[.6,0,0],10),'#12141b',{ gloss:.5 }]);
  for (const k of [-1,1]) list.push([wire([[k*.085,10.055,1.02],[k*.082,10.045,1.32],[k*.066,9.985,1.62],[k*.03,9.92,1.86]],.040,7,16),'#f08a7a',{ gloss:.4 }],[orb(k*.560,10.30,.56,.10,.115,.125,undefined,16),'#4a2a16',{ gloss:1 }],[orb(k*.640,10.350,.60,.036,.040,.040,undefined,8),[3.2,3.1,3.0]],[orb(k*.545,10.30,.56,.105,.145,.155,undefined,16),'#39404f']);
  return join(list);
}
function* toes(tone='#33333c') { // twee voeten met tenen, vliezen en klauwen
  const b=new Clay(tone,.10); for (const k of [-1,1]) { b.limb([k*.66,.62,.35],[k*.66,.34,1.05],.42,.32); for (let i=-1; i<2; i++) { b.limb([k*.66+i*.10,.32,1.0],[k*.66+i*.36,.17,2.20-.14*Math.abs(i)],.25,.155,{ k:.07 }); } b.slab([k*.66,.14,1.55],[.72,.12,.95],.06,{ k:.12 }); }
  b.rough((x,y,z)=>.022*Math.sin(z*19+x*3)*smooth(.2,.34,y)); const g=yield* b.sculpt({ cell:.062,box:[-1.45,-.02,-.1,1.45,1.12,2.5],floor:0,shade:.6 }), list=[[g,null,{ gloss:.22 }]];
  for (const k of [-1,1]) for (let i=-1; i<2; i++) { const x=k*.66+i*.37, z=2.30-.14*Math.abs(i); list.push([wire([[x,.19,z-.08],[x+i*.02,.20,z+.09],[x+i*.03,.08,z+.22]],.058,7,8),'#16161b',{ gloss:.6 }]); } return join(list);
}
function* young() { // één hoog
  const b=new Clay('#ffffff',.13);
  b.ball([0,.355,-.01],[.262,.325,.240]).ball([0,.60,.0],[.165,.17,.155]).ball([0,.805,.035],[.158,.150,.160],{ k:.09 }).ball([.262,.40,.02],[.034,.170,.078],{ rot:[.18,0,.26],both:true,k:.04 }).ball([0,.12,-.22],[.05,.05,.06],{ k:.06 });
  b.rough((x,y,z)=>.018*(noise(x*17+3,y*15,z*17)-.5)); const g=yield* b.sculpt({ cell:.031,box:[-.42,-.02,-.40,.42,1.02,.32],shade:.55 }), P=g.attributes.position, K=g.attributes.color, c=C(), GREY=C('#c4c6cd'), PALE=C('#eeebe6'), DARK=C('#20222b'), WHITE=C('#fffaf2');
  for (let i=0; i<P.count; i++) { if (i%1500===1499) yield; const x=Math.abs(P.getX(i)), y=P.getY(i), z=P.getZ(i), n=noise(x*9+3,y*9,z*9)-.5; c.copy(GREY).lerp(PALE,smooth(-.02,.16,z+.1*n)*smooth(.75,.45,y)*.75); const a=Math.atan2(x,z-.0); if (y>.62) { const mask=smooth(.022,-.018,Math.hypot((x-.080)/1.0,(y-.815)/1.22,(z-.12)*.75)-.088+.02*n); c.lerp(DARK,smooth(.665,.70,y+.05*smooth(.4,1.6,a)+.03*n)); c.lerp(WHITE,mask); } const k=.45+.55*K.getX(i); K.setXYZ(i,c.r*k,c.g*k,c.b*k); }
  const f=[]; f.push([wire([[0,.800,.165],[0,.797,.222],[0,.778,.262]],.026,9,10),'#24252c',{ gloss:.5 }],[orb(0,.777,.262,.0255,.0255,.019,[.4,0,0],12),'#24252c',{ gloss:.5 }],[wire([[0,.781,.170],[0,.775,.215],[0,.768,.248]],.020,8,8),'#d9907c',{ gloss:.4 }]); for (const k of [-1,1]) f.push([orb(k*.096,.836,.156,.0275,.031,.026,undefined,14),'#0c0a0c',{ gloss:1 }],[orb(k*.109,.848,.176,.0085,.0095,.007,undefined,8),[3.2,3.1,3.0]]);
  const t=yield* toes('#3b3b45'); t.scale(.148,.16,.125); t.translate(0,0,.035); f.push([t]); return { body:join([[g]]),face:join(f) };
}

/* ---------- verf ---------- : dicht glad verenkleed; buigen en opzij wijken gebeurt in de vertexshader */
const BEND=`uniform float uBow, uYaw, uRoll, uBrood, uTime; uniform vec3 uNest, uGirth;
  void bend(inout vec3 p, inout vec3 n){ // de plooi over de voeten
    float front=smoothstep(.2,1.3,p.z), low=smoothstep(3.6,.9,p.y); p.z+=uBrood*front*low*(1.02-.42*smoothstep(.2,1.9,abs(p.x))-.16*exp(-p.x*p.x*22.)); p.y-=uBrood*front*smoothstep(2.6,.6,p.y)*.36;
    float t=clamp((p.y-3.6)/5.6,0.,1.), over=max(0.,p.y-9.2); float ya=uYaw*smoothstep(.35,1.,t), ro=uRoll*smoothstep(.4,1.,t); mat2 R=mat2(cos(ya),-sin(ya),sin(ya),cos(ya)); p.xz=R*p.xz; n.xz=R*n.xz;
    if (t>0.) { float k=uBow/5.6, a=uBow*t, s=min(p.y-3.6,5.6); vec2 c=abs(k)<1e-4?vec2(3.6+s,0.):vec2(3.6+sin(k*s)/k,(1.-cos(k*s))/k); vec2 T=vec2(cos(a),sin(a)), Z=vec2(-sin(a),cos(a)); vec2 q=c+Z*p.z+T*over; float ny=n.y, nz=n.z; p.y=q.x; p.z=q.y; n.y=T.x*ny+Z.x*nz; n.z=T.y*ny+Z.y*nz; }
    if (abs(uRoll)>1e-4) { vec2 o=vec2(0.,7.2); float cr=cos(ro), sr=sin(ro); vec2 q=p.xy-o; p.xy=o+vec2(cr*q.x+sr*q.y,-sr*q.x+cr*q.y)*1.; n.xy=vec2(cr*n.x+sr*n.y,-sr*n.x+cr*n.y); }
    // Om het kuiken heen: waar het zit, wijkt de buik naar achteren.
    if (uGirth.x>.02&&p.z>.0) { vec3 q=(p-uNest)/uGirth; float r=q.x*q.x+q.y*q.y; q.x*=1.+.55*smoothstep(.05,.9,q.y); r=q.x*q.x+q.y*q.y; float back=r<1.?uNest.z-uGirth.z*sqrt(1.-r):uNest.z+uGirth.z*(sqrt(r)-1.)*2.4; if (p.z>back) { n=normalize(mix(n,normalize(vec3(-q.x,-q.y,.9)),.6*smoothstep(1.6,.7,r))); p.z=back; } } }\n`;
const stock=portions({ dad:father,feet:()=>toes(),kid:young,far:distant });
export const emperorPieces=stock.pieces;
export function emperor(parent,u) {
  const model=stock();
  const v={ ...u,uBow:{ value:0 },uYaw:{ value:0 },uRoll:{ value:0 },uBrood:{ value:0 },uNest:{ value:V() },uGirth:{ value:V() } };
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.62 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,v); s.vertexShader='attribute float aGloss; varying float vG; varying vec3 vL, vW;\n'+BEND+s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n vec3 bp=position; bend(bp,objectNormal);').replace('#include <begin_vertex>','vec3 transformed=bp; vG=aGloss; vL=position; vW=(modelMatrix*vec4(bp,1.)).xyz;');
    s.fragmentShader=`varying float vG; varying vec3 vL, vW; uniform sampler2D uGrit; ${HEX}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n float az=atan(vL.x,vL.z+.1), rad=length(vL.xz); vec2 fq=vec2(az*max(rad,.5)*3.4,vL.y*2.6); fq.x+=.5*mod(floor(fq.y),2.); vec2 fc=fract(fq)-vec2(.5,.0); float pen=smoothstep(.62,.30,length(fc*vec2(.9,.62))), soft=(1.-vG)*smoothstep(.9,.35,fwidth(fq.y))*smoothstep(10.85,10.25,vL.y); vec2 su=vec2(az*max(rad,.6)*.62,vL.y*.105+.03*sin(az*9.)); float str=texture2D(uGrit,su).a*.6+texture2D(uGrit,su*2.3+.4).a*.4, tuftje=texture2D(uGrit,su*vec2(.45,1.1)+.2).g; diffuseColor.rgb*=1.+soft*((pen-.55)*.035+(str-.45)*.42+(tuftje-.5)*.16);`)
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.16,vG);').replace('#include <normal_fragment_maps>','{ vec3 upv=(viewMatrix*vec4(0.,1.,0.,0.)).xyz, ta=normalize(cross(upv,normal)+vec3(1e-4,0.,0.)), bi=cross(normal,ta); float hx=texture2D(uGrit,su+vec2(.004,0.)).a-texture2D(uGrit,su-vec2(.004,0.)).a, hy=texture2D(uGrit,su+vec2(0.,.004)).a-texture2D(uGrit,su-vec2(0.,.004)).a; normal=normalize(normal-(ta*hx+bi*hy*.5)*.75*soft); }')
      .replace('#include <opaque_fragment>','{ float f=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.); outgoingLight+=diffuseColor.rgb*vec3(1.,.72,.78)*f*.35+hex(190.,150.,190.)*f*.10; }\n#include <opaque_fragment>'); };
  const all=new THREE.Group(), body=new THREE.Mesh(model.dad,m); parent.add(all); all.add(body); body.castShadow=body.receiveShadow=true; body.frustumCulled=false;
  const d=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); d.onBeforeCompile=s=>{ Object.assign(s.uniforms,v); s.vertexShader=BEND+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position, nn=vec3(0.,1.,0.); bend(transformed,nn);'); }; body.customDepthMaterial=d;
  const skin=leather(u), feet=new THREE.Mesh(model.feet,skin); feet.castShadow=feet.receiveShadow=true; all.add(feet); return { all,body,feet,v };
}
const leather=(u,foot={ value:1 })=>{ const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.7 }); shadows(m); const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.uniforms.uGrit=u.uGrit; s.uniforms.uFoot=foot; s.vertexShader='uniform float uFoot; attribute float aGloss; varying float vG; varying vec3 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n if (uFoot>1.&&position.y<.2) transformed.z*=mix(1.,uFoot,smoothstep(.03,.12,position.z)); vG=aGloss; vL=position;'); s.fragmentShader='varying float vG; varying vec3 vL; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb*=mix(.70+.65*texture2D(uGrit,vL.xz*.9+vL.y).b,1.,vG);').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.14,vG);'); }; m.customProgramCacheKey=()=>'leer'; return m; };
export function chick(parent,u) {
  const model=stock();
  const foot={ value:1 }, all=new THREE.Group(), fur=coat(all,model.kid.body,pelt({ fluff:.062,grain:[104,58,104],comb:[0,-.55,-.10],layers:12,bare:'(1.-.62*smoothstep(.66,.74,position.y))*(1.-.8*smoothstep(.10,.03,length(vec3(position.x,position.y-.79,position.z-.20))))' })), ghost=new THREE.Mesh(model.kid.body,new THREE.MeshBasicMaterial({ colorWrite:false,depthWrite:false })), face=new THREE.Mesh(model.kid.face,leather(u,foot)); fur.receiveShadow=true; ghost.castShadow=true; face.castShadow=face.receiveShadow=true; all.add(ghost,face); parent.add(all); return { all,fur,face,foot };
}
// Alleen een plukje dons dat onder de plooi uit piept.
export function tuft(parent) {
  const g=new THREE.IcosahedronGeometry(.30,3), n=g.attributes.position.count; g.setAttribute('color',new THREE.Float32BufferAttribute(new Float32Array(n*3).map((_,i)=>[.62,.63,.68][i%3]),3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(n),1)); g.computeVertexNormals(); const m=coat(parent,g,pelt({ fluff:.16,grain:[24,18,24],comb:[0,-.5,.25],layers:12 })); m.receiveShadow=true; return m;
}

/* ---------- de kolonie ---------- : dezelfde vorm, grof, in groepjes in de verte */
function* distant() {
  const b=new Clay('#ffffff',.5); b.ball([0,3.1,.1],[2.05,2.9,1.8]).ball([0,5.8,.1],[1.75,2.4,1.5]).limb([0,7.6,0],[0,9.4,.05],1.0,.72).ball([0,9.95,.15],[.74,.72,.9]).limb([0,10,.8],[0,9.85,1.9],.16,.06,{ k:.1 }).ball([1.95,4.9,0],[.22,2.3,.6],{ rot:[0,0,.16],both:true,k:.2 });
  const g=yield* b.sculpt({ cell:.62,box:[-2.9,-.4,-2.4,2.9,11.2,2.6],shade:.4 }), P=g.attributes.position, K=g.attributes.color, c=C(); for (let i=0; i<P.count; i++) { const x=Math.abs(P.getX(i)), y=P.getY(i), z=P.getZ(i), a=Math.atan2(x,z+.1); c.copy(CREAM).lerp(LEMON,smooth(6,8.2,y)*.7).lerp(SLATE,smooth(1.5,1.85,a)).lerp(INK,smooth(8.5,8.9,y)).lerp(GOLD,Math.exp(-(((a-1.45)/.5)**2)-(((y-8.9)/.6)**2))*.8); K.setXYZ(i,c.r,c.g,c.b); }
  return g;
}
export function colony(parent,u,spots) {
  const g=stock().far;
  const O=new THREE.Object3D(), m=new THREE.InstancedMesh(g,u.snowy({ key:'kolonie',options:{ vertexColors:true,roughness:.8 } }),spots.length); spots.forEach(([x,y,z,a,s],i)=>{ O.position.set(x,y,z); O.rotation.set(.10*rnd(i+3),a,.06*(rnd(i+7)-.5)); O.scale.set(s,s*(.88+.14*rnd(i+1)),s); O.updateMatrix(); m.setMatrixAt(i,O.matrix); }); parent.add(m); return herds(m,slicesOf(24));
}
