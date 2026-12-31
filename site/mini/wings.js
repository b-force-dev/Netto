import * as THREE from 'three';
import { tamed } from './flow.js';
import { corcovado } from './corcovado.js';
import { endurance } from './endurance.js';

// Het klavier begint op A. Na B en E komt geen zwarte toets.
function keyboard(root,kit) {
  const {group,box,rod,ball,batch,solid}=kit;
  const keys=group(root),frame=group(keys),ebony='#141323',gold='#ecb759';
  const black=group(keys),white=group(keys);
  box(white,'#fffae9',0,0,0,.967,.222,2.38,.032);
  box(white,'#f1deb8',0,-.116,1.08,.937,.073,.162,.019);
  box(black,'#100e1a',0,.198,-.465,.606,.328,1.406,.042);
  box(black,'#302e37',0,.353,-.474,.54,.037,1.327,.016);
  const copies=(g,count)=>{
    const part=solid(g).children[0];
    keys.remove(g);
    return batch(keys,part.geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.29}),count);
  };
  const naturals=copies(white,110),sharps=copies(black,72);
  box(frame,ebony,0,-.285,-.13,1,.334,2.94,.035);
  box(frame,'#943433',0,.051,-1.192,1,.381,.086,.02);
  box(frame,ebony,0,.431,-1.416,1,1.55,.374,.051);
  box(frame,'#272139',0,1.22,-1.715,1,.12,1.093,.037);
  box(frame,gold,0,1.104,-1.207,1,.026,.028);
  box(frame,gold,0,-.283,1.343,1,.024,.021);
  box(frame,'#834338',0,-.492,-.155,1,.108,2.926,.019);
  solid(frame);
  const cheeks=[-1,1].map(s=>{
    const g=group(keys);
    box(g,ebony,0,.022,-.147,.319,.899,3.015,.071);
    box(g,'#262635',0,.793,-1.504,.314,.942,.792,.064);
    box(g,gold,0,-.285,1.362,.311,.023,.024);
    return solid(g);
  });
  const lyre=group(keys,0,.752,-1.201);
  for(const s of [-1,1]) {
    kit.curve(lyre,gold,[[0,-.157,0],[.17*s,-.056,0],[.141*s,.09,0],[.195*s,.146,0]],.02);
    ball(lyre,gold,.195*s,.146,0,.031);
  }
  for(let i=-1;i<2;i++) rod(lyre,gold,[.043*i,-.096,0],[.057*i,.094,0],.007);
  rod(lyre,gold,[-.148,.091,0],[.148,.091,0],.015);
  solid(lyre);
  const after=[];
  for(let i=0;after.length<72;i++) if(i%7!==1&&i%7!==4) after.push(i);
  return {width:9.66,height:6,dir:[3.7,7.8,8.5],look:[0,.19,-.31],halo:'#ff9558',
    set(n) {
      const count=Math.round(tamed(n||9,39,72)),num=Math.max(5,after[count-1]+2+(count%5===1?1:0));
      const w=3.38+5.33*num/(num+24),step=w/num;
      frame.scale.x=w;
      cheeks.forEach((g,i)=>g.position.x=(i-.5)*(w+.314));
      naturals.update(num,(o,i)=>{o.position.x=(i+.5-num/2)*step;o.scale.x=step;});
      sharps.update(count,(o,i)=>{o.position.x=(after[i]+1-num/2)*step;o.scale.x=step;});
    }};
}
export default [keyboard,corcovado,endurance];
