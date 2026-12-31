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
  // Eerst stapels van tien. Vanaf zestig groeien alle zes de stapels mee, steeds iets langzamer. Geeft de hoogte terug.
  return n=>{
    const cols=Math.min(6,Math.ceil(n/10)), size=Math.min(1.43,6.1/Math.max(1,cols));
    const each=n/6, full=n>60, coin=.091+.163/Math.max(n,1), high=10*coin*(1+Math.min(9,Math.log(Math.max(1,each/10))));
    stacks.forEach(({column,map,edge,top},i)=>{
      column.visible=i<cols;
      if(!column.visible)return;
      const amount=full?Math.floor(each)+(i<n%6?1:0):Math.min(10,n-i*10);
      const height=full?high*amount/each:coin*amount;
      column.position.set((i-(cols-1)/2)*size*1.082,0,Math.abs(i-(cols-1)/2)*-.073);
      column.scale.set(size,1,size);
      edge.scale.y=height;
      edge.position.y=height/2;
      map.repeat.set(78,Math.min(amount,Math.round(height/.06)));
      top.position.y=height;
    });
    return full?high:0;
  };
}
