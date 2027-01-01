/* Wat kreeg de studente voor haar ontwerp? De schoen staat op de tekentafel, met precies zoveel zilveren dollars als de gok.
   Eén dollar: de schoen wiebelt op één munt. Een handvol ligt los voor de neus, daarna staat hij op vier torens die snel de hoogte in gaan. Boven de tweehonderd komen er bundels biljetten onder (honderd dollar per bundel), dan een trap van geld die de tafel en de kamer opslokt, en de schoen wordt goud. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { blot } from '../studio.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { grit, lens, shadows } from './optics.js';
import { AIM, DESK, FLOOR, GLEAM, HEAD, HIGH, NOTE, bundle, coin, silver, studio } from './drawingtable.js';
import { runner } from './runner.js';

const mix=(a,b,k)=>a+(b-a)*k, COINS=200, EXACT=5, [NW,NH,ND]=NOTE, GX=16.1, GZ=6.95, MOST=9000;
// Vier torens onder de zool; de voorste steken een stukje uit, zodat je de munten ziet en de schoen er toch echt op rust. LOOSE: waar de eerste munten los liggen.
const TOWER=[[-9.4,2.5],[7.8,3.1],[7.6,-3.6],[-9.8,-2.4]], LOOSE=[[1.5,14.2],[-5.0,13.4],[8.0,13.0],[-11.4,14.4],[14.2,14.8],[-1.8,19.8],[5.0,19.4],[-8.4,20.2],[11.4,20.4],[1.8,25.2],[-5.2,25.6]];
// Hoeveel lagen een plek achterloopt op het midden. flat: hoe groot de vlakke top is.
const lag=(x,z,flat=1)=>.10*Math.max(0,Math.abs(x)-16.2*flat)+.13*Math.max(0,Math.abs(z)-7.1*flat);
const FIELD=(()=>{ const L=[]; for (let i=-5; i<5; i++) for (let j=-2; j<6; j++) { const x=(i+.5)*GX, z=(j+.5)*GZ; if (Math.abs(x)>DESK[0]-9||x<-30&&z<-3||x>30&&z<-3) continue; L.push([x,z,lag(x,z)+.4*rnd(i*7+j*31+99)*(lag(x,z)>0?1:0)]); } return L; })();
// De eerste duizend bundels op volgorde: eerst onder de schoen, dan als treden eromheen.
const ORDER=(()=>{ const L=[]; FIELD.forEach(([x,z,c],i)=>{ for (let k=0; k<30; k++) L.push([k+c,x,z,k,i]); }); return L.sort((a,b)=>a[0]-b[0]).slice(0,1200); })(), LAST=ORDER[Math.round((10**EXACT-COINS)/100)][0];

export function logoFee(root,kit,item) {
  const scene=root.parent, uTime={ value:0 }, uGold={ value:0 }; scene.fog=null; scene.background=new THREE.Color('#1c1626');
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); hemi.color.set('#8f8fce'); hemi.groundColor.set('#7a4a2c'); hemi.intensity=.95; rim.color.set('#7f9cff'); rim.intensity=1.5; rim.position.set(6,3.2,-6); sun.color.set('#ffcf98'); sun.intensity=1.3; sun.position.set(-2.2,3,7);
  const spot=new THREE.SpotLight('#ffd9a0',7,0,.82,.75,0); spot.castShadow=true; spot.shadow.mapSize.set(1024,1024); spot.shadow.bias=-.0006; spot.shadow.normalBias=.12; spot.shadow.radius=5; scene.add(spot,spot.target);
  const room=studio(root,uTime), stand=kit.group(root), rock=kit.group(stand), shoe=runner(rock,uGold,GLEAM,item.signs); shoe.position.x=0; shoe.children.forEach(m=>shadows(m.material));
  const under=blot(stand,16.4,6.0,'#2a130c',.8,.16); under.position.x=.4; under.position.z=.5; // donker randje onder de zool: zolang hij op tafel staat, raakt hij die ook zichtbaar
  const metal=silver(), money=new THREE.InstancedMesh(coin(),metal,COINS); money.castShadow=money.receiveShadow=true; money.frustumCulled=false; money.count=0; stand.add(money);
  const B=bundle(), cash=new THREE.InstancedMesh(B.geo,B.mat,MOST); cash.castShadow=cash.receiveShadow=true; cash.frustumCulled=false; cash.count=0; cash.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(MOST*3).fill(1),3); root.add(cash);
  const o=new THREE.Object3D(), tint=new THREE.Color(), high=new Float32Array(TOWER.length); let laid=-1, piled='', stood=-1;

  function coins(n,up) { // precies zoveel munten; de laatste valt nog. up: van los op tafel naar de torens
    if (laid===n&&stood===up) return; laid=n; stood=up; const c=Math.min(COINS,Math.ceil(n-1e-6)); high.fill(0);
    for (let i=0; i<c; i++) { let [x,z]=TOWER[i%4], k=Math.floor(i/4), f=clamp(n-i), y=HIGH*(k+.5); if (up<1) { const q=LOOSE[i%11], e=smooth(0,1,up); x=mix(q[0],x,e); z=mix(q[1],z,e); y=mix(HIGH*(.5+Math.floor(i/11)),y,e)+9*e*(1-e); } o.position.set(x+(rnd(i)-.5)*.34*Math.min(1,k),y+(1-f)**2*7,z+(rnd(i+9)-.5)*.34*Math.min(1,k)); o.rotation.set(0,(rnd(i+3)-.5)*(k<c/4-1?6:.7)+(n<2?.1:0),0); o.scale.setScalar(1); if (c<2) { o.position.set(-.6,2.42+(1-f)**2*7,2.3); o.rotation.set(Math.PI/2,.10,0,'YXZ'); } else o.rotation.order='XYZ'; o.updateMatrix(); money.setMatrixAt(i,o.matrix); high[i%4]=c<2?4.84*f:HIGH*(k+f)*up; }
    money.count=c; money.instanceMatrix.needsUpdate=true;
  }
  let top=0;
  const add=(i,x,y,z,s,seed)=>{ o.position.set(x+(rnd(seed)-.5)*.5*s,y,z+(rnd(seed+7)-.5)*.35*s); o.rotation.set(0,(rnd(seed+3)-.5)*.055+(rnd(seed+5)>.5?Math.PI:0),0); o.scale.setScalar(s); o.updateMatrix(); cash.setMatrixAt(i,o.matrix); const q=.84+.26*rnd(seed+11); cash.setColorAt(i,tint.setRGB(q,q,q*.96)); };
  function pile(n,l) { // n telt precies tot honderdduizend, daarna telt alleen l nog
    const key=l<=EXACT?'a'+Math.round(Math.max(0,n-COINS)/100):'b'+l.toFixed(3); if (key===piled) return; piled=key;
    if (l<=EXACT) { let N=Math.min(ORDER.length,Math.round(Math.max(0,n-COINS)/100)); while (N>0&&N<ORDER.length&&ORDER[N][0]===ORDER[N-1][0]) N++; top=0; for (let i=0; i<N; i++) { const [c,x,z,k,f]=ORDER[i]; add(i,x,NH*(k+.5)+.12,z,1,f*37+k*3); if (c===k) top=Math.max(top,NH*(k+1)+.12); } cash.count=N; }
    else { // een trap van geld: alleen wat je kunt zien
      const k=(l-EXACT)/(9-EXACT), C=LAST*(255/LAST)**(k**.92), steep=6.2**k, s=1+1.25*smooth(5.7,7.6,l), flat=grow(l), rise=smooth(LAST*1.15,46,C), W=(DESK[0]-2), Z0=-14, Z1=DESK[2]-2; let i=0; const cell=(a,b)=>{ const x=(a+.5)*GX*s, z=(b+.5)*GZ*s, c=C-steep*lag(x,z,flat)-.5*rnd(a*13+b*57)*(lag(x,z,flat)>0?1:0), desk=Math.abs(x)<W&&z>Z0&&z<Z1; let y=NH*c; if (!desk) y=FLOOR+rise*(y-FLOOR); if (!desk&&z<Z0&&z>-46&&rise<.9) y=FLOOR; const base=desk?0:FLOOR; return [x,z,Math.max(0,Math.floor((y-base)/(NH*s))),base]; };
      const A=Math.min(26,Math.ceil(470/GX/s)), Bz=Math.ceil(430/GZ/s), Bb=Math.ceil(110/GZ/s), memo=new Map(), at=(a,b)=>{ const q=a*1000+b; let v=memo.get(q); if (!v) memo.set(q,v=cell(a,b)); return v; }, topOf=v=>v[3]+v[2]*NH*s;
      for (let b=Bz; b>=-Bb; b--) for (let a=-A; a<A; a++) { const v=at(a,b), H=v[2]; if (!H) continue; const low=Math.min(topOf(at(a-1,b)),topOf(at(a+1,b)),topOf(at(a,b+1))), from=Math.max(0,Math.min(H-1,Math.floor((low-v[3])/(NH*s))-0)); for (let q=from; q<H&&i<MOST; q++) add(i++,v[0],v[3]+NH*s*(q+.5)+.12,v[1],s,a*131+b*17+q*7); }
      cash.count=i; top=topOf(at(0,0))+.12; }
    cash.instanceMatrix.needsUpdate=true; cash.instanceColor.needsUpdate=true;
  }
  const grow=l=>1+15*smooth(5.4,9.2,l)**1.1;

  const view=lens(scene,item,{ near:4,far:12000,room:.96 }), L=V(), T=V();
  let n=0, first=true; const s={ c:0,l:0,on:0,y:0,up:0 };
  return { width:6,height:5,dir:[.4,.3,1],look:[0,0,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      uTime.value=t; const go=(key,to,speed,near=.002)=>{ s[key]+=(to-s[key])*glide(dt,speed); if (Math.abs(to-s[key])<near) s[key]=to; };
      go('l',Math.log10(Math.max(1,n)),4.2); go('on',n?1:0,6); go('c',Math.min(n,COINS),6,.02); go('up',n>LOOSE.length?1:0,6);
      const l=s.l, exact=l===Math.log10(Math.max(1,n))?n:10**l, coinsLeft=1-smooth(5,6.2,l), g=grow(l); coins(s.c,s.up); money.visible=coinsLeft>.01; pile(s.on?exact:0,l);
      // De munten staan boven op het geld; de schoen staat op de hoogste munt.
      const stack=n<2&&s.c<=1?high[0]:Math.max(...high); stand.position.y=top; stand.scale.setScalar(g); money.scale.set(1,Math.max(.01,coinsLeft),1); rock.position.y=.02+stack*coinsLeft; under.visible=stack*coinsLeft<2&&g<1.5; under.material.opacity=.8*clamp(1-stack*coinsLeft/2);
      const one=clamp(1-Math.abs(s.c-1))*s.on, tall=smooth(60,200,s.c)*(1-smooth(3.2,4.6,l)); rock.rotation.set(one*.020*Math.sin(t*1.9)+tall*.006*Math.sin(t*1.3),0,one*(.055+.050*Math.sin(t*1.35))+tall*.008*Math.sin(t*1.7)); rock.position.y+=one*.10;
      uGold.value=smooth(5.2,8.6,l);

      // Licht: eerst de lamp, daarna klimt het mee met de berg.
      const up=smooth(5.2,6.6,l), Y=top+5*g; spot.position.copy(HEAD).lerp(L.set(-190,Y+250+30*g,190),up); spot.target.position.copy(AIM).lerp(T.set(0,mix(0,top*.35,up),40),up); spot.target.position.y+=(1-up)*Math.min(18,top+stack)*.6; spot.position.y+=(1-up)*Math.max(0,top+stack-10)*1.0; spot.angle=mix(.86,.98,up); spot.intensity=mix(4.3,3.9,up)*(1+.006*Math.sin(t*7)); spot.shadow.camera.near=mix(8,40,up); spot.shadow.camera.far=mix(190,1200,up); spot.shadow.normalBias=mix(.10,.9,up);
      room.halo.visible=l<6.2; sun.intensity=mix(1.35,1.1,up); hemi.intensity=mix(.95,1.25,up);

      // Kader: de schoen, dan de tafel, dan de hele kamer.
      const wide=smooth(3.4,5.4,l), big=smooth(5.3,8.2,l), slim=smooth(1.05,.72,view.wide), loose=(1-s.up)*s.on, hi=top+(stack*coinsLeft+15)*g; view.turn=mix(mix(.36,.24,wide),.16,big)+.02*Math.sin(t*.15); view.tilt=mix(mix(mix(.27,.25,wide),.13,big),mix(.34,.16,big),slim)+.15*loose; view.used=0;
      const w=mix(mix(17.5,30,wide),16*g+130,big), f=mix(mix(mix(8,mix(20,27,smooth(5,8,s.c)),loose),26,wide),170,big), low=mix(0,FLOOR+20,big); for (const q of [-1,1]) { view.put(q*w,low,f); view.put(q*mix(17,15*g,big),hi-7*g,0); } view.put(0,hi+mix(mix(6.5,2,s.on),6*g,big),0); view.put(-6*g,hi,0); view.put(mix(-24.5,0,s.on),mix(32,hi,s.on),0); view.put(0,low-mix(1.5,8,big),f);
    } };
}
