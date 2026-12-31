// De gedrongen Venuslander op oranje gesteente. Hij drukt zijn metingen af op een strook papier: elk streepje is één minuut. Hoe langer hij het volhoudt, hoe heter hij gloeit.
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
  const m=matte({ metalness:.2 },{ key:'heet',uniforms,head:'varying vec3 vBody;\n',
    body:`vBody=position;` }), base=m.onBeforeCompile;
  m.onBeforeCompile=sh=>{ base(sh); Object.assign(sh.uniforms,uniforms); sh.fragmentShader='uniform float uHeat; varying vec3 vBody;\n'+sh.fragmentShader.replace('#include <emissivemap_fragment>',`
      float h=clamp(uHeat*1.5-.32*(1.-smoothstep(.2,2.9,vBody.y))-.1*sin(vBody.y*7.+vBody.x*3.),0.,1.2);
      vec3 glow=mix(vec3(.32,.012,0.),vec3(1.,.2,.015),smoothstep(.12,.62,h)); glow=mix(glow,vec3(1.,.4,.06),smoothstep(.65,1.15,h));
      totalEmissiveRadiance+=glow*smoothstep(.05,.7,h)*(.5+.5*dot(normal,normalize(vec3(-.4,.8,.5)))); diffuseColor.rgb*=1.-.86*smoothstep(.08,.8,h);`); };
  return m;
}
/* De strook: één vaste kronkelweg. Een gok bepaalt alleen hoeveel ervan al is afgedrukt. Lengtes in modelmaat. */
const MINUTE=.13, STEP=.065, MINUTES=2600, STUB=5, WIDTH=.44, OUT=[.55,1.12,2.12];
function ribbon() {
  const pos=[], uv=[], idx=[], N=Math.round(MINUTES*MINUTE/STEP), P=new THREE.Vector3(), Q=new THREE.Vector3(), side=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), path=[];
  // Eerst uit de gleuf naar de grond, daarna in losse lussen voor de lander langs; de nieuwste lus ligt bovenop.
  for (let i=0; i<=12; i++) { const k=i/12; path.push([OUT[0]+.02*k,OUT[1]-.06-1.0*k*k*(1.15-.15*k),OUT[2]+.05+.62*Math.sin(k*1.45)]); }
  const at=a=>{ const grow=1+.25*Math.min(1,a/220), cx=2.0*Math.sin(a*.083+.25)*grow, cz=3.5+.36*Math.sin(a*.061+1.2)*grow, r=.68+.13*Math.sin(a*.37); return [cx+r*1.15*Math.sin(a+2.6)-.35,.07+1.35*a/(a+260)+.035*(1+Math.sin(a*2.3)),cz-r*Math.cos(a+2.6)*1.02]; };
  { const from=path.at(-1), to=at(0); for (let i=1; i<14; i++) { const k=i/14, e=k*k*(3-2*k); path.push([from[0]+(to[0]-from[0])*e,Math.max(.07,from[1]+(.07-from[1])*Math.min(1,k*2.4)),from[2]+(to[2]-from[2])*k+.25*Math.sin(k*Math.PI)]); } }
  for (let a=0; path.length<26000&&a<2000; a+=.06) path.push(at(a));
  let seg=0, left=0; const point=[]; for (let i=0; i<=N; i++) { while (seg<path.length-2) { const L=Math.hypot(...path[seg+1].map((v,q)=>v-path[seg][q])); if (left<=L) break; left-=L; seg++; } const a=path[seg], b=path[seg+1], L=Math.hypot(...b.map((v,q)=>v-a[q]))||1, k=left/L; point.push(a.map((v,q)=>v+(b[q]-v)*k)); left+=STEP; }
  for (let i=0; i<=N; i++) {
    P.set(...point[Math.max(0,i-1)]); Q.set(...point[Math.min(N,i+1)]).sub(P); side.crossVectors(Q,up); if (side.lengthSq()<1e-6||i<10) side.set(-1,0,0); side.normalize(); const s=i<26?Math.sign(side.x)||-1:0; if (s>0&&i<16) side.negate();
    for (const q of [-1,1]) { pos.push(point[i][0]+side.x*q*WIDTH/2,point[i][1]+.012*q*Math.sin(i*.09),point[i][2]+side.z*q*WIDTH/2); uv.push(i*STEP/MINUTE,(q+1)/2); }
    if (i<N) { const v=i*2; idx.push(v,v+1,v+2,v+1,v+3,v+2); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Ruitjespapier met gaatjes langs de rand, een streepje per minuut en een rode meetlijn die langzaam oploopt.
function chart() {
  const m=new THREE.MeshStandardMaterial({ color:'#fff6e2',roughness:.9,side:THREE.DoubleSide,emissive:'#7a5a34',emissiveIntensity:.35 }); m.defines={ USE_UV:'' };
  m.onBeforeCompile=sh=>{ sh.fragmentShader='float jag(float x){ return fract(sin(floor(x)*91.7)*4375.5); }\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      { float u=vUv.x, v=vUv.y, px=max(fwidth(u),.001), py=max(fwidth(v),.001), near=clamp(1.5-px*2.4,0.,1.);
        float bar=1.-smoothstep(.09,.09+px,abs(fract(u+.5)-.5)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.13,.22),bar*near*step(v,.42)*step(.1,v)*.85);
        float hole=1.-smoothstep(.0,1.,(length(vec2((fract(u*2.)-.5)*.6,(min(v,1.-v)-.055)*3.4))-.1)/max(px*2.,.05)); diffuseColor.rgb*=1.-.6*hole*near;
        float f=fract(u*3.), a=jag(u*3.), b=jag(u*3.+1.), y=.68+.17*(mix(a,b,f)-.5)*1.7; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.78,.07,.04),1.-smoothstep(.03,.03+py*1.3,abs(v-y))); }`); };
  return m;
}
export function lander(root,kit) {
  mood(root,{ sky:1.25,key:2.35,rim:2.3,skyColor:'#ffc37d',groundColor:'#a4431f',keyColor:'#ffdfae',rimColor:'#ff9a4a',from:[-5,8,5] });
  const place=kit.group(root,0,-2.35,0), a=new THREE.Color('#b85a26'), b=new THREE.Color('#e08a3c'), tone=new THREE.Color();
  ground(place,{ rx:8,rz:7,fade:.62,height:(x,z)=>.3*noise(x*.5+4,1,z*.5)-.24,color:(x,z)=>tone.copy(a).lerp(b,noise(x*1.1,4,z*1.1)) });
  const stone=matte({ roughness:.92 }), rocks=[0,1,2].map(k=>kit.batch(place,slab(k),stone,40)), list=[];
  for (let i=0;i<120;i++) { const w=i*2.399963, r=.55*Math.sqrt(i+3.5), x=Math.sin(w)*r*1.15, z=Math.cos(w)*r; if (r>5.7) continue; list.push([x,z,i]); }
  rocks.forEach((m,k)=>{ const mine=list.filter((_,i)=>i%3===k); m.update(mine.length,(o,j)=>{ const [x,z,i]=mine[j], s=.48+.42*rnd(i*3); o.position.set(x,-.13+.1*rnd(i*7)-.018*Math.hypot(x,z),z); o.rotation.set((rnd(i)-.5)*.12,i*1.9,(rnd(i*5)-.5)*.12); o.scale.set(s,.75+.6*rnd(i),s); return tone.set(['#c9682f','#d97b38','#b4552a','#e29047'][i%4]).lerp(new THREE.Color('#7f3524'),.28*rnd(i*9)); }); });
  const heat={ value:0 }, skin=hot({ uHeat:heat }), ship=kit.group(place,0,.06,0); ship.scale.setScalar(1.36); ship.rotation.y=-.3;
  kit.mesh(ship,craft(),skin);
  const under=new THREE.Mesh(new THREE.PlaneGeometry(5.6,4.8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:glowTexture(),color:'#3a1210',transparent:true,opacity:.8,depthWrite:false })); under.position.y=.12; under.renderOrder=1; under.material.depthTest=true; place.add(under);
  // De meetprinter op de stootring, met de strook die eruit rolt.
  const printer=kit.group(place,OUT[0],OUT[1],OUT[2]-.2); printer.rotation.y=.18; kit.mesh(printer,bake((g,{ box,ball,rod })=>{ shine(box(g,METAL,0,.08,-.1,.92,.5,.5,.07),.5); box(g,DARK,0,-.04,.16,.66,.09,.03,.01); shine(box(g,GOLD,0,.21,.16,.6,.09,.03,.01),.5); for (const s of [-1,1]) { ball(g,DARK,s*.38,.21,.16,.035); rod(g,DIM,[s*.36,-.15,-.15],[s*.3,-.6,-.3],.04); } }),matte());
  const tape=kit.mesh(place,ribbon(),chart()); tape.frustumCulled=false; const strip=m=>tape.geometry.setDrawRange(0,Math.max(1,Math.round(m*MINUTE/STEP))*6);
  // Dikke nevel: grote zachte vlakken die langzaam voorbij drijven.
  const soft=(x,y,z,w,h,color,o,add)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:glowTexture(),color,transparent:true,opacity:o,depthWrite:false,blending:add?THREE.AdditiveBlending:THREE.NormalBlending })); m.position.set(x,y,z); m.scale.set(w,h,1); place.add(m); return m; };
  soft(0,2.6,-6,19,12,'#ff9a3d',.6); const mist=[[-3.2,.9,-3.6,9,3.4,.5],[3.4,1.2,-4.2,10,3.8,.5],[-2.6,.1,2.4,7,1.5,.3],[3.0,-.1,2.8,8,1.6,.32]].map(([x,y,z,w,h,o],i)=>[soft(x,y,z,w,h,'#ffb45e',o),x,i]);
  const aura=soft(0,2.1,-1.6,8,7,'#ff5a1f',0,true), beam=soft(0,1,0,1,1,'#fff3d0',.95,true);
  let n=0, want=0, long=STUB, out=STUB, first=true;
  return {
    height:7.7,width:7.0,dir:[1.0,4.3,10],look:[0,-.95,.6],halo:'#ffb057',
    set(v) { n=v; want=v?v/(v+210):0; long=v?(v<=1500?v:1500+(MINUTES-1500)*(v-1500)/(v-1500+6000)):STUB; },
    update(t,dt) {
      const k=first?1:glide(dt,4.5); first=false; heat.value+=(want-heat.value)*k; out+=(long-out)*k; if (Math.abs(long-out)<.02) out=long;
      const h=heat.value;
      aura.material.opacity=.62*h*h*(1+.06*Math.sin(t*2)); strip(out);
      // Het lampje blijft branden, steeds zwakker en onrustiger.
      beam.position.set(-.28,1.52*1.36+.06,1.42); beam.scale.setScalar(.9*(1-.45*h)*(1+.08*Math.sin(t*3)+.25*h*Math.sin(t*13)*Math.sin(t*5)));
      for (const [m,x,i] of mist) m.position.x=x+.7*Math.sin(t*.16+i*1.9);
    },
  };
}
