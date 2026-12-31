/* Een aangebeten chocoladereep die met de gok meegroeit: een kruimel in de kaken van een mier,
   een reep op de marmeren toonbank van een snoepwinkel, een gevaarte op straat voor de deur, en ten slotte Mars zelf als bonbon. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, rnd, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { grit, lens } from './optics.js';
import { BAR, ant, bar, bonbon, crumb, treat } from './caramelbar.js';
import { plate, shop, street } from './candystreet.js';

const mix=(a,b,k)=>a+(b-a)*k, DOOR=4.72, SKY=8.66, CRUMB=4;
// Lengte in cm. Tussen 5 en 500 gram groeit hij minder dan in het echt en ligt er niets bekends naast, zodat geen enkel gewicht 'klopt'.
const SPAN=[[.55,6.2],[1.7,8.6],[2.7,13.5],[3.3,25],[4,55],[DOOR,106]], long=l=>{ if (l>=DOOR) return 2.83*10**(l/3); let i=1; while (SPAN[i][0]<l) i++; const [a,p]=SPAN[i-1], [b,q]=SPAN[i]; return p*(q/p)**((l-a)/(b-a)); };
let made;
export function sweetshop(root,kit,item) {
  const scene=root.parent, U={ uGrit:{ value:grit() },uOut:{ value:0 } }; made??={ bar:bar(),crumb:crumb(),ant:ant() };
  mood(root,{ sky:1.15,key:3.1,rim:.55,skyColor:'#f2fbff',groundColor:'#d9c8b4',keyColor:'#fff0d2',rimColor:'#cfeaff' }); const [hemi,sun,back]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.radius=3; root.add(sun.target); scene.background=new THREE.Color('#b9ded3');
  const inside=shop(root,U), outside=street(root,U), globe=bonbon(root,U), skin=treat(U);
  const sign=new THREE.Mesh(new THREE.PlaneGeometry(330,62),new THREE.MeshStandardMaterial({ map:plate('SWEETS'),roughness:.6 })); sign.position.set(0,374,-636); outside.group.add(sign);
  const treatBox=new THREE.Group(); root.add(treatBox); const whole=new THREE.Mesh(made.bar,skin), bit=new THREE.Mesh(made.crumb,skin); for (const m of [whole,bit]) { m.castShadow=m.receiveShadow=true; root.add(m); } treatBox.add(whole);
  // Kruimels bij de hap, die met de reep meegroeien.
  const bits=new THREE.InstancedMesh(made.crumb,skin,13), o=new THREE.Object3D(); for (let i=0; i<13; i++) { const s=.010+.030*rnd(i+4)**2; o.position.set(.37+.17*rnd(i*1.7+2),s*.32,.02+(rnd(i*2.3)-.5)*.44); if (Math.abs(o.position.z-.036)<.07&&o.position.x<.46) o.position.x+=.10; o.rotation.set(rnd(i)*6,rnd(i+1)*6,0); o.scale.setScalar(s); o.updateMatrix(); bits.setMatrixAt(i,o.matrix); } bits.castShadow=bits.receiveShadow=true; bits.frustumCulled=false; treatBox.add(bits);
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
      const far=l>SKY, out=l>DOOR&&!far, len=long(l)*s.on, tiny=smooth(Math.log10(CRUMB+.7),Math.log10(CRUMB+.3),l)*s.on; inside.group.visible=!out&&!far; outside.group.visible=out; globe.group.visible=far; U.uOut.value=out?1:0; view.used=0;
      const slim=smooth(1.15,.72,view.wide);
      if (far) { whole.visible=bit.visible=bits.visible=bug.visible=false; globe.show(smooth(SKY-.12,8.98,l),t); view.near=.1; view.far=50; view.turn=0; view.tilt=.06; for (let i=0; i<10; i++) { const q=i/10*Math.PI*2; view.put(Math.cos(q)*1.06,Math.sin(q)*1.06,0); } if (slim<.6) { view.put(-1.62,.7,.15); view.put(1.62,-.6,-.2); } return; }

      // De reep: schuin naar de camera, en hoe groter hoe rechter.
      const yaw=mix(mix(-.86,-1.0,slim),mix(-.36,-.44,slim),smooth(2.0,4.5,l)), grow=len*(1+.03*Math.sin(joy*9)*joy); whole.visible=bits.visible=s.on>.01&&tiny<.98; treatBox.scale.setScalar(Math.max(.001,grow*(1-tiny))); treatBox.rotation.y=out?mix(-.66,-.36,smooth(6.2,8.2,l)):yaw; treatBox.position.set(0,0,0);
      const size=.78*Math.cbrt(Math.max(1,10**l))*1.32; bit.visible=tiny>.02; bug.visible=!n||tiny>.02; const step=t*7, bob=.02*Math.abs(Math.sin(step*.5)), walk=.35*Math.sin(t*.22);
      // De mier: draagt de kruimel hoog, of kijkt van een afstandje toe.
      const near=len*.5+1.6; if (tiny>.02) { bug.position.set(-.35+walk,bob,0); bug.rotation.set(0,mix(-.55,-.75,slim),.10+.015*Math.sin(step)); } else { const q=s.on?1:0; bug.position.set(mix(-13.5,-len*.16,q),bob,mix(14,len*.48+1.3,q)); bug.rotation.set(0,mix(.55,.35,q),.05); } bug.scale.setScalar(1.15);
      if (bit.visible) { P.set(.50,.62,0).applyEuler(bug.rotation).multiplyScalar(1.15).add(bug.position); bit.scale.setScalar(size*tiny); bit.position.copy(P).add(P.set(.12*size,.30*size,0)); bit.rotation.set(.15,.5,.12+.03*Math.sin(step*.5)); }
      if (!out) inside.front.place(([x,y,z,k],i)=>{ if (!s.on||s.on<1) { const e=s.on; if (i===4) return [mix(0,4,e),0,mix(2,z,e),mix(24,k,e)]; } const push=Math.max(1,(len*.56+15)/27), b=Math.max(0,len*.17-6); return [x*push,y,Math.max(-62,z-b),k]; });

      // Kader rond de reep; hoe zwaarder, hoe kleiner al het andere.
      const w=s.on?Math.max(tiny>.5?1.5:2.0,len*.5):0, c=Math.cos(treatBox.rotation.y), q=Math.abs(Math.sin(treatBox.rotation.y)); view.turn=.03*Math.sin(t*.15); const hall=smooth(5.4,7.4,l);
      if (out) { const R=len*.5; view.tilt=mix(.30,.135,smooth(4.7,6.6,l)); view.near=Math.max(4,len*.05); view.far=40000; view.put(-R*c-len*.05,0,len*.2); view.put(R*c+len*.05,0,len*.2); view.put(0,0,R*q+len*.24); view.put(0,Math.max(len*.36,mix(60,mix(520,700,slim),hall)),-len*.1); if (hall>.3) { const e=mix(200,mix(760,330,slim),hall); view.put(-e,300,-640); view.put(e,300,-640); } }
      else if (s.on<.5) { view.tilt=.17; view.near=2; view.far=3000; view.put(-15,0,4); view.put(15,0,4); view.put(0,45,2); view.put(0,-3,16); }
      else { view.tilt=mix(mix(.34,.40,slim),.27,smooth(1.2,3.4,l)); view.near=Math.max(.2,len*.08); view.far=3000; const m=mix(1.95,1.02,smooth(.5,3.1,l)); view.put(-w*c*m,0,w*q); view.put(w*c*m*1.02,0,w*q); view.put(0,0,w*q+len*.20+.3); view.put(0,(tiny>.5?2.3:len*.34)*m,-w*.2); }
      const r=out?Math.max(900,len*1.1):s.on<.5?70:Math.max(16,len*1.5)+30*0; const cam=sun.shadow.camera; if (cam.right!==r) { Object.assign(cam,{ left:-r,right:r,top:r,bottom:-r,near:r*.1,far:r*6 }); cam.updateProjectionMatrix(); sun.shadow.normalBias=r*(out?.0012:.0007); } sun.target.position.set(0,0,out?-r*.35:0); KEY.set(out?-.55:-.50,out?.58:.78,out?.60:.44).normalize(); sun.position.copy(sun.target.position).addScaledVector(KEY,r*3); inside.bars.position.copy(KEY).multiplyScalar(r*1.5); inside.bars.scale.setScalar(r/90); inside.bars.quaternion.setFromUnitVectors(V(0,0,1),KEY);
      hemi.intensity=out?1.25:1.15; sun.intensity=out?3.2:3.0; back.intensity=.5;
    } };
}
void BAR; void clamp;
