// Vacht: dezelfde vorm in een paar doorschijnende lagen, met een haartje per beeldpunt. Zo is de rand echt pluizig.
import * as THREE from 'three';
import { matte } from '../studio.js';

const HASH=`float fh(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
  float fn(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(mix(fh(i),fh(i+vec3(1,0,0)),f.x),mix(fh(i+vec3(0,1,0)),fh(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(fh(i+vec3(0,0,1)),fh(i+vec3(1,0,1)),f.x),mix(fh(i+vec3(0,1,1)),fh(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
let count=0;
/* fluff: haarlengte. grain: hoe fijn, per as. comb: de kant waar het haar heen ligt. bare: glsl, 0 = kaal.
   tint: glsl die diffuseColor.rgb aanpast; vFur is de plek op de vorm, vLayer de laag (0..1). */
export function pelt({ fluff=.08, grain=[74,74,17], comb=[0,-.55,-.75], bare='1.', tint='', layers=8, uniforms={}, head='' }={}) {
  const m=matte({roughness:.9}), base=m.onBeforeCompile, key='pels'+count++, v=l=>`vec3(${l.map(x=>x.toFixed(3)).join()})`;
  m.onBeforeCompile=sh=>{
    base(sh); Object.assign(sh.uniforms,uniforms);
    sh.vertexShader='varying vec3 vFur; varying float vLayer;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vLayer=float(gl_InstanceID)/${layers.toFixed(1)}; vFur=position;
      transformed+=normalize(objectNormal+${v(comb)}*vLayer)*vLayer*${fluff.toFixed(3)}*(1.-vGloss)*(${bare});`);
    sh.fragmentShader='varying vec3 vFur; varying float vLayer;\n'+head+HASH+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec3 q=vFur-${v(comb)}*vLayer*${(fluff*.7).toFixed(3)};
      float strand=fn(q*${v(grain)}+200.), tuft=fn(q*${v(grain.map(x=>x*.24))}+90.);
      if (vLayer>.01&&strand*.62+tuft*.38<.26+vLayer*.5) discard;
      ${tint}
      diffuseColor.rgb*=(.74+.5*strand)*(.76+.4*vLayer)*(.9+.2*tuft);`);
  };
  m.customProgramCacheKey=()=>key; m.userData.layers=layers;
  return m;
}
export function coat(parent,geo,material) {
  const n=material.userData.layers, m=new THREE.InstancedMesh(geo,material,n), one=new THREE.Matrix4();
  for (let i=0; i<n; i++) m.setMatrixAt(i,one);
  m.frustumCulled=false; parent.add(m);
  return m;
}
