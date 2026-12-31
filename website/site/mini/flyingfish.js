import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { hull, surface, paint, mix, light } from './contour.js';

// De stralen waaieren uit vanaf één gewricht. De onderste staartlob steekt het verst uit.
function fin(kit,parent,outline,base,number,shade) {
  const edge=new THREE.CatmullRomCurve3(outline.map(p=>new THREE.Vector3(...p)));
  const g=surface(number*6,16,(u,v)=>{
    const tip=edge.getPoint(u),a=Math.cos(u*number*Math.PI*2);
    const p=new THREE.Vector3(...base).lerp(tip,v*(.985+.015*a));
    p.y+=Math.sin(Math.PI*v)*(.096+.015*a);
    return p.toArray();
  },(u,v)=>{
    const rib=Math.cos(u*number*2*Math.PI);
    const c=mix(shade,'#51d6da',.17+.54*v-.12*rib);
    return mix(c,'#f8da91',v>.94?.92:rib>.8?.55:0);
  });
  kit.mesh(parent,g,paint({roughness:.36}));
}

export function flyingFish(root,kit,item) {
  const {group,mesh,ball,curve,batch,solid,sign}=kit;
  mood(root,{keyColor:'#fff2d6',rimColor:'#8ffffb',key:3.3});
  const fish=group(root),head=group(fish);
  const profile=[[-1.95,.05,.01],[-1.81,.06,.18,.19],[-1.48,.08,.32,.3],[-1.05,.05,.415,.35],[-.54,0,.453,.367],[.2,-.035,.373,.31],[1.04,-.075,.23,.16],[1.62,-.09,.106,.08],[1.82,-.09,.125,.043],[1.92,-.09,.01]];
  mesh(fish,hull(profile,(u,v,x,y)=>{
    const back=Math.abs(u-.5)*2;
    const c=back<.46?mix('#fff9dc','#b1e6f4',back*2):back<.53?mix('#f7ecb0','#62e1e3',(back-.46)*14):mix('#0c8aa9','#132956',(back-.53)*2.1);
    const glint=Math.cos(x*61+Math.cos(u*104)*1.6);
    return mix(c,'#c7ffff',x>-1.02&&back>.27?.26*Math.max(0,glint):0);
  },195,96),paint({metalness:.18,roughness:.28}));
  for(const s of [-1,1]) {
    const eye=group(head,-1.545,.151,s*.263);
    eye.rotation.y=-s*.32;
    ball(eye,'#103756',0,0,0,.152,.152,.069);
    ball(eye,'#fbcc75',0,0,s*.029,.138,.138,.066);
    ball(eye,'#09162d',-.013,.012,s*.059,.109,.11,.053);
    ball(eye,'#f2ffff',-.05,.055,s*.106,.026);
    curve(head,'#256485',[[-1.946,.042,0],[-1.83,.009,s*.17],[-1.63,-.018,s*.239]],.015);
    curve(head,'#407c99',[[-1.26,.263,s*.26],[-1.134,.05,s*.349],[-1.16,-.12,s*.30],[-1.29,-.204,s*.2]],.017);
    fin(kit,fish,[[-.86,.13,s*.38],[-.49,.62,s*1.67],[.42,.97,s*2.39],[1.1,1.05,s*2.46],[1.45,.85,s*1.93],[1.39,.49,s*1.12],[.99,.23,s*.62],[-.12,.04,s*.39]],[-.91,.042,s*.339],17,'#123663');
    fin(kit,fish,[[.83,-.25,s*.31],[1.39,-.35,s*.74],[1.14,-.27,s*.26]],[.44,-.231,s*.175],6,'#20507a');
  }
  fin(kit,fish,[[1.65,.011,0],[2.22,.408,0],[2.006,-.093,0],[2.42,-.879,0],[1.67,-.208,0]],[1.59,-.094,0],12,'#143966');
  fin(kit,fish,[[.6,.24,0],[1.13,.486,0],[1.28,.177,0],[1.56,.038,0]],[.57,.14,0],7,'#125780');
  if(item.signs) {
    sign(head,'#b5eff1','+',-.53,-.115,.353,.115);
    sign(head,'#b5eff1','=',-.27,-.128,.345,.11);
  }
  solid(head);
  const ocean=group(root,0,-1.53,0);
  const wavy=(x,z)=>.085*Math.sin(2.4*x+z*2)+.052*Math.sin(4*z-x)+.03*Math.sin(x*5.2+z*8);
  const sea=mesh(ocean,surface(156,119,(u,v)=>{
    const x=(u-.5)*26,z=7-v*21;
    return [x,wavy(x,z),z];
  },(u,v,x,y,z)=>mix('#064a81','#25c9ca',clamp(.24+1.5*y+.4*noise(x,1,z*2)))),paint({roughness:.26}));
  const shadow=blot(ocean,2.4,.85,'#073457',.52,.16);
  const drops=batch(ocean,new THREE.SphereGeometry(1,6,5),kit.flat('#c3faff'),240);
  // Kringen op het water wijzen terug naar de plek waar de vis eruit sprong.
  const rings=batch(ocean,new THREE.TorusGeometry(1,.13,6,30).rotateX(Math.PI/2),kit.flat('#e6fffb'),60);
  const path=s=>[1.05+.5*s**.72+.85*Math.sin(s*.75)*Math.min(1,s*.3),1.5-1.12*s];
  const gleam=batch(ocean,new THREE.SphereGeometry(1,6,4),kit.flat('#fff5cc'),195);
  gleam.update(195,(o,i)=>{
    const z=4-rnd(i+120)*16,x=(rnd(i)-.5)*(i%4?2:13)-2.84;
    o.position.set(x,wavy(x,z)+.035,z);
    o.scale.set(.04+rnd(i+12)*.17,.016,.045);
  });
  ball(root,kit.flat('#fff4be'),-4.23,3.32,-8,1.14);
  light(root,'#ffe79d',-4.23,3.32,-6.7,8,.73);
  let length=2.2,goal=length;
  return {width:7.32,height:6,dir:[0,3.7,10],halo:'#52e7fb',
    set(n){goal=n?15*n/(n+62):2.2;},
    update(t,dt){
      length+=(goal-length)*glide(dt);
      fish.position.set(-.62,.62+.065*Math.sin(t*1.9),.24);
      fish.rotation.set(-.096+.043*Math.sin(t*1.41),.50,-.15,'ZYX');
      shadow.position.x=fish.position.x;
      sea.position.x=.086*Math.sin(t);
      drops.update(240,(o,i)=>{
        const u=(rnd(i+91)+t*.51)%1,k=rnd(i+4);let z;
        const [px,pz]=path(length),a=i*2.4,r0=(.12+.62*u)*(1.2-k);
        const x=px+r0*Math.cos(a);z=pz+r0*Math.sin(a);
        o.position.set(x,.04+wavy(x,z)+4*u*(1-u)*(.2+1.35*k**2),z);
        const r=(.024+.06*rnd(i+16))*(1-u*.6);
        o.scale.set(r*1.3,r*1.6,r);
      });
      const count=Math.ceil(length/.42)+1;
      rings.update(count,(o,i)=>{
        const end=i===count-1,[x,z]=path(end?length:i*.42),r=end?.62+.05*Math.sin(t*3):.17+.05*i**.6;
        o.position.set(x,wavy(x,z)+.05,z);
        o.scale.set(r*1.5,r*.5,r);
      });
    }};
}
