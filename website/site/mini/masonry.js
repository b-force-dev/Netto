// Steen, goud en losse blokken voor kamers van metselwerk. Elk blok is een echt blok, dus een muur kan ook afbrokkelen.
import * as THREE from 'three';
import { HEX, grit, shadows } from './optics.js';

// Eén blok van 1 bij 1 bij 1 met schuine randen: 24 punten, 44 driehoeken.
export function block(b=.05) {
  const pos=[], nor=[], idx=[], at={}, h=.5, q=h-b;
  for (let k=0; k<3; k++) for (const s of [-1,1]) for (const u of [-1,1]) for (const v of [-1,1]) { const p=[0,0,0], n=[0,0,0]; p[k]=s*h; n[k]=s; p[(k+1)%3]=u*q; p[(k+2)%3]=v*q; const w=[0,0,0]; w[k]=s; w[(k+1)%3]=u; w[(k+2)%3]=v; at[k+':'+w]=pos.length/3; pos.push(...p); nor.push(...n); }
  const P=i=>new THREE.Vector3(pos[i*3],pos[i*3+1],pos[i*3+2]), tri=(a,c,d)=>{ const A=P(a), n=P(c).sub(A).cross(P(d).sub(A)); n.dot(A.add(P(c)).add(P(d)))>0?idx.push(a,c,d):idx.push(a,d,c); }, quad=(a,c,d,e)=>{ tri(a,c,d); tri(a,d,e); };
  for (let k=0; k<3; k++) for (const s of [-1,1]) { const f=(u,v)=>{ const w=[0,0,0]; w[k]=s; w[(k+1)%3]=u; w[(k+2)%3]=v; return at[k+':'+w]; }; quad(f(-1,-1),f(1,-1),f(1,1),f(-1,1)); }
  for (let k=0; k<3; k++) for (const s of [-1,1]) for (const t of [-1,1]) { const a=(k+1)%3, c=(k+2)%3, f=(face,e)=>{ const w=[0,0,0]; w[k]=e; w[a]=s; w[c]=t; return at[face+':'+w]; }; quad(f(a,-1),f(a,1),f(c,1),f(c,-1)); }
  for (const x of [-1,1]) for (const y of [-1,1]) for (const z of [-1,1]) tri(...[0,1,2].map(k=>at[k+':'+[x,y,z]]));
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx); return g;
}

/* Materiaal met korrel en reliëf op echte maat. In glsl: vW = plek in de wereld, vN = richting, a en b = ruis (rgba), diffuseColor.
   bump: diepte van het reliëf. gloss: gebruik de glans per punt van join(). air: kleur die in de verte overneemt, vec3 air(vec3 kleur, vec3 plek). */
export function stone(options={},{ glsl='',light='',head='',uniforms={},scale=.35,bump=.02,gloss=false,key='' }={}) {
  const m=new THREE.MeshStandardMaterial({ roughness:.88,...options }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); Object.assign(s.uniforms,{ uGrit:{ value:grit() } },uniforms);
    s.vertexShader=`varying vec3 vW, vN; ${gloss?'attribute float aGloss; varying float vGloss;':''}\n`+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>\n{ vec4 q=vec4(transformed,1.); vec3 n=objectNormal;\n#ifdef USE_INSTANCING\n q=instanceMatrix*q; n=mat3(instanceMatrix)*n;\n#endif\n vW=(modelMatrix*q).xyz; vN=mat3(modelMatrix)*n; ${gloss?'vGloss=aGloss;':''} }`);
    s.fragmentShader=`varying vec3 vW, vN; uniform sampler2D uGrit; ${gloss?'varying float vGloss;':''} float tall; ${HEX}\n`+head+"\n"+s.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>\n vec3 aN=abs(vN); vec2 sp=(aN.y>aN.x&&aN.y>aN.z?vW.xz:aN.x>aN.z?vW.zy:vW.xy)*${scale.toFixed(3)}; vec4 a=texture2D(uGrit,sp), b=texture2D(uGrit,sp*3.7+.31); tall=(a.r*.5+b.g*.35+b.a*.15)*${bump.toFixed(4)};\n{ ${glsl} }`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=${gloss?'mix(roughness,.16,vGloss)':'roughness'};`)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n${bump?`{ vec3 X=dFdx(-vViewPosition), Y=dFdy(-vViewPosition), p=cross(Y,normal), q=cross(normal,X); float det=dot(X,p); normal=normalize(abs(det)*normal-sign(det)*(dFdx(tall)*p+dFdy(tall)*q)); }`:''}`)
      .replace('#include <opaque_fragment>',`${light}\n#include <opaque_fragment>`); };
  m.customProgramCacheKey=()=>'masonry'+key+gloss+scale+bump;
  return m;
}

// Een geschilderde omgeving waar goud en lak in spiegelen. draw(x,w,h): boven is lucht, het midden van het plaatje ligt aan +x.
export function mirrored(draw) {
  const c=document.createElement('canvas'); c.width=256; c.height=128; draw(c.getContext('2d'),256,128);
  const t=new THREE.CanvasTexture(c); t.mapping=THREE.EquirectangularReflectionMapping; t.colorSpace=THREE.SRGBColorSpace; return t;
}
export const metal=(color,envMap,more={})=>{ const m=new THREE.MeshStandardMaterial({ color,envMap,metalness:1,roughness:.24,...more }); shadows(m); return m; };

const O=new THREE.Object3D(), C=new THREE.Color();
// Veel gelijke blokken: list = [x,y,z, breed,hoog,diep, draai om y, draai om z, kleur].
export function bricks(parent,geo,mat,list,{ cast=true,room=list.length }={}) {
  const m=new THREE.InstancedMesh(geo,mat,room); m.frustumCulled=false; m.castShadow=cast; m.receiveShadow=true; parent.add(m);
  const lay=(i,[x,y,z,w,h,d,ry=0,rz=0],k=1)=>{ O.position.set(x,y,z); O.rotation.set(0,ry,rz); O.scale.set(w*k,h*k,d*k); O.updateMatrix(); m.setMatrixAt(i,O.matrix); };
  list.forEach((q,i)=>{ lay(i,q); m.setColorAt(i,C.set(q[8]||'#ffffff')); });
  return { mesh:m,lay,done() { m.instanceMatrix.needsUpdate=true; } };
}
