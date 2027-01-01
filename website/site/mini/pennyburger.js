// Wat kostte de eerste Big Mac? Zoveel koperen centen als de gok liggen onder een cheeseburger op de bar van een eethuis in de jaren zestig.
// Eén cent: hij balanceert erop. Daarna drie zuilen, dan een hoop, en wat niet meer op de bar past ligt buiten op de parkeerplaats, tot het eethuis erin verdwijnt.
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { slow } from '../slow.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit, lens } from './optics.js';
import { dark } from './viewpoint.js';
import { TOP, WIDTH, cheeseburger, tasty } from './cheeseburger.js';
import { bulk, copper, heap, lay, legs, mountain, shapes, SLOPE, spot } from './pennies.js';
import { lunchcounter } from './lunchcounter.js';
import { carpark } from './carpark.js';
import { vapour } from './vapour.js';

const MOST=9000, OUT=Math.log10(MOST), mix=(a,b,k)=>a+(b-a)*k, food=slow(cheeseburger);
export function pennyburger(root,kit,item) {
  dark(root); const scene=root.parent, { group,mesh }=kit, num=v=>({ value:v }), U={ uGrit:num(grit()),uTime:num(0),uCool:num(0),uBuzz:num(1),uSize:num(1),uSteam:num(1),uTint:num(new THREE.Color(1,1,1)) };
  scene.background=new THREE.Color('#150a1e'); const hemi=new THREE.HemisphereLight('#a78fd8','#6a3a4c',.75), key=new THREE.SpotLight('#ffd3a0',1,0,.5,.8,2), pink=new THREE.DirectionalLight('#ff3d96',2.6), cyan=new THREE.DirectionalLight('#3ec8ff',2.3), fill=new THREE.DirectionalLight('#ffe2c8',.75); scene.add(hemi,key,key.target,pink,cyan,fill,fill.target);
  key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0005; key.shadow.normalBias=.04; key.shadow.radius=5;
  const skin=tasty(U), hall=lunchcounter(U), stand=group(root), dish=group(stand), burger=mesh(dish,food(),skin); burger.castShadow=burger.receiveShadow=true; root.add(hall.all); const steam=vapour(U); dish.add(steam);
  const metal=copper(U), store=new THREE.InstancedBufferAttribute(new Float32Array(MOST*16),16), tones=new THREE.InstancedBufferAttribute(new Float32Array(MOST*3),3), piles=shapes().coins.map(g=>{ const m=new THREE.InstancedMesh(g,metal,1); m.instanceMatrix=store; m.instanceColor=tones; m.frustumCulled=false; m.receiveShadow=true; m.count=0; root.add(m); return m; }), hue=new THREE.Color();
  let done=0, form=0, drawn=-1; function pour(n,want) { // precies zoveel centen; de laatste valt nog
    if (n===drawn&&form===want) return; if (form!==want) { form=want; done=0; } drawn=n; const end=Math.ceil(n-1e-6), seat=heap(end).seat; for (let i=Math.max(0,Math.min(done,end)-1); i<end; i++) { lay(i,want,seat,hue); const k=clamp(n-i); if (k<1) spot.position.y+=(1-k)**2*5; spot.updateMatrix(); spot.matrix.toArray(store.array,i*16); tones.setXYZ(i,hue.r,hue.g,hue.b); } done=end; store.needsUpdate=tones.needsUpdate=true;
    const pick=end<=230?0:end<=2200?1:2; piles.forEach((m,i)=>{ m.visible=i===pick&&end>0; m.count=end; m.castShadow=i<2; }); }

  let yard=null; const outside=()=>{ if (!yard) { yard=carpark(U); yard.hill=mountain(U); yard.all.add(yard.hill.all); root.add(yard.all); } return yard; };
  const see=lens(scene,item,{ near:4,far:60000,room:.95 }), A=V(), B=V(), C=V(), UP=V(0,1,0), Q=new THREE.Quaternion(), Z=V(); let n=0, first=true; const s={ l:0,now:0,on:0,sx:0,sz:0,y:0 };
  return { width:12,height:10,dir:[0,.1,1],look:[0,4,0],
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), go=(k,to,speed,e=.002)=>{ s[k]+=(to-s[k])*glide(dt,speed); if (Math.abs(to-s[k])<e) s[k]=to; }; go('l',lg,4.4); go('on',n?1:0,5); const wide=s.l>OUT+.002; U.uTime.value=t; U.uBuzz.value=1-.10*Math.max(0,Math.sin(t*1.7)*Math.sin(t*2.9))**6;
      hall.all.visible=!wide; if (yard||wide) outside().all.visible=wide; const slim=smooth(1.0,.55,see.wide);
      if (!wide) {
        const count=Math.min(n,MOST), want=Math.min(3,Math.max(1,count)); go('now',count,5.5,Math.max(.02,count*.0015)); pour(s.now,want);
        const h=heap(Math.ceil(s.now)), P=legs(s.now,want); let y=0; if (!count&&s.now<=0) y=0; else y=Math.max(h.seat>10.04?h.seat:0,...P.map(p=>p[1]));
        // Drie zuilen dragen hem precies; op één of twee centen balanceert hij.
        Z.set(0,1,0); if (want===3&&s.now>=3) { A.set(...P[0]); B.set(...P[1]).sub(A); C.set(...P[2]).sub(A); Z.crossVectors(B,C).normalize(); if (Z.y<0) Z.negate(); y=h.seat>10.04?h.seat:A.y+(Z.x*A.x+Z.z*A.z)/Z.y; } const lone=count===1||count===2?1:0; go('sx',lone,5); Q.setFromUnitVectors(UP,Z); dish.quaternion.setFromEuler(new THREE.Euler(.035*s.sx*Math.sin(t*1.13),0,.060*(count===2?0:1)*s.sx*Math.sin(t*.9+.4))).premultiply(Q); dish.rotation.order='XYZ'; go('y',y,7,.004); dish.position.set(0,s.y+.02,0); dish.scale.setScalar(1); burger.rotation.y=.35+.14*Math.sin(t*.21);
        const r=n>198?h.s:0, away=Math.max(0,r-9); hall.left.position.set(-19-away*1.15,0,-15); hall.right.position.set(18.5+away*1.15,0,-14);
        hemi.intensity=.75; hemi.color.set('#a78fd8'); key.color.set('#ffd3a0'); key.position.set(-26,58+s.y,40); key.target.position.set(0,s.y*.6+2,0); key.intensity=17500*(1+away*.03); key.angle=Math.min(.7,.30+away*.02); key.shadow.camera.near=20; key.shadow.camera.far=160; pink.position.set(-40,14,-26); cyan.position.set(40,17,-22); fill.position.set(14,16,50); pink.intensity=2.6*U.uBuzz.value; cyan.intensity=2.3; fill.intensity=.75;
        see.tilt=mix(.075,.13,smooth(8,20,r))+.03*slim*0; see.turn=.035*Math.sin(t*.15); see.used=0; const w=Math.max(WIDTH+1.6+1.5*(1-slim),r*.98), top=s.y+TOP+.9; see.put(-w,0,2); see.put(w,0,2); see.put(-w*.7,-.6,Math.max(5,r*.8)); see.put(w*.7,-.6,Math.max(5,r*.8)); see.put(0,top,0); see.put(0,-1.2,4); see.near=4; see.far=2500;
      } else {
        piles.forEach(m=>{ m.visible=false; }); drawn=-1; s.now=MOST; const v=10**s.l, R=bulk(v), H=R*SLOPE, big=(R/bulk(MOST))**1.13; yard.hill.all.scale.setScalar(R); U.uSize.value=mix(1,6,smooth(4.5,9,s.l))/R; yard.fit(R); s.y=H; dish.quaternion.identity(); dish.position.set(0,H*.93,0); dish.scale.setScalar(big); burger.rotation.y=.35+.10*Math.sin(t*.21);
        const far=smooth(5.5,9,s.l), top=H*.93+TOP*big; key.position.set(-R*2.2,R*3.4+40,R*2.6); key.target.position.set(0,H*.5,0); const D=key.position.distanceTo(key.target.position); key.intensity=4.2*D*D; key.angle=.62; key.shadow.camera.near=D*.3; key.shadow.camera.far=D*2.2; pink.position.set(-40,14,-26); cyan.position.set(40,17,-22); hemi.intensity=.95; pink.intensity=2.2*U.uBuzz.value; cyan.intensity=1.8; fill.position.set(14,16,50); fill.intensity=.6;
        see.tilt=mix(.05,.10,far); see.turn=.50*far+.03*Math.sin(t*.12); see.used=0; const w=R*mix(1.12,1.16,far)*(1+.25*(1-slim)); see.put(-w,0,R*.3); see.put(w,0,R*.3); see.put(0,-H*.10,R*1.15); see.put(0,top*1.10,0); see.near=Math.max(4,R*.3); see.far=Math.max(9000,R*60);
      }
      if (!wide) U.uSize.value=1; U.uSteam.value=wide?.62:1;
    } };
}
pennyburger.pieces=[food,shapes];
