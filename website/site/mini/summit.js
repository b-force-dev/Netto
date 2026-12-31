// Bergen van sneeuw en gelaagd gesteente, voor de beelden met een berg op de achtergrond. De top van de Everest zelf staat in rooftop.js.
import * as THREE from 'three';
import { noise } from '../clay.js';

export function massif(w,h,cols,rows,height,tint) {
  const g=new THREE.PlaneGeometry(w,h,cols,rows).rotateX(-Math.PI/2), p=g.attributes.position, clr=new Float32Array(p.count*3), c=new THREE.Color();
  for (let i=0;i<p.count;i++) p.setY(i,height(p.getX(i),p.getZ(i)));
  g.computeVertexNormals(); const n=g.attributes.normal;
  for (let i=0;i<p.count;i++) { c.set(tint(p.getX(i),p.getY(i),p.getZ(i),n.getY(i))); clr.set([c.r,c.g,c.b],i*3); }
  g.setAttribute('color',new THREE.BufferAttribute(clr,3)); return g;
}
export const peak=seed=>massif(8,5,70,46,(x,z)=>{ const a=Math.atan2(x,z), r=Math.hypot(x*.62,z)*(1+.2*Math.sin(a*4+seed)+.1*Math.sin(a*9+seed*2)); return 2.9*Math.max(0,1-r/2.4)**1.15+(noise(x*2+seed,1,z*2)-.5)*.35; },()=>'#ffffff');
/* Sneeuw op de vlakke stukken en gelaagd gesteente waar het steil is, per beeldpunt berekend zodat de randen scherp blijven. */
export function alpine(steep) {
  const m=new THREE.MeshStandardMaterial({ roughness:.8 });
  m.onBeforeCompile=sh=>{
    sh.vertexShader='varying vec3 vAt,vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position; vUp=normal;');
    sh.fragmentShader=`varying vec3 vAt,vUp;
      float hh(vec3 p){ return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453); }
      float hn(vec3 p){ vec3 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z); }
      float crag(vec3 p){ return .55*hn(p*vec3(2.5,1.2,2.5))+.27*hn(p*vec3(4.,7.,4.))+.18*hn(p*vec3(10.,17.,10.)); }
      float gBare;\n`+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float cr=crag(vAt); gBare=smoothstep(.0,.05,(1.-normalize(vUp).y)*.62+(cr-.5)*1.15-${steep}-.5*smoothstep(-.75,-.25,vAt.y));
        vec3 stone=mix(vec3(.075,.085,.15),vec3(.25,.21,.23),hn(vec3(vAt.x*.8,vAt.y*13.+cr*3.,vAt.z*.8))); diffuseColor.rgb*=mix(vec3(.84,.9,.98)*(.93+.12*hn(vAt*2.3)),stone,gBare);`)
      .replace('#include <normal_fragment_maps>',`float hgt=cr*mix(.1,.3,gBare)-gBare*.05; vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),ra=cross(py,normal),rb=cross(normal,px); float dt=dot(px,ra);
        normal=normalize(abs(dt)*normal-sign(dt)*(dFdx(hgt)*ra+dFdy(hgt)*rb));`);
  };
  m.customProgramCacheKey=()=>'alpen'+steep;
  return m;
}
