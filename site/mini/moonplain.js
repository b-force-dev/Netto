/* Maanlandschap: een bolle vlakte met kraters en fijn stof, schoenafdrukken, en de maan als bol. Eén eenheid is een meter. */
import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { HEX, shadows } from './optics.js';
import { STARS, GRAIN } from './planetball.js';
import { noise } from '../clay.js';

export const SUN=V(-.66,.40,.50).normalize(), CURVE=420;
export const SKY=`uniform sampler2D uGrit; uniform float uTime; ${HEX} ${STARS}
  vec3 heaven(vec3 d){ vec3 c=stars(d)*.95; return c*mix(.55,1.,smoothstep(-.1,.5,d.y)); }\n`;
// Kraters: [x, z, straal, diepte]. Vlak bij het midden alleen kleintjes, zodat iedereen goed staat.
const PITS=Array.from({ length:230 },(_,i)=>{ const r=i<26?2.6+5*rnd(i*3.1):6+230*rnd(i*3.1)**1.5, a=rnd(i*7.3)*6.283, s=i<26?.16+.34*rnd(i*5.7):(.5+.035*r)*(.35+2.1*rnd(i*5.7)**2.4); return [Math.cos(a)*r,Math.sin(a)*r,s,s*(i<26?.16:.20)]; });
const near=new Map(); for (const p of PITS) { const R=p[2]*2; for (let i=Math.floor((p[0]-R)/8); i<=Math.floor((p[0]+R)/8); i++) for (let j=Math.floor((p[1]-R)/8); j<=Math.floor((p[1]+R)/8); j++) { const k=i*4096+j; near.has(k)?near.get(k).push(p):near.set(k,[p]); } }
export function land(x,z) {
  const d=Math.hypot(x,z), far=smooth(7,60,d); let h=-(x*x+z*z)/(2*CURVE)+(.10+1.5*far)*(noise(x*.055+9,1,z*.055+4)-.5)+.10*(noise(x*.33+2,5,z*.33)-.5);
  for (const [a,b,r,e] of near.get(Math.floor(x/8)*4096+Math.floor(z/8))||[]) { const q=Math.hypot(x-a,z-b)/r; if (q<2) h+=q<1?-e*(1-q*q)+.34*e*q**6:.34*e*Math.exp(-(((q-1)/.34)**2)); }
  return h;
}
export function dust(parent,u) {
  const A=160, B=112, pos=[], nor=[], idx=[], n=V(); for (let i=0; i<=B; i++) for (let j=0; j<=A; j++) { const r=.02+300*(i/B)**2.5, a=j/A*Math.PI*2, x=Math.cos(a)*r, z=Math.sin(a)*r, e=.05+r*.012, h=land(x,z); pos.push(x,h,z); n.set(land(x-e,z)-land(x+e,z),2*e,land(x,z-e)-land(x,z+e)).normalize(); nor.push(n.x,n.y,n.z); if (i<B&&j<A) { const p=i*(A+1)+j, q=p+A+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx);
  const m=new THREE.MeshStandardMaterial({ roughness:1 }); shadows(m); const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader=`varying vec3 vP; uniform sampler2D uGrit; uniform float uTrod; ${HEX}
      // Kleine kraters, elk in zijn eigen vakje.
      vec3 pock(vec2 q,float s,float most){ q=q*s; vec2 i=floor(q); vec3 h=fract(sin(vec3(dot(i,vec2(127.1,311.7)),dot(i,vec2(269.5,183.3)),dot(i,vec2(113.5,271.9))))*43758.5453); float r=(.10+.34*h.z*h.z)*step(h.x*h.y,most); vec2 d=fract(q)-mix(vec2(.47),vec2(.53),h.xy)-(h.xy-.5)*(1.-2.2*.34); float l=length(d)/max(r,1e-4); return vec3(d/max(length(d),1e-4)*(smoothstep(1.3,1.,l)*smoothstep(.35,.95,l)-.5*smoothstep(1.,1.25,l)*smoothstep(1.7,1.25,l)),1.-smoothstep(.7,1.05,l)); }
`+s.fragmentShader.replace('#include <color_fragment>',`float away=length(vP-cameraPosition), fine=smoothstep(26.,4.,away), mid=smoothstep(110.,16.,away); vec4 a=texture2D(uGrit,vP.xz*.021), b=texture2D(uGrit,vP.xz*.19), c=texture2D(uGrit,vP.xz*1.25);
        vec3 tone=mix(hex(138.,136.,148.),hex(206.,203.,210.),clamp(a.r*.75+b.g*.45-.12,0.,1.)); tone*=.90+.22*(c.a-.5)*fine+.16*(b.r-.5)*mid; float trod=smoothstep(uTrod+1.5,uTrod*.55,length(vP.xz)); tone*=1.-.16*trod*smoothstep(.40,.62,b.r*.5+c.g*.5); vec3 k1=pock(vP.xz+b.r*.25,.55,.16)*mid, k2=pock(vP.xz+7.+c.r*.06,2.1,.12)*fine, k3=pock(vP.xz*mat2(.8,.6,-.6,.8),.13,.20)*smoothstep(160.,40.,away); tone*=1.-.13*k1.z-.12*k2.z-.10*k3.z; diffuseColor.rgb=tone;`)
      .replace('#include <normal_fragment_maps>',`{ vec2 q=vP.xz; float e=.012; float h0=texture2D(uGrit,q*.62).r*.55+texture2D(uGrit,q*2.3).g*.20, hx=texture2D(uGrit,(q+vec2(e,0.))*.62).r*.55+texture2D(uGrit,(q+vec2(e,0.))*2.3).g*.20, hz=texture2D(uGrit,(q+vec2(0.,e))*.62).r*.55+texture2D(uGrit,(q+vec2(0.,e))*2.3).g*.20; vec3 w=vec3(h0-hx,0.,h0-hz)/e*.075*fine+vec3(k1.x+k3.x*.8+k2.x*.7,0.,k1.y+k3.y*.8+k2.y*.7)*.55; normal=normalize(normal+(viewMatrix*vec4(w,0.)).xyz); }`); };
  m.customProgramCacheKey=()=>'maanstof'; const mesh=new THREE.Mesh(g,m); mesh.receiveShadow=true; mesh.frustumCulled=false; parent.add(mesh);
  // Losse stenen.
  const rock=new THREE.IcosahedronGeometry(1,1), P=rock.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), z=P.getZ(i), k=.72+.55*noise(x*1.4+5,y*1.4,z*1.4); P.setXYZ(i,x*k,y*k*.72,z*k); } rock.computeVertexNormals();
  const N=120, rocks=new THREE.InstancedMesh(rock,new THREE.MeshStandardMaterial({ color:'#b4b1bd',roughness:1,flatShading:true }),N), o=new THREE.Object3D(); for (let i=0; i<N; i++) { const r=3.4+75*rnd(i*3.7)**1.7, a=rnd(i*9.1)*6.283, s=.035+.15*rnd(i*5.3)**3*(1+r*.05); o.position.set(Math.cos(a)*r,0,Math.sin(a)*r); o.position.y=land(o.position.x,o.position.z)+s*.3; o.rotation.set(i,i*1.7,0); o.scale.setScalar(s); o.updateMatrix(); rocks.setMatrixAt(i,o.matrix); } rocks.castShadow=rocks.receiveShadow=true; rocks.frustumCulled=false; parent.add(rocks);
  return mesh;
}
// Schoenafdrukken: een spoortje naar elke astronaut toe.
export function footprints(parent,most,spot) {
  const c=document.createElement('canvas'); c.width=64; c.height=128; const x=c.getContext('2d'); const sole=(dx,dy,k)=>{ x.fillStyle=k; x.beginPath(); x.ellipse(32+dx,38+dy,22,32,0,0,7); x.ellipse(32+dx,92+dy,17,24,0,0,7); x.fill(); x.fillRect(16+dx,50+dy,32,44); }; x.filter='blur(2px)'; sole(-3,-3,'rgba(245,243,248,.55)'); sole(0,0,'rgba(52,50,66,.80)'); x.filter='none'; for (let i=0; i<11; i++) { x.fillStyle='rgba(150,147,162,.85)'; x.fillRect(15,13+i*9.6,34,4); }
  const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8; const each=9, m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.21,.36).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({ map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1 }),most*each), o=new THREE.Object3D(), p=V(); m.frustumCulled=false; m.receiveShadow=true;
  for (let i=0; i<most; i++) { spot(i,p); const a=i?rnd(i*4.9)*6.283:2.3; for (let k=0; k<each; k++) { const r=.05+k*.34, b=a+.05*k, s=k%2?.11:-.11, X=p.x+Math.cos(b)*r-Math.sin(b)*s, Z=p.z+Math.sin(b)*r+Math.cos(b)*s; o.position.set(X,land(X,Z)+.012,Z); o.rotation.set(0,Math.atan2(-Math.cos(b),-Math.sin(b)),0); o.updateMatrix(); m.setMatrixAt(i*each+k,o.matrix); } }
  m.count=0; m.each=each; parent.add(m); return m;
}
// De maan als bol, met vlekken en kraters.
export function moonGlobe(parent,u) {
  const m=new THREE.Mesh(new THREE.SphereGeometry(1,72,48),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 vP, vN; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 vP, vN; uniform sampler2D uGrit; ${HEX} ${GRAIN}
      float pit(vec3 p,float s,out vec3 away){ vec3 q=p*s, i=floor(q); float best=0.; away=vec3(0.); for (int a=-1; a<=1; a++) for (int b=-1; b<=1; b++) for (int c=-1; c<=1; c++) { vec3 g=i+vec3(a,b,c), h=fract(sin(vec3(dot(g,vec3(127.1,311.7,74.7)),dot(g,vec3(269.5,183.3,246.1)),dot(g,vec3(113.5,271.9,124.6))))*43758.5453), e=normalize(g+h)*s-q; float r=.16+.30*h.x*h.x, d=length(e)/r; if (d<1.25&&h.y>.35) { float k=smoothstep(1.25,1.,d)*smoothstep(.45,.95,d); away+=e/r*k; best=max(best,1.-smoothstep(.75,1.,d)); } } return best; }
      void main(){ vec3 p=normalize(vP), n=normalize(vN), w1, w2; vec3 g=grain(p,.32), k=grain(p,1.6); float f1=pit(p,3.2,w1), f2=pit(p,9.,w2); vec3 c=mix(hex(112.,110.,126.),hex(210.,207.,214.),smoothstep(.36,.60,g.r*.8+k.g*.2)); c*=.86+.3*(k.r-.5)-.14*f1-.10*f2; vec3 b=normalize(n-(w1*.42+w2*.16)); float l=dot(b,normalize(vec3(-.58,.46,.67))); gl_FragColor=vec4(c*(smoothstep(-.05,1.,l)*1.25+.035),1.);
      #include <colorspace_fragment>
      }` })); parent.add(m); return m;
}
