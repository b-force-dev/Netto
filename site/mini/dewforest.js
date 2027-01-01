/* Een open plekje in het regenwoud, vlak na de regen: een stille poel, natte bladeren, varens en een bemoste tak.
   Het bos erachter is onscherp, zoals op een foto van heel dichtbij. Eén eenheid is ongeveer twee en een halve centimeter. */
import * as THREE from 'three';
import { join, noise, orb, wire } from '../clay.js';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { HEX, dome, grit, ripples, shadows } from './optics.js';

export const POND=-3.15, SUN=V(-.46,.74,.42).normalize();
const F=v=>v.toFixed(4), C=new THREE.Color();
// Het onscherpe bos in elke richting: donkere stammen, licht door de kruinen en zachte lichtvlekken.
export const FOREST=`uniform sampler2D uGrit; ${HEX} float fh(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
  vec3 bokeh(vec2 q,float s,float many){ q*=s; vec2 id=floor(q); vec3 c=vec3(0.); for (int i=-1;i<2;i++) for (int j=-1;j<2;j++) { vec2 g=id+vec2(float(i),float(j)); float r=fh(g), k=fh(g+7.3); if (r<many) { vec2 m=g+.5+.45*(vec2(fh(g+3.1),fh(g+5.7))-.5); float R=.26+.30*k, d=length(q-m)/R; c+=mix(hex(150.,206.,84.),hex(250.,244.,170.),fh(g+1.9))*(smoothstep(1.,.78,d)*(.78+.22*smoothstep(.45,1.,d)))*(.25+.75*k); } } return c; }
  vec3 forest(vec3 d,float fine){ float h=d.y, az=atan(d.x,-d.z); vec2 q=vec2(az,h); float n=texture2D(uGrit,q*vec2(.31,.42)+.1).r*.65+texture2D(uGrit,q*vec2(.83,.9)+.4).g*.35;
    vec3 c=mix(hex(4.,34.,30.),hex(24.,104.,62.),smoothstep(-.35,.45,h+.5*(n-.5))); c=mix(c,hex(84.,168.,66.),smoothstep(.46,.72,n+.25*h)*.75); float glow=exp(-dot((q-vec2(-.42,.40))*vec2(1.5,1.7),(q-vec2(-.42,.40))*vec2(1.5,1.7))); c+=hex(206.,240.,142.)*glow*(.40+.5*n);
    float t=smoothstep(.60,.70,texture2D(uGrit,vec2(az*.62+.07*h+.23,.31)).r+.18*texture2D(uGrit,vec2(az*2.1,.7)).g); c=mix(c,hex(10.,34.,30.),t*.72*smoothstep(-.2,.05,h)); c*=mix(.42,1.,smoothstep(-.42,.10,h)); if (fine>.0) c+=(bokeh(q,7.,.30)*.42+bokeh(q+3.7,12.,.24)*.36)*(.25+1.4*glow)*smoothstep(-.16,.12,h)*fine; return c; }\n`;

export const shared=()=>({ uGrit:{ value:grit() },uTime:{ value:0 },uGap:{ value:2 },uPhase:{ value:0 },uWave:{ value:0 },uBoil:{ value:0 },uGlow:{ value:0 },uWho:{ value:V(.7,0,0) } });
/* Nat blad: het licht schijnt erdoorheen en het bos spiegelt in de gladde kant. */
export function wet(u,{ options={},vert='',head='',glsl='',key='',shine=.55,through=.55 }={}) {
  const m=matte({ roughness:.5,side:2,...options }), base=m.onBeforeCompile; shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader=`uniform float uTime, uBoil; varying vec3 vL; ${head}\n`+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position; '+vert);
    s.fragmentShader=`uniform float uGlow; varying vec3 vL; ${FOREST}`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${glsl} }`).replace('#include <opaque_fragment>',`{ vec3 N=inverseTransformDirection(normal,viewMatrix), v=inverseTransformDirection(normalize(vViewPosition),viewMatrix), r=reflect(-v,N); float f=.05+.95*pow(1.-max(dot(N,v),0.),4.); outgoingLight+=(forest(r,0.)*1.5+hex(255.,250.,214.)*3.*smoothstep(.965,.995,dot(r,vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)}))))*f*vGloss*${F(shine)}; outgoingLight+=diffuseColor.rgb*hex(238.,255.,150.)*max(dot(-N,vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)})),0.)*${F(through)}; }\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'nat'+key; return m;
}
const surface=(pos,col,idx,glo)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); if (glo) g.setAttribute('aGloss',new THREE.Float32BufferAttribute(glo,1)); g.setIndex(idx); g.computeVertexNormals(); return g; };
// Groot tropisch blad langs +x, lengte 1, met hoofdnerf en zijnerven die het oppervlak golven.
const broad=()=>{ const pos=[], col=[], idx=[], N=30, M=7, A=new THREE.Color('#2f7d35'), B=new THREE.Color('#5fa63e'); for (let i=0; i<=N; i++) for (let j=-M; j<=M; j++) { const k=i/N, v=j/M, s=Math.abs(v), w=.205*Math.sin(Math.PI*Math.min(1,.05+.95*k)**.74)**.72, rib=Math.sin((k*13-s*2.4)*tau); pos.push(k-.03*s*s,-.36*k*k+.10*s*w*4*(1-.5*k)+.0050*rib*s+.02*Math.sin(k*7+(j>0?1:3))*s*s,v*w); C.copy(A).lerp(B,.35*(.5+.5*rib)+.35*noise(k*5,v*2+4,1)); if (!j) C.set('#b4d17a'); else if (s<.2) C.lerp(NERVE,.35); C.multiplyScalar(.92-.18*s); col.push(C.r,C.g,C.b); if (i<N&&j<M) { const p=i*(2*M+1)+j+M, q=p+2*M+1; idx.push(p,p+1,q,p+1,q+1,q); } } return join([[surface(pos,col,idx),null,{ gloss:1 }],[wire([[-.22,-.05,0],[-.08,.0,0],[.05,.0,0]],.012,6,8),'#8cb45a']]); }, NERVE=new THREE.Color('#9cc46a');
// Varenblad langs +x, lengte 1, met een krul aan het eind.
const frond=()=>{ const pos=[], col=[], idx=[], P=t=>[t*.92-.10*t**4,.30*Math.sin(t*2.5)-.30*t*t,0]; for (let i=2; i<30; i++) { const t=i/30, l=.23*Math.sin(Math.PI*(.12+.86*t)**.8), [x,y]=P(t); for (const s of [-1,1]) { const n=pos.length/3, c=[.10+.10*t,.30+.16*t,.055]; for (const [a,b,h] of [[0,0,0],[.030,.45,.016],[-.006,.5,.0],[.040,1,-.05]]) { pos.push(x+a+b*l*.38,y+h*l*4-.06*b*b*l,s*b*l); col.push(...c.map(q=>q*(.75+.45*b))); } s>0?idx.push(n,n+2,n+1,n+1,n+2,n+3):idx.push(n,n+1,n+2,n+1,n+3,n+2); } } return join([[surface(pos,col,idx),null,{ gloss:.45 }],[wire([0,.25,.5,.75,1].map(P),.007,5,16),'#7f9c46']]); };
/* Bemoste tak: kronkelend, met een bast van groeven en kussentjes mos bovenop. */
const LIMB=[[6.2,-1.30,-1.9],[4.4,-1.52,-1.25],[2.9,-1.78,-.86],[1.55,-1.86,-.64],[.35,-1.70,-.66],[-.35,-1.52,-.84]];
export const perch=x=>{ const c=new THREE.CatmullRomCurve3(LIMB.map(p=>V(...p))); let best=V(); for (let i=0; i<=80; i++) { const p=c.getPoint(i/80); if (Math.abs(p.x-x)<Math.abs(best.x-x)||!i) best=p; } return best; };
const limb=()=>{ const line=new THREE.CatmullRomCurve3(LIMB.map(p=>V(...p))), g=new THREE.TubeGeometry(line,70,1,16), P=g.attributes.position, uv=g.attributes.uv, N=g.attributes.normal, col=[], c=V(); for (let i=0; i<P.count; i++) { const k=uv.getX(i), r=.30*(1-.80*k)+.02, x=N.getX(i), y=N.getY(i), z=N.getZ(i); line.getPoint(k,c); const n=noise(c.x*3+x*2,y*2+5,z*2+9), b=noise(c.x*9+x*5,y*5+5,z*5+9), moss=smooth(-.15,.5,y+.7*(n-.5)), R=r*(.86+.3*n+.10*b)+moss*.05*(.4+b); P.setXYZ(i,c.x+x*R,c.y+y*R,c.z+z*R); C.set('#4a3526').lerp(MOSS,moss).multiplyScalar(.55+.75*b); col.push(C.r,C.g,C.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); g.computeVertexNormals(); const L=[[g]];
  for (let i=0; i<230; i++) { const k=.02+.95*rnd(i), r=.30*(1-.80*k)+.05, a=(rnd(i+7)-.5)*2.3; line.getPoint(k,c); const h=.07+.09*rnd(i+3); L.push([new THREE.ConeGeometry(.026+.02*rnd(i+4),h,4,1,true).translate(0,h*.4,0).rotateX(a+.3*(rnd(i+9)-.5)).translate(c.x,c.y+Math.cos(a)*r,c.z+Math.sin(a)*r),['#6f9a38','#88b244','#557f30'][i%3]]); } return join(L); }, MOSS=new THREE.Color('#5d8a34');
const stone=()=>{ const g=new THREE.IcosahedronGeometry(1,5), P=g.attributes.position, col=[]; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), n=noise(x*1.6+4,y*1.6+4,z*1.6+4), b=noise(x*6+4,y*6+4,z*6+4), k=.80+.40*n; P.setXYZ(i,x*k*(1+.05*b),y*k*.62*(1+.08*b),z*k*(1+.05*b)); C.set('#6a7a70').lerp(MOSS,smooth(-.15,.45,y+.9*(n-.5)+.3*(b-.5))).multiplyScalar(.7+.7*b); col.push(C.r,C.g,C.b); } g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.deleteAttribute('uv'); { const N=g.attributes.normal; g.computeVertexNormals(); for (let i=0; i<P.count; i++) { const v=V().fromBufferAttribute(P,i).normalize(); N.setXYZ(i,v.x*.8+N.getX(i)*.2,v.y*.8+N.getY(i)*.2,v.z*.8+N.getZ(i)*.2); } } return join([[g,null,{ gloss:.3 }]]); };

/* ---------- water ---------- : uGap is de afstand tussen twee kringen, uPhase loopt één verder bij elke hartslag */
function pool(root,u) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(60,44).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:{ ...u,uRip:{ value:ripples() } },vertexShader:'varying vec3 p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`varying vec3 p; uniform sampler2D uRip; uniform float uTime, uGap, uPhase, uWave, uBoil, uGlow; uniform vec3 uWho; ${FOREST}
      float width(){ return uGap<1.5?uGap:uGap/ceil(uGap/.62); } // breedte van één golf
      float ring(float r,float px){ float d=fract(uPhase-r/uGap)*uGap, W=width(), e=mix(exp(-d/(W*1.15)),1.,smoothstep(1.5,.62,uGap)); return (.5-.5*cos(d/W*6.28318))*1.7*e*smoothstep(uPhase*uGap,uPhase*uGap-W*.5,r)*smoothstep(.42,.15,px/W); }
      float high(vec2 q,float px){ float r=length(q); r+=(texture2D(uGrit,(q+uWho.xz)*.07).g-.5)*.22*smoothstep(.2,2.,r); return ring(r,px)*W1(r); }
      void main(){ vec2 q=p.xz-uWho.xz; float r=length(q), px=length(fwidth(p.xz)), e=max(.008,px*.7); vec2 g=(vec2(high(q+vec2(e,0.),px),high(q+vec2(0.,e),px))-high(q,px))/e; float amp=uWave*min(width(),.9)*.17; g*=amp*(.55+.9*texture2D(uGrit,p.xz*.045+uTime*.003).r);
        // Bij een razend hart staat het water in blokjes te trillen.
        vec2 z=p.xz*7.; float s=sin(uTime*31.); g+=uBoil*exp(-r*.13)*.75*vec2(cos(z.x+.6*sin(z.y*.7))*sin(z.y),sin(z.x)*cos(z.y+.5*sin(z.x*.6)))*(.75+.25*s);
        g+=(texture2D(uRip,p.xz*.05+uTime*.004).rg-.5)*.10+(texture2D(uRip,p.xz*.17-uTime*.006).rg-.5)*.05; vec3 N=normalize(vec3(-g.x,1.,-g.y)), v=normalize(p-cameraPosition), R=reflect(v,N); R.y=abs(R.y); float f=.10+.90*pow(1.-max(dot(-v,N),0.),3.2);
        vec3 deep=mix(hex(4.,24.,24.),hex(14.,54.,42.),texture2D(uGrit,p.xz*.04).r); vec3 c=mix(deep,forest(R,.35)*1.12,clamp(f*1.25,0.,1.)); c+=hex(255.,250.,214.)*smoothstep(.90,.995,dot(R,vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)})))*1.1; c+=hex(214.,240.,190.)*max(0.,dot(g,normalize(vec2(-.6,-.8))))*.62;
        // De vogel en zijn gloed in het water.
        vec3 t=cameraPosition+v*1.0; vec2 u2=(p.xz+R.xz*((uWho.y+${F(-POND)})/max(R.y,.12))-uWho.xz); float bird=exp(-dot(u2*vec2(.95,.55),u2*vec2(.95,.55))*1.1); c=mix(c,hex(24.,120.,86.),bird*.55); c+=hex(255.,60.,64.)*uGlow*bird*.34;
        c=mix(c,hex(12.,40.,30.),smoothstep(9.,17.,length(p.xz-vec2(0.,1.)))*.85); gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`.replace('float ring(','float W1(float r){ return smoothstep(.02,.35,r)*exp(-r*.27); }\n float ring(') })); m.position.set(0,POND,2); m.frustumCulled=false; root.add(m); return m;
}
// Dauwdruppel: een lensje dat het bos op zijn kop laat zien.
export const bead=u=>new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 n, p; void main(){ vec4 q=vec4(position,1.); vec3 m=normal;\n#ifdef USE_INSTANCING\n q=instanceMatrix*q; m=mat3(instanceMatrix)*m;\n#endif\n p=(modelMatrix*q).xyz; n=normalize(mat3(modelMatrix)*m); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
  fragmentShader:`varying vec3 n, p; ${FOREST} void main(){ vec3 N=normalize(n), v=normalize(p-cameraPosition); float f=pow(1.-max(dot(N,-v),0.),3.); vec3 T=refract(v,N,.70), c=forest(vec3(-T.x*1.6,-T.y*2.2+.1,T.z),.0)*1.35+hex(20.,60.,36.); c=mix(c,forest(reflect(v,N),0.)*1.7,f*.8); c+=vec3(1.,1.,.92)*smoothstep(.93,.985,dot(reflect(v,N),vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)})))*2.2; c+=hex(236.,250.,190.)*smoothstep(.55,1.,dot(N,-vec3(${F(SUN.x)},${F(SUN.y)},${F(SUN.z)})))*.55; gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
  }` });

let made; const make={ broad,frond,limb,stone }; export const pieces=Object.keys(make).map(k=>()=>{ (made??={})[k]??=make[k](); });
const O=new THREE.Object3D();
export function dewForest(root,u) {
  for (const f of pieces) f(); dome(root,`uniform float uTime; ${FOREST} vec3 heaven(vec3 d){ return forest(d,1.); }`,u); pool(root,u);
  const put=(geo,mat,list,cast)=>{ const m=new THREE.InstancedMesh(geo,mat,list.length); m.frustumCulled=false; m.castShadow=!!cast; m.receiveShadow=true; list.forEach(([x,y,z,ry,rz,rx,s,c],i)=>{ O.position.set(x,y,z); O.rotation.set(rx,ry,rz,'YZX'); O.scale.setScalar(s); O.updateMatrix(); m.setMatrixAt(i,O.matrix); m.setColorAt(i,C.set(c||'#fff')); }); root.add(m); return m; };
  const sway='{ float f=instanceMatrix[3].x*1.7+instanceMatrix[3].z; transformed.y+=position.x*position.x*(.018*sin(uTime*1.1+f)+uBoil*.05*sin(uTime*37.+f*3.)); }';
  // Grote bladeren als lijst eromheen; het midden blijft vrij.
  put(made.broad,wet(u,{ key:'groot',vert:sway,shine:.9 }),[[-6.6,-1.6,-2.6,.35,.55,.25,4.6,'#cfe6c0'],[-7.2,.9,-3.6,-.25,.42,-.2,5.0,'#b9d8b0'],[-6.4,3.8,-3.2,-.35,-.05,.1,4.4,'#d6ecc4'],[7.4,2.6,-4.2,3.35,.35,.25,5.2,'#a8cda6'],[7.9,-.4,-4.6,2.95,.45,-.2,4.8,'#9cc49c'],[5.4,5.4,-3.6,3.5,-.35,.2,4.8,'#bfdcb4'],[-5.6,-3.4,-1.0,.15,.40,-.3,3.6,'#e2f2cc'],[7.2,-3.0,-.8,2.75,.42,.2,3.8,'#c4deb6'],[-9.8,-2.4,-6,.2,.5,0,6,'#7fa886'],[10.6,-2.2,-7,3.0,.55,0,6.6,'#789f80'],[-1.2,6.6,-5,-.9,-.5,.2,4.6,'#a8cda6'],[-11,3.4,-7,-.1,.3,.2,6.4,'#7fa886']],true);
  const ferns=[]; for (let i=0; i<26; i++) { const side=i%2?1:-1, x=side*(2.0+7.5*rnd(i*3)), z=-6.2-2.6*rnd(i*5)-.0*x; ferns.push([x,POND+.2,z,rnd(i*7)*tau,.55+.5*rnd(i+2),.2*(rnd(i)-.5),2.6+1.8*rnd(i+4),['#8fb890','#a8cc9c','#7da884'][i%3]]); } for (let i=0; i<7; i++) ferns.push([5.0+.3*rnd(i),POND+.1,-2.4,i*.9+1.2,.75+.3*rnd(i),0,2.3+.6*rnd(i+3),'#d2ecb8']); put(made.frond,wet(u,{ key:'varen',vert:sway,shine:.5 }),ferns);
  put(made.stone,wet(u,{ key:'steen',through:0,options:{ side:0,roughness:.8 } }),[...Array.from({ length:19 },(_,i)=>[-13+i*1.45+.7*rnd(i),POND-.12,-6.6-1.9*rnd(i*3+1)-.3*(i%2),rnd(i*7)*tau,0,0,.75+.95*rnd(i*5+2),['#c2d6c4','#aec6b4','#d2e2c8'][i%3]]),[4.9,POND-.15,-2.7,2.2,0,0,.9,'#e0ecd8'],[6.0,POND-.2,-1.9,.8,0,0,.7,'#dbe8d2']],false);
  const branch=new THREE.Mesh(made.limb,wet(u,{ key:'tak',through:0,options:{ roughness:.9 } })); branch.castShadow=branch.receiveShadow=true; root.add(branch);
  // Zachte banen licht tussen de bladeren door.
  const rays=new THREE.Mesh(new THREE.PlaneGeometry(26,18),new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; uniform float uTime; uniform sampler2D uGrit; ${HEX} void main(){ vec2 a=vec2(q.x*.80+q.y*.60,q.y*.8-q.x*.6); float b=smoothstep(.50,.74,texture2D(uGrit,vec2((q.x*.86-(q.y-9.)*.52)*.062+.21,.37+uTime*.0012)).r); float k=b*smoothstep(-7.,6.,q.y)*smoothstep(13.,5.,abs(q.x+1.5)); gl_FragColor=vec4(hex(176.,232.,146.)*k*.24,1.);
    #include <colorspace_fragment>
  }` })); rays.position.set(0,1.5,-3.4); rays.renderOrder=3; root.add(rays);
}
