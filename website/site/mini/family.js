import * as THREE from 'three';
import { rnd, V, clamp } from '../worlds.js';
import { join, orb, place, noise } from '../clay.js';
import { matte, blot } from '../studio.js';
import { figure } from './people.js';
import { tau } from './kit.js';
import { mood, ground, follow, species, tick } from './growth.js';
import { firstPrint } from './firstprint.js';
import { takeaway } from './takeaway.js';

const NEAR=32, MIDDLE=320, MAX=1600, STEP=.34;

// Een kerkorgel met torens van pijpen.
function organ(parent,kit) {
  const { group,box,mesh,ball,disc,curve,solid }=kit, g=group(parent), wood='#8c4a2a', dark='#5f2f22', gold='#ffcf62';
  box(g,wood,0,1.2,0,6.6,2.6,1,.08); box(g,dark,0,2.5,.12,7,.2,1.2,.05); box(g,gold,0,2.62,.14,7.05,.06,1.2,.02);
  for (let i=0; i<6; i++) { box(g,dark,-2.7+i*1.08,1.15,.5,.86,1.7,.06,.03); box(g,wood,-2.7+i*1.08,1.15,.54,.66,1.45,.06,.03); }
  const pipe=(x,z,h,r,color)=>{
    const p=[[r*.45,0],[r,h*.13],[r,h],[r*.8,h],[r*.8,h-.05]].map(([a,b])=>new THREE.Vector2(a,b));
    mesh(g,new THREE.LatheGeometry(p,14),color,x,2.62,z);
    const mouth=box(g,'#3a2540',x,2.62+h*.2,z+r*.93,r*1.05,.09,r*.25,.01);
    mouth.rotation.x=.1;
  };
  const tower=(x,w,n,h,z,round)=>{
    for (let i=0; i<n; i++) {
      const u=n>1?i/(n-1)*2-1:0;
      pipe(x+u*w,z+(round?.42*Math.cos(u*1.35):0),h*(1-(round?.17:.0)*Math.abs(u)),w/n*1.0,i%2?'#e9eefb':'#d2dcf2');
    }
    box(g,wood,x,2.75+h*1.02,z-.15,w*2+.42,.24,.9,.06); box(g,gold,x,2.9+h*1.02,z-.12,w*2+.56,.07,1,.03);
    if (round) { curve(g,gold,[[x-w,3+h,z+.2],[x-w*.45,3.32+h,z+.2],[x,3.5+h,z+.2],[x+w*.45,3.32+h,z+.2],[x+w,3+h,z+.2]],.06); ball(g,gold,x,3.62+h,z+.2,.15); }
    for (const s of [-1,1]) { box(g,wood,x+s*(w+.14),2.6+h/2,z-.1,.13,h+.3,.6,.03); }
  };
  tower(0,.78,7,3.1,.1,true); tower(-1.78,.62,8,1.75,0,false); tower(1.78,.62,8,1.75,0,false);
  tower(-2.98,.5,5,2.45,.05,true); tower(2.98,.5,5,2.45,.05,true);
  return solid(g);
}

// Kinderen uit de tijd van Bach, met een zangboekje. De voorste zijn uitgewerkt, achteraan volstaat een eenvoudige vorm.
const LOOKS=[
  { coat:'#e2574c',trousers:'#f6efe0',style:'curls',hair:'#7a4526',skin:'#e6b08c' },
  { coat:'#3fa79a',skirt:'#3fa79a',trousers:'#f6efe0',style:'tails',hair:'#d99c44',skin:'#edbd9b' },
  { coat:'#5a7be0',trousers:'#2f3a63',style:'short',hair:'#3b2620',skin:'#e0a57e' },
  { coat:'#ffc248',skirt:'#ffc248',trousers:'#f6efe0',style:'bun',hair:'#6b3a24',skin:'#e6b08c' },
  { coat:'#8d62c9',trousers:'#f6efe0',style:'bob',hair:'#c9823a',skin:'#edbd9b' },
  { coat:'#ef8a5a',skirt:'#ef8a5a',trousers:'#f6efe0',style:'braid',hair:'#4a2c22',skin:'#e0a57e' },
];
function dress(color,low) { return new THREE.LatheGeometry([[.165,low],[.185,low],[.17,.26],[.1,.5],[.075,.58]].map(p=>new THREE.Vector2(...p)),18); }
function child({ skirt,...look }) {
  const body=figure({ ...look,mouth:'sing',big:1.62,face:[0,.96,.012],shoe:'#4a2c2a',turn:[-.08,0,0],cell:.024,
    arms:[[[.165,.62,.05],[.07,.6,.17]],[[-.165,.62,.05],[-.07,.6,.17]]], box:[-.4,-.02,-.36,.4,1.02,.4] });
  const page=s=>new THREE.BoxGeometry(.13,.012,.17).rotateX(.75).rotateY(0).translate(s*.066,.655,.2);
  return join([[body],[page(1),'#fffaf0'],[page(-1),'#fffaf0'],[new THREE.BoxGeometry(.28,.012,.185).rotateX(.75).translate(0,.644,.193),'#a5343f'],
    [place(new THREE.TorusGeometry(.05,.024,7,18),0,.815,.008,1,1,.7,[Math.PI/2,0,0]),'#ffffff'],
    ...(skirt?[[dress(skirt,.13),skirt],[place(new THREE.TorusGeometry(.176,.012,5,22),0,.15,0,1,1,1,[Math.PI/2,0,0]),'#fff6e4']]:[])]);
}
function simple({ coat,hair,skin,trousers,skirt }) {
  const low=(r,R,h,y,c)=>[new THREE.CylinderGeometry(r,R,h,7,1,true).translate(0,y,0),c];
  return join([low(.08,skirt?.19:.12,.6,.46,coat),low(.055,.06,.2,.1,trousers),
    [orb(0,.94,.01,.115,.125,.115,undefined,8),skin],[orb(0,1.0,-.03,.125,.1,.12,undefined,7),hair],
    [new THREE.BoxGeometry(.26,.02,.17).rotateX(.75).translate(0,.65,.19),'#fffaf0'],
    [orb(0,.885,.11,.022,.027,.012,undefined,5),'#6d1f2c'],...[-1,1].map(s=>[orb(s*.042,.955,.113,.013,.017,.008,undefined,5),'#231820'])]);
}

// Helemaal achteraan zijn het nog maar een paar beeldpunten.
function tiny({ coat,hair,skin }) {
  return join([[new THREE.CylinderGeometry(.08,.18,.8,5,1,true).translate(0,.42,0),coat],[new THREE.OctahedronGeometry(.14).translate(0,.95,.01),skin],
    [new THREE.OctahedronGeometry(.14).translate(0,1.02,-.035),hair],[new THREE.PlaneGeometry(.26,.17).rotateX(-.75).translate(0,.65,.2),'#fffaf0']]);
}

// Rij na rij, vanuit het midden: vijf kinderen vooraan en elke volgende rij twee meer.
const ROWS=[];
for (let r=0,sum=0; sum<MAX; r++) { ROWS.push({ first:sum,count:5+2*r,radius:1.95+r*.64 }); sum+=5+2*r; }
function seat(i) {
  const row=ROWS.findLastIndex(r=>r.first<=i), { first,count,radius }=ROWS[row], k=i-first, wide=Math.min(.74/radius,2.25/count);
  const a=(k%2?1:-1)*Math.ceil(k/2)*wide;
  return { row,a,x:Math.sin(a)*radius,z:-Math.cos(a)*radius,y:(row+1.4)*STEP };
}

function family(root,kit) {
  const { group,mesh }=kit;
  mood(root,{sky:1.25,key:2.7,rim:1.7,skyColor:'#ffefd8',groundColor:'#5c4a8a',keyColor:'#ffe7bd',from:[-5,9,8]});
  const floor=group(root,0,-3.3,0), a=new THREE.Color('#1d57a5'), b=new THREE.Color('#3b7bcb'), tone=new THREE.Color();
  ground(floor,{rx:8.5,rz:6,fade:.65,color:(x,z)=>tone.copy(a).lerp(b,noise(x*.9,1,z*.9))});
  const pipes=group(floor,0,0,-5.6); organ(pipes,kit); pipes.scale.setScalar(1.06); pipes.position.y=-.75;
  const choir=group(floor,0,0,1.55);
  // De treden van het koor: per rij een ronde trede van hout met een rode loper.
  const steps=group(choir), pos=[], colors=[], index=[], ends=[], c=new THREE.Color();
  for (const [r,{ count,radius }] of ROWS.entries()) {
    const half=(count/2+.35)*Math.min(.74/radius,2.25/count), near=radius-.3, far=radius+.36, y=(r+1.4)*STEP, N=26;
    const strip=(R1,y1,R2,y2,color)=>{
      const start=pos.length/3; c.set(color);
      for (let i=0; i<=N; i++) { const q=-half+2*half*i/N; pos.push(Math.sin(q)*R1,y1,-Math.cos(q)*R1,Math.sin(q)*R2,y2,-Math.cos(q)*R2); colors.push(c.r,c.g,c.b,c.r,c.g,c.b); if (i<N) { const p=start+i*2; index.push(p,p+2,p+1,p+1,p+2,p+3); } }
    };
    { strip(near,r?y-STEP-.1:0,near,y-.06,'#a96a3c'); strip(near-.02,y-.06,near-.02,y,'#ffcf62'); strip(near-.02,y,far,y,r%2?'#c8443f':'#d4524a');
      for (const s of [-1,1]) { const q=s*half, start=pos.length/3; c.set('#8a5230'); for (const [R,Y] of [[near,-.05],[far,-.05],[near,y],[far,y]]) { pos.push(Math.sin(q)*R,Y,-Math.cos(q)*R); colors.push(c.r,c.g,c.b); } index.push(start,start+1,start+2,start+1,start+3,start+2); } }
    ends.push(index.length);
  }
  const stairs=new THREE.BufferGeometry();
  stairs.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); stairs.setAttribute('color',new THREE.Float32BufferAttribute(colors,3)); stairs.setIndex(index); stairs.computeVertexNormals();
  mesh(steps,stairs,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8,side:THREE.DoubleSide})).frustumCulled=false;
  const O=new THREE.Object3D(), spots=Array.from({length:MAX},(_,i)=>{
    const { x,y,z,a }=seat(i), tall=1.42*(.78+.3*rnd(i*5+2));
    O.position.set(x,y,z); O.rotation.set(0,-a*.75,0); O.scale.setScalar(tall); O.updateMatrix();
    return [i,O.matrix.clone()];
  });
  const kind=i=>(i*5+Math.floor(i/6))%6;
  const sing=`transformed.y*=1.+.018*sin(time*3.1+order*1.3);`;
  const level=i=>i<NEAR?0:i<MIDDLE?1:2;
  const groups=[child,simple,tiny].flatMap((make,q)=>LOOKS.map((look,k)=>species(choir,make(look),spots.filter(([i])=>level(i)===q&&kind(i)===k),{sway:.045,body:sing})));
  // De vader staat met zijn rug naar ons toe en dirigeert.
  const father=group(choir), coat='#2c2b52';
  const bach=figure({ style:'wig',hair:'#f3efe4',coat,trousers:'#f1eadb',shoe:'#231d2b',skin:'#e0a985',turn:[.06,.45,0],belly:1.18,big:1.12,
    arms:[[[.24,.77,.07],[.29,.95,.16]],[[-.24,.72,.08],[-.33,.83,.17]]],cell:.014 });
  mesh(father,join([[bach],[new THREE.LatheGeometry([[.15,.3],[.165,.3],[.12,.52],[.088,.6]].map(p=>new THREE.Vector2(...p)),22),coat],
    [new THREE.CylinderGeometry(.006,.009,.26,6).rotateX(.9).translate(.3,1.08,.25),'#fff8e6'],
    ...[.42,.5].flatMap(y=>[-1,1].map(s=>[orb(s*.05,y,-.155+(.5-y)*.0,.011,.011,.008,undefined,6),'#ffd36a']))]),matte());
  father.scale.setScalar(1.8); father.position.z=.75; father.rotation.y=Math.PI-.32;
  blot(choir,.55,.45,'#0b2450',.6,.01).position.z=.75;
  const kids=follow(6);
  let zoom=1.2, first=true;
  return {
    height:7.4,width:7,dir:[.35,2.5,10],look:[0,.0,0],halo:'#ffd08a',
    set:n=>kids.set(n),
    update(t,dt) {
      tick(t);
      const n=kids.step(dt), few=Math.min(MAX,n), k=dt&&!first?1-Math.exp(-dt*6):1; first=false;
      for (const g of groups) g.show(few);
      const row=few>0?ROWS.findLastIndex(r=>r.first<few):0, { count,radius }=ROWS[row];
      const half=Math.sin(Math.min(1.35,count/2*Math.min(.74/radius,2.25/count)))*radius+.4;
      const more=Math.max(0,Math.log10(Math.max(1,n/MAX)));
      const goal=Math.min(1.35,(3.4+.35*more)/half,4.6/((row+1.4)*STEP*1.25+1.7));
      zoom+=(goal-zoom)*k;
      choir.scale.setScalar(zoom);
      choir.position.z=1.9;
      stairs.setDrawRange(0,n>0?ends[row]:0);
      father.rotation.z=.045*Math.sin(t*1.7); father.position.y=.02*Math.abs(Math.sin(t*1.7));
      father.rotation.y=Math.PI-.32+.12*Math.sin(t*.85);
    },
  };
}

export default [firstPrint,family,takeaway];
