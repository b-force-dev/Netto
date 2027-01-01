/* De grootste tros bananen, aan de katrol van een laadkraan in een zonnige haven. Er hangen precies zoveel bananen als de gok;
   kam voor kam groeit de tros naar beneden en in de breedte. Wat geen kraan meer houdt, wordt een planeet van bananen. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { EDGE, GAP, QUAY, SEA, SKY, banana, bay, boat, bud, crateSpots, fingers, hemp, island, landing, leaves, pulley, rosette, slabs, stalk, strand, trunk } from './fruitquay.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { refit } from './narrow.js';
import { dome, grit, lens, ripples, shadows } from './optics.js';

const mix=(a,b,k)=>a+(b-a)*k, OUT=3.4, MOST=2600, GLOBE=2600, IDLE=160;
const around=n=>n<160?32:2*Math.round(16*(n/160)**.66); // hoeveel er in één kam passen
// De kammen, van boven naar beneden: hoeveel erin passen en hoe wijd ze staan. Naar onderen loopt de tros spits toe.
function plan(count) { const P=around(count), W=(P/32-1)*.60; if (count<33) return { W,rows:[{ per:32,w:0,from:0 }] }; for (let R=1;;R++) { const rows=[]; let from=0; for (let r=0; r<R; r++) { const w=W*(1-.86*smooth(R*.30,R+.2,r+1)**1.3)*(1-.22*smooth(1.6,0,r)), per=2*Math.round(16*(1+w/.60)); rows.push({ per,w,from }); from+=per; } if (from>=count) return { W,rows }; } }
// Plek van banaan k in een kam: eerst vooraan, in twee rijen.
const spot=(k,ring,per)=>{ const row=k%2, m=k>>1, half=per/2, side=m%2?1:-1; return { row,a:side*Math.ceil(m/2)*tau/half+(row?Math.PI/half:0)+(ring%2?Math.PI/half*.9:0)+.12*Math.sin(ring*2.1) }; };

// Plekken op de planeet: ook daar kammen, van pool tot pool; de achterkant blijft leeg.
const SEATS=[]; for (let r=0; r<33; r++) { const e=Math.PI/2-(r+.35)/33*Math.PI, per=Math.max(3,Math.round(103*Math.cos(e))); for (let k=0; k<per; k++) { const a=(k+(r%2)*.5)/per*tau; if (Math.cos(a)*Math.cos(e)>-.34&&SEATS.length<GLOBE) SEATS.push([a,e]); } }

let made;
export function bananaBunch(root,kit,item) {
  const scene=root.parent, { group,mesh,batch }=kit; made??={ fingers:fingers(),bud:bud(),leaves:leaves(),trunk:trunk(),pulley:pulley(),rosette:rosette(),boat:boat() };
  mood(root,{ sky:1.6,skyColor:'#cfeaff',groundColor:'#d6b48c',key:3.3,keyColor:'#fff0cc',rim:.8,rimColor:'#a8dcff' }); const [,sun,rim]=scene.children.filter(o=>o.isLight); rim.position.set(6,3,-5); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=3.5; sun.shadow.bias=-.0006; scene.add(sun.target);
  const uT={ value:0 }, uUp={ value:0 }; dome(root,SKY,{ uT,uUp,uGrit:{ value:grit() } }); const skin=matte({ roughness:.72 }); shadows(skin); const flesh=matte({ roughness:.66,emissive:'#5a3600',emissiveIntensity:.42 }); shadows(flesh); const put=(p,g,x=0,y=0,z=0,cast=true)=>{ const o=mesh(p,g,skin,x,y,z); o.castShadow=cast; o.receiveShadow=true; return o; };
  /* ---------- de haven ---------- */
  const port=group(root), stone=slabs(); stone.repeat.set(10,9); put(port,landing()); mesh(port,new THREE.PlaneGeometry(120,108).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({ map:stone,roughness:.85 }),0,QUAY,EDGE+53.6).receiveShadow=true; put(port,island(),0,0,0,false); mesh(port,new THREE.PlaneGeometry(1600,1000).rotateX(-Math.PI/2),bay({ uT,uRip:{ value:ripples() },uGrit:{ value:grit() } }),0,SEA,EDGE-500);
  const boats=[[-15,-24,1.2],[13.5,-30,-1.0],[30,-62,.7]].map(([x,z,a])=>{ const b=put(port,made.boat,x,SEA+.5,z,false); b.rotation.y=a; return b; });
  const green=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.62,side:THREE.DoubleSide }); shadows(green); const PLANTS=[[12.5,-5.2,1.15,.3],[-13.2,-5.8,1.0,1.4],[19,-4,1.3,2.2],[-21,-4.5,1.25,.8]], stems=batch(port,made.trunk,skin,4); stems.mesh.castShadow=stems.mesh.receiveShadow=true; stems.update(4,(o,i)=>{ const [x,z,s,a]=PLANTS[i]; o.position.set(x,QUAY,z); o.rotation.y=a; o.scale.setScalar(s); return ''; });
  const blades=made.leaves.map(g=>{ const b=batch(port,g,green,16); b.mesh.castShadow=b.mesh.receiveShadow=true; return b; }), sway=t=>blades.forEach((b,k)=>b.update(PLANTS.length*4,(o,i)=>{ const [x,z,s,a]=PLANTS[i>>2], q=a+(i%4)*tau/4+k*tau/8+.3*rnd(i+k*20); o.position.set(x+.4*s*Math.cos(a),QUAY+9.7*s,z-.4*s*Math.sin(a)); o.rotation.set((k?.05:-.12)+.03*Math.sin(t*.8+i*1.7),q+.02*Math.sin(t*.5+i),.0,'YXZ'); o.scale.setScalar(s*(.82+.25*rnd(i*3+k))); return ['#ffffff','#eaffd0','#fff3c4'][i%3]; }));
  sway(0); const spare=batch(port,made.fingers[1],skin,crateSpots.length*16); spare.mesh.castShadow=spare.mesh.receiveShadow=true; spare.update(crateSpots.length*16,(o,i)=>{ const [x,y,z,a]=crateSpots[i>>4], k=i%16, u=(k%8-3.5)*.30, v=k>7?.42:-.42; o.position.set(x+Math.cos(a)*u+Math.sin(a)*v,y+.04+.05*rnd(i),z-Math.sin(a)*u+Math.cos(a)*v); o.rotation.set(-.42+.15*rnd(i),a+(k>7?0:Math.PI)+.2*(rnd(i*3)-.5),0,'YXZ'); return i%3?'#e9f0a8':'#cfe28a'; });
  /* ---------- de tros ---------- */
  const hang=group(root,0,1.2,0), clock=group(root,0,2.42,0), bunch=group(hang,0,-1.2,0); put(clock,made.pulley); const twine=new THREE.MeshStandardMaterial({ map:hemp(),roughness:.95 }); shadows(twine); for (const s of [-1,1]) { const o=mesh(clock,strand([s*.50,.06,0],[s*.14,1.72,-.05],.115),twine); o.castShadow=o.receiveShadow=true; } { const o=mesh(clock,new THREE.TorusGeometry(.50,.115,10,24,Math.PI),twine,0,.06,0); o.rotation.z=Math.PI; o.castShadow=true; } const stem=put(bunch,stalk(4,.17)), knob=put(bunch,made.bud), prize=put(bunch,made.rosette,0,.62,.22);
  const fruit=made.fingers.map((g,k)=>{ const b=batch(bunch,g,flesh,[160,760,MOST][k]); b.mesh.castShadow=true; b.mesh.receiveShadow=true; return b; }), cols=['#ffffff','#fff3d6','#f6f7cc','#ffeec0'].map(c=>new THREE.Color(c)), lime=new THREE.Color('#c3dc72'), c=new THREE.Color();
  if (item.signs) { for (const [m,y,turn] of [['+',-.22,-.36],['×',-.48,.12]]) { const g=group(knob); g.rotation.y=turn+.12; const r=.262*Math.sin(Math.PI*(.12-.88*y)**.8)**.8; kit.sign(g,'#ffb9c8',m,0,y,r+.012,.14,.03).rotation.x=y<-.45?.3:0; } kit.sign(clock,'#f3d6a2','÷',0,.50,.365,.23,.02); kit.sign(clock,'#f3d6a2','=',0,-.42,.365,.23,.02); }
  /* ---------- de planeet ---------- */
  const globe=group(root), core=mesh(globe,new THREE.SphereGeometry(1,48,32),new THREE.MeshStandardMaterial({ color:'#b98a1c',roughness:.9 })), peel=batch(globe,made.fingers[2],flesh,GLOBE); peel.mesh.receiveShadow=true;
  const rope=group(root); mesh(rope,strand([0,4.0,0],[0,64,0],.15),twine); mesh(rope,new THREE.SphereGeometry(.26,18,12),twine,0,4.1,0).scale.y=.8;
  const see=lens(scene,item,{ near:.1,far:1200,room:.95 }); let aim=()=>{}, n=0, first=true, was=null, span=0, drawn=-1, rings=-1, wide=0, laid=-1; refit(scene,see,()=>aim()); const s={ l:Math.log10(IDLE),on:0,tall:0,fat:0 }, N=V(), Q=V(), X=V(), U=V(), B=new THREE.Matrix4(), TILT=new THREE.Quaternion(), TURN=new THREE.Euler();
  function light(r,x,y) { if (Math.abs(r/span-1)<.04) return; span=r; sun.target.position.set(x,y,0); sun.position.set(x-.85*r,y+1.35*r,1.15*r); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.05,far:r*5 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=.004*r; }
  return { width:4,height:4,dir:[0,.2,1],look:[0,1,0],
    set(v) { n=v; },
    update(t,dt) {
      const start=first; if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n||IDLE)), k=start?1:glide(dt,5); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0015) s.l=lg; const l=s.l, out=n>0&&l>OUT, count=Math.min(MOST,l===lg?n||IDLE:Math.round(10**l)); uT.value=t;
      if (out!==was) { was=out; globe.visible=rope.visible=out; span=0; if (!out) { port.position.set(0,0,0); port.visible=true; } } uUp.value=out?smooth(6.3,8.4,l):0;
      if (!out&&count!==drawn) { drawn=count; const { W,rows }=plan(count), R=count===1?.15:rows.length, level=count<=160?0:count<=760?1:2; s.R=R; s.W=W; fruit.forEach((b,i)=>{ b.mesh.visible=i===level; });
        let ring=0; fruit[level].update(count,(o,i)=>{ if (!i) ring=0; while (ring<rows.length-1&&i>=rows[ring+1].from) ring++; const { per,w,from }=rows[ring], { row,a }=spot(i-from,ring,per), low=1-.26*smooth(R*.45,R,ring+.5)*smooth(2,5,R), top=1-.14*smooth(1.5,0,ring)*smooth(1,4,R), one=count===1?1:0; o.rotation.set((row?.4:-.02)+.2*(rnd(i*7)-.5),a+.12*(rnd(i)-.5)*(1-one)+one*.62,.24*(rnd(i*5)-.5)*(1-one),'YXZ'); const r=.13*low*top+w; o.position.set(Math.sin(a)*r,-ring*GAP-(row?.16:0),Math.cos(a)*r); o.scale.setScalar(low*(1.02+.16*rnd(i*3))*(1+.5*one)); return c.copy(cols[i%4]).lerp(lime,Math.min(.6,.40*smooth(R-3,R+.5,ring)*smooth(2,6,R)+.16*rnd(i*11))); });
        if (R!==rings||W!==wide) { rings=R; wide=W; stem.geometry.dispose(); stem.geometry=stalk(R,.17,rows.map(q=>q.w)); } }
      const swing=.022*Math.sin(t*.8), few=smooth(.9,.1,l); hang.rotation.set(.012*Math.sin(t*.63),0,swing); clock.rotation.z=swing*.3; knob.position.set(0,-(rings*GAP+.25)-.46,0); knob.scale.setScalar(mix(1,.55,few)); prize.scale.setScalar(Math.max(1e-3,1.15*few*(n===1?1:0))); boats.forEach((b,i)=>{ b.position.y=SEA+.5+.14*Math.sin(t*.9+i*2); b.rotation.z=.03*Math.sin(t*.7+i); }); if (!out&&dt) sway(t);
      if (out) { planet(l,t); return; }
      s.tall+=(s.R-s.tall)*k; s.fat+=(s.W-s.fat)*k; const foot=-(s.tall*GAP+1.9*mix(1,.62,few)), w=Math.max(1.55,1.25+s.fat+.35*smooth(1.4,2.4,l)), hi=mix(3.55,3.45,few); hang.visible=clock.visible=true; light(Math.max(6,(hi-foot)*.85),0,(hi+foot)/2-1);
      aim=()=>{ see.used=0; see.turn=-.10+.012*Math.sin(t*.13); see.tilt=mix(.03,.055,smooth(2,3.3,l)); for (const e of [-1,1]) { see.put(e*w,hi,0); see.put(e*w,foot,.4); } }; aim();
    }};
  function planet(l,t) {
    // De planeet hangt aan dezelfde haak en groeit de haven uit: bij elke stap worden kraan, kade en eiland kleiner.
    const Rp=4.2*10**(.70*(Math.min(l,5.0)-OUT)+.08*Math.max(0,l-5.0)), snug=smooth(OUT,5.0,l); const s=.29*Rp, foot=-2*Rp-s*1.1; globe.position.y=.1-Rp-s*.55; globe.rotation.y=.16*Math.sin(t*.16); core.scale.setScalar(Rp); port.visible=l<6.6; port.position.set(0,foot-1.5-QUAY-430*smooth(4.6,6.6,l)**2,-Rp*1.7); hang.rotation.set(0,0,0); fruit.forEach(b=>{ b.mesh.visible=false; }); prize.scale.setScalar(1e-3); knob.scale.setScalar(1e-3); drawn=-1; if (rings!==0) { rings=0; wide=0; stem.geometry.dispose(); stem.geometry=stalk(0,.17); }
    if (Math.abs(laid-l)>.004) { laid=l; peel.update(SEATS.length,(o,i)=>{ const [a,e]=SEATS[i]; N.set(Math.sin(a)*Math.cos(e),Math.sin(e),Math.cos(a)*Math.cos(e)); U.set(-Math.sin(a)*Math.sin(e),Math.cos(e),-Math.cos(a)*Math.sin(e)); X.crossVectors(U,N); B.makeBasis(X,U,N); o.quaternion.setFromRotationMatrix(B).multiply(TILT.setFromEuler(TURN.set(.22+.3*(rnd(i*5)-.5),.3*(rnd(i*9)-.5),.4*(rnd(i*3)-.5)))); o.position.copy(N).multiplyScalar(Rp*.97); o.scale.setScalar(s*(.92+.16*rnd(i))); return c.copy(cols[i%4]).lerp(lime,.35*rnd(i*7)*rnd(i*3)); }); }
    light(Rp*1.6,0,-Rp); aim=()=>{ see.used=0; see.turn=-.06; see.tilt=.10; const e=Rp*mix(1.75,1.12,snug); for (const [x,y,z] of [[-e,-Rp-s*.55,0],[e,-Rp-s*.55,0],[0,foot,0],[0,4.6,0],[0,-Rp,e],[0,foot+Rp*.1,Rp*.7]]) see.put(x,y,z); }; aim();
  }
}
bananaBunch.pieces=[landing,island];
