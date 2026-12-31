import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { blot, blotGeo, blotMaterial } from '../studio.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { tamed } from './flow.js';
import { light } from './contour.js';
import kingcobra from './kingcobra.js';
import lemon from './lemon.js';

// Tafel, kroon, rondist en paviljoen. De grote stenen hebben elk een eigen slijpvorm.
function cut(kind) {
  const pos=[],rgb=[];
  const spectrum=['#7b97db','#f4faff','#b5deff','#faf9ff','#5574b3','#9baee5','#edeeff','#d5edff','#b3c9f5','#3c558e','#ffffff','#e4deff'];
  function point(i,r,h) {
    const a=tau*i/16,x=Math.sin(a),z=Math.cos(a);
    if(kind===1)return [r*x*(.76+.24*z),h,r*z*1.14];
    if(kind===2)return [r*Math.sign(x)*Math.sqrt(Math.abs(x))*.8,h,1.03*r*Math.sign(z)*Math.sqrt(Math.abs(z))];
    return [x*r,h,z*r];
  }
  function facet(a,b,c,k) {
    const shade=new THREE.Color(spectrum[k%spectrum.length]);
    pos.push(...a,...b,...c);
    for(const f of [.84,1,1.19])rgb.push(shade.r*f,shade.g*f,shade.b*f);
  }
  for(let i=0;i<16;i++){
    const a=point(i,1,0),b=point(i+1,1,0),c=point(i,.99,-.075),d=point(i+1,.99,-.075);
    const e=point(i,.549,.315),f=point(i+1,.549,.315),g=point(i+.5,.767,.236);
    facet(a,b,g,i*7);facet(a,g,e,i+3);facet(b,g,f,i*3+5);facet(g,f,e,i+6);
    facet(a,c,b,1);facet(c,b,d,i*7+1);facet(c,d,[0,-.896,0],i*7+3);
    const p=point(i+.49,.28,.316);
    facet([0,.318,0],e,p,i+5);facet([0,.318,0],p,f,i*5);facet(p,e,f,i+7);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
  return geo;
}

function diamonds(root,kit) {
  const {group,lathe,ring,batch}=kit;
  mood(root,{keyColor:'#fff7ed',skyColor:'#dedfff',rimColor:'#a5bcff',sky:.84,key:1.75,rim:2.22});
  const gold=new THREE.MeshStandardMaterial({color:'#eeba6b',metalness:.37,roughness:.27});
  const velvet=new THREE.MeshStandardMaterial({color:'#212246',roughness:1});
  lathe(root,velvet,[[0,-.62],[3.02,-.62],[3.31,-.42],[3.41,-.24],[3.35,-.1],[3.26,0],[0,0]],96);
  for(const [r,h] of [[3.31,-.04],[3.403,-.225],[3.181,.005]])ring(root,gold,0,h,0,r,.028).rotation.x=Math.PI/2;
  blot(root,4.7,4.7,'#210f33',.79,-.67);
  const shapes=[0,1,2].map(cut),crystal=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const glints=[],set=Array.from({length:3},()=>[]);
  const gems=shapes.map(g=>batch(root,g,crystal,42));
  const shadows=batch(root,blotGeo(),blotMaterial('#070514',1),42);
  for(let i=0;i<3;i++){
    const star=group(root);
    for(const s of [-1,1]){
      const ray=light(star,'#fffffd',0,0,0,1,.95);
      ray.scale.set(1.05,.095,1);
      ray.material.rotation=.22+s*Math.PI/4;
    }
    light(star,'#c4faff',0,0,0,.54,.87);
    glints.push(star);
  }
  return {width:6.97,height:6.63,dir:[.7,13,8],halo:'#f9edff',
    set(n) {
      const count=Math.round(tamed(n||3,12,42));
      const rings=count<=4?[count]:count<=9?[1,count-1]:count<=19?
        [Math.round(count*.315),count-Math.round(count*.315)]:
        [Math.round(count*.145),Math.round(count*.327),count-Math.round(count*.145)-Math.round(count*.327)];
      // De straal volgt uit de breedte van één steen en de afstand tot de vorige kring.
      const places=[];
      let radius=-2.21;
      for(const amount of rings){
        radius=Math.max(radius+2.21,amount===1?0:1.101/Math.sin(Math.PI/amount));
        for(let i=0;i<amount;i++){
          const a=tau*i/amount+.74*radius;
          places.push([Math.sin(a)*radius,Math.cos(a)*radius]);
        }
      }
      const size=3.085/(radius+1.231);
      for(const row of set)row.length=0;
      shadows.update(count,(o,i)=>{
        const x=places[i][0]*size,z=places[i][1]*size;
        const b=size*(i===0?1.014:.82+.1*rnd(i+5));
        const shape=[1,2,0,0,1,2,0][i%7];
        set[shape].push({i,x,z,b});
        o.position.set(x,.012,z);o.scale.set(1.56*b,1,1.52*b);
        if(i<3)glints[i].position.set(x-.52*b,.65*b,z+.58*b);
      });
      glints.forEach((g,i)=>g.visible=i<count);
    },
    update(t) {
      gems.forEach((batch,j)=>batch.update(set[j].length,(o,k)=>{
        const {i,x,z,b}=set[j][k];
        o.position.set(x,.44*b,z);o.scale.setScalar(b);
        o.rotation.set(-.115+.062*Math.sin(.85*t+3*i),i*1.23+.055*Math.cos(t+i),.129*Math.sin(i),'YXZ');
      }));
      glints.forEach((g,i)=>g.scale.setScalar((.16+.97*(.5+.5*Math.cos(t*2.41+i*3.86))**4)*g.position.y*1.81));
    }};
}
export default [kingcobra,diamonds,lemon];
