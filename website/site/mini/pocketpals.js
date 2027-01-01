/* Wezentjes uit een spelcomputer. Precies zoveel als de gok klimmen uit het schermpje de kinderkamer in.
   Eerst is er één verlegen wezentje, dan is de vloer vol, dan de straat, en ten slotte de hele aarde. Alle wezentjes en de spelcomputer zijn zelf bedacht. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { dome, grit } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { planet, veil } from './planetball.js';
import { crowd, felt, pals } from './roompals.js';
import { DUSK, LAMP, SCREEN, handheld, lamplit, ninetiesRoom, roomSpots } from './ninetiesroom.js';
import { FRONT, LAYER, PORTAL, RISE, duskStreet, streetSpots, surface } from './duskstreet.js';

const MAX=12000, MODELS=40, STREET=3.26, SPACE=6.4, GLOBE=8000, mix=(a,b,k)=>a+(b-a)*k, table=(x,rows)=>{ let i=1; while (i<rows.length-1&&rows[i][0]<x) i++; const [a,p]=rows[i-1], [b,q]=rows[i], k=clamp((x-a)/(b-a)); return p+(q-p)*k; };
const TILT=.50, STANDS=V(0,.17,3.75), kindOf=i=>[1,0,5,3,2,4,6][i<14?i%7:Math.floor(rnd(i*2.7+.4)*7)];

export function pocketPals(root,kit) {
  const scene=root.parent, home=kit.group(root), road=kit.group(root), space=kit.group(root); road.visible=space.visible=false; scene.background=null; scene.fog=null;
  const u={ uGrit:{ value:grit() },uTime:{ value:0 },uSpace:{ value:0 },uLamp:{ value:new THREE.Vector4(LAMP.x,LAMP.y,LAMP.z,11.5) },uGlow:{ value:0 },uGlowAt:{ value:V() },uGlowTo:{ value:V(0,.2,1).normalize() },uGlowC:{ value:new THREE.Color('#54f0cf') } };
  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02; sun.shadow.radius=3; scene.add(sun.target);
  dome(root,DUSK,u); const room=ninetiesRoom(home,u), game=handheld(home,u,room.paint), cover=veil(root,[.10,.09,.24]); game.all.position.copy(STANDS); game.all.rotation.set(-TILT,0,0); game.all.updateMatrix();
  const screen=SCREEN.clone().applyMatrix4(game.all.matrix), faces=V(0,Math.sin(TILT),Math.cos(TILT)); u.uGlowAt.value.copy(screen); u.uGlowTo.value.copy(faces);
  const cards=crowd(root,MAX), fur=lamplit(felt(),u), o=new THREE.Object3D(), up=V(0,1,0); lamplit(cards.material,u); cards.sway.uTime=u.uTime;
  const models=pals().map(g=>{ const m=new THREE.InstancedMesh(g,fur,MODELS); m.count=0; m.frustumCulled=false; m.receiveShadow=true; home.add(m); return m; }), spots=roomSpots(); let street=null, skin=null, block=null, earth=null, globe=null;
  const st={ l:-1,on:0,now:0 }, eye=V(), look=V(), at=V(), turn=new THREE.Quaternion(); let n=0, first=true, drawn=-1, key='';
  viewfinder(scene,wide=>{ const narrow=smooth(1.2,.62,wide), fit=Math.max(.80,1/wide);
    if (space.visible) return { eye:eye.set(0,0,8),look:look.set(mix(.22,.05,narrow),0,0),half:mix(.200,.226,narrow)*Math.max(1,1/wide),near:.5,far:60 };
    if (road.visible) { const k=smooth(3.2,5.8,st.l), D=mix(22,31,k); return { eye:eye.set(-4.5,mix(4.6,13.5,k),FRONT+D),look:look.set(mix(.5,0,narrow),mix(3.7,4.6,k),FRONT),half:mix(5.6,8.4,k)/D*Math.max(1,.82/wide),near:.5,far:400 }; }
    const r=n||st.l>-.9?table(st.l,[[-1,4.3],[0,1.8],[1,3.0],[2,5.0],[2.6,7.6],[3.3,12.0]]):5.2, D=6.5+r*1.75, a=mix(.30,.42,smooth(1,3.2,st.l))-.10*smooth(0,-1,st.l), s=-.16; return { eye:eye.set(Math.sin(s)*Math.cos(a)*D+.3,.8+Math.sin(a)*D,3.2+Math.cos(s)*Math.cos(a)*D),look:look.set(.15,mix(.66,1.9,smooth(.3,3,st.l))+1.6*smooth(0,-1,st.l),3.2-.16*r),half:r/D*fit,near:.3,far:120 }; });
  // Een wezentje springt met een boog uit het licht naar zijn eigen plek.
  const fly=(x,y,z,k,from,high)=>{ const e=1-k; return at.set(mix(from.x,x,1-e*e),mix(from.y,y,k)+4*k*e*high,mix(from.z,z,1-e*e)); };
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#8f8ff0',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const q of scene.children) if (q.isSprite) q.visible=false; }
      u.uTime.value=t; const lg=n?Math.log10(n):-1, go=(k,to,v)=>{ st[k]+=(to-st[k])*glide(dt,v); if (Math.abs(to-st[k])<.0008) st[k]=to; return st[k]; }, l=go('l',lg,2.6), where=cover(n?lg>=SPACE?2:lg>=STREET?1:0:0,dt); home.visible=where===0; road.visible=where===1; space.visible=where===2; u.uSpace.value=where===2?1:0; if (key!==where) { key=where; drawn=-1; st.now=0; cards.fresh(); (where===2?space:root).add(cards.mesh); }
      const shadow=(x,y,z,s,dir,far)=>{ sun.castShadow=true; sun.target.position.set(x,y,z); sun.position.copy(dir).multiplyScalar(far).add(sun.target.position); cards.sway.uSunAt.value.copy(dir); const c=sun.shadow.camera; if (c.right!==s) { Object.assign(c,{ left:-s,right:s,top:s,bottom:-s,near:1,far:far*2 }); c.updateProjectionMatrix(); } };
      const pop=(list,want,from,high,size,near)=>{ const span=Math.max(1.5,want*.16), goal=want?want+span:0; if (st.now>goal) st.now=goal; st.now+=(goal-st.now)*glide(dt,2.6)+(dt?Math.min(goal-st.now,dt*3):0); if (goal-st.now<.02) st.now=goal; if (drawn===st.now) return; const count=Math.min(want,Math.ceil(st.now)), begin=drawn<0||st.now<drawn?0:Math.max(0,Math.floor(drawn-span)-1);
        for (let i=Math.min(begin,count); i<count; i++) { const k=clamp((st.now-i)/span), [x,y,z]=list[i], p=k<1?fly(x,y,z,k,from,high):at.set(x,y,z), s=size*(.88+.24*rnd(i*9.1))*smooth(0,.35,k); cards.put(i,p.x,p.y,p.z,near&&i<MODELS?-s:s,kindOf(i),i*3%5,.88+.22*rnd(i*4.4)); } cards.show(count); drawn=st.now; };
      if (where===2) { // de hele aarde vol
        if (!earth) { earth=planet(space,{ sun:V(-.62,.50,.60).normalize() }); globe=Array.from({ length:GLOBE },(_,i)=>{ const y=1-2*(i+.5)/GLOBE, r=Math.sqrt(1-y*y), a=i*2.399963+rnd(i*3.3)*.05; return V(Math.cos(a)*r,y,Math.sin(a)*r); }); }
        const k=smooth(SPACE-.4,9,l), size=mix(.050,.105,k); if (Math.abs(size-drawn)>.0004) { drawn=size; globe.forEach((p,i)=>cards.put(i,p.x*.998,p.y*.998,p.z*.998,size*(.8+.4*rnd(i*9.1)),kindOf(i+20),i*3%5,.95+.2*rnd(i*4.4),p)); cards.show(GLOBE); }
        earth.u.uTime.value=t; earth.all.position.set(-.10,-.05,0); earth.all.rotation.set(.22,t*.07+2.2,.12); cards.mesh.position.copy(earth.all.position); cards.mesh.rotation.copy(earth.all.rotation); cards.sway.uLean.value.set(0,1.6,.1).applyQuaternion(turn.copy(earth.all.quaternion).invert());
        space.add(game.all); game.all.scale.setScalar(.34); game.all.position.set(1.06,-1.28+.03*Math.sin(t*.7),.55); game.all.rotation.set(-.15,-.62,-.20+.04*Math.sin(t*.5)); game.on.value=1; u.uLamp.value.w=0; u.uGlow.value=0; sun.castShadow=false; sun.target.position.set(0,0,0); sun.position.set(-31,25,30); mood(root,{ sky:1.3,skyColor:'#a9aef0',groundColor:'#4a3f80',key:4.4,keyColor:'#fff0dc',rim:1.0,rimColor:'#8fa8ff' }); return; }
      cards.mesh.position.set(0,0,0); cards.mesh.rotation.set(0,0,0); cards.sway.uLean.value.set(0,0,0);
      if (where===1) { // de straat
        if (!block) { block=duskStreet(road,room.paint); street=streetSpots(MAX); skin=surface(); } u.uLamp.value.w=0; u.uGlow.value=0;
        if (n<=MAX&&l<4.10) pop(street,Math.min(n,MAX),PORTAL,2.2,.60,false);
        else if (Math.abs(l-drawn)>.002) { drawn=l; const P=table(l,[[4.0,21],[4.5,25],[5.2,33],[6.4,50]]); let i=0; for (const [x,z,p] of skin) { const h=Math.min(table(l,[[4,7],[6.4,8.8]]),(P-p)/RISE); if (h<0) continue; for (let j=0; j<(z<FRONT+4?4:2)&&i<MAX; j++) if (h-j*LAYER>=0) cards.put(i,x+j*.3,h-j*LAYER+.02,z-j*.1,.60*(.88+.24*rnd(i*9.1)),kindOf(i),i*3%5,(j?.72:1)*(.88+.22*rnd(i*4.4))),i++; } cards.show(i); }
        const d=V(-.62,.50,.60).normalize(); shadow(0,1,0,24,d,50); mood(root,{ sky:1.25,skyColor:'#8f94ea',groundColor:'#4a4068',key:2.3,keyColor:'#ffb48c',rim:.6,rimColor:'#7f8cff' }); return; }
      // De kamer.
      if (game.all.parent!==home) { home.add(game.all); game.all.scale.setScalar(1); game.all.position.copy(STANDS); game.all.rotation.set(-TILT,0,0); } u.uLamp.value.w=11.5; game.on.value=go('on',n?1:0,n?5:3); u.uGlow.value=st.on*(1.25+.10*Math.sin(t*2.1)+.07*Math.sin(t*5.3)); const want=Math.min(n,spots.length); pop(spots,want,screen,1.1,.54,true);
      // De eersten zijn echte modellen, die wiebelen en springen.
      const shown=models.map(()=>0), span=Math.max(1.5,want*.16); for (let i=0; i<Math.min(MODELS,want,Math.ceil(st.now)); i++) { const k=clamp((st.now-i)/span), [x,y,z]=spots[i], j=kindOf(i), ph=rnd(i*6.1)*6.28, shy=n===1, p=k<1?fly(x,y,z,k,screen,1.1):at.set(x,y,z), s=(shy?.68:.54)*(.88+.24*rnd(i*9.1))*smooth(0,.35,k), w=t*(1.9+ph*.16)+ph, hop=Math.max(0,Math.abs(Math.sin(w))-.35)*.30*(shy?.25:1)*(k<1?0:1);
        o.position.set(p.x,p.y+hop*s,p.z); o.rotation.set(shy?.10:0,shy?.12+.30*Math.sin(t*.8):(rnd(i*4.9)-.5)*1.1+.2*Math.sin(t*.7+ph)-x*.05,.07*Math.sin(t*1.7+ph*3)); const q=1+hop*.25; o.scale.set(s/Math.sqrt(q),s*q,s/Math.sqrt(q)); o.updateMatrix(); models[j].setMatrixAt(shown[j]++,o.matrix); } models.forEach((m,j)=>{ m.count=shown[j]; m.visible=shown[j]>0; m.instanceMatrix.needsUpdate=true; });
      const r=table(l,[[-1,4.6],[1,5],[2,8],[3.3,19]]); shadow(0,0,3.2-.16*r,r,V(-.76,.50,.34).normalize(),40);
      mood(root,{ sky:.95,skyColor:'#7d86e6',groundColor:'#54386a',key:5.2,keyColor:'#ffb773',rim:.75,rimColor:'#8a7cff',}); } };
}
