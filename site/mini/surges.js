import * as THREE from 'three';
import { rnd, clamp } from '../worlds.js';
import { noise, join, orb } from '../clay.js';
import { glowTexture } from '../models.js';
import { ground, mood } from './growth.js';
import { tau } from './kit.js';
import { glide, tamed } from './flow.js';
import { surface, mix, paint, light } from './contour.js';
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
  let height=3.78,goal=height;
  return {width:7.7,height:7.7,dir:[0,2.1,10],halo:'#ff989c',
    set(n){goal=n ? .25+5.25*n/(n+71):3.78;},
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
// Een kies met vier knobbels op het kauwvlak en twee gebogen wortels.
function molar() {
  const ivory='#fff3d4',parts=[[orb(0,.1,0,.4,.31,.34),ivory]];
  for(const s of [-1,1]) {
    for(const z of [-1,1]) parts.push([orb(s*.16,.23,z*.133,.238,.206,.208,[0,0,0],10),'#fffae8']);
    parts.push([orb(s*.204,-.214,0,.145,.38,.153,[0,0,s*.22],10),'#ffe8c7']);
  }
  return join(parts);
}
function teeth(root,kit) {
  const {group,box,ball,disc,ring,rod,curve,solid,batch}=kit;
  const tray=group(root),metal='#b2cad5',dark='#526681',blue='#218da4';
  box(tray,dark,0,-.14,0,6.45,.31,4.52,.15);
  box(tray,metal,0,-.012,0,6.38,.22,4.46,.11);
  box(tray,'#456883',0,.08,-.42,6.08,.12,3.35,.055);
  box(tray,'#268b98',0,.119,-.42,5.97,.055,3.24,.024);
  box(tray,dark,0,.085,1.68,6.04,.1,.79,.05);
  box(tray,'#96bbc5',0,.112,1.68,5.98,.065,.71,.03);
  // Mondspiegel en een sonde in de langwerpige uitsparing vooraan.
  const tool=group(tray,0,.277,1.68);
  rod(tool,dark,[-2.63,0,0],[-.98,0,0],.112);
  rod(tool,blue,[-2.43,0,0],[-1.42,0,0],.12);
  for(let i=0;i<10;i++) rod(tool,metal,[-1.4+i*.038,0,0],[-1.38+i*.038,0,0],.12);
  rod(tool,metal,[-1,0,0],[-.36,.13,0],.052);
  const mirror=group(tool,-.14,.161,0);
  mirror.rotation.x=.46;
  disc(mirror,metal,0,0,0,.32,.052);
  ring(mirror,dark,0,.026,0,.291,.022).rotation.x=Math.PI/2;
  disc(mirror,'#e1faff',0,.035,0,.27,.016);
  rod(tool,blue,[1.15,0,0],[2.67,0,0],.114);
  for(let i=0;i<8;i++) rod(tool,metal,[1.14+i*.055,0,0],[1.16+i*.055,0,0],.12);
  curve(tool,metal,[[1.16,0,0],[.75,0,0],[.51,.045,-.13],[.43,.063,-.08],[.48,.065,.07]],.032);
  ball(tool,metal,2.67,0,0,.11);
  solid(tray);
  // Bij honderden kiezen blijft alleen het silhouet nog zichtbaar.
  const contour=new THREE.Shape();
  contour.moveTo(-.396,.25);
  for(const [x,y] of [[-.31,.412],[-.16,.437],[0,.358],[.16,.437],[.31,.412],[.396,.25],[.38,.02],[.265,-.54],[.173,-.566],[0,-.116],[-.173,-.566],[-.265,-.54],[-.38,.02]]) contour.lineTo(x,y);
  const small=join([[new THREE.ExtrudeGeometry(contour,{depth:.38,bevelEnabled:false}).translate(0,0,-.19),'#fff4d9']]);
  const large=molar(),enamel=batch(root,large,paint({roughness:.36}),780);
  const shadow=batch(root,new THREE.PlaneGeometry(1.34,1.85).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:'#032f4b',transparent:true,map:glowTexture(),depthWrite:false}),780);
  let count=-1;
  return {width:7.85,height:5.7,dir:[1.2,9,5],halo:'#5fe1db',
    set(n){
      const amount=Math.round(tamed(n||12,540,780));
      if(count===amount)return;
      count=amount;
      enamel.mesh.geometry=count>100?small:large;
      const cols=Math.ceil(Math.sqrt(count*2.23)),rows=Math.ceil(count/cols);
      const size=Math.min(1.45,5.7/Math.min(count,cols),2.49/rows);
      const pose=(o,i)=>{
        const j=Math.floor(i/cols),x=(i%cols-(Math.min(cols,count-j*cols)-1)/2)*size;
        o.position.set(x,.152,-.42+(j-(rows-1)/2)*1.18*size);
        o.scale.setScalar(size);
        o.rotation.y=.17*(rnd(i)-.5);
      };
      shadow.update(count,pose);
      enamel.update(count,(o,i)=>{
        pose(o,i);o.position.y+=size*(count>100 ? .19:.34);
        o.rotation.order='YXZ';o.rotation.x=Math.PI/2;
      });
    }};
}

export default [peregrine,geyser,teeth];
