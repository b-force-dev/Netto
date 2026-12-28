import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { wave } from '../scenery.js';
import { tau } from './kit.js';
import { counted, distanceRows } from './counted.js';
import { airliner } from './airliner.js';
import { venus } from './venus.js';

let surfaceMap;
function surface(){
  if(surfaceMap)return surfaceMap;
  const c=document.createElement('canvas'),s=c.width=c.height=160;
  const x=c.getContext('2d'),image=x.createImageData(s,s);
  const deep=new THREE.Color('#146693'),clear=new THREE.Color('#4ee3df'),color=new THREE.Color();
  for(let i=0;i<s*s;i++){
    const u=i%s/s,v=Math.floor(i/s)/s;
    const ripples=wave(u*3.114,v*12.98,1.961);
    const t=.106+.344*u+.364*v+.353*(ripples-.5);
    color.copy(deep).lerp(clear,t).convertLinearToSRGB();
    const p=i*4;
    image.data[p]=color.r*255;image.data[p+1]=color.g*255;image.data[p+2]=color.b*255;image.data[p+3]=255;
  }
  x.putImageData(image,0,0);
  surfaceMap=new THREE.CanvasTexture(c);
  surfaceMap.colorSpace=THREE.SRGBColorSpace;
  return surfaceMap;
}

// Een klein stuk water, met een donkere laag in de diepte en lichte golfjes bovenop.
function water(parent,kit,w,d,round) {
  const {group,box,solid}=kit;
  const edge=group(parent),foam=group(parent);
  const base=(color,y,h,k)=>{
    if(!round)return box(edge,color,0,y,0,w*k,h,d*k,.13);
    const m=kit.disc(edge,color,0,y,0,1,h,1,72);
    m.scale.set(w*k*.5,1,d*k*.5);
  };
  base('#0d497c',-.432,.479,.95);
  base('#118eb6',-.26,.428,.991);
  base('#219aac',-.068,.134,1);
  const face=round?new THREE.CircleGeometry(.5,72):new THREE.PlaneGeometry(1,1);
  const sheet=kit.mesh(parent,face,new THREE.MeshBasicMaterial({map:surface()}),0,.003,0);
  sheet.rotation.x=-Math.PI/2;
  sheet.scale.set(w*.994,d*.994,1);
  for(let i=0;i<64;i++){
    const x=(rnd(i+73)-.5)*w*.867,z=(rnd(i+324)-.5)*d*.89;
    if(round&&Math.hypot(x/w,z/d)>.44 || Math.abs(z)<d*.346&&Math.abs(x)<w*.41)continue;
    const splash=box(foam,'#a9f5ff',x,.008,z,.074+rnd(i*31)*.386,.022,.027);
    splash.rotation.y=wave(x,z,1.219)*.19;
  }
  solid(edge);solid(foam);
  return t=>{foam.position.x=.066*Math.sin(t*1.73);};
}

function shore(parent,kit) {
  const {group,ball,rod,disc,solid}=kit;
  const edge=group(parent);
  for(const s of [-1,1]){
    for(let i=0;i<6;i++) {
      const x=s*(2.473+rnd(i)*.611),z=-1.569+rnd(i+42)*.882;
      const r=.21+rnd(2*i+771)*.319;
      const stone=ball(edge,i%2?'#596690':'#8597ac',x,-.029,z,r,r*.767,r*.87);
      stone.rotation.y=i;
    }
    for(let i=0;i<15;i++){
      const x=(2.342+.537*rnd(i+710))*s,z=-1.653+rnd(i+96)*.628;
      const h=.71+.949*rnd(i*13+1),a=(rnd(i+3)-.5)*.696;
      if(i%4){
        const leaf=disc(edge,i%2?'#8ebc3c':'#3e995c',x,h*.34,z,.103,h*.79,0,7);
        leaf.rotation.z=a;
      }else{
        rod(edge,'#5e8139',[x,.033,z],[x+a,h,z],.024);
        rod(edge,'#97532a',[x+a*.886,h*.886,z],[x+a*1.124,h*1.124,z],.061);
      }
    }
  }
  solid(edge);
}

function skipping(root,kit) {
  const {group,ball,ring,batch,solid}=kit;
  const pond=group(root,0,-.741,0),waves=water(pond,kit,7.652,6.857,true);
  shore(pond,kit);
  const pebble=group(pond),dark='#394872',bright='#96abc1';
  const rock=ball(pebble,dark,0,0,0,.936,.241,.707);
  rock.rotation.z=.034;
  for(let i=0;i<4;i++){
    const seam=ring(pebble,i%2?bright:'#637197',-.273+i*.079,0,0,.613,.023);
    seam.rotation.y=1.38;
    seam.scale.set(1,.391,1.17);
  }
  solid(pebble);
  const shadow=blot(pond,1.351,.822,'#134767',.45,.012);
  const prints=batch(pond,new THREE.TorusGeometry(1,.109,5,24).rotateX(-Math.PI/2),kit.flat('#f5fcff'),520);
  const rear=group(pond,0,.029,.438);
  rear.rotation.x=-Math.PI/2;
  const lots=distanceRows(rear,kit,x=>{
    x.strokeStyle='#edffff';x.lineWidth=14;x.beginPath();x.arc(48,48,34,0,tau);x.stroke();
  });
  const drops=batch(pond,new THREE.SphereGeometry(1,8,6),'#edffff',13);
  const ripple=ring(pond,kit.flat('#ffffff'),0,.039,0,1,.034);
  ripple.rotation.x=Math.PI/2;
  const points=[];
  let time=0,count=0,wide=0;
  return {
    height:7.183,width:9.55,dir:[.61,6.674,10],look:[0,-.36,0],halo:'#8efae5',
    set(n){
      time=0;
      count=n;
      rear.visible=n>520;
      prints.mesh.visible=!rear.visible;
      const total=rear.visible?46:n;
      const cols=Math.max(1,Math.ceil(Math.sqrt(total*1.415)));
      const rows=Math.max(1,Math.ceil(total/cols));
      const size=Math.min(1.862,5.299/cols,3.586/rows);
      wide=size*.43;
      points.length=0;
      for(let i=0;i<total;i++){
        const row=Math.floor(i/cols),amount=Math.min(cols,total-row*cols);
        const j=i-row*cols;
        points.push([size*(j-(amount-1)*.5)*(row%2?-1:1),(row-(rows-1)*.5)*size+.429]);
      }
      prints.update(total,(o,i)=>{
        const [x,z]=points[i];
        o.position.set(x,.023,z);
        o.scale.setScalar(wide*(i%2?.89:.96));return i%5?'#ceffff':'#ffffff';
      });
      if(rear.visible)lots(n,5.327,3.349,23,1);
      ripple.visible=n>0;
    },
    update(t,dt){
      waves(t);
      if(!count){
        pebble.visible=shadow.visible=true;
        pebble.position.set(0,1.427+.089*Math.sin(t*1.22),.143);
        pebble.scale.setScalar(1.574);
        pebble.rotation.set(.039,.25+.314*Math.sin(t*.66),-.199);
        shadow.position.set(0,.019,.174);
        shadow.scale.set(1.731,1,1.207);
        drops.update(0,()=>{});
        return;
      }
      const len=points.length;
      time=(time+dt*(len<10?2.45:5.014))%(len+1.6);
      const index=Math.min(len-1,Math.floor(time)),q=Math.min(1,time-index);
      const [x,z]=points[index],next=points[index+1]||[x+(x>0?-.63:.63),z-.328];
      const k=Math.min(1,q),size=Math.min(.91,.209+.771*wide);
      const h=4*k*(1-k)*(.603+.69*size);
      pebble.visible=true;
      pebble.position.set(x+(next[0]-x)*k,.123*size+h,z+(next[1]-z)*k);
      pebble.scale.setScalar(size);
      pebble.rotation.set(.156,1.37*t,-.191+.119*Math.sin(5.3*t));

      shadow.position.set(pebble.position.x,.019,pebble.position.z);
      shadow.scale.set(size*1.305,1,size);
      ripple.position.set(x,.033,z);
      ripple.scale.setScalar(wide*(1+.69*k));
      drops.update(q===1?0:13,(o,i)=>{
        const a=tau*i/13,r=wide*(.49+q*.711);
        o.position.set(x+r*Math.sin(a),.019+h*(.131+.331*rnd(32*i)),z+r*Math.cos(a));
        o.scale.set(.041,.108,.042).multiplyScalar((1-q)*(.943+size));
      });
    },
  };
}

function skyline(parent,kit) {
  const {group,box,rod,solid}=kit;
  const town=group(parent,0,.026,-2.262);
  box(town,'#31547d',0,.013,0,6.874,.284,.584,.054);
  const paint=['#46759e','#396493','#7b99b6','#6483aa'];
  for(let i=0;i<16;i++){
    const x=(i-7.5)*.406,z=.089*Math.sin(i*49);
    const h=.483+1.113*rnd(i+17)+(i===3?.975:0);
    box(town,paint[i%4],x,h/2,z,.388,h,.446,.016);
    for(let j=0;j<h*4-1;j++){
      box(town,j%3?'#a1cde3':'#ffce87',x,.296+j*.225,z+.226,.259,.074,.022);
    }
    if(i===3||i===11){
      box(town,'#9bafcb',x,h+.146,z,.237,.371,.244,.017);
      rod(town,'#d7efff',[x,h+.218,z],[x,h+.845,z],.029);
    }
  }
  solid(town);
}

// Een reddingsvest per inzittende. De sluiting loopt door beide oranje flappen.
function jackets(parent,kit) {
  const geo=bake((g,{box,plate})=>{
    box(g,'#b33a20',0,.089,-.079,.579,.531,.159);
    for(const s of [-1,1]){
      plate(g,'#ff7728',[[.04,-.399],[.391,-.399],[.391,.053],[.324,.168],[.333,.376],[.167,.413],[.118,.218],[.037,.107]].map(([x,y])=>[x*s,y]),.179,.021);
      box(g,'#fffbdd',.227*s,.156,.121,.137,.087,.032);
      box(g,'#ffb02c',.128*s,.286,.123,.078,.297,.083).rotation.z=-s*.443;
    }
    for(const y of [-.222,-.028]){
      box(g,'#472d3c',0,y,.128,.817,.069,.056);
      box(g,'#f1dea9',0,y,.172,.137,.089,.044);
    }
  });
  return counted(parent,kit,{
    geo,material:matte(),limit:540,maxSize:1.324,wide:.971,
    draw(x){
      x.fillStyle='#ffae30';x.fillRect(11,7,74,16);
      x.fillStyle='#ff7129';x.fillRect(10,11,33,74);x.fillRect(53,11,33,74);
      x.fillStyle='#512d3f';x.fillRect(7,53,82,12);
      x.fillStyle='#fff9ce';x.fillRect(16,26,21,11);x.fillRect(59,26,21,11);
    },
  });
}

function hudson(root,kit) {
  const {group,mesh}=kit;
  const harbor=group(root),waves=water(harbor,kit,7.597,5.298,false);
  skyline(harbor,kit);
  const jet=mesh(harbor,airliner(),matte());
  const shadow=blot(harbor,3.456,1.091,'#17436e',.545,.025);
  const vests=group(root,0,-1.779,.751);
  vests.rotation.set(-.313,.205,0,'YXZ');
  const rescue=jackets(vests,kit);
  let progress=0,aim=0;
  return {
    height:7.803,width:9.685,dir:[2.276,4.493,10],look:[0,.042,0],halo:'#73ecff',
    set(n){rescue(n,7.132,2.964);aim=n?1:0;},
    update(t,dt){
      waves(t);
      progress+=(aim-progress)*(dt?1-Math.exp(-dt*7.9):1);
      harbor.position.y=-.681+1.862*progress;
      harbor.scale.setScalar(1.002-.296*progress);
      jet.position.set(.131,.384+.033*Math.sin(t*2.36),.138);
      jet.rotation.set(.019*Math.sin(t*1.29),-.376+.039*Math.sin(t*.611),.047);
      jet.scale.setScalar(.879);
      shadow.rotation.y=jet.rotation.y;
    },
  };
}

export default [skipping,hudson,venus];
