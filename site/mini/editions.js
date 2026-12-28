import * as THREE from 'three';
import { join, orb, place } from '../clay.js';
import { basket } from '../scenery.js';
import { bake } from '../craft.js';
import { blot, matte } from '../studio.js';
import { coins } from './coins.js';
import { trainer } from './shoe.js';
import { counted } from './counted.js';
import { sittingCat } from './pets.js';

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

function manuscript(parent,kit) {
  const {group,box,ball,rod,plate,disc,solid}=kit;
  const book=group(parent,-.523,0,0);
  const blue='#163b6c',gold='#ecb74a',red='#cb3539',paper='#ffedcd';
  box(book,paper,.09,.015,0,2.978,.691,2.571,.036);
  for(const y of [-.373,.391])box(book,blue,0,y,0,3.336,.146,2.723,.054);
  box(book,blue,-1.598,0,0,.331,.879,2.737,.113);
  for(const z of [-1.17,-.87,.871,1.17])box(book,gold,-1.607,0,z,.354,.887,.061,.031);
  for(let i=0;i<5;i++){
    box(book,'#d7ad71',.091,-.219+i*.111,1.284,2.96,.014,.017);
    box(book,'#e3bd83',1.578,-.219+i*.111,0,.014,.014,2.562);
  }
  for(const s of [-1,1]){
    box(book,gold,s*1.392,.467,0,.031,.023,2.284);
    box(book,gold,0,.468,s*1.131,2.81,.023,.032);
    for(const z of [-1.12,1.12])box(book,gold,s*1.381,.48,z,.183,.043,.181,.019).rotation.y=.786;
  }
  const cover=group(book,0,.488,0);
  cover.rotation.x=-Math.PI/2;
  const star=Array.from({length:8},(_,i)=>{
    const a=i*Math.PI/4,r=i%2?.164:.576;
    return [Math.sin(a)*r,Math.cos(a)*r];
  });
  plate(cover,gold,star,.017,.007);
  box(book,red,.76,-.099,1.344,.369,.05,.22,.025);
  const mark=plate(book,red,[[-.183,0],[.183,0],[.183,-.777],[0,-.637],[-.183,-.777]],.033,.013);
  mark.position.set(.764,-.097,1.449);
  const ink=group(parent,1.374,.001,.182);
  disc(ink,'#251d44',0,.002,0,.426,.603,.395,8);
  disc(ink,gold,0,.312,0,.391,.094,.344,8);
  disc(ink,'#2c214d',0,.426,0,.266,.16);
  disc(ink,gold,0,.519,0,.319,.061);
  disc(ink,'#141736',0,.56,0,.241,.031);
  const plume=group(ink,0,.586,0);
  plume.rotation.z=-.466;
  rod(plume,gold,[0,-.132,0],[0,1.934,0],.024);
  plate(plume,'#fff6df',[[0,.44],[-.223,.555],[-.357,.798],[-.133,.73],[-.349,.892],[-.424,1.143],[-.161,1.016],[-.39,1.25],[-.32,1.563],[-.139,1.828],[0,1.978]],.043,.012);
  plate(plume,'#f1d0a6',[[0,.44],[.289,.678],[.361,.974],[.161,.869],[.366,1.079],[.316,1.336],[.13,1.21],[.267,1.47],[.188,1.68],[0,1.978]],.043,.012);
  ball(plume,gold,0,.407,0,.041);
  solid(parent);
}

function declines(root,kit) {
  const volume=kit.group(root), letters=kit.group(root);
  manuscript(volume,kit);
  const geo=bake((group,{box,rod,disc})=>{
    box(group,'#fff2cb',0,0,0,.987,.618,.074,.034);
    for (const side of [-1,1]){
      rod(group,'#cca878',[side*.467,.283,.042],[0,-.092,.047],.012);
      rod(group,'#ddc38e',[side*.459,-.282,.044],[side*.111,-.002,.048],.011);
    }
    disc(group,'#cd342b',0,-.041,.083,.167,.068,.167,12).rotation.x=Math.PI/2;
    for(const side of [-1,1])box(group,'#fff1c8',0,-.04,.122,.041,.219,.021,.01).rotation.z=side*.785;
  });
  const mail=counted(letters,kit,{
    geo,material:matte(),wide:1.482,maxSize:2.188,limit:160,
    draw(x){
      x.fillStyle='#ffedcd';x.fillRect(4,6,88,84);
      x.fillStyle='#b59466';x.beginPath();x.moveTo(4,6);x.lineTo(48,57);x.lineTo(92,6);x.fill();
      x.fillStyle='#e14335';x.beginPath();x.ellipse(48,51,14,20,0,0,Math.PI*2);x.fill();
    },
  });
  let active=0,shown=0;
  return {
    height:7.46,width:8.32,dir:[.35,2.27,10],halo:'#dbacff',
    set(n){
      active=n?1:0;
      letters.position.set(0,-1.666,.23);
      letters.rotation.x=-.13;
      mail(n,6.949,2.79);
    },
    update(t,dt) {
      shown+=(active-shown)*(dt?1-Math.exp(-8*dt):1);
      volume.position.set(-.295,.06+1.076*shown+.053*Math.sin(t*1.69),-.21);
      volume.rotation.set(.207,-.272+.094*Math.sin(t*.74),.019);
      volume.scale.setScalar(1.217-.37*shown);
    },
  };
}

function kitten() {
  const coat='#fff2e1',cream='#ffffff',ink='#352331';
  const parts=[[orb(0,-.13,0,.269,.284,.248,undefined,8),coat],
    [orb(0,.141,.032,.359,.278,.26,undefined,9),coat],
    [orb(0,.012,.248,.137,.077,.055,undefined,6),cream],
    [orb(0,.039,.302,.044,.032,.023,undefined,6),ink]];
  for(const s of [-1,1]){
    parts.push([place(new THREE.ConeGeometry(.152,.302,5),.207*s,.365,.059,1,1,.76,[0,0,-s*.411]),coat],
      [orb(s*.14,.143,.264,.039,.054,.033,undefined,6),ink],
      [orb(s*.129,-.371,.17,.104,.065,.114,undefined,6),cream]);
  }
  return join(parts);
}

function kittens(root,kit) {
  const nest=kit.group(root);
  const cat=sittingCat(nest,kit);
  cat.group.position.set(0,.018,0);
  cat.group.scale.setScalar(1.326);
  const bed=kit.mesh(nest,basket(),matte());
  bed.scale.setScalar(.681);
  const pack=kit.group(root,0,-1.217,.46);
  const paint=['#f8bc75','#e5ebf1','#b7a99d','#df8753','#b99672','#f5cd9f','#9498ac'];
  const babies=counted(pack,kit,{
    geo:kitten(),material:matte(),tint:i=>paint[(i*3+Math.floor(i/7))%paint.length],
    wide:.839,maxSize:1.412,limit:650,
    draw(x){
      x.fillStyle='#ffcc93';x.beginPath();x.arc(48,45,34,0,Math.PI*2);x.fill();
      x.beginPath();x.moveTo(12,5);x.lineTo(44,23);x.lineTo(77,5);x.lineTo(80,49);x.lineTo(13,44);x.fill();
      x.fillStyle='#4b3023';x.fillRect(29,31,9,13);x.fillRect(57,31,9,13);
    },
  });
  let target=0,offset=0;
  return {
    height:8.048,width:8.851,dir:[0,1.793,10],halo:'#ffb487',
    set(n){
      target=n ? Math.min(1,.588+Math.sqrt(n)*.116) : 0;
      const h=1.876+target*1.916;
      pack.position.y=-3.213+h/2;
      babies(n,7.503,h);
    },
    update(t,dt) {
      offset+=(target-offset)*(dt?1-Math.exp(-dt*8):1);
      nest.position.y=-1.582+offset*2.824;
      nest.rotation.y=-.146+.13*Math.sin(t*.47);
      nest.scale.setScalar(1.844-1.026*offset);
      cat.pose(t);
    },
  };
}

export default [design,declines,kittens];
