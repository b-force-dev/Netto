// Drie hoogtes, elk in een eigen wereld. De langste man staat in mainstreet.js.
import * as THREE from 'three';
import { calm, clamp } from '../worlds.js';
import { join } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { ground, mood } from './growth.js';
import { noise, place } from './anatomy.js';
import { person } from './tailor.js';
import { jumper } from './flop.js';
import { david } from './marble.js';
import { sculpture as statue } from './david.js';
import { giant } from './mainstreet.js';

// Het getal glijdt op een verhoudingsschaal, zodat klein en groot even rustig bewegen.
function glide(start) {
  let want=start, now=start, first=true;
  return { set(n) { want=n||start; if (calm()||first) now=want; first=false; },
    step(dt) { now=dt?now*Math.pow(want/now,1-Math.exp(-dt*7)):want; return now; } };
}
const both=(a,b)=>(a**4+b**4)**(1/4), made={}, once=(key,make)=>made[key]??=make();
// Boven de vijfentwintig meter drijven er wolken langs. Hoe hoger het getal, hoe lager ze hangen.
function skyline(root,kit,color) {
  const layer=kit.group(root,0,0,1.3), move=kit.clouds(layer,color,[[-1.9,.35,.2,.62],[1.9,-.2,.4,.75],[-3.3,-.5,-.5,.6],[3.3,.5,-.6,.55]]);
  let on=0;
  return (n,t,k)=>{ on+=((n>2500?1:0)-on)*k; layer.visible=on>.02; layer.scale.setScalar(Math.max(.01,on)); layer.position.y=2.6-5.1*clamp(Math.log10(Math.max(1,n/2500))/1.6); move(t); };
}
/* Een mens van cm lang op zijn plek, met een los hoofd dat omhoog of omlaag kan kijken. */
function actor(parent,kit,key,cm,look) {
  const q=once(key,()=>{ const p=person(look), head=join(p.head.map(([g,c,o])=>[g.translate(0,.06,.02),c,o])), body=join(p.body); head.computeBoundingBox(); return { head,body,at:p.at,big:p.big,tall:p.at.o[1]+(head.boundingBox.max.y-.06)*p.big }; });
  const g=kit.group(parent), k=cm/q.tall, slim=look.slim||1, [x,y,z]=q.at.p(0,-.06*q.big,-.02*q.big), neck=kit.group(g,x*k*slim,y*k,z*k*slim), m=matte(), s=kit.group(g); s.scale.set(k*slim,k,k*slim); neck.scale.setScalar(k);
  kit.mesh(s,q.body,m); neck.quaternion.setFromRotationMatrix(q.at.matrix()); const turn=kit.group(neck); kit.mesh(turn,q.head,m).scale.setScalar(q.big);
  return { g,eye:.93*cm,look(up,side=0) { turn.rotation.set(-up,side,0,'YXZ'); } };
}

/* ---------- 2. hoogspringen ---------- */
const mattress=()=>bake((g,{ box })=>{
  for (let i=0;i<2;i++) box(g,i?'#2f6fe0':'#2558bd',0,16+31*i,0,400,31,250,7);
  box(g,'#4b93ff',0,68,0,410,14,260,6); for (const y of [32,61]) box(g,'#ffd34a',0,y,0,412,3.5,262,1.5);
  for (const x of [-150,-50,50,150]) box(g,'#e9f2ff',x,68,130,3,10,1.5,.5);
});
const stand=()=>bake((g,{ box,disc })=>{ box(g,'#21305a',0,4,0,58,8,72,3.5); box(g,'#ffd34a',0,8.6,0,46,1.6,60,.8); disc(g,'#21305a',0,14,0,7,14,5,18); });
const JUDGE={ style:'short',hair:'#d9d4cd',brows:'#b5aea6',coat:'#24427f',pants:'#f0e6d2',tie:'#ef5b4a',shoes:'#f7f1e6',sole:'#c9bfae',skin:'#e0ab88',rough:1.8,pose:{
  legs:[{ knee:[.11,.505,.018],ankle:[.125,.085,-.01],front:[.25,0,1] },{ knee:[-.11,.505,.018],ankle:[-.125,.085,-.01],front:[-.25,0,1] }],
  arms:[{ elbow:[.275,1.2,-.09],wrist:[.09,1.0,-.185],front:[1,.2,0],down:[-.95,-.25,.0],palm:[0,0,-1] },{ elbow:[-.275,1.2,-.09],wrist:[-.09,.965,-.18],front:[-1,.2,0],down:[.95,-.2,.0],palm:[0,0,-1] }] } };
function highJump(root,kit) {
  const { group,mesh,rod,solid }=kit;
  mood(root,{ sky:1.4,key:3,rim:2.4,from:[-3,9,8] });
  const floor=group(root,0,-3.35,0), track=new THREE.Color('#d8643f'), dust=new THREE.Color('#bf5236'), tone=new THREE.Color();
  ground(floor,{ rx:8.5,rz:5.6,fade:.6,color:(x,z)=>tone.copy(dust).lerp(track,noise(x*1.1,3,z*1.1)) });
  const world=group(floor); world.rotation.y=.86; world.position.set(.35,0,-1.15); // de lat loopt schuin de diepte in, zodat de boog van de springer te zien is
  const mat=group(world,0,0,-158); mesh(mat,once('mat',mattress),matte()); blot(mat,280,190,'#4a1420',.5,.6);
  const posts=[-1,1].map(s=>{ const g=group(world,s*204,0,0); mesh(g,once('stand',stand),matte()); blot(g,52,58,'#4a1420',.55,.5); return { g,pole:mesh(g,new THREE.CylinderGeometry(3,3.4,1,16).translate(0,.5,0),'#f7f9ff'),rest:kit.box(g,'#ffd34a',-s*4,0,0,12,4,8,1) }; });
  const bar=group(world), parts=group(bar); for (let i=0;i<9;i++) rod(parts,i%2?'#fff7ea':'#ff4f3f',[-201+i*44.67,0,0],[-201+(i+1)*44.67,0,0],1.9); solid(parts);
  const flyer=group(world), body=mesh(flyer,once('jumper',jumper),matte()); body.rotation.y=Math.PI/2+.32; // +x van het lijf wijst naar de mat, iets schuin zoals bij een echte aanloop
  const judge=actor(world,kit,'judge',178,JUDGE); blot(judge.g,44,36,'#4a1420',.55,.5);
  const shade=blot(world,1,1,'#3d0f1c',.42,.7), puff=kit.clouds(root,'#c9eef6',[[-3.7,2.6,-3.6,.6],[3.8,3.0,-3.8,.5]]), tall=glide(150), mist=skyline(root,kit,'#e6fbff');
  return {
    height:7.4,width:7,dir:[.2,1.35,10],look:[-.1,-.25,0],halo:'#8fe6f2',
    set(n) { tall.set(n); },
    update(t,dt) {
      const n=tall.step(dt), k=dt?1-Math.exp(-dt*7):1, fit=6.35/both(n+70,352), size=Math.max(100,.55/fit), wide=Math.max(1,size/100*.8), thick=Math.max(1,.016/fit/1.9);
      world.scale.setScalar(fit);
      for (const [i,{ g,pole,rest }] of posts.entries()) { g.position.x=(i?1:-1)*204*wide; pole.scale.set(thick,n+22,thick); rest.position.y=n-6; }
      bar.position.y=Math.max(n-1.9,1.9*thick); bar.scale.set(wide,thick,thick);
      // De mat ligt altijd een stuk lager dan de lat.
      const low=clamp((n-30)/110,.06,1); mat.scale.y=low;
      const drift=Math.sin(t*.9);
      flyer.scale.setScalar(size); flyer.position.set(6*wide,Math.max(n+size*.165,89)+size*.012*drift, // bij een heel lage lat springt hij er ruim overheen
        size*.02*Math.sin(t*.6)); flyer.rotation.x=.05*Math.sin(t*.9+.7);
      shade.scale.set(size*.36,1,size*.75); shade.position.set(0,75*low+.8,-60);
      judge.g.position.set(262*wide,0,34); judge.g.rotation.y=-2.05; judge.look(clamp(Math.atan2(n+10-judge.eye,250),-.45,.75),.1);
      floor.rotation.y=.04*Math.sin(t*.35);
      puff(t); mist(n,t,k);
    },
  };
}

/* ---------- 3. David ---------- */
const plinth=()=>bake((g,{ lathe })=>{ lathe(g,'#cdbfd8',[[0,0],[.29,0],[.29,.03],[.275,.04],[.275,.86],[.29,.88],[.3,.9],[.3,.97],[.285,1],[0,1]],64); });
const post=()=>bake((g,{ lathe,ball })=>{ lathe(g,'#e0b04a',[[0,0],[17,0],[17,2],[4,5],[2.4,8],[2.4,88],[4.5,90],[4.5,94],[0,95]],28); ball(g,'#e0b04a',0,97,0,4.6); });
const GUESTS=[{ female:true,kind:'sweater',style:'bun',hair:'#6b3a22',coat:'#ffb648',skirt:'#4b2f7d',belt:'#35205c',shoes:'#35205c',length:.44,skin:'#d99f79',rough:1.9,cuff:.02,pose:{ H:[0,1.64,.004],
    legs:[{ knee:[.066,.5,.015],ankle:[.075,.085,-.01],front:[.15,0,1] },{ knee:[-.07,.5,.02],ankle:[-.095,.085,.03],front:[-.25,0,1] }],
    arms:[{ elbow:[.225,1.18,-.05],wrist:[.215,.93,.0],front:[.1,0,1] },{ elbow:[-.225,1.18,-.05],wrist:[-.215,.93,.0],front:[-.1,0,1] }] } },
  { kind:'sweater',style:'short',hair:'#241a20',coat:'#35b6a5',pants:'#2f3566',shoes:'#f3ead9',sole:'#cfc4b2',skin:'#a86f4c',rough:1.9,wide:.93,pose:{ ...JUDGE.pose,legs:[{ knee:[.105,.505,.02],ankle:[.13,.085,.02],front:[.25,0,1] },{ knee:[-.105,.505,.018],ankle:[-.11,.085,-.02],front:[-.15,0,1] }] } }];
function sculpture(root,kit,item) {
  const { group,mesh,sign }=kit, signs=item.signs;
  mood(root,{ sky:1.15,key:3.1,rim:2.4,skyColor:'#ffeef8',groundColor:'#8a5aa0',keyColor:'#fffaf0',rimColor:'#c9a4ff',from:[-6,9,6] });
  const floor=group(root,0,-3.35,0), a=new THREE.Color('#7a3f9c'), b=new THREE.Color('#9058b0'), tone=new THREE.Color();
  ground(floor,{ rx:8,rz:5.5,fade:.6,color:(x,z)=>tone.copy(a).lerp(b,noise(x*.9,1,z*.9)) });
  const world=group(floor), geo=once('david',()=>{ const g=david(); g.computeBoundingBox(); const { min,max }=g.boundingBox; return g.translate(0,-min.y,0).scale(1/(max.y-min.y),1/(max.y-min.y),1/(max.y-min.y)); });
  const statue=mesh(group(world),geo,matte({ roughness:.62 })), base=mesh(world,once('plinth',plinth),matte({ roughness:.6 })), ink='#2a0d40', spot=blot(world,1,1,ink,.6,.5);
  // Een laag koord op paaltjes van een meter, zoals in een museum.
  const rail=group(world), N=4, poles=kit.batch(rail,once('post',post),matte({ roughness:.45 }),N), ropes=Array.from({ length:N-1 },()=>{ const m=mesh(rail,new THREE.PlaneGeometry(1,1,6,16),'#c0304a'); m.frustumCulled=false; m.material.side=THREE.DoubleSide; return m; });
  // Op het startscherm staat hij op een hogere sokkel met rekentekens.
  const marks=group(world); if (signs) ['+','×'].forEach((mark,i)=>{ const q=.05+(i-.5)*.62; sign(marks,'#a58fbb',mark,Math.sin(q)*.2775,0,Math.cos(q)*.2775,.13,.012).rotation.y=q; });
  const guests=GUESTS.map((g,i)=>{ const p=actor(world,kit,'guest'+i,[166,181][i],g); blot(p.g,44,36,ink,.55,.5); return p; });
  const tall=glide(300), mist=skyline(root,kit,'#f3dcff');
  // Het koord hangt tussen twee paaltjes; de dikte blijft gelijk hoe ver ze ook uit elkaar staan.
  const cords=(R,at)=>{ for (let i=0;i<N-1;i++) { const [x0,z0]=at(i), [x1,z1]=at(i+1), P=ropes[i].geometry.attributes.position, d=Math.hypot(x1-x0,z1-z0), nx=(z1-z0)/d, nz=-(x1-x0)/d; for (let j=0;j<P.count;j++) { const q=Math.floor(j/7)/16, a=(j%7)/6*6.2832; P.setXYZ(j,x0+(x1-x0)*q+nx*Math.cos(a)*2.1,88-Math.min(26,d*.18)*4*q*(1-q)+Math.sin(a)*2.1,z0+(z1-z0)*q+nz*Math.cos(a)*2.1); } P.needsUpdate=true; ropes[i].geometry.computeVertexNormals(); } };
  let some=0, fence=0;
  return {
    height:7.4,width:6.2,dir:[.5,1.0,10],look:[0,-.12,0],halo:'#ffc9a0',
    set(n) { some=n; tall.set(n); },
    update(t,dt) {
      const n=tall.step(dt), k=dt?1-Math.exp(-dt*7):1, step=Math.max(26+82*clamp((260-n)/220),n*.045,signs?n*.24:0), fit=6.3/both(n+step,205);
      world.scale.setScalar(fit);
      statue.scale.setScalar(n); statue.position.y=step; statue.rotation.y=-.38+.05*Math.sin(t*.35);
      const r=Math.max(n*.92,46); base.scale.set(r,step,r); marks.scale.setScalar(r); marks.position.y=step*.45; spot.scale.set(r*.42,1,r*.36);
      const R=r*.3+46, at=i=>{ const q=-1.8+i*.55; return [Math.sin(q)*R,Math.cos(q)*R*.82]; };
      rail.visible=!!some&&n>190; rail.scale.y=clamp((n-190)/60,.01,1); if (!some||Math.abs(R-fence)>.05) { fence=R; poles.update(N,(o,i)=>{ const [px,pz]=at(i); o.position.set(px,0,pz); }); cords(R,at); }
      const x=r*.3+62; guests[0].g.position.set(x,0,34+r*.08); guests[1].g.position.set(x+66,0,4+r*.05); guests[0].g.rotation.y=-2.05; guests[1].g.rotation.y=-1.75;
      for (const [i,g] of guests.entries()) { g.g.visible=!!some; g.look(clamp(Math.atan2(step+n*.8-g.eye,x+i*60),-.6,.72)+.02*Math.sin(t*.6+i*2),.1); }
      world.position.x=some?-(x+90-r*.35)/2*fit*clamp(1.2-n/2500,.12,1):0;
      mist(some?n:0,t,k);
    },
  };
}
export default [giant,highJump,statue];
