/* Twee groene Schotse eilanden in helder noorderlicht. Alles in meters; het veld ligt op TOP, de zee op nul.
   De randen die naar elkaar wijzen hebben dezelfde vorm: zonder water ertussen passen ze als puzzelstukken. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { Clay, join, orb, noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { grain } from './grain.js';

export const TOP=15, EDGE=-16, SUN=V(-.66,.50,.40).normalize();
export const northern=()=>({ time:{ value:0 },space:{ value:0 },ball:{ value:1e7 },tex:{ value:grain() },sunny:{ value:SUN },far:{ value:V() },veil:{ value:0 } });
export const GLSL=`uniform float time,space,veil; uniform vec3 sunny,far; uniform sampler2D tex;
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  vec3 haze(vec3 d){ float s=pow(clamp(dot(normalize(d.xz+1e-5),normalize(sunny.xz))*.5+.5,0.,1.),2.); return mix(mix(hex(176.,210.,228.),hex(238.,232.,212.),s),hex(120.,176.,222.),space*.55); }
  vec3 air(vec3 c,vec3 p,float much){ vec3 v=p-cameraPosition; return mix(c,haze(v),(1.-exp(-pow(max(0.,length(v)-120.)/5200.,.95)))*much*(1.-.85*space)); }`;
const OUT=`
  #include <colorspace_fragment>
`;
export function clear(m,u,{ vertex='',colour='',much=1,plain=false }={}) {
  const base=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{ base?.(s,r); Object.assign(s.uniforms,u);
    s.vertexShader='varying vec3 vWorld,vRest; uniform float time;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvRest=position; ${vertex}`).replace('#include <project_vertex>',`#include <project_vertex>
      { vec4 q=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vWorld=(modelMatrix*q).xyz; }`);
    if (plain) s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','normal=normalize(vNormal);');
    s.fragmentShader=`varying vec3 vWorld,vRest; ${GLSL}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n${colour}`).replace('#include <opaque_fragment>',`outgoingLight=air(outgoingLight,vWorld,${much.toFixed(2)});\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>['noord',key,vertex,colour,much,plain].join('|'); return m;
}

export function sky(root,u) {
  const m=new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; ${GLSL}
      void main(){ vec3 d=normalize(dir); float h=max(d.y,0.), k=space; vec3 c=haze(d);
        c=mix(c,hex(124.,180.,220.),smoothstep(.0,.16,h)); c=mix(c,hex(66.,134.,200.),smoothstep(.10,.42,h)); c=mix(c,hex(36.,92.,170.),smoothstep(.35,.9,h));
        // Zomerwolken laag boven zee.
        vec2 q=vec2(atan(d.x,-d.z)*1.5+time*.0007,h*4.6); float a=texture2D(tex,q*vec2(1.,1.)).r*.55+texture2D(tex,q*vec2(2.7,2.4)+.37).r*.3+texture2D(tex,q*vec2(6.,5.)+.1).r*.15, b=texture2D(tex,q*vec2(1.,1.)+vec2(-.02,.035)).r*.55+texture2D(tex,q*vec2(2.7,2.4)+vec2(.35,.42)).r*.45;
        float cloud=smoothstep(.50,.66,a+.10*smoothstep(.02,.1,h)*smoothstep(.3,.12,h))*smoothstep(.012,.05,h)*smoothstep(.48,.16,h)*(1.-k); c=mix(c,mix(hex(172.,190.,212.),hex(255.,251.,240.),smoothstep(-.10,.10,a-b+.02)),cloud*.88);
        // Hoe verder de vlucht, hoe dichter bij de ruimte.
        float up=smoothstep(-.10,.30,d.y+.06); c=mix(c,mix(hex(58.,120.,206.),hex(7.,12.,40.),smoothstep(-.08,.22,d.y)),k*mix(.25,1.,up));
        vec2 g=d.xy/(1.+max(0.,-d.z))*70., id=floor(g), f=fract(g)-.5; float s=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453); vec2 o=vec2(fract(s*91.),fract(s*47.))*.6-.3; c+=vec3(.85,.9,1.)*step(.90,s)*smoothstep(.07*fract(s*17.)+.025,.0,length(f-o))*smoothstep(-.02,.16,d.y)*k;
        gl_FragColor=vec4(c,1.);${OUT}
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` });
  m.onBeforeCompile=(_,r)=>{ if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } };
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),m); dome.frustumCulled=false; dome.renderOrder=3; root.add(dome); return dome;
}
/* Zee als schijf rond de camera. ball = straal van de aarde: bij onzinnige gokken wordt de wereld een bol. */
export function sea(root,u) {
  const R=90, N=120, p=[], i=[]; for (let r=0; r<=R; r++) for (let j=0; j<N; j++) { const d=2*(1.13**r), a=j/N*tau; p.push(Math.sin(a)*d,0,Math.cos(a)*d); if (r<R) { const e=r*N+j, f=r*N+(j+1)%N; i.push(e,e+N,f,f,e+N,f+N); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(i);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u,vertexShader:'uniform float ball; varying vec3 vWorld; void main(){ vec3 p=position; p.xz+=cameraPosition.xz; float d=length(position); p.y=-min(d*d/(2.*ball),d*.9); vWorld=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec3 vWorld; ${GLSL}
      void main(){ vec3 v=cameraPosition-vWorld; float d=length(v), edge=pow(1.-clamp(v.y/d,0.,1.),4.); vec2 p=vWorld.xz, dx=dFdx(p), dy=dFdy(p);
        vec3 a=textureGrad(tex,p/vec2(150.,90.)+time*vec2(.006,.011),dx/vec2(150.,90.),dy/vec2(150.,90.)).rgb, b=textureGrad(tex,p.yx/vec2(26.,34.)+time*vec2(-.016,.012),dx.yx/vec2(26.,34.),dy.yx/vec2(26.,34.)).rgb, e=textureGrad(tex,p/vec2(900.,520.),dx/vec2(900.,520.),dy/vec2(900.,520.)).rgb;
        float w=a.r*.5+b.r*.5; vec3 c=mix(hex(8.,62.,104.),hex(24.,126.,150.),smoothstep(.32,.68,w)); c=mix(c,hex(10.,78.,128.),.5*smoothstep(.4,.65,e.r));
        // Lichter en groener in het ondiepe water bij de kust.
        float shore=min(length((p-vec2(0.,74.))/vec2(1.35,1.))-88.,length((p-far.xy)/vec2(1.45,1.))-90.*far.z); c=mix(c,hex(54.,178.,172.),.62*smoothstep(75.,4.,shore)); { vec2 e=(p-far.xy)/vec2(130.,1.); float front=e.y-84.*far.z; c=mix(c,hex(44.,78.,70.),.62*smoothstep(1.,.86,abs(e.x)+(w-.5)*.12)*exp(-max(0.,front)/(d*.16))*step(0.,front)*far.z); } c=mix(c,vec3(.95,1.,1.),smoothstep(.60,.74,w+.10*smoothstep(30.,6.,shore))*(.16+.6*smoothstep(26.,6.,shore)));
        vec3 n=normalize(vec3((a.g-.4)*.5+(b.r-.5)*.8,2.4,(a.b-.5)*.8+(b.g-.4)*.5)); float glint=pow(max(0.,dot(reflect(-v/d,n),sunny)),60.); c=mix(c,haze(-v)*.92,.12+.62*edge)+hex(255.,246.,220.)*glint*.8;
        gl_FragColor=vec4(air(c,vWorld,.85),1.);${OUT} }` }));
  m.frustumCulled=false; m.renderOrder=1; root.add(m); return m;
}

/* ---------- eilanden ---------- */
const jag=x=>4.2*(noise(x*.07+20,3,1)-.5)*2+1.6*(noise(x*.3+5,7,2)-.5)*2;
/* way = 1: het eiland waar we staan (rand naar -z). way = -1: het andere, met dezelfde rand maar dan van de overkant. */
export const reach=(way,a,rx,rz,cz)=>{ // straal van de kust in richting a, gezien vanaf het midden
  const s=Math.sin(a), c=Math.cos(a), wob=1+.10*(noise(s*2.2+way*3+9,1,c*2.2)-.5)+.05*(noise(s*7,way+5,c*7)-.5), e=wob/Math.hypot(s/rx,c/rz); let r=e;
  if (c*way<0) for (let i=0; i<4; i++) { const x=s*r, line=(EDGE+jag(x)-cz)/c; r=Math.min(e,line); } return r; };
const strip=x=>smooth(15,8.5,Math.abs(x));
export function heightOf(way,x,z,cz) {
  const flat=strip(x), back=way>0?0:smooth(-60,-150,z), roll=2.6*(noise(x*.035+way*7,3,z*.035)-.42)+1.0*(noise(x*.11,6,z*.11+way)-.5);
  return TOP+(roll*smooth(6,26,Math.abs(x))+ (way>0?5*smooth(40,120,Math.abs(x)):0)+(back*34*Math.exp(-(((x+70)/50)**2))+back*17*Math.exp(-(((x-82)/42)**2)))*smooth(12,62,Math.abs(x)))*(1-flat);
}
export function island(way,rx,rz,cz) {
  const R=46, C=15, N=way>0?300:240, p=[], c=[], idx=[], a=new THREE.Color(), b=new THREE.Color();
  for (let r=0; r<=R+C; r++) for (let j=0; j<N; j++) {
    const w=j/N*tau, L=reach(way,w,rx,rz,cz), s=Math.sin(w), o=Math.cos(w), q=Math.min(1,r/R), d=q**.82*L; let x=s*d, z=cz+o*d, y=heightOf(way,x,z,cz);
    const rim=smooth(.94,1,q); y-=.9*rim*rim*noise(x*.2,1,z*.2);
    if (r>R) { const k=(r-R)/C, crag=noise(x*.13+3,k*4.2,z*.13), ledge=Math.floor(k*6)/6; y=y*(1-k)-3*k; const inn=(1.1*ledge+3.6*(crag-.25)*Math.sin(Math.min(1,k*1.4)*2.6))*.8; x-=s*Math.max(0,inn); z-=o*Math.max(0,inn);
      const band=Math.sin(y*1.55+noise(x*.05,2,z*.05)*7); a.set('#b98a62').lerp(b.set(band>.1?'#7a5a4c':'#cfa77c'),.55+.3*Math.abs(band)); a.lerp(b.set('#5e4b48'),.45*smooth(.62,.8,crag)); a.lerp(b.set('#f4efe4'),.6*smooth(.72,.8,noise(x*.3,y*.7,z*.3))); a.lerp(b.set('#6fa045'),smooth(.12,.0,k)*.9); a.lerp(b.set('#33433f'),smooth(2.9,1.2,y)*.8); a.lerp(b.set('#f2fbfb'),smooth(.62,.45,noise(x*.22,3,z*.22))*0+smooth(1.0+1.1*noise(x*.3,3,z*.3),.1,y)); }
    else { const f=noise(x*.045+way*3,4,z*.045), g=noise(x*.4,8,z*.4); a.set('#5c9440').lerp(b.set('#94b554'),.75*f+.3*(g-.5)); a.lerp(b.set('#437d3b'),.55*smooth(.55,.75,noise(x*.08,1,z*.08+9)));
      const cell=Math.floor((x+400+z*.12)/46)*7+Math.floor((z+600-x*.1)/38)*13; if (Math.abs(x)>17) a.lerp(b.set(['#7fa848','#528c3d','#b3b864','#6a9c46','#c9b868'][Math.floor(rnd(cell+way)*5)]),way>0?.38:.62); a.lerp(b.set('#93b95c'),strip(x)*.55*(1-rim)); a.lerp(b.set('#e39ab4'),.34*rim*smooth(.5,.7,g)); }
    p.push(x,y,z); c.push(a.r,a.g,a.b); if (r<R+C) { const e=r*N+j, f=r*N+(j+1)%N; idx.push(e,e+N,f,f,e+N,f+N); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Onderkant voor het eiland dat zo ver weg ligt dat het door de ruimte zweeft.
export function keel(rx,rz,cz) { const R=22, N=160, p=[], c=[], idx=[], a=new THREE.Color(), b=new THREE.Color(); for (let r=0; r<=R; r++) for (let j=0; j<N; j++) { const k=r/R, w=j/N*tau, s=Math.sin(w), o=Math.cos(w), n=noise(s*3+k*2,k*6,o*3), L=reach(-1,w,rx,rz,cz)*Math.max(0,1-k)**.7*(.98+.3*(n-.5)*Math.min(1,k*5)); const y=2-105*k**1.15+14*(n-.5)*Math.min(1,k*5); p.push(s*L,y,cz+o*L); a.set(k<.16?'#6d4b3a':'#8a6d5c').lerp(b.set(n>.55?'#c09a78':'#4a3a3c'),.6*Math.abs(n-.5)*2+.15); c.push(a.r,a.g,a.b); if (r<R) { const e=r*N+j, f=r*N+(j+1)%N; idx.push(e,e+N,f,f,e+N,f+N); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(idx); g.computeVertexNormals(); return g; }

const STONE=['#b9ab98','#9d907f','#cabda9','#8b8074'];
const cottage=(g,k,x,y,z,turn,w=9)=>{ const h=k.group(g,x,y,z); h.rotation.y=turn; k.box(h,'#f5efe2',0,1.6,0,w,3.6,5.4); k.plate(h,'#5c6470',[[-3.1,0],[0,2.7],[3.1,0]],w+.5,0).rotation.y=Math.PI/2; h.children.at(-1).position.y=3.3; for (const s of [-1,1]) { k.box(h,'#e6dcc9',s*(w/2-.5),6.2,0,1.0,1.8,1.1); shine(k.box(h,'#33475c',s*w*.27,1.9,2.73,1.1,1.3,.1),.8); k.box(h,'#ffffff',s*w*.27,1.9,2.70,1.45,1.65,.08); } k.box(h,'#2f6f8f',0,1.35,2.74,1.1,2.3,.1); };
const dyke=(g,k,pts,at)=>{ for (let e=1; e<pts.length; e++) { const [x,z]=pts[e-1], [X,Z]=pts[e], n=Math.ceil(Math.hypot(X-x,Z-z)/.95), t=Math.atan2(Z-z,X-x); for (let i=0; i<n; i++) { const q=(i+.5)/n, a=x+(X-x)*q, b=z+(Z-z)*q, y=at(a,b); for (const [Y,H,o] of [[.22,.62,0],[.80,.48,.4]]) { const m=k.box(g,STONE[Math.floor(rnd(i*3+e+x+Y*7)*4)],a+Math.cos(t)*o,y+Y,b+Math.sin(t)*o,.9+.12*rnd(i+Y),H+.12*rnd(i+e+Y),.66-.16*Y+.1*rnd(i*2+Y)); m.rotation.set(.05*(rnd(i+4)-.5),-t+.16*(rnd(i+Y)-.5),.08*(rnd(i+9)-.5)); } } } };
export const nearThings=cz=>bake((g,k)=>{ const at=(x,z)=>heightOf(1,x,z,cz);
  cottage(g,k,33,at(33,18),18,-.55,10); dyke(g,k,[[17,60],[17.5,30],[22,4],[30,-9]],at); dyke(g,k,[[-20,64],[-21,34],[-27,8],[-44,-6]],at); dyke(g,k,[[-21,34],[-60,40]],at); dyke(g,k,[[45,14],[80,8]],at);
  // Windzak, witte bakens langs de grasbaan.
  k.rod(g,'#f4f4ee',[-13.5,TOP-.2,-3],[-13.5,TOP+6,-3],.09); for (let i=0; i<5; i++) { const q=k.disc(g,i%2?'#fff8ee':'#ee6a2c',-13.1+i*.62,TOP+5.7-.07*i,-3,.48-.045*i,.63,.43-.045*i,14); q.rotation.z=-Math.PI/2-.12; }
  for (const s of [-1,1]) for (let i=0; i<6; i++) k.box(g,'#fdfbf2',s*8.6,TOP+.06,44-i*10.5,.42,.2,1.1,.05);
});
export const farThings=cz=>bake((g,k)=>{ const at=(x,z)=>heightOf(-1,x,z,cz);
  for (const [x,z,t] of [[-30,-46,.5],[-46,-54,.2],[36,-52,-.4],[62,-70,-.2],[-74,-78,.3]]) cottage(g,k,x,at(x,z),z,t,11); dyke(g,k,[[17,-34],[20,-62],[18,-120]],at); dyke(g,k,[[-20,-34],[-19,-70],[-22,-124]],at); dyke(g,k,[[-19,-70],[-100,-66]],at); dyke(g,k,[[20,-62],[100,-84]],at);
  for (const s of [-1,1]) for (let i=0; i<8; i++) k.box(g,'#fdfbf2',s*8.6,TOP+.2,-26-i*12,.9,.5,2.4,.06);
  // Vuurtoren op de punt.
  const x=84, z=-46, y=at(x,z)-1; k.disc(g,'#fbf6ea',x,y+11,z,3.0,22,2.1,20); k.disc(g,'#d9452f',x,y+12,z,2.75,4,2.5,20); k.disc(g,'#3a4152',x,y+22.4,z,3.0,.6,3.0,20); shine(k.disc(g,'#ffeaa6',x,y+24,z,1.6,2.8,1.6,14),.9); k.disc(g,'#d9452f',x,y+26.2,z,2.1,1.7,.1,16); k.box(g,'#fbf6ea',x-7,y+3,z,8,5,6);
});
// Wegwijzer van hout, met de naam van de overkant.
export function signpost(root,u) {
  const c=document.createElement('canvas'); c.width=512; c.height=96; const x=c.getContext('2d'); x.fillStyle='#f3ead4'; x.fillRect(0,0,512,96); for (let i=0; i<60; i++) { x.fillStyle=i%2?'rgba(150,120,80,.10)':'rgba(255,255,255,.16)'; x.fillRect(0,rnd(i)*96,512,1+2*rnd(i+3)); } x.fillStyle='#27384c'; x.font='700 52px Georgia, serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillText('PAPA WESTRAY',244,51); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4;
  const s=new THREE.Shape([[-2.5,-.42],[2.25,-.42],[2.75,0],[2.25,.42],[-2.5,.42]].map(p=>new THREE.Vector2(...p))), g=new THREE.ExtrudeGeometry(s,{ depth:.12,bevelEnabled:false }), U=g.attributes.uv, P=g.attributes.position; for (let i=0; i<U.count; i++) U.setXY(i,(P.getX(i)+2.5)/5.25,(P.getY(i)+.42)/.84);
  const q=new THREE.Group(), board=new THREE.Mesh(g,clear(new THREE.MeshLambertMaterial({ map:t }),u)); board.position.set(.3,2.75,.1); const pole=new THREE.Mesh(new THREE.CylinderGeometry(.11,.13,3.6,10).translate(0,1.7,0),clear(new THREE.MeshLambertMaterial({ color:'#7a6650' }),u)); for (const m of [board,pole]) { m.castShadow=true; q.add(m); } root.add(q); return q;
}
// Een schaap met dikke vacht en een zwarte kop, kijkt naar +z.
export function sheep() {
  const W='#f6f0e2', K='#2b2628', c=new Clay(W,.09); c.ball([0,.74,-.06],[.33,.32,.52]).ball([0,.78,.3],[.27,.28,.24]).ball([0,.76,-.42],[.28,.28,.22]).limb([0,.86,.42],[0,1.02,.56],.17,.13,{ k:.08 }).ball([0,1.12,.55],[.12,.09,.12],{ k:.05 }).ball([0,.7,-.66],[.07,.12,.06],{ k:.05 });
  c.rough((x,y,z)=>z>.62?0:.022*(noise(x*15,y*15,z*15)*2-1)+.016*Math.abs(Math.sin(x*21+z*9)*Math.sin(y*19)*Math.sin(z*20)));
  const h=new Clay(K,.04); h.ball([0,1.03,.68],[.10,.115,.13]).limb([0,1.0,.74],[0,.90,.88],.085,.062,{ k:.04 }).ball([.14,1.07,.63],[.10,.035,.045],{ both:true,k:.03,rot:[0,0,-.35] }); for (const [x,z] of [[.15,.28],[.15,-.36]]) h.limb([x,.5,z],[x,.04,z],.05,.042,{ both:true,k:.02 });
  const L=[[c.build({ cell:.062,box:[-.46,.3,-.8,.46,1.3,.78],shade:.7 })],[h.build({ cell:.04,box:[-.32,-.02,-.5,.32,1.22,1.0],shade:.5 })]]; for (const s of [-1,1]) L.push([orb(s*.075,1.06,.775,.016,.018,.014,undefined,8),'#e8c65a',{ gloss:1 }]); return join(L);
}
// Gras en zilte bloemen op de voorgrond.
export function meadow(root,u,cz) {
  const p=[],c=[],nr=[],k=new THREE.Color(); for (let i=0; i<7; i++) { const a=i*2.4, r=.2*Math.sqrt(i/7), x=Math.sin(a)*r, z=Math.cos(a)*r, h=.36+.24*rnd(i), w=.032, lx=x*2.1+.12*(rnd(i+3)-.5), lz=z*2.1; for (const [q,t] of [[[x-w,0,z],'#4c8034'],[[x+w,0,z],'#4c8034'],[[lx,h,lz],'#b5c76c']]) { p.push(...q); k.set(t); c.push(k.r,k.g,k.b); nr.push(-.2,.95,.2); } }
  const g=new THREE.BufferGeometry(); for (const [n,v] of [['position',p],['color',c],['normal',nr]]) g.setAttribute(n,new THREE.Float32BufferAttribute(v,3));
  const put=(geo,mat,count,free,size)=>{ const m=new THREE.InstancedMesh(geo,mat,count), o=new THREE.Object3D(); let n=0; for (let i=0; n<count&&i<count*8; i++) { const z=EDGE+76*rnd(i*1.7+count)**.8, x=(rnd(i*2.3+count)-.5)*(110-z*.5); const a=Math.atan2(x,z-cz), d=Math.hypot(x,z-cz)/reach(1,a,NEAR[0],NEAR[1],cz); if (d>.975||!free(x,z,d,i)) continue; o.position.set(x,heightOf(1,x,z,cz)-.03,z); o.rotation.y=rnd(i)*tau; o.scale.setScalar(size*(.7+.7*rnd(i+5))); o.updateMatrix(); m.setMatrixAt(n++,o.matrix); } m.count=n; m.frustumCulled=false; m.receiveShadow=true; root.add(m); return m; };
  const sway='transformed.x+=.10*position.y*sin(time*1.7+instanceMatrix[3].x*.6+instanceMatrix[3].z*.3);';
  put(g,clear(new THREE.MeshLambertMaterial({ vertexColors:true,side:THREE.DoubleSide }),u,{ vertex:sway,plain:true }),5000,x=>Math.abs(x)>8.2+1.5*rnd(x*9),1.25);
  const pink=new THREE.BufferGeometry(); { const P=[],Q=[],N=[]; for (let i=0; i<5; i++) { const a=i*1.257, x=.15*Math.sin(i*2.4)*(i?1:0), z=.15*Math.cos(i*2.4)*(i?1:0), h=.27+.1*rnd(i); const tri=(A,B,C,t)=>{ for (const v of [A,B,C]) { P.push(...v); k.set(t); Q.push(k.r,k.g,k.b); N.push(-.2,.95,.25); } }; tri([x-.01,0,z],[x+.01,0,z],[x,h,z],'#5b9a3a'); for (let e=0; e<6; e++) { const s=e*1.047, t=s+1.047; tri([x,h+.05,z],[x+.075*Math.sin(s),h,z+.075*Math.cos(s)],[x+.075*Math.sin(t),h,z+.075*Math.cos(t)],e%2?'#f5b3ca':'#e889ac'); } } pink.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); pink.setAttribute('color',new THREE.Float32BufferAttribute(Q,3)); pink.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); }
  put(pink,clear(new THREE.MeshLambertMaterial({ vertexColors:true,side:THREE.DoubleSide }),u,{ vertex:sway,plain:true }),420,(x,z,d,i)=>Math.abs(x)>8.8&&(d>.84||rnd(i+9)>.86)&&noise(x*.16,2,z*.16)>.45,1.7);
}
export const NEAR=[118,92], NEARZ=74, FAR=[128,84], FARZ=-98;
