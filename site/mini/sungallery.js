/* De Spiegelzaal bij avond: goud, marmer en kaarslicht, met precies zoveel spiegels als de gok.
   De zaal is altijd even lang: tien bogen en een eindwand. Zonder gok hangt overal velours. Elke spiegel opent een boog; zijn ze alle tien open,
   dan valt elke boog uiteen in steeds meer en kleinere spiegels. Daarna kruipt het mozaïek over de muren en het gewelf, en dan is de aarde een discobol. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { BAY, H, HALL, HALF, SILL, SPRING, STEP, TOP, W, bay, door, drape, finish, light, lustre, palace, panes, torch, windows } from './gildedbay.js';
import { RADIUS, glitterworld } from './glitterworld.js';

const mix=(a,b,k)=>a+(b-a)*k, ARCHES=10, NEAR=7, BEFORE=4, LAMPS=7, OUT=5.35;
let made;
export function sungallery(root,kit,item) {
  const scene=root.parent, U=light(), hall=new THREE.Group(); root.add(hall); scene.background=new THREE.Color('#2a160c');
  made??={ near:bay(true),far:bay(false),door:door(),end:finish(),lamp:lustre(true),torch:torch(true),stick:torch(false) };
  mood(root,{ sky:.10,key:.9,rim:0,skyColor:'#ffd7a6',groundColor:'#6a3a24',keyColor:'#ffcf94' }); const sun=scene.children.filter(o=>o.isLight)[1]; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); Object.assign(sun.shadow.camera,{ left:-15,right:15,top:11,bottom:-11,near:1,far:40 }); sun.shadow.bias=-.0008; sun.shadow.normalBias=.03; sun.shadow.radius=4; root.add(sun.target);
  const skin=palace(U,'wall'), o=new THREE.Object3D();
  const row=(geo,mat,count,pose,cast)=>{ const m=new THREE.InstancedMesh(geo,mat,count); for (let i=0; i<count; i++) { o.position.set(0,0,0); o.rotation.set(0,0,0); o.scale.setScalar(1); pose(i); o.updateMatrix(); m.setMatrixAt(i,o.matrix); } m.frustumCulled=false; m.castShadow=!!cast; m.receiveShadow=true; hall.add(m); return m; };
  const left=(k,y=0)=>{ o.position.set(-W,y,-(k+.5)*BAY); o.rotation.y=Math.PI/2; }, right=(k,y=0)=>{ o.position.set(W,y,-(k+.5)*BAY); o.rotation.y=-Math.PI/2; };
  const wallNear=row(made.near,skin,NEAR+BEFORE,i=>left(i-BEFORE),true), wallFar=row(made.far,skin,ARCHES-NEAR,i=>left(i+NEAR)), wallRight=row(made.far,skin,ARCHES+1,i=>right(i-1)); row(made.door,skin,BEFORE,i=>left(-1-i));
  const pane=row(new THREE.PlaneGeometry(HALF*2,SPRING+HALF-SILL).translate(0,(SPRING+HALF+SILL)/2,0),windows(U),ARCHES+1,i=>{ right(i-1); o.position.x=W+.10; });
  row(made.lamp,skin,LAMPS-1,i=>{ o.position.set(0,5.7,-(i+.5)*STEP); o.rotation.y=i; });
  row(made.torch,skin,NEAR,i=>o.position.set(-W+.62,0,-i*BAY),true); row(made.stick,skin,ARCHES-NEAR+ARCHES,i=>o.position.set(i<ARCHES-NEAR?-W+.62:W-.62,0,-(i<ARCHES-NEAR?NEAR+i:i-ARCHES+NEAR+1)*BAY));
  const floor=new THREE.Mesh(new THREE.PlaneGeometry(W*2,1).rotateX(-Math.PI/2).translate(0,0,-.5),palace(U,'floor',{ roughness:.4 })), arc=[]; for (let i=0; i<=28; i++) { const a=i/28*Math.PI; arc.push([Math.cos(a)*W,H+Math.sin(a)*(TOP-H),Math.cos(a),Math.sin(a)]); }
  const vg=new THREE.BufferGeometry(), vp=[], vn=[], vi=[]; arc.forEach(([x,y,c,s],i)=>{ for (const z of [0,-1]) { vp.push(x,y,z); vn.push(-c/W,-s/(TOP-H),0); } if (i) { const a=i*2-2; vi.push(a,a+2,a+1,a+1,a+2,a+3); } }); vg.setAttribute('position',new THREE.Float32BufferAttribute(vp,3)); vg.setAttribute('normal',new THREE.Float32BufferAttribute(vn,3)); vg.setIndex(vi);
  const vault=new THREE.Mesh(vg,palace(U,'vault',{ side:THREE.DoubleSide })); for (const m of [floor,vault]) { m.frustumCulled=false; m.receiveShadow=m===floor; hall.add(m); }
  const end=new THREE.Mesh(made.end,skin), beyond=new THREE.Mesh(new THREE.PlaneGeometry(4,6.6).translate(0,3.2,-.6),new THREE.ShaderMaterial({ uniforms:U,vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; ${HALL} void main(){ float d=length((q-vec2(0.,3.1))*vec2(1.,.62)); gl_FragColor=vec4(mix(hex(255.,226.,170.)*1.1,hex(196.,104.,52.),smoothstep(0.,2.7,d)),1.);\n#include <colorspace_fragment>\n}` })); end.add(beyond); hall.add(end);

  /* ---------- de spiegels zelf ---------- */
  const glass=panes(U,ARCHES); hall.add(glass.mesh);
  const cloth=drape(U), open=new THREE.InstancedBufferAttribute(new Float32Array(ARCHES),1); cloth.g.setAttribute('aOpen',open); const drapes=row(cloth.g,cloth.m,ARCHES,i=>left(i)); drapes.receiveShadow=false;
  // Een zachte gloed om elke lamp.
  const halo=new THREE.InstancedMesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:U,vertexShader:'varying vec2 q; varying float s, f; void main(){ q=position.xy; f=exp(-float(gl_InstanceID<6?gl_InstanceID:gl_InstanceID-6)*.30); vec4 c=viewMatrix*modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.); s=length(instanceMatrix[0].xyz); float k=1.-s*.95/length(c.xyz); c.xyz*=k; c.xy+=position.xy*s*k; gl_Position=projectionMatrix*c; }',fragmentShader:`varying vec2 q; varying float s, f; ${HALL} void main(){ float d=length(q); float k=s>1.?.20*pow(max(0.,1.-d),1.3):exp(-d*3.4)-.033; if(k<=0.) discard; gl_FragColor=vec4(hex(255.,184.,104.)*k*(s>1.?f:.42*(.3+.7*f))*min(1.4,uFlare),1.);\n#include <colorspace_fragment>\n}` }),6+NEAR); halo.frustumCulled=false; halo.renderOrder=5; for (let i=0; i<6+NEAR; i++) { o.rotation.set(0,0,0); if (i<6) { o.position.set(0,5.8,-(i+.5)*STEP); o.scale.setScalar(2.6); } else { o.position.set(-W+.62,2.05,-(i-6)*BAY); o.scale.setScalar(.95); } o.updateMatrix(); halo.setMatrixAt(i,o.matrix); } hall.add(halo);
  if (item.signs) ['+','×','÷','−'].forEach((m,i)=>{ const g=new THREE.Group(); hall.add(g); g.position.set(-W+.16,5.02,-(i+.5)*BAY); g.rotation.y=Math.PI/2; const tone=(c,e)=>new THREE.MeshStandardMaterial({ color:c,emissive:e,roughness:.45 }), leaf=tone('#f0b64a','#b0762a'), disc=kit.disc(g,tone('#7a1c2c','#5c1420'),0,0,.02,.62,.08,.62,36); disc.rotation.x=Math.PI/2; kit.ring(g,leaf,0,0,.06,.62,.06); kit.sign(g,leaf,m,0,0,.12,.74,.12); });

  const world=glitterworld(root,U,HALL);
  // Een korte schittering als we van binnen naar buiten gaan.
  const flash=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ a:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float a; void main(){ gl_FragColor=vec4(1.,.93,.80,a); }' })); flash.frustumCulled=false; flash.renderOrder=99; root.add(flash);

  const view=lens(scene,item,{ near:.2,far:700,room:.97,after:c=>{ if (hall.visible&&c.position.x>W-.7) { c.position.x=W-.7; c.updateMatrixWorld(true); } } });
  let n=0, first=true, joy=0; const s={ l:0,wave:1 }; let hung=-1;
  end.position.z=-ARCHES*BAY; floor.position.z=vault.position.z=BEFORE*BAY; floor.scale.z=vault.scale.z=(ARCHES+BEFORE)*BAY;
  const model={ width:6,height:5,dir:[1,.4,1],look:[0,0,0],party:2.2,
    set(v,real) { n=v; if (real&&v===item.truth) joy=1; }, rest() { joy=0; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=Math.log10(Math.max(1,n)), go=(k,to,v)=>{ s[k]+=(to-s[k])*glide(dt,v); if (Math.abs(to-s[k])<.002) s[k]=to; }; go('l',lg,4);
      const l=s.l, out=l>OUT, move=Math.abs(lg-l)>.004; hall.visible=!out; world.group.visible=out; flash.material.uniforms.a.value=move?Math.exp(-(((l-OUT)/.16)**2)):0; flash.visible=flash.material.uniforms.a.value>.01; joy=Math.max(0,joy-dt*.5);
      U.uTime.value=t; U.uFlare.value=(1+.035*Math.sin(t*7.3)*Math.sin(t*3.1)+.02*Math.sin(t*12.7))*(1+.55*Math.sin(Math.min(1,joy*1.0)*Math.PI)); view.used=0;
      if (out) { world.show(smooth(OUT-.6,8.6,l),t); view.turn=0; view.tilt=.10; const r=RADIUS*mix(1.0,1.14,smooth(1.3,.6,view.wide)*0+0); for (let i=0; i<10; i++) { const a=i/10*Math.PI*2; view.put(Math.cos(a)*r,Math.sin(a)*r,0); } view.put(0,RADIUS+2.6,0); view.put(0,-RADIUS-.9,0); return; }

      // Elke boog krijgt evenveel spiegels; wat overblijft, gaat naar de voorste bogen.
      const want=Math.round(Math.min(n,10**OUT)); if (want!==hung) { glass.hang(Array.from({ length:ARCHES },(_,i)=>Math.floor((want+ARCHES-1-i)/ARCHES))); s.wave=hung<0?1:0; hung=want; }
      s.wave=dt?Math.min(1,s.wave+dt*1.8):1; glass.wave(s.wave);
      let shut=0; for (let i=0; i<ARCHES; i++) { const to=i<n?1:0, was=open.array[i]; let k=was+(to-was)*glide(dt,5); if (Math.abs(to-k)<.004) k=to; if (k!==was) { open.array[i]=k; open.needsUpdate=true; } if (k<1) shut++; } drapes.visible=shut>0;
      U.uGlass.value=clamp((l-3.12)/2.1)**1.5;
      sun.position.set(3.4,9.5,2.5); sun.target.position.set(-W,2.2,-7);

      // Kader: van dichtbij bij een handvol spiegels, daarna de zaal in.
      scene.background.copy(U.uFog.value); const slim=smooth(1.15,.70,view.wide); view.turn=clamp(.02+.345*view.wide,.12,.60)+.02*Math.sin(t*.14); view.tilt=-.07;
      view.put(-W,.3,.35); view.put(-W,mix(6.2,7.2,slim),.35); view.put(-3,.3,-9*BAY); view.put(-2.6,3,-9*BAY);
    } };
  return model;
}
void V;
