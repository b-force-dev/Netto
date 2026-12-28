import * as THREE from 'three';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { tau } from './kit.js';
import { distanceRows } from './counted.js';

function volume(root,kit){
  const {group,box,ball,plate,solid}=kit;
  const book=group(root);
  const gold='#ffc76a',navy='#253153',leather='#394977';
  box(book,'#edc48c',.052,0,0,3.257,4.479,.786,.067);
  for(const z of [-.423,.423])box(book,navy,0,0,z,3.487,4.734,.118,.043);
  box(book,leather,-1.644,0,0,.409,4.723,.967,.161);
  for(const y of [-2.121,-1.816,1.816,2.121])box(book,gold,-1.65,y,0,.416,.062,.987,.023);
  for(const s of [-1,1]){
    box(book,gold,.115,s*2.087,.491,2.762,.043,.017);
    box(book,gold,.115+s*1.358,0,.491,.046,4.175,.017);
    for(const a of [-1,1])box(book,gold,.114+a*1.356,2.078*s,.507,.178,.177,.043).rotation.z=.785;
  }
  for(let i=0;i<7;i++)box(book,'#ac8154',1.686,0,(i-3)*.094,.019,4.327,.021);
  const compass=group(book,.126,.112,.512);
  for(let i=0;i<16;i++){
    const a=tau*i/16,r=i%2?.936:.981;
    ball(compass,gold,r*Math.sin(a),r*Math.cos(a),0,.044,.044,.024);
  }
  const flash=Array.from({length:16},(_,i)=>{
    const a=tau*i/16,r=i%2?.257:i%4?.624:1.393;
    return [.754*r*Math.sin(a),r*Math.cos(a)];
  });
  plate(compass,gold,flash,.032,.009);
  ball(compass,'#ffefe1',0,0,.043,.123,.123,.053);
  box(book,'#d64234',.827,-2.253,0,.418,.041,.927);
  const ribbon=plate(book,'#c82b43',[[-.191,.125],[.191,.125],[.191,-.677],[0,-.52],[-.191,-.677]],.044,.01);
  ribbon.position.set(.826,-2.282,.489);
  solid(book);
  return book;
}

// Alle ruggen van een druk delen één geometrie en één tekenopdracht.
function spines(parent,kit){
  const shape=bake((spine,{box})=>{
    box(spine,'#ffffff',0,0,0,.913,.952,.993);
    box(spine,'#e6e2d4',0,.474,0,.723,.049,.908);
    for(const y of [-.379,.374])box(spine,'#ffe584',0,y,.503,.901,.069,.037);
    box(spine,'#453044',0,.179,.511,.572,.14,.029);
  });
  const books=kit.batch(parent,shape,matte(),790);
  const slats=kit.batch(parent,new THREE.BoxGeometry(1,1,1),'#ae7147',14);
  const casework=kit.group(parent);
  const wood='#683d34';
  kit.box(casework,'#352438',0,0,-.572,1.027,1.043,.114);
  for(const s of [-1,1]){
    kit.box(casework,wood,s*.522,0,0,.043,1.054,1.341);
    kit.box(casework,'#a96941',0,s*.532,0,1.126,.057,1.457);
    kit.box(casework,'#e1ac68',0,s*.519,.733,1.109,.011,.022);
  }
  kit.solid(casework);
  const distant=kit.group(parent,0,.021,.044);
  const overflow=distanceRows(distant,kit,x=>{
    x.fillStyle='#7487ef';x.fillRect(4,4,86,88);
    x.fillStyle='#ffd663';x.fillRect(5,12,84,5);x.fillRect(5,77,84,5);
    x.fillStyle='#fff1bc';x.fillRect(22,25,52,9);
  });
  const palette=['#4a87c9','#ffb467','#b04b34','#4f9a87','#e3b152','#7669ae','#ed8874'];
  return n=>{
    distant.visible=n>790;
    books.mesh.visible=slats.mesh.visible=!distant.visible;
    if(distant.visible){
      casework.scale.set(6.187,4.879,.46);
      return overflow(n,6.151,4.849,41,.314);
    }
    const rows=Math.max(1,Math.ceil(Math.sqrt(n/5.93)));
    const columns=Math.ceil(n/rows);
    const dx=Math.min(1.122,6.241/columns,4.897/rows*.277),dy=Math.min(3.711,dx/.277);
    casework.scale.set(columns*dx+.102,rows*dy,dx*2.087);
    books.update(n,(o,i)=>{
      const row=Math.floor(i/columns),size=Math.min(columns,n-row*columns);
      const short=i%5===0?.139:i%3===0?.081:0;
      o.position.set((i%columns-(size-1)/2)*dx,((rows-1)/2-row-short/2)*dy,0);
      o.scale.set(dx,dy*(.91-short),dx*2.057);
      return palette[(Math.floor(i/5)+2*row+(i%5===1?3:0))%palette.length];
    });
    slats.update(rows,(o,i)=>{
      o.position.set(0,((rows-1)/2-i-.512)*dy,0);
      o.scale.set(columns*dx+.102,dy*.087,dx*2.451);
    });
  };
}
export function books(root,kit){
  const book=volume(root,kit);
  const archive=kit.group(root),fill=spines(archive,kit);
  blot(book,3.243,1.465,'#1a143a',.512,-3.104);
  let alone=false;
  return {
    height:7.532,width:8.383,dir:[1.541,1.733,10],halo:'#ffce94',
    set(n,real){
      book.visible=n<2;
      alone=n===1;
      archive.visible=!book.visible;
      // Houd in het gezamenlijke eindbeeld de buitenste boeken vrij van het somteken.
      archive.scale.setScalar(real?.735:1);
      if(archive.visible)fill(n);
    },
    update(t){
      book.rotation.y=(alone?.836:-.159)+.121*Math.sin(.631*t);
      book.rotation.z=.074;
      archive.rotation.y=.084+.082*Math.sin(.611*t);
    },
  };
}
