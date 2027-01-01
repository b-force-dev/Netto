// Een kip zonder kop stapt vrolijk over het erf. De boer krast elke maand een streepje op het kippenhok, en zij wordt steeds dikker.
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { bake, loft } from '../craft.js';
import { matte, blot } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood, follow } from './growth.js';
import { tamed } from './flow.js';
import { framing } from './diorama.js';
import { henShapes, henLeg } from './hen.js';
import { paddock, sunlit } from './paddock.js';

const TRIM='#fbf0dc', WOOD='#a9713f';

// Kippenhok op pootjes: de voorgevel is een rood bord van planken, met een luikje en een loopplank.
const coop = () => bake((g,{group,box,plate,rod,disc,ball})=>{
  for (const [x,z] of [[-2.5,.0],[2.5,.0],[-2.5,-2.4],[2.5,-2.4]]) box(g,WOOD,x,.42,z,.26,.9,.26,.04);
  box(g,'#8e2a22',0,2.15,-1.2,5.5,2.7,2.5,.04); box(g,WOOD,0,.8,-1.2,5.8,.2,2.8,.05);
  const n=11, w=5.5/n; // losse planken, om en om net iets anders van tint
  for (let i=0; i<n; i++) { const x=-2.75+w*(i+.5), top=Math.min(1.35,(2.95-Math.abs(x))*.56); plate(g,['#c8432f','#bd3b2b','#cd4b34'][i%3],[[x-w/2+.012,.9],[x+w/2-.012,.9],[x+w/2-.012,3.5+Math.min(1.5,(2.95-Math.abs(x+w/2))*.56)-.05],[x-w/2+.012,3.5+Math.min(1.5,(2.95-Math.abs(x-w/2))*.56)-.05]],.07,.012).position.z=.08; }
  for (const s of [-1,1]) {
    box(g,TRIM,s*2.75,2.2,.13,.2,2.75,.16,.03);
    const roof=group(g,s*1.62,4.24,-1.15); roof.rotation.z=-s*.51; box(roof,'#5a4a63',0,.02,0,3.9,.16,3.25,.04); box(roof,TRIM,0,-.05,1.62,3.9,.24,.1,.03);
    for (let i=0; i<5; i++) box(roof,'#665570',0,.12,-1.3+i*.65,3.9,.05,.6,.02);
  }
  box(g,'#5a4a63',0,5.13,-1.15,.4,.16,3.3,.05);
  // Luikje met boog, half open, en de loopplank naar het gras.
  const arch=(w,h)=>[[-w,0],[w,0],[w,h],...Array.from({length:9},(_,i)=>{ const a=(i+1)/10*Math.PI; return [Math.cos(a)*w,h+Math.sin(a)*w]; }),[-w,h]];
  plate(g,TRIM,arch(.62,.95),.08,.02).position.set(-1.72,.92,.15); plate(g,'#2a1420',arch(.48,.95),.06,.01).position.set(-1.72,.96,.19);
  const ramp=group(g,-1.72,.88,.2); ramp.rotation.x=.44; box(ramp,WOOD,0,-.03,1.05,.95,.09,2.15,.03); for (let i=0; i<6; i++) box(ramp,'#d8a567',0,.05,.25+i*.33,.95,.07,.08,.02);
  // Rond raampje in de punt, met stro.
  disc(g,TRIM,0,4.18,.14,.42,.1,.42,28).rotation.x=Math.PI/2; disc(g,'#ffd977',0,4.18,.16,.31,.1,.31,28).rotation.x=Math.PI/2; box(g,TRIM,0,4.18,.23,.62,.06,.04,.01); box(g,TRIM,0,4.18,.23,.06,.62,.04,.01);
});
// Wit hek links en rechts van het hok.
const fence = () => bake((g,{box,plate})=>{
  for (const s of [-1,1]) {
    for (let i=0; i<26; i++) plate(g,'#f6ead3',[[-.13,0],[.13,0],[.13,1.25],[0,1.45],[-.13,1.25]],.07,.015).position.set(s*(3.35+i*.56),.05,-1.1+.05*Math.sin(i*2));
    for (const y of [.42,.98]) box(g,'#e4d2b2',s*10.4,y,-1.17,14.7,.14,.07,.02);
  }
});
// Rode boerenzakdoek met stippen: een punt op de borst en een rol om de hals.
const kerchief = () => {
  const at=(u,v,lift=0)=>{ const a=u*1.5*(1-v), r=.205+.085*Math.sin(v*1.5)+lift; return [Math.sin(a)*r,-.03-.06*Math.cos(a)-.3*v,Math.cos(a)*r]; };
  const cloth=lift=>loft(Array.from({length:12},(_,i)=>[...Array.from({length:13},(_,j)=>at(j/6-1,i/11,lift)),...Array.from({length:13},(_,j)=>at(1-j/6,i/11,lift-.018))]));
  const list=[[cloth(0),'#d9322e']], roll=new Clay('#e23b34',.03), N=16;
  for (let i=0; i<N; i++) { const p=a=>[Math.sin(a)*.195,-.02-.06*Math.cos(a),Math.cos(a)*.195]; roll.limb(p(i/N*tau),p((i+1)/N*tau),.034+.008*(i%2)); }
  roll.ball([0,.03,-.23],.05).limb([0,.02,-.24],[.1,-.05,-.3],.02,.035).limb([0,.02,-.24],[-.09,-.07,-.3],.02,.035);
  list.push([roll.build({cell:.022,box:[-.3,-.2,-.38,.3,.12,.3],shade:.5})]);
  for (const [v,n] of [[.14,6],[.36,4],[.58,3],[.78,1]]) for (let i=0; i<n; i++) { const u=n>1?(i/(n-1)*2-1)*.78:0, p=at(u,v,.004); list.push([orb(...p,.017,.017,.006,[.25,u*1.5*(1-v),0],10),'#fff1dc']); }
  return join(list);
};
const tuft = () => join(Array.from({length:7},(_,i)=>{ const a=i*2.4, h=.24+.2*rnd(i); return [wire([[0,0,0],[Math.sin(a)*.04,h*.6,Math.cos(a)*.04],[Math.sin(a)*(.08+.1*rnd(i+3)),h,Math.cos(a)*.1]],.018,4,4),i%2?'#6fae4d':'#8cc65a']; }));

const MAXI=1500;
let shapes;
export function headlessHen(root,kit) {
  shapes ??= { hen:henShapes({sit:false,headless:true,coat:'#e2a04a',edge:'#3a2019',hackle:'#f2b850',hackleEdge:'#7a3a1c',tail:'#4a3038',under:'#c98a44'}),leg:henLeg(),coop:coop(),fence:fence(),scarf:kerchief(),tuft:tuft() };
  const { group,mesh,batch }=kit, view={ width:8,height:6.9,dir:[.6,1.9,10],look:[0,0,0],halo:'#000000' };
  // Een frisse ochtend: zon van linksvoor, echte schaduwen, achter het hek een wei met bomen.
  const SUN=V(-6,8.5,6.5);
  mood(root,{sky:1.35,key:3.5,rim:1.5,skyColor:'#dcebff',groundColor:'#7d8a4e',keyColor:'#fff0cf',rimColor:'#cfe2ff'}); sunlit(root,SUN,7.5);
  const all=group(root), frame=framing(all,view.dir,8.2,6.6), yard=group(all), paint=matte();
  const air=paddock({ sun:SUN,top:'#2f83d6',mid:'#79bdee',low:'#dceff2',hills:['#98bfd0','#6f9f74'] });
  air.sky(root);
  air.land(yard,{ key:'kippenerf',bare:`float path=1.25-length((p-vec2(-.2,2.1))/vec2(3.6,1.35))+.5*(b.r-.5); c=mix(c,mix(hex(176.,132.,84.),hex(214.,174.,120.),b.g*.6+e.a*.4),clamp(path*2.4,0.,1.));
    c=mix(c,mix(hex(150.,176.,84.),hex(206.,196.,104.),a.g),smoothstep(-9.,-16.,p.y+2.*sin(p.x*.13))*.7);` });
  // Dichtbij twee hoge bomen naast het hok, verderop een losse bosrand met struiken ervoor.
  air.trees(yard,[[-5.6,0,-9,.4,.98],[6.3,0,-10.5,2.1,1.06],[-13.5,0,-12,4,1.2],[14.5,0,-11,1.2,1.1],...Array.from({length:24},(_,i)=>[-66+i*5.7+2*rnd(i),0,-52-14*rnd(i+5),i*1.7,.75+.55*rnd(i+2)])],{ seed:3,tone:1.05 });
  air.trees(yard,[...Array.from({length:15},(_,i)=>[-17+i*2.5,-.1,-3.3-.7*rnd(i+1),i*2.1,.46+.16*rnd(i+4),.36+.24*rnd(i+8)])],{ shrub:true,tone:1.15 });  mesh(yard,shapes.coop,paint).position.z=-.6; mesh(yard,shapes.fence,paint);
  const grass=batch(yard,shapes.tuft,paint,60);
  grass.update(60,(o,i)=>{ let x=(rnd(i)*2-1)*6.4,z=-.9+rnd(i+40)*5; if (Math.hypot((x+.2)/3.9,(z-2.1)/1.6)<1) { x=(x<0?-1:1)*(4.2+rnd(i+9)*2); } if (Math.abs(x)<2.9&&z<.2) z=.15; o.position.set(x,0,z); o.rotation.y=i; o.scale.setScalar(.6+.7*rnd(i+5)); });
  blot(yard,3.4,1.7,'#1d2a17',.5,.012).position.z=-1.6;
  const corn=batch(yard,new THREE.SphereGeometry(.036,7,5),'#ffd34f',80);
  corn.update(80,(o,i)=>{ const r=.95*Math.sqrt(rnd(i))*(.5+.5*rnd(i+7)), a=i*2.4; o.position.set(2.1+Math.sin(a)*r,.03,2.75+Math.cos(a)*r*.55); });
  // Krijtstreepjes op de gevel: vier rechtop, de vijfde erdoorheen.
  const chalk=new THREE.MeshBasicMaterial({color:'#fff8ea',transparent:true,opacity:.93});
  const marks=batch(yard,new THREE.CapsuleGeometry(.5,1,1,5),chalk,MAXI);
  const walk=follow(5), hen=group(all), body=group(hen), feathers=matte({side:THREE.DoubleSide,roughness:.85});
  mesh(body,shapes.hen.body,feathers);
  const crown=group(body,0,shapes.hen.neck.y-.03,shapes.hen.neck.z); mesh(crown,shapes.hen.tuft.clone().translate(0,-shapes.hen.neck.y+.03,-shapes.hen.neck.z),feathers); mesh(crown,shapes.scarf,matte({side:THREE.DoubleSide}),0,.0,0);
  const legs=[-1,1].map(s=>{ const l=group(hen,s*.17,.3,0); mesh(l,shapes.leg,paint); return l; });
  const shade=blot(all,1,1,'#2a1a0c',.3,.015);
  for (const o of [yard,hen]) o.traverse(m=>{ if (m.isMesh&&m.material!==chalk&&!m.material.transparent&&m.material.customProgramCacheKey?.().slice(0,3)!=='wei') m.castShadow=m.receiveShadow=true; });
  let drawn=-1;
  function tally(n) {
    const count=Math.round(tamed(n,1000,MAXI)), groups=Math.max(1,Math.ceil(count/5)), W=3.6, H=2.78;
    // Zo groot als het bord toelaat, maar nooit groter dan een boer zou krassen.
    let cell=.98; while (Math.floor(W/cell)*Math.floor(H/(cell*.9))<groups) cell*=.97;
    const cols=Math.floor(W/cell), rows=Math.floor(H/(cell*.9));
    marks.update(count,(o,i)=>{
      const q=Math.floor(i/5), k=i%5, x=-1.02+(q%cols+.5)*cell+(W-cols*cell)*.5, y=3.76-(Math.floor(q/cols)+.5)*cell*.9, j=(rnd(i+3)-.5)*.16, thick=Math.max(.022,cell*.1);
      if (k<4) { o.position.set(x+(k-1.5)*cell*.19,y+(rnd(i)-.5)*cell*.06,-.46); o.rotation.z=j*.7; o.scale.set(thick,cell*.31,.02); }
      else { o.position.set(x,y,-.45); o.rotation.z=-1.12+j*.5; o.scale.set(thick,cell*.4,.02); }
    });
  }
  // Een hoog beeld krijgt minder gras en meer bomen.
  const scene=root.parent, before=scene.onBeforeRender; scene.onBeforeRender=function (r,s,cam,...rest) { before?.call(this,r,s,cam,...rest); const k=Math.min(1,Math.max(0,(1.1-cam.aspect)/.35)); if (k) { cam.rotateX(.10*k); cam.updateMatrixWorld(true); } };
  let step=0, place=0;
  return {
    ...view,
    set(n) { walk.set(n); },
    update(t,dt) {
      const n=walk.step(dt); if (n!==drawn) { drawn=n; tally(n?Math.max(1,n):0); }
      // Zij groeide echt: van klein kippetje tot flinke hen, in één vloeiende lijn. Bij een heel hoge gok groeit ze het hok voorbij.
      const L=Math.min(4.6,Math.log10(1+n)), fat=1+.656*(L/4.6)**.85, size=1.85*(1+1.665*(L/4.6)**2.2);
      const pace=1.15/Math.sqrt(size/1.85);
      place+=dt*pace*.55; step+=dt*pace*7.6;
      // Ze paradeert op haar plaats en draait van het hok naar de kijker en terug: haar staart komt nooit voor de streepjes.
      const a=place+5.5, mid=-2.3-.8*(size-1.85), x=mid+.10*Math.sin(a*.9), z=2.75+.45*(size-1.85)+.07*Math.sin(a*1.3);
      hen.position.set(x,0,z); hen.scale.setScalar(size); hen.rotation.y=.98+.46*Math.sin(a*.7);
      const s=Math.sin(step), hop=Math.abs(Math.cos(step));
      body.position.set(.03*s,.02+.035*hop,0); body.scale.set(fat,1+(fat-1)*.55,1+(fat-1)*.45); body.rotation.set(-.05+.045*Math.sin(step*2),.07*s,-.07*s);
      crown.rotation.set(.16*Math.sin(step*2+.6),.1*s,0);
      legs.forEach((l,i)=>{ const q=step+i*Math.PI, up=Math.max(0,Math.sin(q)); l.position.set((i?1:-1)*.17*fat,.3+.13*up,.14*Math.cos(q)); l.rotation.x=.55*up*(Math.cos(q)>0?.4:1)-.12*Math.cos(q); });
      shade.position.set(x,.02,z); shade.scale.set(size*.52*fat,1,size*.5); air.u.uTime.value=t;
      const wide=size*.8, top=size*1.62;
      frame([[-.9,2.8,1.1,3.9,-.5,-.4],[mid-wide*(.92+.14*Math.min(1,size-1.85)),mid+wide,.05,top,2.2,2.9+.75*(size-1.85)]]); // dicht op de kip en haar streepjes
    },
  };
}
