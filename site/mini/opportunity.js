import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { surface, paint, mix, light } from './contour.js';

const gold='#c9873a',foil='#fff0c5',silver='#a7a5a4',tyre='#392e34',lens='#152039';
function rover(root,kit) {
  const {group,box,ball,rod,disc,plate,curve,solid}=kit;
  const car=group(root);
  box(car,gold,0,.794,0,1.77,.666,1.406,.066);
  box(car,foil,0,.705,0,1.817,.286,1.425,.047);
  for(const s of [-1,1]) {
    // De drie wielen aan iedere kant hangen aan een scharnierende draagarm.
    rod(car,silver,[0,.929,s*.63],[0,.929,s*.957],.106);
    for(const [x,y,z] of [[-1.071,.348,.982],[.712,.619,.951],[.065,.345,.989],[1.062,.349,.989]]) {
      const axle=[x,y,s*z];
      rod(car,foil,x<=0||y>.5?[0,.926,s*.918]:[.712,.619,s*.951],axle,.064);
      ball(car,gold,...axle,.115);
    }
    for(const x of [-1.078,.066,1.079]){
      const wheel=group(car,x,.324,s*1.122);
      disc(wheel,tyre,0,0,0,.301,.277,.301,22).rotation.x=Math.PI/2;
      disc(wheel,silver,0,0,s*.14,.223,.026,.223,18).rotation.x=Math.PI/2;
      disc(wheel,tyre,0,0,s*.157,.155,.026,.155,16).rotation.x=Math.PI/2;
      disc(wheel,foil,0,0,s*.18,.082,.046,.082,12).rotation.x=Math.PI/2;
      for(let i=0;i<16;i++){
        const a=i*tau/16;
        box(wheel,'#59423b',.307*Math.sin(a),.307*Math.cos(a),0,.052,.034,.291).rotation.z=-a;
      }
    }
  }
  // Uitgevouwen zonnecellen in drie bladen, met blanke randen en busdraden.
  const panel=group(car,0,1.153,0);
  for(const s of [-1,0,1]){
    const wing=group(panel,0,0,s*1.065);
    wing.rotation.x=-s*.069;
    const points=[[-1.28,-.512],[1.03,-.512],[1.28,-.242],[1.28,.512],[-1.03,.512],[-1.28,.261]];
    plate(wing,silver,points,.052,.013).rotation.x=-Math.PI/2;
    for(let i=0;i<10;i++)for(let j=0;j<5;j++){
      if((!i&&j===0)||(i===9&&j===4))continue;
      box(wing,(i+j)%3?'#1a2e66':'#283a78',.249*(i-4.5),.041,.194*(j-2),.237,.018,.185);
    }
    for(let i=0;i<10;i++)box(wing,'#6e85b3',(i-4.5)*.249,.051,0,.009,.005,.822);
  }
  const mast=group(car,-.628,1.199,.035);
  disc(mast,silver,0,.69,0,.091,1.368);
  for(const y of [.137,1.044,1.314])disc(mast,foil,0,y,0,.135,.103);
  box(mast,foil,0,1.445,0,.359,.323,.864,.038);
  box(mast,tyre,-.182,1.441,0,.036,.223,.771,.017);
  for(const s of [-1,1]){
    for(const z of [.109,.303]){
      disc(mast,silver,-.23,1.45,s*z,.094,.133).rotation.z=Math.PI/2;
      disc(mast,lens,-.305,1.45,s*z,.075,.026).rotation.z=Math.PI/2;
      ball(mast,'#638ad1',-.322,1.469,s*z,.011,.029,.026);
    }
  }
  const dish=group(car,.512,1.65,-.31);
  rod(car,silver,[.52,1.164,-.31],[.512,1.66,-.31],.058);
  dish.rotation.z=.51;
  disc(dish,foil,0,0,0,.192,.208,.367);
  disc(dish,'#d7c6a9',0,.114,0,.338,.023);
  rod(dish,gold,[0,.118,0],[0,.293,0],.024);
  rod(car,silver,[.789,1.195,.385],[.789,2.117,.385],.031);
  disc(car,foil,.789,2.016,.385,.106,.23,.139);
  const joints=[[-.828,.686,.41],[-1.328,.984,.427],[-1.861,.442,.42]];
  for(let i=1;i<3;i++)rod(car,silver,joints[i-1],joints[i],.077);
  for(const p of joints)disc(car,foil,...p,.143,.198).rotation.x=Math.PI/2;
  curve(car,tyre,[[-.832,.573,.496],[-1.36,.782,.512],[-1.806,.331,.535]],.023);
  box(car,gold,-1.873,.292,.42,.327,.218,.314,.048);
  solid(car);
  blot(car,2.16,1.897,'#501f29',.925,.009);
  for(const x of [-1.08,.066,1.08])for(const s of [-1,1])blot(car,.474,.354,'#381b28',.88,.013).position.set(x,.013,1.13*s);
  return car;
}

export function opportunity(root,kit) {
  const {group,mesh,batch,ball}=kit;
  mood(root,{keyColor:'#ffdfb4',skyColor:'#f6cecf',rimColor:'#ffd486',key:2.68,sky:1.04});
  root.parent.fog=new THREE.FogExp2('#dc8872',.029);
  const mars=group(root,0,-1.25,0),path=group(mars),car=rover(path,kit);
  path.rotation.y=.72;
  mesh(mars,surface(130,92,(u,v)=>{
    const x=(u-.5)*35,z=8-v*25;
    return [x,-.003+Math.max(0,-z-4.7)*.169*noise(x*.51,0,z*.581),z];
  },(u,v,x,y,z)=>mix('#9e4327','#dd8541',noise(x*2,4,z*3)*.65+.35*noise(x*.64,2,z))),paint());
  const rocks=batch(path,new THREE.DodecahedronGeometry(1,0),'#ffffff',210);
  rocks.update(210,(o,i)=>{
    const size=.04+.244*rnd(i+92)**4;
    o.position.set(rnd(i)*17-7,-.018,(i%2?1:-1)*(2.06+rnd(i+121)*5.08));
    o.scale.set(size*1.62,size*.83,size);
    o.rotation.set(i,.17*i,0);
    return i%2?'#8a3925':'#b8572e';
  });
  const print=batch(path,new THREE.BoxGeometry(.046,.016,.287),'#733320',168);
  const tracks=kit.group(path);
  for(const s of [-1,1])kit.box(tracks,'#ae522c',.5,-.008,s*1.123,1,.021,.299);
  ball(root,kit.flat('#ffecd1'),-5.73,-.026,-19,.98);
  light(root,'#ffb974',-5.73,-.026,-17.94,9);
  let progress=.36,goal=progress;
  return {width:6.35,height:5.59,dir:[0,4.27,10],halo:'#ff9966',
    set(n){goal=n?n/(n+43):.36;},
    update(t,dt) {
      progress+=(goal-progress)*glide(dt);
      const length=.12+progress*8.15;
      car.position.x=.584-2.423*progress;
      tracks.position.x=car.position.x+1.068;
      tracks.scale.x=length;
      path.scale.setScalar(1.18-.356*progress);
      path.position.x=-.16;
      print.update(2*Math.floor(length/.101),(o,i)=>{
        const x=tracks.position.x+Math.floor(i/2)*.101;
        o.position.set(x,.003,(i%2?1:-1)*1.123);
        o.rotation.y=.139;
      });
    }};
}
