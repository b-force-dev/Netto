import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { surface, paint, mix, light } from './contour.js';

export function alcatraz(root,kit) {
  const {group,mesh,box,ball,rod,disc,ring,batch,solid,flat}=kit;
  mood(root,{keyColor:'#a0c8ff',rimColor:'#92c4ff',key:1.75,sky:.64,rim:2.55});
  const island=group(root,0,-1.49,0),buildings=group(island);
  mesh(island,surface(148,116,(u,v)=>{
    const x=(u-.5)*43,z=9-37*v;
    return [x,.018*Math.sin(z*12+x*2)+.014*Math.cos(x*7-z*6),z];
  },(u,v,x,y,z)=>mix('#081540','#145478',.45+.32*Math.sin(x*2+z*13)+y)),paint({roughness:.27}));
  const rock=surface(148,43,(u,v)=>{
    const a=tau*u,x=Math.sin(a),z=Math.cos(a);
    const r=(1-.31*v**2.5)*(.96+.085*noise(x*7,v*4,z*7)+.035*Math.cos(17*a));
    return [4.57*x*r,.957*v-.1+.13*noise(x*4,v*5,z*5),2.46*z*r];
  },(u,v,x,y,z)=>mix(v>.86?'#34483e':'#433741','#a79c89',.68*noise(x*3,11*y,z*3)));
  mesh(island,rock,paint({flatShading:true}));
  const wall='#c7b992',roof='#434453',rim='#ede3c5';
  disc(buildings,'#585a4c',0,.865,0,3.54,.254,3.34).scale.z=.547;
  // Het cellenblok en de lichtstraten op het platte dak.
  const house=group(buildings,-.12,.969,-.24);
  house.scale.y=1.38;
  box(house,wall,0,.554,0,4.648,1.108,1.592);
  box(house,roof,0,1.113,0,4.764,.084,1.706);
  for(const z of [-.47,0,.47]){
    box(house,'#797578',0,1.208,z,4.195,.172,.252);
    box(house,rim,0,1.304,z,4.254,.038,.287);
  }
  for(const y of [.032,.296,.542,.789,1.058])box(house,rim,0,y,.796,4.68,.041,.045);
  for(const x of [-2.26,-1.41,-.49,.49,1.41,2.26])box(house,rim,x,.56,.817,.073,1.062,.07);
  // Watertoren op een open stalen onderstel.
  for(const s of [-1,1]) for(const k of [-1,1]) {
    const x=-2.726+s*.292,z=-.24+.302*k;
    rod(buildings,roof,[x,.856,z],[x,2.223,z],.043);
    rod(buildings,'#757888',[x,.998,z],[-2.726-s*.292,2.07,z],.024);
  }
  disc(buildings,'#a89989',-2.726,2.442,-.24,.473,.81);
  disc(buildings,roof,-2.726,2.937,-.24,.505,.188,.034);
  for(const y of [2.089,2.738,2.839])ring(buildings,roof,-2.726,y,-.24,.473,.023).rotation.x=Math.PI/2;
  for(let i=0;i<5;i++){
    box(buildings,wall,i*.677-1.42,.911,1.364,.647,.582,.413);
    box(buildings,roof,i*.677-1.42,1.217,1.364,.69,.038,.445);
    for(let j=0;j<3;j++)box(buildings,'#242334',i*.677-1.615+j*.183,1.092,1.58,.12,.166,.024);
  }
  const tower=group(buildings,2.51,.904,.69);
  disc(tower,rim,0,1.19,0,.223,2.38,.142,9);
  disc(tower,roof,0,2.367,0,.264,.117);
  disc(tower,roof,0,2.813,0,.247,.213,.023);
  for(let i=0;i<8;i++){
    const x=.18*Math.sin(i*tau/8),z=.18*Math.cos(i*tau/8);
    rod(tower,roof,[x,2.396,z],[x,2.76,z],.018);
  }
  solid(buildings);
  disc(island,flat('#fff2b0'),2.51,3.47,.69,.179,.311);
  const beam=light(island,'#ffc466',2.51,3.47,.92,2.16);
  ball(root,flat('#e5efff'),-4.96,2.113,-9,.926);
  light(root,'#8ebeff',-4.96,2.113,-7.75,7);
  const windows=[];
  for(let row=0;row<4;row++) {
    for(let j=0;j<30;j++)windows.push([-.12+(j%6-2.5)*.136+(Math.floor(j/6)-2)*.914,1.143+row*.251,.562,0]);
    for(let j=0;j<9;j++)windows.push([2.211,1.143+row*.251,-.904+j*.167,Math.PI/2]);
  }
  const bars=group(island);
  for(const p of windows){
    p[1]=.969+(p[1]-.969)*house.scale.y;
    const [x,y,z,turn]=p;
    const frame=group(bars,x,y,z);
    frame.rotation.y=turn;
    box(frame,roof,0,.033,.015,.11,.013,.012);
  }
  solid(bars);
  const order=p=>rnd(p[0]+p[1]*9+p[2]);
  windows.sort((a,b)=>order(a)-order(b));
  const panes=batch(island,new THREE.BoxGeometry(.104,.232,.019),flat('#ffffff'),windows.length);
  const sparkles=batch(island,new THREE.SphereGeometry(1,6,4),flat('#a0dbfa'),165);
  return {width:6.3,height:5.7,dir:[2.98,2.33,10],look:[-.096,.106,0],halo:'#6d9cff',
    set(n) {
      const on=n?Math.max(1,Math.round(windows.length*n/(n+232))):17;
      panes.update(windows.length,(o,i)=>{
        const [x,y,z,turn]=windows[i];
        o.position.set(x,y,z);o.rotation.y=turn;
        return i<on?['#ffbf63','#ffedaa','#ffc274'][i%3]:'#101730';
      });
    },
    update(t) {
      beam.material.opacity=.58+.27*Math.cos(t*1.72);
      sparkles.update(165,(o,i)=>{
        const x=i%3?(rnd(i)-.5)*14:-2.36+rnd(i)*1.78;
        o.position.set(x,.028+.019*Math.sin(i+t*2),i%3?rnd(i+98)*14-9:2.12+rnd(i+5)*3.9);
        o.scale.set(.088+.077*Math.sin(i+t*.6),.007,.019);
      });
    }};
}
