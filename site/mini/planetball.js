/* De aarde vanuit de ruimte: zee, land, ijs, wolken en een rand van lucht. Straal 1.
   skin is een stukje shader dat de kleur c nog mag veranderen; p is de plek op de bol, l het licht, land en cloud lopen van 0 tot 1. */
import * as THREE from 'three';
import { V } from '../worlds.js';
import { HEX, grit } from './optics.js';
import { lands } from './thunder.js';

export const GRAIN='vec3 grain(vec3 p,float s){ vec3 w=pow(abs(p),vec3(4.)); w/=w.x+w.y+w.z; return texture2D(uGrit,p.yz*s).rga*w.x+texture2D(uGrit,p.xz*s+.3).rga*w.y+texture2D(uGrit,p.xy*s+.6).rga*w.z; }';
// Een nachthemel met sterren, voor in een koepel. Heeft uGrit en uTime nodig.
export const STARS=`vec3 stars(vec3 d){ vec3 a=abs(d); vec2 g=(a.y>max(a.x,a.z)?d.xz/a.y:a.x>a.z?d.yz/a.x:d.xy/a.z)*44., id=floor(g); float b=fract(sin(dot(id,vec2(12.9898,78.233)))*43758.5453), e=fract(b*91.7);
  return hex(8.,9.,34.)+hex(70.,40.,96.)*.5*smoothstep(.45,.8,texture2D(uGrit,d.xy*.35+.2).r)+mix(vec3(.72,.82,1.),vec3(1.,.90,.78),e)*smoothstep(.085,0.,length(fract(g)-.3-.4*vec2(e,fract(e*37.)))/(.35+b*b*b))*step(.66,b)*(.8+.2*sin(uTime*.8+b*60.)); }\n`;
const VS='varying vec3 vP, vN, vV; void main(){ vP=position; vN=normalize(mat3(modelMatrix)*position); vec4 e=modelMatrix*vec4(position,1.); vV=cameraPosition-e.xyz; gl_Position=projectionMatrix*viewMatrix*e; }';

export function planet(parent,{ sun=V(-.72,.42,.55).normalize(),head='',skin='',uniforms={} }={}) {
  const u={ uLand:{ value:lands() },uGrit:{ value:grit() },uTime:{ value:0 },uSun:{ value:sun },...uniforms }, all=new THREE.Group(); parent.add(all);
  const ball=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.ShaderMaterial({ uniforms:u,vertexShader:VS,fragmentShader:`varying vec3 vP, vN, vV; uniform sampler2D uLand, uGrit; uniform float uTime; uniform vec3 uSun; ${HEX} ${GRAIN} ${head}
    void main(){ vec3 p=normalize(vP), n=normalize(vN), v=normalize(vV); vec2 m=vec2(.5+atan(p.x,p.z)/6.2831853,.5+asin(clamp(p.y,-1.,1.))/3.1415927); float land=smoothstep(.35,.65,textureGrad(uLand,m,dFdx(p.xy)*.2,dFdy(p.xy)*.2).r); vec3 g=grain(p,.55), k=grain(p,2.1), f=grain(p,6.);
      float l=dot(n,uSun), day=smoothstep(-.22,.45,l), cloud=smoothstep(.48,.70,grain(p+vec3(uTime*.0012,0.,0.)+(g-.5)*.10,.9).r*.62+k.g*.30+f.r*.08), ice=smoothstep(.945,.975,abs(p.y)+.10*(k.r-.5)+.06*(f.r-.5));
      vec3 sea=mix(hex(18.,66.,140.),hex(38.,120.,176.),k.r*.8), soil=mix(hex(96.,140.,70.),hex(206.,172.,108.),smoothstep(.42,.62,g.g)); soil=mix(soil,hex(70.,112.,64.),smoothstep(.5,.7,k.g)*.6); vec3 c=mix(sea,soil*(.8+.4*f.r),land), glow=vec3(0.); c=mix(c,hex(238.,240.,246.),ice);
      vec3 h=normalize(uSun+v); float spec=pow(max(0.,dot(n,h)),60.)*(1.-land)*.55; ${skin}
      c=mix(c,vec3(.80,.80,.85),cloud*.80*(1.-.5*smoothstep(.78,.92,abs(p.y)))); vec3 light=mix(hex(255.,150.,104.),hex(255.,240.,220.),smoothstep(0.,.5,l))*day*.92+hex(70.,84.,160.)*.42; c=c*light+hex(255.,226.,190.)*spec*day;
      c+=hex(255.,176.,96.)*land*smoothstep(.60,.74,grain(p,13.).g)*smoothstep(.45,.6,k.r)*pow(1.-day,3.)*(1.-cloud)*.9+glow; float rim=pow(1.-max(dot(n,v),0.),2.6); c+=mix(hex(60.,80.,190.),hex(130.,186.,255.),day)*rim*.75; gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }` })); all.add(ball);
  const air=new THREE.Mesh(new THREE.SphereGeometry(1.09,64,48),new THREE.ShaderMaterial({ uniforms:u,side:THREE.BackSide,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VS,fragmentShader:`varying vec3 vN, vV; uniform vec3 uSun; ${HEX} void main(){ vec3 n=normalize(vN); float e=max(0.,-dot(n,normalize(vV))), d=smoothstep(-.5,.6,dot(n,uSun)); gl_FragColor=vec4(mix(hex(60.,70.,170.)*.4,hex(120.,176.,255.),d)*pow(e/.398,4.)*.55,1.);\n#include <colorspace_fragment>\n}` })); all.add(air);
  return { all,ball,air,u };
}
/* Een sluier om van de ene plek naar de andere te gaan. */
export function veil(root,color=[.20,.11,.24]) {
  const m=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:`uniform float k; void main(){ gl_FragColor=vec4(${color.map(v=>v.toFixed(3)).join(',')},k); }` })); m.frustumCulled=false; m.renderOrder=99; m.visible=false; root.add(m); let at=null, fade=0;
  // want: de plek waar we heen willen. Geeft de plek terug die nu te zien is.
  return (want,dt)=>{ if (at===null||!dt) { at=want; fade=0; } else if (want!==at) { fade=Math.min(1,fade+dt*3.4); if (fade===1) at=want; } else fade=Math.max(0,fade-dt*2.4); m.visible=fade>0; m.material.uniforms.k.value=fade*fade*(3-2*fade); return at; };
}
