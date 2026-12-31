import * as THREE from 'three';
import { makeElephant } from '../animals.js';
import { rnd } from '../worlds.js';
import { noise, join, wire, orb } from '../clay.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { paint, mix, light, surface } from './contour.js';

function acacia(parent,kit,x,z,size) {
  const {group,ball,rod}=kit;
  const tree=group(parent,x,0,z),wood='#42292a';
  tree.scale.setScalar(size);
  rod(tree,wood,[0,0,0],[.09,1.14,0],.094);
  for(let i=0;i<8;i++) {
    const a=2.4*i,r=.34+.117*i,X=Math.sin(a)*r,Z=Math.cos(a)*r,Y=1.86-.367*r+.165*rnd(i);
    rod(tree,wood,[.083,.98,0],[X*.72,Y-.19,Z*.72],.056);
    rod(tree,wood,[X*.72,Y-.19,Z*.72],[X,Y,Z],.035);
    for(let j=0;j<5;j++) ball(tree,j%2?'#524328':'#483525',X+.55*(rnd(j+15)-.5),Y+.128*rnd(i*5+j),Z+.5*(rnd(j)-.5),.44,.124+.084*rnd(j),.346);
  }
}

// Een twijg met puntige bladeren aan weerszijden van de stengel.
function forage() {
  const stem=[[wire([[-.52,0,0],[-.18,.027,.02],[.26,.105,0],[.53,.188,0]],.02,6,8),'#916338']];
  for(let j=0;j<9;j++) {
    const s=j%2?1:-1,x=-.27+j*.085;
    stem.push([orb(x+.099,.112+.14*x,s*.108,.199,.037,.081,[s*.21,-s*.762,.325],7),['#a7c648','#688733','#c0b746'][j%3]]);
  }
  return join(stem);
}

export function savanna(root,kit,item) {
  const {group,ball,mesh,batch,solid,sign}=kit;
  mood(root,{keyColor:'#ffdfb4',key:2.63,skyColor:'#ecf0ff',rimColor:'#ffb664',rim:3.26});
  root.parent.fog=new THREE.FogExp2('#e79861',.032);
  const land=group(root,0,-1.936,0),trees=group(land);
  mesh(land,surface(103,64,(u,v)=>{
    const x=(u-.5)*36,z=8-v*25;
    return [x,Math.max(0,-z-3)*.131*noise(x*.42,0,z*.31),z];
  },(u,v,x,y,z)=>mix('#9e5125','#f2be58',noise(x*2,4,z*7))),paint());
  acacia(trees,kit,-4.52,-5.47,1.44);
  acacia(trees,kit,5.77,-7.21,1.24);
  solid(trees);
  const grass=batch(land,new THREE.ConeGeometry(.026,1,3),'#fff',1700);
  grass.update(1700,(o,i)=>{
    const j=Math.floor(i/7),x=(rnd(j)-.5)*16,z=rnd(j+18)*6-3.57;
    const h=.077+.19*rnd(i);
    o.scale.y=Math.abs(x)<3.05&&z>-.95 ? .033:h;
    o.position.set(x+.284*(rnd(i+44)-.5),o.scale.y*.39,z);
    o.rotation.z=.87*(rnd(i+26)-.5);
    return ['#9b6828','#f5cd73','#c68535'][i%3];
  });
  const sun=kit.flat('#ffdd94');sun.fog=false;
  ball(root,sun,-3.77,1.68,-7.55,1.411);
  light(root,'#ffb355',-3.77,1.68,-6.11,9,.93);
  const elephant=makeElephant(),body=elephant.g;
  land.add(body);
  body.position.set(.946,0,-.374);
  body.rotation.y=-.802;
  body.scale.setScalar(2.44);
  if(item.signs) {
    const ear=body.children[0].skeleton.bones.find(b=>b.name==='earR');
    sign(ear,'#abb0c2','+',.23,.036,.048,.085).rotation.y=.45;
    sign(ear,'#bfc4cf','=',.37,.071,-.024,.078).rotation.y=.45;
  }
  blot(land,3.54,1.78,'#431b2c',.76).position.set(.84,.018,-.378);
  const food=group(land,-2.047,.042,1.355);
  const shadow=blot(food,1.51,.946,'#652810',.77);
  const sprigs=batch(food,forage(),paint(),150);
  let fill=.2,goal=fill;
  return {width:8.22,height:6.8,dir:[0,1.54,10],halo:'#ffae46',
    set(n){goal=n?n/(n+171):.2;},
    update(t,dt) {
      fill+=(goal-fill)*glide(dt);
      elephant.pose(0,0,.087+.074*Math.sin(t*.85)+fill*.491,t);
      shadow.scale.x=.84+fill*1.52;
      sprigs.update(5+Math.floor(fill*145),(o,i)=>{
        const h=i/150,r=(.56+.605*fill)*Math.sqrt(rnd(i+5))*(1-.67*h);
        o.position.set(r*Math.cos(i*2.39),h*1.61,.71*r*Math.sin(i*2.39));
        o.rotation.set(.79*(rnd(i)-.5),i*1.81,.76*(rnd(i+14)-.5));
        o.scale.setScalar(.79+.51*rnd(i+19));
        return ['#ffda78','#daffb5','#ffe6ab'][i%3];
      });
    }};
}
