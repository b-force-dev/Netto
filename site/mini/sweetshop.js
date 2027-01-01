/* Een aangebeten chocoladereep die met de gok meegroeit: een kruimel in de kaken van een mier,
   een reep op de marmeren toonbank van een snoepwinkel, een gevaarte op straat voor de deur, en ten slotte Mars zelf als bonbon. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { grit, lens } from './optics.js';
import { ant, bar, bonbon, chunk, crumb, treat, wrapper } from './caramelbar.js';
import { plate, shop, street } from './candystreet.js';

const mix=(a,b,k)=>a+(b-a)*k, DOOR=4.72, SKY=8.66, CRUMB=4, ROOM=9.8;
// Lengte in cm. Tussen 5 en 500 gram staat de camera stil en groeit de reep; ernaast liggen alleen brokken zonder vaste maat, zodat geen enkel gewicht 'klopt'.
const SPAN=[[.55,3.9],[1.7,9.2],[2.7,19.6],[3.3,43],[4,76],[DOOR,106]], long=l=>{ if (l>=DOOR) return 2.83*10**(l/3); let i=1; while (SPAN[i][0]<l) i++; const [a,p]=SPAN[i-1], [b,q]=SPAN[i]; return p*(q/p)**((l-a)/(b-a)); };
let made;
export function sweetshop(root,kit,item) {
  const scene=root.parent, U={ uGrit:{ value:grit() },uOut:{ value:0 } }; made??={ bar:bar(),crumb:crumb(),ant:ant(),chunk:chunk(),sleeve:wrapper(true),pack:wrapper(false) };
  mood(root,{ sky:1.15,key:3.1,rim:.55,skyColor:'#f2fbff',groundColor:'#d9c8b4',keyColor:'#fff0d2',rimColor:'#cfeaff' }); const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.radius=3; root.add(sun.target); scene.background=new THREE.Color('#b9ded3');
  const inside=shop(root,U), outside=street(root,U), globe=bonbon(root,U), skin=treat(U);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(330,62),new THREE.MeshStandardMaterial({ map:plate('SWEETS'),roughness:.6 })); sign.position.set(0,374,-636); outside.group.add(sign);
  const treatBox=new THREE.Group(); root.add(treatBox); const whole=new THREE.Mesh(made.bar,skin), bit=new THREE.Mesh(made.crumb,skin); for (const m of [whole,bit]) { m.castShadow=m.receiveShadow=true; root.add(m); } treatBox.add(whole);
  // Kruimels bij de hap, die met de reep meegroeien.
  const bits=new THREE.InstancedMesh(made.crumb,skin,13), o=new THREE.Object3D(); for (let i=0; i<13; i++) { const s=.010+.030*rnd(i+4)**2; o.position.set(.37+.17*rnd(i*1.7+2),s*.32,.02+(rnd(i*2.3)-.5)*.44); if (Math.abs(o.position.z-.036)<.07&&o.position.x<.46) o.position.x+=.10; o.rotation.set(rnd(i)*6,rnd(i+1)*6,0); o.scale.setScalar(s); o.updateMatrix(); bits.setMatrixAt(i,o.matrix); } bits.castShadow=bits.receiveShadow=true; bits.frustumCulled=false; treatBox.add(bits);
  // Om de reep een opengescheurde wikkel; zonder gok ligt hij er ingepakt, met zijn punt naar je toe en het andere eind in de brokken: zo zie je geen lengte.
  const foil=new THREE.MeshStandardMaterial({ vertexColors:true,side:2,roughness:.34,metalness:.28,emissive:'#3a0a0c' }), sleeve=new THREE.Mesh(made.sleeve,foil), pack=new THREE.Mesh(made.pack,foil); for (const m of [sleeve,pack]) m.castShadow=m.receiveShadow=true; treatBox.add(sleeve); root.add(pack); pack.rotation.y=-2.05; pack.position.set(2.2,0,-1.6);
  const LUMPS=34, lumps=new THREE.InstancedMesh(made.chunk,skin,LUMPS), heap=Array.from({ length:LUMPS },(_,i)=>{ const loose=i>25, r=3.9*Math.sqrt(rnd(i*3+1)), a=rnd(i*3+2)*Math.PI*2, size=loose?.8+1.3*rnd(i+40):1.7+2.1*rnd(i+40); return loose?[[-8.6,-7.4,8.9,7.6,-5.4,9.6,1.2,-9.8][i-26],0,[3.6,5.2,1.8,-2.2,-8.5,-6,-10.5,-3.2][i-26],size]:[5.6+r*Math.cos(a)*1.15,2.5*(1-r/4)*rnd(i+70),-8+r*Math.sin(a),size]; }); lumps.castShadow=lumps.receiveShadow=true; lumps.frustumCulled=false; root.add(lumps); let pushed=0;
  const spread=k=>{ if (Math.abs(k-pushed)<.002) return; pushed=k; heap.forEach(([x,y,z,q],i)=>{ o.position.set(x*k,y+q*.22,z*k); o.rotation.set((rnd(i+5)-.5)*(y>.3?1.2:.3),rnd(i+6)*6,(rnd(i+7)-.5)*(y>.3?1.2:.3)); o.scale.setScalar(q); o.updateMatrix(); lumps.setMatrixAt(i,o.matrix); }); lumps.instanceMatrix.needsUpdate=true; };
  const bug=new THREE.Mesh(made.ant,matte({ roughness:.5 })); bug.castShadow=true; root.add(bug);
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ a:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float a; void main(){ gl_FragColor=vec4(1.,.98,.92,a); }' })); flash.frustumCulled=false; flash.renderOrder=99; root.add(flash);

  const view=lens(scene,item,{ near:.5,far:4000,room:.95 }), P=V(), KEY=V(-.50,.78,.44).normalize();
  let n=0, first=true, joy=0; const s={ l:0,on:0 };
  return { width:6,height:5,dir:[0,.6,1],look:[0,0,0],party:2,
    set(v,real) { n=v; if (real&&v===item.truth) joy=1; }, rest() { joy=0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), go=(k,to,v)=>{ s[k]+=(to-s[k])*glide(dt,v); if (Math.abs(to-s[k])<.002) s[k]=to; }; go('l',lg,4); go('on',n?1:0,5); joy=Math.max(0,joy-dt*.5);
      const l=s.l, move=Math.abs(lg-l)>.004, gate=d=>Math.exp(-(((l-d)/.13)**2)), a=move?Math.max(gate(DOOR),gate(SKY)):0; flash.material.uniforms.a.value=a; flash.visible=a>.01;
      const far=l>SKY, out=l>DOOR&&!far, len=long(l)*s.on, tiny=smooth(Math.log10(CRUMB+.7),Math.log10(CRUMB+.3),l)*s.on; inside.group.visible=!out&&!far; inside.front.group.visible=false; outside.group.visible=out; globe.group.visible=far; U.uOut.value=out?1:0; view.used=0;
      const slim=smooth(1.15,.72,view.wide);
      if (far) { whole.visible=bit.visible=bits.visible=bug.visible=sleeve.visible=pack.visible=lumps.visible=false; globe.show(smooth(SKY-.12,8.98,l),t); view.near=.1; view.far=50; view.turn=0; view.tilt=.06; for (let i=0; i<10; i++) { const q=i/10*Math.PI*2; view.put(Math.cos(q)*1.06,Math.sin(q)*1.06,0); } if (slim<.6) { view.put(-1.62,.7,.15); view.put(1.62,-.6,-.2); } return; }

      // De reep: schuin naar de camera, en hoe groter hoe rechter.
      const yaw=mix(mix(-.50,-.86,slim),mix(-.36,-.44,slim),smooth(2.8,4.5,l)), grow=len*(1+.03*Math.sin(joy*9)*joy); whole.visible=bits.visible=sleeve.visible=s.on>.01&&tiny<.98; pack.visible=s.on<.99&&!out; pack.scale.setScalar(11.5*Math.max(.001,1-s.on)); lumps.visible=!out&&tiny<.5; if (lumps.visible) spread(Math.max(1,len/17)); treatBox.scale.setScalar(Math.max(.001,grow*(1-tiny))); treatBox.rotation.y=out?mix(-.66,-.36,smooth(6.2,8.2,l)):yaw; treatBox.position.set(0,0,0);
      const size=.78*Math.cbrt(Math.max(1,10**l))*1.32; bit.visible=tiny>.02; bug.visible=tiny>.02; const step=t*7, bob=.02*Math.abs(Math.sin(step*.5)), walk=.35*Math.sin(t*.22);
      // De mier: draagt de kruimel hoog, of kijkt van een afstandje toe.
      const near=len*.5+1.6; if (tiny>.02) { bug.position.set(-.35+walk,bob,0); bug.rotation.set(0,mix(-.55,-.75,slim),.10+.015*Math.sin(step)); } else { const q=s.on?1:0; bug.position.set(mix(-13.5,-len*.16,q),bob,mix(14,len*.48+1.3,q)); bug.rotation.set(0,mix(.55,.35,q),.05); } bug.scale.setScalar(1.15);
      if (bit.visible) { P.set(.50,.62,0).applyEuler(bug.rotation).multiplyScalar(1.15).add(bug.position); bit.scale.setScalar(size*tiny); bit.position.copy(P).add(P.set(.12*size,.30*size,0)); bit.rotation.set(.15,.5,.12+.03*Math.sin(step*.5)); }

      // Kader rond de reep; hoe zwaarder, hoe kleiner al het andere.
      const w=s.on?Math.max(tiny>.5?1.5:2.0,len*.5):0, c=Math.cos(treatBox.rotation.y), q=Math.abs(Math.sin(treatBox.rotation.y)); view.turn=.03*Math.sin(t*.15); const hall=smooth(5.4,7.4,l);
      if (out) { const R=len*.5; view.tilt=mix(.30,.135,smooth(4.7,6.6,l)); view.near=Math.max(4,len*.05); view.far=40000; view.put(-R*c-len*.05,0,len*.2); view.put(R*c+len*.05,0,len*.2); view.put(0,0,R*q+len*.24); view.put(0,Math.max(len*.36,mix(60,mix(520,700,slim),hall)),-len*.1); if (hall>.3) { const e=mix(200,mix(760,330,slim),hall); view.put(-e,300,-640); view.put(e,300,-640); } }
      else if (tiny>.5) { view.tilt=mix(.34,.40,slim); view.near=.2; view.far=3000; view.put(-w*c*1.95,0,w*q); view.put(w*c*1.98,0,w*q); view.put(0,0,w*q+len*.20+.3); view.put(0,4.5,-w*.2); }
      else { const room=Math.max(mix(ROOM,6.6,slim),len*mix(mix(.57,.42,slim),mix(.47,.36,slim),smooth(2.6,4.5,l))); view.tilt=mix(.25,.28,smooth(2.8,4.4,l)); view.near=room*.1; view.far=3000; view.put(-room,0,0); view.put(room,0,0); view.put(0,0,room*.60); view.put(0,room*.62,-room*.5); }
      const r=out?Math.max(900,len*1.1):Math.max(21,len*1.5); const cam=sun.shadow.camera; if (cam.right!==r) { Object.assign(cam,{ left:-r,right:r,top:r,bottom:-r,near:r*.1,far:r*6 }); cam.updateProjectionMatrix(); sun.shadow.normalBias=r*(out?.0012:.0007); } sun.target.position.set(0,0,out?-r*.35:0); KEY.set(out?-.55:-.50,out?.58:.78,out?.60:.44).normalize(); sun.position.copy(sun.target.position).addScaledVector(KEY,r*3); inside.bars.position.copy(KEY).multiplyScalar(r*1.5); inside.bars.scale.setScalar(r/90); inside.bars.quaternion.setFromUnitVectors(V(0,0,1),KEY);
      hemi.intensity=out?1.25:1.15; sun.intensity=out?3.2:3.0; back.intensity=.5;
    } };
}
void clamp;
