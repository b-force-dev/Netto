/* Een kleine aarde als bol, voor gokken die alle perken te buiten gaan: zeeën, land, wolken en een blauwe rand.
   seats geeft plekken op de voorkant, gelijk verdeeld, waar iets recht omhoog kan staan. */
import * as THREE from 'three';
import { V } from '../worlds.js';
import { HEX } from './optics.js';

export function smallPlanet(root,u,sun,{ land='mix(hex(70.,112.,58.),hex(188.,164.,104.),smoothstep(.42,.60,n1))',lift='',glow=[120,184,255] }={}) {
  const S=`vec3(${sun.clone().normalize().toArray().map(v=>v.toFixed(4))})`, g=new THREE.Group(); root.add(g);
  const own={ grain:u.grain,world:u.world,time:u.time };
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1,72,48),new THREE.ShaderMaterial({ uniforms:own,vertexShader:'varying vec3 p, n, v; void main(){ p=position; n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec3 p, n, v; uniform sampler2D grain, world; uniform float time; ${HEX} void main(){ vec3 q=normalize(p), N=normalize(n), E=normalize(v); vec2 at=vec2(atan(q.x,q.z)/6.28318+.5,asin(q.y)/3.14159+.5); vec2 a=q.xy*.6+q.z*.31, b=q.zy*1.7+q.x*.57; float n1=texture2D(grain,a).r*.6+texture2D(grain,b).g*.4, n2=texture2D(grain,b*2.3).r;
      float k=smoothstep(.40,.60,textureLod(world,at+(vec2(n1,n2)-.5)*.012,0.).r); vec3 soil=${land}; soil*=.78+.5*n2; vec3 sea=mix(hex(14.,60.,120.),hex(40.,126.,168.),n1); float s=max(dot(N,${S}),0.); vec3 c=mix(sea,soil,k); c*=.20+1.05*s; c+=(1.-k)*hex(255.,240.,214.)*pow(max(dot(reflect(-E,N),${S}),0.),24.)*.45;
      float w=texture2D(grain,a*1.6+time*.0006).r*.62+texture2D(grain,b*1.9).g*.38, cl=smoothstep(.54,.62,w); c=mix(c,vec3(1.,.985,.96)*(.24+.95*s),cl*.80); ${lift} float rim=pow(1.-max(dot(N,E),0.),2.8); c+=hex(${glow.map(x=>x.toFixed(1))})*rim*(.25+.9*s)*.9; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` }));
  const air=new THREE.Mesh(new THREE.SphereGeometry(1.09,64,40),new THREE.ShaderMaterial({ side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n, v; void main(){ n=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); v=cameraPosition-w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader:`varying vec3 n, v; ${HEX} void main(){ float d=max(-dot(normalize(n),normalize(v)),0.); gl_FragColor=vec4(hex(${glow.map(x=>x.toFixed(1))})*pow(d*2.45,2.6)*(.30+.70*max(dot(normalize(n),${S})*.5+.5,0.)),1.);
      #include <colorspace_fragment>
    }` })); air.renderOrder=2; g.add(ball,air); return g;
}
// n plekken over de hele bol; alleen die naar de kijker toe (z groter dan rand) blijven over, van voor naar achter.
export function seats(n,edge=-.12) { const L=[]; for (let i=0; i<n; i++) { const y=1-2*(i+.5)/n, r=Math.sqrt(1-y*y), a=i*2.399963; const v=V(Math.sin(a)*r,y,Math.cos(a)*r); if (v.z>edge) L.push(v); } return L; }
