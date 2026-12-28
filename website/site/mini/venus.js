import * as THREE from 'three';
import { noise } from '../clay.js';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { distanceRows } from './counted.js';

// Door op de bol te samplen lopen de wolken door bij de naad en de polen.
function cloudLayer(){
  const c=document.createElement('canvas'),w=c.width=384,h=c.height=192;
  const ctx=c.getContext('2d'),image=ctx.createImageData(w,h);
  const a=new THREE.Color('#a94928'),b=new THREE.Color('#fac271'),d=new THREE.Color('#fff3bc'),pixel=new THREE.Color();
  for(let j=0;j<h;j++){
    const lat=(j+.5)/h*Math.PI;
    const y=Math.cos(lat),r=Math.sin(lat);
    for(let i=0;i<w;i++){
      const lon=i/w*tau,x=r*Math.sin(lon),z=r*Math.cos(lon);
      const swirl=noise(x*1.83+11,y*2.7+22,z*2.1+15);
      const v=y+.194*(swirl-.5)+.049*(noise(x*5+42,y*6+19,z*5+13)-.5);
      const field=.697*noise(x*3+12,v*19+34,z*2.1+7)+.303*noise(x*8+23,v*49+66,z*5+13);
      const t=Math.max(0,Math.min(1,(field-.173)*1.48-.074*y));
      pixel.copy(t<.5?a:b).lerp(t<.5?b:d,t<.5?t*2:t*2-1).convertLinearToSRGB();
      const p=4*(j*w+i);
      image.data[p]=pixel.r*255;image.data[p+1]=pixel.g*255;image.data[p+2]=pixel.b*255;image.data[p+3]=255;
    }
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  return map;
}

// De daghelft van elk klein bolletje is licht en de nachthelft donker.
function days(group,kit) {
  const count=1400;
  const geo=new THREE.SphereGeometry(1,12,8),p=geo.attributes.position;
  const colors=[];
  for(let i=0;i<p.count;i++){
    const t=p.getX(i)-p.getY(i)*.56;
    colors.push(...(t<0?[1,.864,.431]:[.142,.19,.503]));
  }
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const beads=kit.batch(group,geo,new THREE.MeshBasicMaterial({vertexColors:true}),count);
  const distant=kit.group(group);
  const surface=new THREE.RingGeometry(2.346,3.719,186,1),coords=surface.attributes.uv;
  for(let i=0;i<coords.count;i++)coords.setXY(i,(i%187)/186,i<187?0:1);
  const rows=distanceRows(distant,kit,x=>{
    x.fillStyle='#8c8ee8';x.beginPath();x.arc(48,48,42,0,tau);x.fill();
    x.fillStyle='#ffdc7f';x.beginPath();x.arc(48,48,42,-Math.PI,0);x.fill();
  },{surface,circular:true});
  return n=>{
    distant.visible=n>count;
    beads.mesh.visible=!distant.visible;
    if(distant.visible)return rows(n,16.384,1.373,104,1);
    const rings=Math.max(1,Math.min(7,Math.ceil(n/81)));
    const columns=Math.max(1,Math.ceil(n/rings)),gap=Math.min(.423,1.284/rings,15.876/columns);
    beads.update(n,(o,i)=>{
      const row=Math.floor(i/columns),amount=Math.min(columns,n-row*columns);
      const a=tau*(i-row*columns)/amount+.232*row+.434;
      const r=2.913+(row-(rings-1)/2)*gap*1.071;
      o.position.set(Math.sin(a)*r,Math.cos(a)*r,0);
      o.scale.setScalar(gap*.456);
    });
  };
}

export function venus(root,kit) {
  const {mesh,group,flat,batch}=kit;
  const globe=group(root);
  globe.rotation.z=.271;
  const skin=mesh(globe,new THREE.SphereGeometry(2.147,64,40),new THREE.MeshStandardMaterial({map:cloudLayer(),roughness:.844}));
  const haze=mesh(globe,new THREE.SphereGeometry(2.186,48,32),new THREE.MeshBasicMaterial({color:'#fff4bb',transparent:true,opacity:.32,side:THREE.BackSide,depthWrite:false}));
  haze.renderOrder=1;
  const stars=batch(root,new THREE.SphereGeometry(1,6,4),flat('#fff6de'),111);
  stars.update(111,(o,i)=>{
    const a=2.399963*i,r=2.914+3.717*rnd(i+13);
    o.position.set(Math.sin(a)*r,Math.cos(a)*r,-2-2*rnd(i+178));
    o.scale.setScalar(.009+.022*rnd(i*3+71));
  });
  const wheel=group(root);
  const add=days(wheel,kit);
  let progress=0,aim=0;
  return {
    height:8.513,width:8.446,dir:[0,.11,10],halo:'#ffc279',
    set(n){add(n);aim=n?1:0;},
    update(t,dt){
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*9):1);
      globe.scale.setScalar(1.379-.379*progress);
      skin.rotation.y=-t*.159;
      wheel.rotation.z=-.064*t;
    },
  };
}
