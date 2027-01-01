// Een gravelbaan in de lage avondzon. De bal vliegt zo hard als de gok, van het racket dat hem net sloeg; wie het vasthield zie je niet.
// Heel zacht: plof, en hij rolt een eindje. Harder: het net bolt, het hek deukt, de tribune valt om. Absurd hard: een baan om de aarde.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { join, noise, wire, orb } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte, blotMaterial } from '../studio.js';
import { mist } from '../daybreak.js';
import { glowTexture } from '../models.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { earthMap } from './sealife.js';

const mix=(a,b,k)=>a+(b-a)*k, col=c=>new THREE.Color(c), HALF=11.885, WIDE=5.485, SINGLE=4.115, FENCE=-17.6, HIGH=3.7, ORBIT=4.47; // meters; ORBIT: rond de 29.500 km/u
const tinted=(g,fn)=>{ const P=g.attributes.position, N=g.attributes.normal, C=new Float32Array(P.count*3), c=new THREE.Color(); for (let i=0; i<P.count; i++) { fn(c,P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i)); C.set([c.r,c.g,c.b],i*3); } g.setAttribute('color',new THREE.BufferAttribute(C,3)); return g; };
const canvas=(w,h,draw,repeat=true)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); if (repeat) t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; };
let sheets;
function textures() {
  if (sheets) return sheets;
  const N=256, d=new Uint8Array(N*N*4); // gravel: fijn gruis, veegstrepen van de sleepmat
  for (let y=0; y<N; y++) for (let x=0; x<N; x++) { const a=x/N*tau, b=y/N*tau, q=noise(Math.cos(a)*2+9,Math.sin(a)*2+Math.cos(b)*2,Math.sin(b)*2+3), f=noise(Math.cos(a)*9+2,Math.sin(a)*9+Math.cos(b)*9,Math.sin(b)*9), k=rnd(x*3.7+y*91.3), v=.50+.34*(q-.5)+.20*(f-.5)+.10*Math.sin(x/N*tau*17+q*3)*.35+(k>.985?.30:k<.02?-.30:.12*(k-.5)); d.fill(clamp(v)*255,(y*N+x)*4,(y*N+x)*4+4); }
  const grit=new THREE.DataTexture(d,N,N); grit.wrapS=grit.wrapT=THREE.RepeatWrapping; grit.magFilter=THREE.LinearFilter; grit.minFilter=THREE.LinearMipmapLinearFilter; grit.generateMipmaps=true; grit.anisotropy=8; grit.needsUpdate=true;
  const mesh=canvas(64,64,(x,w)=>{ x.clearRect(0,0,w,w); x.strokeStyle='#fff'; x.lineWidth=5; for (const q of [0,32,64]) { x.beginPath(); x.moveTo(q,0); x.lineTo(q,64); x.moveTo(0,q); x.lineTo(64,q); x.stroke(); } });
  const chain=canvas(64,64,(x,w)=>{ x.clearRect(0,0,w,w); x.strokeStyle='#fff'; x.lineWidth=4.5; for (const q of [-64,0,64]) { x.beginPath(); x.moveTo(q,0); x.lineTo(q+64,64); x.moveTo(q+64,0); x.lineTo(q,64); x.stroke(); } });
  return sheets={ grit,mesh,chain };
}

/* ---------- vormen ---------- */
function ballGeo() { // vilt met een doorlopende naad
  const S=[], n=90, A=.44; for (let i=0; i<n; i++) { const t=i/n*tau, a=Math.PI/2-(Math.PI/2-A)*Math.cos(t), b=t/2+A*Math.sin(2*t); S.push(V(Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a))); } for (let i=0; i<n; i++) { const t=i/n*tau+tau, a=Math.PI/2-(Math.PI/2-A)*Math.cos(t), b=t/2+A*Math.sin(2*t); S.push(V(Math.sin(a)*Math.cos(b),Math.sin(a)*Math.sin(b),Math.cos(a))); }
  const g=new THREE.SphereGeometry(1,72,48), P=g.attributes.position, p=V(), c0=col('#cfe42a'), c1=col('#f2f6e6'), c2=col('#8fa012');
  tinted(g,(c,x,y,z)=>{ p.set(x,y,z).normalize(); let m=9; for (const s of S) m=Math.min(m,s.distanceToSquared(p)); m=Math.sqrt(m); c.copy(c0).multiplyScalar(.86+.28*noise(x*17,y*17,z*17)); c.lerp(c2,smooth(.135,.085,m)*.65); c.lerp(c1,smooth(.082,.058,m)); });
  for (let i=0; i<P.count; i++) { p.fromBufferAttribute(P,i); let m=9; for (const s of S) m=Math.min(m,s.distanceToSquared(p)); m=Math.sqrt(m); p.multiplyScalar(1-.022*smooth(.10,.05,m)+.010*(noise(p.x*30,p.y*30,p.z*30)-.5)); P.setXYZ(i,p.x,p.y,p.z); } g.computeVertexNormals(); return g;
}
function lines() { const L=[], q=(x,z,w,d)=>L.push([new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2).translate(x,.006,z),'#f3ece2']); for (const s of [-1,1]) { q(0,s*HALF,WIDE*2+.05,.10); q(0,s*6.4,SINGLE*2,.055); q(0,s*(HALF-.12),.055,.24); q(s*WIDE,0,.055,HALF*2); q(s*SINGLE,0,.055,HALF*2); } q(0,0,.055,12.8); return join(L); }
const chair=()=>bake((g,{ box,rod })=>{ const W='#3f6b52'; for (const [x,z] of [[-.42,-.42],[.42,-.42],[-.42,.42],[.42,.42]]) rod(g,W,[x*1.35,0,z*1.35],[x*.72,1.9,z*.72],.035); for (let i=1; i<6; i++) rod(g,W,[.42*(1.35-.105*i)-.01,i*.32,-.42*(1.35-.105*i)],[.42*(1.35-.105*i)-.01,i*.32,.42*(1.35-.105*i)],.024); box(g,'#d9b27a',0,1.93,0,.72,.06,.72,.02); box(g,'#d9b27a',-.33,2.32,0,.06,.72,.70,.02); for (const s of [-1,1]) box(g,'#d9b27a',0,2.2,s*.36,.62,.05,.07,.015); box(g,W,.44,1.35,0,.32,.04,.6,.01); shine(rod(g,'#e8e4da',[-.34,2.6,0],[-.34,3.3,0],.02),.6); });
// Het racket van de service, ruim groter dan echt zodat je het ook ver weg herkent: het blad om de oorsprong, de steel naar beneden.
const racket=()=>bake((g,{ curve,rod,disc })=>{ const a=.150, b=.195, R='#d8452c', C='#f6ecd6', oval=(k,z)=>Array.from({ length:44 },(_,i)=>{ const t=i/44*tau; return [Math.sin(t)*a*k*(1-.05*Math.cos(t)),Math.cos(t)*b*k,z]; });
  shine(curve(g,R,oval(1,0),.0125,true),.8); shine(curve(g,C,oval(1.012,.0),.0070,true),.5); for (let i=-7;i<=7;i++) { const x=i*.0195, l=b*.97*Math.sqrt(Math.max(0,1-(x/(a*.97))**2)); rod(g,'#fffdf2',[x,-l,.001],[x,l,.001],.0016); } for (let i=-9;i<=9;i++) { const y=i*.0200, l=a*.97*Math.sqrt(Math.max(0,1-(y/(b*.97))**2)); rod(g,'#fffdf2',[-l,y,-.001],[l,y,-.001],.0016); }
  for (const s of [-1,1]) shine(rod(g,R,[s*.082,-b*.84,0],[s*.010,-b-.155,0],.0115),.8); shine(rod(g,C,[-.046,-b-.062,0],[.046,-b-.062,0],.0095),.5); shine(disc(g,R,0,-b-.18,0,.0165,.09),.8); disc(g,'#26304a',0,-b-.325,0,.0205,.215,.0190,8); for (let i=0;i<9;i++) disc(g,i%2?'#38456a':'#2b3553',0,-b-.235-i*.0225,0,.0212,.018,.0206,8); shine(disc(g,C,0,-b-.438,0,.0250,.016),.4); });
// Bomen achter de baan: cipressen en parasoldennen.
function grove() {
  const L=[], shade=(a,b,s)=>(c,x,y,z,nx,ny)=>c.set(a).lerp(col(b),clamp(.25+.5*ny+.5*(noise(x*1.7+s,y*1.7,z*1.7)-.4)));
  for (let i=0; i<17; i++) { const x=(i-8)*4.6+2*(rnd(i)-.5), z=-34-9*rnd(i+5); if (i%3) { const h=6.5+4.5*rnd(i+9), g=new THREE.SphereGeometry(1,14,16), P=g.attributes.position; for (let k=0; k<P.count; k++) { const X=P.getX(k), Y=P.getY(k), Z=P.getZ(k), t=(Y+1)/2, r=(.75+.65*noise(X*3+i,Y*7,Z*3))*(1.05-.72*t)*1.25; P.setXYZ(k,X*r,t*h,Z*r); } g.computeVertexNormals(); g.scale(1,1.15,1).translate(x,-h*.12,z); L.push([tinted(g,shade('#1d3a2c','#5f8a45',i)),null]); }
    else { const h=6+2.5*rnd(i+3); L.push([wire([[x,0,z],[x+.3,h*.5,z],[x-.1,h,z]],.22,6,6),'#5a3a28']); for (let q=0; q<5; q++) { const g=new THREE.SphereGeometry(1,14,9), P=g.attributes.position; for (let k=0; k<P.count; k++) { const m=.8+.45*noise(P.getX(k)*2.5+q,P.getY(k)*2.5,P.getZ(k)*2.5+i); P.setXYZ(k,P.getX(k)*m,P.getY(k)*m,P.getZ(k)*m); } g.computeVertexNormals(); g.scale(2.0,.85,1.8).translate(x+Math.cos(q*1.3)*1.5*(q?1:0),h+.5+.3*Math.sin(q*2),z+Math.sin(q*1.3)*1.3*(q?1:0)); L.push([tinted(g,shade('#26452c','#7a9c48',i+q)),null]); } } }
  return join(L);
}

let shapes;
export function serve(root,kit) {
  const { group,mesh,batch }=kit, scene=root.parent, tex=textures();
  shapes??={ ball:ballGeo(),lines:lines(),chair:chair(),grove:grove(),racket:racket() };
  mood(root,{ sky:1.05,key:3.7,rim:1.15,skyColor:'#ffd9c8',groundColor:'#a8583a',keyColor:'#ffc98a',rimColor:'#cfdcff',from:[-9,6.2,-7] });
  const [hemi,sun,fill]=scene.children.filter(o=>o.isLight); fill.position.set(4,5,9); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0007; sun.shadow.normalBias=.03; sun.shadow.radius=3; root.add(sun.target);
  const FOG=col('#d98a72'); scene.fog=new THREE.Fog(FOG,26,120);

  /* ---------- lucht, en het heelal voor wie veel te hard slaat ---------- */
  const U={ time:{ value:0 },space:{ value:0 },haze:{ value:FOG } }, sky=new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:U,vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; uniform float time,space; uniform vec3 haze; vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
      void main(){ vec3 d=normalize(dir); float h=max(0.,d.y), az=atan(d.x,-d.z); vec3 c=mix(hex(255.,190.,128.),hex(238.,132.,112.),smoothstep(0.,.13,h)); c=mix(c,hex(168.,92.,128.),smoothstep(.09,.30,h)); c=mix(c,hex(66.,62.,128.),smoothstep(.25,.75,h));
        float o=length(vec2(az+.30,(d.y-.115)*1.1)); c+=hex(255.,196.,120.)*(.75*exp(-o*7.)+.35*exp(-o*2.2)); c=mix(c,vec3(1.,.93,.72),smoothstep(.040,.035,o));
        for(int i=0;i<3;i++){ float f=float(i), y=.17+.065*f+.012*sin(az*5.+f*2.)+.006*sin(az*13.+f), w=.007+.010*max(0.,sin(az*3.1+f*2.3+time*.004)+.25*sin(az*11.+f)); float k=smoothstep(w,0.,abs(d.y-y)); c=mix(c,mix(hex(255.,170.,128.),hex(255.,222.,170.),exp(-o*2.)),k*.55); }
        c=mix(c,mix(hex(30.,18.,58.),hex(4.,5.,20.),smoothstep(-.5,.3,d.y)),space); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` });
  sky.onBeforeCompile=(_,r)=>{ if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } };
  const dome=mesh(root,new THREE.SphereGeometry(1,32,20),sky); dome.frustumCulled=false; dome.renderOrder=-10;

  /* ---------- baan ---------- */
  const place=group(root), hit={ at:{ value:V() },deep:{ value:0 },wide:{ value:1 },hole:{ value:0 },sag:{ value:0 } }, burn={ from:{ value:new THREE.Vector2() },to:{ value:new THREE.Vector2() },hot:{ value:0 } };
  const clay=matte({ roughness:.93 }), was=clay.onBeforeCompile; clay.onBeforeCompile=sh=>{ was(sh); Object.assign(sh.uniforms,{ grit:{ value:tex.grit },bFrom:burn.from,bTo:burn.to,bHot:burn.hot,time:U.time }); sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vXZ;').replace('#include <begin_vertex>','#include <begin_vertex>\nvXZ=position.xz;');
    sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vXZ; uniform sampler2D grit; uniform vec2 bFrom,bTo; uniform float bHot,time;').replace('#include <color_fragment>','#include <color_fragment>\nfloat g1=texture2D(grit,vXZ*.55).r, g2=texture2D(grit,vXZ.yx*.085+.3).r, g3=texture2D(grit,vXZ*vec2(2.6,2.2)).r; float gr=.40*g1+.62*g2+.50*g3; diffuseColor.rgb*=.12+1.25*gr*gr+.25*gr; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.62,.36,.24),smoothstep(.52,.78,g2)*.30);\nvec2 bd=bTo-bFrom; float bu=dot(vXZ-bFrom,bd)/dot(bd,bd), bw=abs(dot(vXZ-bFrom,vec2(-bd.y,bd.x))/length(bd))+.10*(g1-.5); float scar=bHot*smoothstep(-.03,.02,bu)*step(bu,1.02); diffuseColor.rgb*=1.-.86*scar*smoothstep(.55,.16,bw);')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vec3(1.,.30,.04)*scar*smoothstep(.17,.02,bw)*(1.5+.4*sin(time*2.+bu*30.));'); }; clay.customProgramCacheKey=()=>'gravel';
  const ground=mesh(place,tinted(new THREE.PlaneGeometry(260,200,1,1).rotateX(-Math.PI/2).translate(0,0,-70),(c)=>c.set('#c85f38')),clay); ground.receiveShadow=true;
  const paint=mesh(place,shapes.lines,matte({ roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4 })); paint.receiveShadow=true;
  const trees=mesh(place,shapes.grove,matte({ roughness:.9 }));

  /* Doek dat meegeeft: het net (hit op z = 0) en het hek (hit op FENCE). De deuk volgt in de shader. */
  const cloth=(opts,{ uv='',key,h })=>{ const m=new THREE.MeshStandardMaterial({ side:THREE.DoubleSide,roughness:.85,...opts }); m.onBeforeCompile=sh=>{ Object.assign(sh.uniforms,h); sh.vertexShader=sh.vertexShader.replace('#include <common>',`#include <common>\nuniform vec3 at; uniform float deep,wide,sag; varying vec2 vFrom; vec3 give(vec3 p){ vec2 d=(p.xy-at.xy)/wide; float r=length(d), a=atan(d.y,d.x), k=exp(-r*r*.9); p.z-=deep*k*(1.+.22*sin(a*9.)*smoothstep(.1,.8,r)*exp(-r)); p.xy-=d*wide*k*.16*min(deep,1.5); p.y-=sag*k*.9; return p; }`)
        .replace('#include <beginnormal_vertex>','vec3 q0=give(position), qx=give(position+vec3(.05,0.,0.)), qy=give(position+vec3(0.,.05,0.)); vec3 objectNormal=normalize(cross(qx-q0,qy-q0));').replace('#include <begin_vertex>','vec3 transformed=give(position); vFrom=(position.xy-at.xy);');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vFrom; uniform float hole,deep,wide;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nfloat ha=atan(vFrom.y,vFrom.x), hr=length(vFrom), jag=hole*(1.+.16*sin(ha*7.)+.10*sin(ha*13.+1.)+.06*sin(ha*23.)); if(hr<jag) discard;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nvec2 dw=vFrom/wide; float dk=exp(-dot(dw,dw)*1.3)*min(1.,deep); diffuseColor.rgb*=1.-dk*clamp(.42+.75*dw.y,-.35,.80);\nfloat rim=smoothstep(jag+.20,jag,hr)*step(.05,hole); diffuseColor.rgb*=1.-.8*smoothstep(jag+.9,jag,hr)*step(.05,hole); totalEmissiveRadiance+=vec3(1.,.36,.06)*rim*2.2;'); }; m.customProgramCacheKey=()=>'doek'+key; return m; };
  const strip=(w,h,nx,ny,ru,rv)=>{ const g=new THREE.PlaneGeometry(w,h,nx,ny).translate(0,h/2,0), T=g.attributes.uv; for (let i=0; i<T.count; i++) T.setXY(i,T.getX(i)*ru,T.getY(i)*rv); return g; };
  // Net, met band, middenriem en palen.
  const nh={ at:{ value:V(0,.6,0) },deep:{ value:0 },wide:{ value:1.1 },hole:{ value:0 },sag:{ value:0 } }, net=group(place);
  mesh(net,strip(12.6,.93,90,8,12.6/.09,.93/.09),cloth({ map:tex.mesh,color:'#2c2a33',transparent:true,alphaTest:.02 },{ key:'net',h:nh })); const band=mesh(net,(()=>{ const g=new THREE.PlaneGeometry(12.6,.075,90,1).translate(0,.925,.012); return g; })(),cloth({ color:'#fbf6ec' },{ key:'net',h:nh })); band.castShadow=true;
  mesh(net,bake((g,{ box,disc,ball })=>{ box(g,'#fbf6ec',0,.46,.02,.055,.92,.01); for (const s of [-1,1]) { shine(disc(g,'#2f5f4a',s*6.35,.54,0,.05,1.08,.05,18),.6); shine(ball(g,'#d9c27a',s*6.35,1.09,0,.06),.8); } }),matte({ roughness:.6 })).castShadow=true;
  // Hek: onderaan groen winddoek, daarboven gaas, palen die meebuigen.
  const fence=group(place,0,0,FENCE), wall=mesh(fence,strip(40,1.75,130,12,1,1),cloth({ color:'#3f9470' },{ key:'hek',h:hit })), gauze=mesh(fence,strip(40,HIGH,130,16,40/.16,HIGH/.16),cloth({ map:tex.chain,color:'#a9b4ac',transparent:true,alphaTest:.03 },{ key:'hek',h:hit })); wall.position.z=.03; wall.receiveShadow=true; wall.castShadow=true; gauze.renderOrder=1;
  const POSTS=15, posts=batch(place,new THREE.CylinderGeometry(.045,.045,HIGH,10).translate(0,HIGH/2,0),new THREE.MeshStandardMaterial({ color:'#356b55',roughness:.5 }),POSTS); posts.mesh.castShadow=true;
  // Houten tribune.
  const ROWS=9, COLS=16, BOARD=1.5, plank=new THREE.BoxGeometry(BOARD*.985,.07,.42), stand=batch(place,plank,matte({ roughness:.8 }),ROWS*COLS*2), WOOD=['#ffd9a0','#f2c488','#e6b67c','#ffe2b0']; tinted(plank,c=>c.set('#ffffff')); stand.mesh.castShadow=stand.mesh.receiveShadow=true;
  const legs=batch(place,tinted(new THREE.BoxGeometry(.09,1,.09).translate(0,.5,0),c=>c.set('#ffffff')),matte({ roughness:.7 }),ROWS*9); legs.mesh.castShadow=true;
  const seat=mesh(place,shapes.chair,matte({ roughness:.7 }),7.35,0,-.1); seat.rotation.y=Math.PI; seat.castShadow=true;

  /* ---------- racket, bal en spoor ---------- */
  const bat=mesh(place,shapes.racket,matte({ roughness:.55 })); bat.scale.setScalar(1.55); bat.rotation.order='YXZ'; bat.castShadow=true;
  const ball=group(root), skin=matte({ roughness:.95 }), w2=skin.onBeforeCompile, glowing={ value:0 }; skin.onBeforeCompile=sh=>{ w2(sh); sh.uniforms.hot=glowing; sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\nuniform float hot;').replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\nfloat fz=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.2); totalEmissiveRadiance+=diffuseColor.rgb*fz*.75*vec3(1.,.95,.7)+mix(vec3(1.,.25,.02),vec3(1.,.8,.35),hot)*hot*1.6;'); }; skin.customProgramCacheKey=()=>'vilt';
  const felt=mesh(ball,shapes.ball,skin); felt.castShadow=true; const flare=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ff9a3c',transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0 })); flare.renderOrder=6; root.add(flare);
  const T={ p0:{ value:V() },p1:{ value:V() },p2:{ value:V() },arc:{ value:new THREE.Vector2() },cut:{ value:.5 },head:{ value:1 },fat:{ value:.05 },heat:{ value:0 },power:{ value:1 },time:U.time,grit:{ value:tex.grit } };
  const ribbon=(()=>{ const n=150, g=new THREE.BufferGeometry(), p=[], id=[]; for (let i=0; i<=n; i++) { p.push(i/n,-1,0,i/n,1,0); if (i<n) id.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2); } g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(id);
    const m=mesh(place,g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,uniforms:T,
      vertexShader:`uniform vec3 p0,p1,p2; uniform vec2 arc; uniform float cut,fat,heat,head; varying vec2 v; vec3 path(float u){ float a=u/cut, b=(u-cut)/(1.-cut); return u<cut?mix(p0,p1,a)+vec3(0.,arc.x*4.*a*(1.-a),0.):mix(p1,p2,b)+vec3(0.,arc.y*4.*b*(1.-b),0.); }
        void main(){ float u=position.x; float near=mix(1.,.28+.72*smoothstep(0.,.34,head-u),heat); vec3 c=path(u), d=normalize(path(min(1.,u+.004))-path(max(0.,u-.004))), e=normalize(cameraPosition-c), s=normalize(cross(d,e)); v=vec2(u,position.y); gl_Position=projectionMatrix*viewMatrix*vec4(c+s*position.y*fat*near*(1.+1.6*heat),1.); }`,
      fragmentShader:`uniform float head,heat,power,time; uniform sampler2D grit; varying vec2 v; void main(){ float back=head-v.x; if(back<0.)discard; float r=abs(v.y), n=texture2D(grit,vec2(v.x*5.-time*1.3,v.y*.22+time*.1)).r, old=exp(-back*mix(1.1,.45,heat)); float core=smoothstep(.62,.0,r), lick=smoothstep(1.,.15,r+ (n-.5)*1.5*(.25+back));
        vec3 cool=vec3(.98,.95,.55)*core*.62, fire=mix(vec3(1.,.20,.02),vec3(1.,.70,.20),smoothstep(.35,1.,lick*old+core*.3))*lick*1.25+vec3(1.,.9,.6)*core*core*.8*old; vec3 c=mix(cool,fire,heat)*old; float a=mix(core*.35,lick*.45,heat)*old, ends=mix(1.,smoothstep(0.,.11,v.x-.09*r*r-.06*(n-.4)),min(1.,heat*5.)); /* het vuur begint rond en rafelig bij het racket */ c*=ends; a*=ends; gl_FragColor=vec4(c*power,a*power);
        #include <colorspace_fragment>
      }` })); m.frustumCulled=false; m.renderOrder=5; return m; })();
  const shade=mesh(root,new THREE.PlaneGeometry(2,2).rotateX(-Math.PI/2),blotMaterial('#2a0c08',.75)); shade.renderOrder=2;
  const mark=mesh(place,new THREE.CircleGeometry(1,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color:'#7a3218',transparent:true,opacity:.75,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8 })); mark.renderOrder=1;
  const puff=mist(place,Array.from({ length:16 },(_,i)=>({ from:[(rnd(i)-.5)*.5,.05,(rnd(i+3)-.5)*.6],go:[(rnd(i+6)-.5)*2.2,.5+rnd(i+9)*1.1,(rnd(i+12)-.7)*2],size:[.18,.95],pace:.34+.1*rnd(i),soft:.5 })),{ color:'#ffb48a',shade:'#a8502e',rise:.3 }), smoke=mist(place,Array.from({ length:16 },(_,i)=>({ from:[(rnd(i+40)-.5)*3,.4+rnd(i+43)*2.2,(rnd(i+46)-.8)*3],go:[.8+(rnd(i+49)-.5),2.5+2*rnd(i+52),-.5],size:[.5,2.4],pace:.10+.05*rnd(i+4),soft:.42 })),{ color:'#ffbf94',shade:'#5a3548',rise:.5 });

  /* ---------- in een baan om de aarde ---------- */
  const orbit=group(root,0,0,0), R=2.55, globe=mesh(orbit,new THREE.SphereGeometry(R,80,56),new THREE.ShaderMaterial({ uniforms:{ map:{ value:null } },vertexShader:'varying vec3 n,e; varying vec2 u; void main(){ u=uv; n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); e=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:'uniform sampler2D map; varying vec3 n,e; varying vec2 u; void main(){ vec3 N=normalize(n), S=normalize(vec3(-.72,.42,.42)); float d=dot(N,S), l=smoothstep(-.12,.7,d), f=1.-max(0.,dot(N,normalize(e))); vec3 c=texture2D(map,u).rgb*(vec3(.025,.03,.07)+1.25*l*mix(vec3(1.,.62,.42),vec3(1.),smoothstep(0.,.45,d)))+mix(vec3(.9,.35,.2),vec3(.25,.55,1.),smoothstep(-.05,.35,d))*pow(f,2.6)*(.10+1.1*l); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}' }));
  mesh(orbit,new THREE.SphereGeometry(R*1.05,64,40),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n,e; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); e=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:'varying vec3 n,e; void main(){ float k=max(0.,-dot(normalize(n),normalize(e))); gl_FragColor=vec4(vec3(.30,.58,1.)*pow(k,1.7)*2.4*smoothstep(-.35,.5,dot(normalize(n),normalize(vec3(-.72,.42,.42)))),1.); }' }));
  const LOOPS=9, rings=Array.from({ length:LOOPS },(_,i)=>{ const g=new THREE.TorusGeometry(R*1.20+i*.115,.046,8,200).rotateX(Math.PI/2), u={ lead:{ value:0 },shown:{ value:0 },time:U.time }, m=mesh(orbit,g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:u,vertexShader:'varying vec2 v; varying vec3 n,e; void main(){ v=uv; n=normalMatrix*normal; vec4 q=modelViewMatrix*vec4(position,1.); e=-q.xyz; gl_Position=projectionMatrix*q; }',fragmentShader:'uniform float lead,shown,time; varying vec2 v; varying vec3 n,e; void main(){ float back=fract(lead-v.x), k=pow(1.-back,1.5), f=pow(abs(dot(normalize(n),normalize(e))),1.4); gl_FragColor=vec4(mix(vec3(1.,.22,.03),vec3(1.,.82,.45),pow(k,5.))*(.42+1.5*k)*f*shown,1.); }' })); m.rotation.set(.42+.035*i,0,-.34+.05*Math.sin(i*2.1)); m.renderOrder=4; return { m,u,r:R*1.20+i*.115 }; });
  const stars=(()=>{ const n=460, p=[], c=[]; for (let i=0; i<n; i++) { const a=rnd(i)*tau, y=rnd(i+9)*2-1, r=Math.sqrt(1-y*y); p.push(Math.cos(a)*r*110,y*110,Math.sin(a)*r*110); const k=.4+1.3*rnd(i*5+1)**3; c.push(k,k*(.88+.12*rnd(i+3)),k); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); const m=new THREE.Points(g,new THREE.PointsMaterial({ map:glowTexture(),size:8,sizeAttenuation:false,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false })); m.renderOrder=-9; orbit.add(m); return m; })();

  /* ---------- wat er bij een snelheid hoort ---------- */
  const A=V(1.7,2.75,HALF-.15), B=V(), C=V(), E=V(), tmp=V(), look=V(), eye=V(), S=V(); let x=0, raw=0, built=-1, pool, begun=null, first=true, plan={};
  const SHOTS=[[0,[.40,.36,12.98],[.05,.17,11.4]],[.30,[.62,.80,13.9],[.35,.10,10.9]],[1.0,[-.45,2.3,15.4],[.42,1.35,9.6]],[1.5,[-.2,2.7,15.4],[.55,1.75,9.0]],[1.9,[.35,3.1,15.2],[1.25,2.35,9.0]],[2.2,[.48,3.3,15.0],[1.35,2.68,9.0]],[2.8,[.55,3.5,14.9],[1.35,2.88,9.0]],[3.3,[.5,3.7,15.2],[1.2,3.1,9.0]],[3.9,[.3,3.9,15.8],[.8,3.6,9.0]],[ORBIT,[.1,3.9,16.2],[.2,4.6,9.0]]];
  function shot(k,a,b) { let i=1; while (i<SHOTS.length-1&&SHOTS[i][0]<k) i++; const p=SHOTS[i-1], q=SHOTS[i], f=smooth(0,1,clamp((k-p[0])/(q[0]-p[0]))); a.set(...p[1]).lerp(tmp.set(...q[1]),f); b.set(...p[2]).lerp(tmp.set(...q[2]),f); }
  function build() {
    const n=Math.max(0,10**x-1), v=n/3.6, over=smooth(56,74,n), fall=v*.735; // zo ver komt een bal die recht vooruit gaat vóór hij de grond raakt
    A.x=mix(.38,1.7,smooth(1.35,1.9,x)); const z1=mix(Math.max(HALF-.15-fall,.42),-5.2,over), near=smooth(74,112,n), wallY=mix(.1,1.45,smooth(1.9,3.0,x));
    B.set(mix(mix(A.x,.30,clamp((HALF-z1)/12)),-.1,over),0,z1); const end=over<.5?Math.max(.30,z1-.25-fall*.55):mix(-9,FENCE+.12,near); C.set(mix(B.x-.10*(z1-end),-1.15,over),over<.5?0:wallY*near,end);
    const deep=2.3*smooth(1.95,3.15,x), hole=1.25*smooth(2.95,3.5,x), wreck=smooth(3.1,4.15,x), lean=smooth(1.95,3.8,x); hit.at.value.set(C.x,Math.max(.8,C.y),0); hit.deep.value=over>.5?deep:0; hit.wide.value=.75+1.1*smooth(2.0,3.5,x); hit.hole.value=hole; hit.sag.value=.5*lean;
    const inNet=smooth(38,48,n)*(1-smooth(62,72,n)); nh.at.value.set(B.x,.55,0); nh.deep.value=.55*inNet; nh.wide.value=.75; nh.sag.value=.12*inNet;
    const go=hole>.01?1+5*smooth(2.95,3.6,x):1; E.copy(C); if (go>1) { E.subVectors(C,B).multiplyScalar(go).add(B); E.y+=26*smooth(3.7,ORBIT,x); }
    const rest=C.clone(); if (over>.5&&near>.98) { const stuck=smooth(2.88,3.06,x); rest.z=FENCE+.1+(.35-deep*.9*stuck)+.0; rest.y=mix(0,C.y,stuck); if (stuck<.5) { rest.z=FENCE+1.0-.4*x*.3; rest.y=0; } if (x>2.5) rest.set(C.x+2.4*smooth(2.5,2.62,x),0,FENCE+1.5); } // heel hard: hij ketst terug en blijft naast het vuur liggen
    burn.from.value.set(B.x,B.z); burn.to.value.set(C.x,C.z); burn.hot.value=smooth(2.85,3.5,x);
    T.p0.value.copy(A); T.p1.value.copy(B); T.p2.value.copy(E); T.arc.value.set(mix(A.y/4,.55*(1-smooth(1.87,3.1,x)),smooth(20,74,n)),over<.5?Math.min(.35,.03*fall)*(1-inNet):.9*(1-smooth(1.9,3.2,x))); T.heat.value=smooth(1.95,3.45,x); T.fat.value=mix(.035,.30,smooth(1.7,3.6,x)); T.power.value=smooth(1.25,2.0,x);
    const d1=A.distanceTo(B), d2=B.distanceTo(E); T.cut.value=d1/(d1+d2);
    plan={ n,v,over,rest,go,t1:Math.max(.05,Math.min(.75,d1/Math.max(.1,v))),t2:Math.max(.05,d2/Math.max(.55,v*(over<.5?.45:.75))),gone:hole>.35,inNet };
    posts.update(POSTS,(o,i)=>{ const X=(i-7)*2.85+.55, k=Math.exp(-(((X-C.x)/3.2)**2)); o.position.set(X,0,FENCE-.05); o.rotation.set(-lean*k*1.05,0,(X-C.x)*lean*k*-.10); });
    const spotOf=(r,X)=>[X,.75+r*.56,FENCE-2.4-r*.80], broken=(r,X,i)=>clamp((wreck*8.5-Math.abs(X-C.x*1.25)*.62-r*.35-rnd(i)*1.1)/1.2);
    stand.update(ROWS*COLS*2,(o,i)=>{ const back=i%2, q=i>>1, r=Math.floor(q/COLS), X=(q%COLS-(COLS-1)/2)*BOARD, [a,b,c]=spotOf(r,X), k=broken(r,X,i), e=k*k*(3-2*k), side=Math.sign(X-C.x)||1; o.position.set(a+e*side*(.6+2.2*rnd(i+3)),mix(back?b-.22:b,.06+.62*rnd(i+7)**2*Math.exp(-Math.abs(X-C.x)*.12),e)+Math.sin(k*Math.PI)*2.4*rnd(i+11),c+(back?.22:0)-e*(1.2*rnd(i+5)-.3)); o.rotation.set(back?Math.PI/2*(1-e)+e*rnd(i)*.7:e*(rnd(i+13)-.5)*1.1,e*(rnd(i+17)-.5)*3,e*(rnd(i+19)-.5)*.9); if (back) o.scale.set(1,1,.72); return e>.6?'#a87850':back?'#c08e5c':WOOD[Math.floor(rnd(i*3+1)*4)]; });
    legs.update(ROWS*9,(o,i)=>{ const r=i%ROWS, X=(Math.floor(i/ROWS)-4)*3.0, [a,b,c]=spotOf(r,X), k=broken(r,X,i+300); o.position.set(a,0,c-.05); o.rotation.set(-k*1.35*(.6+.4*rnd(i)),0,k*(rnd(i+2)-.5)*1.4); o.scale.set(1,b-.04,1); return '#4a6a5c'; });
  }
  const at=(u,into)=>{ const c=T.cut.value, a=u/c, b=(u-c)/(1-c); return u<c?into.lerpVectors(A,B,a).setY(mix(A.y,B.y,a)+T.arc.value.x*4*a*(1-a)):into.lerpVectors(B,E,b).setY(mix(B.y,E.y,b)+T.arc.value.y*4*b*(1-b)); };

  const cam={ eye:V(),look:V() }, LOOK=V(0,1,0), BACK=V(), SIDE=V(), RISE=V(), edge=[0,1,2,3].map(()=>V()); shapes.racket.computeBoundingBox(); const box=shapes.racket.boundingBox;
  /* Racket en bal horen altijd helemaal in beeld: eerst schuift de camera opzij, daarna pas naar achteren. */
  function fit(c) {
    const v=c.view?.enabled&&c.view, tan=Math.tan(c.fov*Math.PI/360)*.93; let X=tan*c.aspect, Y=tan; if (v) { const H=v.fullHeight, px=v.fullWidth/2-v.offsetX, py=H/2-v.offsetY; X=tan*2*Math.min(px,v.fullWidth-px)/H; Y=tan*2*Math.min(py,H-py)/H; }
    BACK.subVectors(eye,cam.look).normalize(); SIDE.set(BACK.z,0,-BACK.x).normalize(); RISE.crossVectors(BACK,SIDE); bat.updateMatrix(); edge.forEach((p,i)=>p.set(i%2?box.max.x:box.min.x,i>1?box.max.y:box.min.y,0).applyMatrix4(bat.matrix));
    let r=0,l=0,t=0,b=0,first=true; for (const p of X/Y>.55?[...edge,plan.over>.5?plan.rest:B,...(plan.over>.5?[C]:[])]:edge) { const a=tmp.subVectors(eye,p), z=a.dot(BACK), x=-a.dot(SIDE), y=-a.dot(RISE), q=[x-X*z,-x-X*z,y-Y*z,-y-Y*z]; if (first) { [r,l,t,b]=q; first=false; } else { r=Math.max(r,q[0]); l=Math.max(l,q[1]); t=Math.max(t,q[2]); b=Math.max(b,q[3]); } }
    const slide=(p,m)=>p>0?Math.min(p,Math.max(0,(p-m)/2)):m>0?-Math.min(m,Math.max(0,(m-p)/2)):0, sx=slide(r,l), sy=slide(t,b); eye.addScaledVector(SIDE,sx).addScaledVector(RISE,sy).addScaledVector(BACK,Math.max(0,(Math.max(r-sx,l+sx))/X,(Math.max(t-sy,b+sy))/Y));
  }
  scene.onBeforeRender=(_,__,c)=>{ // eigen camera: hoe harder de bal, hoe verder zij de baan op loopt
    const far=clamp(c.position.distanceTo(LOOK)/8.9,.85,1.7); eye.copy(cam.eye).sub(cam.look).multiplyScalar(far).add(cam.look); eye.y=Math.max(.24,eye.y); look.copy(cam.look).sub(eye); if (raw&&x<ORBIT-.02&&x>1) fit(c); c.position.copy(eye); c.lookAt(look.add(eye)); c.near=.08; c.far=420; c.updateProjectionMatrix(); c.updateMatrixWorld(true); };
  

  return {
    width:4.4,height:5.4,dir:[0,.1,1],look:[0,1,0],halo:'#d98a72',
    set(n) { if ((n||0)!==raw) begun=null; raw=n||0; },
    update(t,dt) {
      if (first) { first=false; pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      U.time.value=t; const goal=raw?Math.log10(1+raw):0; x+=(goal-x)*glide(dt&&built>=0?dt:0,6); if (Math.abs(goal-x)<.0008) x=goal; if (x!==built) { built=x; build(); }
      const space=smooth(ORBIT-.02,ORBIT,x); U.space.value=space; place.visible=space<.5; orbit.visible=!place.visible; scene.fog.near=26; scene.fog.far=120; shot(x,cam.eye,cam.look);
      // Het racket heeft de bal net geraakt; vlak voor de slag haalt het uit.
      { const q=!dt||begun===null?0:(t-begun)%(plan.t1+plan.t2+4.5), w=q<0?-1.25*smooth(-.25,-.12,q)*smooth(0,-.02,q):.55*smooth(0,.22,q); bat.visible=raw>0; bat.position.set(A.x,A.y,A.z+.10); bat.rotation.set(-.16-w*.9,.10,-.50); }
      if (orbit.visible) { globe.material.uniforms.map.value??=earthMap(); // rondjes om de aarde: hoe harder, hoe meer banen
        const q=(x-ORBIT)/(9-ORBIT), many=1+8*clamp(q), spin=t*(.10+.16*clamp(q))+.62; cam.eye.set(0,2.0,14.2); cam.look.set(0,.1,0); globe.rotation.set(.25,t*.02+3.6,.15); rings.forEach(({ m,u },i)=>{ const k=clamp(many-i); m.visible=k>.01; u.shown.value=k*(i>=Math.floor(many-1e-6)?1:.62); u.lead.value=spin-(many-1-i)*.004; });
        const i=clamp(Math.ceil(many)-1,0,LOOPS-1), { m,r }=rings[i], a=spin*tau; m.updateMatrix(); ball.position.set(Math.cos(a)*r,0,-Math.sin(a)*r).applyMatrix4(m.matrix); ball.scale.setScalar(.16); felt.rotation.set(t*3,t*2,0); glowing.value=.45; flare.position.copy(ball.position); flare.scale.setScalar(1.7); flare.material.opacity=.9; hemi.intensity=1.2; ball.visible=true; shade.visible=false; return; }
      const { t1,t2,rest,gone,over,inNet }=plan, time=t1+t2, cut=T.cut.value, r0=.115, moving=raw&&dt; let u=1, p=S;
      if (moving) begun??=t+.25; const ROLL=over>.5?1.1:1.0, LOOP=time+ROLL+3.4, c=moving?(t-begun)%LOOP:1e3; if (moving&&c<0) u=0; else u=c<t1?cut*Math.max(0,c/t1):cut+(1-cut)*(over<.5?1-(1-clamp((c-t1)/t2))**1.8:clamp((c-t1)/t2));
      const size=mix(r0,.40,smooth(1.4,3.0,x));
      if (!raw&&x<.02) { p.set(.03,r0,11.62); ball.scale.setScalar(r0); felt.rotation.set(.5,.35+.0*t,.3); }
      else { at(u,p); p.y=Math.max(p.y,size); if (u>=1) { if (gone) p.copy(C).setZ(FENCE); const k=smooth(0,1,clamp((c-time)/ROLL)), drop=over>.5?Math.max(0,1-(k*1.6)**2):1-k; p.x=mix(p.x,rest.x,k); p.z=mix(p.z,rest.z,k); p.y=Math.max(size,mix(rest.y,p.y,drop)); if (rest.y<=0&&over>.5) p.y=Math.max(size,p.y); }
        const s=moving&&u<1?1+Math.min(2.2,plan.v*.012):1; ball.scale.set(size/Math.sqrt(s),size/Math.sqrt(s),size*s); if (u<1&&u>0) { ball.lookAt(at(Math.min(1,u+.01),tmp)); } else ball.rotation.set(0,0,0); const turn=(p.z-HALF)/size; felt.rotation.set(turn%tau,.35,.3); }
      ball.visible=!(moving&&c<0); { const r=ball.scale.x, h=Math.max(0,p.y-r); shade.visible=ball.visible&&h<r*5; shade.position.set(p.x+.12*r,.012,p.z+.10*r); shade.scale.setScalar(r*(1.05+h/r*.5)); shade.material.opacity=.85*Math.exp(-h/r*1.1); } ball.position.copy(p); const heat=T.heat.value; glowing.value=heat*(u<1?.45:.18); flare.position.copy(p); flare.scale.setScalar(size*(5+4*heat)); flare.material.opacity=ball.visible?heat*(u<1?.55:.30):0;
      T.head.value=u; ribbon.visible=raw>0&&T.power.value>.01&&u>0; T.power.value=smooth(1.25,2.0,x)*(moving?mix(1,.55,smooth(0,2.5,c-time)):.8);
      const bounced=c-t1, dustOn=raw&&moving&&bounced>0?Math.exp(-bounced*1.1)*(.10+.9*smooth(1.2,2.9,x)):0; puff.mesh.visible=dustOn>.01; puff.mesh.position.copy(B); puff.mesh.scale.setScalar(.35+1.1*smooth(1.3,3.2,x)); puff.uniforms.power.value=dustOn; puff.uniforms.time.value=t; mark.visible=raw>0&&bounced>0; mark.position.set(B.x,.007,B.z); mark.scale.set(size*.75,1,size*mix(1.1,3.6,smooth(1.5,3.3,x))); mark.rotation.y=.14;
      const s2=smooth(2.95,3.7,x); smoke.mesh.visible=s2>.01; smoke.mesh.position.set(C.x,0,FENCE-1); smoke.uniforms.power.value=s2; smoke.uniforms.time.value=t||6; if (inNet>.1&&moving) nh.deep.value=.55*inNet*(c<t1?0:1)*(1+.5*Math.exp(-bounced*3)*Math.cos(bounced*16)); if (over>.5&&moving) hit.deep.value=2.3*smooth(1.95,3.15,x)*(1+.35*Math.exp(-Math.max(0,c-time)*3.5)*Math.cos(Math.max(0,c-time)*22)*(c>time?1:0));
      // De schaduw volgt het stuk baan dat in beeld is.
      const reach=mix(1.2,17,smooth(.0,2.1,x)), Q=sun.shadow.camera; sun.target.position.set(cam.look.x,0,mix(cam.look.z,cam.look.z+2,smooth(0,2,x))); sun.position.copy(sun.target.position).add(tmp.set(-9,6.2,-7).multiplyScalar(2.6)); if (Math.abs(Q.right-reach)>.02) { Object.assign(Q,{ left:-reach,right:reach,top:reach,bottom:-reach,near:2,far:70 }); Q.updateProjectionMatrix(); }
    },
  };
}
