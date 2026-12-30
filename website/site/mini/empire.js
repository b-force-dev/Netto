import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { bake } from '../craft.js';
import { glowTexture } from '../models.js';
import { blot, matte } from '../studio.js';
import { glide, tamed } from './flow.js';

// Op het startscherm vormen de verlichte ramen van de toren drie rekentekens. Het getal is de onderste rij.
const SIGNS=[[12,'+'],[7,'×'],[2,'÷']];
const SHAPES={'+':['.x.','xxx','.x.'],'×':['x.x','.x.','x.x'],'÷':['.x.','...','xxx','...','.x.']};
function inSign(row,column){
  for(const [from,mark] of SIGNS){
    const shape=SHAPES[mark], y=row-from;
    if(y>=-1&&y<=shape.length)return shape[shape.length-1-y]?.[column+1]==='x';
  }
}

function facade(parent,kit,signs){
  const {group,box,rod,disc,solid}=kit;
  const stone='#9caaba',pale='#dbe4ec',steel='#5b7390',navy='#1b3f69',gold='#ffd97e';
  const base=group(parent);
  for(const [w,h,d,y] of [[2.708,.391,1.763,0],[2.335,.526,1.579,.39],[1.949,.641,1.387,.915],[1.461,2.573,1.162,1.556],[1.139,.387,.964,4.129],[.839,.327,.763,4.516],[.587,.331,.61,4.84]]){
    box(base,stone,0,y+h/2,0,w,h,d,.023);
    box(base,pale,0,y+h-.041,0,w+.071,.082,d+.069,.013);
    for(const s of [-1,1]){
      const flank=group(base);
      flank.rotation.y=s===1?0:Math.PI/2;
      const width=s===1?w:d,depth=s===1?d:w;
      const count=Math.max(3,Math.floor(width/.196));
      const step=width/(count+.127);
      for(let j=0;j<count;j++){
        const x=(j-(count-1)/2)*step;
        box(flank,steel,x,y+h*.494,depth/2+.011,step*.604,h-.113,.018);
        for(let l=0;l<Math.floor(h/.148);l++){
          const lit=(signs&&h>2?inSign(l,j-(count-1)/2):undefined)??rnd(j*67+l*33+y)>.721;
          box(flank,lit?gold:navy,x,y+.095+l*.143,depth/2+.029,step*.557,.086,.016);
        }
        if(j>0)box(flank,pale,x-step/2,y+h/2,depth/2+.031,step*.229,h-.076,.061);
      }
    }
  }
  for(const [y,r,h,c] of [[5.181,.376,.12,pale],[5.344,.223,.275,stone],[5.526,.202,.141,steel],[5.774,.096,.419,pale],[5.971,.129,.066,gold]]){
    disc(base,c,0,y,0,r,h,r,12);
  }
  rod(base,pale,[0,5.995,0],[0,6.653,0],.029);
  for(let i=0;i<4;i++)disc(base,i%2?gold:steel,0,6.07+i*.123,0,.048,.077,.048,8);
  solid(base);
}

// Vier grillige schichten van de spits (y = 0) naar de wolken (y = 1), met een paar zijtakken.
const bolt = k => bake((g,{rod})=>{
  let from=[0,0,0];
  for (let i=1;i<=8;i++) {
    const w=.115*Math.sin(i/8*Math.PI)+.02, to=[(rnd(k*41+i)-.5)*2*w,i/8,(rnd(k*17+i*3)-.5)*w];
    rod(g,'#ffffff',from,to,.0095+.0012*i);
    if (i===3+k%2||i===5) rod(g,'#ffffff',to,[to[0]+(rnd(k+i)>.5?1:-1)*.13,to[1]+(k%2?-.1:.09),to[2]],.006);
    from=to;
  }
});
const block = () => bake((g,{box})=>{
  box(g,'#3d4c98',0,.5,0,1,1,1);
  for (let j=0;j<6;j++) for (let k=0;k<4;k++) if (rnd(j*5+k)>.35) { box(g,'#ffe9a8',-.36+k*.24,.14+j*.14,.505,.13,.07,.01); box(g,'#ffe9a8',.505,.14+j*.14,-.36+k*.24,.01,.07,.13); }
});

const TIP=6.62, SIZE=.79, MAX=600;
let shapes;
export function storm(root,kit,item){
  shapes ??= { bolts:[0,1,2,3].map(bolt), block:block() };
  const {group,batch,ball,solid}=kit, city=group(root,0,-3.95,0), tower=group(city);
  tower.scale.setScalar(SIZE); facade(tower,kit,item.signs);
  blot(city,2.6,1.9,'#0b1440',.6,.01);
  // Lage huizen eromheen geven maat en laten de toren alleen staan.
  batch(city,shapes.block,matte(),46).update(46,(o,i)=>{
    const a=i*2.399963, r=1.95+.36*Math.sqrt(i), x=Math.sin(a)*r*1.12, z=Math.cos(a)*r*.9;
    o.position.set(x,0,z); o.scale.set(.52+.2*rnd(i),(.4+1.1*rnd(i+8))*(z>1?.5:1),.5+.2*rnd(i+3)); return ['#ffffff','#d5dcff','#b4bff2'][i%3];
  });
  const sky=group(root,0,3.5,-.2), puffs=[];
  const grey=new THREE.MeshStandardMaterial({color:'#6a70b4',roughness:1,emissive:'#7d6cff',emissiveIntensity:0});
  for (const [x,y,z,s] of [[-3.7,-.1,.1,1.15],[-2.2,.45,-.7,1.3],[-.6,.2,-.5,1.25],[1.0,.5,-.9,1.35],[2.35,.1,.1,1.2],[3.9,.25,-.5,1.1],[.2,.75,.35,1.05]]) {
    const cloud=group(sky,x,y,z); cloud.scale.setScalar(s);
    for (const [a,b,c,r] of [[0,0,0,.72],[.72,-.1,.1,.5],[-.74,-.1,0,.52],[.32,.32,-.1,.5],[-.35,.28,.12,.46],[1.18,-.18,0,.28]]) ball(cloud,grey,a,b,c,r,r*.78,r*.86);
    puffs.push([cloud,x]);
  }
  const tip=group(root,0,-3.95+TIP*SIZE,0), light=new THREE.MeshBasicMaterial({color:'#ffffff'});
  const fans=shapes.bolts.map(g=>batch(tip,g,light,MAX/4));
  const glow=(size,color,z)=>{ const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTexture(),color,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false})); s.position.z=z; s.userData.size=size; tip.add(s); return s; };
  const core=glow(1.5,'#fff3b0',.3), aura=glow(6.5,'#8f7bff',-.5);
  let want=0, now=0, seen=0;
  return {
    height:8.25,width:7.0,dir:[2.6,.9,10],look:[0,0,0],halo:'#b493ff',
    set(n){ want=tamed(n,200,MAX); if (!n) now=0; },
    update(t,dt){
      now+=(want-now)*glide(dt,8); if (Math.abs(want-now)<.04) now=want;
      const count=Math.ceil(now-1e-6), thick=2.5/(1+count/26)**.42, turn=t*Math.min(9,2+count*.12);
      seen=0;
      fans.forEach((fan,k)=>fan.update(Math.max(0,Math.ceil((count-k)/4)),(o,j)=>{
        const i=j*4+k;
        // Weinig inslagen staan netjes als een waaier; vaste plekken, dus niets verspringt.
        const u=((i*.6180339+.5)%1)*2-1, lean=u*1.36, deep=(rnd(i*3+1)-.5)*.9, L=Math.min(3.9,(1.95+.5*rnd(i+2))/Math.cos(lean));
        const phase=t?((turn-i*.618*8)%8+8)%8:9, flash=phase<.55?1-phase/.55:0; seen=Math.max(seen,flash);
        o.rotation.set(deep*Math.cos(lean),0,-lean,'ZXY');
        const w=thick*(1+.7*flash); o.scale.set(Math.min(L,2.2)*.75*w**.35,L,w);
        o.scale.x=Math.max(.5,o.scale.x); return flash>.25?'#ffffff':i%3===0?'#ffe06a':i%3===1?'#fff0a6':'#d9ccff';
      }));
      const power=count?Math.min(1,.35+count/60):0;
      core.visible=aura.visible=count>0;
      core.scale.setScalar(core.userData.size*(.55+.45*power)*(1+.35*seen)); aura.scale.setScalar(aura.userData.size*(.6+.5*power)); aura.material.opacity=.35+.45*power*(.6+.4*seen);
      grey.emissiveIntensity=.06+.32*power*(.5+.5*seen);
      puffs.forEach(([cloud,x],i)=>{cloud.position.x=x+.16*Math.sin(t*.3+i*1.7);});
      city.rotation.y=-.12+.05*Math.sin(t*.3);
    },
  };
}
