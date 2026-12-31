// Snelste goal, jaren in de cel en de oudste kat op haar taart.
import { cake, cakeFrame, DECK } from './ages.js';
import { sittingCat } from './pets.js';
import { kickoff } from './kickoff.js';
import { prisonCell } from './prisoncell.js';

function oldestCat(root,kit) {
  const top=cake(root,kit,{cream:'#fff0cd',sponge:'#a35842',accent:'#ff8d51'});
  const cat=sittingCat(root,kit);
  cat.group.position.set(0,DECK,-.08);
  cat.group.scale.setScalar(1.532);
  cat.group.rotation.y=-.235;
  return {
    ...cakeFrame,halo:'#ffbe87',
    set(n){top.set(n);},
    update(t,dt){
      top.update(t,dt);
      cat.pose(t);
      root.rotation.y=.122*Math.sin(t*.45);
    },
  };
}

export default [kickoff, prisonCell, oldestCat];
