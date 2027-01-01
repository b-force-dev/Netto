/* Een open vlakte met een echte lucht: grond tot aan de horizon, gras vooraan en nevel in de kleur van de lucht.
   De plek geeft zelf de lucht mee: vec3 air(vec3 d), de kleur aan de horizon, en vec3 heaven(vec3 d), de hele koepel. */
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { HEX, dome, grit, shadows } from './optics.js';

export const weather=(sky,thick)=>({ u:{ grain:{ value:grit() },time:{ value:0 },thick:{ value:thick } },
  glsl:`uniform sampler2D grain; uniform float time, thick; ${HEX}\n${sky}\nvec3 misty(vec3 c,vec3 v){ float t=length(v)*thick; return mix(c,air(normalize(v)),1.-exp(-t-t*t)); }\n` });

/* Zet een materiaal in deze lucht. head: eigen regels voor de shader, colour: verf per punt (vAt is de plek in het model), glow: eigen licht. */
export function outdoors(m,w,{ head='',colour='',glow='',uniforms={},key='' }={}) {
  const old=m.onBeforeCompile, name=m.customProgramCacheKey();
  m.onBeforeCompile=(s,r)=>{ old.call(m,s,r); Object.assign(s.uniforms,w.u,uniforms);
    s.vertexShader='varying vec3 vSee, vAt;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nvAt=transformed; vSee=(vec4(mvPosition.xyz,0.)*viewMatrix).xyz;');
    s.fragmentShader='varying vec3 vSee, vAt;\n'+w.glsl+head+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+colour)
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+glow).replace('#include <opaque_fragment>','outgoingLight=misty(outgoingLight,vSee);\n#include <opaque_fragment>'); };
  m.customProgramCacheKey=()=>name+'|buiten|'+key+glow.length+colour.length; shadows(m); return m;
}
// Eén lamp met echte schaduw. from: richting waar het licht vandaan komt, size: halve breedte van het vlak met schaduw.
export function sunlight(scene,{ from,color,power,size,sky,ground,fill,rim=0,rimColor='#ffffff',map=1024,soft=3,far=90 }) {
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); hemi.color.set(sky); hemi.groundColor.set(ground); hemi.intensity=fill; back.intensity=rim; back.color.set(rimColor);
  const way=new THREE.Vector3(...from).normalize(); sun.color.set(color); sun.intensity=power; sun.castShadow=true; sun.shadow.mapSize.set(map,map); sun.shadow.radius=soft; sun.shadow.bias=-.0006; scene.add(sun.target);
  const aim=(x,y,z,s)=>{ sun.target.position.set(x,y,z); sun.position.copy(way).multiplyScalar(far*s/size*.5).add(sun.target.position); sun.shadow.normalBias=.0035*s; const c=sun.shadow.camera; Object.assign(c,{ left:-s,right:s,top:s,bottom:-s,near:.1,far:far*s/size }); c.updateProjectionMatrix(); };
  aim(0,0,0,size); return aim;
}
export const firmament=(root,w)=>dome(root,w.glsl,w.u);

// De grond: dichtbij fijne vakjes, ver weg grote. height(x,z) in eenheden, colour zet diffuseColor uit vAt.xz.
export function land(root,w,{ height=()=>0,colour,uniforms,reach=900,key }) {
  const N=64, S=120, pos=[], idx=[]; for (let i=0; i<=N; i++) for (let j=0; j<S; j++) { const a=j/S*tau, k=i/N, r=.01+14*k+reach*k**5, x=Math.sin(a)*r, z=Math.cos(a)*r; pos.push(x,height(x,z),z); if (i<N) { const p=i*S+j, q=i*S+(j+1)%S; idx.push(p,p+S,q,q,p+S,q+S); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals();
  const o=new THREE.Mesh(g,outdoors(new THREE.MeshStandardMaterial({ roughness:.96 }),w,{ colour,uniforms,key:'grond'+key })); o.receiveShadow=true; o.frustumCulled=false; root.add(o); return o;
}
// Graspollen: gebogen sprieten met een donkere voet. spots: [x,y,z,schaal,kleur].
export function tufts(parent,w,spots,{ h=.3,wide=.012,spread=.12,blades=8 }={}) {
  const pos=[], col=[], nor=[], idx=[]; for (let i=0; i<blades; i++) { const a=i*2.4+rnd(i), r=spread*Math.sqrt(rnd(i*5+1)), H=h*(.5+.6*rnd(i*7)), l=.5*H*(.3+rnd(i*11)), X=Math.sin(a)*r, Z=Math.cos(a)*r, dx=Math.cos(a+1), dz=-Math.sin(a+1), b=pos.length/3;
    for (const [y,k,s] of [[0,0,-1],[0,0,1],[.55,.35,-.8],[.55,.35,.8],[1,1,0]]) { pos.push(X+Math.sin(a)*l*k+dx*s*wide,H*y,Z+Math.cos(a)*l*k+dz*s*wide); const t=.45+.65*y; col.push(t,t,t); nor.push(Math.sin(a)*.3,.95,Math.cos(a)*.3); } idx.push(b,b+1,b+2,b+1,b+3,b+2,b+2,b+3,b+4); }
  const g=new THREE.BufferGeometry(); for (const [k,l] of [['position',pos],['color',col],['normal',nor]]) g.setAttribute(k,new THREE.Float32BufferAttribute(l,3)); g.setIndex(idx);
  const m=new THREE.InstancedMesh(g,outdoors(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9,side:THREE.DoubleSide }),w,{ key:'gras',glow:'totalEmissiveRadiance+=diffuseColor.rgb*.42;' }),spots.length), o=new THREE.Object3D(), c=new THREE.Color();
  spots.forEach(([x,y,z,s,tint],i)=>{ o.position.set(x,y,z); o.rotation.set(0,rnd(i*3)*tau,0); o.scale.setScalar(s); o.updateMatrix(); m.setMatrixAt(i,o.matrix); m.setColorAt(i,c.set(tint)); }); m.frustumCulled=false; m.receiveShadow=true; parent.add(m); return m;
}
