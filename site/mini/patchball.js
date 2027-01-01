/* Witte vlakken op een voetbal. De bal bestaat altijd uit precies zoveel witte vlakken als de gok, met zwarte ertussen: eerst een bobbelig ding, dan een bal, dan een spiegelbal.
   Daarna groeit hij het stadion uit, tot een planeet van glitter. Zonder gok ligt hij onder een doek. */
import * as THREE from 'three';
import { V, clamp } from '../worlds.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { grit } from './optics.js';
import { viewfinder } from './viewfinder.js';
import { veil } from './planetball.js';
import { panelBall } from './panelball.js';
import { EVENING, SUN, cover as drape, eveningPitch } from './eveningpitch.js';

const EXACT=3600, SPACE=6.25, mix=(a,b,k)=>a+(b-a)*k;
const shades=[0,1,2,3].map(()=>[new THREE.Color(),new THREE.Color()]), tone=(a,b,k,i)=>shades[i][0].set(a).lerp(shades[i][1].set(b),k);
export function patchBall(root,kit) {
  const scene=root.parent; scene.background=null; scene.fog=null; const u={ uGrit:{ value:grit() },uTime:{ value:0 },uSpace:{ value:0 },uDusk:{ value:0 },uDisco:{ value:0 },uTurn:{ value:0 },uSize:{ value:1 },uCloth:{ value:1 },uSun:{ value:SUN.clone() } }, [,sun]=scene.children.filter(o=>o.isLight);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-5,right:8,top:5,bottom:-5,near:1,far:60 }); scene.add(sun.target);
  const world=eveningPitch(root,u), P=panelBall(root,EVENING,u), cloth=drape(root), hide=veil(root,[.10,.05,.16]); P.sew(12);
  // Een ring van glitter om de planeet.
  const RING=5200, rp=new Float32Array(RING*3), rc=new Float32Array(RING*3), c=new THREE.Color(); for (let i=0; i<RING; i++) { const a=i*2.399963, q=(i/RING), r=1.42+.62*Math.sqrt(q)+.05*Math.sin(i*7.1); rp.set([Math.cos(a)*r,.02*Math.sin(i*3.3),Math.sin(a)*r],i*3); c.setHSL((.08+.9*q+.1*Math.sin(i))%1,.75,.72); rc.set([c.r,c.g,c.b],i*3); }
  const rg=new THREE.BufferGeometry(); rg.setAttribute('position',new THREE.BufferAttribute(rp,3)); rg.setAttribute('color',new THREE.BufferAttribute(rc,3)); const ring=new THREE.Points(rg,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{ uTime:u.uTime,k:{ value:0 } },vertexShader:'attribute vec3 color; varying vec3 vC; uniform float uTime, k; void main(){ float q=float(gl_VertexID); vec4 e=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*e; vC=color*(.35+1.3*pow(.5+.5*sin(uTime*2.+q*1.7),6.)); gl_PointSize=step(fract(q*.61803),k)*(2.5+3.5*fract(q*.377))*projectionMatrix[1][1]*.20; }',fragmentShader:'varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; gl_FragColor=vec4(vC*smoothstep(1.,.1,d),1.); }' })); ring.frustumCulled=false; ring.visible=false; root.add(ring);
  const st={ l:-1,hop:0,sew:0,off:0,turn:0 }, eye=V(), look=V(); let n=0, real=false, first=true;
  viewfinder(scene,wide=>{ const narrow=smooth(1.15,.6,wide), fit=Math.max(1,.86/wide); if (u.uSpace.value) { const k=smooth(SPACE,9,st.l); return { eye:eye.set(0,1.5,8),look:look.set(0,0,0),half:mix(.235,.222,k)*Math.max(1,1.12/wide),near:.5,far:60 }; }
    const big=smooth(3.5,6.2,st.l); return { eye:eye.set(mix(-.25,0,narrow),mix(1.62,1.05,big),7.2),look:look.set(mix(.30,.12,narrow),mix(1.24,1.20,big)+.10*narrow,0),half:mix(.262,.215,big)*fit,near:.3,far:1600 }; });
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#ffcf8a',
    set(v,r) { n=v; real=!!r; },
    update(t,dt) {
      if (first) { first=false; for (const q of scene.children) if (q.isSprite) q.visible=false; }
      const lg=n?Math.log10(n):-1; st.l+=(lg-st.l)*glide(dt,2.6); if (Math.abs(lg-st.l)<.0008) st.l=lg; const l=st.l, where=hide(n&&lg>=SPACE?1:0,dt), { ball }=P; u.uTime.value=t; u.uSpace.value=where; world.field.visible=world.place.visible=!where; world.tufts.visible=!where&&l<4.6;
      // Een nieuw aantal: de bal wipt op en komt met andere vlakken neer.
      const want=Math.min(n,EXACT); if (real&&n===20&&st.sew) { P.sew(20,true); st.sew=20; } else if (n&&want!==st.sew) { if (!st.sew||!dt||st.hop>.28) { P.sew(want); st.sew=want; } else if (!st.hop) st.hop=.001; } if (st.hop) { st.hop+=dt*1.25; if (st.hop>=1) st.hop=0; } const up=st.hop?4*st.hop*(1-st.hop):0;
      st.off+=((n?1:0)-st.off)*glide(dt,n?3.4:5); if (Math.abs((n?1:0)-st.off)<.004) st.off=n?1:0; const k=st.off; u.uCloth.value=1-k; cloth.visible=k<.97&&!where; cloth.position.set(5*k*k,6.5*k*k,-1.5*k); cloth.rotation.set(.3*k,.9*k,-1.1*k); cloth.scale.setScalar(1-.25*k); ball.visible=k>.03||where>0;
      const mirror=smooth(2.25,3.5,l), G=10**(Math.max(0,Math.min(l,6.3)-3.5)*.68); u.uDusk.value=smooth(2.0,3.9,l); u.uDisco.value=smooth(2.5,3.7,l)*(1-smooth(5.4,6.3,l)*.5); u.uSize.value=G; world.place.scale.setScalar(1/G); P.u.uMirror.value=mirror; P.u.uRows.value=n>EXACT&&l>3.56?Math.round(mix(62,150,smooth(3.56,6.2,l))):0; P.u.uGlit.value=where?mix(.35,1,smooth(SPACE,9,l)):.35*smooth(4,6.2,l);
      st.turn+=dt*(.16+.25*mirror+.9*up); u.uTurn.value=st.turn/6.2832; 
      if (where) { const s=mix(.86,1.12,smooth(SPACE,8,l)); ball.position.set(0,0,0); ball.scale.setScalar(s); ball.rotation.set(.32,st.turn*.6,.22); ring.visible=l>6.5; ring.material.uniforms.k.value=smooth(6.5,9,l); ring.scale.setScalar(s*.98); ring.rotation.set(.16,t*.05,.30); u.uSun.value.set(-.55,.45,.70).normalize(); sun.castShadow=false; sun.target.position.set(0,0,0); sun.position.set(-22,18,28); mood(root,{ sky:.9,skyColor:'#b7a4ff',groundColor:'#5a2f80',key:2.6,keyColor:'#fff0dc',rim:1.2,rimColor:'#ff9ad8' }); return; }
      ring.visible=false; ball.scale.setScalar(1); ball.rotation.set(.38,st.turn+.5,.16,'YXZ'); u.uSun.value.copy(SUN); ball.position.set(0,P.lift()-.03+1.15*up,0);
      const d=u.uDusk.value; sun.castShadow=true; sun.target.position.set(1,.3,0); sun.position.copy(SUN).multiplyScalar(26).add(sun.target.position); mood(root,{ sky:mix(1.25,1.5,d),skyColor:tone('#dfe0f4','#b9a2ec',d,0),groundColor:tone('#8d8a4e','#6a5a78',d,1),key:mix(4.6,2.3,d),keyColor:tone('#ffd391','#ff9f86',d,2),rim:mix(1.5,1.2,d),rimColor:tone('#ffc98a','#a078ff',d,3) });
    } };
}
