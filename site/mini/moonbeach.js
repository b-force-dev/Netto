/* Mensen op de maan. Precies zoveel astronauten als de gok, elk met een eigen bezigheid: zwaaien, springen, scheppen, zonnebaden.
   Met veel wordt het een druk maanstrand met parasols, daarna is de hele maan vol. Zonder gok: alleen stof, stilte en de aarde. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { shine } from '../craft.js';
import { lean } from './leanparts.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { dome, grit } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { planet, veil } from './planetball.js';
import { PARTS, POSES, suit, troupe } from './spacesuit.js';
import { SUN, SKY, dust, footprints, land, moonGlobe } from './moonplain.js';
import { crowdCards, CELLS } from './mooncards.js';

const bake=lean({ round:.04,ball:[14,9,8,6],rod:6 });
const NEAR=18, MOST=5200, GLOBE=3.5, FULL=5000, mix=(a,b,k)=>a+(b-a)*k, table=(x,rows)=>{ let i=1; while (i<rows.length-1&&rows[i][0]<x) i++; const [a,p]=rows[i-1], [b,q]=rows[i], k=clamp((x-a)/(b-a)); return p+(q-p)*k; };
const TINTS=['#ee4b3a','#2f86e6','#f6b32c','#25b07c','#a05be6','#ff7a2c','#f0609e','#22b9cc'].map(c=>new THREE.Color(c));
// De volgorde waarin ze komen: de eerste begroet je, daarna wisselt het steeds af.
const HOME=[], TURN=[0,2,1,4,3,9,6,8,7,11,5,10,12,15,14,13], poseOf=i=>i<16?TURN[i]:Math.floor(rnd(i*3.7+.2)*16), FACE=POSES.map((_,j)=>[.0,.7,-.5,-1.05,.55,-.35,.2,-.6,.0,1.0,1.25,-1.1,.3,-2.5,.2,-.95][j]);
const spread=i=>1.30*i**.455, spot=(i,o)=>{ const h=HOME[i]; if (h) { o.x=h[0]; o.z=h[1]; o.y=land(o.x,o.z); return o; } const r=spread(i), a=i*2.399963+.35, j=i?.30:0; o.x=Math.cos(a)*r*1.20+(rnd(i*5.1)-.5)*j; o.z=Math.sin(a)*r*1.02+(rnd(i*7.7)-.5)*j; o.y=land(o.x,o.z); return o; };

const things=()=>({
  shovel:bake((g,{ rod,box,ball })=>{ rod(g,'#e0a04a',[0,-.18,0],[0,.72,0],.019); rod(g,'#ee4b3a',[-.075,-.18,0],[.075,-.18,0],.020); const b=shine(box(g,'#b9bccb',0,.86,0,.20,.27,.022,.01),.6); b.rotation.x=.12; ball(g,'#8d8b93',0,.90,.035,.085,.10,.04); }),
  camera:bake((g,{ box,disc })=>{ shine(box(g,'#2f323f',0,0,0,.17,.115,.075,.02),.4); box(g,'#c9ccd8',0,.066,0,.10,.022,.06,.008); const l=shine(disc(g,'#11131c',0,-.004,.06,.040,.06,.036,18),1); l.rotation.x=Math.PI/2; const e=shine(disc(g,'#6f9be0',0,-.004,.092,.026,.006,.026,16),1); e.rotation.x=Math.PI/2; }),
  rock:bake((g,{ ball })=>{ ball(g,'#b9b6c4',0,0,0,.095,.075,.085); ball(g,'#a29fb0',.04,.03,.02,.06,.05,.06); }),
  castle:bake((g,{ disc,lathe,rod,box })=>{ const S='#c4c1cd', D='#aeabba'; disc(g,D,0,.05,0,.52,.12,.44,26); disc(g,S,0,.20,0,.23,.26,.19,22); for (let i=0; i<4; i++) { const a=i*1.571+.5; disc(g,S,Math.cos(a)*.33,.17,Math.sin(a)*.33,.115,.20,.092,16); disc(g,D,Math.cos(a)*.33,.33,Math.sin(a)*.33,.100,.13,.004,16); } disc(g,D,0,.42,0,.205,.20,.005,20); const b=lathe(g,'#2f86e6',[[0,.0],[.105,0],[.145,.24],[.155,.25],[.135,.25],[.10,.03]],22); b.position.set(.66,.0,.16); box(g,S,.66,.20,.16,.17,.05,.17,.02); }),
});
const parasol=()=>{ const g=bake((q,{ rod })=>{ rod(q,'#e9e6ef',[0,0,0],[0,2.34,0],.028); }), P=[], C=[], N=[], n=12; const at=(i,v)=>{ const a=i/n*Math.PI*2, r=1.25*Math.sin(v*1.15)/Math.sin(1.15); return [Math.cos(a)*r,2.27-.52*(1-Math.cos(v*1.15))/(1-Math.cos(1.15))-(v>.99?.03*(i%2):0),Math.sin(a)*r]; };
  for (let i=0; i<n; i++) for (let j=0; j<3; j++) for (const [a,b] of (j?[[0,0],[1,1],[0,1],[0,0],[1,0],[1,1]]:[[0,0],[1,1],[0,1]])) { const p=at(i+a,(j+b)/3); P.push(...p); const l=Math.hypot(p[0],.9,p[2]); N.push(p[0]/l,.9/l,p[2]/l); C.push(...(i%4<2?[1,1,1]:[-1,-1,-1])); }
  for (const [x,z] of [[-.45,-.95],[.45,.95],[.45,-.95],[-.45,-.95],[-.45,.95],[.45,.95]]) { P.push(x+.55,.035,z+.1); N.push(0,1,0); C.push(...(Math.abs(z)>0?[-1,-1,-1]:[1,1,1])); }
  const out=new THREE.BufferGeometry(), put=(k,a)=>{ const b=g.index?g.toNonIndexed():g; out.setAttribute(k,new THREE.Float32BufferAttribute([...b.attributes[k].array,...a],3)); }; put('position',P); put('normal',N); put('color',C); return out; };

// De eersten zijn nog te tellen: elk schuift een stukje op tot niemand achter een ander verdwijnt, en zeker niet wie op de grond ligt.
{ const wide=j=>j===3||j===10?.95:j===11?.8:.42, flat=j=>j===3||j===10, seen=[], p=V(), at=(x,z)=>x*9/(9-z);
  for (let i=0; i<NEAR; i++) { spot(i,p); const j=poseOf(i), w=wide(j), low=flat(j); let best=null, least=1e9;
    for (let a=-16; a<=16; a++) for (let b=-6; b<=8; b++) { const x=p.x+a*.1, z=p.z+b*.1; let cost=.35*Math.hypot(a*.1,b*.1)+.06*Math.abs(x);
      for (const q of seen) { const near=Math.hypot(x-q.x,(z-q.z)*1.2), over=Math.max(0,(w+q.w-Math.abs(at(x,z)-at(q.x,q.z)))/(2*Math.min(w,q.w))), back=z<q.z?low:q.low; cost+=Math.min(1,over)*(back?3:z<q.z===low&&low!==q.low?.3:1)+(near<(w+q.w)*.9?4:0); }
      if (cost<least) { least=cost; best=[x,z]; } }
    HOME[i]=best; seen.push({ x:best[0],z:best[1],w,low }); if (i===1) seen.push({ x:best[0]-.9,z:best[1]+.8,w:.4,low:true }); } }
export function moonBeach(root,kit) {
  const scene=root.parent, plain=kit.group(root), space=kit.group(root); space.visible=false; scene.background=null; scene.fog=null;
  const u={ uGrit:{ value:grit() },uTime:{ value:0 },uTrod:{ value:0 } }, [,sun]=scene.children.filter(o=>o.isLight);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0005; sun.shadow.normalBias=.025; sun.shadow.radius=1.6; scene.add(sun.target);
  dome(root,SKY,u); dust(plain,u); const prints=footprints(plain,NEAR,spot), people=troupe(plain,NEAR), cards=crowdCards(root,MOST), cover=veil(root,[.02,.02,.05]), earth=planet(root,{ sun:V(-.55,.35,.60).normalize() });
  const T=things(), hard=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.6 }), held={}; for (const [k,g] of Object.entries(T)) { const m=new THREE.InstancedMesh(g,hard,k==='castle'?1:4); m.count=0; m.frustumCulled=false; m.castShadow=m.receiveShadow=true; plain.add(m); held[k]=m; }
  const shade=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.8,side:2 }); shade.onBeforeCompile=s=>{ s.vertexShader=s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n#ifdef USE_INSTANCING_COLOR\nvColor.rgb=color.r<0.?instanceColor.rgb:color.rgb;\n#endif'); };
  const SPOTS=420, umbrellas=new THREE.InstancedMesh(parasol(),shade,SPOTS), pools=new THREE.InstancedMesh(new THREE.CircleGeometry(1,12).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ color:'#08080f',transparent:true,opacity:.80,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2 }),SPOTS); for (const m of [umbrellas,pools]) { m.count=0; m.frustumCulled=false; plain.add(m); }
  const o=new THREE.Object3D(), P=V(), a=V(), b=V(), slope=Math.hypot(SUN.x,SUN.z)/SUN.y, way=V(-SUN.x,0,-SUN.z).normalize(); const beach=Array.from({ length:SPOTS },(_,i)=>{ const q=spot(46+i*i*.035+i*6.5,V()); q.x+=.75; q.z-=.55; q.y=land(q.x,q.z); return q; });
  beach.forEach((q,i)=>{ umbrellas.setColorAt(i,TINTS[i*5%8]); });
  // De eersten passen altijd precies in beeld, met het zandkasteel erbij; een menigte mag over de rand lopen.
  const FIRST=Array.from({ length:NEAR },(_,i)=>spot(i,V())), frame=(k,view)=>{ let lo=0, hi=0, D=0; const m=Math.min(k,NEAR), add=(x,z)=>{ D=Math.max(D,(Math.abs(x-(lo+hi)/2)+.88)/view+z); }; for (let i=0; i<m; i++) { lo=Math.min(lo,FIRST[i].x-(i===1?1.1:0)); hi=Math.max(hi,FIRST[i].x); } for (let i=0; i<m; i++) { add(FIRST[i].x,FIRST[i].z); if (i===1) add(FIRST[1].x-.9,FIRST[1].z+.8); } const w=smooth(NEAR*.8,NEAR*4,k), R=spread(k)*1.2; return [mix((lo+hi)/2,0,w),mix(D,(R*mix(1,.74,smooth(50,1600,k))+.9)/view+R*.2,w)]; };
  const st={ l:-1,now:0,mid:0,D:8.5,k:1 }, eye=V(), look=V(), dir=V(), up=V(); let n=0, first=true, drawn=-1, key=-1, globe=null, ball=null, wide=1;
  viewfinder(scene,w=>{ wide=w; const narrow=smooth(1.15,.6,w), W=Math.max(w,.62);
    if (space.visible) return { eye:eye.set(0,0,8),look:look.set(mix(.18,.04,narrow),.02,0),half:.198*Math.max(1,1.02/w),near:.5,far:60 };
    const l=Math.max(0,st.l), calm=st.l<0?-st.l:0, H=.30, [a,b]=n?frame(Math.min(n,MOST),H*W):[0,8.5]; st.mid+=(a-st.mid)*st.k; st.D+=(Math.max(5,b)-st.D)*st.k; st.k=0; const D=st.D, tilt=mix(table(l,[[0,.07],[.5,.14],[1.1,.22],[2,.225],[4,.25]]),.10,calm), h=.95+D*Math.sin(tilt), aim=mix(table(l,[[0,1.10],[.6,.95],[1.1,.55],[2,-.9],[3,-4.5],[3.6,-9]]),1.6,calm);
    eye.set(st.mid,h,D*Math.cos(tilt)); look.set(eye.x,aim,0);
    // De aarde hangt altijd boven de horizon, rechts in beeld.
    dir.copy(look).sub(eye).normalize(); up.set(0,1,0).addScaledVector(dir,-dir.y).normalize(); const far=300, half=mix(H,H*1.25,narrow); earth.all.position.copy(eye).addScaledVector(dir,far).addScaledVector(up,far*half*mix(.60,.72,narrow)); earth.all.position.x+=far*half*Math.min(w,1.5)*mix(.60,.50,narrow); earth.all.scale.setScalar(far*half*.155);
    earth.all.updateMatrixWorld(true); return { eye,look,half,near:.3,far:900 }; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#8fa8ff',warm:(r,cam)=>cards.bake(r,TINTS),
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const q of scene.children) if (q.isSprite) q.visible=false; }
      u.uTime.value=t; const lg=n?Math.log10(n):-1, l=st.l+=(lg-st.l)*glide(dt,2.6); if (Math.abs(lg-st.l)<.0008) st.l=lg; st.k=Math.max(st.k,glide(dt,2.6)); const where=cover(n&&lg>=GLOBE?1:0,dt); plain.visible=!where; space.visible=!!where; if (key!==where) { key=where; drawn=-1; st.now=0; cards.mode(where?space:plain,where); }
      earth.u.uTime.value=t; earth.all.rotation.set(.35,t*.02+2.5,.2);
      if (where) { // de hele maan vol
        ball??=moonGlobe(space,u); globe??=Array.from({ length:FULL },(_,i)=>{ const y=1-2*(i+.5)/FULL, r=Math.sqrt(1-y*y), q=i*2.399963+rnd(i*3.3)*.04, p=V(Math.cos(q)*r,y,Math.sin(q)*r); p.order=.5-.5*p.dot(V(-.25,.25,.94).normalize())+.30*(Math.sin(p.x*5.1+1)*Math.sin(p.y*4.3+2)*Math.sin(p.z*4.7+.5))+.05*(rnd(i*1.7)-.5); return p; });
        const spin=.10*Math.sin(t*.10); ball.rotation.set(.1,spin,0); cards.turn(ball.quaternion); earth.all.position.set(1.62,1.02,-3.4); earth.all.scale.setScalar(.34);
        if (Math.abs(l-drawn)>.002) { drawn=l; const part=table(l,[[3.5,.05],[5.6,.66],[6.1,1.3]]), size=table(l,[[3.5,.040],[6,.047],[7.5,.072],[9,.112]]), pile=table(l,[[6,0],[7.5,.10],[9,.30]]); let c=0; globe.forEach((p,i)=>{ if (p.order>part) return; const h=1+pile*rnd(i*9.7)*(.55+.45*Math.sin(p.x*4+1)*Math.sin(p.y*5))-.004; cards.put(c++,p.x*h,p.y*h,p.z*h,size*(.85+.3*rnd(i*4.1)),poseOf(i+20),.82+.25*rnd(i*6.3)); });
          const loose=Math.floor(table(l,[[6.6,0],[9,46]])); for (let i=0; i<loose; i++) { const q=i*2.4+.4, r=1.42+.42*rnd(i*3.1); cards.put(c++,Math.cos(q)*r,Math.sin(q)*r*.86,.5*(rnd(i*5)-.5),.10+.05*rnd(i*7),[11,1,15,7][i%4],1); } cards.show(c); }
        return; }
      const want=Math.min(n,MOST), span=Math.max(1.2,want*.18), goal=want?want+span:0; if (st.now>goal) st.now=goal; st.now+=(goal-st.now)*glide(dt,2.4)+(dt?Math.min(goal-st.now,dt*3):0); if (goal-st.now<.02) st.now=goal; const count=Math.min(want,Math.ceil(st.now)), fall=i=>clamp((st.now-i)/span);
      u.uTrod.value=want?spread(st.now)*1.15:0;
      // De eersten bewegen echt; de rest staat op kaartjes die van hetzelfde model zijn gemaakt.
      const real=Math.min(count,NEAR), used={ shovel:0,camera:0,rock:0,castle:0 }, give=(k,p,q)=>{ const m=held[k]; if (used[k]>=m.instanceMatrix.count) return; o.position.copy(p); o.quaternion.copy(q); o.scale.setScalar(1); o.updateMatrix(); m.setMatrixAt(used[k]++,o.matrix); };
      for (let i=0; i<real; i++) { spot(i,P); const k=fall(i), e=1-k, j=poseOf(i), ph=rnd(i*6.1)*6.28, pose=POSES[j](t*(.85+.3*rnd(i*2.2))+ph), yaw=(i?FACE[j]+.35*(rnd(i*8.3)-.5):.10)+.10*Math.sin(t*.4+ph)*(pose.sit?0:1); people.put(i,P.x,P.y+5*e*e,P.z,yaw,pose,TINTS[i*3%8]); const [hr,hl]=people.hands;
        if (pose.hold==='shovel') { a.copy(hl).sub(hr).normalize(); o.quaternion.setFromUnitVectors(b.set(0,1,0),a); give('shovel',hr,o.quaternion); if (i===1) { o.rotation.set(0,.4,0); b.copy(P).add(a.set(Math.sin(yaw)*1.25,0,Math.cos(yaw)*1.25)); b.y=land(b.x,b.z)+5*e*e; give('castle',b,o.quaternion); } }
        if (pose.hold==='camera') { o.rotation.set(0,yaw,0); give('camera',a.copy(hr).lerp(hl,.5).add(b.set(Math.sin(yaw)*.03,.045,Math.cos(yaw)*.03)),o.quaternion); }
        if (pose.hold==='rock') { o.rotation.set(0,t*.5,0); give('rock',a.copy(hr).add(b.set(0,.08,0)),o.quaternion); } }
      people.show(real); for (const [k,m] of Object.entries(held)) { m.count=used[k]; m.visible=m.count>0; m.instanceMatrix.needsUpdate=true; } prints.count=real*prints.each; prints.visible=real>0;
      if (drawn!==st.now) { const from=drawn<0||st.now<drawn?NEAR:Math.max(NEAR,Math.floor(drawn-span)-1); for (let i=from; i<count; i++) { spot(i,P); const e=1-fall(i); cards.put(i-NEAR,P.x,P.y+4*e*e,P.z,.90+.16*rnd(i*9.1),poseOf(i),.88+.18*rnd(i*4.4)); } cards.show(Math.max(0,count-NEAR)); drawn=st.now;
        const k=Math.min(SPOTS,Math.max(0,Math.floor((st.now-46)/7))); let c=0; for (; c<k&&spread(46+c*c*.035+c*6.5)<spread(st.now)*1.02; c++) { const q=beach[c]; o.position.copy(q); o.rotation.set(.10*Math.sin(c*3),c*1.7,.12*Math.cos(c*2)); o.scale.setScalar(.95+.2*rnd(c*3)); o.updateMatrix(); umbrellas.setMatrixAt(c,o.matrix); o.position.addScaledVector(way,1.95*slope); o.position.y=land(o.position.x,o.position.z)+.05; o.rotation.set(0,Math.atan2(-way.z,way.x),0); o.scale.set(1.25*1.25,1,1.15); o.updateMatrix(); pools.setMatrixAt(c,o.matrix); } for (const m of [umbrellas,pools]) { m.count=c; m.visible=c>0; m.instanceMatrix.needsUpdate=true; } }
      const r=Math.min(9.5,2.6+spread(Math.min(Math.max(st.now,1),NEAR))*1.25), c=sun.shadow.camera; if (Math.abs(c.right-r)>.05) { Object.assign(c,{ left:-r,right:r,top:r,bottom:-r,near:1,far:60 }); c.updateProjectionMatrix(); }
      sun.castShadow=true; sun.target.position.set(.6,.6,-.4); sun.position.copy(SUN).multiplyScalar(30).add(sun.target.position); mood(root,{ sky:.62,skyColor:'#8fa2e8',groundColor:'#8b8798',key:4.3,keyColor:'#fff4e2',rim:.9,rimColor:'#7fa6ff' });
    } };
}
moonBeach.pieces=PARTS;
