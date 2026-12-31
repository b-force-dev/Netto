/* Winteravond in de bergen: het sneeuwdek, het bos, de bergen, de vlokken en de witte planeet. Eén eenheid is een meter.
   Het sneeuwdek is één vlak dat in de shader omhoog komt; surf() hier en in glsl zijn dezelfde som. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { smooth } from './diorama.js';
import { HEX, grit, shadows } from './optics.js';
import { tau } from './kit.js';

export const HX=2.95, HZ=2.25, DOOR=.55;
const S=(a,b,x)=>smooth(a,b,x);
/* Hoogte van de sneeuw bij (x,z) en diepte D: glooiing, stuifduin tegen de muur en een uitgegraven pad dat naar boven loopt. */
export function surf(x,z,D) {
  const far=S(4.5,9,Math.hypot(x*.85,z)), g=far*(.16*Math.sin(x*.31+1)*Math.cos(z*.27)+.09*Math.sin(x*.7+z*.5))+.022*Math.min(12,Math.max(0,-z-6))**1.5, wall=Math.hypot(Math.max(Math.abs(x)-HX,0),Math.max(Math.abs(z)-HZ,0));
  const full=g*(1-S(5,16,D)*.6)+D+S(.1,3,D)*(.10*Math.sin(x*.55+z*.9)+.07*Math.sin(x*1.3-z*.6+2))+Math.min(D,.9)*.85*Math.exp(-wall*1.05)*(.5+.5*Math.sin(x*.8+z*1.1+.6))*(1-S(3,5,D));
  const len=1.2+1.5*Math.min(D,3), low=Math.min(full,g+.03+D*S(0,1,(z-4.1)/len)), side=S(.56,1.12,Math.abs(x-DOOR-.44*Math.max(0,z-3.5))), open=S(.34,.85,D)*(1-S(4.2,5.2,D))*S(1.6,2.1,z);
  return full+(low-full)*(1-side)*open;
}
const SURF=`uniform float uDepth; uniform vec2 uGo;
  float ss(float a, float b, float x){ float t=clamp((x-a)/(b-a),0.,1.); return t*t*(3.-2.*t); }
  float wallAt(vec2 p){ return length(max(abs(p)-vec2(${HX.toFixed(2)},${HZ.toFixed(2)}),0.)); }
  vec2 surf2(vec2 p){ float D=uDepth, g=ss(4.5,9.,length(p*vec2(.85,1.)))*(.16*sin(p.x*.31+1.)*cos(p.y*.27)+.09*sin(p.x*.7+p.y*.5))+.022*pow(clamp(-p.y-6.,0.,12.),1.5);
    float full=g*(1.-ss(5.,16.,D)*.6)+D+ss(.1,3.,D)*(.10*sin(p.x*.55+p.y*.9)+.07*sin(p.x*1.3-p.y*.6+2.))+min(D,.9)*.85*exp(-wallAt(p)*1.05)*(.5+.5*sin(p.x*.8+p.y*1.1+.6))*(1.-ss(3.,5.,D));
    float len=1.2+1.5*min(D,3.), low=min(full,g+.03+D*ss(0.,1.,(p.y-4.1)/len)), side=ss(.56,1.12,abs(p.x-${DOOR}-.44*max(0.,p.y-3.5))), open=ss(.34,.85,D)*(1.-ss(4.2,5.2,D))*ss(1.6,2.1,p.y);
    return vec2(mix(full,low,(1.-side)*open),(1.-side)*open); }
  float surf(vec2 p){ return surf2(p).x; }\n`;

/* ---------- lucht ---------- */
export const SKY=`uniform float uTime, uSpace, uStars; uniform sampler2D uGrit; ${HEX}
  vec3 heaven(vec3 d){ float h=max(d.y,0.), s=pow(clamp(dot(normalize(d.xz+1e-5),vec2(-.62,-.78))*.5+.5,0.,1.),4.); vec3 c=mix(hex(150.,170.,226.),hex(255.,190.,170.),s); c=mix(c,mix(hex(106.,136.,212.),hex(186.,150.,204.),s),smoothstep(.02,.13,h)); c=mix(c,hex(56.,88.,180.),smoothstep(.10,.32,h)); c=mix(c,hex(20.,38.,112.),smoothstep(.26,.75,h));
    vec2 q=vec2(atan(d.x,-d.z)*.42,h*2.1); float w=texture2D(uGrit,q+uTime*.0006).r*.62+texture2D(uGrit,q*vec2(2.2,3.1)+.2).g*.38; c=mix(c,mix(hex(118.,140.,212.),hex(240.,176.,186.),s),smoothstep(.48,.70,w)*smoothstep(.03,.12,h)*smoothstep(.6,.16,h)*.6);
    vec3 sp=d*34., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7), star=smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.5+b*b))*step(.55,b)*(.75+.25*sin(uTime*1.4+b*60.));
    c+=vec3(.85,.9,1.)*star*smoothstep(.16,.5,h)*uStars; vec3 night=mix(hex(18.,26.,74.),hex(5.,7.,28.),smoothstep(-.5,.6,d.y))+vec3(1.,.96,.9)*star; return mix(c,night,uSpace); }\n`;

/* ---------- sneeuw ---------- : zacht, blauw in de schaduw, warm waar licht uit de ramen valt, en doorschijnend waar een raam eronder zit */
export function snow(parent,u) {
  const A=176, B=170, pos=[], idx=[], bend=q=>7*q+8*q**3+520*q**9; for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const X=bend(i/A*2-1), Z=3.4+bend(j/B*2-1); pos.push(X+DOOR+.44*Math.min(9,Math.max(0,Z-3.5))*Math.exp(-((X/6)**4)),0,Z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+A+1,p+1,p+1,p+A+1,p+A+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((_,i)=>i%3===1?1:0),3)); g.setIndex(idx);
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.88 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vAt;\n'+SURF+s.vertexShader.replace('#include <beginnormal_vertex>','vec2 e0=vec2(.06,0.); vec3 objectNormal=normalize(vec3(surf(position.xz-e0.xy)-surf(position.xz+e0.xy),.12,surf(position.xz-e0.yx)-surf(position.xz+e0.yx)));').replace('#include <begin_vertex>','vec3 transformed=vec3(position.x,surf(position.xz),position.z); vAt=transformed;');
    s.fragmentShader=`varying vec3 vAt; uniform sampler2D uGrit; uniform vec3 uLamp[6]; uniform vec4 uBeam[6]; uniform float uTime; vec3 snowN; float cover, dug;\n${SURF}${HEX}\n`+s.fragmentShader
      .replace('#include <color_fragment>',`{ float t=length(vAt-cameraPosition), e=.03+t*.0016; vec2 p=vAt.xz; vec2 h0=surf2(p); dug=h0.y; vec3 a=texture2D(uGrit,p*.23).rgb, b=texture2D(uGrit,p*1.7).rgb; float fine=smoothstep(60.,8.,t);
        snowN=normalize(vec3(surf(p-vec2(e,0.))-surf(p+vec2(e,0.)),2.*e,surf(p-vec2(0.,e))-surf(p+vec2(0.,e))));
        vec2 d=vec2(texture2D(uGrit,p*.23+vec2(.012,0.)).r-a.r,texture2D(uGrit,p*.23+vec2(0.,.012)).r-a.r)*1.6+vec2(texture2D(uGrit,p*1.7+vec2(.02,0.)).g-b.g,texture2D(uGrit,p*1.7+vec2(0.,.02)).g-b.g)*.42*fine; snowN=normalize(snowN-vec3(d.x,0.,d.y)*min(1.,uDepth*6.));
        // Een centimeter is poedersuiker: het gras prikt er overal doorheen.
        float dust=texture2D(uGrit,p*.41).a*.55+texture2D(uGrit,p*.97+.3).a*.45; cover=smoothstep(-.16,.16,uDepth*10.-.13+(a.r-.5)*.9+(dust-.5)*2.6); vec3 earth=mix(hex(62.,58.,48.),hex(108.,104.,72.),smoothstep(.3,.7,a.g*.5+b.r*.5))*(.7+.6*texture2D(uGrit,p*vec2(5.,2.3)).a); vec3 white=mix(hex(226.,234.,252.),hex(252.,252.,255.),a.r); white*=1.-.10*dug*smoothstep(.02,.3,uDepth);
        float full=uDepth, shut=dug*clamp((uDepth-vAt.y)*.35,0.,.45), near=exp(-wallAt(p)*1.5)*.30*(1.-ss(3.2,5.2,uDepth)); diffuseColor.rgb=mix(earth,white,cover)*(1.-shut)*(1.-near); }`)
      .replace('#include <normal_fragment_maps>','normal=normalize((viewMatrix*vec4(snowN,0.)).xyz);')
      .replace('#include <emissivemap_fragment>',`{ vec3 warm=vec3(0.); for (int i=0; i<6; i++) { vec3 L=uLamp[i]-vAt; float d2=dot(L,L), front=smoothstep(-.05,.55,dot(-L,uBeam[i].xyz)); float open=smoothstep(-.35,.25,L.y+.2); warm+=vec3(1.,.50,.17)*uBeam[i].w*front*open*max(0.,dot(snowN,normalize(L))*.8+.2)/(.95+d2);
          // Ondergesneeuwd raam: het licht schemert door het dek heen.
          float deep=max(0.,-L.y); warm+=vec3(1.,.42,.16)*uBeam[i].w*.20*exp(-deep*1.25)*exp(-dot(L.xz,L.xz)*.55)*smoothstep(.0,.35,deep); }
        totalEmissiveRadiance+=warm*mix(diffuseColor.rgb,vec3(1.),.2); vec2 q=vAt.xz*34.; float sp=fract(sin(dot(floor(q),vec2(12.9898,78.233)))*43758.5453); vec3 v=normalize(cameraPosition-vAt); float twinkle=smoothstep(.985,1.,sp)*smoothstep(.42,.0,length(fract(q)-.5))*pow(.5+.5*sin(sp*900.+dot(v,vec3(41.,23.,37.))*3.),6.); totalEmissiveRadiance+=twinkle*cover*(vec3(.30,.38,.6)+warm*1.4)*smoothstep(26.,9.,length(vAt-cameraPosition)); }`); };
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; mesh.receiveShadow=true; parent.add(mesh); return mesh;
}

/* ---------- alles wat ondersneeuwt ---------- : wat omhoog kijkt wordt wit, eerst als poedersuiker en dan helemaal */
export function frosty(u,{ need=.62,options={},wild=.5 }={}) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.82,...options });
  m.onBeforeCompile=s=>{ s.uniforms.uFrost=u.uFrost; s.uniforms.uGrit=u.uGrit; s.vertexShader='varying vec3 vWn, vWp;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ mat4 M=modelMatrix;\n#ifdef USE_INSTANCING\n M=modelMatrix*instanceMatrix;\n#endif\n vWn=mat3(M)*normal; vWp=(M*vec4(position,1.)).xyz; }');
    s.fragmentShader='varying vec3 vWn, vWp; uniform float uFrost; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ float n=texture2D(uGrit,vWp.xz*vec2(.62,.80)+vWp.y*.27).a*.62+texture2D(uGrit,vWp.xz*.5+vWp.y*.2).g*.38, up=normalize(vWn).y; float w=smoothstep(${need.toFixed(2)},${(need+.22).toFixed(2)},up+(n-.5)*${wild.toFixed(2)}+(${wild.toFixed(2)}-.5)*(texture2D(uGrit,vWp.xz*vec2(1.3,.9)+vWp.y*vec2(.5,.8)).g-.55)*1.3)*smoothstep(1.-uFrost,1.12-uFrost,n*1.15); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.90,.98),w); }`); };
  m.customProgramCacheKey=()=>'frosty'+need; return m;
}

/* ---------- dennen ---------- : kransen van hangende takken, hoogte 1 */
export function fir(seed,tiers,spikes) {
  const pos=[], rgb=[], idx=[], c=new THREE.Color(), dark=new THREE.Color('#122b2c'), tip=new THREE.Color('#3d6a58'), put=(x,y,z,k)=>{ pos.push(x,y,z); c.copy(dark).lerp(tip,k); rgb.push(c.r,c.g,c.b); return pos.length/3-1; };
  for (let i=0; i<6; i++) { const a=i/6*tau, b=(i+1)/6*tau, p=pos.length/3; for (const [q,y,r] of [[a,0,.022],[b,0,.022],[b,.3,.016],[a,.3,.016]]) { pos.push(Math.sin(q)*r,y,Math.cos(q)*r); rgb.push(.10,.055,.04); } idx.push(p,p+1,p+2,p,p+2,p+3); }
  for (let t=0; t<tiers; t++) { const k=t/tiers, r=.225*(1-k)**.82+.018, y=.13+.80*k, h=.20*(1-.45*k), n=spikes*2, turn=seed+t*1.7, rings=[[.0,h,.25],[.36,h*.55,.45],[.74,h*.20,.8],[1,0,1],[.55,h*.14,.1]], first=pos.length/3;
    for (const [q,up,tone] of rings) for (let i=0; i<n; i++) { const j=seed*131+t*53+i, w=rnd(j), a=turn+(i+(q>.6?.7*(rnd(j+7)-.5):0))/n*tau, edge=i%2?.60+.16*w:.84+.34*rnd(j+3)**1.5, rr=r*q*(q===1?edge:q>.5?.8+.2*edge:1), dy=q===1?(i%2?.014+.010*w:-.012-.034*w)*(1.2-k):q>.6?-.004:0; put(Math.sin(a)*rr,y+up+dy,Math.cos(a)*rr,tone*(q===1&&i%2?.55:1)); }
    for (let j=0; j<4; j++) for (let i=0; i<n; i++) { const a=first+j*n+i, b=first+j*n+(i+1)%n; idx.push(a,a+n,b,b,a+n,b+n); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function forest(parent,u) {
  const near=[], far=[], skin=frosty(u,{ need:.22,options:{ side:2,roughness:.95 },wild:1.15 });
  for (const [x,z,h] of [[-6.6,-1.6,11],[-8.6,1.6,8.4],[-5.2,-5.4,13],[-1.9,-6.4,10],[1.6,-7.2,14.5],[5.2,-5.6,11.5],[7.8,-2.4,9.6],[8.8,-6.6,15],[-9.8,-4.8,15.5],[-3.4,-9,16],[4.0,-10,13],[-11.5,.4,12],[11.6,-1.2,12.5],[-7.4,4.6,3.4],[7.6,1.4,3.0],[6.4,-1.2,4.2],[-5.0,-1.0,4.4]]) near.push([x,z,h]);
  for (let i=0; i<1400&&far.length<115; i++) { const x=(rnd(i*3+1)*2-1)*62, z=-11-46*rnd(i*5+2); if ([...near,...far].some(([a,b])=>Math.hypot(a-x,b-z)<2.4)) continue; far.push([x,z,8+9*rnd(i*7+3)]); }
  const o=new THREE.Object3D(), c=new THREE.Color(), make=(list,g,cast)=>{ const m=new THREE.InstancedMesh(g,skin,list.length); list.forEach(([x,z,h],i)=>{ o.position.set(x,surf(x,z,0)-.1,z); o.rotation.set(.02*Math.sin(i*5),i*2.1,.025*Math.sin(i*3)); const w=h*(1+.25*rnd(i*9))*(h<5?1.25:1); o.scale.set(w,h,w); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,c.set(['#ffffff','#dcebe6','#f2f0dc'][i%3])); }); m.castShadow=cast; m.receiveShadow=cast; m.frustumCulled=false; parent.add(m); return m; };
  return [make(near,fir(1,12,17),true),make(far,fir(4,6,7),false)];
}

/* ---------- de bergen ---------- : zakken langzaam weg in het wit, één top het laatst */
export function peaks(parent,u) {
  const A=190, B=34, pos=[], idx=[], ridge=(x,y,s,n0)=>{ let v=0, a=1, f=1; for (let i=0; i<n0; i++) { v+=a*(1-Math.abs(noise(x*f+s,y*f+s*1.7,s+i*5)*2-1)); a*=.5; f*=2.1; } return v/1.9; };
  for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const x=(i/A*2-1)*230, q=j/B, z=-75-150*q, body=Math.sin(q*Math.PI*.62)**1.2, y=body*(14+34*(ridge(x*.013+3,q*1.6,2,5)-.42)*1.5)+46*Math.exp(-(((x+34)/21)**2)-((q-.78)/.26)**2)*(.72+.5*ridge(x*.05,q*4,7,3))+24*Math.exp(-(((x-62)/26)**2)-((q-.7)/.3)**2); pos.push(x,y-4,z); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 n, p; varying float up; void main(){ n=normal; vec4 w=modelMatrix*vec4(position,1.); p=position; up=w.y; gl_Position=projectionMatrix*viewMatrix*w; }',fragmentShader:`varying vec3 n, p; varying float up; uniform sampler2D uGrit; uniform float uDepth; ${HEX} void main(){ vec3 N=normalize(n); float r=texture2D(uGrit,p.xz*.021+p.y*.013).r*.6+texture2D(uGrit,p.xy*.06).g*.4; N=normalize(N+vec3(r-.5,0.,.3*(r-.5))*.9); float white=smoothstep(.34,.62,N.y+.5*(r-.5)); float l=max(0.,dot(N,normalize(vec3(-.72,.52,-.12)))), a=.5+.5*N.y; vec3 c=mix(hex(52.,62.,112.),hex(168.,186.,238.),white)*(.42+.42*a)+mix(hex(120.,96.,130.),hex(255.,206.,206.),white)*l*.62; c=mix(c,hex(140.,162.,222.),.30+.62*exp(-max(0.,up-uDepth)*.085)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); m.frustumCulled=false; parent.add(m); return m;
}

/* ---------- vlokken en rook ---------- */
export function flakes(parent,u) {
  const n=950, g=new THREE.BufferGeometry(), p=[], s=[]; for (let i=0; i<n; i++) { p.push(rnd(i*3+1)*26-13,rnd(i*5+2)*13,rnd(i*7+3)*24-9); s.push(rnd(i*11)); } g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('seed',new THREE.Float32BufferAttribute(s,1));
  const m=new THREE.Points(g,new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,vertexShader:'attribute float seed; uniform float uTime, uDepth, uFall, uPix; varying float k; void main(){ vec3 p=position; float v=.55+.6*seed; p.y=mod(p.y-uTime*v,13.)+uDepth-.5; p.x+=.35*sin(uTime*(.4+seed)+seed*40.); p.z+=.25*cos(uTime*(.3+seed*.7)+seed*20.); vec4 q=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=clamp((.028+.034*seed)*uPix/max(1.,-q.z),1.2,15.); k=step(fract(seed*77.7),uFall)*smoothstep(1.5,5.,-q.z)*(.55+.45*seed); }',fragmentShader:`varying float k; void main(){ float a=smoothstep(.5,.12,length(gl_PointCoord-.5)); gl_FragColor=vec4(.86,.91,1.,a*k*.85); if (gl_FragColor.a<.01) discard;\n#include <colorspace_fragment>\n}` })); m.frustumCulled=false; m.renderOrder=6; m.onBeforeRender=(r,sc,c)=>{ u.uPix.value=r.getDrawingBufferSize(new THREE.Vector2()).y/(2*Math.tan(c.fov*Math.PI/360)); }; parent.add(m); return m;
}
export function smoke(parent,u) {
  const n=22, g=new THREE.InstancedBufferGeometry(), b=new THREE.PlaneGeometry(2,2); g.index=b.index; g.attributes.position=b.attributes.position; g.instanceCount=n; g.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(Array.from({ length:n },(_,i)=>i/n)),1));
  const own={ uTop:{ value:new THREE.Vector3() },uBig:{ value:1 } }, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:{ ...u,...own },transparent:true,depthWrite:false,vertexShader:'attribute float seed; uniform float uTime, uBig; uniform vec3 uTop; varying vec2 q; varying float a, s; void main(){ float k=fract(seed+uTime*.045); q=position.xy; a=k; s=seed; vec3 p=uTop+vec3(.62*k*k*3.+.12*sin(k*9.+uTime*.3),3.4*k,-.5*k*k)*uBig; vec4 v=viewMatrix*vec4(p,1.); float r=(.13+.72*k)*uBig; v.xy+=position.xy*r; gl_Position=projectionMatrix*v; }',fragmentShader:`varying vec2 q; varying float a, s; uniform sampler2D uGrit; ${HEX} void main(){ float n=texture2D(uGrit,q*.16+vec2(s*7.,s*3.-a*.4)).r*.6+texture2D(uGrit,q*.42+s*5.).g*.4, e=length(q), o=smoothstep(1.,.15,e+(n-.5)*1.1)*smoothstep(0.,.06,a)*pow(1.-a,1.3)*.52; vec3 c=mix(hex(150.,160.,206.),hex(224.,214.,232.),smoothstep(-.6,.7,q.y-q.x*.5+(n-.5))); c=mix(c,hex(255.,176.,110.),exp(-a*9.)*.5); gl_FragColor=vec4(c,o);\n#include <colorspace_fragment>\n}` })); m.frustumCulled=false; m.renderOrder=5; parent.add(m); return { mesh:m,top:own.uTop.value,big:own.uBig };
}

/* ---------- de planeet ---------- : alles wit, met zachte duinen */
export function globe(parent,u) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,128,90),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 n, o, w; void main(){ o=position; n=normalize(mat3(modelMatrix)*normal); vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',fragmentShader:`varying vec3 n, o, w; uniform sampler2D uGrit; uniform float uBall; uniform vec3 uGlow; ${HEX}
    float hills(vec3 p){ vec3 b=pow(abs(p),vec3(4.)); b/=b.x+b.y+b.z; float k=.30; return dot(b,vec3(texture2D(uGrit,p.yz*k).r,texture2D(uGrit,p.xz*k).r,texture2D(uGrit,p.xy*k).r))*.8+dot(b,vec3(texture2D(uGrit,p.yz*k*3.1).g,texture2D(uGrit,p.xz*k*3.1).g,texture2D(uGrit,p.xy*k*3.1).g))*.22; }
    void main(){ vec3 N=normalize(n), v=normalize(cameraPosition-w), O=normalize(o), T=normalize(cross(vec3(0.,.3,1.),O)), B=cross(O,T); float s=uBall<30.?1.:30./uBall, f=1./s; vec3 q=O*f; float e=.02, h=hills(q); vec2 d=vec2(hills(q+T*e)-h,hills(q+B*e)-h)/e; N=normalize(N-(T*d.x+B*d.y)*.16); float l=dot(N,normalize(vec3(-.62,.55,.56)));
      vec3 c=mix(hex(34.,50.,124.),hex(120.,146.,224.),smoothstep(-.55,.25,l)); c=mix(c,hex(238.,240.,252.),smoothstep(-.05,1.05,l)); c*=.80+.28*h; if (uBall>1.5) { vec2 r=w.xz-vec2(1.75,-.5), g=w.xz-vec2(-.55,.45), D=normalize(vec2(.62,-.56)), E=vec2(-D.y,D.x); float up=smoothstep(-3.,-.6,w.y), a=dot(r,D), b=dot(g,D); float sh=smoothstep(.20,.09,abs(dot(r,E)))*smoothstep(-.12,.0,a)*smoothstep(2.9,2.3,a)+smoothstep(.62,.48,abs(dot(g,E)))*smoothstep(-.1,.05,b)*smoothstep(1.7,1.3,b); c=mix(c,c*vec3(.50,.58,.84),min(1.,sh)*up*.85); }
      c+=hex(120.,160.,255.)*pow(1.-max(0.,dot(normalize(n),v)),3.)*.6; vec3 L=uGlow-w; c+=vec3(1.,.50,.17)*.55*max(0.,dot(N,normalize(L))*.7+.3)/(.6+dot(L,L)); gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}` })); m.frustumCulled=false; parent.add(m); return m;
}
export const shared=()=>({ uTime:{ value:0 },uDepth:{ value:.08 },uFrost:{ value:1 },uSpace:{ value:0 },uStars:{ value:.5 },uFall:{ value:.5 },uPix:{ value:900 },uBall:{ value:300 },uGlow:{ value:new THREE.Vector3() },uGrit:{ value:grit() },uLamp:{ value:Array.from({ length:6 },()=>new THREE.Vector3()) },uBeam:{ value:Array.from({ length:6 },()=>new THREE.Vector4()) } });
