import * as THREE from 'three';
import { V } from '../worlds.js';
import { Clay, join, orb, noise } from '../clay.js';
import { landmark } from '../landmarks.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { figure } from './people.js';
import { dove } from './pisa.js';
import { ground, mood } from './growth.js';
import { guests } from './guests.js';
import { pulse } from './heartbeat.js';
import { upright } from './upright.js';

// De hand van koper, met de wijsvinger omhoog. De wijsvinger is precies één eenheid lang.
const BESIDE=[.04,1.145,.03], PERCH=[.21,1.075,.03], TIP=[-.29,2,.02];
function hand() {
  const copper='#63b89f', dark='#3f8f80', bright='#a9e0bf';
  const form=new Clay(copper,.038);
  form.slab([.069,.542,-.045],[.867,.876,.411],.179)
    .limb([.071,.103,-.026],[.073,.416,-.056],.296,.33)
    .ball([-.174,.541,.102],[.219,.309,.221])
    .limb([-.233,.798,-.053],[-.261,1.036,-.069],.124,.122);
  form.tube([[-.26,1,-.068],[-.282,1.391,-.066],[-.285,1.693,-.031],[-.291,1.912,.019]],[.118,.113,.099,.085]);
  for (let i=0; i<3; i++) {
    const x=-.032+i*.198,y=1.065-.064*i,r=.109-.007*i;
    form.tube([[x,.783,-.053],[x,y,-.066],[x-.014,y+.026,.174],[x-.031,y-.132,.323],[x-.026,y-.261,.294]],[r,r,r,.887*r,.791*r],{k:.019});
  }
  form.tube([[-.225,.372,.088],[-.289,.599,.283],[-.153,.793,.436],[.067,.814,.465]],[.15,.128,.116,.094],{k:.043});
  form.ball([.031,.821,.544],[.079,.054,.019],{c:bright,k:.012});
  form.ball([-.294,1.915,.095],[.05,.075,.02],{c:bright,k:.012});
  // Naden van de koperplaten en lichtere strepen van de regen.
  for (let i=0; i<26; i++) form.paint([-.45+1*noise(i*3.1,1,1),.1+1.7*noise(i*5.7,2,2),.2*noise(i,3,3)],[.05+.1*noise(i,9,1),.2+.3*noise(i,4,8),.5],i%2?bright:dark,{soft:.9,power:.34});
  // De mouw valt in zware plooien open.
  const cloth=[];
  for (let i=0; i<=14; i++) {
    const v=i/14, y=.33-.75*v, ring=[];
    for (let j=0; j<72; j++) {
      const a=j/72*Math.PI*2, r=.4+.2*v**1.3+(.02+.05*v)*Math.sin(a*11+v*1.4)+.02*Math.sin(a*5);
      ring.push(V(.07+Math.sin(a)*r,y+.035*Math.sin(a*2+1),-.03+Math.cos(a)*r*.86));
    }
    cloth.push(ring);
  }
  const pos=[], index=[];
  for (const r of cloth) for (const p of r) pos.push(p.x,p.y,p.z);
  for (let i=0; i<14; i++) for (let j=0; j<72; j++) { const a=i*72+j, b=i*72+(j+1)%72; index.push(a,a+72,b,b,a+72,b+72); }
  const sleeve=new THREE.BufferGeometry();
  sleeve.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); sleeve.setIndex(index); sleeve.computeVertexNormals();
  return join([[form.build({cell:.026,box:[-.532,-.239,-.449,.598,2.067,.652],shade:.847})],[sleeve,'#56a894']]);
}

// Wie er op de hand zit of staat, hangt af van hoe groot de hand is. Maten in centimeters.
const beetle=()=>join([
  [orb(0,.36,0,.42,.38,.52),'#ff4f43',{gloss:.6}],[orb(0,.3,.46,.24,.24,.2),'#20223c',{gloss:.5}],[orb(0,.4,-.02,.025,.36,.5),'#20223c'],
  ...[-1,1].flatMap(s=>[[orb(s*.2,.62,.12,.09,.06,.09),'#20223c'],[orb(s*.27,.55,-.2,.09,.07,.09),'#20223c'],[orb(s*.08,.42,.6,.05,.05,.03),'#ffffff']]),
]);
export const home=()=>bake((g,{ box,plate,disc })=>{
  box(g,'#fff0d6',0,.32,0,.7,.64,.6); plate(g,'#fff0d6',[[-.35,.62],[0,.92],[.35,.62]],.58,.005);
  for (const s of [-1,1]) { box(g,'#d8553f',s*.2,.79,0,.6,.06,.74).rotation.z=-s*.71; box(g,'#3d78b5',s*.18,.42,.3,.14,.18,.03); }
  box(g,'#7b4a33',0,.14,.3,.15,.28,.04); box(g,'#b4513b',.2,.95,-.1,.1,.22,.1);
  disc(g,'#7b4a33',.56,.12,.1,.03,.24); disc(g,'#3c9a62',.56,.5,.1,.2,.6,.01,9);
});
export const lighthouse=()=>bake((g,{ disc,ball,flat })=>{
  for (let i=0; i<6; i++) disc(g,i%2?'#fff4e4':'#e2504a',0,.17+i*.3,0,.42-i*.035,.3,.385-i*.035,20);
  disc(g,'#d9c3a5',0,.02,0,.62,.08,.55,20); disc(g,'#2b3358',0,1.86,0,.33,.07); disc(g,'#ffe58a',0,2.02,0,.17,.27);
  disc(g,'#e2504a',0,2.27,0,.25,.24,.02,16); ball(g,'#2b3358',0,2.42,0,.045);
});
const guest=()=>figure({
  coat:'#ffb52e',trousers:'#38406e',style:'bun',hair:'#5a2f22',skin:'#c98a62',turn:[-.42,-.5,0],
  arms:[[[.185,.84,.05],[.21,.98,.1]],[[-.2,.71,.06],[-.31,.77,.02]]],
});

// Op het startscherm: rekentekens in de sokkel gehouwen en een = op de tafel in haar hand.
function carve(statue,{sign,group}) {
  const s=6.1, front=y=>(.112-.029*(y-.11)/.3)*Math.SQRT1_2+.001;
  for (const [mark,x] of [['+',-.034],['×',0],['÷',.034]]) sign(statue,'#a78a5c',mark,x*s,.245*s,front(.245)*s,.024*s,.02).rotation.x=-.068;
  const tablet=group(statue,-.052*s,.722*s,.05*s); tablet.rotation.set(.15,.5,.2);
  sign(tablet,'#74b9a0','=',.001*s,.003*s,.0045*s,.026*s,.02);
}

function finger(root,kit,item) {
  mood(root,{sky:1.45,key:2.7,rim:2.6,keyColor:'#fff0d6'});
  const statue=kit.group(root,0,-3.05,0);
  kit.mesh(statue,landmark('liberty'),matte()).scale.setScalar(6.1);
  if (item.signs) carve(statue,kit);
  const scene=kit.group(root,0,-3.05,0), world=kit.group(scene);
  const shade=new THREE.Color('#6d3f92'), light=new THREE.Color('#9a62b8'), tone=new THREE.Color();
  ground(root,{rx:7.5,rz:5,fade:.85,color:(x,z)=>tone.copy(shade).lerp(light,noise(x*.7,1,z*.7))}).position.y=-3.35;
  const copper=kit.mesh(world,hand(),matte({roughness:.55}));
  copper.position.y=.42;
  blot(world,1.05,.8,'#1d0a35',.6,.005);
  const seats=kit.group(world,0,.42,0);
  const pick=guests(seats,kit,[
    { upto:7, cm:.8, make:beetle, at:TIP, y:1.4 },
    { upto:85, cm:26, make:()=>dove(), at:[.13,1.1,.03], y:-.5 },
    { upto:2400, cm:175, make:guest, at:BESIDE, y:.0 },
    { upto:5500, cm:900, make:home, at:PERCH, y:-.3 },
    { upto:16000, cm:4500, make:lighthouse, at:PERCH },
    { upto:1e9, cm:33000, make:()=>landmark('eiffel'), at:PERCH, y:.2 },
  ]);
  const drift=kit.clouds(root,'#c9a4e6',[[-3.6,1.7,-3,.75],[3.5,2.6,-3.6,.6],[3.9,-.4,-2.6,.5]]);
  // Een hand van tientallen meters hoog steekt boven de wolken uit.
  const low=kit.group(root,0,-2.6,1.4), rise=kit.clouds(low,'#e8d2f7',[[-1.5,0,.2,.72],[1.4,-.25,.5,.85],[.1,-.5,.9,.6],[-2.8,-.4,-.4,.6],[2.9,.1,-.6,.6]]);
  let some=false, fit=3, first=true, high=0, mist=0;
  return {
    height:7.3,width:5.4,dir:[-1.1,1.7,10],look:[0,.05,0],halo:'#d79bff',
    set(n) { some=!!n; statue.visible=!some; scene.visible=some; high=n>2400?1:0; pick.set(n); },
    update(t,dt) {
      const k=dt&&!first?1-Math.exp(-dt*7):1;
      const tall=pick.step(k,t), goal=6.35/Math.max(2.5,tall+.42);
      fit+=(goal-fit)*k; first=false;
      mist+=(high-mist)*k; low.visible=mist>.02; low.scale.setScalar(Math.max(.01,mist)); drift(t); rise(t);
      world.scale.setScalar(fit);
      world.rotation.y=.1+.1*Math.sin(t*.4);
      statue.rotation.y=-.27+.17*Math.sin(.53*t);
    },
  };
}

export default [pulse,upright,finger];
