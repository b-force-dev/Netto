// Een bekend ding dat op het onderwerp zit of staat en zo de maat laat zien. Past het niet meer, dan komt er een ander.
import * as THREE from 'three';
import { V } from '../worlds.js';
import { matte } from '../studio.js';

/* list: { upto: tot en met dit getal, cm: echte hoogte, make: vorm met de voet op nul, at: plek, y: draaiing }.
   Een centimeter is hier 1/n: het onderwerp zelf blijft één eenheid groot. */
export function guests(parent,kit,list) {
  const made=new Map();
  let now=null, n=0;
  const load=item=>{
    if (!made.has(item)) {
      const g=kit.group(parent,...item.at), geo=item.make();
      geo.computeBoundingBox();
      const box=geo.boundingBox, m=kit.mesh(g,geo,matte());
      m.position.y=-box.min.y;
      m.rotation.y=item.y||0;
      made.set(item,{ g,h:box.max.y-box.min.y,size:0,cm:0 });
    }
    return made.get(item);
  };
  return {
    set(value) {
      n=value;
      now=n?list.find(item=>n<=item.upto):null;
      if (now) load(now);
    },
    // Geeft terug hoe hoog het geheel wordt, zodat alles in beeld past.
    step(k,t) {
      let top=0;
      for (const [item,q] of made) {
        const on=item===now;
        q.size+=((on?1:0)-q.size)*k;
        if (on) { const goal=item.cm/n; q.cm=q.cm&&k<1?q.cm*Math.pow(goal/q.cm,k):goal; }
        q.g.visible=q.size>.02;
        q.g.scale.setScalar(Math.max(.0001,q.size*q.cm/q.h));
        q.g.rotation.y=.05*Math.sin(t*.9);
        if (on) top=item.at[1]+q.cm;
      }
      return top;
    },
  };
}
