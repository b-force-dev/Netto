// Vacht: dezelfde huid een paar keer over elkaar, elke laag iets verder naar buiten en met minder haren.
import * as THREE from 'three';

const NOISE=`float hh(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  float hair(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;

/* long = haarlengte, fine = hoe dun, comb = kamrichting. aFur per punt (0..1) maakt een haar korter.
   body: extra code die `transformed` en `objectNormal` maakt (voor een staart die uit een som komt); skin: extra kleur. */
export function furred(parent, geo, { long=.07, fine=52, comb=[0,-1,-.25], layers=12, uniforms={}, head='', normal='', body='', skin='', fragHead='', key='', root=.52 }) {
  const g=new THREE.InstancedBufferGeometry(); g.index=geo.index; for (const k in geo.attributes) g.setAttribute(k,geo.attributes[k]);
  if (!g.attributes.aFur) g.setAttribute('aFur',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count).fill(1),1));
  g.setAttribute('shell',new THREE.InstancedBufferAttribute(Float32Array.from({length:layers},(_,i)=>i/(layers-1)),1)); g.instanceCount=layers;
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92});
  const comby={value:new THREE.Vector3(...comb)};
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,uniforms,{comby});
    sh.vertexShader='attribute float shell,aFur;uniform vec3 comby;varying float vH,vF;varying vec3 vAt;\n'+head+'\n'+sh.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+normal)
      .replace('#include <begin_vertex>',`#include <begin_vertex>\nvH=shell;vF=aFur;vAt=position;\n${body}
        { vec3 lie=comby-objectNormal*dot(comby,objectNormal); transformed+=(objectNormal*shell+lie*shell*shell*.85)*aFur*${long.toFixed(4)}; }`);
    sh.fragmentShader='varying float vH,vF;varying vec3 vAt;\n'+NOISE+'\n'+fragHead+'\n'+sh.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        float strand=hair(vAt*${fine.toFixed(1)})*.72+hair(vAt*${(fine*2.1).toFixed(1)}+7.)*.28;
        if(vH>0.&&strand<mix(.2,.78,vH))discard;
        ${skin}
        diffuseColor.rgb*=mix(1.,mix(${root.toFixed(2)},1.14,vH),clamp(vF*1.6,0.,1.))*(.84+.32*strand);`);
  };
  m.customProgramCacheKey=()=>'coat'+[long,fine,layers,key,root].join();
  const mesh=new THREE.Mesh(g,m); mesh.frustumCulled=false; parent.add(mesh); return mesh;
}
// Per punt: kleur en haarlengte bijwerken met fn(x,y,z,[r,g,b]) -> haarlengte.
export function brush(geo, fn) {
  const P=geo.attributes.position, C=geo.attributes.color, fur=new Float32Array(P.count), c=[0,0,0];
  for (let i=0; i<P.count; i++) { c[0]=C.getX(i); c[1]=C.getY(i); c[2]=C.getZ(i); fur[i]=fn(P.getX(i),P.getY(i),P.getZ(i),c); C.setXYZ(i,...c); }
  geo.setAttribute('aFur',new THREE.BufferAttribute(fur,1));
  return geo;
}
