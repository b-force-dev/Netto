import * as THREE from 'three';
import { watch, needle } from '../scenery.js';
import { matte, blot } from '../studio.js';
import { V, calm, clamp } from '../worlds.js';
import { tau } from './kit.js';

// Een afgeknotte twintigvlakbol. De vijfhoeken en zeshoeken bollen elk iets op.
export function matchBall() {
  const shape=new THREE.IcosahedronGeometry(1,0), points=shape.attributes.position;
  const corners=[],faces=[],seen=new Map();
  function corner(i){
    const p=V().fromBufferAttribute(points,i), key=p.toArray().join();
    if (!seen.has(key)) {
      seen.set(key, corners.length);
      corners.push({p, neighbours:new Set()});
    }
    return seen.get(key);
  }
  const along=(a,b)=>corners[a].p.clone().lerp(corners[b].p,1/3).normalize();
  for(let i=0;i<points.count;i+=3) {
    const ids=[corner(i),corner(i+1),corner(i+2)], face=[];
    ids.forEach((a,k)=>{
      const b=ids[(k+1)%3];
      corners[a].neighbours.add(b);
      corners[b].neighbours.add(a);
      face.push(along(a,b),along(b,a));
    });
    faces.push([face,'#fff9e9']);
  }
  corners.forEach(({p,neighbours},i)=>{
    const x=V().crossVectors(p,V(0,1,0)).normalize(),y=V().crossVectors(p,x);
    const loop=[...neighbours].map(j=>along(i,j));
    const angle=v=>Math.atan2(v.dot(y),v.dot(x));
    faces.push([loop.sort((a,b)=>angle(a)-angle(b)),'#122344']);
  });
  const pos=[], shades=[],colour=new THREE.Color();
  function tri(a,b,c,shade){
    if (V().crossVectors(b.clone().sub(a),c.clone().sub(a)).dot(a)<0) [b,c]=[c,b];
    for(const p of [a,b,c]) {
      pos.push(...p.toArray());
      shades.push(...colour.set(shade).toArray());
    }
  }
  for(const [loop,shade] of faces){
    const center=loop.reduce((v,p)=>v.add(p),V()).normalize();
    const rim=loop.map(p=>p.clone().lerp(center,.049).normalize());
    const edge=loop.map(p=>p.clone().multiplyScalar(.966));
    for(let i=0;i<loop.length;i++) {
      const j=(i+1)%loop.length;
      tri(center,rim[i],rim[j],shade);
      tri(edge[i],edge[j],rim[i],'#4b5565');
      tri(edge[j],rim[j],rim[i],'#4b5565');
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  geometry.computeVertexNormals();
  return geometry;
}

function goal(parent,kit,signs) {
  const {group,box,rod,solid,sign}=kit;
  const frame=group(parent,0,.033,-1.222), white='#fffdeb';
  const w=1.913,h=1.671;
  for(const side of [-w,w]){
    rod(frame,white,[side,0,0],[side,h,0],.065);
    rod(frame,'#bcdde8',[side,0,-1.011],[side,h,-.416],.034);
    rod(frame,white,[side,h,0],[side,h,-.416],.039);
    rod(frame,white,[side,0,0],[side,0,-1.011],.034);
  }
  rod(frame,white,[-w-.052,h,0],[w+.052,h,0],.069);
  rod(frame,'#c7dee5',[-w,.023,-1.023],[w,.023,-1.023],.04);
  for(let i=0;i<2;i++){
    const flag=group(frame,(i?1:-1)*3.29,0,-.786);
    rod(flag,white,[0,0,0],[0,1.14,0],.024);
    const cloth=box(flag,i?'#f84d34':'#ffc436',i?-.198:.198,.964,0,.398,.303,.041,.018);
    cloth.rotation.y=.097;
    if(signs)sign(cloth,i?'#ffd9c9':'#a8641a',i?'−':'+',0,0,.02,.2,.014);
  }
  solid(frame);
  const net=group(frame);
  const twine='#b7d9de';
  for(let i=0;i<=20;i++){
    const x=(i/10-1)*w;
    rod(net,twine,[x,.04,-1.011],[x,h,-.416],.01);
    rod(net,twine,[x,h,-.416],[x,h,0],.01);
  }
  for(let i=0;i<=10;i++){
    const y=h*i/10, z=-1.011+.595*i/10;
    rod(net,twine,[-w,y,z],[w,y,z],.011);
    for(const side of [-w,w])rod(net,twine,[side,y,z],[side,y,0],.01);
  }
  for(let i=1;i<5;i++){
    for(const side of [-w,w])rod(net,twine,[side,0,-1.011*i/5],[side,h,-.416*i/5],.01);
  }
  solid(net);
  return net;
}

function timepiece(root,kit) {
  const {group,mesh,batch,ball}=kit;
  const face=group(root,2.824,.966,1.236);
  const material=matte();
  mesh(face,watch(),material);
  const hand=mesh(face,needle(),material,0,.136,0);
  hand.scale.set(2.35,1,3.126);
  ball(face,'#223253',0,.19,0,.255,.156,.255);
  const dots=batch(face,new THREE.BoxGeometry(1,1,1),'#ffffff',60);
  face.scale.setScalar(.221);
  face.rotation.set(1.026,.167,-.13,'YXZ');
  let last=-1,previous=0;
  return (n,elapsed)=>{
    face.visible=n>0;
    if(!n)return;
    hand.rotation.y=Math.PI-elapsed/60*tau;
    const passed=Math.floor(elapsed);
    if(last===passed && previous===n)return;
    last=passed;
    previous=n;
    const offset=Math.max(0,Math.floor((passed-(passed===n?1:0))/60))*60;
    dots.update(Math.min(60,n-offset),(o,i)=>{
      const a=(i+.5)*tau/60;
      o.position.set(Math.sin(a)*3.033,.087,-Math.cos(a)*3.033);
      o.scale.set(.239,.15,.768);
      o.rotation.y=-a;
      return i+offset<passed ? '#fc713e' : '#50b6bc';
    });
  };
}

// Op het startscherm staat in elk donker vlak van de bal een rekenteken, als een opgedrukt merkje.
function paintBall(ball,{sign}) {
  const p=new THREE.IcosahedronGeometry(1,0).attributes.position, seen=new Set();
  for(let i=0;i<p.count;i++){
    const out=V().fromBufferAttribute(p,i), key=out.toArray().map(q=>q.toFixed(2)).join();
    if(seen.has(key))continue;
    sign(ball,'#8fa3cc','+×÷−'[seen.size%4],...out.toArray().map(q=>q*.985),.3,.05).quaternion.setFromUnitVectors(V(0,0,1),out);
    seen.add(key);
  }
}

export function fastestGoal(root,kit,item) {
  const {group,mesh,box,disc,rod,solid}=kit;
  const field=group(root), turf=group(field);
  box(turf,'#112445',0,-.314,0,7.286,.536,5.667,.236);
  box(turf,'#13634e',0,-.15,0,7.249,.315,5.626,.13);
  for(let i=0;i<11;i++)box(turf,i%2 ? '#40a66c':'#31935b',(i-5)*.636,.006,0,.636,.028,5.367);
  const white='#e4f6df';
  for(const x of [-3.264,3.264])box(turf,white,x,.023,.255,.043,.012,4.538);
  for(const z of [-2.006,2.516])box(turf,white,0,.023,z,6.562,.012,.043);
  for(const x of [-2.395,2.395])box(turf,white,x,.024,-.311,.042,.012,1.863);
  for(const z of [-1.222,.621])box(turf,white,0,.023,z,4.805,.012,.046);
  disc(turf,white,0,.028,1.337,.089,.014);
  solid(turf);
  const net=goal(field,kit,item.signs);
  const ball=mesh(field,matchBall(),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48}));
  if(item.signs)paintBall(ball,kit);
  const shadow=blot(field,.615,.512,'#142d1c',.67,.054);
  const clock=timepiece(field,kit);
  for(const x of [-2.797,2.797]){
    const mast=group(field,x,.037,-2.131);
    rod(mast,'#32455d',[0,0,0],[0,2.464,0],.063);
    box(mast,'#1d334f',0,2.519,0,1.049,.65,.165,.062);
    for(let j=0;j<2;j++)for(let i=0;i<4;i++) {
      const lamp=disc(mast,'#fff1c1',(i-1.5)*.226,2.516+(j-.5)*.265,.107,.095,.082,.112,10);
      lamp.rotation.x=Math.PI/2;
    }
    solid(mast);
  }
  let n=0, start=0;
  return {
    height:7.54,width:9.78,dir:[3.15,5.63,10],look:[0,.621,0],halo:'#6bd5b5',
    set(value){
      n=value;
      start=performance.now();
    },
    update(t){
      // De schotklok is echte tijd, onafhankelijk van de beeldsnelheid.
      const elapsed=calm()?n:(performance.now()-start)/1000;
      const shot=n ? clamp((elapsed-n+.78)/.78) : 0;
      const after=n ? Math.max(0,elapsed-n) : 0;
      const stop=clamp(after/.18);
      const radius=n ? .349 : .557;
      const x=-.634+1.411*shot+.15*stop;
      const z=1.748-3.343*shot-.345*(1-(1-stop)**2);
      const y=.035+radius+(1.153*shot*(1-shot)+.589*shot)*(1-clamp(after/.37)**2)
        + (after>.37 ? Math.abs(Math.sin((after-.37)*10.4))*.15*Math.exp(-(after-.37)*3.5) : 0);
      ball.position.set(x,y,z);
      ball.scale.setScalar(radius);
      ball.rotation.set(-.33-shot*8.15-stop*1.6,.64+shot*1.43,.5-.88*shot);
      shadow.position.set(x,.054,z);
      shadow.material.opacity=.679-.34*(y-radius);
      shadow.scale.set(1.8*radius,1,1.6*radius);
      net.scale.z=1+.206*Math.sin(after*14.64)*Math.exp(-after*4.68);
      clock(n,Math.min(n,elapsed));
      field.rotation.y=-.14+.047*Math.sin(t*.392);
    },
  };
}
