/* Een eigen lucht met bijpassend materiaal, voor beelden met een echte plek eromheen.
   glsl beschrijft het weer: vec3 day(vec3 d) is de kleur van de lucht in richting d, vec3 heaven(vec3 d) die lucht met wolken en verte,
   en vec3 haze(vec3 c, vec3 p) laat een kleur op plek p in de verte oplossen. */
import * as THREE from 'three';
import { HEX, dome, grit, shadows } from './optics.js';

const F=v=>v.toFixed(4);
export const vec=v=>`vec3(${F(v.x)},${F(v.y)},${F(v.z)})`;
export function openair(name, sun, glsl, extra={}) {
  const u={ uTime:{ value:0 },uGrit:{ value:grit() },...extra };
  const AIR=`uniform float uTime; uniform sampler2D uGrit; ${HEX} const vec3 SUN=${vec(sun)};\n${glsl}\n`;
  /* color: verf per punt, vert: beweging, head: eigen functies, glow: licht dat het ding zelf geeft. vW is de plek in de wereld, vL die in de vorm.
     normal: eigen berekening van de richting van het vlak. leafy: blad heeft geen achterkant. mirror: hoe sterk glanzende delen (aGloss) de lucht spiegelen. */
  function paint({ options={},color='',vert='',head='',vary='',glow='',normal='',key='',leafy=false,mirror=0,own={} }={}) {
    const gleam=typeof mirror==='string'?mirror:F(mirror);   // een naam: dan komt het getal uit own, en delen meer dingen dezelfde shader
    const m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.85,...options }); shadows(m); const old=m.onBeforeCompile;
    m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,u,own);
      s.vertexShader=`uniform float uTime; varying vec3 vW, vL; ${vary} ${mirror?'attribute float aGloss; varying float vGloss;':''}\n`+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\n${mirror?'vGloss=aGloss;':''} vL=position;\n${vert}`)
        .replace('#include <project_vertex>','#include <project_vertex>\n{ vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\n q=instanceMatrix*q;\n#endif\n vW=(modelMatrix*q).xyz; }');
      s.fragmentShader=`varying vec3 vW, vL; ${vary} ${mirror?'varying float vGloss;':''}\n${AIR}${head}\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>\n{ ${color} }`)
        .replace('#include <roughnessmap_fragment>',mirror?'float roughnessFactor=mix(roughness,.22,vGloss);':'#include <roughnessmap_fragment>')
        .replace('#include <normal_fragment_maps>',normal||(leafy?'normal=normalize(vNormal);':'#include <normal_fragment_maps>'))
        .replace('#include <opaque_fragment>',`${mirror?`{ vec3 e=normalize(vW-cameraPosition), n=inverseTransformDirection(normal,viewMatrix), r=reflect(e,n); float f=vGloss*(${gleam}+(1.-${gleam})*pow(1.-clamp(-dot(e,n),0.,1.),4.)); outgoingLight=mix(outgoingLight,r.y>0.?day(r):day(vec3(r.x,.02,r.z))*.34,f); }`:''}
          ${glow?`outgoingLight+=${glow};`:''}\n outgoingLight=haze(outgoingLight,vW);\n#include <opaque_fragment>`); };
    m.customProgramCacheKey=()=>['openair',name,key,mirror,leafy].join('|'); return m;
  }
  return { u,AIR,paint,sky:root=>dome(root,AIR,u) };
}
// Zachte randen voor vormen die in de shader worden uitgeknipt; het canvas zelf blijft dicht.
export const SOFT={ alphaToCoverage:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.ZeroFactor,blendSrcAlpha:THREE.OneFactor,blendDstAlpha:THREE.OneFactor };
const O=new THREE.Object3D(), C=new THREE.Color();
// Veel dezelfde dingen op vaste plekken: [x,y,z,draai,sx,sy,sz,kleur]
export function many(parent,geo,mat,spots,cast=true) {
  const m=new THREE.InstancedMesh(geo,mat,Math.max(1,spots.length)); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=true;
  spots.forEach(([x,y,z,a,sx=1,sy=sx,sz=sx,c],i)=>{ O.position.set(x,y,z); O.rotation.set(0,a,0); O.scale.set(sx,sy,sz); O.updateMatrix(); m.setMatrixAt(i,O.matrix); if (c) m.setColorAt(i,C.set(c)); });
  m.count=spots.length; parent.add(m); return m;
}
// Een grondvlak tot aan de horizon: fijn onder je voeten, grof in de verte.
export function plain(R,power=4,rings=64,sides=64) {
  const g=new THREE.RingGeometry(.05,R,sides,rings), P=g.attributes.position; for (let i=0; i<P.count; i++) { const x=P.getX(i), y=P.getY(i), r=Math.hypot(x,y), k=R*(r/R)**power/r; P.setXY(i,x*k,y*k); }
  g.rotateX(-Math.PI/2); g.deleteAttribute('uv'); return g;
}
// Een vorm uit losse driehoeken en vierkanten, elk met een eigen kleur. Hoeken tegen de klok in.
export function facets() {
  const pos=[], nor=[], rgb=[], a=new THREE.Vector3(), b=new THREE.Vector3(), c=new THREE.Vector3();
  const tri=(p,q,r,k)=>{ a.set(...p); b.set(...q).sub(a); c.set(...r).sub(a); b.cross(c).normalize(); C.set(k); for (const v of [p,q,r]) { pos.push(...v); nor.push(b.x,b.y,b.z); rgb.push(C.r,C.g,C.b); } };
  const quad=(p,q,r,s,k)=>{ tri(p,q,r,k); tri(p,r,s,k); };
  const box=(x0,x1,y0,y1,z0,z1,k,top=k)=>{ quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1],k); quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0],k); quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],k); quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0],k); quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0],top); };
  return { tri,quad,box,done() { const g=new THREE.BufferGeometry(); for (const [k,v] of [['position',pos],['normal',nor],['color',rgb]]) g.setAttribute(k,new THREE.Float32BufferAttribute(v,3)); g.setAttribute('aGloss',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3),1)); return g; } };
}
