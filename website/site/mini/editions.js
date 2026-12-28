import { blot } from '../studio.js';
import { coins } from './coins.js';
import { trainer } from './shoe.js';
import { declines } from './letters.js';
import { kittens } from './litter.js';

function design(root,kit) {
  const shoe=trainer(root,kit);
  const stack=kit.group(root,0,-2.253,.317);
  const shadow=blot(root,3.8,1.98,'#231538',.53,-2.284);
  const price=coins(stack,kit);
  let y=0,aim=0;
  return {
    height:6.62,width:8.29,dir:[-.8,3.82,10],look:[0,0,0],halo:'#ffac91',
    set(n){price(n);aim=n?1:0;},
    update(t,dt){
      y+=(aim-y)*(dt ? 1-Math.exp(-dt*7):1);
      const scale=1.236-.208*y;
      shoe.scale.setScalar(scale);
      shoe.position.set(0,-1.33+1.538*y+.081*Math.sin(t*1.41),-.56*y);
      shoe.rotation.set(.103,-.279-.141*Math.sin(t*.66),.186-.059*y,'YXZ');
      shadow.material.opacity=.35+.134*y;
    },
  };
}

export default [design,declines,kittens];
