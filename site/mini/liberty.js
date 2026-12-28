import * as THREE from 'three';
import { Clay } from '../clay.js';
import { landmark } from '../landmarks.js';
import { matte, blot } from '../studio.js';
import { compare } from './compare.js';
import { pulse } from './heartbeat.js';
import { upright } from './upright.js';

// Kopergroene studie van de hand. De beugel langs de wijsvinger markeert de gemeten lengte.
function hand(parent,kit){
  const {group,mesh,rod,disc,solid}=kit;
  const copper='#6bb1a3',dark='#4f9185',bright='#abd6af';
  const form=new Clay(copper,.038);
  form.slab([.069,.542,-.045],[.867,.876,.411],.179)
    .limb([.071,.103,-.026],[.073,.416,-.056],.296,.33)
    .ball([-.174,.541,.102],[.219,.309,.221])
    .limb([-.233,.798,-.053],[-.261,1.036,-.069],.124,.122);
  form.tube([[-.26,1,-.068],[-.282,1.391,-.066],[-.285,1.693,-.031],[-.291,1.912,.019]],[.118,.113,.099,.085]);
  for(let i=0;i<3;i++){
    const x=-.032+i*.198,y=1.065-.064*i,r=.109-.007*i;
    form.tube([[x,.783,-.053],[x,y,-.066],[x-.014,y+.026,.174],[x-.031,y-.132,.323],[x-.026,y-.261,.294]],[r,r,r,.887*r,.791*r],{k:.019});
  }
  form.tube([[-.225,.372,.088],[-.289,.599,.283],[-.153,.793,.436],[.067,.814,.465]],[.15,.128,.116,.094],{k:.043});
  form.ball([.031,.821,.544],[.079,.054,.019],{c:bright,k:.012});
  mesh(parent,form.build({cell:.029,box:[-.532,-.239,-.449,.598,2.067,.652],shade:.847}),matte());
  const marks=group(parent),gold='#ffdb75';
  for(const [y,color,r,h] of [[-.115,dark,.413,.18],[-.039,bright,.376,.05],[.053,copper,.327,.122]]){
    disc(marks,color,.072,y,-.034,r,h,r,36).scale.z=.927;
  }
  for(const y of [1.357,1.405,1.694]){
    const z=y<1.6?.031:.057;
    rod(marks,dark,[-.339,y,z],[-.29,y-.006,z+.016],.009);
    rod(marks,dark,[-.29,y-.006,z+.016],[-.212,y,z-.006],.009);
  }
  rod(marks,gold,[-.548,1,.022],[-.548,2,.022],.008);
  for(const y of [1,2])rod(marks,gold,[-.624,y,.022],[-.456,y,.022],.014);
  solid(marks);
}

function finger(root,kit){
  const statue=kit.group(root,0,-2.889,0);
  const sculpture=kit.mesh(statue,landmark('liberty'),matte());
  sculpture.scale.setScalar(5.751);
  blot(statue,2.134,1.654,'#152538',.528,.014);
  const display=kit.group(root);
  let multiplier;
  const scale=compare(display,kit,art=>{
    hand(art,kit);
    art.rotation.y=-.19;
    // De beugel is één model-eenheid hoog. De vergelijker past de hele hand in beeld.
    multiplier=new THREE.Box3().setFromObject(art,true).getSize(new THREE.Vector3()).y;
  },{axis:'y',tilt:1.168,halo:'#79e0be'});
  return {
    ...scale,
    set(n){
      statue.visible=!n;
      display.visible=!!n;
      if(n)scale.set(n*multiplier);
    },
    update(t,dt){
      if(display.visible)scale.update(t,dt);
      else statue.rotation.y=-.271+.168*Math.sin(.53*t);
    },
  };
}

export default [pulse,upright,finger];
