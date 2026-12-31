// De Burj Khalifa: drie vleugels in een Y, trapsgewijs naar binnen. Het aantal verdiepingen is de gok; één verdieping is 3,6 meter.
import * as THREE from 'three';
import { rnd } from '../worlds.js';
import { join, noise } from '../clay.js';
import { bake } from '../craft.js';
import { matte, blot } from '../studio.js';
import { follow, framing, smooth } from './diorama.js';
import { farGlow } from './backdrop.js';
import { tamed } from './flow.js';
import { ground, mood } from './growth.js';
import { tau } from './kit.js';

const FLOOR=3.6, OUT=[17,27,37,47,57,67], WIDE=11.5;
let shapes;
/* Alles staat op hoogte 0..1 = begane grond..dak. wall loopt door als maat langs de gevel, cap = 1 op een dakvlak. */
function prism(out,points,top) {
  const base=out.pos.length/3; let walk=0;
  const n=points.length;
  for (let i=0; i<=n; i++) {
    const [x,z]=points[i%n], [px,pz]=points[(i+n-1)%n], [qx,qz]=points[(i+1)%n];
    if (i) walk+=Math.hypot(x-px,z-pz);
    const nx=qz-pz, nz=-(qx-px), l=Math.hypot(nx,nz)||1;
    for (const y of [0,top]) { out.pos.push(x,y,z); out.nor.push(nx/l,0,nz/l); out.wall.push(walk); out.cap.push(0); }
    if (i<n) { const a=base+i*2; out.index.push(a,a+2,a+1,a+1,a+2,a+3); }
  }
  const roof=out.pos.length/3, c=points.reduce((s,p)=>[s[0]+p[0]/n,s[1]+p[1]/n],[0,0]);
  for (const [x,z] of [c,...points]) { out.pos.push(x,top,z); out.nor.push(0,1,0); out.wall.push(0); out.cap.push(1); }
  for (let i=0; i<n; i++) out.index.push(roof,roof+1+(i+1)%n,roof+1+i);
}
function tower() {
  const out={pos:[],nor:[],wall:[],cap:[],index:[]};
  const circle=(r,n=26)=>Array.from({length:n},(_,i)=>{ const a=-i/n*tau; return [Math.sin(a)*r,Math.cos(a)*r]; });
  for (let w=0; w<3; w++) {
    const a=w/3*tau+.52, s=Math.sin(a), c=Math.cos(a), turn=([x,z])=>[x*c+z*s,-x*s+z*c];
    OUT.forEach((far,i)=>{
      // Elke volgende trap is lager; de drie vleugels verspringen als een wenteltrap.
      const top=.945-(i*3+w)*.0505, wide=WIDE*(1-.05*i), arc=Array.from({length:11},(_,k)=>{ const q=k/10*Math.PI; return [Math.cos(q)*wide,far-wide*.9+Math.sin(q)*wide*.9]; });
      prism(out,[[wide,0],...arc,[-wide,0]].reverse().map(turn),top);
    });
  }
  prism(out,circle(13.5),.972); prism(out,circle(10.4),1);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(out.pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(out.nor,3));
  g.setAttribute('wall',new THREE.Float32BufferAttribute(out.wall,1)); g.setAttribute('cap',new THREE.Float32BufferAttribute(out.cap,1)); g.setIndex(out.index);
  return g;
}
// Glas en staal. Elke verdieping is een lichte band; terrassen vallen altijd op een hele verdieping.
function facade(floors,lines) {
  const m=new THREE.MeshStandardMaterial({color:'#8fb3d2',roughness:.3,metalness:.12});
  m.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,{floors,lines});
    sh.vertexShader='attribute float wall,cap; uniform float floors; varying float vWall,vCap,vUp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y=max(1.,ceil(position.y*floors-.001))/floors*step(.0001,position.y); vWall=wall; vCap=cap; vUp=transformed.y*floors;');
    sh.fragmentShader=`varying float vWall,vCap,vUp; uniform float lines,floors;
      float th(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }\n`+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float f=fract(vUp), id=floor(vUp), fw=fwidth(vUp), seenF=clamp(1.5-fw*2.4,0.,1.)*lines;
      float w=vWall/2.6, ww=fwidth(w), seenW=clamp(1.4-ww*2.,0.,1.);
      float slab=smoothstep(.2+fw,.2,f)+smoothstep(.93,1.,f)*.4, fin=smoothstep(.14+ww,.14,abs(fract(w)-.5));
      float pane=th(vec2(floor(w),id*lines))*seenW;
      float up=vUp/floors;
      vec3 glass=mix(vec3(.13,.25,.42),vec3(.36,.56,.76),.35+.65*up)*(.86+.3*pane);
      glass=mix(glass,vec3(1.,.83,.5),step(.93,pane)*.65*lines);
      // Een technische verdieping om de zoveel lagen is donkerder.
      vec3 steel=vec3(.80,.87,.93);
      vec3 c=mix(glass,steel,clamp(slab*seenF+(1.-seenF)*.17*lines,0.,1.));
      c=mix(c,steel,fin*.6*seenW+(1.-seenW)*.2);
      diffuseColor.rgb=mix(c,vec3(.78,.80,.84),vCap);`);
  };
  return m;
}
const spire=()=>bake((g,{ disc })=>{
  // Slank torentje op het dak; hoogte 1.
  for (const [r,a,b] of [[7.6,0,.13],[5.6,.13,.27],[4,.27,.42],[2.6,.42,.6],[1.5,.6,.8],[.75,.8,1]]) { disc(g,'#c9dbea',0,(a+b)/2,0,r,b-a,r*.93,18); disc(g,'#f1f6fa',0,b,0,r*1.05,.004,r*1.05,18); }
});
const palm=()=>bake((g,{ rod,curve })=>{ rod(g,'#8a6a46',[0,0,0],[.3,7,0],.32); for (let i=0; i<8; i++) { const a=i/8*tau; curve(g,['#4e9a52','#3f8648'][i%2],[[.3,7,0],[.3+Math.sin(a)*1.8,7.9,Math.cos(a)*1.8],[.3+Math.sin(a)*3.4,6.6,Math.cos(a)*3.4]],.28); } });
const house=()=>bake((g,{ box })=>{ box(g,'#ffffff',0,.5,0,1,1,1); for (let i=0; i<5; i++) for (const [x,z,w,d] of [[0,.502,.86,.01],[.502,0,.01,.86],[-.502,0,.01,.86]]) box(g,'#8199b8',x,.14+i*.18,z,w,.08,d); box(g,'#ece4d8',0,1.01,0,1.04,.03,1.04); });

const IDLE=58; // verdiepingen zonder gok
export function burjKhalifa(root,kit) {
  shapes??={tower:tower(),spire:spire(),palm:palm(),house:house()};
  mood(root,{sky:1.5,key:3.0,rim:2.7,keyColor:'#ffeccb',rimColor:'#bfe0ff',from:[-6,7,6]});
  const { group,mesh,batch,disc }=kit, view={width:6.6,height:7.4,dir:[1.6,1.9,10],look:[0,0,0],halo:'#9fd3ff'};
  const all=group(root), frame=framing(all,view.dir,6.2,7.0), walk=follow(8), glow=farGlow(root), floors={value:IDLE}, lines={value:0}, skin=matte();
  const tone=new THREE.Color(), a=new THREE.Color('#d9b67f'), b=new THREE.Color('#f0d7a6');
  ground(all,{rx:560,rz:430,fade:.7,color:(x,z)=>tone.copy(a).lerp(b,noise(x*.012+30,1,z*.016+30))});
  // Voet, waterpartij, palmen en lage bouw geven maat.
  disc(all,'#cfd3d6',0,1.2,0,86,2.4,84,64); disc(all,'#e9e4d8',0,2.6,0,74,1.2,73,64);
  const pool=disc(all,new THREE.MeshStandardMaterial({color:'#35b3cf',roughness:.18}),70,1.1,150,1,1.4,1,64); pool.scale.set(118,1,52);
  const rim=disc(all,'#efe6d2',70,.6,150,1,1.2,1,64); rim.scale.set(125,1,59);
  batch(all,shapes.palm,skin,30).update(30,(o,i)=>{ const q=i/30*tau, k=i%2; o.position.set(k?70+Math.sin(q)*131:Math.sin(q)*97,0,k?150+Math.cos(q)*65:Math.cos(q)*97); if (!k&&o.position.z>70&&o.position.x>-30) o.scale.setScalar(.001); else o.scale.setScalar(1.5+.5*rnd(i)); o.rotation.y=i; });
  const lots=[]; for (let i=0; i<130&&lots.length<44; i++) { const q=i*2.399963, r=150+29*Math.sqrt(i), x=Math.sin(q)*r*1.1, z=Math.cos(q)*r*.9; if (z>60&&Math.abs(x-60)<175||z>210) continue; lots.push([x,z,i]); }
  batch(all,shapes.house,skin,44).update(lots.length,(o,k)=>{ const [x,z,i]=lots[k]; o.position.set(x,0,z); o.rotation.y=(i%4)*.12; o.scale.set(24+16*rnd(i),(18+62*rnd(i+5)**2)*(z>40?.5:1),24+14*rnd(i+9)); return ['#f3e6cd','#e6d3b2','#fbf3e2','#dcc7a2'][i%4]; });
  blot(all,140,120,'#5a3d2c',.5,.6);
  const high=group(all,0,3,0), body=mesh(high,shapes.tower,facade(floors,lines)), top=mesh(high,shapes.spire,matte({roughness:.4}));
  body.frustumCulled=false;
  const clouds=group(all), drift=kit.clouds(clouds,'#f4f9ff',[[-2.6,.1,-1.4,.9],[2.5,-.7,1.3,.75],[1.7,1.3,-1.6,.7]]);
  return {
    ...view,
    set(n) { walk.set(tamed(n,420,1100)); lines.value=1; },
    update(t,dt) {
      glow(); drift(t);
      const n=walk.step(dt), show=n||IDLE, H=show*FLOOR, wide=1+.9*smooth(400,1100,show);
      floors.value=Math.max(1,Math.round(show));
      body.scale.set(wide,H,wide);
      const tip=Math.min(H*.415,.415*H); top.position.y=H; top.scale.set(wide*Math.min(1,.35+show/90),tip,wide*Math.min(1,.35+show/90));
      // Boven de duizend meter prikt de toren door de wolken.
      const sky=smooth(330,700,show); clouds.visible=sky>.01; clouds.position.y=1250; clouds.scale.setScalar(Math.max(.01,sky)*190);
      all.rotation.y=.02*Math.sin(t*.3);
      const all2=[[-80*wide,80*wide,0,H+tip,-70,70],[-190,190,0,60,-120,190]];
      frame(all2,[[-88,88,0,Math.max(40,H+tip),-70,95],1-smooth(20,90,show),2.6]);
    },
  };
}
