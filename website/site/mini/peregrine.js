import * as THREE from 'three';
import { retreat } from './haze.js';
import { rnd, clamp } from '../worlds.js';
import { noise, join } from '../clay.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { hull, surface, paint, mix, light } from './contour.js';

const cap='#172235', cream='#f6e1bb', gold='#ffb622';
function plumage(u,v,x,y,z) {
  const a=Math.abs(u-.5)*2;
  const edge=.56+.07*Math.sin(x*3)+.025*Math.cos(x*16);
  const mask=x<-1.95 || (x<-1.05 && (a>.58 || (x< -1.64+y*.15+.064*Math.sin(y*12) && a>.145+.1*Math.cos(x*13))));
  if(mask && y>-.26+.1*(x+1.6)) return cap;
  if(a>edge) return mix('#354761','#1b293e',.4+.3*Math.cos(v*120));
  const stripes=Math.cos(x*31+Math.cos(a*39)*1.05);
  return mix(cream,'#473f3e',clamp((stripes-.12)*3)*clamp((x+1.48)*1.55)*(.42+.96*a));
}

export function peregrine(root,kit,item) {
  const {group,mesh,ball,curve,solid,sign,batch}=kit;
  mood(root,{keyColor:'#ffe5c0',rimColor:'#a5e8ff',key:3.1});
  root.parent.fog=new THREE.FogExp2('#9ad9ef',.029); retreat(root.parent,13);
  const dive=group(root),bird=group(dive),detail=group(bird);
  bird.rotation.y=.46;
  bird.rotation.x=-.04;
  mesh(bird,hull([[-2.2,.03,.04],[-2.09,.12,.35],[-1.79,.16,.53],[-1.48,.13,.56],[-1.17,.03,.57],[-.65,-.05,.72,.69],[-.1,-.03,.73,.68],[.74,.01,.58,.54],[1.54,.06,.33],[2,.06,.12],[2.12,.06,.01]],plumage,225,112),paint());
  // Wasneus en de donkere haak aan het uiteinde van de bovensnavel.
  ball(detail,gold,-2.14,.055,0,.24,.18,.27);
  mesh(detail,hull([[-2.62,-.22,.01],[-2.58,-.06,.105,.08],[-2.48,.038,.15,.13],[-2.31,.074,.134,.192],[-2.2,.05,.09,.16]]),'#303345');
  ball(detail,'#846040',-2.27,-.095,0,.216,.063,.151);
  for(const s of [-1,1]) {
    ball(detail,cap,-2.22,.103,s*.244,.052,.033,.02);
    const eye=group(detail,-1.89,.216,s*.466);
    eye.rotation.y=-s*.37;
    ball(eye,gold,0,0,0,.178,.169,.049);
    ball(eye,'#38241d',0,.007,s*.025,.147,.143,.062);
    ball(eye,'#0e111c',-.024,.008,s*.058,.112,.12,.044);
    ball(eye,'#fffdf2',-.073,.058,s*.097,.03);
    curve(eye,cap,[[-.19,.084,0],[-.08,.136,s*.037],[.09,.163,s*.04],[.27,.12,0]],.043);
    // Schouder, handpennen en twee overlappende rijen dekveren.
    const wing=group(bird,0,0,s*.48);
    wing.rotation.x=s*.38;
    const feather=(x,y,z,len,w,tilt,c)=>{
      const geo=surface(18,6,(u,v)=>{
        const h=(v-.5)*2,r=w*Math.pow(Math.sin(Math.PI*u),.58);
        return [x+len*u,y+tilt*u+r*h+.14*Math.sin(Math.PI*u),s*(z+.05*(1-h*h)+.08*Math.sin(u*Math.PI))];
      },(u,v)=>mix(c,'#a4b0ba',v>.9||u>.94?.29:v===.5?.14:0));
      return geo;
    };
    const pieces=[];
    for(let i=0;i<8;i++) pieces.push(feather(-.48+i*.09,.24-i*.107,.06-i*.012,3.38-i*.21,.19,.2-i*.025,i%2?'#25344a':'#192637'));
    for(let j=0;j<3;j++) for(let i=0;i<9;i++) {
      const k=i/8;
      pieces.push(feather(-.98+.54*k*k,.25-k*.86,.11+j*.055-.08*k,2.38-j*.54-.54*k,.22-j*.017,.19-.12*k,['#40536b','#53657c','#64768a'][j]));
    }
    mesh(wing,join(pieces.map(g=>[g])),paint());
  }
  for(let i=-3;i<=3;i++) {
    const f=group(detail,1.45,-.08,i*.047);
    f.rotation.y=-i*.059;
    ball(f,i%2?'#36445a':'#4b5c72',.91,0,0,.98-.03*Math.abs(i),.079,.128);
    for(let j=0;j<4;j++) ball(f,'#243246',1.04+j*.205,.008,0,.053,.077-j*.008,.12-j*.009);
  }
  if(item.signs) {
    sign(detail,'#aab5bd','+',-.05,.14,.86,.163);
    sign(detail,'#93a0b0','=',.37,.18,.87,.152);
  }
  solid(detail);
  const sun=kit.flat('#ffedbf'); sun.fog=false;
  ball(root,sun,-3.15,2.4,-5,1.03);
  light(root,'#ffd991',-3.15,2.4,-3.85,7);
  for(let j=0;j<3;j++) {
    const geo=surface(122,40,(u,v)=>{
      const x=(u-.5)*32, r=noise(1.7*x,4*v,j)+.35*noise(x*5,v*9,8);
      const h=1.6*Math.sin(x*.72+j*2)+r*.86+Math.abs(x)*.19;
      return [x,h-2.12-j*1.63-(1-v)*10,-18+j*5.25+.54*r+.23*Math.cos(v*26+x)];
    },(u,v,x,y)=>mix('#293553','#c98055',clamp((y+3)*.22+.33*noise(x*3,y*8,1))));
    mesh(root,geo,paint());
  }
  const air=batch(dive,new THREE.SphereGeometry(1,6,4),new THREE.MeshBasicMaterial({color:'#e4faff',transparent:true,opacity:.46,depthWrite:false}),38);
  let speed=.3,target=speed,shift=0;
  return {width:6.5,height:6.6,dir:[0,0,9],halo:'#ffc091',
    set(n){ target=n?n/(n+235):.3; },
    update(t,dt){
      speed+=(target-speed)*glide(dt);
      dive.rotation.z=.06+speed*1.33;
      bird.position.set(-.31,.062*Math.sin(t*1.9),0);
      shift=(shift+dt*(.65+speed*9))%9;
      air.update(9+Math.floor(speed*29),(o,i)=>{
        o.position.set((rnd(i)*9+shift)%9-4.5,(i%2?1:-1)*(.89+rnd(i+75)*2.8),-1-rnd(i+40)*2);
        o.scale.set(.045+speed**2*.56,.009,.009);
      });
    }};
}
