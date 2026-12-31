/* Een groene vallei op Hawaï in warme regen: lucht, geplooide bergwand met watervallen, grond, water dat stijgt en planten die meegroeien.
   Alles in meters; het gras ligt rond y=0, het huis staat op de oorsprong en kijkt naar +z. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { join } from '../clay.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { noise } from './anatomy.js';
import { grain } from './macau.js';

const mix=(a,b,k)=>a+(b-a)*k;
export const SUN=V(-.52,.62,.60).normalize();
let sheet;
export const shared=()=>({ time:{ value:0 },gloom:{ value:0 },sea:{ value:0 },level:{ value:-1 },grain:{ value:sheet??=grain() } });
export const GLSL=`uniform float gloom, sea, time; uniform sampler2D grain;
  vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  vec3 misty(vec3 d){ float s=clamp(.5-.6*normalize(d.xz+1e-5).x,0.,1.); return mix(mix(hex(196.,226.,214.),hex(255.,236.,190.),s),mix(hex(134.,176.,172.),hex(186.,206.,184.),s),gloom); }
  vec3 heaven(vec3 d){ float h=max(d.y,0.); vec3 c=misty(d); c=mix(c,mix(hex(92.,182.,198.),hex(78.,136.,144.),gloom),smoothstep(.02,.26,h)); return mix(c,mix(hex(26.,120.,146.),hex(26.,88.,104.),gloom),smoothstep(.16,.62,h)); }`;

export function sky(parent,u) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:u,
    vertexShader:'varying vec3 dir; void main(){ dir=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 dir; ${GLSL} void main(){ vec3 d=normalize(dir), c=heaven(d); vec2 q=vec2(atan(d.x,-d.z)*.62,d.y*1.5); float n=texture2D(grain,q+vec2(time*.0011,0.)).b*.62+texture2D(grain,q*2.7+vec2(time*.002,.3)).b*.38;
      float k=smoothstep(mix(.52,.36,gloom),mix(.70,.60,gloom),n)*smoothstep(-.02,.10,d.y); vec3 lit=mix(hex(250.,250.,236.),hex(158.,192.,190.),gloom), dark=mix(hex(150.,196.,200.),hex(74.,122.,130.),gloom); c=mix(c,mix(lit,dark,smoothstep(.5,.75,n)),k*mix(.75,.85,gloom)); gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.; }` }));
  m.frustumCulled=false; m.renderOrder=-10; parent.add(m); return m;
}
// Regenboog tegenover de zon, vóór de bergen.
export function rainbow(parent,u) {
  const show={ value:0 }, m=new THREE.Mesh(new THREE.RingGeometry(24.5,30,72,1,0,Math.PI),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ show },vertexShader:'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:'varying vec2 p; uniform float show; void main(){ float k=(length(p)-24.5)/5.5, w=(k-.2)/.6; vec3 c=clamp(abs(fract(vec3(.74)-w*.78+vec3(0.,.6667,.3333))*6.-3.)-1.,0.,1.); c=mix(c,vec3(1.),.22); float a=smoothstep(0.,.25,k)*smoothstep(1.,.75,k); gl_FragColor=vec4(c,a*show*.50*smoothstep(0.,9.,p.y)); }' }));
  m.renderOrder=-4; parent.add(m); return { mesh:m,show };
}

/* ---------- bergwand ---------- : scherpe plooien, begroeid tot in de wolken. */
const fold=(x,s)=>x*.115+1.6*noise(x*.03+s,1,s), crease=(x,s)=>Math.abs(Math.sin(fold(x,s)*Math.PI));
const far=(m,u)=>{ m.vertexColors=true; return m; };
function wall(x0,x1,z0,top,s,tint) {
  const A=130, B=20, pos=[], col=[], idx=[], c=new THREE.Color(), a=new THREE.Color(tint[0]), b=new THREE.Color(tint[1]), at=(x0,v)=>{ const x=x0, k=crease(x+7*(1-v)*Math.sin(x*.05+s)+3*noise(v*3,x*.05,s),s), high=top*(.62+.55*noise(x*.021+s,2,s))*(.72+.28*k); return [x,-2+high*v**1.15,z0-(top*.62)*v**.85+k*(9*(1-v*.65))*(.45+.9*noise(x*.04,v*2.2,s+3))+7*(noise(x*.11,v*5,s)-.5)+3*(noise(x*.4,v*13,s)-.5)]; };
  for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const x=mix(x0,x1,i/A), v=j/B, p=at(x,v), k=crease(x,s); pos.push(...p); c.copy(a).lerp(b,clamp(.15+.85*k*(.6+.6*noise(x*.5,v*9,s+4)))); const d=(.42+.58*k)*(.8+.4*noise(x*.3,v*16,s)); col.push(c.r*d,c.g*d,c.b*d); if (i<A&&j<B) { const q=j*(A+1)+i; idx.push(q,q+1,q+A+1,q+1,q+A+2,q+A+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals(); g.at=at; return g;
}
export function pali(parent,u) {
  const back=wall(-190,150,-150,104,3,['#1d5a4c','#5da06a']), front=wall(-120,105,-74,54,8,['#123f30','#5c9c48']);
  const skin=haze=>new THREE.ShaderMaterial({ vertexColors:true,uniforms:{ ...u,haze:{ value:haze } },vertexShader:'varying vec3 c, n, w; varying float up; void main(){ c=color; n=normal; up=position.y; vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 c, n, w; varying float up; uniform float haze; ${GLSL} void main(){ vec3 d=normalize(w-cameraPosition), q=normalize(n); float l=max(dot(q,vec3(${SUN.toArray().map(v=>v.toFixed(3))})),0.); vec3 k=c*(mix(vec3(.50,.66,.66),vec3(.42,.58,.58),gloom)*(.8+.4*q.y)+vec3(1.25,1.1,.8)*l*mix(1.05,.3,gloom)); float g1=texture2D(grain,vec2(w.x*.031,up*.045)).r, g2=texture2D(grain,vec2(w.x*.13,up*.16)).g; k*=mix(vec3(.30,.42,.44),vec3(1.42,1.36,1.05),smoothstep(.28,.72,g1*.55+g2*.45)); k=mix(k,misty(d),.62*smoothstep(20.,1.,up+16.*(g1-.5)));
      float t=texture2D(grain,vec2(w.x*.006+time*.0012,up*.012)).b; float cap=smoothstep(haze*62.,haze*122.,up+70.*(t-.5)); k=mix(k,misty(d),clamp(haze*.40+gloom*.14,0.,.9)); k=mix(k,mix(heaven(d),vec3(.86,.93,.9),.25*(1.-gloom)),cap); gl_FragColor=vec4(k,1.);
      #include <colorspace_fragment>
    }` });
  const group=new THREE.Group(), add=(g,h)=>{ const m=new THREE.Mesh(g,skin(h)); m.frustumCulled=false; group.add(m); }; add(back,1.5); add(front,.72);
  // Watervallen in de diepste plooien, elk met een eigen volgnummer.
  const pos=[], uv=[], num=[], idx=[], at=[]; for (let x=-62; x<52; x+=.25) if (crease(x,8)<.02&&(!at.length||x-at.at(-1)>4)) at.push(x);
  at.map((x,i)=>[rnd(i*5+2),x]).sort((a,b)=>a[0]-b[0]).forEach(([r,x],i)=>{ const w=.42+.5*r, n=18; for (let k=0; k<=n; k++) { const v=.02+.90*k/n, [,y,z]=front.at(x,v); for (const s of [-1,1]) { pos.push(x+s*w*(1.35-.6*v)+.5*Math.sin(v*9+i),y,z+2.6); uv.push(s,y); num.push(i/at.length); } if (k<n) { const p=pos.length/3-2; idx.push(p,p+1,p+2,p+1,p+3,p+2); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setAttribute('num',new THREE.Float32BufferAttribute(num,1)); g.setIndex(idx);
  const open={ value:0 }, chute=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:{ ...u,open },vertexShader:'attribute float num; varying vec2 q; varying float k; void main(){ q=uv; k=num; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec2 q; varying float k; uniform float open; ${GLSL} void main(){ float s=texture2D(grain,vec2(q.x*.12+k*7.,q.y*.016+time*.09)).r*.6+texture2D(grain,vec2(q.x*.3+k*3.,q.y*.05+time*.2)).g*.4, on=smoothstep(k*.75,k*.75+.25,open); float a=(1.-smoothstep(.25,1.,abs(q.x)+.8*(s-.5)))*on*(.5+.5*s)*smoothstep(48.,34.,q.y+8.*s); gl_FragColor=vec4(mix(vec3(.62,.84,.84),vec3(.96,1.,.98),s),a*.95);
      #include <colorspace_fragment>
    }` })); chute.frustumCulled=false; chute.renderOrder=-5; group.add(chute); parent.add(group); return { group,open };
}

/* ---------- grond ---------- : kuilen die vollopen, een pad van rode aarde naar de trap. */
const HOLES=[[2.6,6.0,2.5,1.15,.42],[-3.7,5.2,1.9,1.0,.34],[-.9,8.0,1.9,.9,.30],[6.6,3.6,2.0,1.5,.40],[-7.4,2.4,2.3,1.6,.42],[-6.2,7.9,2.1,1.1,.34],[7.0,8.0,2.4,1.1,.36]];
export function land(x,z) {
  let h=.22*(noise(x*.28,1,z*.28)-.5)+.07*(noise(x*1.1,4,z*1.1)-.5); for (const [a,b,r,s,d] of HOLES) { const q=Math.hypot((x-a)/r,(z-b)/s)+.25*(noise(x*.8+a,2,z*.8)-.5); h-=d*(1-smooth(.2,1.15,q)); }
  const under=smooth(5.2,3.6,Math.abs(x))*smooth(5.4,3.9,Math.abs(z-.2)); h*=1-.75*under; const back=Math.max(0,-z-7+.10*Math.abs(x)); return h+.012*back**1.55+.004*Math.max(0,Math.abs(x)-8)**1.7-.018*Math.max(0,z-10)**1.5;
}
export function ground(parent,u) {
  const A=100, B=80, pos=[], col=[], idx=[], c=new THREE.Color(), T=['#4f8c3f','#86b84f','#3b7440','#a5583a','#6d4632'].map(k=>new THREE.Color(k));
  for (let j=0; j<=B; j++) for (let i=0; i<=A; i++) { const v=j/B, z=13-22*v-50*v**3, x=(i/A*2-1)*(10.5+40*v**1.6), h=land(x,z), k=noise(x*.55,2,z*.55)*.6+.4*noise(x*2.3,6,z*2.3); pos.push(x,h,z); c.copy(T[0]).lerp(T[1],k).lerp(T[2],smooth(-6,-13,z)*.7);
    const lane=Math.abs(x-.12-.9*Math.sin((z-4)*.33))+.35*(noise(x*2,8,z*2)-.5); if (z>3.4) c.lerp(T[3],smooth(.95,.45,lane)*.9); c.lerp(T[3],.75*smooth(4.4,3.2,Math.abs(x))*smooth(4.2,2.9,Math.abs(z-.2))); c.lerp(T[4],.8*smooth(-.10,-.34,h)*(z>-6)); col.push(c.r,c.g,c.b); if (i<A&&j<B) { const p=j*(A+1)+i; idx.push(p,p+1,p+A+1,p+1,p+A+2,p+A+1); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.92 }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ level:u.level,gloom:u.gloom,grain:u.grain,sea:u.sea,time:u.time }); s.vertexShader='varying vec3 vAt;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    s.fragmentShader=`varying vec3 vAt; uniform float level; ${GLSL}\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float near=texture2D(grain,vAt.xz*.21).r, fine=texture2D(grain,vAt.xz*.9).g; diffuseColor.rgb*=.72+.62*mix(near,fine,.5); float soak=smoothstep(level+.16,level+.01,vAt.y+.05*(fine-.5)); diffuseColor.rgb*=1.-.45*max(soak,gloom*.35);').replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(.92,.35,max(soak,gloom*.25));')
      .replace('#include <opaque_fragment>','{ vec3 d=normalize(vAt-vec3(5.,4.,14.)); outgoingLight=mix(outgoingLight,misty(d)*.85,smoothstep(16.,62.,length(vAt.xz-vec2(5.,14.)))*(.55+.3*gloom)); }\n#include <opaque_fragment>'); };
  const mesh=new THREE.Mesh(g,m); mesh.receiveShadow=true; parent.add(mesh); return mesh;
}

/* ---------- water ---------- : spiegelt het huis; druppels maken kringen. Ondiep is het doorzichtig. */
export function water(parent,u) {
  const N=128, H=new Float32Array(N*N); for (let j=0; j<N; j++) for (let i=0; i<N; i++) H[j*N+i]=land(((i+.5)/N*2-1)*14,((j+.5)/N*2-1)*14); const bed=new THREE.DataTexture(H,N,N,THREE.RedFormat,THREE.FloatType); bed.magFilter=bed.minFilter=THREE.NearestFilter; bed.needsUpdate=true;
  const target=new THREE.WebGLRenderTarget(512,512,{ type:THREE.HalfFloatType }), eye=new THREE.PerspectiveCamera(), place=new THREE.Matrix4(), pour={ value:0 }, deep={ value:0 };
  const m=new THREE.Mesh(new THREE.PlaneGeometry(1600,1200).rotateX(-Math.PI/2).translate(0,0,-500),new THREE.ShaderMaterial({ transparent:true,depthWrite:true,uniforms:{ ...u,bed:{ value:bed },glass:{ value:target.texture },place:{ value:place },pour,deep },
    vertexShader:'varying vec3 w; varying vec4 g; uniform mat4 place; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=vec3(position.x,p.y,position.z); g=place*p; gl_Position=projectionMatrix*viewMatrix*p; }',
    fragmentShader:`varying vec3 w; varying vec4 g; uniform sampler2D bed, glass; uniform float level, pour, deep; ${GLSL}
      float hh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float floorAt(vec2 p){ vec2 q=(p/28.+.5)*128.-.5, i=floor(q), f=q-i; ivec2 a=ivec2(clamp(i,0.,126.)); return mix(mix(texelFetch(bed,a,0).r,texelFetch(bed,a+ivec2(1,0),0).r,f.x),mix(texelFetch(bed,a+ivec2(0,1),0).r,texelFetch(bed,a+ivec2(1,1),0).r,f.x),f.y); }
      // Een druppel per vakje: een kring die uitdijt en vervaagt.
      vec2 rings(vec2 p,float s){ vec2 q=p*s, id=floor(q); float r=hh(id), T=time*(.7+.5*r)+r*7., t=fract(T), n=floor(T); vec2 c=.5+.44*(vec2(hh(id+n*.37),hh(id-n*.71))-.5), v=fract(q)-c; float d=length(v), a=smoothstep(.07,0.,abs(d-t*.26))*(1.-t)*step(hh(id+n*1.7),pour); return v/(d+.01)*a; }
      void main(){ vec3 v=vec3(w.x,w.y,w.z)-vec3(cameraPosition.x,cameraPosition.y,cameraPosition.z); float t=length(v); vec3 d=v/t; float near=1./(1.+t*.05), depth=deep>0.?deep:level-(max(abs(w.x),abs(w.z))<13.8?floorAt(w.xz):-.4);
        vec2 n=(texture2D(grain,w.xz*vec2(.05,.09)+time*vec2(.006,.004)).rg-.5)*.7+(texture2D(grain,w.xz*vec2(.17,.24)-time*vec2(.011,.008)).rg-.5)*.45; n*=.5+1.1*sea; float close=smoothstep(26.,9.,t); if (close>0.) n+=rings(w.xz,1.5)*close;
        vec2 uv=g.xy/g.w+n*vec2(.05,.085)*(near+.12); vec3 r=texture2D(glass,clamp(uv,.003,.997)).rgb; float fres=.10+.90*pow(1.-clamp(-d.y+n.y*.12,0.,1.),3.2);
        vec3 body=mix(mix(hex(116.,96.,62.),hex(58.,112.,88.),smoothstep(.0,.5,depth)),mix(hex(24.,110.,112.),hex(18.,84.,100.),gloom),smoothstep(.3,2.2,depth)); vec3 c=mix(body*mix(1.,.8,gloom),r,clamp(fres+.12,0.,1.)); c+=vec3(.5)*smoothstep(.34,.62,n.x+n.y)*close*.55;
        c=mix(c,misty(d),smoothstep(24.,mix(70.,260.,sea),t)*.92); float a=mix(smoothstep(0.,.045,depth)*.80,.96,smoothstep(.05,.5,depth)); gl_FragColor=vec4(c,a);
        #include <colorspace_fragment>
      }` }));
  m.frustumCulled=false; m.renderOrder=2; const hide=[], pos=V(), look=V(), rot=new THREE.Matrix4(), size=new THREE.Vector2(), plane=new THREE.Plane(), clip=new THREE.Vector4(), q=new THREE.Vector4(); let busy=false, beat=0, seen=0;
  // Zelfde aanpak als de spiegel van three.js: een camera onder water, met het watervlak als snijvlak.
  m.onBeforeRender=(r,scene,cam)=>{ if (busy) return; if (seen===cam&&beat++%2) return; seen=cam;
    const y=m.getWorldPosition(pos).y; r.getDrawingBufferSize(size); const f=Math.min(1,512/Math.max(size.x,size.y)); target.setSize(Math.max(8,Math.round(size.x*f)),Math.max(8,Math.round(size.y*f)));
    rot.extractRotation(cam.matrixWorld); pos.setFromMatrixPosition(cam.matrixWorld); look.set(0,0,-1).applyMatrix4(rot).add(pos); eye.position.set(pos.x,2*y-pos.y,pos.z); eye.up.set(0,1,0).applyMatrix4(rot); eye.up.y*=-1; eye.lookAt(look.x,2*y-look.y,look.z); eye.up.negate(); eye.lookAt(look.x,2*y-look.y,look.z); eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix);
    place.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(V(0,1,0),V(0,y-.02,0)).applyMatrix4(eye.matrixWorldInverse); clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant); const e=eye.projectionMatrix.elements; q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]); clip.multiplyScalar(2/clip.dot(q)); e[2]=clip.x; e[6]=clip.y; e[10]=clip.z+1; e[14]=clip.w;
    const old=r.getRenderTarget(), auto=r.shadowMap.autoUpdate, away=hide.filter(o=>o.visible); for (const o of away) o.visible=false; m.visible=false; busy=true; r.shadowMap.autoUpdate=false; r.setRenderTarget(target); r.clear(); r.render(scene,eye); r.setRenderTarget(old); r.shadowMap.autoUpdate=auto; busy=false; m.visible=true; for (const o of away) o.visible=true; };
  parent.add(m); return { mesh:m,hide,pour,deep };
}

/* ---------- regen ---------- */
export function rain(parent,u,count=1300) {
  const pos=[], seed=[], idx=[]; for (let i=0; i<count; i++) { const z=11-24*rnd(i*3+1), x=(rnd(i*7+2)*2-1)*(7+.75*(11-z)), roof=Math.abs(x)<3.8&&z>-3.2&&z<3.6?1:0; for (const s of [-1,1]) for (const e of [0,1]) { pos.push(x+s*(.006+.0009*(11-z)),e*(.32+.34*rnd(i*5)),z); seed.push(rnd(i*11+4),roof,i/count); } const p=i*4; idx.push(p,p+1,p+2,p+1,p+3,p+2); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('seed',new THREE.Float32BufferAttribute(seed,3)); g.setIndex(idx);
  const much={ value:.1 }, floor={ value:0 }, lift={ value:0 }, m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:{ time:u.time,much,floor,lift },
    vertexShader:'attribute vec3 seed; varying float a, k; uniform float time, much, floor, lift; void main(){ float low=mix(floor,3.4+lift,seed.y), y=mod(seed.x*15.-time*(9.+2.5*seed.x),15.); vec3 p=vec3(position.x-(y+position.y)*.08,low+y+position.y,position.z); k=step(.01,position.y); a=smoothstep(0.,.4,y)*(1.-smoothstep(9.,15.,y))*step(seed.z,much); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader:'varying float a, k; void main(){ gl_FragColor=vec4(.90,.98,.96,a*.46*(1.-k*.75)); }' })); m.frustumCulled=false; m.renderOrder=6; parent.add(m); return { mesh:m,much,floor,lift };
}

/* ---------- planten ---------- : smalle bladeren als geknikte stroken. */
export function leaves(list) {
  const pos=[], col=[], idx=[], c=new THREE.Color(), d=new THREE.Color();
  for (const { turn,reach,rise,drop,wide,color,dark,split=0,steps=7,at=[0,0,0] } of list) {
    const co=Math.cos(turn), si=Math.sin(turn), N=split||steps; c.set(color); d.set(dark||color);
    const point=q=>[reach*q,rise*Math.sin(q*1.75)-drop*q*q], put=(r,y,s,k)=>{ pos.push(at[0]+r*co-s*si,at[1]+y,at[2]+r*si+s*co); col.push(d.r+(c.r-d.r)*k,d.g+(c.g-d.g)*k,d.b+(c.b-d.b)*k); };
    if (split) { for (let i=1; i<=N; i++) { const q=i/N, [r,y]=point(q), [r0,y0]=point(q-.7/N), l=wide*Math.sin(Math.PI*Math.min(1,.12+q*.86))**.7; for (const s of [-1,1]) { const p=pos.length/3; put(r0,y0,0,.25); put(r,y,0,.55); put(r+l*.5,y-l*.42,s*l,1); idx.push(p,p+1,p+2); } }
      const p=pos.length/3; for (let i=0; i<=6; i++) { const [r,y]=point(i/6); put(r,y+.015,-.02,.9); put(r,y+.015,.02,.9); if (i<6) idx.push(p+i*2,p+i*2+1,p+i*2+2,p+i*2+1,p+i*2+3,p+i*2+2); } }
    else { const p=pos.length/3; for (let i=0; i<=N; i++) { const q=i/N, [r,y]=point(q), l=wide*Math.sin(Math.PI*Math.min(.985,.1+q*.9))**.8; put(r,y+l*.35,-l,.75+.25*q); put(r,y,0,.15+.4*q); put(r,y+l*.35,l,1); if (i<N) for (const o of [0,1]) { const k=p+i*3+o; idx.push(k,k+1,k+3,k+1,k+4,k+3); } } }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  // Bladeren vangen het licht van boven, ook aan de onderkant.
  const n=g.attributes.normal; for (let i=0; i<n.count; i++) { const s=n.getY(i)<0?-1:1, x=n.getX(i)*s, y=n.getY(i)*s+.55, z=n.getZ(i)*s, l=Math.hypot(x,y,z); n.setXYZ(i,x/l,y/l,z/l); } return g;
}
const ring=(n,f)=>Array.from({ length:n },(_,i)=>f(i,i/n*tau+.3*rnd(i*7)));
export const PLANTS={
  palm:()=>leaves(ring(16,(i,a)=>({ turn:a*(i%2?1:1.05),reach:2.3+.5*rnd(i),rise:[1.3,.8,.3][i%3],drop:[1.1,1.7,2.2][i%3],wide:.5,split:20,color:['#8fcf5a','#6db250','#a4d868'][i%3],dark:'#2b6b3c' }))),
  fern:()=>leaves(ring(9,(i,a)=>({ turn:a,reach:.62+.2*rnd(i*3),rise:.62,drop:.5,wide:.17,split:8,color:i%2?'#7cc653':'#9bd766',dark:'#266b38' }))),
  taro:()=>leaves(ring(7,(i,a)=>({ turn:a,reach:.75+.25*rnd(i*5),rise:1.25+.35*rnd(i*9),drop:.75,wide:.30,steps:6,color:i%2?'#57ad55':'#7dcb68',dark:'#1d5c3c' }))),
  ti:()=>leaves(ring(11,(i,a)=>({ turn:a*2.4,reach:.42+.12*rnd(i),rise:.85-.3*(i%3)/2,drop:.35,wide:.08,steps:4,color:i%2?'#d2446c':'#ea6f7c',dark:'#6d2145' }))),
  banana:()=>leaves(ring(8,(i,a)=>({ turn:a*1.7,reach:1.25+.4*rnd(i),rise:2.3-.5*(i%3)/2,drop:1.25,wide:.34,steps:7,color:i%2?'#86c84e':'#a5da62',dark:'#3a7d35' }))),
  tuft:()=>leaves(ring(5,(i,a)=>({ turn:a,reach:.10+.08*rnd(i),rise:.17+.1*rnd(i*4),drop:.04,wide:.014,steps:2,color:'#a9d95f',dark:'#3f8238' }))),
};
export const trunk=()=>{ const g=new THREE.CylinderGeometry(.12,.21,6,9,26,true).translate(0,3,0), p=g.attributes.position; for (let i=0; i<p.count; i++) { const y=p.getY(i), k=1+.08*Math.cos(y*14); p.setXYZ(i,p.getX(i)*k+.9*(y/6)**2,y,p.getZ(i)*k); } g.computeVertexNormals(); const L=[[g,'#8f745b']]; for (let i=0; i<6; i++) L.push([new THREE.SphereGeometry(.14,8,6).scale(1,1.15,1).translate(.9+Math.cos(i*1.05)*.2,5.84-.05*(i%2),Math.sin(i*1.05)*.2),i%2?'#8fa246':'#7d6a34']); return join(L); };
/* Dicht groen op afstand: geschilderde bomen, blad voor blad met de zon van linksboven, op staande vlakken. Drie soorten naast elkaar. */
const canopy=()=>{ const W=768, H=340, c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'), S=256;
  for (let t=0; t<3; t++) { const X=S*(t+.5); x.save(); x.beginPath(); x.rect(S*t+2,0,S-4,H); x.clip(); x.strokeStyle='#3c4a38'; x.lineWidth=7; for (const s of [-1,0,1]) { x.beginPath(); x.moveTo(X+s*14,H); x.quadraticCurveTo(X+s*20,H*.75,X+s*48,H*.45); x.stroke(); }
    const crowns=Array.from({ length:15 },(_,i)=>{ const q=i/14, a=rnd(i*7+t*31); return [X+(a*2-1)*(84-34*(1-q)*(t===1?1.6:1)),mix(t===1?52:74,H-52,q**.8)+10*rnd(i*3),30+20*rnd(i*5+t)]; });
    crowns.forEach(([a,b,R],i)=>{ const n=430; for (let k=0; k<n; k++) { const f=k/n, g=rnd(k*3+i*17+t)*tau, d=Math.sqrt(rnd(k*5+i*13))*(1-.18*f), px=a+Math.cos(g)*d*R*1.15, py=b+Math.sin(g)*d*R*.8, lit=clamp(.38-.34*Math.sin(g)*d-.26*Math.cos(g)*d+.28*(rnd(k*7+i)-.5)+.12*i/15), z=.25+.75*f; x.fillStyle=`rgb(${[mix(14,t===2?186:158,lit*z),mix(44,206,lit*z),mix(38,t===1?104:78,lit*z)].map(Math.round)})`; x.beginPath(); x.ellipse(px,py,(t===1?7.5:4.6)*(.7+.6*rnd(k*11)),(t===1?2.1:2.2)*(.7+.6*rnd(k*13)),(t===1?g*.5+.5:rnd(k*17)*3),0,tau); x.fill(); } });
    x.restore(); }
  const m=new THREE.CanvasTexture(c); m.colorSpace=THREE.SRGBColorSpace; m.anisotropy=4; return m; };
let leafage;
export function thicket(parent,u,spots) {
  const g=new THREE.PlaneGeometry(1,1.33).translate(0,.62,0), b=new THREE.InstancedBufferGeometry(), at=new Float32Array(spots.length*4), tint=new Float32Array(spots.length*2), swell={ value:1 }; b.index=g.index; b.attributes.position=g.attributes.position; b.attributes.uv=g.attributes.uv; spots.forEach(([x,y,z,s,k,l],i)=>{ at.set([x,y,z,s],i*4); tint.set([k,l],i*2); }); b.setAttribute('at',new THREE.InstancedBufferAttribute(at,4)); b.setAttribute('tint',new THREE.InstancedBufferAttribute(tint,2)); b.instanceCount=spots.length;
  const m=new THREE.Mesh(b,new THREE.ShaderMaterial({ side:2,alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor,uniforms:{ ...u,swell,map:{ value:leafage??=canopy() } },
    vertexShader:'attribute vec4 at; attribute vec2 tint; varying vec2 q; varying float lit, low; varying vec3 w; uniform float swell, time; void main(){ q=vec2((uv.x+tint.x)/3.,uv.y); lit=tint.y; low=uv.y; vec3 p=vec3(position.x*1.08*at.w,position.y*at.w*swell,0.)+at.xyz; p.x+=.05*uv.y*uv.y*sin(time*.8+at.x*2.); vec4 o=modelMatrix*vec4(p,1.); w=o.xyz; gl_Position=projectionMatrix*viewMatrix*o; }',
    fragmentShader:`varying vec2 q; varying float lit, low; varying vec3 w; uniform sampler2D map; ${GLSL} void main(){ vec4 c=texture2D(map,q,-.4); float a=smoothstep(.15,.6,c.a); if (a<.06) discard; vec3 d=w-cameraPosition; float t=length(d); vec3 k=c.rgb/max(c.a,.35)*lit*mix(vec3(1.30,1.24,.88),vec3(.72,.92,.84),gloom)*(.55+.45*smoothstep(0.,.5,low)); k=mix(k,misty(normalize(d)),smoothstep(17.,62.,t)*(.62+.14*gloom)); gl_FragColor=vec4(k,a);
      #include <colorspace_fragment>
    }` })); m.frustumCulled=false; parent.add(m); return { mesh:m,show(on,s=1) { m.visible=on; swell.value=s; } };
}
/* Een soort op vaste plekken: volgnummer bepaalt wanneer hij opkomt, de wind buigt de toppen. */
export function kind(parent,u,geo,spots,{ sway=.03,shadow=false }={}) {
  const amount={ value:0 }, swell={ value:1 }, m=new THREE.MeshStandardMaterial({ vertexColors:true,side:2,roughness:.62 }), own=geo.clone(); own.setAttribute('order',new THREE.InstancedBufferAttribute(new Float32Array(spots.map((s,i)=>i/spots.length)),1));
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,{ amount,swell,clock:u.time }); s.vertexShader='attribute float order; uniform float amount, swell, clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n float born=smoothstep(order,order+.12,amount*1.12); transformed*=max(born,.001)*swell; transformed.xz+=${sway.toFixed(3)}*transformed.y*transformed.y*vec2(sin(clock*1.1+order*40.),cos(clock*.83+order*23.));`);
  s.fragmentShader=s.fragmentShader.replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;','float faceDirection = 1.;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*.10;'); };
  m.customProgramCacheKey=()=>'plant'+sway; const b=new THREE.InstancedMesh(own,m,spots.length), o=new THREE.Object3D(); b.frustumCulled=false; b.castShadow=shadow; b.receiveShadow=true; spots.forEach(([x,y,z,turn,size,tint,tilt],i)=>{ o.position.set(x,y,z); o.rotation.set(tilt||0,turn,0); o.scale.setScalar(size); o.updateMatrix(); b.setMatrixAt(i,o.matrix); b.setColorAt(i,new THREE.Color(tint||'#ffffff')); }); parent.add(b);
  return { mesh:b,show(k,s=1) { amount.value=k; swell.value=s; b.count=Math.min(spots.length,Math.ceil(spots.length*k*1.12)); b.visible=b.count>0; } };
}
