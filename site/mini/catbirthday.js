/* De oudste kat viert zijn verjaardag boven op de taart: precies zoveel kaarsjes als je gok, ook op de lagen eronder.
   Met de jaren wordt hij grijs, krijgt de taart er lagen bij en hangt zijn baard ten slotte tot op tafel. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide, tamed } from './flow.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { oldTabby, TABBY_PARTS } from './oldtabby.js';
import { grit, lens } from './optics.js';
import { parlour, PARLOUR_PARTS } from './cathearth.js';
import { TALL, candles, dish, flames, layer, puff, strawberry, tasty, wide } from './sponge.js';

const TIERS=6, EXACT=1000, MOST=1300, FEW=12, TWO=200, DISH=.22, mix=(a,b,k)=>a+(b-a)*k;
const DYE=['#e8536b','#3f9ec4','#f2b233','#5bb07c','#8b67c9','#ef7f4d'].map(c=>new THREE.Color(c));
const tiersFor=n=>n<=TWO?2:Math.min(TIERS,2+Math.ceil((Math.log10(n)-Math.log10(TWO))/.42));
/* Plekken voor de kaarsjes. Tot twaalf staan ze in een boog vooraan, daarna in ringen; hoe meer, hoe dichter op elkaar.
   beard is de halve breedte van de baard, waar geen kaarsje mag staan. */
function plan(n,tiers,beard) {
  if (n<=FEW) { const up=n<4?n:Math.ceil(n*.45), arc=(k,r,y,step)=>Array.from({ length:k },(_,i)=>{ let a=(i-(k-1)/2)*step; a+=k===1?.42:0; return [Math.sin(a)*r,y,Math.cos(a)*r]; }); return { size:1.12,list:[...arc(up,1.86,0,.50),...arc(n-up,2.90,-TALL,.36)] }; }
  for (let gap=.50; ; gap*=.955) {
    const rings=[], add=(from,to,y)=>{ for (let r=to; r>=from; r-=Math.max(gap*1.02,.2)) { const cut=beard?2*Math.asin(Math.min(1,beard/r)):0; rings.push({ r,y,cut,cap:Math.floor((tau-cut)*r/gap) }); } };
    add(1.42,wide(0)-.17,0); for (let i=1; i<tiers; i++) add(wide(i-1)+.38,wide(i)-.17,-i*TALL); if (n>700) add(wide(tiers-1)+1.75,wide(tiers-1)+3.3,-tiers*TALL-DISH);
    let space=rings.reduce((s,q)=>s+q.cap,0), left=n; if (space<n&&gap>.12) continue; const list=[];
    rings.forEach((q,k)=>{ const here=Math.min(q.cap,Math.round(left*q.cap/space)); left-=here; space-=q.cap; for (let i=0; i<here; i++) { const a=q.cut/2+(tau-q.cut)*(i+.5)/here+(q.cut?0:k*1.3); list.push([Math.sin(a)*q.r,q.y,Math.cos(a)*q.r]); } });
    return { size:clamp(gap/.44,.45,1.05),list };
  }
}
const cushion=()=>join([[new THREE.SphereGeometry(1,40,16).scale(1.22,.20,1.12).translate(0,.13,0),'#6d2f86',{ gloss:.12 }],[new THREE.TorusGeometry(1,.032,8,64).rotateX(Math.PI/2).scale(1.225,1.2,1.125).translate(0,.13,0),'#f0c25e',{ gloss:.7 }]]);

let made; const part=(k,f)=>()=>{ made??={}; return made[k]??=f(); }, PARTS=[...TABBY_PARTS,...PARLOUR_PARTS,...Array.from({ length:TIERS },(_,i)=>part('layer'+i,()=>layer(i))),part('puff',()=>puff()),part('berry',()=>strawberry()),part('puffFar',()=>puff(4,12)),part('berryFar',()=>strawberry(true)),part('dish',dish),part('cushion',cushion),part('grit',grit)];
export function catBirthday(root,kit,item) {
  PARTS.forEach(f=>f()); const scene=root.parent, { mesh,group,batch }=kit, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), U={ uTime:{ value:0 },uHalo:{ value:.5 } }, uFire={ value:0 }, food=tasty({ uFire });
  // Eén duidelijke lamp van links, avondblauw van rechts achter en de kaarsjes zelf.
  hemi.color.set('#c9a6c8'); hemi.groundColor.set('#8a4a3c'); hemi.intensity=.95; sun.intensity=0; rim.color.set('#8fa6ff'); rim.position.set(9,7,-8); rim.intensity=1.5;
  const lamp=new THREE.SpotLight('#ffd2a0',900,0,.36,.7,1.7); lamp.position.set(-13,14,15); lamp.castShadow=true; lamp.shadow.mapSize.set(1024,1024); lamp.shadow.bias=-.0006; lamp.shadow.normalBias=.03; lamp.shadow.camera.near=8; lamp.shadow.camera.far=48; lamp.shadow.radius=5; root.add(lamp,lamp.target);
  const glow=new THREE.PointLight('#ff9d4a',0,16,1.5), low=new THREE.PointLight('#ff8f42',0,22,1.4); root.add(glow,low);
  const room=parlour(root,kit,uFire,food), plate=group(root), saucer=mesh(plate,made.dish,food); saucer.castShadow=saucer.receiveShadow=true;
  const tier=Array.from({ length:TIERS },(_,i)=>{ const m=mesh(root,made['layer'+i],food); m.castShadow=i<3; m.receiveShadow=true; return m; }), seat=mesh(root,made.cushion,food); seat.castShadow=seat.receiveShadow=true;
  // Om en om een aardbei en een toef langs de voet van elke laag.
  const TRIM=Array.from({ length:TIERS },(_,i)=>{ const r=wide(i)+.19, k=2*Math.round(tau*r/(i<2?.40:.86)/2); return Array.from({ length:k },(_,j)=>({ i,r,a:j/k*tau+.09,j })); }).flat(), decor=(g,odd)=>{ const list=TRIM.filter(q=>q.j%2===odd), b=batch(root,g,food,list.length); b.mesh.receiveShadow=true; return { list,b }; }, puffs=decor(made.puff,0), berries=decor(made.berry,1);
  const cat=oldTabby(root,kit,food); cat.all.position.set(0,.27,-.10); const wax=candles(MOST,false), fire=flames(U,MOST); root.add(wax,fire.mesh);
  const O=new THREE.Object3D(), see=lens(scene,item,{ near:.5,far:260,room:.95 }), s={ l:0,on:0,T:2 }; let n=0, first=true, seen='', tall=-1, shown=0, aim=()=>{}; refit(scene,see,()=>aim());
  const tableAt=T=>-T*TALL-DISH;
  // De weg van de baard: over de borst, de rand van de taart en elke laag, tot op tafel.
  const route=long=>{ const T=Math.round(s.T), all=[V(0,1.40,.56),V(0,1.18,.86),V(0,.62,1.10),V(0,.16,1.42)], up=.27; for (let i=0; i<T; i++) { const r=wide(i), y=-i*TALL-up; all.push(V(0,y+.10,r-.12+.10),V(0,y-.10,r+.22),V(0,y-TALL*.62,r+.40),V(0,y-TALL+.16,r+.56)); } const y=tableAt(T)-up, r=wide(T-1); all.push(V(0,y+.40,r+1.0),V(.15,y+.10,r+2.0),V(.7,y+.08,r+3.4),V(1.9,y+.08,r+4.6));
    let total=0; for (let i=1; i<all.length; i++) total+=all[i].distanceTo(all[i-1]); let left=.55+long*(total-.55); const path=[all[0]]; for (let i=1; i<all.length&&left>0; i++) { const d=all[i].distanceTo(all[i-1]); path.push(d<=left?all[i]:all[i-1].clone().lerp(all[i],left/d)); left-=d; } return { path,wide:mix(.14,.62,smooth(0,.7,long)) }; };
  return { width:8,height:6,dir:[0,.2,1],look:[0,0,0],
    set(v) { n=v||0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), k=glide(dt,5); s.on+=((n?1:0)-s.on)*k; if (Math.abs((n?1:0)-s.on)<.004) s.on=n?1:0; s.l+=(lg-s.l)*(n&&s.on>.02?k:1); if (Math.abs(lg-s.l)<.0015) s.l=lg; U.uTime.value=t;
      const years=n?10**s.l:0, count=n?Math.round(tamed(s.l===lg?n:Math.round(years),EXACT,MOST)):0, want=n?tiersFor(years):2; s.T+=(want-s.T)*k; if (Math.abs(want-s.T)<.004) s.T=want;
      const long=cat.update(years,t,route), beard=long>.001?mix(.14,.62,smooth(0,.7,long))+.10:0;
      if (tall!==s.T) { tall=s.T; tier.forEach((m,i)=>{ const v=clamp(s.T-i); m.visible=v>.01; m.position.y=-i*TALL; m.scale.set(mix(.8,1,v),v,mix(.8,1,v)); }); const y=tableAt(s.T); room.all.position.y=y; plate.position.y=y+DISH+.01; const r=wide(s.T-1)+.75; plate.scale.set(r,1,r);
        puffs.b.mesh.geometry=s.T>2.02?made.puffFar:made.puff; berries.b.mesh.geometry=s.T>2.02?made.berryFar:made.berry; for (const { list,b } of [puffs,berries]) b.update(list.filter(q=>q.i<s.T-.02).length,(o,j)=>{ const q=list[j], v=clamp(s.T-q.i), berry=b===berries.b; o.position.set(Math.sin(q.a)*q.r,-(q.i+v)*TALL+(berry?.135:-.005),Math.cos(q.a)*q.r); o.rotation.set(berry?.9*(rnd(j)-.3):0,q.a+rnd(j*3)*.6,berry?(rnd(j+7)-.5)*.9:0); o.scale.setScalar(v*(berry?.155+.03*rnd(j*5):.92+.14*rnd(j))); }); }
      const key=[count,want,beard.toFixed(2)].join(); if (key!==seen) { seen=key; const { list,size }=count?plan(count,want,beard):{ list:[],size:1 }; shown=Math.min(MOST,list.length); list.slice(0,MOST).forEach(([x,y,z],i)=>{ const h=size*(.96+.10*rnd(i*7)); O.position.set(x,y-.02,z); O.rotation.set((rnd(i)-.5)*.07,rnd(i*3)*tau,(rnd(i+5)-.5)*.07); O.scale.set(size,h,size); O.updateMatrix(); wax.setMatrixAt(i,O.matrix); wax.setColorAt(i,DYE[(i*5+(i>>3))%6]); fire.put(i,x,y+.80*h,z,.62*size); }); wax.count=shown; wax.instanceMatrix.needsUpdate=true; wax.instanceColor.needsUpdate=true; fire.done(shown); }
      // Meer kaarsjes geven meer licht, maar het blijft een warme kamer.
      const lit=shown?clamp(.16+.26*Math.log10(shown)):0, flick=1+.05*Math.sin(t*7)+.035*Math.sin(t*11.3); uFire.value=lit; U.uHalo.value=mix(.55,.10,smooth(.9,3.0,Math.log10(Math.max(1,shown)))); glow.position.set(.2,1.5,2.6); glow.intensity=mix(24,11,smooth(.35,.9,lit))*Math.min(1,lit*1.6)*flick; low.position.set(0,-s.T*.55*TALL,wide(s.T-1)+2.4); low.intensity=15*lit*lit*flick;
      const H=s.T*TALL; lamp.target.position.set(0,-H*.35,0); lamp.angle=mix(.27,.46,(s.T-2)/4); lamp.intensity=mix(900,640,lit);
      aim=()=>{ see.used=0; const slim=smooth(1.0,.5,see.wide), big=(s.T-2)/4, r=(wide(s.T-1)+mix(.75,-.05,slim))*mix(1,.66,smooth(.62,.38,see.wide)); see.turn=mix(.10,.02,slim)+.05*Math.sin(t*.16); see.tilt=mix(mix(.17,.24,slim),.16,big); for (const x of [-r,r]) { see.put(x,-H,0); see.put(x*.98,-H,r*.35); } see.put(0,-H-.5,r); see.put(0,mix(2.98,3.05,big),0); see.put(-1,2.4,0); see.put(1,2.4,0); }; aim();
    } };
}
catBirthday.pieces=PARTS;
