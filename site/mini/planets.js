// De aarde in kleur, met zeeën, land, wolken en een dun randje lucht. Voor beelden die de ruimte in gaan.
import * as THREE from 'three';
import { V } from '../worlds.js';
import { HEX, grit } from './optics.js';

export function earthBall(parent,R,sun,time,grain=1) { // grain: kleiner geeft grotere werelddelen
  const u={ uTime:time,uGrit:{ value:grit() },uMid:{ value:V() },uSun:{ value:sun },uGrain:{ value:grain } }, HEAD=`varying vec3 n, p; uniform vec3 uMid, uSun; uniform float uTime; uniform sampler2D uGrit; ${HEX}`;
  const ball=new THREE.Mesh(new THREE.SphereGeometry(R,96,64),new THREE.ShaderMaterial({ uniforms:u,vertexShader:'varying vec3 n, p; void main(){ n=normalize(position); p=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`${HEAD} uniform float uGrain; vec4 tri(vec3 q){ q*=uGrain; vec3 w=pow(abs(n),vec3(6.)); w/=w.x+w.y+w.z; return texture2D(uGrit,q.yz)*w.x+texture2D(uGrit,q.xz)*w.y+texture2D(uGrit,q.xy)*w.z; }
      void main(){ vec4 a=tri(n*.62+.13), b=tri(n*2.3+.4), c=tri(n*8.7+.2), d=tri(n*1.35+vec3(uTime*.0006,.3,.7)+(a.rgb-.5)*.22), f=tri(n*31.); float m=a.r*.62+b.g*.26+c.r*.12, land=smoothstep(.485,.515,m), dry=smoothstep(.40,.62,a.g*.5+b.r*.5);
        vec3 sea=mix(hex(18.,62.,110.),hex(40.,128.,150.),smoothstep(.40,.49,m)), soil=mix(hex(88.,112.,58.),hex(206.,164.,104.),dry)*(.66+.42*c.g+.30*f.a), col=mix(sea,soil,land); float cloud=smoothstep(.50,.70,d.g*.5+b.r*.26+c.r*.24); col=mix(col,vec3(1.,.95,.88),cloud*.86);
        vec3 N=normalize(p-uMid), v=normalize(p-cameraPosition); float l=dot(N,uSun), day=smoothstep(-.16,.62,l); vec3 key=mix(hex(255.,132.,72.),vec3(1.10,.98,.84),smoothstep(.0,.42,l)); col=col*(key*day*1.12+hex(74.,70.,130.)*.22); float edge=pow(1.-clamp(dot(N,-v),0.,1.),3.); col+=mix(hex(90.,120.,230.),hex(255.,170.,110.),day*.5)*edge*(.10+.9*day);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }` }));
  const air=new THREE.Mesh(new THREE.SphereGeometry(R*1.035,96,64),new THREE.ShaderMaterial({ uniforms:u,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:'varying vec3 n, p; void main(){ p=(modelMatrix*vec4(position,1.)).xyz; n=normalize(mat3(modelMatrix)*position); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader:`${HEAD} void main(){ vec3 v=normalize(p-cameraPosition); float k=clamp(dot(n,v),0.,1.), day=smoothstep(-.35,.55,dot(n,uSun)); gl_FragColor=vec4(mix(hex(110.,130.,255.),hex(255.,176.,120.),day*.55)*pow(k*3.4,2.2)*.55*day,1.);
        #include <colorspace_fragment>
      }` }));
  const all=new THREE.Group(); all.add(ball,air); parent.add(all);
  return { all,ball,air,sync() { all.updateMatrixWorld(); u.uMid.value.setFromMatrixPosition(all.matrixWorld); } };
}
