import * as THREE from 'three';
import { tau } from './kit.js';

// Eén omwenteling van het profiel in de textuur is precies één muntrand.
// Ook een stapel van duizenden munten kost één cilinder, zonder verborgen binnenvlakken.
function metal(symbol) {
  const cent=symbol==='¢';
  const face=document.createElement('canvas');
  face.width=face.height=192;
  const x=face.getContext('2d');
  x.fillStyle=cent?'#f29a56':'#ffce48';
  x.fillRect(0,0,192,192);
  x.strokeStyle=cent?'#a95325':'#ac6816';
  x.lineWidth=7;
  x.beginPath();x.arc(96,96,83,0,tau);x.stroke();
  x.font='bold 142px Arial';
  x.textAlign='center';x.textBaseline='middle';
  x.fillStyle=x.strokeStyle;
  x.fillText(symbol,96,107);
  x.fillStyle=cent?'#ffe2ac':'#fff4a8';
  x.fillText(symbol,94,103);
  const relief=new THREE.CanvasTexture(face);
  relief.colorSpace=THREE.SRGBColorSpace;

  const edge=document.createElement('canvas');
  edge.height=96;edge.width=16;
  const p=edge.getContext('2d'), gradient=p.createLinearGradient(0,0,0,96);
  const shades=cent?['#6f2711','#ffd7a1','#f5a570','#c06535','#70251d']:['#7c3d12','#fff5a9','#ffc83a','#e59426','#8c5312'];
  [.01,.14,.29,.8,.99].forEach((stop,i)=>gradient.addColorStop(stop,shades[i]));
  p.fillStyle=gradient;p.fillRect(0,0,16,96);
  p.fillStyle='#fffbde44';p.fillRect(0,24,3,43);
  const band=new THREE.CanvasTexture(edge);
  band.colorSpace=THREE.SRGBColorSpace;
  band.wrapS=band.wrapT=THREE.RepeatWrapping;
  return {band,relief};
}

export function coins(root,kit,symbol='$') {
  const {group,mesh}=kit;
  const {band,relief}=metal(symbol);
  const side=new THREE.CylinderGeometry(.5,.5,1,42,1,true);
  const lid=new THREE.CircleGeometry(.5,42).rotateX(-Math.PI/2);
  const face=new THREE.MeshStandardMaterial({map:relief,roughness:.43});
  const stacks=Array.from({length:6},()=>{
    const column=group(root);
    const map=band.clone();
    const edge=mesh(column,side,new THREE.MeshStandardMaterial({map,roughness:.55}));
    const top=mesh(column,lid,face);
    return {column,map,edge,top};
  });
  return n=>{
    const limit=10*Math.max(1,Math.ceil(n/60));
    const cols=Math.ceil(n/limit);
    const size=Math.min(1.43,6.1/Math.max(1,cols));
    stacks.forEach(({column,map,edge,top},i)=>{
      column.visible=i<cols;
      if(!column.visible)return;
      const amount=Math.min(limit,n-i*limit);
      const height=(.091+.163/Math.max(n,1))*amount*Math.min(1,12/limit);
      column.position.set((i-(cols-1)/2)*size*1.082,0,Math.abs(i-(cols-1)/2)*-.073);
      column.scale.set(size,1,size);
      edge.scale.y=height;
      edge.position.y=height/2;
      map.repeat.set(78,amount);
      top.position.y=height;
    });
  };
}
