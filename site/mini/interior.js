// Vaste onderdelen van een woonkamer of kinderkamer: raam, gordijn en houten vloer.
import * as THREE from 'three';
import { bake } from '../craft.js';
import { smooth } from './diorama.js';

export const pane=(x,y,w,h)=>bake((g,{ box })=>{ const c='#fff8ec'; for (const s of [-1,1]) { box(g,c,x+s*w/2,y,.05,.24,h+.24,.30,.04); box(g,c,x,y+s*h/2,.05,w+.24,.24,.30,.04); } box(g,c,x,y,.03,.10,h,.12,.02); for (const k of [-1,1]) box(g,c,x,y+k*h/6,.03,w,.09,.12,.02); box(g,c,x,y-h/2-.16,.24,w+.7,.12,.62,.04); box(g,c,x,y+h/2+.34,.30,w+2.0,.10,.12,.04); });
export const drape=side=>{ const g=new THREE.PlaneGeometry(1,1,34,14), p=g.attributes.position; for (let i=0; i<p.count; i++) { const u=p.getX(i)+.5, v=.5-p.getY(i), pull=1-.38*Math.sin(Math.min(1,v/.72)*Math.PI*.5)**2+.10*smooth(.72,1,v); p.setXYZ(i,side*(u*1.35*pull),-v*4.7,.10*Math.sin(u*31+v*1.4)*(.6+.5*v)+.05*Math.sin(u*13)); } g.computeVertexNormals(); return g; };
// Houten planken langs z; w is de breedte van een plank. u heeft de ruis uGrit.
export function planks(color,u,w) {
  const m=new THREE.MeshStandardMaterial({ color,roughness:.62 }); m.customProgramCacheKey=()=>'planken'+w;
  m.onBeforeCompile=s=>{ Object.assign(s.uniforms,u); s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;'); s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float row=floor(vP.x/${w}), cut=vP.z/${(w*9).toFixed(2)}+fract(row*.37)*3.; vec4 g=texture2D(uGrit,vec2(vP.x*${(.28/w).toFixed(3)},vP.z*${(.028/w).toFixed(4)}+row*.17)); float id=fract(sin(row*12.7+floor(cut)*78.2)*43758.5); diffuseColor.rgb*=(.80+.28*g.r)*(.88+.2*id)*(abs(fract(vP.x/${w})-.5)<.478?1.:.72);`); };
  return m;
}
