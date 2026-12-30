// Het vliegtuig drijft op de rivier. Mensen staan op de vleugels en zitten in reddingsvlotten; ieder poppetje is één mens.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { matte, blot, blotGeo, blotMaterial } from '../studio.js';
import { rnd } from '../worlds.js';
import { airliner } from './airliner.js';
import { tau } from './kit.js';
import { sea } from './waves.js';
import { glide, tamed } from './flow.js';

const YAW=-.5, SEATS=12, RAFT=.66;
const figure = (skin,coat,legs,hair,wave) => bake((g,{ball,box,rod})=>{
  for (const s of [-1,1]) rod(g,legs,[s*.055,0,0],[s*.05,.36,0],.05);
  box(g,coat,0,.52,0,.27,.36,.18,.07);
  for (const s of [-1,1]) { box(g,'#ff8a1f',s*.07,.53,.035,.11,.33,.19,.05); }
  box(g,'#fff2a8',0,.47,.03,.27,.045,.205,.02);
  rod(g,coat,[-.14,.64,0],[-.2,.42,.05],.045);
  if (wave) { rod(g,coat,[.14,.64,0],[.24,.9,.03],.045); ball(g,skin,.25,.95,.03,.05); }
  else rod(g,coat,[.14,.64,0],[.2,.42,.05],.045);
  ball(g,skin,0,.83,.01,.115,.125,.115); ball(g,hair,0,.875,-.025,.122,.105,.115);
});
const raft = () => bake((g,{disc,ball,rod})=>{
  const tube=(r,y,w,c)=>{ for (let i=0;i<10;i++) { const a=i/10*tau,b=(i+1)/10*tau; rod(g,c,[Math.sin(a)*r,y,Math.cos(a)*r],[Math.sin(b)*r,y,Math.cos(b)*r],w); ball(g,c,Math.sin(a)*r,y,Math.cos(a)*r,w); } };
  disc(g,'#e8871d',0,.06,0,RAFT,.05,RAFT,10);
  tube(RAFT,.07,.105,'#ffb91f'); tube(RAFT,.2,.085,'#ffd23f');
});
// Op het startscherm vormen verlichte ramen in vier gebouwen een rekenteken. Het getal is de bovenste rij.
const SIGNS={ 7:[7,'.x.','...','xxx','...','.x.'], 12:[11,'.x.','xxx','.x.'], 16:[6,'xxx','...','xxx'], 21:[8,'x.x','.x.','x.x'] };
const town = signs => bake((g,{box,rod})=>{
  const paint=['#3f78a8','#356a9a','#5b92bd','#4a83b1'];
  for (let i=0;i<34;i++) {
    const u=(i-16.5)/16.5, x=u*12.4+(rnd(i+4)-.5)*.3, h=(.7+2.0*rnd(i+17)**1.4)*(1-.6*u*u)+(i===12||i===21?1.0:0), z=(rnd(i*5)-.5)*1.4;
    box(g,paint[i%4],x,h/2-.05,z,.74,h+.1,.7,.02);
    if (i===12||i===21) { box(g,'#6ba3cc',x,h+.2,z,.42,.45,.42,.02); rod(g,'#a9d3ec',[x,h+.4,z],[x,h+1.1,z],.03); }
    const [top,...sign]=signs&&SIGNS[i]||[0];
    for (let j=1;j<h*3.4;j++) for (let k=0;k<3;k++) {
      const inSign=top&&j>=top-sign.length;
      if (inSign?sign[top-j]?.[k]==='x':rnd(i*31+j*7+k)>.42) box(g,inSign||!top&&rnd(i+j*3+k*5)>.8?'#ffd98c':'#8fc3e0',x-.2+k*.2,j*.28,z+.36,.1,.12,.02);
    }
  }
  box(g,'#2d5f8b',0,.0,.7,25.5,.28,.8,.06);
});

// Vaste plekken op de vleugels, van de romp naar de punt, om en om links en rechts.
const wings=[];
for (let i=0;i<13;i++) for (const s of [1,-1]) {
  const z=.66+i*.187, lead=.853-(z-.144)*.568, trail=z<1.462?-1.272+(z-.122)*.29:-.881-(z-1.462)*.2, mid=(lead+trail)/2;
  if (z<1.75) wings.push([mid+.23,s*z],[mid-.26,s*(z+.09)]); else wings.push([mid,s*z]);
}
// Vlotten liggen in ruime kringen om het toestel, nooit eronder.
const rafts=[];
{
  const c=Math.cos(YAW), n=Math.sin(YAW);
  for (let i=0;i<460&&rafts.length<130;i++) {
    const a=i*2.399963+.5, r=1.02*Math.sqrt(i+1.5), x=Math.sin(a)*r*1.08, z=Math.cos(a)*r;
    const u=x*c-z*n, v=x*n+z*c;               // plek gezien vanuit het vliegtuig
    if (Math.abs(v)<1.15&&Math.abs(u)<4.0||u>-2.05&&u<1.75-Math.abs(v)*.4&&Math.abs(v)<3.75||Math.abs(v)<2.1&&u<-2.4&&u>-4.2) continue;
    if (rafts.some(q=>Math.hypot(q[0]-x,q[1]-z)<1.5)) continue;
    rafts.push([x,z]);
  }
  // De vlotten die je het best ziet komen eerst.
  const cost=([x,z])=>Math.hypot(x*1.08,z>0?z*1.2:z);
  rafts.sort((a,b)=>cost(a)-cost(b));
}

// Op het startscherm: een plus op de staart en een min op elk vleugelpuntje.
function paintSigns(plane,{box}) {
  for (const s of [-1,1]) {
    for (const [w,h] of [[.4,.088],[.088,.4]]) box(plane,'#ffffff',-2.985,1.1,s*.093,w,h,.02,.006);
    box(plane,'#ffffff',-1.09,-.05,s*3.102+.042,.17,.05,.014,.004);
  }
}

let shapes;
export function hudson(root,kit,item) {
  shapes ??= { jet:airliner(), raft:raft(), town:town(), people:[
    figure('#f0b58d','#2f5fb3','#26304f','#4a2d1e',true), figure('#8d5638','#d8455a','#2b2f45','#1f1716',false),
    figure('#f6cda6','#f4f1e8','#4b5570','#d9a441',false), figure('#c98a5e','#35a08a','#33304f','#2a1a18',true),
  ] };
  const {group,mesh}=kit;
  const all=group(root,0,-1.0,0), roll=sea(all,{size:[60,44],at:[0,-5],deep:'#0f4f8d',clear:'#2f9fd2',shine:'#c9f1ff',round:[13.5,15.5,-4.5]});
  const clock={value:0}, bob={ key:'deining',uniforms:{clock},head:'uniform float clock;\n',body:`
    #ifdef USE_INSTANCING
      transformed.y+=.045*sin(clock*1.4+instanceMatrix[3].x*.9+instanceMatrix[3].z*.7);
    #endif\n` };
  mesh(all,item.signs?town(true):shapes.town,matte({emissive:'#0d3f73',emissiveIntensity:.5}),0,-.05,-15.2);
  const fleet=group(all), plane=group(fleet); plane.rotation.y=YAW;
  const wash=blot(fleet,4.1,1.7,'#e8fbff',.55,.015); wash.rotation.y=YAW;
  const wake=blot(fleet,1.7,3.7,'#e8fbff',.42,.017); wake.rotation.y=YAW;
  mesh(plane,shapes.jet,matte());
  if (item.signs) paintSigns(plane,kit);
  const skin=matte({},bob), boats=kit.batch(fleet,shapes.raft,skin,130);
  const foam=new THREE.InstancedMesh(blotGeo(),blotMaterial('#e8fbff',.5),130); foam.count=0; foam.frustumCulled=false; foam.renderOrder=1; fleet.add(foam);
  const onWing=shapes.people.map(g=>kit.batch(plane,g,matte(),20)), afloat=shapes.people.map(g=>kit.batch(fleet,g,skin,400));
  let want=0, now=0, drawn=-1, zoom=1;
  const o=new THREE.Object3D(), kinds=shapes.people.length;
  const pop=i=>Math.min(1,Math.max(.05,(now-i)*.4+(now===want?1:.1)));
  function lay() {
    const count=Math.ceil(now-1e-6), dry=Math.min(count,wings.length), wet=count-dry, boatsNow=Math.ceil(wet/SEATS);
    onWing.forEach((b,k)=>b.update(Math.max(0,Math.ceil((dry-k)/kinds)),(o,j)=>{
      const i=j*kinds+k, [x,z]=wings[i], s=.52*pop(i);
      o.position.set(x,-.1,z); o.rotation.y=-YAW+(rnd(i+3)-.5)*1.1; o.scale.setScalar(s);
    }));
    afloat.forEach((b,k)=>b.update(Math.max(0,Math.ceil((wet-k)/kinds)),(o,j)=>{
      const i=j*kinds+k, seat=i%SEATS, [x,z]=rafts[Math.floor(i/SEATS)], inner=seat>=9, a=(inner?(seat-9)/3:seat/9)*tau+.3, r=inner?.17:.46;
      o.position.set(x+Math.sin(a)*r,.0,z+Math.cos(a)*r); o.rotation.y=(rnd(i+3)-.5)*1.2; o.scale.setScalar(.5*pop(dry+i));
    }));
    boats.update(boatsNow,(o,i)=>{ o.position.set(rafts[i][0],0,rafts[i][1]); o.rotation.y=i; o.scale.setScalar(pop(dry+i*SEATS)); });
    foam.count=boatsNow;
    for (let i=0;i<boatsNow;i++) { o.position.set(rafts[i][0],.012,rafts[i][1]); o.scale.set(1.15,1,1.05); o.updateMatrix(); foam.setMatrixAt(i,o.matrix); }
    foam.instanceMatrix.needsUpdate=true;
  }
  return {
    height:7.3,width:6.5,dir:[0,3.75,10],look:[0,.1,0],halo:'#8fdcff',
    set(n) { want=tamed(n,500,1540); if (!n) now=0; },
    update(t,dt) {
      roll(t); clock.value=t;
      now+=(want-now)*glide(dt,7); if (Math.abs(want-now)<.04) now=want;
      if (now!==drawn) { drawn=now; lay(); }
      // Bij veel vlotten neemt het beeld langzaam afstand.
      const goal=1.12/(1+Math.max(0,now-60)/800); zoom+=(goal-zoom)*glide(dt,6); fleet.scale.setScalar(zoom);
      plane.position.y=.3+.035*Math.sin(t*1.1); plane.rotation.x=.018*Math.sin(t*.9); plane.rotation.z=.03+.012*Math.sin(t*.7);
    },
  };
}
