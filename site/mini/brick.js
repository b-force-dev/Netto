// De mobiele telefoon uit 1983: zo groot als een baksteen, met een dikke antenne, in zijn oplader. Ernaast wacht iemand tot hij vol is: elk uur een uitgelezen tijdschrift erbij, en steeds slaperiger.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { glowTexture } from '../models.js';
import { framing, smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { join } from '../clay.js';
import { rnd } from '../worlds.js';
import { Body, eyes, frame, noise } from './anatomy.js';
import { person } from './tailor.js';

// Maten in centimeters.
const SHELL='#efe5d0', EDGE='#d8cbb2', DARK='#2b2a33', GREY='#4a4954';
const SIDE=[[-3.9,.4],[-3.5,0],[3.3,0],[4.2,.7],[4.35,2.9],[3.7,4.3],[2.75,5.4],[2.6,7],[2.6,16.4],[3.0,17.8],[3.35,19],[3.3,21.1],[2.7,22],[-2.9,22],[-3.7,21.4],[-3.9,20.4]];
const phone=()=>bake((g,{ plate,box,disc,rod,ball,lathe,ring })=>{
  const s=(m,k=.35)=>shine(m,k);
  s(plate(g,SHELL,SIDE,4.3,.28)).rotation.y=-Math.PI/2;
  // Donkere naad en achterkant met accu.
  const back=s(plate(g,GREY,[[-4.6,1.4],[-4.2,1],[-1.6,1],[-1.6,20.4],[-4.2,20.4],[-4.6,20]],4.45,.26)); back.rotation.y=-Math.PI/2;
  box(g,DARK,0,10.6,-1.55,4.98,19.8,.16,.05);
  for (let i=0;i<9;i++) for (const x of [-1,1]) box(g,DARK,x*2.5,8.2+i*.62,-3.1,.06,.24,1.7,.02);
  // Luisterdeel, scherm en toetsen.
  s(box(g,EDGE,0,20,3.42,3.4,2.3,.3,.14)); for (let i=0;i<5;i++) box(g,DARK,0,19.25+i*.38,3.58,2.2-.36*Math.abs(i-2),.15,.05,.03);
  s(box(g,'#1c1118',0,16.2,2.98,3.7,1.5,.3,.12),1);
  box(g,DARK,0,10.4,2.86,3.95,10.3,.16,.12);
  for (let r=0;r<7;r++) for (let c=0;c<3;c++) {
    const low=r<3, m=s(box(g,low?'#8b8792':'#f7f0e2',(c-1)*1.26,6.1+r*1.44,3.02,1.02,low?.78:1.02,.34,.14),.5);
    m.position.z+=.02; box(g,low?SHELL:DARK,(c-1)*1.26,6.1+r*1.44,3.22,.34,.1,.03,.01);
  }
  for (let i=0;i<4;i++) box(g,DARK,0,1.7+i*.42,4.62-.03*i,1.5,.15,.05,.03);
  // Dikke rubberen antenne.
  lathe(g,GREY,[[0,22.1],[1.02,22.1],[1.06,22.9],[.94,23.1],[.92,23.7],[0,23.7]],28).position.set(1.15,0,-1.7);
  s(lathe(g,DARK,[[.84,23.6],[.82,25],[.7,33.4],[.62,34.1],[.36,34.6],[0,34.7]],28),.3).position.set(1.15,0,-1.7);
  for (let i=0;i<4;i++) ring(g,GREY,1.15,24+i*.42,-1.7,.83,.07).rotation.x=Math.PI/2;
});
const dock=()=>bake((g,{ plate,box,ball,curve,disc })=>{
  const s=(m,k=.3)=>shine(m,k);
  s(plate(g,'#393743',[[-7.2,.2],[7.6,.2],[7.6,1.5],[6.2,3.1],[5.5,3.2],[5.5,1.2],[-5.4,1.2],[-5.4,7.4],[-6.2,7.6],[-7.2,6.6]],9.6,.3)).rotation.y=-Math.PI/2;
  for (const x of [-1,1]) s(plate(g,'#454350',[[-7,.4],[7,.4],[6.2,2.7],[-1.8,4.6],[-6.6,6.6]],2.0,.24)).rotation.y=-Math.PI/2, g.children.at(-1).position.x=x*3.95;
  box(g,'#23222a',0,.1,0,9.2,.3,14,.1);
  s(box(g,'#23222a',0,1.45,6.95,4.6,.9,.2,.08)).rotation.x=-.86;
  curve(g,'#23222a',[[0,1,-7.3],[.4,.45,-9.4],[-3.2,.32,-11.2],[-7.4,.32,-9.2],[-11.5,.32,-10.4],[-16.5,.32,-7.6]],.32);
});
// Iemand in pak in een fauteuil, met een tijdschrift. Hoofd en baard zijn los: hoe langer het wachten duurt, hoe verder het hoofd zakt.
const POSE={
  P:frame([0,.505,-.06],[0,1,-.16],[0,.16,1]), T:frame([0,.81,-.1],[0,1,-.08],[0,.08,1]), H:[0,1.195,-.055], look:[0,1,0], face:[0,0,1],
  legs:[{ knee:[.15,.53,.4],ankle:[.16,.085,.42],front:[.2,.4,1] },{ knee:[-.15,.53,.4],ankle:[-.16,.085,.4],front:[-.2,.4,1] }],
  arms:[{ elbow:[.32,.76,.0],wrist:[.235,.8,.225],front:[.1,1,.2],down:[-.2,.25,1],palm:[-1,.1,-.1],hand:{ curl:[.5,.55,.6,.65],thumb:[.3,.4] } },
    { elbow:[-.32,.76,.0],wrist:[-.235,.8,.225],front:[-.1,1,.2],down:[.2,.25,1],palm:[1,.1,-.1],hand:{ curl:[.5,.55,.6,.65],thumb:[.3,.4] } }],
};
const SKIN='#d9a27e', HAIR='#4a2f22', CHIN=[0,-.095,.07];
function waiter() {
  const p=person({ pose:POSE,kind:'jacket',hem:.44,coat:'#5f73a8',shirt:'#fbf5e6',tie:'#f0b23c',pants:'#4c5c8a',shoes:'#33231d',skin:SKIN,hair:HAIR,style:'parted',smile:.15,rough:1.6,under:.72,gaze:[0,-.7] });
  const n=eyes({ lid:SKIN }).length, look=open=>join(open===1?p.head.map(([g,...r])=>[g.clone(),...r]):[...p.head.slice(0,2),...eyes({ lid:SKIN,look:[0,-.8],open,...(open<.1?{ white:SKIN,iris:null }:{}) }),...p.head.slice(2+n)].map(([g,...r])=>[g.clone(),...r]));
  const c=new Body('#5a3b2b',.02); c.ball([0,.0,0],[.056,.05,.034]).limb([0,-.1,.01],[0,-.7,.02],.058,.05,{ k:.05 }).limb([0,-.7,.02],[0,-1,.02],.048,.008,{ k:.04 }); c.rough((x,y,z)=>.006*Math.sin(x*150+Math.sin(y*14)*2)+.004*(noise(x*50,y*14,z*50)-.5));
  return { body:join(p.body),faces:[1,.5,.02].map(look),beard:join([[c.build({ cell:.013,box:[-.09,-1.04,-.06,.09,.07,.1],shade:.7 }),null]]) };
}
function chair() {
  const c=new Body('#2f7f7b',.05), o={ k:.03 };
  c.slab([0,.27,0],[.84,.26,.74],.06,o).slab([0,.76,-.36],[.98,.76,.2],.09,{ k:.03,rot:[-.14,0,0] }).slab([0,.4,.03],[.74,.13,.7],.06,{ k:.01,c:'#3a918b' }).slab([0,.74,-.27],[.76,.52,.14],.06,{ k:.01,c:'#3a918b',rot:[-.14,0,0] });
  for (const s of [-1,1]) c.slab([s*.47,.38,-.02],[.18,.5,.8],.08,o);
  c.rough((x,y,z)=>.004*(noise(x*12,y*12,z*12)-.5));
  return join([[c.build({ cell:.04,box:[-.64,.1,-.62,.64,1.26,.48],shade:.95 }),null,{ gloss:.2 }],...[-.44,.44].flatMap(x=>[-.3,.3].map(z=>[new THREE.CylinderGeometry(.03,.02,.15,10).translate(x,.07,z),'#4a2c1f']))]);
}
const THICK=.0125, TABLE=.4;
const table=()=>bake((g,{ box })=>{ shine(box(g,'#b9794a',0,TABLE-.02,.76,1.28,.04,.46,.015),.5); box(g,'#93592f',0,TABLE-.07,.76,1.18,.06,.38,.01); for (const x of [-.56,.56]) for (const z of [.6,.92]) box(g,'#93592f',x,.18,z,.05,.36,.05,.01); });
// Een tijdschrift: witte bladen met kop en foto, en daaromheen een gekleurde kaft.
const pages=()=>bake((g,{ box,disc })=>{ box(g,'#fffaf0',.002,THICK/2,0,.206,THICK*.72,.272); box(g,'#fffaf0',0,THICK,-.105,.17,.0012,.036); box(g,'#f6d9a8',0,THICK,.03,.15,.0012,.17); disc(g,'#e8745a',0,THICK+.0004,.03,.05,.0014,.05,20); });
const cover=()=>bake((g,{ box })=>{ for (const y of [.0008,THICK-.0008]) box(g,'#ffffff',0,y,0,.213,.0016,.28); box(g,'#ffffff',-.106,THICK/2,0,.0016,THICK,.28); });
const TINTS=['#e8574a','#3f8fd0','#f2b63d','#5fae6a','#b56bc0','#f08a4b','#48b3b0','#e77a9b'];
// Stapels: eerst op de tafel, dan op de vloer om hem heen.
const PILE=48, PILES=[[.36,TABLE,.76],[.76,0,.62],[-.76,0,.5],[.78,0,.96],[-.8,0,.86],[1.03,0,.6],[-1.05,0,.55],[1.06,0,.95],[-1.08,0,.92]];
const lay=(o,i)=>{ const k=Math.floor(i/PILE), [x,y,z]=PILES[k], j=i%PILE; o.position.set(x+.018*(rnd(i*7+1)-.5)+.012*Math.sin(j*.35+k),y+j*THICK,z+.018*(rnd(i*5+2)-.5)); o.rotation.y=.3*(rnd(i*11+3)-.5)+k*.4; };

let shapes;
export function brick(root,kit) {
  mood(root,{ sky:1.45,key:2.9,rim:2.6,keyColor:'#fff0d6' });
  shapes??={ ...waiter(),chair:chair(),table:table(),phone:phone(),dock:dock(),pages:pages(),cover:cover() };
  const S=shapes, dir=[-.3,.34,1], all=kit.group(root), fit=framing(all,dir,7.2,6.4), skin=matte();
  kit.mesh(all,S.chair,skin); kit.mesh(all,S.table,skin); kit.mesh(all,S.body,skin); blot(all,.95,.95,'#3a0716',.6,.004).position.z=.25;
  // De telefoon is iets groter dan echt, zodat hij de hoofdrol houdt.
  const set=kit.group(all,-.46,TABLE,.78), handset=kit.group(set,0,1.35,-.6); set.scale.setScalar(.0175);
  set.rotation.y=-.2; handset.rotation.x=-.1; kit.mesh(handset,S.phone,skin); kit.mesh(set,S.dock,skin);
  // Rode cijferstreepjes en een laadlampje dat rustig ademt.
  const red=new THREE.MeshBasicMaterial({ color:'#ff5a3c' }), lamp=new THREE.MeshBasicMaterial({ color:'#ff6a3d' });
  const screen=kit.group(handset,0,16.2,3.15);
  for (let i=0;i<7;i++) kit.mesh(screen,new THREE.BoxGeometry(.3,.12,.02),red,(i-3)*.46,0,0);
  kit.mesh(set,new THREE.SphereGeometry(.3,14,10),lamp,3.5,2.25,6.75);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color:'#ff6a3d',transparent:true,blending:THREE.AdditiveBlending,depthWrite:false })); glow.position.set(3.5,2.4,7.3); set.add(glow);
  // Het tijdschrift dat hij leest.
  const paper=kit.group(all,0,.86,.3); paper.rotation.x=-.42;
  for (const q of [-1,1]) { const f=kit.group(paper); f.rotation.y=q*.3; kit.box(f,'#f2b63d',q*.108,0,0,.216,.285,.006); kit.box(f,'#fffaf0',q*.108,0,-.006,.206,.272,.006); if (q<0) { kit.box(f,'#fffaf0',-.108,.105,.004,.17,.036,.002); kit.box(f,'#c8553f',-.108,-.03,.004,.15,.17,.002); } }
  const neck=kit.group(all,0,1.08,-.075), skull=kit.group(neck,0,.115,.02), faces=S.faces.map(g=>kit.mesh(skull,g,skin)), beard=kit.mesh(skull,S.beard,skin,...CHIN);
  const white=kit.batch(all,S.pages,skin,PILE*PILES.length), covers=kit.batch(all,S.cover,skin,PILE*PILES.length);
  let want=0, now=0, count=-1, real=false, first=true;
  return {
    height:7.8,width:7,dir,look:[0,0,0],halo:'#ffa37a',
    set(n,r) { want=Math.log10(1+n); real=!!(r&&n); },
    update(t,dt) {
      const beat=.5+.5*Math.sin(t*1.9);
      if (real) lamp.color.setRGB(.25,1,.4); else lamp.color.setRGB(1,.28+.3*beat,.12+.14*beat);
      glow.material.color.set(real?'#4dff7a':'#ff6a3d'); glow.scale.setScalar(3+2.6*beat); red.color.setRGB(1,.2+.16*beat,.12);
      now+=(want-now)*(first?1:glide(dt,3.6)); if (Math.abs(want-now)<.0005) now=want; first=false;
      // Elk uur een uitgelezen tijdschrift erbij.
      const n=Math.min(PILE*PILES.length,Math.round(10**now-1));
      if (n!==count) { count=n; white.update(n,lay); covers.update(n,(o,i)=>{ lay(o,i); return TINTS[Math.floor(rnd(i*13+5)*8)]; }); const w=.7+.5*smooth(40,130,n); fit([[-w,w,.02,1.32,-.3,.98]]); }
      const tired=smooth(.1,2.0,now), blink=t%4.3<.13, lid=now>1.6?2:now>.7?1:0;
      faces.forEach((f,i)=>{ f.visible=i===(blink?2:lid); });
      neck.rotation.set(.08+.72*tired+.022*Math.sin(t*(1.6-.5*tired)),.1*Math.sin(t*.37)*(1-tired),.04+.3*tired);
      const long=.62*smooth(1.9,5,now); beard.visible=long>.004; beard.scale.set(.75+.3*Math.min(1,long*3),Math.max(.05,long),1); beard.rotation.x=-neck.rotation.x*.75;
    },
  };
}
