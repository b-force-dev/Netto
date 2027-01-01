// Een lange museumzaal met daglicht van boven: petrolblauw damast, kalkstenen pilasters en een spiegelende marmeren vloer. Er staat met opzet niets in waaraan je een maat kunt aflezen.
// Eén eenheid is een tiende van het beeld. De wand staat op z = 0, de vloer ligt op nul.
import * as THREE from 'three';
import { join } from '../clay.js';
import { HEX, shadows } from './optics.js';
import { photo } from './gallery.js';
import { OUT, daylit } from './masterpiece.js';

export const MIDDLE=4.75, CROWN=9.3;
const WALL=`uniform sampler2D uGrit; uniform float uTime, uZoom;
  vec3 damask(vec2 p){ vec2 q=vec2(p.x*.92,p.y*.70), c=floor(q+.5); float odd=mod(c.y,2.); q.x+=.5*mod(floor(q.y+.5),2.); vec2 f=fract(q+.5)-.5; float a=atan(f.x,f.y), r=length(f*vec2(1.25,1.)), leaf=.30+.075*cos(a*5.)+.030*cos(a*11.), k=smoothstep(.015,-.015,abs(r-leaf)-.030)+smoothstep(.015,-.015,r-.12-.045*cos(a*6.))+smoothstep(.012,-.012,abs(abs(f.x)+abs(f.y)*.92-.485)-.010)*.8; float thread=.5+.5*sin(p.y*420.)*smoothstep(.006,.001,fwidth(p.y)); float g=texture2D(uGrit,p*.05).r;
    vec3 c0=hex(24.,82.,96.)*(.86+.28*g)*(.94+.10*thread), c1=hex(44.,116.,126.); return mix(c0,c1,min(k,1.)*.62*smoothstep(4.,1.2,uZoom)); }
  float day(vec2 p){ float top=smoothstep(-1.,10.,p.y), beam=smoothstep(.62,.05,abs((p.x+2.2-(p.y-4.)*.55)/9.5)); return .50+.42*top+.46*beam*smoothstep(-2.,8.,p.y); }\n`;
const lit=(U,body,o={})=>{ const m=new THREE.MeshStandardMaterial({ roughness:.8,...o }); m.onBeforeCompile=s=>{ Object.assign(s.uniforms,U); s.vertexShader='varying vec3 vP, vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position; vW=(modelMatrix*vec4(position,1.)).xyz;'); s.fragmentShader=`varying vec3 vP, vW; ${HEX} ${WALL} uniform sampler2D uPhoto; uniform vec4 uPic;\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nvec3 more=vec3(0.);\n'+body).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=more;'); }; m.customProgramCacheKey=()=>'zaal'+body.length; shadows(m); return m; };

export function longhall(U) {
  U.uPhoto={ value:photo }; U.uPic={ value:new THREE.Vector4(0,MIDDLE,1,1) };
  const all=new THREE.Group(), add=(g,m,cast=false)=>{ const o=new THREE.Mesh(g,m); o.castShadow=cast; o.receiveShadow=true; all.add(o); return o; };
  add(new THREE.PlaneGeometry(90,CROWN).translate(0,CROWN/2,0),lit(U,`{ vec2 p=vP.xy; vec3 c=damask(p); vec2 b=abs(vec2(p.x,p.y-5.15))-vec2(4.95,3.45); float e=max(b.x,b.y), l=smoothstep(.055,.035,abs(e))+.6*smoothstep(.022,.010,abs(e+.16)); c=mix(c,hex(226.,178.,98.),min(1.,l)*step(abs(p.x),5.4)); diffuseColor.rgb=c; more+=c*day(p)*.62; }`));
  // Plint, lambrisering, pilasters en kroonlijst van kalksteen, met verguld aan de koppen.
  const S='#d9d2c2', D='#c3baa8', G='#e0aa4e', L=[], box=(c,x,y,z,w,h,d,g=0)=>L.push([new THREE.BoxGeometry(w,h,d).translate(x,y,z),c,{ gloss:g }]);
  box(D,0,.16,.16,90,.32,.32); box(S,0,.72,.08,90,.84,.16); box(S,0,1.18,.14,90,.12,.28); box(G,0,1.27,.09,90,.045,.18,.9); for (let i=-14; i<=14; i++) box(D,i*2.6,.72,.17,2.2,.50,.03);
  for (const x of [-19.8,-13,-6.2,6.2,13,19.8]) { box(S,x,.72,.24,1.24,1.44,.48); box(S,x,1.50,.22,1.12,.14,.44); box(S,x,5.0,.14,.92,7.0,.28); for (let i=-2; i<=2; i++) L.push([new THREE.CylinderGeometry(.062,.062,6.5,8,1,false,-Math.PI/2,Math.PI).translate(x+i*.17,5.0,.28),'#e6e0d2']); box(G,x,8.36,.19,1.02,.07,.40,.9); for (const s of [-1,0,1]) L.push([new THREE.SphereGeometry(.17,12,8).scale(1,1.25,.7).translate(x+s*.33,8.62,.34),G,{ gloss:.9 }]); for (const s of [-1,1]) L.push([new THREE.TorusGeometry(.12,.05,8,16).translate(x+s*.44,8.86,.40),G,{ gloss:.9 }]); box(S,x,9.02,.25,1.26,.14,.52); }
  box(S,0,CROWN+.10,.20,90,.36,.42); box(D,0,CROWN+.36,.28,90,.16,.60); for (let i=-60; i<=60; i++) box(S,i*.38,CROWN+.52,.36,.20,.17,.66); box(S,0,CROWN+.72,.48,90,.20,.98); box(G,0,CROWN+.85,.50,90,.05,1.02,.9);
  add(join(L),daylit(U),true);
  // Het gewelf loopt naar een lang glazen dak.
  const cove=new THREE.PlaneGeometry(90,1,1,18), cp=cove.attributes.position; for (let i=0; i<cp.count; i++) { const a=(cp.getY(i)+.5)*Math.PI/2; cp.setXYZ(i,cp.getX(i),CROWN+.9+3.4*Math.sin(a),.6+3.4*(1-Math.cos(a))); } cove.computeVertexNormals();
  add(cove,lit(U,'{ float rib=smoothstep(.10,.07,abs(fract(vP.x/3.45)-.5)); diffuseColor.rgb=hex(206.,204.,196.)*(1.-.10*rib); more+=hex(196.,208.,212.)*(.16+.30*smoothstep(9.6,13.6,vP.y)); }',{ side:THREE.DoubleSide }));
  add(new THREE.PlaneGeometry(90,110).rotateX(Math.PI/2).translate(0,CROWN+4.3,59),new THREE.ShaderMaterial({ side:THREE.DoubleSide,vertexShader:'varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',fragmentShader:`varying vec3 p; ${HEX} void main(){ vec2 q=abs(fract(vec2(p.x/1.5,p.z/2.1))-.5); float r=smoothstep(.455,.44,max(q.x,q.y+.01)); gl_FragColor=vec4(mix(hex(150.,158.,160.),hex(236.,246.,250.)*1.15,r),1.);
    #include <colorspace_fragment>
  }` }));
  // Marmer in ruiten, met de wand en het schilderij erin gespiegeld.
  add(new THREE.PlaneGeometry(90,120).rotateX(-Math.PI/2).translate(0,0,60),lit(U,`{ vec2 p=vP.xz, q=vec2(p.x+p.y,p.x-p.y)/2.6, f=abs(fract(q)-.5), id=floor(q); float w=fwidth(q.x)+.004, joint=smoothstep(.5-w,.5-w*2.,max(f.x,f.y)), odd=mod(id.x+id.y,2.), v=texture2D(uGrit,p*.06+id*.37).r, n=texture2D(uGrit,p*.17+id*.21).g, vein=smoothstep(.035,.0,abs(v+.35*n-.68)); vec3 c=mix(hex(214.,208.,196.),hex(116.,138.,142.),odd)*(.86+.24*n); c=mix(c,mix(hex(150.,134.,120.),hex(196.,206.,204.),odd),vein*.5); c*=mix(.72,1.,joint); diffuseColor.rgb=c*.8; more+=c*.16;
    vec3 E=normalize(vW-cameraPosition), r=vec3(E.x,-E.y,E.z); float t=(-vP.z)/min(-.03,r.z), y=r.y*t, x=vP.x+r.x*t, F=.05+.95*pow(1.-clamp(-E.y,0.,1.),4.); vec2 h=vec2(x,y); vec3 R=damask(h)*day(h)*1.35; R=mix(R,hex(214.,208.,194.)*.75,step(y,1.3)); for (int i=0;i<2;i++){ float X=i==0?6.2:13.; R=mix(R,hex(214.,208.,194.)*.8,smoothstep(.55,.47,abs(abs(x)-X))); } R=mix(R,hex(226.,232.,232.)*.95,smoothstep(${CROWN.toFixed(1)},${(CROWN+1.2).toFixed(1)},y));
    vec2 k=(h-uPic.xy)/uPic.zw, a=abs(k)/(vec2(1.)+vec2(${(OUT*2).toFixed(3)},${(OUT*2/ (77/53)).toFixed(3)})); if (max(a.x,a.y)<1.) R=hex(196.,142.,62.); if (max(abs(k.x),abs(k.y))<1.) R=texture2D(uPhoto,k*.5+.5).rgb; more+=R*F*.95*joint*smoothstep(24.,8.,vP.z); }`,{ roughness:.4 }));
  // Zachte banen daglicht.
  const beams=new THREE.Mesh(new THREE.PlaneGeometry(26,15).translate(0,7.6,0),new THREE.ShaderMaterial({ uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 p; void main(){ p=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 p; uniform float uTime; uniform sampler2D uGrit; ${HEX} void main(){ float x=p.x-(p.y-7.)*.55, a=texture2D(uGrit,vec2(x*.045+uTime*.0012,.3)).r*.6+texture2D(uGrit,vec2(x*.12-uTime*.002,.7)).g*.4; a=smoothstep(.46,.72,a)*smoothstep(.2,7.,p.y)*smoothstep(12.5,7.,abs(p.x)); gl_FragColor=vec4(hex(206.,232.,240.)*a*.10,1.);
    #include <colorspace_fragment>
  }` })); beams.position.z=1.6; beams.renderOrder=6; all.add(beams);
  return { all,beams };
}
