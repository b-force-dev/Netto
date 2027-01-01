/* Een sneeuwuil bewaakt het manuscript in het kantoor van een uitgever. Elke brief met een rood kruis is één uitgever die nee zei.
   Eerst liggen ze netjes op het bureau, dan wordt het een berg met de uil bovenop, dan duinen door het hele kantoor, en ten slotte zegt zelfs de maan nee. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { noise } from './anatomy.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { grit, lens, shadows } from './optics.js';
import { tau } from './kit.js';
import { DESK, FLOOR, LAMP, MOON, WINDOW, drifts, letterArt, manuscript, office, officePieces, outside, sheet } from './nightoffice.js';
import { owlPieces, snowyOwl } from './snowyowl.js';

const mix=(a,b,k)=>a+(b-a)*k, NEAR=60, HEAP=640, DUNE=3400, OZ=-14, BOOK=19.4, FULL=Math.log10(HEAP);
// De brieven vallen vanaf de eerste willekeurig rond de uil: er is nergens een nette opstelling die 'vol' is, want dat zou het antwoord verklappen.
const SPOT=Array.from({ length:HEAP },(_,i)=>{ if (!i) return [0,46,.12]; const front=i<70, a=front?((i*.6180339887+.31)%1*2-1)*1.75:i*2.39996+rnd(i)*.5, d=front?42+32*((i*.7548776662+.2)%1):60*Math.sqrt(.05+.95*((i*.7548776662+.3)%1)); return [a,d,(rnd(i*7+2)-.5)*(front?1.7:6)]; }).map(([a,d,yaw])=>[Math.sin(a)*d*1.10,OZ+Math.cos(a)*d*.94+3,yaw,d]);
const STACK=SPOT.slice(0,NEAR).map(([x,z],i)=>.35+.42*SPOT.slice(0,i).filter(([X,Z])=>Math.hypot(X-x,Z-z)<25).length);
const heapOf=n=>{ const m=Math.max(0,n-1); return { m,H:50*m/(m+170),R:60 }; };
// Het duin: eerst alleen losse brieven op de vloer, dan stijgt het papier tot boven het bureau.
const level=l=>FLOOR+(l<5.4?80*smooth(3.4,5.4,l):80+74*smooth(5.4,9,l)), SIDE=-40, hump=(x,z)=>Math.exp(-(((x-SIDE)/95)**2+((z-OZ)/85)**2));
const wavy=(x,z)=>30*(noise(x*.011+3,2,z*.011)-.5)+10*(noise(x*.034,5,z*.034)-.5);
const dune=(x,z,l)=>{ const F=level(l), k=smooth(3.4,5.4,l); return F+k*(wavy(x,z)*(1+.4*smooth(6,9,l))+12*smooth(120,330,Math.abs(x)))+44*smooth(4.9,6.4,l)*hump(x,z); };

const once=f=>{ let v; return ()=>v??=f(); }, letters=once(letterArt), bundle=once(manuscript), litter=once(()=>drifts(letters()));
export function rejections(root,kit,item) {
  const scene=root.parent, U={ uGrit:{ value:grit() },uTime:{ value:0 },uStamp:{ value:0 },uFlake:{ value:1 } }; scene.fog=null; scene.background=new THREE.Color('#141736');
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); hemi.color.set('#9aa8ee'); hemi.groundColor.set('#4a3a66'); hemi.intensity=1.15;
  sun.color.set('#a9bfff'); sun.intensity=3.4; sun.castShadow=true; sun.shadow.mapSize.set(1536,1536); sun.shadow.bias=-.0008; sun.shadow.normalBias=.35; sun.shadow.radius=4; sun.shadow.camera.near=40; sun.shadow.camera.far=900; scene.add(sun.target);
  rim.color.set('#ffd0a0'); rim.intensity=1.5; rim.position.set(-7,2.6,7);
  const warm=new THREE.PointLight('#ffb866',150,0,1); warm.position.set(LAMP.x+16,LAMP.y+8,LAMP.z+24); root.add(warm);
  const shapes={ art:letters(),fine:sheet(true),plain:sheet(false),book:bundle(),litter:litter() };
  const sky=outside(root,U), room=office(root), perch=kit.group(root,0,0,OZ), book=new THREE.Mesh(shapes.book,matte({ roughness:.8 })); book.rotation.y=.10; book.castShadow=book.receiveShadow=true; perch.add(book); shadows(book.material);
  const nest=kit.group(perch,0,BOOK,.5), owl=snowyOwl(nest,{}); nest.scale.setScalar(21);
  // Op het startscherm vormen vier borstveertjes een rekenteken.
  if (item.signs) for (const [m,x,y,z,s] of [['+',-.30,1.62,.70,.17],['×',.29,1.46,.76,.17],['−',-.27,1.12,.79,.16],['÷',.25,.98,.80,.16]]) { const g=kit.sign(owl.body,'#5d4c46',m,x,y,z,s,.03); g.rotation.set(-.08,x*1.15,0); }

  /* ---------- brieven ---------- */
  const paperMat=new THREE.MeshStandardMaterial({ map:shapes.art,roughness:.88,side:THREE.DoubleSide }); paperMat.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n#ifdef USE_INSTANCING\nfloat kind=mod(floor(abs(instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.9)),4.); vMapUv=vMapUv*.496+.002+vec2(mod(kind,2.),floor(kind*.5))*.5;\n#endif'); };
  const close=kit.batch(root,shapes.fine,paperMat,NEAR), many=kit.batch(root,shapes.plain,paperMat,HEAP), sand=kit.batch(root,shapes.plain,paperMat,DUNE), rain=kit.batch(root,shapes.plain,paperMat,150); for (const b of [close,many,sand]) b.mesh.castShadow=b.mesh.receiveShadow=true;
  const TONE=['#ffffff','#fff6e8','#f6efe2'], Y=V(0,1,0), Q=new THREE.Quaternion(), T=new THREE.Quaternion(), N=V(), A=V();
  let drawn='', piled='';
  function lay(count,want) { // precies zoveel brieven; de laatste dwarrelt nog
    const key=count.toFixed(3)+want; if (key===drawn) return; drawn=key; const { m,H,R }=heapOf(want), few=want<=NEAR, total=Math.ceil(count-1e-6);
    const pose=(o,i)=>{ const q=clamp((count-i)*.4+(count===want?1:.06)), air=(1-q)**2, r=rnd(i*7+2)-.5; const [x,z,yaw,d]=SPOT[i], v=(i+1)/Math.max(1,m), dome=Math.max(0,1-(d/(R+16))**2)**.8, y=(STACK[i]??1.2)+H*dome*Math.min(1,v)**.8+.4*rnd(i), lean=H*.011*d/R;
      o.position.set(x+air*r*50,y+air*84,z); A.set(z-OZ,0,-x); if (A.lengthSq()<1) A.set(1,0,0); T.setFromAxisAngle(A.normalize(),lean*.7+(rnd(i+8)-.5)*.22*Math.min(1,H/20)+air*2.2*r); o.quaternion.setFromAxisAngle(Y,yaw).premultiply(T); return TONE[i%3]; };
    close.update(few?total:0,pose); many.update(few?0:total,pose);
  }
  // Onder de losse brieven van het duin ligt een vel vol getekende brieven.
  const NX=64, NZ=56, X0=-420, X1=420, Z0=WINDOW+6, Z1=760, ground=new THREE.PlaneGeometry(1,1,NX,NZ), G=ground.attributes.position, GU=ground.attributes.uv; for (let j=0; j<=NZ; j++) for (let i=0; i<=NX; i++) { const q=j*(NX+1)+i, x=mix(X0,X1,i/NX), z=mix(Z0,Z1,(j/NZ)**1.3); G.setXYZ(q,x,0,z); GU.setXY(q,x*.0052,-z*.0052); }
  const bed=new THREE.Mesh(ground,new THREE.MeshStandardMaterial({ map:shapes.litter,roughness:.9 })); bed.receiveShadow=bed.castShadow=true; bed.frustumCulled=false; bed.visible=false; root.add(bed);
  const onDesk=(x,z,pad=0)=>Math.abs(x)<DESK[0]+pad&&z>DESK[1]-pad&&z<DESK[2]+pad;
  function blow(l) {
    const key=l<=FULL+.02?'':l.toFixed(3); if (key===piled) return; piled=key; bed.visible=!!key&&l>3.4; if (!key) { sand.update(0,()=>0); return; }
    if (bed.visible) { for (let i=0; i<G.count; i++) G.setY(i,dune(G.getX(i),G.getZ(i),l)-1.8); G.needsUpdate=true; ground.computeVertexNormals(); }
    const loose=Math.floor(620*smooth(FULL,3.6,l)+(DUNE-620)*smooth(3.4,4.6,l)); let e=3;
    sand.update(loose,(o,i)=>{ const inner=i<1500, u=(i*.7548776662+.13)%1, v=(i*.5698402910+.37)%1, z=mix(Z0+8,inner?250:500,inner?v**.8:v), x=(u*2-1)*(inner?230:410); let y=dune(x,z,l), up=l>3.4?1:0; const low=FLOOR+.7+2.4*rnd(i)*smooth(3,3.6,l); if (y<low) y=low;
      if (onDesk(x,z,12)&&y<3) { o.scale.setScalar(.001); o.position.set(x,FLOOR-9,z); return TONE[0]; }
      N.set(dune(x-e,z,l)-dune(x+e,z,l),2*e/Math.max(.05,up),dune(x,z-e,l)-dune(x,z+e,l)).normalize(); N.x+=(rnd(i+5)-.5)*.34*up; N.z+=(rnd(i+9)-.5)*.34*up; N.normalize(); o.position.set(x,y+.7*rnd(i+3),z); o.quaternion.setFromUnitVectors(Y,N).multiply(Q.setFromAxisAngle(Y,rnd(i*3)*tau)); return TONE[i%3]; });
  }

  const view=lens(scene,item,{ near:6,far:2600,room:.95 });
  let n=0, first=true, aim=0; const s={ c:0,l:0,on:0,y:0 };
  return { width:6,height:7,dir:[.1,.2,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      U.uTime.value=t; hemi.intensity=1.15+.45*smooth(4,7,s.l); const go=(key,to,speed,near=.002)=>{ s[key]+=(to-s[key])*glide(dt,speed); if (Math.abs(to-s[key])<near) s[key]=to; }, lg=Math.log10(Math.max(1,n));
      go('l',lg,3.6); go('on',n?1:0,5); aim=Math.min(n,HEAP); s.c=Math.min(s.c,aim); go('c',aim,5,.03); const l=s.l, on=s.on; lay(s.c,aim); blow(l);
      const { H }=heapOf(aim); perch.position.x=SIDE*smooth(4.7,6.6,l); sky.moon.position.y=150-42*on*(1-smooth(5,7,l)); sky.moon.position.x=170-60*smooth(5,7.5,l); const drift=l>4.6?dune(perch.position.x,OZ,l):-99; go('y',Math.max(H?H+1:0,drift),6,.05); perch.position.y=s.y; const deep=smooth(0,30,level(l)); room.desk.visible=level(l)<46; many.mesh.visible=level(l)<20;
      room.glow.visible=level(l)<18; warm.position.y=LAMP.y+8+Math.max(0,s.y-6)*.9; warm.intensity=150*(1+.25*deep); U.uStamp.value=smooth(7.6,8.8,l); U.uFlake.value=1-.65*smooth(5,7,l);
      const storm=Math.round(150*smooth(4.6,8,l)); rain.mesh.visible=storm>0; if (storm) rain.update(storm,(o,i)=>{ const v=14+14*rnd(i*3), h=330, y=h-((rnd(i*7)*h*2+t*v)%h)+drift-20, a=t*(.5+.6*rnd(i))+i, d=i%3, far=i>=70; o.position.set((rnd(i*5)-.5)*440+16*Math.sin(a),y,d?mix(-38,-18,rnd(i*9)):mix(60,230,rnd(i*9))); if (far) { o.position.x*=1.5; if (Math.abs(o.position.x-65)<75) o.position.x+=o.position.x<65?-150:150; o.position.z=mix(-110,-330,rnd(i*9)); o.scale.setScalar(1.25); } else if (Math.abs(o.position.x)<100) o.position.x+=o.position.x<0?-100:100; o.rotation.set(.9*Math.sin(a*1.3),a,.9*Math.cos(a)); return TONE[i%3]; });

      // De uil: kijkt je aan, leest de eerste brief, en kijkt steeds strenger. Bij een duin kijkt hij verbaasd rond.
      const look=Math.sin(t*.42), read=on*smooth(1.9,0,l), cross=on*smooth(0,2.4,l)*(1-smooth(4.6,6,l)), stun=on*smooth(4.8,6.4,l), blink=dt?Math.max(0,1-Math.abs((t%5.2)-2.6)*8):0;
      owl.pose({ turn:mix(.16+.62*look*Math.abs(look),.05+.10*look,Math.max(read,cross)),nod:.05+.40*read+.13*cross-.05*stun+.03*Math.sin(t*.7),roll:.07*Math.sin(t*.37)+.10*read+.09*stun,shut:Math.max(.30+.10*read+.20*cross-.24*stun,blink),breath:Math.sin(t*1.6) }); perch.rotation.z=s.y>2?.010*Math.sin(t*.9):0;

      // Kader: de uil met de maan, dan het bureau, dan het kantoor.
      const far=smooth(2.9,5.4,l), slim=smooth(1.05,.70,view.wide), thin=smooth(.62,.40,view.wide), px=perch.position.x*far, top=s.y+BOOK+60, few=on; view.turn=mix(-.17,-.09,on)+.02*Math.sin(t*.15); view.tilt=mix(mix(.08,.24,few),mix(.24,.14,smooth(5,7,l)),far); view.used=0;
      const w=mix(mix(30,mix(44,mix(82,40,thin),smooth(0,2.2,l)),on),mix(mix(138,88,slim),46,thin),far), f=mix(mix(OZ+24,mix(44,DESK[2]-2,smooth(0,2,l)),on),120,far), low=mix(mix(6,0,on),s.y-mix(64,40,smooth(5,7,l)),far); for (const q of [-1,1]) { view.put(px*(slim*.5+thin*.5)+q*w,low,f); view.put(px*(slim*.5+thin*.5)+q*mix(26,w*.72,far),top-22,OZ); } view.put(px,top+mix(5,9,far),OZ); view.put(0,low-mix(3,1,on),f);
      const reach=mix(130,260,far); if (sun.shadow.camera.right!==reach) { Object.assign(sun.shadow.camera,{ left:-reach,right:reach,top:reach,bottom:-reach }); sun.shadow.camera.updateProjectionMatrix(); } sun.target.position.set(0,20+.5*Math.max(0,s.y),10); sun.position.copy(sun.target.position).addScaledVector(MOON,420);
    } };
}
// In kleine stappen klaar te zetten terwijl de speler nog typt.
rejections.pieces=[...owlPieces,...officePieces,letters,bundle,litter];
