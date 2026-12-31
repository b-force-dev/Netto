import * as THREE from 'three';
import { noise } from '../clay.js';
import { blot } from '../studio.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { tau } from './kit.js';
import { hull, mix, paint, surface } from './contour.js';

// Onregelmatige, enigszins gebobbelde schil met kleine olieklieren.
function citron(kit,parent) {
  const {group,mesh,curve,ball}=kit;
  const fruit=group(parent);
  const rind=hull([[-1.53,.031,.003],[-1.48,.018,.118],[-1.34,.036,.189],[-1.18,.026,.441],
    [-.86,.015,.748],[-.44,.021,.942],[0,0,1],[.51,.005,.94],[.854,.012,.731],[1.11,.044,.436],
    [1.19,.06,.22],[1.275,.076,.157],[1.26,.084,.013]],(u,v,x,y,z)=>{
    const tone=noise(3*x,4*y,4*z);
    return mix('#edaa04','#fff42d',tone*.84+.16*noise(x*32,y*35,z*31));
  },128,120);
  const p=rind.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const d=1+.026*(noise(5*x,6*y,7*z)-.5)+.011*(noise(69*x,63*y,72*z)-.5);
    p.setXYZ(i,x*d,y*d,z*d*.96);
  }
  rind.computeVertexNormals();
  mesh(fruit,rind,paint({roughness:.58}));
  ball(fruit,'#788129',1.25,.09,0,.082,.141,.129);
  curve(fruit,'#6f6426',[[1.25,.078,0],[1.398,.184,.023],[1.51,.364,.02]],.045);
  for(const s of [-1,1]){
    const leaf=group(fruit,1.437,.249,.022);
    leaf.rotation.set(.16+s*.62,.53,s<0?2.16:1.02);
    const pt=(u,v)=>[v*(s<0?1.14:.872),Math.sin(v*Math.PI)*(.154+.22*Math.abs(u-.5))-.268*v*v,
      (u-.5)*Math.sin(v*Math.PI)**.88*.772+s*.228*v];
    mesh(leaf,surface(18,30,pt,(u,v)=>mix('#0c5525','#93b736',.19+u*.36+v*.23)),paint({roughness:.52}));
    curve(leaf,'#9cc447',Array.from({length:11},(_,i)=>pt(.5,i/10)),.012);
  }
  return fruit;
}

function porcelain(root,kit) {
  const {group,mesh,box,lathe,ring,solid}=kit;
  const table=group(root);
  for(let i=-6;i<=6;i++)box(table,['#ad693e','#985034','#ac6137'][Math.abs(i)%3],0,-.242,i*1.52,40,.22,1.515,.024);
  solid(table);
  const white=new THREE.MeshStandardMaterial({color:'#fff5e3',roughness:.33});
  lathe(root,white,[[0,-.13],[2.143,-.13],[2.481,-.042],[3.23,.219],[3.28,.302],[3.258,.34],[3.13,.321],[2.435,.056],[2.113,.009],[0,.009]],96);
  for(const [r,h,t] of [[3.248,.336,.032],[3.13,.321,.018],[2.455,.066,.015],[2.38,.054,.009]]){
    ring(root,'#1757a3',0,h,0,r,t).rotation.x=Math.PI/2;
  }
  mesh(root,surface(360,4,(u,v)=>{
    const r=2.783+.19*Math.sin(u*tau*32)+(v-.5)*.083;
    return [r*Math.cos(u*tau),.067+(r-2.435)*.382,r*Math.sin(u*tau)];
  }),new THREE.MeshStandardMaterial({color:'#2d6cba',side:THREE.DoubleSide}));
  blot(root,4.36,4.36,'#481c0c',.84,-.119);
}

export default function lemon(root,kit) {
  mood(root,{keyColor:'#fff6e3',skyColor:'#fff8eb',rimColor:'#f6ffff',sky:.91,key:2.06,rim:2.27});
  porcelain(root,kit);
  const fruit=citron(kit,root);
  const shadow=blot(root,1,1,'#763c00',.91,.026);
  let target=1.09,r=1.09;
  return {width:7.22,height:6.62,dir:[1.55,5.1,10],halo:'#fff4bb',
    set(n){
      target=n ? .313+1.415*Math.cbrt(n/(n+4842)) : 1.093;
    },
    update(t,dt) {
      r+=(target-r)*glide(dt);
      fruit.scale.setScalar(r);
      fruit.rotation.set(.726,.29+.022*Math.sin(t*.92),.227);
      fruit.position.set(-.188*r,r*.976,.063);
      shadow.scale.set(2.07*r,1,1.32*r);
      shadow.rotation.y=.283;
      root.position.y=-.681*r;
    }};
}
