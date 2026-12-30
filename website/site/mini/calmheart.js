// Een rustig hart op stil water. Het klopt precies zo snel als de gok; elke slag stuurt één kring het water over.
import * as THREE from 'three';
import { Clay, join, orb } from '../clay.js';
import { matte } from '../studio.js';
import { V } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { lacquer } from './lacquer.js';

const FAST=480, SPEED=1.75; // sneller dan acht slagen per seconde kun je niet meer volgen

// De bekende hartformule in drie richtingen, met een derdemachtswortel; delen door de helling maakt er een afstand van.
function heartGeo() {
  const f=(x,y,z)=>x*x+2.05*z*z+y*y-1-Math.cbrt(x*x+.11*z*z+.0015)*y, e=.01;
  const c=new Clay('#ffffff',.05).add((x,y,z)=>{ const v=f(x,y,z); return v/Math.max(.25,Math.hypot(f(x+e,y,z)-f(x-e,y,z),f(x,y+e,z)-f(x,y-e,z),f(x,y,z+e)-f(x,y,z-e))/2/e); },[0,.1,0,1.4]);
  return c.build({cell:.05,box:[-1.25,-1.1,-.8,1.25,1.35,.8],shade:.25});
}
function padGeo() {
  const s=new THREE.Shape(); s.moveTo(0,0); s.absarc(0,0,1,.24,tau-.24,false); s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:.02,bevelEnabled:true,bevelSize:.03,bevelThickness:.02,bevelSegments:2,curveSegments:40}).rotateX(-Math.PI/2);
  const list=[[g,'#2c8f6d']];
  for (let i=0; i<11; i++) { const a=.45+i*(tau-.9)/10; list.push([orb(Math.cos(a)*.47,.045,-Math.sin(a)*.47,.43,.006,.011,[0,a,0],8),'#57b487']); }
  return join(list);
}
function flowerGeo() {
  const list=[];
  for (const [n,r,up,size,c] of [[9,.2,.1,.27,'#ffd3e6'],[8,.12,.62,.24,'#ffe6f0'],[5,.05,1.05,.2,'#fff5f8']]) for (let i=0; i<n; i++) {
    const a=(i+n*.13)/n*tau, g=new THREE.SphereGeometry(1,10,8); g.scale(size*.36,size*.09,size).translate(0,0,size*.85).rotateX(-up).translate(0,.05,r*.4).rotateY(a); list.push([g,c]);
  }
  list.push([orb(0,.16,0,.06,.07,.06),'#ffc94d']);
  return join(list);
}

let shapes;
export function calmHeart(root,kit) {
  shapes ??= { heart:heartGeo(),pad:padGeo(),flower:flowerGeo() };
  const { group,mesh }=kit;
  mood(root,{sky:1.0,key:2.5,rim:2.6,skyColor:'#ffd9ee',groundColor:'#7a2a86',keyColor:'#ffe9d6',rimColor:'#ff9ad0',from:[-5,8,8]});
  const wave={ phase:{value:0},pace:{value:0},age:{value:0},time:{value:0},chop:{value:0} };
  const ring=d=>{ // hoogte van het water op afstand d
    const back=d/SPEED, f=((wave.phase.value-back*wave.pace.value)%1+1)%1, p=wave.pace.value;
    if (!p||wave.age.value<back) return 0;
    const x=(f>.5?f-1:f)/p*SPEED, w=Math.min(.21,.3*SPEED/p); return Math.exp(-x*x/w/w)*Math.exp(-d*.13);
  };
  const water=mesh(root,new THREE.PlaneGeometry(32,19).rotateX(-Math.PI/2),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,uniforms:wave,
    vertexShader:'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader:`varying vec3 w; uniform float phase,pace,age,time,chop;
      float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float up(float d){
        if(pace<=0.) return 0.;
        float back=d/${SPEED.toFixed(2)}, f=fract(phase-back*pace), x=(f>.5?f-1.:f)/pace*${SPEED.toFixed(2)}, k=min(.21,.3*${SPEED.toFixed(2)}/pace);
        return smoothstep(0.,.12,age-back)*exp(-x*x/k/k)*exp(-d*.13)*min(1.,k*7.);
      }
      vec3 air(vec3 r){ float y=clamp(r.y,0.,1.); vec3 c=mix(vec3(1.,.5,.6),vec3(.46,.12,.52),smoothstep(.0,.26,y)); c=mix(c,vec3(.13,.035,.34),smoothstep(.2,.55,y)); return c+vec3(1.,.8,.6)*pow(max(dot(r,normalize(vec3(-.35,.32,-1.))),0.),40.)*.5; }
      void main(){
        vec2 p=w.xz; float d=length(p), e=.02, s=(up(d+e)-up(d-e))/(2.*e)*.15;
        vec2 g=p/max(d,.001)*s, q=p*1.4+vec2(time*.1,-time*.07);
        g+=(vec2(n(q+vec2(.3,0.))-n(q),n(q+vec2(0.,.3))-n(q))*.05)*(1.+chop*3.);
        q=p*6.+time*2.; g+=vec2(n(q+.3)-n(q),n(q.yx+7.3)-n(q.yx+7.))*.3*chop;
        vec3 N=normalize(vec3(-g.x,1.,-g.y)), V=normalize(cameraPosition-w), R=reflect(-V,N); R.y=abs(R.y);
        float fres=.3+.7*pow(1.-max(dot(V,N),0.),3.);
        vec3 c=mix(vec3(.075,.018,.17),air(R),fres);
        c+=vec3(1.,.72,.82)*smoothstep(.1,.42,g.y)*.5;
        float a=1.-smoothstep(.42,1.,length(p/vec2(15.,8.8)));
        gl_FragColor=vec4(c,a*mix(.97,.5,exp(-p.x*p.x*.5)*smoothstep(-1.6,.2,p.y)));
        #include <colorspace_fragment>
      }`,
  }),0,-1.7,0);
  water.renderOrder=0;
  const wob={ key:'spiegel',uniforms:{clock:wave.time,chop:wave.chop},head:'uniform float clock,chop;\n',body:'transformed.x+=(.012+.05*chop)*sin(position.y*13.+clock*2.1);\n' };
  const paint={ color:'#e3122f',dark:'#5c0217',lamp:'#ffe9df',sky:'#c04a9c',roughness:.34,shine:1.25 };
  const skin=lacquer(paint), glass=lacquer({...paint,shine:.5,key:'spiegel'},wob); skin.emissive.set('#8c0420'); glass.emissive.set('#5c0218');
  const heart=group(root,0,0,0), body=mesh(heart,shapes.heart,skin), twin=group(root,0,0,0), below=mesh(twin,shapes.heart,glass); below.renderOrder=-1; glass.transparent=true; glass.opacity=.9;
  twin.scale.y=-1;
  const pads=[[2.35,1.35,.62,1.2],[-2.6,.6,.5,-.5],[-1.75,2.5,.36,2.3],[3.05,-1.2,.42,3.6]].map(([x,z,s,a],i)=>{ const g=group(root,x,-1.7,z); g.rotation.y=a; g.scale.setScalar(s); mesh(g,shapes.pad,matte({roughness:.5})); if (!i) mesh(g,shapes.flower,matte({roughness:.6}),.05,.05,.1).scale.setScalar(1.35); return { g,x,z,d:Math.hypot(x,z),i }; });
  let bpm=0;
  return {
    height:5.9,width:6.6,dir:[0,2.9,10],look:[0,-.35,0],halo:'#000000',
    set(n) {
      if (n===bpm) return;
      bpm=n; const pace=Math.min(n,FAST)/60;
      // De eerste slag komt meteen na het typen.
      wave.pace.value=pace; wave.age.value=0; wave.phase.value=-.25*pace;
    },
    update(t,dt) {
      const pace=wave.pace.value; wave.time.value=t;
      if (dt) { wave.phase.value+=dt*pace; wave.age.value=wave.phase.value<0?0:wave.phase.value/Math.max(pace,1e-6); } else { wave.phase.value=.04+.62*Math.min(1,pace*2); wave.age.value=99; }
      const wild=Math.min(1,Math.max(0,Math.log10(Math.max(1,bpm)/220)/2.2)); wave.chop.value=wild;
      const p=((wave.phase.value%1)+1)%1, on=pace&&wave.phase.value>=-.05/Math.max(pace,1)?1:0, s=Math.min(p,1-p)/Math.max(pace,.001), late=(p+(p<.5?0:-1))/Math.max(pace,.001)-.3;
      const thump=on*(Math.exp(-s*s*130)+.42*Math.exp(-late*late*150)*(pace<2.2?1:0))*(pace>5?.7:1);
      const size=1.36*(1+.13*thump), y=-.36+.07*thump+.035*Math.sin(t*.8), tremble=.035*wild*Math.sin(t*47);
      heart.scale.set(size*(1+.03*thump),size*(1-.02*thump),size*(1+.12*thump)); heart.position.set(tremble,y,0); heart.rotation.set(-.07,.32+.13*Math.sin(t*.4),tremble+.02*Math.sin(t*.6));
      twin.scale.set(heart.scale.x,-heart.scale.y,heart.scale.z); twin.position.set(tremble,-3.4-y,0); twin.rotation.set(.07,heart.rotation.y,-heart.rotation.z);
      skin.emissiveIntensity=.3+.55*thump;
      for (const { g,x,z,d,i } of pads) {
        const e=.12, lift=ring(d), tilt=(ring(d+e)-ring(d-e))*.45; g.position.y=-1.685+.12*lift+Math.abs(tilt)*g.scale.x+.01*Math.sin(t+i)+.05*wild*(1+Math.sin(t*19+i*2));
        g.rotation.set(-tilt*z/d,g.rotation.y,tilt*x/d);
      }
    },
  };
}
