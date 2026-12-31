import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { noise } from '../clay.js';
import { glowTexture } from '../models.js';
import { ground, mood } from './growth.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { surface, mix, paint, light } from './contour.js';
import { teeth } from './molars.js';
import { peregrine } from './peregrine.js';

function geyser(root,kit) {
  const {group,ball,disc,solid,batch}=kit;
  mood(root,{keyColor:'#ffc697',rimColor:'#ffd7aa',skyColor:'#9bbafa',key:2.45});
  root.parent.fog=new THREE.FogExp2('#a487ae',.039);
  const shore=group(root,0,-2.36,0);
  const radius=(x,z)=>Math.hypot(x,z)+.48*noise(x*2,z*2,8);
  ground(shore,{rx:11,rz:7,rings:70,sides:138,fade:.28,
    height:(x,z)=>radius(x,z)<2.06?0:.08+.19*noise(x*3,1,z*3),
    color:(x,z)=>{
      const r=radius(x,z);
      if(r<2.1)return mix('#137f9e','#90f4eb',clamp(r-.95));
      return mix(r<2.44?'#b65b2d':'#796364','#ffe5be',noise(x*3,z*3,4));
    }});
  const edge=group(shore);
  for(let i=0;i<62;i++) {
    const a=i*2.4,r=.14+.62*rnd(i);
    ball(edge,i%3?'#dac9af':'#a48f87',r*Math.sin(a),.28-.3*r,r*Math.cos(a),.14+rnd(i+5)*.24,.15,.25);
  }
  for(let i=0;i<95;i++) {
    const x=rnd(i)*17-8.5,z=-3.3-rnd(i+2)*2,h=.6+rnd(i+4)**2*1.7;
    for(let j=0;j<3;j++) disc(edge,i%2?'#25304a':'#253e50',x,.18+h*(.25+j*.23),z,h*(.18-j*.031),h*.58,.004,7);
  }
  solid(edge);
  ball(root,kit.flat('#ffca87'),-3.85,.35,-8,1.14);
  light(root,'#ff9944',-3.85,.35,-7.6,8,.95);
  const mist=glowTexture();
  const water=paint({emissive:'#658298'});
  const jet=group(shore,0,.26,0);
  for(let i=0;i<6;i++) {
    const a=tau*i/6;
    const g=surface(14,32,(u,v)=>{
      const r=(.075+v*.025+.035*Math.sin(u*tau*4+v*8))*(1-v**8);
      const d=.1+v*v*.17+.014*Math.sin(v*22+i);
      return [d*Math.cos(a)+r*Math.sin(u*tau)+.14*v*v,v*(.66+.26*rnd(i)),d*Math.sin(a)+r*Math.cos(u*tau)];
    },(u,v)=>mix('#62bfe0','#f4faff',.5+.4*Math.cos(u*tau*3+v*6)));
    kit.mesh(jet,g,water);
  }
  const spray=batch(shore,new THREE.SphereGeometry(1,7,5),new THREE.MeshBasicMaterial({color:'white'}),960);
  const steam=Array.from({length:38},()=>{
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:mist,transparent:true,opacity:.22,depthWrite:false,color:'#f2f1ff'}));
    shore.add(s);return s;
  });
  let height=1.75,goal=height;
  return {width:7.7,height:7.7,dir:[0,2.1,10],halo:'#ff989c',
    set(n){goal=n ? .25+5.25*n/(n+71):1.75;},
    update(t,dt) {
      height+=(goal-height)*glide(dt);
      jet.scale.y=height;
      jet.rotation.y=t*.45;
      spray.update(960,(o,i)=>{
        const u=(rnd(i)+t*.51)%1,a=i*2.4,f=1-Math.abs(2*u-1)**2;
        const h=height*(1-.88*rnd(i+13)**2),r=.035+(.5+rnd(i+17)*.92)*u*u+.13*rnd(i+7);
        const size=(.01+.038*rnd(i+55))*(1.12-.65*u);
        o.position.set(r*Math.sin(a)+.045*f*h,.27+h*f,r*Math.cos(a));
        o.scale.set(size,size+Math.abs(1-2*u)*h*.047,size);
        o.rotation.z=.08*Math.sin(a);
        return ['#d3efff','#fdf7eb','#9ecde9','#fff1d2'][i%4];
      });
      steam.forEach((s,i)=>{
        const u=(rnd(i)+t*.135)%1,k=i<24?1:.13;
        s.position.set(u*2.45+(rnd(i+50)-.5)*1.5,.33+height*k*(.53+.48*rnd(i+7))+u*.88,rnd(i+12)*1.6-.8);
        s.scale.setScalar(.85+u*2.4);
        s.material.opacity=.36*Math.sin(u*Math.PI);
      });
    }};
}

export default [peregrine,geyser,teeth];
