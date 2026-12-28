import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { loft } from '../craft.js';
import { calendars } from './pieces.js';

// Het voorschip rust op de zeebodem. De lampen horen bij de onbemande camera.
function bow(root,kit){
  const {group,mesh,box,ball,rod,disc,solid}=kit;
  const steel='#493b41',rust='#a45b3c',wood='#925037',shadow='#222433',rim='#c68352';
  const liner=group(root,0,.03,0);
  const sections=[[-2.81,.873,.85],[-2.517,1.139,.953],[-2.172,1.061,.954],[-1.95,1.162,.944],[-.186,1.183,.921],[.739,1.211,.799],[1.365,1.24,.61],[2.124,1.285,.329],[2.751,1.387,.098],[3.147,1.472,.024]];
  const shell=loft(sections.map(([x,h,w])=>[
    [x,h,-w],[x,h,w],[x,h*.753,w*.984],[x-.03,.22,w*.813],[x-.093,-.126,w*.415],
    [x-.093,-.126,-w*.415],[x-.03,.22,-w*.813],[x,h*.753,-w*.984],
  ]));
  mesh(liner,shell,steel);
  for(const s of [-1,1]){
    for(let i=1;i<sections.length;i++){
      const [x,y,z]=sections[i],[a,b,c]=sections[i-1];
      rod(liner,rust,[a,b,s*c],[x,y,s*z],.058);
      rod(liner,rim,[a,b-.164,s*c],[x,y-.164,s*z],.033);
      rod(liner,rust,[a,b+.199,s*c],[x,y+.199,s*z],.017);
      for(let j=0;j<Math.ceil((x-a)/.273);j++){
        const f=j/Math.ceil((x-a)/.273),px=a+(x-a)*f,py=b+(y-b)*f,pz=s*(c+(z-c)*f);
        rod(liner,rust,[px,py,pz],[px-.023,py+.2,pz],.013);
        if(i>7)continue;
        ball(liner,shadow,px,py-.315,pz*.979,.051,.056,.046);
        if(rnd(i*17+j)>.6)disc(liner,rust,px+.089,py-.413,pz*.982,.008,.665,.049,5);
      }
    }
  }
  for(const [x,y,w,d] of [[-1.189,1.336,2.426,1.76],[-1.118,1.681,2.112,1.623],[-1.238,2.021,1.427,1.351]]){
    box(liner,'#ae826a',x,y,0,w,.349,d,.044);
    box(liner,wood,x,y+.183,0,w+.124,.076,d+.13,.023);
    for(let i=0;i<Math.floor(w*4);i++){
      box(liner,shadow,x-w/2+.154+i*.249,y+.031,d/2,.132,.135,.034);
    }
    for(let i=0;i<4;i++)box(liner,shadow,x+w/2,y+.039,(i-1.5)*.331,.054,.124,.213);
  }
  for(const x of [.672,1.46]){
    box(liner,rust,x,1.239,0,.561,.147,.687,.051);
    box(liner,shadow,x,1.316,0,.454,.025,.572);
  }
  for(const s of [-1,1]){
    disc(liner,rust,2.022,1.447,s*.134,.112,.304);
    disc(liner,steel,2.022,1.625,s*.134,.142,.077);
    ball(liner,shadow,2.387,1.082,s*.227,.092,.151,.078);
    rod(liner,steel,[.574,1.452,s*.325],[-2.159,2.26,s*.393],.049);
    rod(liner,rust,[.81,1.416,s*.321],[2.694,1.496,s*.044],.026);
  }
  const floor=group(root);
  disc(floor,'#314860',0,-.335,0,3.257,.438,3.494,56).scale.z=.537;
  disc(floor,'#597281',0,-.115,0,3.491,.197,3.452,56).scale.z=.54;
  for(let i=0;i<41;i++){
    const a=2.4*i,r=1.986+rnd(i*157)*1.12,s=.097+.248*rnd(i+92);
    ball(floor,i%3?'#406074':'#93a194',Math.sin(a)*r,-.041,Math.cos(a)*r*.481,s,.783*s,.92*s);
  }
  solid(floor);solid(liner);
}
function remoteCamera(root,kit){
  const {group,box,ball,rod,disc,solid,flat,mesh}=kit;
  const camera=group(root,1.501,2.931,.419),body=group(camera);
  box(body,'#f3bf37',0,.192,.021,1.069,.368,.791,.101);
  box(body,'#172a43',0,-.115,0,.839,.341,.602,.062);
  disc(body,'#6d91ae',0,-.122,.329,.186,.266).rotation.x=Math.PI/2;
  ball(body,'#182742',0,-.116,.494,.151,.14,.08);
  for(const s of [-1,1]){
    rod(body,'#ffb622',[s*.46,-.407,.341],[s*.46,.232,.341],.044);
    rod(body,'#ffb622',[s*.46,-.407,-.339],[s*.46,.232,-.339],.044);
    rod(body,'#e6d3ac',[s*.46,-.411,-.481],[s*.46,-.411,.481],.056);
    disc(body,'#2c4154',s*.543,-.107,-.048,.164,.362).rotation.x=Math.PI/2;
    ball(camera,flat('#e5ffff'),s*.281,-.189,.346,.081);
  }
  solid(body);
  const beam=mesh(camera,new THREE.ConeGeometry(.856,1.828,24,1,true),new THREE.MeshBasicMaterial({
    color:'#a9f4ff',transparent:true,opacity:.118,depthWrite:false,blending:THREE.AdditiveBlending,
  }),-.246,-1.082,.372);
  beam.rotation.z=-.246;
  camera.rotation.y=-.713;
  return camera;
}

export function wreck(root,kit){
  const ship=kit.group(root),field=kit.group(root,0,-1.864,.433);
  const years=calendars(field,kit);
  field.rotation.set(-.203,.258,0,'YXZ');
  bow(ship,kit);
  const camera=remoteCamera(ship,kit);
  const dust=kit.batch(root,new THREE.SphereGeometry(1,6,4),kit.flat('#73b2d8'),68);
  dust.update(68,(o,i)=>{
    o.position.set((rnd(i+51)-.5)*8.57,(rnd(i+312)-.327)*6.373,-1.21-rnd(i)*2.437);
    o.scale.setScalar(.009+.018*rnd(i+16));
  });
  let active=0,progress=0;
  return {
    height:7.492,width:8.871,dir:[3.116,2.676,10],halo:'#6cd4eb',
    set(n){active=n?1:0;years(n,6.958,2.741);},
    update(t,dt){
      progress+=(active-progress)*(dt?1-Math.exp(-dt*8):1);
      ship.scale.setScalar(1.111-.32*progress);
      ship.position.y=-1.482+1.995*progress;
      ship.rotation.y=-.069+.048*Math.sin(t*.51);
      camera.position.set(1.466+.344*Math.sin(.63*t),2.884+.107*Math.sin(1.29*t),.431);
      camera.rotation.z=.029*Math.sin(.813*t);
      dust.mesh.position.y=.168*Math.sin(.64*t);
    },
  };
}
