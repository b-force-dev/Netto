import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { board } from './dayboard.js';
import { hull, paint, mix, light, surface } from './contour.js';

const red='#ca3529',ivory='#fff3d4',rubber='#262331',glass='#244659',metal='#a4b4c1';
function wheel(parent,kit,x,y,z,r) {
  kit.disc(parent,rubber,x,y,z,r,.092).rotation.x=Math.PI/2;
  kit.disc(parent,metal,x,y,z,r*.562,.106).rotation.x=Math.PI/2;
  kit.disc(parent,'#545566',x,y,z,r*.254,.114).rotation.x=Math.PI/2;
}

function cessna(root,kit) {
  const {group,mesh,box,ball,plate,rod,solid}=kit;
  const craft=group(root,-.18,.783,0),body=group(craft),prop=group(craft,-1.978,.008,0);
  mesh(craft,hull([[-1.935,0,.048],[-1.826,.012,.215,.257],[-1.144,0,.279,.313],[-.654,.041,.396,.351],[-.124,.043,.402,.349],[.584,.019,.285,.28],[1.761,.047,.124,.142],[2.491,.117,.072,.077],[2.59,.131,.01]],(u,v,x,y)=>Math.abs(y-.02*x+.084)<.066||x< -1.65?red:ivory),paint());
  for(const s of [-1,1]) {
    const wing=group(body,-.45,.461,0);
    wing.rotation.x=-s*.038;
    box(wing,ivory,0,0,1.486*s,.949,.113,2.994,.055);
    box(wing,red,0,0,2.973*s,.934,.116,.235,.05);
    box(wing,'#bdbaa9',.283,.057,s*1.98,.017,.007,1.976);
    rod(body,ivory,[-.638,-.216,s*.226],[-.55,.492,s*1.876],.035);
    rod(body,metal,[-.243,-.233,s*.194],[-.113,-.673,s*.584],.04);
    wheel(body,kit,-.1,-.688,.588*s,.147);
    const windows=group(body,0,0,s*.318);
    plate(windows,glass,[[-1.021,.061],[-.784,.359],[-.418,.359],[-.382,.061]],.066,.017);
    plate(windows,glass,[[-.301,.06],[-.338,.359],[-.07,.359],[.249,.063]],.055,.016);
    rod(body,red,[-.37,-.011,.353*s],[-.228,-.011,.353*s],.012);
    box(body,ivory,2.212,.063,s*.562,.636,.079,1.149,.033);
    box(body,red,2.212,.063,s*1.117,.635,.083,.163,.032);
  }
  box(body,glass,-1.022,.308,0,.453,.043,.601,.015).rotation.z=.578;
  plate(body,ivory,[[1.734,.086],[2.256,.929],[2.552,.929],[2.598,.112]],.078,.027);
  plate(body,red,[[2.133,.674],[2.238,.828],[2.566,.828],[2.566,.674]],.088,.016);
  rod(body,metal,[-1.509,-.153,0],[-1.41,-.68,0],.035);
  wheel(body,kit,-1.419,-.688,0,.137);
  ball(body,red,-1.989,0,0,.172,.143,.143);
  for(const s of [-1,1]) {
    ball(prop,rubber,0,s*.458,0,.037,.459,.067);
    ball(prop,'#ffb934',0,s*.88,0,.031,.067,.053);
  }
  solid(body); solid(prop);
  return t=>{prop.rotation.x=18*t+.42;};
}

function tanker(root,kit) {
  const {group,box,disc,rod,ball,solid}=kit;
  const g=group(root,.316,-2.14,.86),cab='#e29728';
  box(g,rubber,0,.248,0,2.476,.191,.721,.052);
  box(g,cab,-.793,.49,0,.929,.461,.834,.092);
  box(g,cab,-.614,.743,0,.606,.533,.798,.094);
  box(g,glass,-.618,.812,0,.628,.261,.804,.062);
  box(g,metal,-1.25,.285,0,.113,.156,.921,.022);
  for(let i=0;i<7;i++)box(g,rubber,-1.26,.529,(i-3)*.057,.039,.219,.034);
  for(const s of [-1,1]){
    for(const x of [-.909,.843])wheel(g,kit,x,.214,s*.407,.212);
    ball(g,ivory,-1.233,.537,s*.306,.058,.081,.081);
    box(g,cab,-.613,.817,s*.398,.05,.266,.026);
  }
  disc(g,ivory,.559,.686,0,.365,1.432).rotation.z=Math.PI/2;
  for(const x of [.004,1.092])disc(g,red,x,.686,0,.37,.075).rotation.z=Math.PI/2;
  disc(g,metal,.516,1.078,0,.143,.091);
  rod(g,metal,[.516,1.097,0],[.516,1.291,0],.049);
  solid(g);
  const days=board(),sign=group(g,.52,.86,.47);
  box(sign,'#8d3a20',0,0,-.03,1.76,1.12,.05);
  const face=new THREE.Mesh(new THREE.PlaneGeometry(1.66,1.035),new THREE.MeshBasicMaterial({map:days.map,toneMapped:false}));
  sign.add(face);
  return days;
}

// Vliegtuig en tankwagen blijven naast elkaar. Alleen de weg en het licht lopen door.
export function endurance(root,kit) {
  const {group,mesh,box,ball,curve,batch}=kit;
  const propeller=cessna(root,kit);
  const days=tanker(root,kit);
  curve(root,rubber,[[.832,-.854,.86],[1.065,-.512,.85],[1.1,.014,.693],[.84,.36,.594],[.187,.578,.236]],.031);
  const road=group(root,0,-2.14,.86);
  box(road,'#52434a',0,-.076,0,25,.15,2.54);
  for(const s of [-1,1]) box(road,'#e1c090',0,.007,s*1.072,25,.012,.044);
  blot(road,1.88,.84,'#210f25',.81,.014);
  mesh(root,surface(120,72,(u,v)=>{
    const x=(u-.5)*36,z=7-34*v,h=Math.max(0,Math.abs(z-.86)-1.2);
    return [x,-2.211+h*.161*noise(x*.51,2,z*.44),z];
  },(u,v,x,y,z)=>mix('#b95832','#ffc168',noise(x,1,z*4))),paint());
  const marks=batch(road,new THREE.BoxGeometry(.78,.013,.067),'#ffdd9c',14);
  const sun=ball(root,kit.flat('#ffdd8e'),1.4,.67,-28,1.67);
  const halo=light(root,'#ff9956',1.02,.67,-26,13);
  const moon=ball(root,kit.flat('#d3e2ff'),17.7,2.64,-28,1.51);
  mood(root,{keyColor:'#ffe5c4',rimColor:'#ffd582'});
  const [sky,key,rim]=root.parent.children.filter(o=>o.isLight);
  let speed=.39,goal=speed,phase=0,offset=0;
  return {width:8,height:6.42,dir:[-4.26,2.11,10],halo:'#ffaf87',
    set(n){days.show(n);goal=n?n/(n+51):.39;},
    update(t,dt) {
      speed+=(goal-speed)*glide(dt);
      phase=t?phase+dt*(.148+speed*1.34):0;
      const a=phase+speed*4.8-1.72,day=.5+.5*Math.cos(a);
      sky.intensity=.55+day*1.06;key.intensity=.36+day*2.83;rim.intensity=1.62+day*.69;
      root.parent.background.copy(mix('#101744','#8b566d',day));
      sun.position.y=-4.94+day*8.01;
      halo.position.y=sun.position.y;
      moon.position.y=4.1-day*8.01;
      sun.visible=halo.visible=day>.5;
      moon.visible=day<=.5;
      offset=t?(offset+dt*2.94)%1.61:0;
      marks.update(14,(o,i)=>{o.position.set((i-7)*1.61+offset,.01,.785);});
      propeller(t);
    }};
}
