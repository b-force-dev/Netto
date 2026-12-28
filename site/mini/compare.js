import * as THREE from 'three';
import { landmark } from '../landmarks.js';
import { matte, blot } from '../studio.js';

// Dezelfde vergelijkingen en afmetingen als in lengths.js, hier in centimeters.
// Voor een heel klein voorwerp is een lat met centimeterstreepjes herkenbaarder.
function reference(n) {
  if (n < 6) return ['short',5,'y'];
  if (n < 48) return ['ruler',30,'y'];
  if (n < 330) return ['you',175,'y'];
  if (n < 2100) return ['bus',440,'y'];
  if (n < 16700) return ['liberty',9300,'y'];
  if (n < 55600) return ['eiffel',33000,'y'];
  return ['burj',82800,'y'];
}

function ruler(parent,kit,count) {
  const {box,disc,ring,solid}=kit;
  const w=Math.min(count*.31,4.35);
  box(parent,'#e5a945',0,count/2,0,w,count,w*.117,.049);
  box(parent,'#ffde84',0,count/2,.055*w,w*.976,count,.012*w);
  for(let i=0;i<=count;i++) {
    const l=i%5===0 ? w*.637 : w*.323;
    box(parent,'#513830',-w*.47+l/2,i,.069*w,l,.047,.03);
    if(i===count)continue;
    for(let j=1;j<10;j++) {
      const short=w*(j===5?.235:.128);
      box(parent,'#725133',-w*.47+short/2,i+j*.1,.069*w,short,.018,.02);
    }
  }
  box(parent,'#c24626',.409*w,count*.5,.071*w,.041*w,count*.967,.03);
  disc(parent,'#523029',.216*w,count-w*.269,w*.08,w*.087,w*.024).rotation.x=Math.PI/2;
  ring(parent,'#b67e31',.216*w,count-w*.269,w*.101,w*.089,w*.022);
  solid(parent);
}

// Gebruik de echte uitersten van het model. Zo telt ook de staart of de bovenkant van de lijst mee.
function subject(root,kit,build,axis) {
  const stand=kit.group(root), art=kit.group(stand);
  const move=build(art);
  const bounds=new THREE.Box3().setFromObject(art,true);
  const size=bounds.getSize(new THREE.Vector3()),mid=bounds.getCenter(new THREE.Vector3());
  art.position.sub(new THREE.Vector3(mid.x,bounds.min.y,mid.z));
  blot(stand,size.x*.81,size.z*.704+size.x*.132,'#151337',.42,.001);
  return {stand,move,w:size.x,h:size.y,d:size.z,unit:size[axis]};
}

export function compare(root,kit,build,{axis='x',halo='#7fb5ff',tilt=1.68,unit}={}) {
  const main=subject(root,kit,build,axis);
  if(unit)main.unit=unit;
  const references=new Map();
  function getRef(key,cm,axis) {
    if(!references.has(key)) {
      const item=subject(root,kit,group=>{
        if(key==='ruler'||key==='short')return ruler(group,kit,cm);
        const mesh=kit.mesh(group,landmark(key),matte());
        mesh.rotation.y=key==='bus'?.464:key==='you'?.311:.39;
      },axis);
      // landmark('you') is één eenheid hoog tot de kruin. De hand steekt er iets bovenuit.
      if(key==='you')item.unit=1;
      references.set(key,item);
    }
    return references.get(key);
  }

  let other, desired, now, cm;
  return {
    height:7.7,width:8.28,dir:[.57,tilt,10],look:[0,0,0],halo,
    set(n){
      desired=n;
      if(other)other.stand.visible=false;
      other=null;
      if(n){
        const ref=reference(n);
        cm=ref[1];
        other=getRef(...ref);
        other.stand.visible=true;
      }
    },
    update(t,dt){
      const blend=dt ? 1-Math.exp(-dt*9) : 1;
      if(!now || !desired || !dt)now=desired;
      else now=Math.exp(Math.log(now)+(Math.log(desired)-Math.log(now))*blend);
      const ratio=other ? now/main.unit : 1;
      const scale=other ? cm/other.unit : 0;
      const a=main.w*ratio,b=other ? other.w*scale:0;
      const height=Math.max(main.h*ratio,other ? other.h*scale:0);
      const depth=Math.max(main.d*ratio,other ? other.d*scale:0);
      const gap=other ? Math.max(a+b,height)*.125 : 0;
      // De voorwerpen staan op één lijn. Camera en vloer bewegen met het grootste mee.
      const fit=Math.min(6.88/(a+gap+b+depth*.11),6.18/(height+depth*(.1+tilt/10)));
      const base=-height*fit*.49;
      main.stand.scale.setScalar(ratio*fit);
      main.stand.position.set((b+gap)*fit*.5,base,0);
      if(other) {
        other.stand.position.set(-(a+gap)*fit*.5,base,0);
        other.stand.scale.setScalar(scale*fit);
      }
      root.rotation.y=Math.sin(t*.483)*.054;
      main.move?.(t,now);
    },
  };
}
