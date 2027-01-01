// Hoe oud was Mozart? Zoveel kaarsjes als de gok op een taart met een vleugel, in een salon in Salzburg. De kaarsjes zijn het licht:
// bij één is de zaal schemerig, bij honderd laait het. Past het niet meer, dan krijgt de taart er een verdieping bij, tot hij als een alp boven de stad staat.
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit, lens } from './optics.js';
import { dark } from './viewpoint.js';
import { CANDLE, STAGE, TALL, berries, fires, foot, piano, plate, radius, stage, sticks, sweet, tier } from './confection.js';
import { HIGH, ROUND, salon, white } from './salon.js';
import { alps } from './salzburg.js';

const CROWD=1300, MOST=2600, FLOORS=9, ALP=14, OUT=Math.log10(MOST), DECK=.055, mix=(a,b,k)=>a+(b-a)*k;
/* ---------- plekken ---------- : ringen op elke verdieping, de voorkant eerst. Weinig kaarsjes staan in bogen, zodat je ze kunt tellen. */
const ring=(i,gap)=>{ const out=[], a=i?radius(i-1)+.26:STAGE+.16, b=radius(i)-.17; for (let k=Math.max(0,Math.floor((b-a)/gap)); k>=0; k--) out.push(b-k*gap); return out.reverse(); };
const room=(T,gap)=>{ let n=0; for (let i=0; i<T; i++) for (const r of ring(i,gap)) n+=Math.floor(tau*r/gap); return n; };
// Tot hoeveel kaarsjes een taart van twee, drie, vier... verdiepingen genoeg is.
const HALL=[26,50,95,170,290,480,800], levels=n=>{ const k=HALL.findIndex(h=>h>=n); return k<0?FLOORS:k+2; };
const big=n=>n<=26?Math.min(2.1,2.15*n**-.17):1.22; // hoe groot een kaarsje is
function plan(n,T) {
  // Weinig kaarsjes zijn groot. Bovenop staan ze om en om rechts en links van de vleugel, daaronder in een boog ervoor.
  if (n<=26) { const up=n<3?n:Math.ceil(n/2), low=n-up, size=big(n), at=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r,size], r0=radius(0)-.22, r1=radius(1)-.24, side=Math.ceil(up/2), s0=Math.min(.42,1.75/Math.max(1,side-1)), s1=Math.min(.46,2.5/Math.max(1,low-1)), out=[];
    for (let i=0; i<Math.max(up,low); i++) { if (i<up) out.push(at((i%2?-1:1)*(.62+(i>>1)*s0),r0,DECK)); if (i<low) out.push(at(.03+(i%2?-1:1)*(low%2?Math.ceil(i/2):(i>>1)+.5)*s1,r1,DECK-TALL)); } return out; }
  let gap=.46; for (const g of [.46,.40,.35,.31,.27,.235,.20,.175,.15,.13]) { gap=g; if (room(T,g)>=n) break; } const rings=[]; for (let i=0; i<T; i++) for (const r of ring(i,gap)) rings.push([r,DECK-i*TALL,Math.floor(tau*r/gap)]); const all=rings.reduce((s,q)=>s+q[2],0); let left=Math.min(n,all), space=all; const out=[], size=mix(.42,1.22,smooth(.13,.46,gap));
  rings.forEach(([r,y,most],k)=>{ const here=Math.min(left,k===rings.length-1?left:Math.round(left*most/space)); left-=here; space-=most; for (let i=0; i<here; i++) { const a=i/here*tau+(k%2)*Math.PI/here+.02; out.push([Math.sin(a)*r,y,Math.cos(a)*r,size]); } }); return out;
}

const shape={}, make=(key,build)=>()=>shape[key]??=build(), STEPS=[make('stage',stage),make('piano',()=>piano()),make('t0',()=>tier(0)),make('t1',()=>tier(1)),make('fruit',berries),make('plate',plate),make('foot',foot)];
export function symphony(root,kit,item) {
  dark(root); const scene=root.parent, { group,mesh,sign }=kit, num=v=>({ value:v }), none=new THREE.BufferGeometry(), U={ uGrit:num(grit()),uTime:num(0),uFire:num(0),uHalo:num(.5),uTint:num(new THREE.Color(1,1,1)) };
  scene.background=new THREE.Color('#160b22'); const hemi=new THREE.HemisphereLight('#a9a2dc','#7a4a3c',.62), key=new THREE.SpotLight('#ffcf96',5200,0,.42,.9,2), moon=new THREE.DirectionalLight('#86a4ff',1.5), top=new THREE.PointLight('#ffa04a',0,16,1.6), low=new THREE.PointLight('#ff9a44',0,22,1.6), fill=new THREE.DirectionalLight('#ffe9d2',.42); fill.position.set(5,7,20);
  key.position.set(-17,25,16); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0004; key.shadow.normalBias=.03; key.shadow.radius=5; key.shadow.camera.near=12; key.shadow.camera.far=70; moon.position.set(16,14,-24); scene.add(hemi,key,key.target,moon,top,low,fill);
  const skin=sweet(U), cast=m=>{ m.castShadow=m.receiveShadow=true; return m; }, cake=group(root), hall=salon(U), one=(parent,geo,x=0,y=0,z=0)=>{ const m=new THREE.InstancedMesh(geo,skin,1); m.setMatrixAt(0,new THREE.Matrix4()); m.frustumCulled=false; m.position.set(x,y,z); parent.add(m); return cast(m); }; /* ook losse stukken zijn een rij van één: dan delen ze hun shader met het fruit */ one(hall.wares,hall.metal); root.add(hall.all);
  // ready: de vormen staan er (zie start). De stad en de Alpen komen pas als de taart er staat (zie more).
  let world=null, wide=false, ready=false; const floors=[], floor=i=>{ const far=wide&&i>0, geo=ready?shape[(far?'f':'t')+i]??=tier(i,far):none; if (!floors[i]) floors[i]=one(cake,geo,0,-i*TALL,0); floors[i].geometry=geo; floors[i].castShadow=!wide; return floors[i]; }; floor(0); floor(1);
  const podium=one(cake,none,0,DECK-.02,0), wing=one(cake,none,-.02,.235,.98); wing.rotation.y=-.30; wing.scale.setScalar(1.14);
  const page=mesh(wing,white(new THREE.PlaneGeometry(.52,.27)),hall.score,0,1.085,-.493); page.rotation.x=-.26;
  // Het bord op zijn voet, met fruit rond de taart.
  const base=group(root), dish=one(base,none), leg=one(base,none), O=new THREE.Object3D(), many=n=>{ const m=cast(new THREE.InstancedMesh(none,skin,n)); m.frustumCulled=false; base.add(m); return m; }, fruit={ rasp:many(26),straw:many(9),blue:many(26),leaf:many(12) };
  function dress(R) { // fruit in drie toefen, zo ver van de taart als nodig
    const c={ rasp:0,straw:0,blue:0,leaf:0 }, put=(kind,a,r,y,s,x=0,z=0,ry=0)=>{ O.position.set(Math.sin(a)*r,y,Math.cos(a)*r); O.rotation.set(x,ry,z); O.scale.setScalar(s); O.updateMatrix(); fruit[kind].setMatrixAt(c[kind]++,O.matrix); };
    for (const [a,k] of [[-.92,0],[.62,1],[2.5,2]]) { const q=k*31, at=(d)=>a+d/R; for (let i=0; i<3; i++) put('straw',at(-.42+i*.42+.05*k),R+.33+.10*(i%2),.20+.02*i,.23+.03*rnd(i+q),1.25+.5*rnd(i*3+q),.5*(rnd(i+q+2)-.5),at(0)+(i-1)*1.1); for (let i=0; i<8; i++) put('rasp',at(-1.05+i*.29+.1*rnd(i+q)),R+.27+.26*rnd(i*5+q),.10+(i%3===1?.17:0),.155+.02*rnd(i+q),rnd(i)*.8,rnd(i+3)*.8,rnd(i+7)*6); for (let i=0; i<8; i++) put('blue',at(-1.25+i*.36+.12*rnd(i*3+q)),R+.42+.24*rnd(i*7+q+1),.07+(i%4===2?.13:0),.10+.02*rnd(i+q),.5*rnd(i),.6*rnd(i+4),rnd(i+9)*6); for (let i=0; i<4; i++) put('leaf',at(-.95+i*.62),R+.34+.12*rnd(i+q),.13,.38+.1*rnd(i+q),-.25,0,at(0)+(i-1.5)*.9); }
    for (const k in fruit) { fruit[k].count=c[k]; fruit[k].instanceMatrix.needsUpdate=true; }
  }
  if (item.signs) '+−×='.split('').forEach((m,i)=>{ const a=-.62+i*.42, g=group(cake,0,-TALL,0); g.rotation.y=a; const s=sign(g,'#d99b3c',m,0,-.30,radius(1)+.06,.30,.07); s.traverse(o=>{ if (o.isMesh) { o.castShadow=true; o.material=new THREE.MeshStandardMaterial({ color:'#e2a645',roughness:.35,emissive:'#7a4210',emissiveIntensity:.5 }); } }); });

  const wax=sticks(U,260), thin=sticks(U,MOST,false), flame=fires(U,MOST+40), DYE=['#ef6f7c','#f3b83f','#63c2ae','#7d9df0','#f7efe2','#c78be0'].map(c=>new THREE.Color(c)); root.add(wax,thin,flame.mesh); const outside=slow(function*(){ const all=yield* alps(root,U); for (let i=1; i<ALP; i++) { shape['f'+i]??=tier(i,true); yield; } return all; });
  let slots=[], laid=-1, sig='', dressed=0; function light(count,now,T,y0) {
    const N=slots.length, top_=Math.min(N,Math.ceil(now-1e-6)), id=[top_,N,now.toFixed(3),T].join(); if (id!==sig) { sig=id; const wax_=N<=260?wax:thin; wax.visible=wax_===wax; thin.visible=!wax.visible; for (let i=0; i<top_; i++) { const [x,y,z,s]=slots[i], k=clamp(now-i,.02,1), h=s*k*(3-2*k)*k; O.position.set(x,y-.015,z); O.rotation.set(.03*(rnd(i)-.5),rnd(i)*6,.03*(rnd(i+5)-.5)); O.scale.set(s,Math.max(.02,h),s); O.updateMatrix(); wax_.setMatrixAt(i,O.matrix); wax_.setColorAt(i,DYE[Math.floor(i*2.6180)%6]); flame.put(i,x,y-.015+CANDLE*h,z,k<.9?.001:s*.95); } wax_.count=top_; wax_.instanceMatrix.needsUpdate=wax_.instanceColor.needsUpdate=true; }
    let i=top_; if (hall.all.visible) for (const [x,y,z] of hall.wicks) flame.put(i++,x+hall.wares.position.x,y+y0,z,2.1); flame.done(i); void count;
  }
  const see=lens(scene,item,{ near:.5,far:3000,room:.95 }); let n=0, first=true; const s={ l:0,T:2,now:0,on:0,high:2.4 };
  return { width:8,height:7,dir:[0,.3,1],look:[0,-1,0],
    *start() { for (const f of STEPS) { f(); yield; } for (const [m,k] of [[podium,'stage'],[wing,'piano'],[dish,'plate'],[leg,'foot']]) m.geometry=shape[k]; for (const k in fruit) fruit[k].geometry=shape.fruit[k]; ready=true; floor(0); floor(1); },
    *more() { for (const i of [2,3]) { shape['t'+i]??=tier(i); yield; } shape.wing??=piano(true); yield; while (!outside.step()) yield; world=outside(); },
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), go=(k,to,speed,e=.002)=>{ s[k]+=(to-s[k])*glide(dt,speed); if (Math.abs(to-s[k])<e) s[k]=to; }; go('l',lg,4.4); go('on',n?1:0,4);
      const was=wide; wide=s.l>OUT+.002; const want=wide?ALP:levels(Math.min(n,MOST));
      if (wide!==was) { world.all.visible=wide; cake.children.forEach(m=>{ m.castShadow=!wide; }); fill.intensity=wide?.35:.42; hall.all.visible=base.visible=!wide; s.T=wide?ALP:FLOORS; sig=''; laid=-1; } go('T',want,5,.01); go('high',n?Math.max(2.35,DECK+CANDLE*big(n)+.75):2.35,5);
      const T=Math.ceil(s.T-1e-4), count=wide?CROWD:Math.min(n,MOST), k=count*100+want; if (k!==laid) { laid=k; slots=plan(count,want); s.now=Math.min(s.now,slots.length); if (wide) s.now=slots.length; } go('now',slots.length,5.5,Math.max(.02,slots.length*.002));
      if (ready) wing.geometry=T>6?shape.wing??=piano(true):shape.piano; for (let i=0; i<Math.max(T,floors.length); i++) if (i<T) floor(i).visible=true; else if (floors[i]) floors[i].visible=false;
      const H=s.T*TALL, R=radius(s.T-1), y0=-H-(wide?0:1.06), f=s.now; U.uTime.value=t;
      // Meer kaarsjes geven meer licht, steeds iets minder erbij.
      const fire=Math.log10(1+f)/Math.log10(1+MOST), flick=1+.030*Math.sin(t*6.3)+.022*Math.sin(t*10.9+1); U.uFire.value=(f?.10+.90*fire:0)*(wide?.75:1)*flick; U.uHalo.value=.10+.52/(1+f/14)**.75;
      top.position.set(.1,1.5+.5*fire,2.0); top.intensity=wide?0:(f?4+13*fire:0)*flick; low.position.set(.2,-TALL*(s.T-1)+1.3,R+1.4); low.intensity=(f>2?3+17*fire:0)*flick*(wide?.5:1)*Math.max(1,R*.3); low.distance=22+R*3;
      light(count,s.now,T,y0);
      if (!wide) {
        hall.all.position.y=y0; dish.position.y=-H-.0; dish.scale.set(R+.86,1.2,R+.86); leg.position.y=y0; leg.scale.set(R/2.78,1.0,R/2.78); for (const k in fruit) fruit[k].position.y=-H-.02; if (dressed!==R) { dressed=R; dress(R); } const grow=Math.max(1,(R+6)/ROUND); hall.table.scale.set(grow,1,grow); hall.wares.position.x=-(grow-1)*ROUND*.8; hall.wares.position.y=0;
        hemi.intensity=.50; hemi.color.set('#a9a2dc'); hemi.groundColor.set('#7a4a3c'); key.intensity=mix(3900,2300,s.on)*(1+.02*Math.sin(t*5.1))*Math.max(1,(H/6)**1.2); moon.intensity=2.6; key.position.set(-15,23,22); key.target.position.set(0,-H*.5,0); key.angle=Math.min(.75,.30+H*.035); U.uTint.value.setRGB(1,1,1);
        const slim=smooth(1.0,.55,see.wide), big=smooth(2,5,s.T); see.turn=-.05+.03*Math.sin(t*.16); see.tilt=mix(.175,.14,big)+.05*slim*(1-big); see.used=0; const air=mix(.62,.16,slim); see.put(-R-air,-H,R*.5); see.put(R+air,-H,R*.5); see.put(0,-H-.55-.35*big,R+.8); see.put(0,s.high,0); see.put(-1.9,1.2,0); see.put(1.9,1.2,0); see.near=.5; void HIGH;
      } else {
        const g=clamp((s.l-OUT)/(9-OUT)); world.fit(g,H,R,t,s.l); hemi.intensity=.95; hemi.color.set('#7f92e6'); hemi.groundColor.set('#8a5a5c'); key.position.set(-60,40,50); key.angle=.4; key.target.position.set(0,-H*.5,0); key.intensity=17000; key.color.set('#ffcf96'); moon.intensity=2.4; U.uTint.value.setRGB(.55,.6,1.1);
        const slim=smooth(1.0,.55,see.wide); see.turn=-.05+.035*Math.sin(t*.12); see.tilt=mix(.07,.15,g); see.used=0; const w=R+mix(6,3,g)*(1-slim)+.4; see.put(-w,-H,R*.4); see.put(w,-H,R*.4); see.put(0,-H-mix(.6,1.4,g),R+3); see.put(0,3.4,0); see.near=.5; }
      const c=key.shadow.camera; void c;
    } };
}
symphony.pieces=[...STEPS,...[2,3].map(i=>slow(function*(){ shape['t'+i]??=tier(i); }))];
