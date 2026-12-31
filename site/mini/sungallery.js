/* De Spiegelzaal bij avond: goud, marmer en kaarslicht, met precies zoveel spiegels als de gok.
   Een tot twaalf zijn handspiegels aan een spijker. Daarna vullen ruiten de bogen, twee-en-dertig per boog, en de zaal groeit mee tot ze nooit meer ophoudt.
   Nog hoger wordt alles spiegel, en dan is de aarde een discobol. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { BAY, H, HALL, HALF, SILL, SPRING, STEP, TOP, W, bay, door, drape, finish, hand, ladder, light, lustre, oval, palace, panes, torch, windows } from './gildedbay.js';
import { RADIUS, glitterworld } from './glitterworld.js';

const mix=(a,b,k)=>a+(b-a)*k, PER=32, HANDS=12, MOST=8192, NEAR=8, FAR=30, BEFORE=4, OUT=5.35;
// Plekken voor de handspiegels, vanuit het midden van de boog.
const SPOTS=[[0,2.85],[.80,2.35],[-.80,2.45],[.42,4.05],[-.44,4.10],[.02,1.45],[.84,3.55],[-.84,3.62],[-.80,1.30],[.80,1.22],[0,5.05],[0,3.98]];
let made;
export function sungallery(root,kit,item) {
  const scene=root.parent, U=light(), hall=new THREE.Group(); root.add(hall); scene.background=new THREE.Color('#2a160c');
  made??={ near:bay(true),far:bay(false),door:door(),end:finish(),lamp:lustre(true),dot:lustre(false),torch:torch(true),stick:torch(false),hand:hand(),ladder:ladder() };
  mood(root,{ sky:.10,key:.9,rim:0,skyColor:'#ffd7a6',groundColor:'#6a3a24',keyColor:'#ffcf94' }); const sun=scene.children.filter(o=>o.isLight)[1]; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{ left:-15,right:15,top:11,bottom:-11,near:1,far:40 }); sun.shadow.bias=-.0008; sun.shadow.normalBias=.03; sun.shadow.radius=4; root.add(sun.target);
  const skin=palace(U,'wall'), o=new THREE.Object3D();
  const row=(geo,mat,count,pose,cast)=>{ const m=new THREE.InstancedMesh(geo,mat,count); for (let i=0; i<count; i++) { o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.setScalar(1); pose(i); o.updateMatrix(); m.setMatrixAt(i,o.matrix); } m.frustumCulled=false; m.castShadow=!!cast; m.receiveShadow=true; hall.add(m); return m; };
  const left=(k,y=0)=>{ o.position.set(-W,y,-(k+.5)*BAY); o.rotation.y=Math.PI/2; }, right=(k,y=0)=>{ o.position.set(W,y,-(k+.5)*BAY); o.rotation.y=-Math.PI/2; };
  const wallNear=row(made.near,skin,NEAR+BEFORE,i=>left(i-BEFORE),true), wallFar=row(made.far,skin,FAR,i=>left(i+NEAR)), wallRight=row(made.far,skin,FAR+NEAR+1,i=>right(i-1)); row(made.door,skin,BEFORE,i=>left(-1-i));
  const pane=row(new THREE.PlaneGeometry(HALF*2,SPRING+HALF-SILL).translate(0,(SPRING+HALF+SILL)/2,0),windows(U),FAR+NEAR+1,i=>{ right(i-1); o.position.x=W+.10; });
  const lampNear=row(made.lamp,skin,5,i=>{ o.position.set(0,5.7,-(i+.5)*STEP); o.rotation.y=i; }), lampFar=row(made.dot,skin,32,i=>o.position.set(0,5.7,-(i+5.5)*STEP));
  const torchNear=row(made.torch,skin,NEAR,i=>o.position.set(-W+.62,0,-i*BAY),true), torchFar=row(made.stick,skin,FAR*2,i=>o.position.set(i%2?W-.62:-W+.62,0,-((i>>1)+(i%2?1:NEAR))*BAY));
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(W*2,1).rotateX(-Math.PI/2).translate(0,0,-.5),palace(U,'floor',{ roughness:.4 })), arc=[]; for (let i=0; i<=28; i++) { const a=i/28*Math.PI; arc.push([Math.cos(a)*W,H+Math.sin(a)*(TOP-H),Math.cos(a),Math.sin(a)]); }
  const vg=new THREE.BufferGeometry(), vp=[], vn=[], vi=[]; arc.forEach(([x,y,c,s],i)=>{ for (const z of [0,-1]) { vp.push(x,y,z); vn.push(-c/W,-s/(TOP-H),0); } if (i) { const a=i*2-2; vi.push(a,a+2,a+1,a+1,a+2,a+3); } }); vg.setAttribute('position',new THREE.Float32BufferAttribute(vp,3)); vg.setAttribute('normal',new THREE.Float32BufferAttribute(vn,3)); vg.setIndex(vi);
  const vault=new THREE.Mesh(vg,palace(U,'vault',{ side:THREE.DoubleSide })); for (const m of [floor,vault]) { m.frustumCulled=false; m.receiveShadow=m===floor; hall.add(m); }
  const end=new THREE.Mesh(made.end,skin), beyond=new THREE.Mesh(new THREE.PlaneGeometry(4,6.6).translate(0,3.2,-.6),new THREE.ShaderMaterial({ uniforms:U,vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; ${HALL} void main(){ float d=length((q-vec2(0.,3.1))*vec2(1.,.62)); gl_FragColor=vec4(mix(hex(255.,226.,170.)*1.1,hex(196.,104.,52.),smoothstep(0.,2.7,d)),1.);\n#include <colorspace_fragment>\n}` })); end.add(beyond); hall.add(end);

  /* ---------- de spiegels zelf ---------- */
  const glass=panes(U,MOST); hall.add(glass.mesh); const back=new THREE.InstancedMesh(made.hand,skin,HANDS), face=new THREE.InstancedMesh(new THREE.CircleGeometry(1,36),oval(U),HANDS); for (const m of [back,face]) { m.frustumCulled=false; hall.add(m); } back.castShadow=back.receiveShadow=true;
  const cloth=drape(U), drapes=row(cloth.g,cloth.m,14,i=>left(i)); drapes.receiveShadow=false;
  const rung=new THREE.Mesh(made.ladder,skin); rung.castShadow=true; hall.add(rung);
  // Een zachte gloed om elke lamp.
  const halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:'varying vec2 q; varying float s, f; void main(){ q=position.xy; f=exp(-float(gl_InstanceID<20?gl_InstanceID:gl_InstanceID-20)*.30); vec4 c=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); s=length(instanceMatrix[0].xyz); float k=1.-s*.95/length(c.xyz); c.xyz*=k; c.xy+=position.xy*s*k; gl_Position=projectionMatrix*c; }',fragmentShader:`varying vec2 q; varying float s, f; ${HALL} void main(){ float d=length(q); float k=s>1.?.20*pow(max(0.,1.-d),1.3):exp(-d*3.4)-.033; if(k<=0.) discard; gl_FragColor=vec4(hex(255.,184.,104.)*k*(s>1.?f:.42*(.3+.7*f))*min(1.4,uFlare),1.);\n#include <colorspace_fragment>\n}` }),20+NEAR); halo.frustumCulled=false; halo.renderOrder=5; for (let i=0; i<20+NEAR; i++) { o.rotation.set(0,0,0); if (i<20) { o.position.set(0,5.8,-(i+.5)*STEP); o.scale.setScalar(2.6); } else { o.position.set(-W+.62,2.05,-(i-20)*BAY); o.scale.setScalar(.95); } o.updateMatrix(); halo.setMatrixAt(i,o.matrix); } hall.add(halo);
  if (item.signs) ['+','×','÷','−'].forEach((m,i)=>{ const g=new THREE.Group(); hall.add(g); g.position.set(-W+.16,5.02,-(i+.5)*BAY); g.rotation.y=Math.PI/2; const tone=(c,e)=>new THREE.MeshStandardMaterial({ color:c,emissive:e,roughness:.45 }), leaf=tone('#f0b64a','#b0762a'), disc=kit.disc(g,tone('#7a1c2c','#5c1420'),0,0,.02,.62,.08,.62,36); disc.rotation.x=Math.PI/2; kit.ring(g,leaf,0,0,.06,.62,.06); kit.sign(g,leaf,m,0,0,.12,.74,.12); });

  const world=glitterworld(root,U,HALL);
  // Een korte schittering als we van binnen naar buiten gaan.
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ a:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float a; void main(){ gl_FragColor=vec4(1.,.93,.80,a); }' })); flash.frustumCulled=false; flash.renderOrder=99; root.add(flash);

  const view=lens(scene,item,{ near:.2,far:700,room:.97,after:c=>{ if (hall.visible&&c.position.x>W-.7) { c.position.x=W-.7; c.updateMatrixWorld(true); } } });
  let n=0, first=true, joy=0; const s={ l:0,on:0,n:0,len:9 };
  const model={ width:6,height:5,dir:[1,.4,1],look:[0,0,0],party:2.2,
    set(v,real) { n=v; if (real&&v===item.truth) joy=1; }, rest() { joy=0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), go=(k,to,v)=>{ s[k]+=(to-s[k])*glide(dt,v); if (Math.abs(to-s[k])<.002) s[k]=to; }; go('l',lg,4); go('on',n?1:0,5); const aim=Math.min(n,MOST); s.n+=(aim-s.n)*glide(dt,5); if (Math.abs(s.n-aim)<Math.max(.02,aim*.0004)) s.n=aim;
      const l=s.l, out=l>OUT, move=Math.abs(lg-l)>.004; hall.visible=!out; world.group.visible=out; flash.material.uniforms.a.value=move?Math.exp(-(((l-OUT)/.16)**2)):0; flash.visible=flash.material.uniforms.a.value>.01; joy=Math.max(0,joy-dt*.5);
      U.uTime.value=t; U.uFlare.value=(1+.035*Math.sin(t*7.3)*Math.sin(t*3.1)+.02*Math.sin(t*12.7))*(1+.55*Math.sin(Math.min(1,joy*1.0)*Math.PI)); view.used=0;
      if (out) { world.show(smooth(OUT-.6,8.6,l),t); view.turn=0; view.tilt=.10; const r=RADIUS*mix(1.0,1.14,smooth(1.3,.6,view.wide)*0+0); for (let i=0; i<10; i++) { const a=i/10*Math.PI*2; view.put(Math.cos(a)*r,Math.sin(a)*r,0); } view.put(0,RADIUS+2.6,0); view.put(0,-RADIUS-.9,0); return; }

      // Hoeveel bogen er vol hangen, en hoe lang de zaal dan is.
      const few=n<=HANDS&&n>0||!n, arches=Math.max(0,s.n/PER), hands=few?Math.min(s.n,HANDS):0; s.len+=(Math.max(9,Math.min(FAR+NEAR,Math.ceil(Math.min(n,MOST)/PER)+3))-s.len)*glide(dt,4); const len=s.len, count=Math.ceil(len);
      glass.show(few?0:s.n); [back,face].forEach(m=>{ m.count=Math.ceil(hands-1e-6); m.visible=m.count>0; }); for (let i=0; i<Math.ceil(hands-1e-6); i++) { const [u,y]=SPOTS[i], k=smooth(0,1,clamp(hands-i)), z=(i===0?1.05:.80+.10*rnd(i+3))*k; o.position.set(-W-.10,y+.03,-.5*BAY-u); o.rotation.set((rnd(i+8)-.5)*(i?.22:.16),Math.PI/2,0,'YXZ'); o.rotation.set(0,Math.PI/2,(rnd(i+8)-.5)*(i?.24:.10)); o.scale.setScalar(Math.max(.001,z)); o.updateMatrix(); back.setMatrixAt(i,o.matrix); o.position.x+=.045*z; o.updateMatrix(); face.setMatrixAt(i,o.matrix); } back.instanceMatrix.needsUpdate=face.instanceMatrix.needsUpdate=true;
      wallFar.count=clamp(count-NEAR,0,FAR); wallRight.count=pane.count=Math.min(FAR+NEAR+1,count+1); lampFar.count=clamp(Math.floor(len*BAY/STEP-.4)-5,0,32); torchFar.count=clamp((count-1)*2,0,FAR*2); halo.count=20+NEAR; end.position.z=-len*BAY; end.visible=len<FAR+NEAR-1; floor.position.z=vault.position.z=BEFORE*BAY; floor.scale.z=vault.scale.z=(end.visible?len+BEFORE:150)*BAY;
      cloth.m.uniforms.uOpen.value=smooth(0,1,s.on); drapes.visible=s.on<.999; drapes.count=Math.min(14,count);
      const spot=Math.floor(arches), work=!few&&n<MOST&&arches-spot>.02; rung.visible=work; if (work) { rung.position.set(-W+1.05,0,-(spot+.5)*BAY-1.02); rung.rotation.set(0,Math.PI/2,0); rung.rotation.set(-.215,Math.PI/2,0,'YXZ'); }
      const all=smooth(3.75,5.2,l); U.uGlass.value=all; U.uHaze.value=mix(.0055,.0125,smooth(2.75,3.2,l));
      sun.position.set(3.4,9.5,2.5); sun.target.position.set(-W,2.2,-7);

      // Kader: van dichtbij bij een handvol spiegels, daarna de zaal in.
      scene.background.copy(U.uFog.value); const c=smooth(1.05,2.0,l)*s.on+(1-s.on), slim=smooth(1.15,.70,view.wide), far=smooth(2.2,3.6,l)*s.on; view.turn=mix(mix(.92,.80,slim),clamp(.02+.345*view.wide,.12,.60)*mix(1,.88,far),c)+.02*Math.sin(t*.14); view.tilt=mix(.02,-.07,c);
      const z0=mix(-.5*BAY+mix(2.6,1.35,slim),.35,c), z1=mix(-.5*BAY-mix(2.6,1.35,slim),-9*BAY,c), y0=mix(.55,.3,c), y1=mix(6.1,mix(6.2,7.2,slim),c); view.put(-W,y0,z0); view.put(-W,y1,z0); view.put(mix(-W,-3,c),y0,z1); view.put(mix(-W,-2.6,c),mix(y1,3,c),z1);
    } };
  return model;
}
void V;
