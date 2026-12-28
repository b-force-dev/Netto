import * as THREE from 'three';
import { join, orb, noise } from '../clay.js';
import { matte } from '../studio.js';
import { compact, tau } from './kit.js';
import { ground } from './growth.js';

// Aan de donkere binnenwand liggen arcades van lichte steen.
function campanile(parent,kit){
  const {group,box,rod,disc,solid}=kit;
  const wall=group(parent),stone='#f3dfb9',light='#fff5d8',shadow='#796752',rim='#c69c6d';
  const band=(y,r,h,c=stone)=>disc(wall,c,0,y,0,r,h,r,48);
  band(.411,.85,.82,shadow);
  for(let i=0;i<6;i++)band(.061+i*.142,.862,.037,rim);
  for(let row=0;row<8;row++){
    const foot=row?1+(row-1)*.612:.094;
    const h=row===0?.909:row===7?.797:.61;
    const r=row===7?.639:.917,n=row===7?10:row===0?13:19;
    band(foot+h/2,r-.117,h,row===7?'#433f43':shadow);
    for(let i=0;i<n;i++){
      const a=i*tau/n,q=group(wall,Math.sin(a)*r,foot,Math.cos(a)*r);
      q.rotation.y=a;
      const half=Math.tan(Math.PI/n)*r;
      const tall=h-half-.044;
      disc(q,light,0,tall*.51,0,.043,tall,.033,7);
      box(q,rim,0,.054,0,.114,.091,.109);
      box(q,light,0,tall,0,.123,.078,.107);
      for(let j=0;j<6;j++){
        const angle=(j+.5)*Math.PI/6;
        const x=half*(1-Math.cos(angle)),y=tall+half*Math.sin(angle);
        const block=box(q,j%2?stone:light,x,y,-.022,half*.629,.09,.121);
        block.rotation.z=Math.PI/2-angle;
      }
    }
    band(foot+h-.041,r+.065,.087,light);
    band(foot+h-.1,r+.018,.031,rim);
    if(row===7)band(foot+h+.048,r+.013,.083,stone);
  }
  for(const s of [-1,1]){
    rod(wall,rim,[s*.22,4.809,.643],[s*.22,5.255,.643],.031);
    disc(wall,'#694829',s*.249,5.013,.573,.104,.225,.063);
  }
  band(.073,1.006,.138,stone);
  solid(wall);
  return wall;
}

// Een duif is ongeveer vijftien centimeter breed. Zoveel als er passen, zitten er op het touw.
const BIRD=15, FLOCK=48;
export function dove() {
  const grey='#eef2fb', dark='#93a4cc', neck='#5fae9f';
  const egg=(x,y,z,a,b,c,rot)=>orb(x,y,z,a,b,c,rot,10);
  return join([
    [egg(0,.36,-.03,.27,.27,.36,[-.35,0,0]),grey],
    [egg(0,.63,.17,.13,.2,.13,[.25,0,0]),neck],
    [egg(0,.83,.22,.135,.13,.14),dark],
    [egg(0,.81,.38,.035,.03,.08),'#ffb84d'],
    [egg(0,.24,-.42,.13,.05,.24,[-.42,0,0]),dark],
    ...[-1,1].flatMap(s=>[
      [egg(s*.23,.38,-.09,.08,.19,.32,[-.4,0,0]),dark],
      [egg(s*.25,.34,-.2,.07,.05,.2,[-.4,0,0]),'#f4f7ff'],
      [egg(s*.115,.86,.28,.032,.035,.03),'#ffffff'],
      [egg(s*.128,.86,.297,.02,.023,.02),'#1b2036'],
      [egg(s*.09,.06,.03,.03,.09,.05),'#ff8a5c'],
    ]),
  ]);
}

// Het touw hangt tussen de top van toen en de top van nu.
function perch(parent,kit) {
  const line=kit.group(parent);
  const cord=kit.batch(line,new THREE.CylinderGeometry(.021,.021,1,7).rotateZ(Math.PI/2),'#ffdf8a',24);
  const flock=kit.batch(line,dove(),matte(),FLOCK);
  return (from,to,n,t)=>{
    line.visible=n>0;
    if (!n) return;
    const w=to.x-from.x, drop=.08*w;
    const at=k=>[from.x+w*k,from.y+(to.y-from.y)*k-drop*4*k*(1-k)];
    cord.update(24,(o,i)=>{
      const [x,y]=at(i/24), [a,b]=at((i+1)/24);
      o.position.set((x+a)/2,(y+b)/2,from.z);
      o.rotation.z=Math.atan2(b-y,a-x);
      o.scale.x=Math.hypot(a-x,b-y)*1.04;
    });
    const many=Math.min(FLOCK,Math.max(1,Math.round(n/BIRD)));
    const size=Math.min(.56,w/many);
    flock.update(many,(o,i)=>{
      const [x,y]=at((i+.5)/many);
      o.position.set(x,y+.02*size,from.z+.02);
      o.scale.setScalar(size*1.5);
      o.rotation.y=.35*Math.sin(i*2.7+1)+.28*Math.sin(t*.7+i*1.9);
      o.position.y+=size*.05*Math.max(0,Math.sin(t*2.1+i*2.3));
      return ['#ffffff','#e6e9ff','#ffeede'][i%3];
    });
  };
}

export function pisa(root,kit){
  const {group,disc,rod,box,solid}=kit, foot=-3.02, height=5.548;
  const field=group(root,0,foot,0), grass=new THREE.Color(), dark=new THREE.Color('#468f58'), light=new THREE.Color('#6cb56c'), gravel=new THREE.Color('#dcc595');
  ground(field,{rx:8.5,rz:6.5,fade:.6,rings:60,sides:200,color:(x,z)=>{
    const path=Math.min(1,Math.max(0,(.62-Math.abs(x*.5+z*.42-1.35))*7));
    return grass.copy(dark).lerp(light,noise(x*.8,2,z*.8)).lerp(gravel,path);
  }});
  const yard=group(field);
  for (const [x,z,h] of [[-3.5,-1.4,1.9],[-3.05,-1.9,1.5],[3.7,-2.1,1.8],[4.2,-1.6,1.35],[-2.65,-2.3,1.2]]) {
    disc(yard,'#875633',x,.12,z,.05,.3);
    disc(yard,'#267452',x,.2+h*.5,z,.24,h,.018,9);
  }
  solid(yard);
  const base=group(root);
  disc(base,'#ead5b1',0,.045,0,1.42,.09,1.42,48);
  disc(base,'#c9ad82',0,.02,0,1.62,.06,1.62,48);
  solid(base);
  const tower=campanile(root,kit);
  // Aan twee stalen kabels werd de toren vastgehouden terwijl de grond werd weggehaald.
  const cables=group(tower);
  for (const s of [-1,1]) rod(cables,'#dfe8f5',[-.9,2.45,s*.3],[-2.9,.12,s*.4+.75],.022);
  box(cables,'#8a93ad',-2.95,.1,.75,.4,.3,1.1,.05);
  disc(cables,'#8fa0bd',0,2.45,0,.99,.08,.99,40);
  solid(cables);
  const ghost=tower.children[0].clone();
  ghost.material=new THREE.MeshBasicMaterial({color:'#d2f6ff',transparent:true,opacity:.17,depthWrite:false});
  root.add(ghost);
  const birds=perch(root,kit);
  const tilt=3.97*Math.PI/180, empty=.12, from=new THREE.Vector3(), to=new THREE.Vector3();
  let desired=0, shift=0, angle=empty, lean=empty, left=-.35, first=true;
  return {
    height:7.5,width:6.6,dir:[.7,1.5,10],look:[0,.1,0],halo:'#ffe2ae',
    set(n){
      desired=n;
      // Overdreven getekend, anders zie je bij een toren van 56 meter niets.
      shift=n?.42+2.1*compact(n,55)+.6*Math.max(0,Math.log10(Math.max(1,n)/60)):0;
      ghost.visible=!!n;
    },
    update(t,dt){
      const k=dt&&!first?1-Math.exp(-dt*6):1;
      first=false;
      angle+=((desired?tilt:empty)-angle)*k;
      lean+=((desired?Math.asin(Math.min(.94,Math.sin(tilt)+shift/height)):empty)-lean)*k;
      left+=((desired?-.45-.42*shift:-.35)-left)*k;
      for (const o of [tower,ghost,base]) o.position.set(left,foot,0);
      tower.rotation.z=-angle;
      ghost.rotation.z=-lean;
      const top=height+.14, z=.35;
      from.set(left+top*Math.sin(angle),foot+top*Math.cos(angle),z);
      to.set(left+top*Math.sin(lean),foot+top*Math.cos(lean),z);
      birds(from,to,desired,t);
    },
  };
}
