// De eerste druk vliegt als een zwerm uit een groot open boek. Elk exemplaar is een los boek.
import * as THREE from 'three';
import { rnd, V, clamp } from '../worlds.js';
import { join, noise } from '../clay.js';
import { glowTexture } from '../models.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';
import { mood, ground, follow, species, tick } from './growth.js';

const NEAR=650, MAX=12000;

// Twee helften die om de rug scharnieren, als vleugels. wing zegt aan welke kant een punt zit.
function copy(fine) {
  const parts=[], wings=[];
  const add=(geo,color,wing)=>{ parts.push([geo,color]); for (let i=0; i<geo.attributes.position.count; i++) wings.push(wing); };
  for (const s of [-1,1]) {
    const slab=(w,h,d,x,z,color)=>add(new THREE.BoxGeometry(w,h,d).translate(s*x,0,z),color,s);
    slab(.6,.88,.035,.3,-.018,'#c62f3b');
    if (fine) {
      slab(.55,.82,.085,.285,.045,'#fff3d6');
      for (const y of [-.37,.37]) add(new THREE.BoxGeometry(.5,.025,.012).translate(s*.3,y,-.038),'#ffd564',s);
      for (const x of [.06,.54]) add(new THREE.BoxGeometry(.025,.75,.012).translate(s*x,0,-.038),'#ffd564',s);
      const star=new THREE.Shape(Array.from({length:10},(_,i)=>{ const a=tau*i/10, r=i%2?.075:.17; return new THREE.Vector2(Math.sin(a)*r,Math.cos(a)*r); }));
      add(new THREE.ShapeGeometry(star).rotateY(Math.PI).translate(s*.3,0,-.042),'#ffd564',s);
    } else add(new THREE.PlaneGeometry(.55,.82).translate(s*.285,0,.05),'#fff3d6',s);
  }
  if (fine) add(new THREE.CylinderGeometry(.045,.045,.88,7).translate(0,0,-.015),'#9c1f30',0);
  const geo=join(parts);
  geo.setAttribute('wing',new THREE.Float32BufferAttribute(wings,1));
  return geo;
}

// Alle plekken liggen op één trechter. Meer boeken betekent een grotere trechter, die uitgezoomd in beeld blijft.
const place=i=>{
  const q=Math.sqrt(i+.9)*(.93+.14*rnd(i*3)), a=i*2.39996+.5;
  return V(Math.sin(a)*q*.5,q*.86,Math.cos(a)*q*.5);
};
function swarm(from,to) {
  const m=new THREE.Matrix4(), look=new THREE.Matrix4(), turn=new THREE.Quaternion(), roll=new THREE.Quaternion(), up=V(0,1,0), one=V(1,1,1), zero=V();
  return Array.from({length:to-from},(_,k)=>{
    const i=k+from, p=place(i), out=V(p.x,-.38*Math.hypot(p.x,p.z),p.z).normalize();
    look.lookAt(zero,out,up); turn.setFromRotationMatrix(look);
    roll.setFromEuler(new THREE.Euler((rnd(i+3)-.5)*.7,(rnd(i+7)-.5)*.8,(rnd(i+11)-.5)*1.3));
    const s=.92+.24*rnd(i+5);
    return [i,m.compose(p,turn.multiply(roll),one.clone().multiplyScalar(s)).clone(),['#ffffff','#fff0e0','#ffe3ea'][i%3]];
  });
}

function openBook(parent,kit,signs) {
  const { group,box,mesh,rod,solid,sign }=kit, book=group(parent), parts=group(book);
  for (const s of [-1,1]) {
    box(parts,'#a3263a',s*1.02,-.06,0,2.08,.1,2.6,.04);
    for (const z of [-1.1,1.1]) for (const x of [1.9]) box(parts,'#ffd564',s*x,-.05,z,.3,.13,.42,.05);
  }
  rod(parts,'#7d1b2e',[0,-.07,-1.3],[0,-.07,1.3],.1);
  solid(parts);
  for (const s of [-1,1]) {
    // Een stapel bladzijden die naar de rug toe opbolt.
    const pos=[], index=[], N=18;
    for (let i=0; i<=N; i++) {
      const k=i/N, x=s*k*1.93, y=.04+.36*Math.sin(Math.PI*Math.min(1,k*.92+.07))**.8*(1-.45*k);
      pos.push(x,y,-1.2, x,y,1.2, x,0,1.2);
      if (i<N) { const a=i*3; s>0?index.push(a,a+1,a+3,a+1,a+4,a+3,a+1,a+2,a+4,a+2,a+5,a+4):index.push(a,a+3,a+1,a+1,a+3,a+4,a+1,a+4,a+2,a+2,a+4,a+5); }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); geo.setIndex(index);
    const flat=geo.toNonIndexed(); flat.computeVertexNormals();
    mesh(book,flat,new THREE.MeshStandardMaterial({color:'#f3e0b8',roughness:.8,side:THREE.DoubleSide,emissive:'#7a4a10',emissiveIntensity:.18}));
  }
  // Op het startscherm staat op elke bladzijde een rekenteken, gedrukt als een grote beginletter.
  if (signs) for (const [s,mark] of [[-1,'+'],[1,'×']]) {
    const page=group(book,s*1.0,.345,-.35); page.rotation.z=-s*.13;
    const ink=sign(page,'#c08a52',mark,0,0,0,.42,.008); ink.rotation.set(-Math.PI/2,0,s<0?.24:.04); ink.scale.y=1.4;
  }
  return book;
}

export function firstPrint(root,kit,item) {
  mood(root,{sky:1.3,key:2.6,rim:2.6,groundColor:'#a0672f',from:[-5,8,8]});
  const floor=kit.group(root,0,-3.25,0), dark=new THREE.Color('#3a2a9e'), light=new THREE.Color('#5a44c4'), tone=new THREE.Color();
  ground(floor,{rx:8,rz:5.5,fade:.7,color:(x,z)=>tone.copy(dark).lerp(light,noise(x,2,z)).lerp(new THREE.Color('#e08a4a'),.5*Math.exp(-(x*x+z*z*1.6)/5))});
  const book=openBook(kit.group(floor,0,.14,.2),kit,item.signs);
  const lamp=new THREE.PointLight('#ffc46a',11,9,1.5);
  lamp.position.set(0,1.1,.3); floor.add(lamp);
  const shine=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color:'#ffb84d',transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false}));
  shine.position.set(0,.85,.1); shine.scale.set(4.6,3.4,1); floor.add(shine);
  const flock=kit.group(floor,0,.62,.2), head='attribute float wing;';
  const body=`float bend=wing*(.42+.3*sin(time*2.6+order*1.9));
    float co=cos(bend),si=sin(bend);
    transformed.xz=vec2(transformed.x*co-transformed.z*si,transformed.x*si+transformed.z*co);`;
  const near=species(flock,copy(true),swarm(0,NEAR),{body,head,glow:.12,material:{side:THREE.DoubleSide}});
  let rest=null;
  const sparks=kit.batch(floor,new THREE.OctahedronGeometry(1,0),kit.flat('#ffe08a'),60);
  const copies=follow(5);
  let zoom=1.7, first=true, turn=0;
  return {
    height:7.5,width:6.9,dir:[.5,2.1,10],look:[0,-.05,0],halo:'#b58aff',
    set:n=>copies.set(n),
    update(t,dt) {
      tick(t);
      const n=copies.step(dt), k=dt&&!first?1-Math.exp(-dt*6):1, few=Math.min(n,MAX);
      if (few>NEAR&&!rest) rest=species(flock,copy(false),swarm(NEAR,MAX),{body,head,glow:.12,material:{side:THREE.DoubleSide}});
      near.show(n); rest?.show(n);
      const size=Math.log10(Math.max(1,n)), high=2.1+.95*Math.min(2.7,size)+.27*Math.max(0,size-2.7);
      const goal=Math.min(1.75,high/(.86*Math.sqrt(few+.9)+.5));
      zoom+=(goal-zoom)*k; first=false;
      flock.scale.setScalar(zoom);
      turn+=dt*.12; flock.rotation.y=turn;
      flock.position.y=.62+.05*Math.sin(t*.8);
      book.rotation.y=-.12+.04*Math.sin(t*.4);
      shine.material.opacity=.55+.07*Math.sin(t*1.3);
      sparks.update(60,(o,i)=>{
        const q=(rnd(i)+t*(.05+.05*rnd(i+5)))%1, a=i*2.4+t*.35, r=.3+2.3*q*(.5+rnd(i+9));
        o.position.set(Math.sin(a)*r,.4+q*6,Math.cos(a)*r); o.rotation.y=t+i;
        o.scale.setScalar(.055*Math.sin(Math.PI*clamp(q))*(.5+rnd(i+2)));
      });
    },
  };
}
