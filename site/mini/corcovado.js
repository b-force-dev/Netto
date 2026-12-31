// De Corcovado, met de baai en de Suikerbroodberg in de diepte.
import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { Clay, noise } from '../clay.js';
import { skull } from './anatomy.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { paint, surface, mix, light } from './contour.js';

const stone='#e7e4cc',shade='#c6c7b9';
function carving(kit,statue) {
  const {group,mesh,ball,curve,solid}=kit;
  const head=group(statue,0,2.264,.138);
  head.rotation.x=.175;
  const clay=skull(new Clay(stone,.013),{jaw:1.04,nose:1.12,brow:1.28});
  clay.ball([0,-.091,.056],[.046,.048,.036],{k:.019,c:shade})
    .ball([0,.045,-.022],[.084,.089,.091],{k:.017,c:shade})
    .limb([.067,.06,-.015],[.092,-.142,-.047],.027,.049,{both:true,k:.021,c:shade})
    .limb([.059,-.035,.051],[.029,-.104,.063],.012,.025,{both:true,k:.013,c:shade});
  mesh(head,clay.build({cell:.006,box:[-.155,-.201,-.16,.155,.16,.151],shade:.88}),paint());
  const trim=group(head);
  for(const s of [-1,1]) {
    ball(trim,shade,.031*s,.003,.075,.016,.006,.007);
    for(let i=0;i<4;i++) curve(trim,i%2?stone:shade,[[.008*s,.112,.041-i*.017],[.075*s,.064,.03-i*.014],[.087*s,-.031,.014-i*.016],[.115*s,-.126,-.012-i*.012]],.008);
  }
  solid(trim);
  head.scale.setScalar(2.42);
}

function rio(root,kit) {
  const {group,mesh,ball,batch}=kit;
  root.parent.fog=new THREE.FogExp2('#80c2d6',.023);
  const bay=group(root,0,-4.88,-9);
  mesh(bay,surface(80,60,(u,v)=>[(u-.5)*53,0,13-v*39],(u,v,x,y,z)=>mix('#00668c','#40b9b1',noise(x*.51,2,z*.56))),paint());
  const hill=(x,z,r,h,k)=>{
    const g=surface(62,34,(u,v)=>{
      const a=tau*u,d=r*(1-v**(k?4:1.45))**.61*(1+.082*Math.cos(a*5+v*3)+.04*Math.sin(13*a));
      return [Math.sin(a)*d+v*.45,h*v-.065+.125*noise(Math.sin(a)*3,v*7,Math.cos(a)*3+x),Math.cos(a)*d*.74];
    },(u,v,x,y,z)=>{
      const grain=noise(x*5,y*4,z*5);
      if(k&&v>.21&&v<.87+.15*grain)return mix('#65555d','#b19276',noise(x*5,y*.7,z*3));
      return mix('#123f39','#6a9241',grain);
    });
    mesh(bay,g,paint(),x,0,z);
  };
  hill(4.62,-2.7,1.47,4.19,true);
  hill(3.54,-1.47,1.25,1.99);
  hill(-7.68,-3.18,3.97,2.38);
  for(let i=0;i<12;i++)hill((rnd(i)-.5)*39,-13-rnd(i+7)*9,3+rnd(i+5)*4,1.2+rnd(i+17)*2.6);
  const coast=x=>3.37+1.86*Math.sin(x*.71);
  mesh(bay,surface(120,12,(u,v)=>{
    const x=(u-.5)*31;
    return [x,.035,coast(x)-.75+v*8];
  },(u,v)=>v<.09?'#ffe5be':'#4d8668'),paint());
  const city=batch(bay,new THREE.BoxGeometry(), '#ffffff',950);
  city.update(950,(o,i)=>{
    const x=(i%95-47)*.231,z=coast(x)+Math.floor(i/95)*.249;
    const h=.085+.85*rnd(i)**3;
    o.position.set(x,h/2,z);
    o.scale.set(.09+.11*rnd(i+1),h,.18);
    return ['#e9ddd3','#e5aa84','#aac4ca','#ffefd9'][i%4];
  });
  const sails=batch(bay,new THREE.ConeGeometry(.055,.218,3),kit.flat('#fff5d5'),42);
  sails.update(42,(o,i)=>{o.position.set((rnd(i)-.5)*14,.115,1-rnd(i+20)*9);});
  ball(root,kit.flat('#fff3bf'),-4.92,2.77,-9,.82);
  light(root,'#ffd688',-4.92,2.77,-8,6);
}

function sleeve(kit,parent,s) {
  const {group,mesh,ball,rod,solid}=kit;
  const arm=group(parent,s*.36,1.688,0),hand=group(parent,0,1.704,0);
  mesh(arm,surface(80,34,(u,v)=>{
    const a=u*tau,h=.662-.356*v+.038*Math.sin(5*v);
    const fold=.023*Math.cos(8*a+v*2)+.016*Math.cos(11*a-v*4);
    return [s*v,.208-h+Math.cos(a)*(h+fold)+.021*v,Math.sin(a)*(.256-.047*v+fold)];
  },(u,v)=>mix(stone,shade,.34+.21*Math.cos(u*8*tau-v*2))),paint());
  const cuff=group(arm,.991*s,-.073,0);
  ball(cuff,'#b3b1a6',0,0,0,.03,.289,.227);
  ball(cuff,stone,.01*s,.072,0,.049,.182,.169);
  solid(cuff);
  ball(hand,stone,s*.145,.03,.005,.209,.118,.089);
  for(let j=0;j<4;j++) {
    const y=.114-j*.057,x=.471-.026*(j-1)**2;
    rod(hand,stone,[.217*s,y,.005],[x*s,y+.025,.027],.031);
    ball(hand,stone,x*s,y+.025,.027,.031);
  }
  rod(hand,stone,[.118*s,.093,.047],[.241*s,.217,.078],.038);
  ball(hand,stone,.241*s,.217,.078,.038);
  solid(hand);
  return size=>{arm.scale.x=size;hand.position.x=s*(.355+size);};
}

export function corcovado(root,kit,item) {
  mood(root,{keyColor:'#ffedc8',rimColor:'#fff2d6',key:2.86,sky:1.26});
  rio(root,kit);
  const {mesh,group,box,disc,solid,sign,curve,ball}=kit;
  const statue=group(root),base=group(statue);
  mesh(root,surface(84,38,(u,v)=>{
    const a=u*tau,r=1.14+(1-v)**.81*(3.74+.4*Math.sin(a*7));
    return [Math.sin(a)*r,-5+v*2.34+.121*noise(Math.sin(a)*4,v*21,Math.cos(a)*4),Math.cos(a)*r];
  },(u,v,x,y,z)=>mix('#254439','#99aa4b',noise(x*5,y*4,z*4))),paint());
  // De bergtop loopt door tot onder de voet, ook als het beeld klein is.
  mesh(root,surface(60,14,(u,v)=>{
    const a=u*tau,r=1.22*(1-v);
    return [Math.sin(a)*r,-2.72+.05*Math.sin(v*Math.PI/2)+.121*(1-v)*noise(Math.sin(a)*4,21,Math.cos(a)*4),Math.cos(a)*r];
  },(u,v,x,y,z)=>mix('#5d7a3c','#c2b184',clamp(v*1.5-.2+.4*noise(x*5,2,z*5)))),paint());
  disc(base,'#6d6651',0,-2.698,0,1.34,.174,1.238,36);
  for(const [w,y,h,c] of [[2.28,-2.61,.192,'#a49485'],[1.93,-2.47,.128,'#685c52'],[1.636,-2.186,.517,'#827567'],[1.81,-1.89,.12,shade],[1.68,-1.794,.08,stone]]) box(base,c,0,y,0,w,h,w*.72,.034);
  for(let i=0;i<11;i++) box(base,'#a28d7e',.147*(i-5),-2.182,.592,.113,.468,.024);
  if(item.signs) {
    sign(base,'#d7c3a5','+',-.297,-2.152,.617,.171);
    sign(base,'#d7c3a5','=',.297,-2.152,.617,.168);
  }
  const robe=surface(148,68,(u,v)=>{
    const a=u*tau,r=.722-.31*v+.179*clamp((v-.7)*5)-.38*clamp((v-.946)*18);
    const fold=.051*Math.cos(14*a+.93*v)+.019*Math.cos(21*a-2*v);
    return [Math.sin(a)*(r+fold),-1.773+3.717*v,Math.cos(a)*(.446-.12*v+fold)+.019];
  },(u,v)=>mix(stone,'#a2a3a2',.08+.085*Math.cos(14*u*tau+v)));
  mesh(statue,robe,paint());
  disc(base,stone,0,1.978,0,.221,.481,.173);
  for(const s of [-1,1]) {
    curve(base,shade,[[.45*s,1.842,.167],[.372*s,1.663,.357],[.225*s,1.544,.395],[0,1.492,.405]],.028);
    curve(base,stone,[[.443*s,1.856,.19],[.372*s,1.689,.357],[.222*s,1.571,.396],[0,1.514,.41]],.024);
    ball(base,stone,s*.15,-1.712,.421,.123,.066,.192);
  }
  solid(base);
  carving(kit,statue);
  for(const s of [-1,1])sleeve(kit,statue,s)(1.3);
  let size=.56,goal=size;
  return {width:7.94,height:7.05,dir:[.96,2.38,10],halo:'#ffe9a8',
    set(n){goal=n ? 1.33*n/(n+17):.56;},
    update(t,dt){
      size+=(goal-size)*glide(dt);
      statue.scale.setScalar(size);
      statue.position.y=-2.78*(1-size);
      statue.rotation.y=.041*Math.sin(t*.38);
    }};
}
