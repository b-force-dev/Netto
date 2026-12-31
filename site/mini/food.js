import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { tau } from './kit.js';
import { coins } from './coins.js';
import { blot } from '../studio.js';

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

export function burger(space,kit) {
  const {group,ball,box,lathe,disc,batch,solid}=kit;
  const root=group(space),low=-2.483;
  const stack=group(root);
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
  const shelf=group(root,0,-2.445,.332);
  const price=coins(shelf,kit,'¢');
  blot(root,3.8,1.98,'#3b1725',.41,-2.483);
  let move=0,aim=0,lift=0;
  return {
    height:7.09,width:7.59,dir:[.533,3.747,10],halo:'#ffb561',
    // Hoge stapels tillen de burger op; het geheel blijft in beeld.
    set(n){lift=Math.max(0,price(n)-.95);aim=n?1:0;const k=6.8/(6.8+lift);root.scale.setScalar(k);root.position.y=low*(1-k);},
    update(t,dt){
      move+=(aim-move)*(dt ? 1-Math.exp(-dt*8):1);
      stack.rotation.y=Math.sin(.4*t)*.32;
      stack.scale.setScalar(1.177-.281*move);
      stack.position.set(0,.852*move+lift+Math.sin(1.25*t)*.061,-.51*move);
      base.position.y=-.098*move;
      crown.position.y=.098*move;
    },
  };
}
