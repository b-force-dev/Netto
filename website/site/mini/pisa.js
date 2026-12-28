import * as THREE from 'three';
import { landmark } from '../landmarks.js';
import { matte } from '../studio.js';
import { compact, tau } from './kit.js';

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

function stick(parent,kit,cm){
  const {box,disc,solid}=kit;
  const w=.207*cm;
  box(parent,'#eaa44a',0,0,0,cm,w,.085*w,.014);
  for(let i=0;i<=cm;i++){
    const l=w*(i%5===0?.59:.294);
    box(parent,'#673c29',i-cm*.5,w*.478-l*.5,.052*w,.091,l,.017*w);
  }
  for(const side of [-1,1]){
    box(parent,'#fff0bf',side*cm*.485,0,0,.035*cm,w*1.03,w*.124,.013);
  }
  disc(parent,'#a74a22',cm*.354,-w*.22,w*.068,w*.116,.049*w).rotation.x=Math.PI/2;
  solid(parent);
}

// De verschuiving van de top is het meetstuk. De vergelijking gebruikt exact dezelfde schaal.
function span(parent,kit){
  const {group,box,plate,mesh,solid}=kit;
  const gauge=group(parent),reference=group(gauge),art=group(gauge);
  const gold='#ffda57';
  const bar=box(art,gold,0,0,0,1,.049,.043);
  const ends=[-1,1].map(s=>{
    const tip=group(art);
    const head=plate(tip,gold,[[0,0],[-.166,.106],[-.166,-.106]],.069,.016);
    head.rotation.z=s===1?0:Math.PI;
    box(tip,'#fff7dd',0,-.071,0,.036,.513,.05);
    solid(tip);
    return tip;
  });
  const cache=new Map();
  return (width,n,x,y)=>{
    gauge.visible=!!n;
    if(!n)return;
    const [key,cm]=n<7?['short',5]:n<120?['stick',30]:n<415?['you',175]:n<5780?['bus',440]:n<17900?['liberty',9300]:n<62000?['eiffel',33000]:['burj',82800];
    let other=cache.get(key);
    if(!other){
      const shape=group(reference);
      if(key==='stick'||key==='short')stick(shape,kit,cm);
      else {
        const m=mesh(shape,landmark(key),matte());
        m.rotation.z=-Math.PI/2;
        const bounds=new THREE.Box3().setFromObject(m,true);
        m.position.sub(bounds.getCenter(new THREE.Vector3()));
        m.scale.setScalar(cm);m.position.multiplyScalar(cm);
      }
      other=shape;cache.set(key,shape);
    }
    for(const child of reference.children)child.visible=child===other;
    reference.scale.setScalar(width/n);
    reference.position.set(0,.543,0);
    bar.scale.x=width;
    ends.forEach((g,i)=>{g.position.x=(i?1:-1)*width*.5;g.scale.setScalar(Math.min(1,width*2.15));});
    gauge.position.set(x+width/2,y+.147,0);
  };
}

export function pisa(root,kit){
  const {group,disc,solid}=kit;
  const base=group(root,0,-2.496,0);
  disc(base,'#a48560',0,-.271,0,1.756,.426,2.079,48);
  disc(base,'#70a854',0,-.014,0,2.094,.13,2.131,48);
  disc(base,'#ead5b1',0,.073,0,1.348,.133,1.348,48);
  for(const [x,z,h] of [[-1.397,.26,1.283],[-1.605,-.462,.879],[1.492,-.479,1.511],[1.669,.011,.812]]){
    disc(base,'#875633',x,.199,z,.04,.272);
    disc(base,'#267452',x,.2+h*.5,z,.143,h,.018,8);
  }
  solid(base);
  const tower=campanile(root,kit);
  const ghost=tower.children[0].clone();
  ghost.material=new THREE.MeshBasicMaterial({color:'#d2f6ff',transparent:true,opacity:.195,depthWrite:false});
  root.add(ghost);
  const gauge=span(root,kit);
  const height=5.548,foot=-2.371;
  const tilt=3.97*Math.PI/180;
  let desired=0,shift=0,angle=.207;
  return {
    height:8.864,width:7.885,dir:[.739,1.207,10],look:[0,.48,0],halo:'#ffe2ae',
    set(n){
      desired=n;
      shift=n?.377+1.934*compact(n,46):0;
      ghost.visible=!!n;
      const start=n?Math.asin(Math.sin(tilt)+shift/height):.207;
      ghost.rotation.z=-start;
      angle=start;
    },
    update(t,dt){
      const visible=desired?tilt:.207;
      angle+=(visible-angle)*(dt?1-Math.exp(-dt*5.22):1);
      const left=desired?-.799:-.407;
      tower.position.set(left,foot,0);
      ghost.position.copy(tower.position);
      base.position.x=left;
      tower.rotation.z=-angle;
      const x=left+height*Math.sin(tilt);
      gauge(shift,desired,x,foot+height*Math.cos(tilt));
    },
  };
}
