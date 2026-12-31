/* De baai van San Francisco vlak na zonsondergang: lucht, water met spiegeling, mist, de heuvels en de brug in de verte.
   Alles in meters, het water ligt op y = 0. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { bake } from '../craft.js';
import { mirror } from './harbour.js';
import { grain } from './grain.js';

export const evening=()=>({ time:{ value:0 },glow:{ value:0 },clear:{ value:170 },heart:{ value:V(0,30,0) },tex:{ value:grain() } });
/* haze: kleur van de lucht vlak boven het water. Links achter de brug gloeit de avond na. */
export const GLSL=`uniform float time,glow,clear; uniform vec3 heart; uniform sampler2D tex;
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  float west(vec3 d){ return pow(clamp(dot(normalize(d.xz+1e-5),vec2(-.42,-.907))*.5+.5,0.,1.),16.); }
  vec3 haze(vec3 d){ return mix(hex(66.,78.,124.),hex(226.,142.,112.),west(d)*.85); }
  vec3 veil(vec3 c,vec3 p,float much){ vec3 v=p-cameraPosition; float far=length(v), low=exp(-max(0.,p.y)/42.); return mix(c,haze(v),clamp((1.-exp(-pow(max(0.,far-clear)/1500.,1.15)))*(.72+.5*low),0.,.97)*much); }`;
const OUT=`
  #include <colorspace_fragment>
`;
export function misty(m,u,{ colour='',light='',much=1 }={}) {
  const base=m.onBeforeCompile, key=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{ base?.(s,r); Object.assign(s.uniforms,u);
    s.vertexShader='varying vec3 vWorld,vFace;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      { vec4 q=vec4(transformed,1.); vec3 f=objectNormal;
      #ifdef USE_INSTANCING
        q=instanceMatrix*q;
      #endif
      vWorld=(modelMatrix*q).xyz; vFace=f; }`);
    s.fragmentShader=`varying vec3 vWorld,vFace; ${GLSL}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n${colour}`)
      .replace('#include <opaque_fragment>',`${light} outgoingLight=veil(outgoingLight,vWorld,${much.toFixed(2)});\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>['baai',key,colour,light,much].join('|'); return m;
}

export function sky(root,u) {
  const m=new THREE.ShaderMaterial({ side:THREE.BackSide,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; ${GLSL}
      void main(){ vec3 d=normalize(dir); float h=max(d.y,0.), w=west(d); vec3 c=haze(d);
        c=mix(c,mix(hex(66.,80.,134.),hex(176.,112.,136.),w),smoothstep(.01,.075,h)); c=mix(c,mix(hex(42.,58.,116.),hex(74.,74.,138.),w),smoothstep(.055,.17,h)); c=mix(c,hex(22.,35.,86.),smoothstep(.14,.36,h)); c=mix(c,hex(10.,17.,50.),smoothstep(.32,.8,h));
        // Dunne avondwolken met een roze onderkant.
        vec2 q=vec2(atan(d.x,-d.z)*1.1,h*3.4+d.x*.12); float k=texture2D(tex,q+vec2(time*.0006,0.)).r*.6+texture2D(tex,q*vec2(2.1,3.3)+.4).r*.4; float b=smoothstep(.5,.72,k)*smoothstep(.05,.13,h)*smoothstep(.55,.2,h);
        c=mix(c,mix(hex(58.,66.,118.),hex(208.,122.,128.),clamp(w*1.2,0.,1.)*smoothstep(.30,.05,h)),b*.5);
        // Eerste sterren.
        vec2 g=d.xy/(1.+max(0.,-d.z))*95., id=floor(g), f=fract(g)-.5; float s=fract(sin(dot(id,vec2(127.1,311.7)))*43758.5453); vec2 o=vec2(fract(s*91.),fract(s*47.))*.6-.3; c+=vec3(.75,.8,1.)*step(.955,s)*smoothstep(.09,.0,length(f-o))*smoothstep(.2,.5,h)*(.6+.4*sin(time*1.3+s*400.));
        gl_FragColor=vec4(c,1.);${OUT}
        gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; }` });
  m.onBeforeCompile=(_,r)=>{ if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } };
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,32,20),m); dome.frustumCulled=false; dome.renderOrder=3; root.add(dome); return dome;
}

export function water(root,u) {
  const glass=mirror(root), m=new THREE.Mesh(new THREE.PlaneGeometry(9000,7000).rotateX(-Math.PI/2).translate(0,0,-2400),new THREE.ShaderMaterial({ uniforms:{ ...u,...glass.uniforms },
    vertexShader:'uniform mat4 place; varying vec4 vGlass; varying vec3 vWorld; void main(){ vec4 w=modelMatrix*vec4(position,1.); vWorld=w.xyz; vGlass=place*w; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec4 vGlass; varying vec3 vWorld; uniform sampler2D glass; ${GLSL}
      void main(){ vec3 v=cameraPosition-vWorld; float far=length(v), edge=pow(1.-clamp(v.y/far,0.,1.),3.); vec2 p=vWorld.xz; vec2 dx=dFdx(p), dy=dFdy(p);
        vec3 a=textureGrad(tex,p/vec2(64.,27.)+vec2(time*.012,time*.02),dx/vec2(64.,27.),dy/vec2(64.,27.)).rgb, b=textureGrad(tex,p.yx/vec2(9.,21.)+vec2(-time*.03,time*.018),dx.yx/vec2(9.,21.),dy.yx/vec2(9.,21.)).rgb;
        vec2 r=vec2(a.r+b.b,a.b+b.r)-1.; vec2 uv=vGlass.xy/vGlass.w+r*vec2(.016,.05)/(1.+far*.0011); vec3 c=vec3(0.); float sum=0.;
        for (int i=-3; i<=3; i++) { float f=float(i), w=1.-abs(f)*.22; c+=min(texture2D(glass,clamp(uv+vec2(0.,f*.0075),.002,.998)).rgb,2.)*w; sum+=w; } c/=sum;
        c=mix(hex(14.,28.,64.),c,.44+.48*edge)*(.9+.35*(a.r-.5)); c+=haze(-v)*.22*smoothstep(.60,.80,b.r*.6+a.r*.4)*exp(-far/900.);
        gl_FragColor=vec4(veil(c,vWorld,1.),1.);${OUT} }` }));
  m.frustumCulled=false; root.add(m); glass.hide.push(m); return { mesh:m,glass };
}

/* Mistbanken: liggende slierten die langzaam voorbijtrekken en van het lamplicht wat kleur krijgen. */
export function mist(root,u,rows) {
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(1,1); g.index=q.index; g.setAttribute('position',q.attributes.position); g.instanceCount=rows.length;
  g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r.slice(0,3))),3)); g.setAttribute('size',new THREE.InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>r.slice(3,6))),3));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,
    vertexShader:'attribute vec3 at,size; varying vec2 p; varying vec3 vWorld; varying float s; void main(){ p=position.xy*2.; s=size.z; vec3 w=at+vec3(position.x*size.x,(position.y+.32)*size.y,0.); vWorld=w; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader:`varying vec2 p; varying vec3 vWorld; varying float s; ${GLSL}
      void main(){ vec2 q=vWorld.xy/vec2(420.,150.)+vec2(s*3.7-time*.0045,s); float k=texture2D(tex,q).r*.6+texture2D(tex,q*vec2(2.3,2.7)+.3).r*.4, e=(1.-p.x*p.x)*smoothstep(1.,-.25,p.y+(.5-k)*1.5)*smoothstep(-1.,-.5,p.y); float a=e*(.25+.95*smoothstep(.3,.72,k))*fract(s)*smoothstep(0.,12.,vWorld.y);
        vec3 v=vWorld-cameraPosition, c=mix(haze(v),hex(176.,176.,206.),.38); vec3 d=vWorld-heart; c+=hex(255.,176.,92.)*glow*.45*exp(-dot(d.xy,d.xy)/9000.);
        gl_FragColor=vec4(c,clamp(a,0.,.92));${OUT} }` }));
  m.frustumCulled=false; m.renderOrder=8; root.add(m); return m;
}

// Heuvels als lagen, met hier en daar een lampje aan de voet.
export function hills(root,u) {
  const p=[],i=[],lamps=[]; for (const [z,seed,low,high,x0,x1] of [[-3300,3,90,420,-3400,3400],[-2500,9,30,300,150,2900],[-2350,17,40,330,-3000,-820]]) {
    const n=70, at=p.length/3; for (let k=0; k<=n; k++) { const x=x0+(x1-x0)*k/n, e=Math.min(1,k/9,(n-k)/9), h=(low+high*noise(x*.0016+seed,seed,1)**1.4+45*(noise(x*.008,seed,4)-.5))*e**.7; p.push(x,-6,z,x,Math.max(-5,h),z); if (k) { const q=at+k*2; i.push(q-2,q,q-1,q-1,q,q+1); } }
    for (let k=0; k<34; k++) lamps.push(x0+(x1-x0)*(.1+.8*rnd(k+seed)),10+26*rnd(k*3+seed)**2,z+25); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setIndex(i);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ side:THREE.DoubleSide,uniforms:u,vertexShader:'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 w; ${GLSL} void main(){ vec3 v=w-cameraPosition; float far=smoothstep(2500.,4000.,length(v)); vec3 c=mix(mix(hex(38.,44.,84.),hex(98.,72.,112.),west(v)),haze(v),.22+.42*far+.5*exp(-max(0.,w.y)/60.)*(1.-.3*far)); gl_FragColor=vec4(c,1.);${OUT} }` })); m.frustumCulled=false; root.add(m);
  const l=new THREE.BufferGeometry(); l.setAttribute('position',new THREE.Float32BufferAttribute(lamps,3)); const dots=new THREE.Points(l,new THREE.PointsMaterial({ color:'#ffcf94',size:2.2,sizeAttenuation:false,transparent:true,opacity:.75,depthWrite:false })); dots.frustumCulled=false; dots.renderOrder=7; root.add(dots);
}
/* De rode hangbrug, ver weg over de volle breedte. */
export function bridge(root,u) {
  const C='#c4492f', g=bake((g,k)=>{
    for (const x of [-560,230]) { for (const z of [-13,13]) for (const [y,h,w] of [[34,76,15],[99,54,12.5],[146,42,10]]) k.box(g,C,x,y,z,w*.62,h,w*.7); for (const [y,h] of [[60,8],[92,10],[122,10],[148,9],[164,8]]) k.box(g,C,x,y,0,7,h,26); k.box(g,'#8d8794',x,2,0,40,12,44); }
    k.box(g,C,-190,49,0,2300,6.5,24); for (let i=0; i<96; i++) { const x=-1330+i*24; k.box(g,'#a33c28',x,49,12.6,1.6,7,.6).rotation.z=(i%2?1:-1)*.9; }
    const cable=(x,X,f,n)=>{ for (const z of [-13,13]) for (let i=0; i<n; i++) { const a=i/n, b=(i+1)/n; k.rod(g,C,[x+(X-x)*a,f(a),z],[x+(X-x)*b,f(b),z],1.5); if (z>0) k.rod(g,C,[x+(X-x)*b,f(b),z],[x+(X-x)*b,49,z],.42); } };
    cable(-560,230,q=>58+110*(2*q-1)**2,34); cable(-1290,-560,q=>52+116*q**1.7,18); cable(230,960,q=>52+116*(1-q)**1.7,18);
  });
  const m=new THREE.Mesh(g,misty(new THREE.MeshLambertMaterial({ vertexColors:true,emissive:'#5a1d14',emissiveIntensity:.7 }),u,{ much:.86 })); m.position.set(0,0,-1750); m.frustumCulled=false; root.add(m);
  const p=[]; for (let i=0; i<60; i++) p.push(-1330+i*38,57,-1736); for (const x of [-560,230]) p.push(x,176,-1750);
  const l=new THREE.BufferGeometry(); l.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); const dots=new THREE.Points(l,new THREE.PointsMaterial({ color:'#ffd9a0',size:2,sizeAttenuation:false,transparent:true,opacity:.8,depthWrite:false })); dots.frustumCulled=false; dots.renderOrder=7; root.add(dots);
  return m;
}
