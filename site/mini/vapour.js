// Damp boven warm eten: drie dunne sluiers achter elkaar. Maten in centimeters.
import * as THREE from 'three';
export function vapour(U,w=13,h=15,y=6) {
  const all=new THREE.Group(); for (let i=0; i<3; i++) { const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h).translate(0,h/2,0),new THREE.ShaderMaterial({ uniforms:{ ...U,seed:{ value:.17+i*.31 } },transparent:true,depthWrite:false,vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`uniform sampler2D uGrit; uniform float uTime, uSteam, seed; vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); } varying vec2 vUv; void main(){ float x=vUv.x*2.-1., y=vUv.y; vec2 q=vec2(x*.14+seed+.12*texture2D(uGrit,vec2(seed,y*.45-uTime*.03)).r,y*.17-uTime*.040+seed*3.); float a=texture2D(uGrit,q).r*.65+texture2D(uGrit,q*vec2(2.4,1.6)+.3).g*.35; a=smoothstep(.47,.72,a)*smoothstep(1.,.3,abs(x))*smoothstep(0.,.22,y)*smoothstep(1.,.2,y); gl_FragColor=vec4(hex(255.,226.,236.),a*uSteam*.30);\n#include <colorspace_fragment>\n}` })); m.position.set(0,y,-2.5+i*2.2); m.renderOrder=20+i; all.add(m); } return all;
}
