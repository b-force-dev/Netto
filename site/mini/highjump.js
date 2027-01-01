// Hoogspringen bij avond. De lat ligt zo hoog als de gok; de springer zweeft er in een boog overheen.
// Eén centimeter is een lat op de grond, een paar duizend steekt boven de lichtmasten uit, en daarna komen de wolken en de maan.
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { join, noise } from '../clay.js';
import { baking, shine } from '../craft.js';
import { matte, blot } from '../studio.js';
import { mist } from '../daybreak.js';
import { smooth, follow } from './diorama.js';
import { gently } from './flow.js';
import { lens, pan, dark, paint } from './viewpoint.js';
import { portions } from './portions.js';
import { arena, arenaPieces, rubber } from './arena.js';
import { jumper } from './flop.js';

const TURN=-.78, CEIL=560, mix=(a,b,k)=>a+(b-a)*k;
// Rond de maat van een mens groeien springer en mat een beetje mee; van tien tot zestig meter klopt de hoogte, daarna wordt de reis naar de sterren ingekort.
const rise=n=>{ const m=gently(n/100,1.8); if (m<=60) return m; const k=Math.log10(m/60)/Math.log10(1e4/60); return 60+(CEIL-60)*Math.min(1,k)+12*clamp((k-1)/2); };
const HALF=2.0, OVER=.50, LOW=1.28; // OVER: zo ver hangt zijn midden boven de lat; hoofd, rug en armen gaan er dan vrij overheen

const mattress=()=>baking((g,{ box })=>{ const s=(m,k=.35)=>shine(m,k);
  for (let i=0;i<2;i++) for (const x of [-2,0,2]) s(box(g,i?'#2f6fe0':'#2558bd',x*1.0,.17+.32*i,0,1.98,.32,3.6,.07));
  s(box(g,'#3f86f5',0,.70,0,6.1,.12,3.7,.05),.3); s(box(g,'#ffd34a',0,.70,1.72,6.12,.125,.30,.05)); for (const y of [.335,.645]) box(g,'#ffd34a',0,y,0,6.03,.03,3.66,.012);
  for (const x of [-2.4,-1.2,0,1.2,2.4]) { box(g,'#e9f2ff',x,.62,1.86,.05,.18,.02,.005); box(g,'#c9d6f2',x,.53,1.87,.09,.05,.02,.008); }
  for (const x of [-1,1]) for (let i=0;i<5;i++) box(g,'#1c3f8e',x*2.6+(i-2)*.05,.34,1.815,.025,.13,.01);
});
// Voet van een staander, met wieltjes en een klem.
const foot=()=>baking((g,{ box,disc })=>{ const s=(m,k=.6)=>shine(m,k); s(box(g,'#f4f6ff',0,.035,.06,.58,.07,.80,.025)); s(box(g,'#ffcf3a',0,.085,.06,.40,.04,.58,.02)); s(disc(g,'#26315f',0,.17,0,.07,.20,.055,18)); for (const x of [-1,1]) { const w=disc(g,'#1b2142',x*.30,.05,.36,.05,.04,.05,16); w.rotation.z=Math.PI/2; } s(box(g,'#26315f',0,.30,.06,.05,.04,.12,.01)); });
const rest=()=>baking((g,{ box })=>{ shine(box(g,'#ffcf3a',0,-.045,0,.14,.11,.12,.02),.6); shine(box(g,'#e8edf8',0,-.02,.0,.06,.022,.10,.006),.9); });
const pole=()=>baking((g,{ disc })=>{ shine(disc(g,'#f4f6ff',0,.5,0,.034,1,.034,18),.8); });
// Een stuk vakwerkmast van twee meter, voor als de staanders te lang worden.
const truss=()=>baking((g,{ rod })=>{ const p=[[-.22,-.13],[.22,-.13],[0,.25]]; for (const [i,[x,z]] of p.entries()) { rod(g,'#eef2ff',[x,0,z],[x,2,z],.028); const [u,w]=p[(i+1)%3]; rod(g,'#c9d3f2',[x,0,z],[u,1,w],.016); rod(g,'#c9d3f2',[u,1,w],[x,2,z],.016); rod(g,'#c9d3f2',[x,0,z],[u,0,w],.016); } });
const crossbar=()=>join(Array.from({ length:9 },(_,i)=>[new THREE.CylinderGeometry(.0165,.0165,(HALF*2+.06)/9,14).rotateZ(Math.PI/2).translate((i-4)*(HALF*2+.06)/9,0,0),i%2?'#ffffff':'#f0432f',{ gloss:.75 }]));

// Zeeën op de maan.
function* rocks() { const w=512, h=256, data=new Uint8ClampedArray(w*h*4); for (let y=0;y<h;y++) { if (y%8===7) yield; for (let x=0;x<w;x++) { const a=x/w*Math.PI*2, b=y/h*Math.PI, X=Math.sin(b)*Math.cos(a)*2.2+5, Y=Math.cos(b)*2.2+5, Z=Math.sin(b)*Math.sin(a)*2.2+5, sea=smooth(.47,.62,noise(X,Y,Z)*.7+noise(X*2.7,Y*2.7,Z*2.7)*.3), k=.93+.10*noise(X*9,Y*9,Z*9)-.27*sea, i=(y*w+x)*4; data.set([252*k,244*k,222*k+10*sea,255],i); } } return data; }
const stock=portions({ mat:mattress,foot,rest,pole,truss,bar:crossbar,jumper,rocks });
export function* highJump(root,kit) {
  const shapes=stock();
  const { group,mesh }=kit, scene=root.parent; dark(root); scene.background=new THREE.Color('#141a52'); scene.fog=new THREE.Fog('#2a2a6e',60,420);
  const place=yield* arena(root); yield; place.group.rotation.y=TURN;
  // Vier masten: één werpt de echte schaduw, een tweede licht van achteren aan.
  const hemi=new THREE.HemisphereLight('#8d9cf0','#2c4596',.72), key=new THREE.DirectionalLight('#fff3df',2.7), rim=new THREE.DirectionalLight('#9cc0ff',1.7), glow=new THREE.DirectionalLight('#ff8a5c',.7);
  const from=V(-6,9,7); rim.position.set(9,6,-7); glow.position.set(7,1.2,-9); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.012; key.shadow.radius=4; key.shadow.autoUpdate=false; Object.assign(key.shadow.camera,{ left:-4.6,right:4.6,top:4.6,bottom:-4.6,near:1,far:26 }); scene.add(hemi,key,key.target,rim,glow);
  const solid=(m,c=true)=>{ m.castShadow=c; m.receiveShadow=true; return m; }, skin=matte({ roughness:.62 });
  // Aanloopvlak: een halve waaier van blauw rubber met een witte rand.
  const fan=r=>{ const s=new THREE.Shape(); s.moveTo(-r,3.9); s.lineTo(-r,0); s.absarc(0,0,r,Math.PI,Math.PI*2,false); s.lineTo(r,3.9); s.closePath(); return new THREE.ShapeGeometry(s,40).rotateX(-Math.PI/2); };
  const edge=mesh(root,fan(16.12),new THREE.MeshStandardMaterial({ color:'#e8eeff',roughness:.7 }),0,.006,0); edge.receiveShadow=true;
  const apron=fan(16), uv=apron.attributes.uv; for (let i=0;i<uv.count;i++) uv.setXY(i,apron.attributes.position.getX(i)/16,apron.attributes.position.getZ(i)/16); yield; mesh(root,apron,new THREE.MeshStandardMaterial({ map:rubber(),roughness:.8 }),0,.014,0).receiveShadow=true;
  solid(mesh(root,shapes.mat,matte({ roughness:.92 }),0,.015,-2.15));
  for (const [x,z,w,d] of [[0,-2.1,3.6,2.3],[-HALF,.05,.42,.55],[HALF,.05,.42,.55]]) blot(root,w,d,'#04082a',.62,.02).position.set(x,.02,z);
  const posts=[-1,1].map(s=>{ const g=group(root,s*(HALF+.12),.014,0); solid(mesh(g,shapes.foot,skin)); return { pole:solid(mesh(g,shapes.pole,skin)),rest:solid(mesh(g,shapes.rest,skin,-s*.09,0,.02)) }; });
  const lattice=new THREE.InstancedMesh(shapes.truss,skin,160), O=new THREE.Object3D(); lattice.count=0; lattice.frustumCulled=false; root.add(lattice);
  const bar=group(root); solid(mesh(bar,shapes.bar,skin));
  const flyer=group(root), body=solid(mesh(flyer,shapes.jumper,matte({ roughness:.58 }))); body.rotation.y=Math.PI/2+.30; const shade=blot(root,.5,.9,'#04082a',.5,.03);
  // Een wolkendek boven de honderd meter, en een volle maan helemaal bovenin.
  yield; const clouds=mist(root,Array.from({ length:72 },(_,i)=>{ const a=TURN+(rnd(i*3+1)-.5)*3.6, d=24+190*rnd(i*5+2)**.8, s=12+d*.16+10*rnd(i*9); return { from:[-Math.sin(a)*d,104+30*rnd(i*7),-Math.cos(a)*d],go:[0,0,0],size:[s,s],pace:0,soft:.72 }; }),{ color:'#ffe6da',shade:'#7468b4',rise:0 });
  yield; const moon=group(root), face=paint(512,256,(c,w,h)=>{
    const I=c.createImageData(w,h); I.data.set(shapes.rocks); c.putImageData(I,0,0);
    for (let i=0;i<70;i++) { const x=rnd(i*3)*w, y=h*(.12+.76*rnd(i*7)), r=1.5+9*rnd(i*5)**4; c.fillStyle='rgba(255,250,235,.20)'; c.beginPath(); c.arc(x,y,r*1.6,0,7); c.fill(); c.fillStyle='rgba(120,112,112,.32)'; c.beginPath(); c.arc(x,y,r,0,7); c.fill(); c.fillStyle='rgba(255,250,235,.35)'; c.beginPath(); c.arc(x+r*.25,y+r*.25,r*.75,0,7); c.fill(); } });
  mesh(moon,new THREE.SphereGeometry(1,40,28),new THREE.MeshBasicMaterial({ map:face,fog:false })); moon.scale.setScalar(14); { const q=TURN-.10; moon.position.set(-Math.sin(q)*92,CEIL+5,-Math.cos(q)*92); }

  yield; const shot=lens(scene,{ look:V(0,1.2,-.6),turn:TURN,up:.08,w:5,h:4 }), goal={ look:V(),turn:TURN,up:.08,w:5,h:4 }, walk=follow(6); let want=0, seen=-1, H=0, rode=0, first=true;
  function lay(n) {
    H=n?rise(n):0; const tall=n?Math.max(1.35,H+.16):1.35, near=H<=14;
    for (const { pole:p,rest:r } of posts) { p.scale.y=near?tall-.1:4; p.position.y=near?.1:tall-4; r.position.y=n?H:.42; r.visible=true; }
    // Hoger dan een huis dragen vakwerkmasten de staanders; alleen het deel dat je kunt zien wordt getekend.
    let c=0; if (!near) for (const s of [-1,1]) for (let k=0;k<80;k++) { const y=tall-3-k*2.0*(k>30?1+(k-30)*.05:1); if (y<-2) break; O.position.set(s*(HALF+.12),y,0); O.scale.set(1,k>30?1+(k-30)*.1:1,1); O.updateMatrix(); lattice.setMatrixAt(c++,O.matrix); } lattice.count=c; lattice.instanceMatrix.needsUpdate=true;
    if (n) { bar.position.set(0,Math.max(.0165+.014,H-.0165),0); bar.rotation.set(0,0,0); } else { bar.position.set(-.1,.034,.62); bar.rotation.set(0,.07,0); }
    flyer.visible=shade.visible=!!n; flyer.position.y=Math.max(H+OVER,LOW); shade.position.set(0,H<1.1?.03:.785,H<1.1?.25:-.75); shade.material.opacity=.5*smooth(9,1,H);
    const at=n?Math.max(.6,H):.6; key.target.position.set(0,near?Math.min(at,1.4):at,-1); key.position.copy(key.target.position).add(from); key.shadow.needsUpdate=true;
  }
  function aim() {
    const k=smooth(22,40,H), far=smooth(22,46,H), sky=smooth(110,300,H);
    goal.look.set(mix(-.1,.0,k),want?mix(Math.max(.92,(H+1.12)/2),H-.62-.75*far*(1-sky)+.45*sky,k):1.02,mix(-.75,-.1,k));
    const h=want?mix(Math.max(3.45,H*1.03+2.2),mix(5.2,6.2,far),k):3.65; Object.assign(goal,{ turn:TURN+.10*Math.sin(H*.02)*k,up:mix(mix(want?.065:.05,.07,k),mix(.05,.10,sky),far),h,w:want?mix(Math.max(3.9,h*.95),4.6,k):5.0 });
  }
  return {
    height:8,width:8,dir:[0,0,1],look:[0,0,0],halo:'#8fb0ff',
    set(n) { want=n||0; walk.set(want); },
    update(t,dt) {
      if (first) for (const c of scene.children) if (c.isSprite) c.visible=false;
      const n=walk.step(dt); if (n!==seen) { seen=n; lay(n); }
      // De camera stijgt met de lat mee; alleen het kader zelf schuift rustig na. Zo is de springer ook onderweg heel in beeld.
      aim(); const lift=smooth(20,40,H)*H; shot.look.y+=lift-rode; rode=lift; pan(shot,goal,first||!dt?1:1-Math.exp(-dt*5)); first=false;
      // Slow motion: hij kantelt een klein beetje om de lat heen.
      flyer.position.y=Math.max(H+OVER,LOW)+.012*Math.sin(t*.9); flyer.rotation.set(.05*Math.sin(t*.7),.03*Math.sin(t*.45),0); flyer.position.z=.02*Math.sin(t*.6);
      const high=clamp((H-60)/(CEIL-60)), eye=shot.look.y+Math.sin(shot.up)*8; place.step(t,high,eye); clouds.uniforms.time.value=t; clouds.uniforms.power.value=smooth(40,90,H); clouds.mesh.visible=H>40; clouds.mesh.position.y=Math.max(0,H-152); moon.visible=H>60;
      scene.fog.near=60+300*high; scene.fog.far=420+600*high;
    },
  };
}
highJump.pieces=[...arenaPieces,...stock.pieces];
