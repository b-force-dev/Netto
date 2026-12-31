// De gedrongen Venuslander op oranje gesteente. Hoe langer hij het volhoudt, hoe heter hij gloeit; heel hoge gokken laten hem doorzakken.
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { noise } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { rnd } from '../worlds.js';
import { glide } from './flow.js';
import { ground, mood } from './growth.js';
import { tau } from './kit.js';

const METAL='#c9cbd0', DIM='#8f929c', DARK='#4b4a55', WHITE='#f1ece0', GOLD='#dba24a';
const at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r];
const craft=()=>bake((g,{ lathe,disc,ball,rod,ring,box,curve,group,mesh })=>{
  const s=(m,k=.6)=>shine(m,k);
  // Stootring met zaagtanden.
  s(lathe(g,METAL,[[.98,.06],[1.2,.0],[1.42,.05],[1.5,.2],[1.44,.36],[1.24,.43],[1.0,.38],[.92,.22],[.98,.06]],72));
  for (let i=0;i<36;i++) { const a=i/36*tau, m=s(mesh(g,new THREE.ConeGeometry(.085,.17,4),i%2?DIM:METAL,...at(a,1.46,.42))); m.rotation.y=a; }
  for (const y of [.12,.3]) ring(g,DIM,0,y,0,1.485,.014).rotation.x=Math.PI/2;
  for (let i=0;i<12;i++) { const a=i/12*tau, b=a+tau/24; s(rod(g,METAL,at(a,1.2,.4),at(b,.72,.93),.036)); s(rod(g,METAL,at(a+tau/12,1.2,.4),at(b,.72,.93),.036)); }
  // Drukbol met naad, bouten en isolatie.
  s(ball(g,WHITE,0,1.36,0,.84),.3); s(lathe(g,DIM,[[.83,1.28],[.89,1.3],[.89,1.42],[.83,1.44]],64)); for (let i=0;i<28;i++) ball(g,DARK,...at(i/28*tau,.885,1.36),.02);
  for (let i=0;i<10;i++) { const a=i/10*tau; curve(g,'#cfc6b2',[at(a,.8,1.13),at(a,.66,.88),at(a,.42,.66)],.011); curve(g,'#cfc6b2',[at(a,.8,1.6),at(a,.62,1.93),at(a,.4,2.1)],.011); }
  // Remschijf: breed, plat en met een opstaande rand.
  s(lathe(g,METAL,[[.3,2.17],[1.24,2.24],[1.33,2.34],[1.3,2.36],[1.2,2.29],[.3,2.24]],80)); for (let i=0;i<16;i++) { const a=i/16*tau; rod(g,DIM,at(a,.42,2.255),at(a,1.2,2.3),.013); }
  for (let i=0;i<8;i++) s(rod(g,METAL,at(i/8*tau,.6,1.93),at(i/8*tau,.95,2.22),.028));
  // Cilinder met spiraalantenne en deksel.
  s(lathe(g,WHITE,[[.44,2.24],[.44,2.98],[.4,3.05],[.0,3.07]],48),.3); for (const y of [2.32,2.9]) ring(g,GOLD,0,y,0,.445,.022).rotation.x=Math.PI/2;
  s(curve(g,GOLD,Array.from({ length:64 },(_,i)=>at(i/63*tau*4.2,.55,2.36+i/63*.66)),.026)); for (let i=0;i<4;i++) rod(g,DIM,at(i/4*tau+.4,.54,2.3),at(i/4*tau+.4,.54,3.04),.012);
  s(disc(g,DIM,0,3.12,0,.2,.12,.16,28)); s(rod(g,GOLD,[0,3.15,0],[0,3.42,0],.022)); s(ball(g,GOLD,0,3.44,0,.05));
  // Camera's in ronde kokers, met een lampje ernaast.
  for (const a of [-.1,1.5]) { const q=group(g,...at(a,.8,1.52)); q.rotation.set(-.1,a,0,'YXZ'); const m=s(disc(q,DIM,0,0,.1,.17,.24,.15,28)); m.rotation.x=Math.PI/2; const l=s(disc(q,'#16131f',0,0,.225,.105,.02,.105,24),1); l.rotation.x=Math.PI/2; ring(q,GOLD,0,0,.225,.115,.02); ball(q,'#dfe9ff',-.035,.035,.235,.022); }
  // Uitgeklapte arm met kleurenplaatje.
  s(rod(g,METAL,at(.62,1.3,.42),at(.62,2.1,.2),.03)); s(rod(g,METAL,at(.62,2.1,.2),at(.62,2.32,.04),.03)); s(box(g,DIM,...at(.62,2.34,.05),.2,.06,.2,.02)).rotation.y=.62;
  ['#e8574a','#f0c04a','#4fa36c','#4f86c9','#f4efe2'].forEach((c,i)=>box(g,c,...at(.13+i*.055,1.55,.2),.075,.16,.03,.006).rotation.y=.13+i*.055);
});
// Vlakke platen basalt met rafelige randen.
const slab=k=>bake((g,{ plate })=>{ const pts=Array.from({ length:9 },(_,i)=>{ const a=i/9*tau+(rnd(k*9+i)-.5)*.4, r=.78+.36*rnd(k*31+i*3); return [Math.sin(a)*r,Math.cos(a)*r*.82]; }); plate(g,'#ffffff',pts,.16,.045).rotation.x=-Math.PI/2; });
function hot(uniforms) {
  const m=matte({ metalness:.2 },{ key:'heet',uniforms,head:'uniform float uHeat,uSag; varying vec3 vBody;\n',
    body:`vBody=position; float sag=uSag*smoothstep(.1,3.2,position.y);
      transformed.xz*=1.+uSag*.16*(1.-smoothstep(.0,2.6,position.y)); transformed.y*=1.-.42*uSag*smoothstep(.0,1.2,position.y);
      transformed.x+=.95*sag*sag+.1*uSag*sin(position.y*3.); transformed.y-=.4*sag*(position.x*.42+.12); transformed.y=max(transformed.y,.02);` }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); Object.assign(sh.uniforms,uniforms); sh.fragmentShader='uniform float uHeat; varying vec3 vBody;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
      float h=clamp(uHeat*1.5-.32*(1.-smoothstep(.2,2.9,vBody.y))-.1*sin(vBody.y*7.+vBody.x*3.),0.,1.2);
      vec3 glow=mix(vec3(.32,.012,0.),vec3(1.,.2,.015),smoothstep(.12,.62,h)); glow=mix(glow,vec3(1.,.4,.06),smoothstep(.65,1.15,h));
      totalEmissiveRadiance+=glow*smoothstep(.05,.7,h)*(.5+.5*dot(normal,normalize(vec3(-.4,.8,.5)))); diffuseColor.rgb*=1.-.86*smoothstep(.08,.8,h);`); };
  return m;
}
export function lander(root,kit) {
  mood(root,{ sky:1.25,key:2.35,rim:2.3,skyColor:'#ffc37d',groundColor:'#a4431f',keyColor:'#ffdfae',rimColor:'#ff9a4a',from:[-5,8,5] });
  const place=kit.group(root,0,-2.35,0), a=new THREE.Color('#b85a26'), b=new THREE.Color('#e08a3c'), tone=new THREE.Color();
  ground(place,{ rx:8,rz:7,fade:.62,height:(x,z)=>.3*noise(x*.5+4,1,z*.5)-.24,color:(x,z)=>tone.copy(a).lerp(b,noise(x*1.1,4,z*1.1)) });
  const stone=matte({ roughness:.92 }), rocks=[0,1,2].map(k=>kit.batch(place,slab(k),stone,40)), list=[];
  for (let i=0;i<120;i++) { const w=i*2.399963, r=.55*Math.sqrt(i+3.5), x=Math.sin(w)*r*1.15, z=Math.cos(w)*r; if (r>5.7) continue; list.push([x,z,i]); }
  rocks.forEach((m,k)=>{ const mine=list.filter((_,i)=>i%3===k); m.update(mine.length,(o,j)=>{ const [x,z,i]=mine[j], s=.48+.42*rnd(i*3); o.position.set(x,-.13+.1*rnd(i*7)-.018*Math.hypot(x,z),z); o.rotation.set((rnd(i)-.5)*.12,i*1.9,(rnd(i*5)-.5)*.12); o.scale.set(s,.75+.6*rnd(i),s); return tone.set(['#c9682f','#d97b38','#b4552a','#e29047'][i%4]).lerp(new THREE.Color('#7f3524'),.28*rnd(i*9)); }); });
  const heat={ value:0 }, sag={ value:0 }, skin=hot({ uHeat:heat,uSag:sag }), ship=kit.group(place,0,.06,0); ship.scale.setScalar(1.36); ship.rotation.y=-.3;
  kit.mesh(ship,craft(),skin);
  const under=new THREE.Mesh(new THREE.PlaneGeometry(5.6,4.8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#3a1210',transparent:true,opacity:.8,depthWrite:false })); under.position.y=.12; under.renderOrder=1; under.material.depthTest=true; place.add(under);
  // Dikke nevel: grote zachte vlakken die langzaam voorbij drijven.
  const soft=(x,y,z,w,h,color,o,add)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,transparent:true,opacity:o,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending })); m.position.set(x,y,z); m.scale.set(w,h,1); place.add(m); return m; };
  soft(0,2.6,-6,19,12,'#ff9a3d',.6); const mist=[[-3.2,.9,-3.6,9,3.4,.5],[3.4,1.2,-4.2,10,3.8,.5],[-2.6,.1,2.4,7,1.5,.3],[3.0,-.1,2.8,8,1.6,.32]].map(([x,y,z,w,h,o],i)=>[soft(x,y,z,w,h,'#ffb45e',o),x,i]);
  const aura=soft(0,2.1,-1.6,8,7,'#ff5a1f',0,true), beam=soft(0,1,0,1,1,'#fff3d0',.95,true);
  let want=0, first=true;
  return {
    height:6.5,width:6.4,dir:[1.0,2.5,10],look:[0,0,0],halo:'#ffb057',
    set(n) { want=n?n/(n+210):0; },
    update(t,dt) {
      const k=first?1:glide(dt,4.5); first=false; heat.value+=(want-heat.value)*k;
      const h=heat.value; sag.value=Math.max(0,(h-.62)/.38)**1.5;
      aura.material.opacity=.62*h*h*(1+.06*Math.sin(t*2)); ship.position.y=.06-.1*sag.value;
      // Het lampje blijft branden, steeds zwakker en onrustiger.
      const s=sag.value; beam.position.set(-.28+.35*s,(1.52-.42*s)*1.36+.06,1.42); beam.scale.setScalar(.9*(1-.45*h)*(1+.08*Math.sin(t*3)+.25*h*Math.sin(t*13)*Math.sin(t*5)));
      for (const [m,x,i] of mist) m.position.x=x+.7*Math.sin(t*.16+i*1.9);
    },
  };
}
