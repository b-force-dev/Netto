import * as THREE from 'three';
import { V, rnd } from '../worlds.js';
import { compact, tau } from './kit.js';

// Sla met twee gerimpelde randen. Zo blijft de vorm zichtbaar tussen de broodjes.
function lettuce(parent,{mesh},y,seed) {
  const shape=new THREE.RingGeometry(.54,1.81,100,5);
  const p=shape.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i),z=p.getY(i),a=Math.atan2(z,x)+seed,r=Math.hypot(x,z);
    const edge=(r-.54)/1.27;
    const wave=1+edge*(.052*Math.sin(13*a)+.06*Math.cos(8*a));
    p.setXYZ(i,x*wave,edge*(.075*Math.sin(22*a)+.1*Math.cos(12*a)),z*wave);
  }
  shape.computeVertexNormals();
  for(const [color,off] of [['#539d24',-.055],['#99cf35',.025]]){
    const leaf=mesh(parent,shape,new THREE.MeshStandardMaterial({color,side:THREE.DoubleSide}),0,y+off,0);
    leaf.rotation.y=off*5;
  }
}

export function burger(root,kit) {
  const {group,ball,box,lathe,ring,disc,curve,batch,solid}=kit;
  const stack=group(root,-.18,.04,0);
  const bread='#d8832b',toast='#f6aa42',meat='#612c20';
  const base=group(stack),middle=group(stack),crown=group(stack);
  lathe(base,bread,[[0,-1.69],[1.41,-1.69],[1.64,-1.64],[1.74,-1.5],[1.76,-1.35],[1.74,-1.27],[0,-1.27]]);
  for(const [part,y] of [[base,-.95],[middle,.19]]){
    lathe(part,meat,[[0,y-.18],[1.62,y-.18],[1.77,y-.12],[1.79,y+.04],[1.7,y+.16],[0,y+.16]]);
    for(let i=0;i<38;i++){
      const a=i/38*tau;
      ball(part,i%3?'#79371e':'#54281c',Math.sin(a)*1.72,y-.007+.117*(rnd(i)-.5),Math.cos(a)*1.72,.133,.123,.119);
    }
    const cheese=box(part,'#ffb316',0,y+.188,0,2.95,.088,2.95,.063);
    cheese.rotation.y=y-.24;
    for(let i=0;i<9;i++){
      const a=i/9*tau;
      box(part,'#fff0c8',Math.cos(a)*1.47,y+.27,Math.sin(a)*1.47,.18,.13,.166,.046).rotation.y=a;
    }
  }
  lathe(middle,toast,[[0,-.483],[1.69,-.483],[1.77,-.41],[1.8,-.25],[1.73,-.148],[0,-.148]]);
  for(let i=0;i<6;i++){
    const a=i/6*tau;
    const x=1.19*Math.sin(a),z=1.19*Math.cos(a);
    disc(crown,'#567712',x,.68,z,.531,.119);
    disc(crown,'#9dac2d',x,.75,z,.495,.032);
  }
  lathe(crown,bread,[[0,.771],[1.65,.771],[1.78,.835],[1.8,.951],[1.73,1.19],[1.55,1.397],
    [1.32,1.538],[.99,1.677],[.62,1.767],[.26,1.814],[0,1.819]],64);
  solid(base);solid(middle);solid(crown);
  lettuce(base,kit,-.575,1);
  lettuce(middle,kit,.58,2);
  const seed=batch(crown,new THREE.SphereGeometry(1,8,6),'#fff2b1',73);
  seed.update(73,(o,i)=>{
    const a=2.399963*i,r=Math.sqrt(i+.42)*.192;
    o.position.set(Math.sin(a)*r,1.841-.181*r*r-.012*r**4,Math.cos(a)*r);
    o.rotation.set(.384*r,a,1.34*rnd(i),'YXZ');
    o.scale.set(.047,.031,.103);
  });
  const coin=group(root,1.93,-.9,1.67);
  disc(coin,'#ec9420',0,0,0,.717,.162,.717,48).rotation.x=Math.PI/2;
  for(const z of [-.08,.08])ring(coin,'#ffdb58',0,0,z,.632,.058);
  curve(coin,'#fff1a0',[[.196,.212,.126],[.052,.295,.126],[-.153,.234,.126],[-.245,0,.126],[-.153,-.234,.126],[.052,-.295,.126],[.196,-.212,.126]],.056);
  box(coin,'#fff1a0',-.026,0,.123,.07,.87,.062,.032);
  solid(coin);
  let expand=0;
  return {
    height:6.6,width:7.45,dir:[1.15,2.6,10],marker:V(1.99,-2.33,1.59),halo:'#ffb561',
    set(n){ expand=n ? .55*compact(n,49) : .014; },
    update(t){
      stack.rotation.y=Math.sin(.4*t)*.32;
      stack.position.y=Math.sin(1.25*t)*.061;
      base.position.y=-expand;
      crown.position.y=expand;
      coin.rotation.set(.04,.04+Math.sin(.79*t)*.4,-.14);
      coin.position.y=-.9+.105*Math.sin(1.66*t+.83);
    },
  };
}
