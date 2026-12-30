import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { noise } from '../clay.js';
import { tau } from './kit.js';
import { mood, ground, follow } from './growth.js';

function pizza(parent,kit,seed){
  const {group,ball,disc,ring,rod,lathe,solid}=kit;
  const pie=group(parent),basil='#388c3a',red='#cc3d23';
  lathe(pie,'#d3eef6',[[0,-.243],[1.347,-.243],[1.71,-.141],[1.827,-.04],[1.757,-.022],[1.507,-.089],[0,-.096]],56);
  disc(pie,'#bc5a28',0,.018,0,1.563,.178,1.622,52);
  disc(pie,red,0,.101,0,1.548,.049,1.548,51);
  disc(pie,'#fbc659',0,.134,0,1.406,.046,1.403,51);
  const crust=ring(pie,'#e28c36',0,.162,0,1.522,.158);
  crust.rotation.x=Math.PI/2;
  for(let i=0;i<42;i++){
    const a=tau*i/42;
    const r=1.521+.038*rnd(seed+i);
    ball(pie,i%5?'#f0a94e':'#d78336',r*Math.sin(a),.177,r*Math.cos(a),.163,.111+rnd(i)*.055,.157);
    if(i%3===0)ball(pie,'#954220',r*Math.sin(a),.304,r*Math.cos(a),.086,.026,.057);
  }
  for(let i=0;i<18;i++){
    const a=i*2.4,r=Math.sqrt(i+.33)*.27;
    const x=r*Math.sin(a),z=r*Math.cos(a);
    ball(pie,'#ffec9f',x,.151,z,.194+rnd(i+seed)*.153,.038,.251);
    if(seed===0&&i%2===0)ball(pie,'#fff5cd',x,.187,z,.259,.047,.269);
    else if(i%2!==0){
      disc(pie,red,x,.181,z,.203,.072,.207,16);
      for(let j=0;j<4;j++)ball(pie,'#ffae79',x+Math.sin(j*1.73)*.113,.217,z+Math.cos(j*1.73)*.12,.025,.014,.025);
    }
    if(i%2===0&&seed)ring(pie,'#35253b',x,.201,z,.101,.039).rotation.x=Math.PI/2;
  }
  for(let i=0;i<7;i++){
    const a=i*2.4+.16+seed,r=.33+rnd(97*i)*.878;
    const leaf=group(pie,r*Math.cos(a),.231,r*Math.sin(a));
    leaf.rotation.y=a;
    ball(leaf,basil,0,.031,0,.176,.041,.086);
    rod(leaf,'#9cc049',[-.134,.069,0],[.143,.069,0],.011);
  }
  solid(pie);
  return pie;
}

// Maten in centimeters: een pizza van 34 breed, een munt van 3. Munt i ligt altijd op dezelfde plek in de berg.
const SHELL=4600, FLAT=.6, grow=i=>1.5*Math.cbrt(i+.6);
function heap(parent,kit) {
  const face=document.createElement('canvas'); face.width=face.height=128;
  const x=face.getContext('2d');
  x.fillStyle='#ffcb3d'; x.fillRect(0,0,128,128);
  x.strokeStyle='#c97e17'; x.lineWidth=7; x.beginPath(); x.arc(64,64,48,0,tau); x.stroke();
  x.strokeStyle='#ffe996'; x.lineWidth=4; x.beginPath(); x.arc(64,64,57,0,tau); x.stroke();
  x.fillStyle='#d9921f'; x.beginPath();
  for (let i=0; i<10; i++) { const a=tau*i/10, r=i%2?13:31; x.lineTo(64+Math.sin(a)*r,64-Math.cos(a)*r); }
  x.fill();
  const map=new THREE.CanvasTexture(face); map.colorSpace=THREE.SRGBColorSpace;
  const lid=new THREE.MeshPhongMaterial({map,shininess:70,specular:'#a8803a',emissive:'#5a3000',emissiveIntensity:.35});
  const edge=new THREE.MeshPhongMaterial({color:'#f0a62a',shininess:60,specular:'#a8803a',emissive:'#4a2400',emissiveIntensity:.35});
  const coins=new THREE.InstancedMesh(new THREE.CylinderGeometry(1.5,1.5,.36,14),[edge,lid,lid],SHELL);
  coins.frustumCulled=false; coins.count=0; parent.add(coins);
  // Binnenin ligt een dichte kern. Alleen de buitenste munten worden getekend.
  const core=kit.mesh(parent,new THREE.SphereGeometry(1,40,14,0,tau,0,Math.PI/2),new THREE.MeshStandardMaterial({color:'#dc9a2c',roughness:.6}));
  core.visible=false;
  const O=new THREE.Object3D(), up=new THREE.Vector3(0,1,0), n3=new THREE.Vector3(), turn=new THREE.Quaternion();
  let from=0, to=0;
  const lay=i=>{
    const h=rnd(i*1.37+2), a=i*2.39996+rnd(i)*1.2, r=grow(i), y=h, q=Math.sqrt(1-y*y);
    O.position.set(Math.sin(a)*q*r,Math.max(.18,y*r*FLAT-.4),Math.cos(a)*q*r);
    const lean=i<12?.05:.75;
    n3.set(Math.sin(a)*q*lean+(rnd(i+5)-.5)*lean,1.1,Math.cos(a)*q*lean+(rnd(i+9)-.5)*lean).normalize();
    turn.setFromUnitVectors(up,n3);
    O.quaternion.setFromAxisAngle(up,i).premultiply(turn);
    O.scale.setScalar(1+.45*Math.min(1,Math.max(0,i-15000)/60000));
    O.updateMatrix();
    coins.setMatrixAt(i%SHELL,O.matrix);
  };
  return n=>{
    const end=Math.ceil(n), start=Math.max(0,end-SHELL);
    if (end===to) return;
    // Alleen munten die erbij komen of weer zichtbaar worden, krijgen een nieuwe plek.
    if (end>to) for (let i=Math.max(start,to); i<end; i++) lay(i);
    else for (let i=start; i<Math.min(from,end); i++) lay(i);
    from=start; to=end;
    coins.count=Math.min(end,SHELL);
    coins.instanceMatrix.needsUpdate=true;
    const inner=start>0?grow(start)*.99:0;
    core.visible=inner>0;
    if (inner) core.scale.set(inner,inner*FLAT*.98,inner);
  };
}

export function pizzas(root,kit,item) {
  const home=item.signs; // Op het startscherm schuin naast elkaar en van bovenaf.
  mood(root,{sky:1.5,key:3,rim:2.2,skyColor:'#fff0dc',groundColor:'#a04a3a'});
  const floor=kit.group(root,0,-2.2,0), dark=new THREE.Color('#7d2436'), light=new THREE.Color('#b5454f'), tone=new THREE.Color();
  ground(floor,{rx:home?15:8.5,rz:home?13:6.5,fade:.6,color:(x,z)=>tone.copy(dark).lerp(light,noise(x*.8,1,z*.8))});
  const world=kit.group(floor), pile=kit.group(world,0,0,5), fill=heap(pile,kit);
  const pies=[-1,1].map((s,k)=>{
    const g=kit.group(world), pie=pizza(g,kit,k);
    if (home) for (const [mark,color,x,z] of k?[['×','#4c8f3c',-.15,.35],['=','#c93a26',.45,-.6]]:[['+','#4c8f3c',.2,.3],['÷','#c93a26',-.55,-.45]])
      kit.sign(pie,color,mark,x,.24,z,.5,.09).rotation.x=-Math.PI/2;
    g.scale.setScalar(10.6); pie.position.y=.24;
    return { g,pie,s };
  });
  const glints=kit.batch(world,new THREE.OctahedronGeometry(1,0),kit.flat('#fff8d8'),26);
  const up=new THREE.Vector3(0,1,0), lean=new THREE.Vector3(), goal=new THREE.Quaternion();
  const amount=follow(5);
  let first=true, fit=.1;
  return {
    ...(home?{height:8,width:7.7,dir:[.5,11,9],look:[0,-2.2,0]}:{height:7.4,width:8.2,dir:[.5,4.9,10],look:[0,-1.05,0]}),halo:'#ffcf7e',
    set:n=>amount.set(n),
    update(t,dt) {
      const n=amount.step(dt), k=dt&&!first?1-Math.exp(-dt*7):1; first=false;
      fill(n);
      const r=n>0?grow(n):0;
      const wide=(68**3+(r*2.15)**3)**(1/3);
      fit+=(7.7/wide-fit)*k;
      world.scale.setScalar(fit);
      for (const { g,pie,s } of pies) {
        // De pizza's liggen op tafel tot de berg eronder komt en ze optilt.
        const x=s*(home?14.5:18.6), z=home?s*13:-9, d=Math.hypot(x,z-5), inside=r*r-d*d, h=inside>0?FLAT*Math.sqrt(inside):0;
        const slope=inside>0?Math.min(.62,FLAT*d/Math.sqrt(inside)*.62)*Math.min(1,h/6):0;
        lean.set(x/d*slope,1,(z-5)/d*slope*.2+.18*Math.min(1,h/6)).normalize();
        goal.setFromUnitVectors(up,lean);
        g.quaternion.slerp(goal,k);
        g.position.set(x,h+(h?1.4+slope*4:.0)+.0,z);
        pie.rotation.y=s*.05*t;
      }
      glints.update(n>0?26:0,(o,i)=>{
        const beat=t*.5+rnd(i)*7, round=Math.floor(beat), q=beat-round, seed=i*13+round*7, a=(rnd(seed)-.5)*2.6, h=rnd(seed+3), c=Math.sqrt(1-h*h);
        o.position.set(Math.sin(a)*c*r,h*r*FLAT+.4,5+Math.cos(a)*c*r);
        o.rotation.z=t; o.scale.setScalar(Math.sin(Math.PI*q)**4*.55/fit*.11*Math.min(1,r/8));
      });
      floor.rotation.y=.07*Math.sin(t*.32);
    },
  };
}
