/* Zoveel jumbojets als je gokt. Eentje met een strik in de lege fabriekshal, dan rijen tot buiten de deuren, een vliegveld vol, een woestijn vol tot de horizon in laag, warm licht.
   Bij een gekke gok vliegen ze als een ring om de aarde. Tot MOST staat er voor elk getal precies één toestel. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { air, planet, shared } from './earthview.js';
import { FIN, SIZE, cards, jumbo, photograph, ribbon } from './jumbojet.js';
import { DEEP, DOOR, HALF, TALL, dress, hall, skylight } from './hangar.js';

const mix=(a,b,k)=>a+(b-a)*k, YAW=.60, DX=66, DZ=72, GAP=56, FRONT=292, ROLL=3*(5*DZ+GAP), MOST=26000, NEAR=12, MID=64, R=6371000, SUN=V(-.62,.52,-.34).normalize(), EVE=V(-.86,.30,-.22).normalize(), LONG=2.1, LANES=16, RISE=[4.62,4.98], CLIMB=u=>(Math.exp(7.2*u)-1)/(Math.exp(7.2)-1);
// Op het veld staat de zon laag en is de verte van goud (uGold).
const AIR=air(SUN,{ low:[176,208,242],warm:[246,232,216],mid:[112,170,226],top:[40,96,178] }).replace(/const vec3 SUN=[^;]+;/,'uniform vec3 SUN; uniform float uGold;').replace(/vec3 haze\(vec3 d\)\{ return ([^;]+); \}/,'vec3 haze(vec3 d){ return mix($1,mix(hex(226.,178.,172.),hex(255.,196.,118.),toward(d)),uGold); }');
const DYES=['#f0a02c','#d8433a','#1f9c95','#2f5fb8','#f3c93c','#7a4fb0','#3f9a4e','#e8703a','#e87fa0'];
// Beton met voegen en gele lijnen, en daaromheen de vlakke woestijn.
const SOIL=`uniform vec2 uPave; vec3 soil(vec2 p,float px){ vec4 a=texture2D(grain,p/5200.), b=texture2D(grain,p/610.+.3), c=texture2D(grain,p/47.); vec3 sand=mix(hex(188.,166.,136.),hex(214.,196.,164.),a.r*.6+b.g*.4); sand=mix(sand,hex(158.,144.,116.),smoothstep(.52,.70,b.r)*.6); sand*=.93+.14*mix(.5,c.r,smoothstep(60.,6.,px));
  vec3 slab=mix(mix(hex(168.,178.,188.),hex(192.,198.,204.),b.r),mix(hex(146.,130.,122.),hex(178.,158.,142.),b.r*.6+a.g*.4),uGold)*(.95+.10*mix(.5,c.g,smoothstep(30.,3.,px))); vec2 e=abs(fract(p/12.)-.5)*12.; slab*=1.-.20*smoothstep(.06+px,.02,min(6.-e.x,6.-e.y))*smoothstep(2.4,.2,px);  sand=mix(sand,sand*vec3(1.16,.88,.62),uGold);
  vec2 g=vec2(abs(fract(p.x/${DX.toFixed(1)}+.5)-.5)*${DX.toFixed(1)},abs(fract((p.y-${(FRONT-DZ*4).toFixed(1)})/${DZ.toFixed(1)}+.5)-.5)*${DZ.toFixed(1)}); float line=max(smoothstep(.30+px,.18,g.x),smoothstep(.30+px,.18,abs(g.y-36.))*.8); slab=mix(slab,hex(232.,178.,66.),line*.8*min(1.,.5/max(px,.1)));
  // Banen tussen de blokken: donkerder asfalt met een gele taxilijn die ook van ver te zien blijft.
  vec2 k=vec2(5.*DXF+GAPF,5.*DZF+GAPF), o=abs(fract(p/k+vec2(0.,ZOFF))-.5)*k; float lane=max(smoothstep(GAPF*.5+2.+px*.5,GAPF*.5-2.-px*.5,o.x),smoothstep(GAPF*.5+2.+px*.5,GAPF*.5-2.-px*.5,o.y)), thick=max(.45,px*.42), yellow=max(smoothstep(thick+px*.4,thick-px*.4,o.x),smoothstep(thick+px*.4,thick-px*.4,o.y)*.8);
  slab=mix(slab,slab*vec3(.74,.73,.78),lane*uGold); slab=mix(slab,hex(250.,186.,52.),yellow*uGold*.85*smoothstep(26.,9.,px));
  float edge=max(abs(p.x)-uPave.x,max(-p.y-uPave.y,p.y-5200.))+(b.g-.5)*420.+(a.g-.5)*700.; return mix(slab,sand,smoothstep(-160.,160.,edge+(c.r-.5)*90.)); }`.replaceAll('DXF',DX.toFixed(1)).replaceAll('DZF',DZ.toFixed(1)).replaceAll('GAPF',GAP.toFixed(1)).replaceAll('ZOFF',(.5-((FRONT-4.5*DZ-GAP/2)/(5*DZ+GAP)%1)).toFixed(5));

// Plekken op volgorde: eerst drie rijen door de hal naar buiten, dan vijf naast elkaar. Daarna groeit het veld in blokken van vijf bij vijf met een brede baan ertussen:
// van voor naar achter, en af en toe komt er links en rechts tegelijk een strook bij die ook van voren af vol loopt.
const col=c=>c*DX+Math.round(c/5)*GAP, row=r=>-r*DZ-Math.floor(r/5)*GAP, PZ=DZ+GAP/5, DEEPER=[0,15,170,260,330,400,999];
const HOLD=10, ENTER=c=>{ c=Math.abs(c); const b=Math.round(c/5); return b?DEEPER[b]-.5:c===2?HOLD-.5:0; };
// Vanaf hoeveel toestellen er weer een strook bij komt: [aantal, halve breedte in kolommen].
const BROAD=[[HOLD*3,2],...DEEPER.slice(1,6).map((d,i)=>[(i*10+5)*d,(i+1)*5+2])];
// Hoe diep het veld is bij n toestellen, en hoe breed in meters, allebei vloeiend.
const depth=n=>{ if (n<=HOLD*5) return Math.min(n/3,HOLD); for (let b=0; b<6; b++) { const k=b*10+5; if (n<=k*DEEPER[b+1]) return Math.max(DEEPER[b],n/k); } return 480; };
const half=n=>{ const l=Math.log10(Math.max(1,n)); let w=DX; for (const [at,c] of BROAD) w=mix(w,col(c),smooth(Math.log10(at)-.012,Math.log10(at),l)); return w; };
let slots; function plan() { if (slots) return slots; const all=[], at=new Float32Array(MOST*2); for (let r=0; r<480; r++) for (let c=-27; c<=27; c++) all.push([Math.max(r,ENTER(c))*1e4+r*10+Math.abs(c)*.02+(c>0?.01:0),c,r]); all.sort((a,b)=>a[0]-b[0]); for (let i=0; i<MOST; i++) { at[i*2]=col(all[i][1]); at[i*2+1]=FRONT+row(all[i][2]); } const near=[]; all.forEach(([,c,r],i)=>{ if (r<21&&Math.abs(c)<3) near.push({ i,c:Math.abs(c),r,x:col(c),z:FRONT+row(r) }); }); near.sort((a,b)=>a.r-b.r||a.c-b.c||a.x-b.x); const dye=new Float32Array(MOST*3), c=new THREE.Color(); for (let i=0; i<MOST; i++) c.set(DYES[i?Math.floor(rnd(i*7+3)*DYES.length):0]).toArray(dye,i*3); return slots={ at,near,dye }; }
// Tot NET toestellen staan er vooraan echte; daarboven zijn het allemaal kaartjes, dan is het hele veld even licht.
const NET=75;
const WARM=new THREE.Color('#ffd0a0'); let shapes;
export function jumbos(root,kit,item) {
  const { group,mesh,sign }=kit, scene=root.parent; shapes??={ near:jumbo(true),mid:jumbo(false),hall:hall(),sky:skylight(),ribbon:ribbon() }; const P=plan();
  const u={ ...shared(),uPave:{ value:new THREE.Vector2(1400,3300) },SUN:{ value:SUN.clone() },uGold:{ value:0 } }; planet(root,u,{ glsl:AIR,soil:SOIL,at:[34,-112] }); mood(root,{ skyColor:'#c9dff8',groundColor:'#8f97a2',keyColor:'#ffe6c2',rimColor:'#bfd8ff',rim:1.0 });
  const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.position.copy(SUN); back.position.set(5,3,6); scene.fog=new THREE.FogExp2('#b3cdea',.0005);
  const own={ ...u,uDoor:{ value:0 } }, paints=dress(own,AIR), plant=group(root); mesh(plant,shapes.hall,paints.steel); mesh(plant,shapes.sky,paints.glass); const floor=mesh(plant,new THREE.PlaneGeometry(HALF*2,DEEP).rotateX(-Math.PI/2).translate(0,0,DEEP/2),paints.floor); floor.renderOrder=-1; for (const m of plant.children) m.frustumCulled=false;

  /* ---------- vloot ---------- */
  // De staart krijgt per toestel een eigen kleur: alles wat in de vorm amber is, wordt omgeverfd.
  const DYE='vec3 dyed(vec3 c,vec3 to){ float k=smoothstep(.84,.94,(c.r-c.b)/max(c.r,.01)); return mix(c,to*clamp(c.r/.80,.25,1.5),k); }';
  const paint=matte(); paint.fog=false; { const old=paint.onBeforeCompile; paint.onBeforeCompile=(s,r)=>{ old?.call(paint,s,r); s.vertexShader='attribute vec3 dye; varying vec3 vDye;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vDye=dye;'); s.fragmentShader='varying vec3 vDye;\n'+DYE+'\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=dyed(diffuseColor.rgb,vDye);'); }; }
  const fleet=[[shapes.near,NEAR],[shapes.mid,MID]].map(([f,n])=>{ const g=f.clone(); g.setAttribute('dye',new THREE.InstancedBufferAttribute(new Float32Array(n*3),3)); const m=new THREE.InstancedMesh(g,paint,n); m.frustumCulled=false; root.add(m); return m; });
  const num=new THREE.InstancedBufferAttribute(Float32Array.from({ length:MOST },(_,i)=>i),1), at=new THREE.InstancedBufferAttribute(P.at,2), dye=new THREE.InstancedBufferAttribute(P.dye,3), roll={ value:0 }, box={ value:new THREE.Vector2() }, big={ value:1 };
  const place=`attribute vec2 at; attribute vec3 dye; varying vec3 vDye; attribute float num; uniform float now, soft, uRoll, uIn; uniform vec2 uBox; uniform float uBig; void place(out vec3 p,out vec3 nose,out vec3 up,out float size){ vDye=dye; float k=clamp((now-num)/soft,0.,1.); float inside=step(abs(at.x),uBox.x)*step(uBox.y,at.y); size=k*(2.-k)*mix(1.-inside,inside,uIn); p=vec3(at.x,0.,at.y-uRoll); if (uBig>1.) p.z=(at.y-292.)*uBig+292.-uRoll+(uBig-1.)*6800.; p.x*=uBig; size*=uBig; p.y-=dot(p.xz,p.xz)/12742000.; nose=vec3(${Math.sin(YAW).toFixed(4)},0.,${Math.cos(YAW).toFixed(4)}); up=vec3(0.,1.,0.); }`;
  const haze=`${AIR} varying vec3 vDye; ${DYE} vec3 hazed(vec3 c,vec3 v){ c=dyed(c,vDye); c=max(vec3(0.),mix(vec3(dot(c,vec3(.3,.6,.1))),c,1.+.4*uGold))*(1.+.12*uGold); return misty(c,v*mix(1.,.45,uGold),max(cameraPosition.y,0.)); } vec3 shadow(){ return mix(hex(54.,66.,88.),hex(58.,46.,72.),uGold); }`;
  const many=cards(root,{ count:MOST,attributes:{ at,num,dye },uniforms:{ ...u,uRoll:roll,uBox:box,uBig:big,uIn:{ value:0 } },place,haze,layers:[0,1,2] }), dark=cards(root,{ count:420,attributes:{ at,num,dye },uniforms:{ ...u,uRoll:roll,uBox:box,uBig:big,uIn:{ value:1 } },place,haze,layers:[2] }); many.mesh.renderOrder=1; dark.mesh.renderOrder=0;
  const gift=group(root), bow=mesh(gift,shapes.ribbon,matte({ side:2 }));
  if (item.signs) { for (const s of [1,-1]) { const q=sign(gift,'#b8620e','+',s*.36,FIN[0],FIN[1],4.4,.3); q.rotation.y=s*Math.PI/2; } for (const [t,x,z] of [['=',4,54]]) { const p=group(gift); p.rotation.y=-YAW; const e=sign(p,'#7f8fa3',t,x,.12,z,13,.1); e.rotation.x=-Math.PI/2; } }

  /* ---------- ring om de aarde ---------- */
  const lane=[], turn=[]; for (let i=0; i<LANES; i++) { const n=Math.floor(tau*(1.34+.058*i)/.046); for (let k=0; k<n; k++) { lane.push(i,.35*(rnd(i*31+k)-.5)); turn.push((k+.4*rnd(k*3+i))/n*tau+i*.7,0); } }
  const N1=V(-.30,.94,.12).normalize(), E1=V(1,0,0).addScaledVector(N1,-N1.x).normalize(), E2=V().crossVectors(N1,E1), F=v=>`vec3(${v.toArray().map(q=>q.toFixed(5))})`, total=lane.length/2;
  const ring=cards(root,{ count:total,attributes:{ lane:new THREE.InstancedBufferAttribute(new Float32Array(lane),2),angle:new THREE.InstancedBufferAttribute(new Float32Array(turn),2),num:new THREE.InstancedBufferAttribute(Float32Array.from({ length:total },(_,i)=>i),1) },uniforms:{ ...u },layers:[0,1],
    place:`attribute vec2 lane, angle; attribute float num; uniform float now, soft, time; varying float lit; void place(out vec3 p,out vec3 nose,out vec3 up,out float size){ float r=1.34+.058*lane.x+.02*lane.y, a=angle.x+time*.022/r; vec3 e=${F(E1)}*cos(a)+${F(E2)}*sin(a); up=${F(N1)}; nose=${F(E2)}*cos(a)-${F(E1)}*sin(a); p=(e*r+up*.012*lane.y)*${R.toFixed(1)}; float s=dot(p,${F(SUN)}); lit=s<0.?smoothstep(.96,1.04,length(p-${F(SUN)}*s)/${R.toFixed(1)}):1.; p.y-=${R.toFixed(1)}; size=clamp((now-num)/soft,0.,1.)*${(R*.040/SIZE).toFixed(1)}; }`,
    haze:`${AIR} varying float lit; vec3 hazed(vec3 c,vec3 v){ return c*mix(vec3(.10,.13,.22),vec3(1.12),lit); } vec3 shadow(){ return vec3(0.); }` });
  const globe=mesh(root,new THREE.SphereGeometry(R*.996,64,40),new THREE.MeshBasicMaterial({ colorWrite:false }),0,-R,0); globe.renderOrder=-5; globe.frustumCulled=false;

  /* ---------- camera ---------- : alles volgt uit de logaritme van de gok, dus de reis is altijd vloeiend. */
  let photo=false; const view=lens(scene,item,{ near:.5,far:5000,room:.96,after:(c,r)=>{ if (photo) return; photo=true; const t=photograph(r,shapes.near,{ heading:YAW,sun:SUN,look:{ sky:'#cbdff8',ground:'#9aa0a8',fill:1.75,key:'#ffe6c2',power:3.1 } }); ring.u.sheet.value=t; day=t; dusk=photograph(r,shapes.near,{ heading:YAW,sun:EVE,reach:LONG,look:{ sky:'#c6d2f0',ground:'#c79a72',fill:1.35,key:'#ffd2a2',power:4.2 } }); pick(); } });
  let day=null, dusk=null, gold=0; const pick=()=>{ for (const m of [many,dark]) { m.u.sheet.value=gold>.5?dusk:day; m.u.reach.value=gold>.5?LONG:1.44; } };
  const pts=Array.from({ length:12 },()=>V()), goal=pts.map(()=>V()), o=new THREE.Object3D(), s={ l:0,on:0,turn:0,tilt:0 }; let n=0, first=true;
  const flyOut=l=>smooth(1.50,1.80,l);
  function aim(l,tall,on) {
    const off=ROLL*flyOut(l), N=Math.max(1,10**Math.min(l,Math.log10(MOST))), rr=Math.max(0,depth(N)-.66),  zf=FRONT-off, zb=zf-rr*PZ, wide=(N<1.5?0:Math.min(1,(N-1)/2)), xq=half(N)*wide+(item.signs?27:34), xb=xq*mix(1,1.13,smooth(1.62,1.9,l)), solo=smooth(.42,0,l), crowd=smooth(1.8,3,l);
    // In de hal blijft de camera onder de spanten; pas buiten de deur gaat hij omhoog.
    const d=xb/(.312*Math.max(.3,view.wide||1)), free=wide>0?Math.max(smooth(-50,-330,zf+26+d),smooth(.9,1,flyOut(l))):0;
    const G=[[-xb,0,zf+26],[xb,0,zf+26],[-xb,0,zb],[xb,0,zb],[0,mix(24,mix(20,60,crowd)+.03*(zf-zb),wide),zb-10],[0,-1-3*solo,zf+44],[-20,20,zf-20],[20,20,zf-20],[0,xb*mix(.34*(1-tall),mix(.86+.9*smooth(.95,.5,view.wide||1),tall*1.1/(view.wide||1),smooth(1.6,2,l)),free)*wide,zf],[0,0,zf],[0,0,zf],[0,0,zf]];
    const E=[[-124*mix(1,.62,tall),0,110],[124*mix(1,.62,tall),0,110],[0,TALL+9,mix(170,90,tall)],[0,-3,mix(210,170,tall)],[-60,DOOR,0],[60,DOOR,0]]; while (E.length<12) E.push([0,10,0]);
    let t=[mix(.10,-.02,wide),mix(mix(.030,mix(.085,.055,tall),smooth(.3,1.1,l)),mix(.17,mix(.33,.42,tall)+.08*smooth(.70,.45,view.wide||1),smooth(1.55,3.15,l)),smooth(1.62,2.3,l))];
    if (wide>0) t[1]=mix(Math.min(t[1],Math.atan(17/d)),t[1],free);
    G.forEach((p,i)=>goal[i].set(...E[i]).lerp(V(...p),on)); t=[mix(.09,t[0],on),mix(-.030,t[1],on)];
    // Omhoog, tot de hele aarde met haar ring in beeld is.
    const up=smooth(RISE[0],RISE[1],l); if (up>0) { const q=CLIMB(up), w=1.42+.058*LANES*smooth(4.9,6.4,l); for (let i=0; i<12; i++) { const a=i/12*tau, p=V(E1.x*Math.cos(a)+E2.x*Math.sin(a),E1.y*Math.cos(a)+E2.y*Math.sin(a),E1.z*Math.cos(a)+E2.z*Math.sin(a)).multiplyScalar(R*w); p.y-=R; p.y*=smooth(0,.35,q); goal[i].lerp(p,q); } t=[mix(t[0],.12,up),mix(t[1],.44,up)]; }
    return t;
  }
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],
    set(v) { n=v||(item.signs?1:0); },
    update(t,dt) {
      if (first) { const glow=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; }
      u.time.value=t; const L=Math.log10(Math.max(1,n)), tall=smooth(1.05,.62,view.wide||1), k=first?1:glide(dt,3.6); s.l+=(L-s.l)*(first?1:glide(dt,3.4)); if (Math.abs(L-s.l)<.0008) s.l=L; s.on+=((n?1:0)-s.on)*k; if (Math.abs((n?1:0)-s.on)<.001) s.on=n?1:0;
      const real=n?s.l===L?n:10**s.l:0, still=s.l===L, out=flyOut(s.l), off=ROLL*out, soft=still?.001:Math.max(1,real*.10), up=smooth(RISE[0],RISE[1],s.l), space=smooth(.86,.98,up);
      u.uPave.value.set(1100+half(Math.min(real,MOST)),2300+depth(Math.min(real,MOST))*PZ); roll.value=off; own.uDoor.value=0; plant.visible=out<.97; const g0=gold; gold=smooth(1.45,1.9,s.l)*(1-smooth(4.66,4.82,s.l)); if ((g0>.5)!==(gold>.5)&&dusk) pick(); u.uGold.value=gold; u.cloudy.value=-.6*gold; /* geen wolken voor de vloot */ u.SUN.value.copy(SUN).lerp(EVE,gold).normalize(); sun.position.copy(u.SUN.value);
      hemi.intensity=mix(mix(2.15,1.6,out),1.25,gold); sun.intensity=mix(mix(1.5,3.6,out),4.6,gold); sun.color.set('#ffe6c2').lerp(WARM,gold); back.intensity=mix(.7,.4,out);
      big.value=Math.max(1,R*1.42*CLIMB(up)/8000);
      const close=real<=NEAR?NEAR:Math.max(4,Math.round(mix(NEAR,4,smooth(1.5,2.6,s.l)))), here=space<1&&real>0; let a=0, b=0; const C=real>HOLD*3?2:1, full=real>NET?0:C>1?13:20; box.value.set(big.value>1?-1:col(C)+DX/2,FRONT+row(full-1)-DZ/2);
      if (here&&big.value<=1) for (const q of P.near) { if (q.c>C||q.r>=full||q.i>=real-1e-6||a+b>=NEAR+MID) continue; const g=clamp((real-q.i)/soft); o.position.set(q.x,0,q.z-off); o.rotation.set(0,YAW,0); o.scale.setScalar(Math.max(.001,g*(2-g))); o.updateMatrix(); if (a<close) fleet[0].setMatrixAt(a++,o.matrix); else fleet[1].setMatrixAt(b++,o.matrix); const m=fleet[a+b>close?1:0], j=(a+b>close?b:a)-1; m.geometry.attributes.dye.setXYZ(j,P.dye[q.i*3],P.dye[q.i*3+1],P.dye[q.i*3+2]); }
      fleet[0].count=a; fleet[1].count=b; fleet.forEach(m=>{ m.instanceMatrix.needsUpdate=true; m.geometry.attributes.dye.needsUpdate=true; m.visible=m.count>0; });
      many.show(here?real:0,soft); many.u.now.value=real; if (real<=HOLD*3) many.mesh.visible=false; dark.show(here&&full?Math.min(real,420):0,soft); dark.u.now.value=real;
      const only=clamp(1.6-real)*(real>0?1:0); gift.visible=here&&(only>.01||!!item.signs&&real<2); gift.position.set(P.at[0],0,P.at[1]-off); gift.rotation.y=YAW; bow.visible=only>.01; bow.scale.setScalar(1); bow.position.y=0;
      ring.show(space>0?total*(.75*clamp((s.l-4.80)/1.2)**1.2+.25*clamp((s.l-6)/3))*space+190*space:0,24); globe.visible=space>0;
      const [turn,tilt]=aim(s.l,tall,s.on); goal.forEach((g,i)=>pts[i].copy(g)); view.turn=turn; view.tilt=tilt; view.used=0; for (const p of pts) view.put(p.x,p.y,p.z); view.near=Math.max(.5,view.dist*.008); view.far=Math.max(6000,view.dist*8+4e4*out); scene.fog.density=mix(.00055,.00012,out); first=false;
    } };
}
