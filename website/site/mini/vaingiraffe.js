// Een ijdele giraffe in meters: lijf, hoofd met wimpers, staart, en een nek die elk pad volgt met de wervels zichtbaar erin.
// Voorkant naar +z, voeten op nul. De nek begint op BASE.
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { HEX, grit, shadows } from './optics.js';

const tau=Math.PI*2, lin=c=>new THREE.Color(c).toArray(), mix3=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
export const BASE=V(0,2.90,.82), RINGS=1024;
const CREAM=lin('#f3dfb6'), SAND=lin('#dcb47c'), HOOF=lin('#33241f'), MUZZLE=lin('#a98a72');

// Vlekken tekent het materiaal zelf; hier staat alleen waar ze mogen komen.
function dress(g,spot,tint) {
  const P=g.attributes.position, C=g.attributes.color, S=new Float32Array(P.count); for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), lit=C.getX(i), c=tint(x,y,z); C.setXYZ(i,c[0]*lit,c[1]*lit,c[2]*lit); S[i]=spot(x,y,z); } g.setAttribute('aSpot',new THREE.BufferAttribute(S,1)); return g;
}
const bare=(g,v=0)=>{ g.setAttribute('aSpot',new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v),1)); return g; };

export function body() {
  const c=new Clay('#ffffff',.12);
  c.ball([0,2.42,-.02],[.41,.47,.98],{ rot:[-.20,0,0],k:.18 }).ball([0,2.58,.58],[.37,.55,.44],{ k:.18 }).ball([0,2.28,-.72],[.385,.45,.42],{ k:.18 }).ball([0,2.93,.44],[.15,.17,.40],{ rot:[-.45,0,0],k:.16 }).limb([0,2.66,.64],[0,2.96,.86],.35,.265,{ k:.16 });
  for (const [z,top,knee,back] of [[.62,2.25,1.30,0],[-.80,2.05,1.26,1]]) { c.limb([.20,top,z],[.215,knee,z-(back?.10:-.01)],back?.215:.175,.080,{ both:true,k:.13 }).ball([.215,knee,z-(back?.10:-.03)],[.092,.13,.098],{ both:true,k:.07 }).limb([.215,knee,z-(back?.10:-.01)],[.22,.27,z],.070,.054,{ both:true,k:.05 }).ball([.22,.26,z],[.074,.082,.078],{ both:true,k:.04 }).limb([.22,.20,z+.01],[.22,.055,z+.055],.060,.092,{ both:true,k:.03 }); }
  const g=c.build({ cell:.054,box:[-.62,-.05,-1.36,.62,3.36,1.40],floor:0,shade:.62 });
  return dress(g,(x,y,z)=>smooth(.75,1.45,y)*(1-.9*smooth(2.02,1.86,y)*(Math.abs(z+.1)<.5?1:0)),(x,y,z)=>y<.12?HOOF:mix3(CREAM,SAND,.25*smooth(1.2,2.6,y)));
}
export function tail() { // hangt vanaf nul
  const w=wire([[0,0,0],[0,-.10,-.09],[0,-.42,-.15],[0,-.82,-.13]],.034,7,10), L=[[w,'#d9ac70']]; for (let i=0; i<16; i++) { const a=i/16*tau, r=.03+.02*(i%3); L.push([wire([[Math.sin(a)*.012,-.76,-.13+Math.cos(a)*.012],[Math.sin(a)*r*1.5,-.98,-.12+Math.cos(a)*r*1.5],[Math.sin(a)*r,-1.24-.07*rnd(i),-.10+Math.cos(a)*r]],.014,4,5),i%2?'#3a2119':'#4d2c1e']); } return bare(join(L));
}
// Het hoofd: nul is de plek waar de nek aankomt.
export function head() {
  const c=new Clay('#ffffff',.05);
  c.ball([0,.07,.10],[.150,.155,.215],{ rot:[.15,0,0],k:.08 }).limb([0,.055,.20],[0,-.075,.60],.128,.088,{ k:.08 }).ball([0,-.115,.70],[.098,.080,.115],{ k:.05 }).ball([0,-.165,.675],[.072,.045,.105],{ k:.025 }).limb([0,-.05,.18],[0,-.145,.56],.085,.055,{ k:.07 }).ball([.093,.115,.225],[.052,.045,.075],{ both:true,k:.05 }).ball([0,.185,.215],[.055,.045,.075],{ k:.06 })
    .limb([.058,.17,.08],[.080,.385,.030],.040,.030,{ both:true,k:.035 }).ball([.081,.395,.028],[.043,.036,.043],{ both:true,k:.015 }).limb([0,.03,.03],[0,-.26,-.10],.135,.132,{ k:.08 }).ball([.047,-.085,.775],[.030,.026,.030],{ both:true,k:.03 });
  const g=c.build({ cell:.0205,box:[-.25,-.46,-.28,.25,.48,.86],shade:.7 }), ink='#2a1713', L=[];
  dress(g,(x,y,z)=>(.75*smooth(.36,.16,z)*smooth(.24,.14,y)),(x,y,z)=>y>.36?lin('#3a2219'):mix3(mix3(CREAM,SAND,.75*smooth(-.10,.10,y)*smooth(.8,.3,z)),MUZZLE,smooth(.64,.76,z)));
  for (const s of [-1,1]) L.push([orb(s*.050,-.088,.803,.016,.011,.012,[.3,s*.4,0],9),ink]);
  L.push([wire([[.093,-.108,.585],[.090,-.138,.66],[.062,-.146,.745],[0,-.150,.792],[-.062,-.146,.745],[-.090,-.138,.66],[-.093,-.108,.585]],.0075,5,26),'#5c3a2e']);
  const extra=bare(join(L)); return join2([g,extra]);
}
function join2(list) { const out=new THREE.BufferGeometry(); for (const [k,n] of [['position',3],['normal',3],['color',3],['aSpot',1]]) { const a=[]; for (const g of list) a.push(...g.attributes[k].array); out.setAttribute(k,new THREE.Float32BufferAttribute(a,n)); } const idx=[]; let b=0; for (const g of list) { for (const i of g.index.array) idx.push(i+b); b+=g.attributes.position.count; } out.setIndex(idx); return out; }
export function ear() { // steekt uit langs +x
  const g=new THREE.SphereGeometry(1,18,12), P=g.attributes.position, c=[]; for (let i=0; i<P.count; i++) { let x=P.getX(i), y=P.getY(i), z=P.getZ(i); const u=(x+1)/2, w=Math.sin(Math.PI*Math.min(1,u**.75))*.95+.06; const inside=z>.15&&u>.16&&u<.93; P.setXYZ(i,u*.215,y*.062*w+.02*Math.sin(u*3),(z*.022-(1-y*y)*.022*(z>0?1:0)*w)); const q=inside?lin('#f4d9c0'):lin('#c99a62'); c.push(...q); } g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals(); return bare(g);
}
// Oog met glans; het ooglid is een losse halve bol met lange wimpers.
export function eye() { return bare(join([[orb(0,0,0,.043,.047,.045,[0,0,0],18),'#20100d'],[orb(.026,.018,.024,.009,.010,.007,[0,0,0],8),'#ffffff'],[orb(.034,-.012,.012,.005,.005,.004,[0,0,0],6),'#caa58c']])); }
export function lid() {
  const L=[[new THREE.SphereGeometry(1,20,8,0,tau,0,Math.PI*.52).scale(.050,.054,.052),'#cf9d63']]; for (let i=0; i<11; i++) { const a=(i/10-.5)*2.3, x=Math.cos(a), z=Math.sin(a); L.push([wire([[x*.047,.002,z*.049],[x*.082,.004,z*.082],[x*.108,.040,z*.106]],.0042,4,5),'#1c0f0c']); } return bare(join(L));
}

/* ---------- vacht ---------- */
const COAT=`${HEX} uniform sampler2D uGrit; uniform vec3 uMist; uniform float uThin, uTime, uSea;
  vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
  vec2 h2(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }
  vec3 hide(float e,float id,float f){ return mix(mix(hex(150.,82.,36.),hex(116.,56.,26.),id),hex(178.,106.,50.),smoothstep(.5,.0,e)*.5)*(.86+.28*f); }`;
const MISTY=`#include <opaque_fragment>
  { float far=length(vW-cameraPosition); gl_FragColor.rgb=mix(gl_FragColor.rgb,uMist,1.-exp(-max(0.,far-8.)*uThin)); gl_FragColor.rgb=mix(uMist*vec3(1.,.985,.97),gl_FragColor.rgb,smoothstep(uSea,uSea+1.5,vW.y)); }`;
export const coatOf=()=>({ uSea:{ value:-99 }, uGrit:{ value:grit() },uMist:{ value:new THREE.Color('#f3e6c8') },uThin:{ value:.016 },uTime:{ value:0 } });
export function fur(u) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.78 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='attribute float aSpot; varying float vS; varying vec3 vL, vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvS=aSpot; vL=position; vW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying float vS; varying vec3 vL, vW; ${COAT}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(vS>.02){ vec3 p=vL*vec3(3.5,3.1,3.5)+vec3(3.,0.,7.), c=floor(p), f=p-c; float a=9., b=9., id=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++) for(int k=-1;k<2;k++){ vec3 g=vec3(float(i),float(j),float(k)), h=h3(c+g); float d=length(g+.15+.7*h-f); if(d<a){ b=a; a=d; id=h.x; } else if(d<b) b=d; } float w=.055, e=b-a, on=smoothstep(.10-w*.5,.10+w,e+.05*(texture2D(uGrit,vL.zy*1.5).a-.5))*vS; float ao=max(vColor.r,.02)/.9; diffuseColor.rgb=mix(diffuseColor.rgb,hide(a,id,texture2D(uGrit,vL.zy*3.).a)*min(1.,ao),on); }`)
      .replace('#include <opaque_fragment>',MISTY); }; m.customProgramCacheKey=()=>'giraffenvacht'; shadows(m); return m;
}

/* ---------- nek ----------
   Een buis van RINGS ringen. Het pad staat in een plaatje: rij 0 is plek en straal, rij 1 de rugkant en het wervelnummer. */
const FOLLOW=`uniform sampler2D uPath; uniform float uSway;
  vec3 at(int i){ return texelFetch(uPath,ivec2(clamp(i,0,${RINGS-1}),0),0).xyz; }`;
const PLACE=`int i=int(position.x+.5); vec4 a=texelFetch(uPath,ivec2(i,0),0), q=texelFetch(uPath,ivec2(i,1),0); vec3 T=normalize(at(i+1)-at(i-1)), B=normalize(q.xyz-T*dot(q.xyz,T)), S=cross(T,B); float co=cos(position.y), si=sin(position.y), fin=smoothstep(.955,.995,co); vec3 N=normalize(co*B+si*S);`;
export function neck(u) {
  const sides=16, pos=[], idx=[], ang=[0,.10,.32,.75,1.2,1.65,2.1,2.6,Math.PI,...[2.6,2.1,1.65,1.2,.75,.32,.10].map(a=>tau-a)]; for (let i=0; i<RINGS; i++) for (let j=0; j<sides; j++) { pos.push(i,ang[j],0); if (i<RINGS-1) { const a=i*sides+j, b=i*sides+(j+1)%sides; idx.push(a,b,a+sides,b,b+sides,a+sides); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(new Float32Array(pos.length),3)); g.setIndex(idx);
  const data=new Float32Array(RINGS*8), path=new THREE.DataTexture(data,RINGS,2,THREE.RGBAFormat,THREE.FloatType); path.minFilter=path.magFilter=THREE.NearestFilter; path.needsUpdate=true; const v={ ...u,uPath:{ value:path },uSway:{ value:0 },uGlow:{ value:1 },uBones:{ value:1 } };
  const m=new THREE.MeshStandardMaterial({ roughness:.78 }), body='vec3 transformed=a.xyz+(co*B*1.10+si*S*.90)*a.w*(1.+.34*fin);';
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,v);
    s.vertexShader=`${FOLLOW} varying vec3 vW, vT, vB; varying vec2 vA; varying float vFin, vBone, vRad;\n`+s.vertexShader.replace('#include <beginnormal_vertex>',`${PLACE} vec3 objectNormal=N;`).replace('#include <begin_vertex>',`${body} vT=T; vB=B; vA=vec2(float(i),position.y); vFin=fin; vBone=q.w; vRad=a.w; vW=(modelMatrix*vec4(transformed,1.)).xyz;`);
    s.fragmentShader=`varying vec3 vW, vT, vB; varying vec2 vA; varying float vFin, vBone, vRad; uniform float uGlow, uBones, uMetre, uPer; ${COAT}
      float meld(float a,float b){ float h=max(.11-abs(a-b),0.)/.11; return min(a,b)-h*h*.0275; }
      float pill(vec2 p,vec2 b,float r){ vec2 d=abs(p)-b+r; return length(max(d,0.))+min(max(d.x,d.y),0.)-r; }\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float co=cos(vA.y), si=sin(vA.y); vec2 p=vec2(vA.x*uMetre/.27,(vA.y/6.2831853)*5.); vec2 c=floor(p), f=p-c; float a=9., b=9., id=0.; for(int i=-1;i<2;i++) for(int j=-1;j<2;j++){ vec2 g=vec2(float(i),float(j)), k=c+g; k.y=mod(k.y,5.); vec2 h=h2(k); float d=length((g+.15+.7*h-f)*vec2(1.,.85)); if(d<a){ b=a; a=d; id=h.x; } else if(d<b) b=d; }
      float soft=fwidth(p.x), on=smoothstep(.09-soft,.15+soft,b-a); vec3 base=mix(hex(243.,221.,178.),hex(226.,190.,138.),.5*smoothstep(-.4,.9,co)); diffuseColor.rgb=mix(base,hide(a,id,texture2D(uGrit,p*.31).a),on); float tuft=smoothstep(.02,.35,vFin)*(.75+.35*sin(vA.x*uMetre*70.)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(hex(84.,42.,24.),hex(140.,76.,40.),tuft-.4),smoothstep(.02,.30,vFin)); vec3 xray=vec3(0.);`)
      .replace('#include <emissivemap_fragment>',`{ // De wervels, getekend in het silhouet van de nek: v loopt van buikzijde naar rugzijde.
        vec3 eye=normalize(vW-cameraPosition), T=normalize(vT), side=normalize(cross(T,eye)); float back=dot(side,normalize(vB)); side*=back<0.?-1.:1.; vec3 Nn=normalize(co*normalize(vB)+si*cross(T,normalize(vB))), flat0=normalize(eye-T*dot(eye,T)); float k=abs(back), v=dot(Nn,side), rib=vBone-vRad*dot(Nn,flat0)/max(.25,dot(eye,flat0))*dot(eye,T)*uPer, u=fract(rib), n=floor(rib), px=fwidth(rib), keep=step(0.,rib)*step(rib,uBones-1e-4); // langs de blik doorgeprikt tot het hart van de nek
        float x=u-.5, w=v+.05, spool=pill(vec2(x,w),vec2(.37,.30+1.1*x*x),.09), knob=length(vec2(abs(x)-.27,v-.40))-.125, spine=pill(vec2(x+.10*(v-.3)+.02,v-.46*k),vec2(.17-.10*smoothstep(.2,.74,v),.30),.05), foot=length(vec2(x-.22,v+.47))-.10, d=meld(meld(spool,knob),meld(spine,foot)), e=max(.045,px*.9); float bone=smoothstep(e,-e,d), hollow=.34*smoothstep(-.02,-.17,d), halo=exp(-max(0.,d)*6.);
        float show=keep*uGlow*smoothstep(1.02,.86,abs(v))*(1.-smoothstep(.3,.8,px)); float beat=.94+.06*sin(uTime*1.3-n*.35); vec3 cool=hex(150.,226.,228.), ivory=hex(255.,252.,232.); diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.10+hex(20.,62.,82.)*.55,show*max(halo*.5,.92*smoothstep(.96,.80,abs(v))*smoothstep(0.,.3,rib)*smoothstep(0.,.3,uBones-rib))); totalEmissiveRadiance+=(cool*halo*.07+mix(cool,ivory,.80)*bone*(.98-hollow)*beat)*show; }`)
      .replace('#include <opaque_fragment>',MISTY); };
  m.customProgramCacheKey=()=>'giraffennek'; shadows(m); v.uMetre={ value:.01 }; v.uPer={ value:5 };
  const depth=new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }); depth.onBeforeCompile=s=>{ Object.assign(s.uniforms,v); s.vertexShader=FOLLOW+'\n'+s.vertexShader.replace('#include <begin_vertex>',`${PLACE} ${body}`); };
  const mesh=new THREE.Mesh(g,m); mesh.customDepthMaterial=depth; mesh.castShadow=mesh.receiveShadow=true; mesh.frustumCulled=false; return { mesh,data,path,u:v };
}
