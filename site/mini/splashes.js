import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { join, wire } from '../clay.js';
import { blot, blotMaterial } from '../studio.js';
import { glide, tamed } from './flow.js';
import { tau } from './kit.js';
import { mix, paint, surface } from './contour.js';
import { flyingFish } from './flyingfish.js';
import { cabin } from './snowcabin.js';

function tomato() {
  const parts=[[surface(26,16,(u,v)=>{
    const a=tau*u,b=Math.PI*v,r=.44*Math.sin(b)*(1+.036*Math.cos(6*a));
    return [r*Math.cos(a),.395*Math.cos(b)-.085*Math.exp(-b*b*12),r*Math.sin(a)];
  },(u,v)=>mix('#ed3921','#a7150d',.13+.13*Math.cos(u*6*tau)+.55*v**3))]];
  for(let i=0;i<6;i++) {
    const a=i*tau/6;
    parts.push([surface(3,6,(u,v)=>{
      const r=.31*v,w=.061*(2*u-1)*Math.sin(v*Math.PI);
      return [r*Math.sin(a)+w*Math.cos(a),.38+.035*Math.sin(v*4)-.096*v*v,Math.cos(a)*r-w*Math.sin(a)];
    }),i%2?'#49733a':'#65903c']);
  }
  parts.push([wire([[0,.32,0],[.01,.44,0],[.085,.508,.01]],.032),'#446223']);
  return join(parts);
}
function ketchup(root,kit) {
  const {group,mesh,lathe,disc,box,solid,batch,ring}=kit;
  const table=group(root,0,-2.36,0),bottle=group(table),cap=group(bottle);
  const sauce=new THREE.MeshStandardMaterial({color:'#ba2315',roughness:.235});
  const profile=[[0,0],[.76,0],[.863,.04],[.915,.125],[.924,.29],[.89,.43],[.878,2.13],[.93,2.37],[.927,2.48],[.878,2.56],[.783,2.6],[.754,2.69],[.69,2.82],[.573,2.95],[.471,3.17],[.382,3.97],[.408,4.07],[.41,4.21],[0,4.21]];
  lathe(bottle,sauce,profile,64);
  const paper='#fff0c8',ink='#305544';
  lathe(bottle,paper,[[.903,.62],[.898,2.024]],64);
  for(const y of [.68,.741,1.9,1.963]) ring(bottle,ink,0,y,0,.901,.011).rotation.x=Math.PI/2;
  lathe(bottle,paper,[[.452,3.436],[.404,3.942]]);
  // Alleen een gedrukte tomaat op het etiket.
  const fruit=tomato(),logo=mesh(bottle,fruit,paint(),0,1.287,.911);
  logo.scale.set(1.11,1.11,.16);
  disc(cap,paper,0,4.36,0,.46,.39);
  disc(cap,'#e1cda8',0,4.14,0,.462,.072);
  for(let i=0;i<56;i++){
    const a=i*tau/56;
    box(cap,'#f3e7d0',.46*Math.sin(a),4.34,.46*Math.cos(a),.018,.307,.022).rotation.y=a;
  }
  solid(cap);
  const positions=[];
  // De onderste kransen dragen de volgende laag.
  for(const [r,m,y,offset] of [[1.45,9,.387,0],[2.37,15,.387,.03],[1.84,12,1.043,.19],[1.41,9,1.691,.34]]) {
    for(let i=0;i<m;i++) {
      const a=offset+(i%2?-1:1)*Math.ceil(i/2)*tau/m;
      positions.push([r*Math.sin(a),y,r*Math.cos(a)]);
    }
  }
  const ripe=batch(table,fruit,paint({roughness:.32}),positions.length);
  const shade=batch(table,new THREE.PlaneGeometry(1.47,1.47).rotateX(-Math.PI/2),blotMaterial('#171437',.74),24);
  const floor=blot(table,3.94,3.54,'#132137',.64,.003);
  blot(table,1.47,1.45,'#131131',.87,.006);
  // Eén tomaat weegt ongeveer 100 gram. De laatste is kleiner als er minder nodig is.
  let target=.5,total=.5;
  return {width:6.84,height:6,dir:[.87,2.65,10],halo:'#ffc45c',
    set(n){ target=n ? tamed(n/100,12,45):.5; },
    update(t,dt) {
      total+=(target-total)*glide(dt);
      floor.scale.x=2.2+Math.min(1,total/20)*2.6;
      const part=i=>Math.cbrt(Math.min(1,Math.max(0,total-i)));
      shade.update(Math.min(24,Math.ceil(total)),(o,i)=>{
        const [x,,z]=positions[i];
        o.position.set(x,.01,z);
        o.scale.setScalar(part(i));
      });
      ripe.update(Math.ceil(total),(o,i)=>{
        const [x,y,z]=positions[i],size=part(i);
        o.position.set(x,y-(i<24?.378:.15)*(1-size),z);
        o.rotation.set(.5*(rnd(i)-.5),i*2.7,.74*(rnd(i+23)-.5));
        o.scale.setScalar(size);
        return ['#ffffff','#ffdfb6','#f4bd9e','#ffeae1'][i%4];
      });
    }};
}

export default [flyingFish,ketchup,cabin];
