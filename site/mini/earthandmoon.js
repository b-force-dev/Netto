// De aarde en de maan in het zonlicht, tegen een sterrenhemel. Voor gokken die de wereld uit groeien.
import * as THREE from 'three';
import { V } from '../worlds.js';
import { HEX, dome } from './optics.js';
import { lands } from './thunder.js';

/* ---------- de ruimte ---------- : aarde met straal 1, New York bovenop. */
export const MOON=.272;
export function heaven(parent,kit,u) {
  const all=kit.group(parent), own={ ...u,uLand:{ value:lands() },uSun:{ value:V(.62,.42,.66).normalize() } };
  dome(all,`uniform float uTime; uniform sampler2D uGrit; ${HEX} vec3 heaven(vec3 d){ vec3 s=mix(hex(7.,14.,40.),hex(16.,30.,72.),smoothstep(.6,-.7,d.y)); s+=hex(60.,90.,170.)*pow(texture2D(uGrit,d.xy*.6+.2).r,4.)*.8; vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*30., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7); return s+vec3(.94,.96,1.)*smoothstep(.09,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.74,b)*(.75+.25*sin(uTime+b*60.)); }`,own);
  const VS='varying vec3 vP, vN, vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*position); vec4 e=modelMatrix*vec4(position,1.); vV=cameraPosition-e.xyz; gl_Position=projectionMatrix*viewMatrix*e; }', GR='vec3 grain(vec3 p,float s){ vec3 w=pow(abs(p),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uGrit,p.yz*s).rga*w.x+texture2D(uGrit,p.xz*s+.3).rga*w.y+texture2D(uGrit,p.xy*s+.6).rga*w.z; }';
  const ball=kit.mesh(all,new THREE.SphereGeometry(1,80,56),new THREE.ShaderMaterial({ uniforms:own,vertexShader:VS,fragmentShader:`varying vec3 vP, vN, vV; uniform sampler2D uLand, uGrit; uniform float uTime; uniform vec3 uSun; ${HEX} ${GR}
    void main(){ vec3 p=normalize(vP), n=normalize(vN), v=normalize(vV); vec2 m=vec2(.5+atan(p.x,p.z)/6.2831853,.5+asin(clamp(p.y,-1.,1.))/3.1415927); float land=smoothstep(.35,.65,textureGrad(uLand,m,dFdx(p.xy)*.2,dFdy(p.xy)*.2).r); vec3 g=grain(p,.55), k=grain(p,2.1), f=grain(p,6.); float l=dot(n,uSun), day=smoothstep(-.22,.45,l), cloud=smoothstep(.50,.72,grain(p+vec3(uTime*.0012,0.,0.)+(g-.5)*.10,.9).r*.62+k.g*.30+f.r*.08), ice=smoothstep(.945,.975,abs(p.y)+.10*(k.r-.5));
      vec3 sea=mix(hex(14.,70.,146.),hex(40.,136.,186.),k.r*.8), soil=mix(hex(96.,146.,70.),hex(208.,176.,110.),smoothstep(.42,.62,g.g)), c=mix(mix(sea,mix(soil,hex(66.,112.,62.),smoothstep(.5,.7,k.g)*.6)*(.8+.4*f.r),land),hex(238.,242.,248.),ice); float spec=pow(max(0.,dot(n,normalize(uSun+v))),60.)*(1.-land)*.5; c=mix(c,vec3(.84,.86,.90),cloud*.78);
      c=c*(mix(hex(255.,170.,120.),hex(255.,244.,226.),smoothstep(0.,.5,l))*day*.98+hex(64.,84.,160.)*.40)+vec3(spec*day); c+=mix(hex(50.,76.,190.),hex(120.,190.,255.),day)*pow(1.-max(dot(n,v),0.),2.6)*.75; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })), lon=-74*Math.PI/180, lat=40.7*Math.PI/180; ball.quaternion.setFromUnitVectors(V(Math.sin(lon)*Math.cos(lat),Math.sin(lat),Math.cos(lon)*Math.cos(lat)),V(0,1,0)).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),.9));
  const air=kit.mesh(all,new THREE.SphereGeometry(1.10,64,44),new THREE.ShaderMaterial({ uniforms:own,side:1,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS,fragmentShader:`varying vec3 vN, vV; uniform vec3 uSun; ${HEX} void main(){ vec3 n=normalize(vN); float e=max(0.,-dot(n,normalize(vV))), d=smoothstep(-.5,.6,dot(n,uSun)); gl_FragColor=vec4(mix(hex(60.,70.,170.)*.4,hex(110.,180.,255.),d)*pow(e/.42,4.)*.6,1.);\n#include <colorspace_fragment>\n}` })); air.renderOrder=-1;
  const moon=kit.mesh(all,new THREE.SphereGeometry(MOON,56,38),new THREE.ShaderMaterial({ uniforms:own,vertexShader:VS,fragmentShader:`varying vec3 vP, vN; uniform sampler2D uGrit; uniform vec3 uSun; ${HEX} ${GR}
    float pit(vec3 p,vec3 c,float r){ float d=length(p-normalize(c))/r; return smoothstep(.75,.95,d)*smoothstep(1.35,1.,d)*.24-smoothstep(.95,.55,d)*.17; }
    void main(){ vec3 p=normalize(vP), g=grain(p,.42), k=grain(p,1.7), f=grain(p,5.); float sea=smoothstep(.50,.62,g.r), b=0.; for (int i=0; i<22; i++) { float q=float(i), y=1.-(q+.5)/11., a=q*2.39996, r=sqrt(1.-y*y); b+=pit(p,vec3(cos(a)*r,y,sin(a)*r),.09+.16*fract(q*.618)); }
      float day=smoothstep(-.12,.65,dot(normalize(vN),uSun)+.25*(k.r-.5)); vec3 c=mix(hex(226.,220.,210.),hex(150.,150.,160.),sea*.8)*(.74+.5*f.r)*(1.+b*1.6); gl_FragColor=vec4(c*(hex(255.,242.,222.)*day*1.1+hex(60.,76.,140.)*.34),1.);
      #include <colorspace_fragment>
    }` })); all.visible=false; return { all,ball,air,moon,sun:own.uSun.value };
}
