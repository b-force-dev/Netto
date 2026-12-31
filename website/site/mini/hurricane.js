// Een orkaan van bovenaf, met een helder oog. Hoe harder je gokt, hoe sneller hij draait, hoe strakker de armen en hoe kleiner het oog.
import * as THREE from 'three';
import { glide } from './flow.js';

const R=8, SIZE=3.75;
const COMMON=`
  uniform float uSpin,uForce; varying vec2 vP;
  float hh(vec3 p){ p=fract(p*.3183099+vec3(.1,.2,.3)); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
  float hn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
  float eye(){ return mix(.5,.2,uForce); }
  // Hoeveel wolk er op een plek hangt. De ruis is uitgerekt langs de spiraal, zodat er slierten ontstaan.
  float storm(vec2 p){
    float r=length(p), lr=log(r+.06), s=atan(-p.y,p.x)+mix(1.15,2.9,uForce)*lr-uSpin; vec2 c=vec2(cos(s),sin(s));
    float n=.5*hn(vec3(c*2.2,lr*1.9+4.))+.28*hn(vec3(c*5.5,lr*3.8))+.15*hn(vec3(c*12.,lr*8.))+.07*hn(vec3(c*26.,lr*15.));
    float arm=.5+.5*sin(s*2.+n*2.6), reach=mix(2.6,3.55,uForce), core=1.-smoothstep(mix(.7,1.15,uForce),mix(1.7,2.25,uForce),r);
    float d=max(core*(.62+.5*n),smoothstep(.62-.22*uForce,1.02,arm*.52+n*.78)*(1.-smoothstep(reach*.62,reach,r+.5*n-.25)));
    float e=eye(); return d*smoothstep(e*.72,e*1.3,r+(n-.5)*.08);
  }`;
const vert=(lift)=>`uniform float uForce; varying vec2 vP; varying vec3 vN,vE; void main(){ vP=position.xz; float r=length(vP); vec3 q=position; q.y=sqrt(max(0.,${R*R}.-r*r))-${R}.${lift?'+.03+mix(.2,.42,uForce)*exp(-r*r*.42)*smoothstep(0.,mix(.62,.3,uForce),r)':''}; vN=normalize(vec3(q.x,q.y+${R}.,q.z)); vec4 w=modelMatrix*vec4(q,1.); vE=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const SEA=`varying vec3 vN,vE; ${COMMON}
  void main(){
    float r=length(vP); vec3 sunny=normalize(vec3(-.5,.75,.3)), e=normalize(vE);
    float land=hn(vec3(vP*.55+vec2(3.2,8.1),1.))*.6+hn(vec3(vP*1.5+4.,2.))*.27+hn(vec3(vP*4.,3.))*.09+hn(vec3(vP*11.,8.))*.05+.34*smoothstep(1.4,4.6,vP.x*.75-vP.y*.75)-.2*smoothstep(3.4,1.6,r)-.09;
    vec3 sea=mix(vec3(.004,.07,.17),vec3(.01,.2,.3),hn(vec3(vP*.8,5.))); sea=mix(sea,vec3(.03,.46,.48),smoothstep(.5,.62,land)*.8);
    float wave=hn(vec3(vP*13.,7.)); sea+=vec3(.5,.7,.75)*pow(max(0.,dot(reflect(-sunny,normalize(vN+vec3(wave-.5,0.,wave-.5)*.02)),e)),18.)*.3;
    vec3 soil=mix(vec3(.1,.27,.07),vec3(.42,.35,.16),smoothstep(.3,.72,.5*hn(vec3(vP*1.7,9.))+.3*hn(vec3(vP*4.6,4.))+.2*hn(vec3(vP*11.,6.)))); sea=mix(sea,soil,smoothstep(.615,.63,land));
    sea*=1.-.62*storm(vP+vec2(-.13,-.1)); // schaduw van de wolken
    float rim=pow(1.-max(0.,dot(vN,e)),3.2); sea=mix(sea,vec3(.25,.75,.95),rim*.85);
    gl_FragColor=vec4(sea,1.-smoothstep(3.7,6.4,r));
    #include <colorspace_fragment>
  }`;
const CLOUD=`varying vec3 vN,vE; ${COMMON}
  void main(){
    float r=length(vP), h=.035, d=storm(vP); if(d<.012) discard;
    float dx=storm(vP+vec2(h,0.))-d, dz=storm(vP+vec2(0.,h))-d; vec3 n=normalize(vec3(-dx*8.5+vP.x*.2,1.,-dz*8.5+vP.y*.2));
    float lit=clamp(.5+.62*dot(n,normalize(vec3(-.7,.5,.25))),0.,1.); vec3 c=mix(vec3(.2,.34,.56),vec3(1.,.985,.95),smoothstep(.2,1.,lit)); c*=mix(.74,1.02,smoothstep(.2,.95,d));
    float e=eye(), wall=smoothstep(e*1.9,e*.9,r); c=mix(c,c*vec3(.5,.62,.8),wall*smoothstep(-.4,.9,dot(normalize(vP),vec2(-.8,.5)))); // binnenwand van het oog in de schaduw
    gl_FragColor=vec4(c,smoothstep(.012,.5,d)*.98);
    #include <colorspace_fragment>
  }`;
export function hurricane(root) {
  const uniforms={ uSpin:{ value:0 },uForce:{ value:.18 } }, disc=(size,rings)=>new THREE.RingGeometry(.001,size,112,rings).rotateX(-Math.PI/2);
  const globe=new THREE.Group(); root.add(globe); globe.position.y=.35;
  const add=(geo,fragmentShader,lift,order)=>{ const m=new THREE.Mesh(geo,new THREE.ShaderMaterial({ uniforms,vertexShader:vert(lift),fragmentShader,transparent:true,depthWrite:false })); m.frustumCulled=false; m.renderOrder=order; globe.add(m); };
  add(disc(6.4,40),SEA,false,1); add(disc(SIZE,54),CLOUD,true,2);
  let want=.18, now=.18, first=true;
  return {
    height:7.2,width:7.1,dir:[0,8.6,5.6],look:[0,0,0],halo:'#8fe8ff',
    set(n) { want=n?n/(n+260):.18; },
    update(t,dt) {
      now+=(want-now)*(first?1:glide(dt,2.6)); first=false; uniforms.uForce.value=now;
      uniforms.uSpin.value=(uniforms.uSpin.value+dt*(.05+2.1*now**1.5))%(Math.PI*2);
      globe.rotation.z=.02*Math.sin(t*.3);
    },
  };
}
