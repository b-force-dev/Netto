import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { surface, paint, mix } from './contour.js';
import { alcatraz } from './alcatraz.js';
import { savanna } from './savanna.js';

function tornado(root,kit) {
  const {group,mesh,rod,box,batch,solid}=kit;
  mood(root,{keyColor:'#ffdf9c',key:2.16,rimColor:'#fff1d2',sky:.84});
  root.parent.fog=new THREE.FogExp2('#9d99ac',.037);
  const field=group(root,0,-2.36,0);
  mesh(field,surface(94,74,(u,v)=>{
    const x=(u-.5)*36,z=8-v*25;
    return [x,Math.max(0,-z-3)*.125*noise(x*.42,0,z),z];
  },(u,v,x,y,z)=>mix('#8b5930','#edbe4c',noise(x*.59,1,z*5))),paint());
  const fence=group(field);
  for(const s of [-1,1]){
    for(let i=0;i<9;i++){
      const x=s*(2.45+i*.658),z=.97-.39*i;
      box(fence,'#693925',x,.296,z,.078,.592,.081);
      for(const y of [.205,.45])rod(fence,'#bd8847',[x,y,z],[x+.658*s,y,z-.39],.035);
    }
  }
  solid(fence);
  blot(field,2.38,1.97,'#2c2140',.85);
  // Een spiraal van wolken loopt vanuit de wolkenbasis door tot op het land.
  const storm=group(field),turn={value:0},gust={value:.42};
  const ash=paint();
  ash.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{turn,gust});
    shader.vertexShader='uniform float turn,gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      float h=min(1.,position.y/5.15), a=turn+h*1.35;
      mat2 spin=mat2(cos(a),-sin(a),sin(a),cos(a));
      vec3 transformed=position;
      transformed.xz=spin*position.xz*(.41+1.05*gust);
      transformed.x+=.62*sin(h*4.4-.7)+.15*sin(8.*h+turn*.35);
      vNormal.xz=spin*vNormal.xz;
    `);
  };
  const wall=surface(96,94,(u,v)=>{
    const a=tau*u+v*6.4,r=(.198+.65*v+.92*v**3+1.51*v**16)*(.96+.047*Math.sin(a*7-v*21)+.071*noise(Math.cos(a)*4,v*21,Math.sin(a)*4));
    return [Math.sin(a)*r,v*5.15+1.86*v**15,r*Math.cos(a)];
  },(u,v,x,y,z)=>{
    const n=noise(x*3,11*y,z*3)*.62+noise(x*5,29*y,z*5)*.38;
    return mix('#28253e','#c1c6cc',.09+.78*n+.12*Math.sin(13*y-2*tau*u));
  });
  mesh(storm,wall,ash).frustumCulled=false;
  const ceiling=mesh(storm,surface(128,60,(u,v)=>{
    const a=u*tau,r=v*14;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    return [x,4.63+.11*r+.57*noise(x,1,z)+.137*Math.sin(r*6+a*2),z];
  },(u,v,x,y,z)=>mix('#302d46','#9393aa',noise(x,4,z))),paint());
  const door=group(storm);
  for(let i=0;i<6;i++) box(door,i%2?'#9c301e':'#c94221',i*.102-.255,0,0,.098,.83,.052);
  for(const y of [-.35,.35])box(door,'#ffe9b6',0,y,.033,.617,.073,.047);
  for(const s of [-1,1])box(door,'#ffe9b6',0,0,s*.035,.068,.852,.046).rotation.z=s*.658;
  solid(door);
  const splinters=batch(storm,new THREE.BoxGeometry(), '#fff',148);
  const dust=batch(storm,new THREE.IcosahedronGeometry(1,1),new THREE.MeshStandardMaterial({color:'#b48c68',transparent:true,opacity:.27,depthWrite:false}),70);
  let speed=.42,goal=speed;
  return {width:7.7,height:7.68,dir:[0,1.03,10],halo:'#ffbe79',
    set(n){goal=n?n/(n+408):.42;},
    update(t,dt){
      speed+=(goal-speed)*glide(dt);
      gust.value=speed;
      const spin=turn.value=t?turn.value+dt*(.31+speed*3.13):0;
      ceiling.rotation.y=spin*.14;
      const a=spin*.57+1.22;
      door.position.set((1.36+speed)*Math.sin(a),1.04+speed*1.56+.417*Math.cos(a),(.97+speed)*Math.cos(a));
      door.rotation.set(.24+.27*Math.sin(a),spin,.53+.75*spin);
      splinters.update(Math.round(34+114*speed),(o,i)=>{
        const h=rnd(i+5),a=spin*(1-.5*h)+i*2.39,r=.64+speed*.79+1.26*rnd(i+15);
        o.position.set(Math.sin(a)*r,.38+3.45*h+.214*Math.cos(a),Math.cos(a)*r);
        o.rotation.set(.45*Math.cos(a),a,.48*Math.sin(a*3));
        o.scale.set(i%13 ? .07:.54,i%13 ? .025:.091,.031);
        return ['#733e25','#e3b067','#372d38'][i%3];
      });
      dust.update(70,(o,i)=>{
        const a=spin*.85+i*2.39,r=(.26+speed)*(.37+rnd(i));
        o.position.set(Math.sin(a)*r-.34,.06+.32*rnd(i+6),Math.cos(a)*r);
        o.scale.setScalar(.146+.26*rnd(i+19));
      });
    }};
}
export default [tornado,alcatraz,savanna];
