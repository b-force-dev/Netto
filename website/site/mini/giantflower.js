/* De reuzenbloem van Borneo, op de bodem van een dampend oerwoud. Zonder gok is hij een dichte knop.
   Elke gok die tien keer zo groot is, maakt de bloem ruim tweeënhalf keer zo breed; de plek eromheen zegt niets over de maat. Hoe groter, hoe meer vliegen.
   Boven de tienduizend groeit hij door het bladerdak, en ten slotte ligt hij over de heuvels. */
import * as THREE from 'three';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { JUNGLE_PARTS, SUN, jungle, leafy } from './flowerjungle.js';
import { mood } from './growth.js';
import { tau } from './kit.js';
import { grit } from './optics.js';
import { flower, fly, midge, onPetal, shade, spikes, unfold, wings } from './rafflesia.js';
import { viewfinder } from './viewfinder.js';

const mix=(a,b,k)=>a+(b-a)*k, size=l=>.47*2.6**Math.min(l,2.4)*1.75**Math.max(0,l-2.4), zoom=r=>Math.sqrt(1+(r/2.5)**2), NEAR=16, MANY=520;
// Zitplaatsen: lap, lengte, breedte, draai.
const SEATS=[[0,.60,-.38,.55],[4,.50,.30,1.2],[1,.66,.1,-2.0],[2,.5,.2,.4]];

export function giantFlower(root,kit,item) {
  const scene=root.parent, { mesh,group }=kit, u={ uGrit:{ value:grit() },uTime:{ value:0 },uHigh:{ value:0 },uFar:{ value:30 },uGlade:{ value:.05 },uOpen:{ value:0 } }; scene.background=null; scene.fog=null; const [,sun]=scene.children.filter(o=>o.isLight);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02; sun.shadow.radius=4; scene.add(sun.target);
  const wood=jungle(root,u), plant=group(root), put=(g,m)=>{ const q=mesh(plant,g,m); q.castShadow=q.receiveShadow=true; q.frustumCulled=false; return q; };
  const bloom=put(flower(),leafy(u,{ key:'bloem',options:{ roughness:.62 },through:.10,glsl:'diffuseColor.rgb*=.86+.28*texture2D(uGrit,vP.xz*.9).a;',after:s=>unfold(s,u) })); bloom.customDepthMaterial=shade(u); const heart=put(spikes(),leafy(u,{ key:'hart',options:{ roughness:.6 } }));
  // Stank: een groenige sliert uit het gat.
  const reek=mesh(root,new THREE.PlaneGeometry(1,1).translate(0,.5,0),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ ...u,uK:{ value:0 } },vertexShader:'varying vec2 q; void main(){ q=uv; vec3 s=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),1.); vec4 c=viewMatrix*vec4(modelMatrix[3].xyz+vec3(0.,position.y*s.y,0.),1.); c.x+=position.x*s.x; gl_Position=projectionMatrix*c; }',fragmentShader:'varying vec2 q; uniform sampler2D uGrit; uniform float uTime, uK; void main(){ float x=q.x-.5+.10*sin(q.y*7.-uTime*.8)*q.y, n=texture2D(uGrit,vec2(x*.55,q.y*.45-uTime*.05)).r*.6+texture2D(uGrit,vec2(x*1.3+.4,q.y*.9-uTime*.08)).g*.4, w=.10+.34*q.y; float a=smoothstep(.40,.66,n)*smoothstep(w,w*.3,abs(x))*smoothstep(0.,.10,q.y)*smoothstep(1.,.35,q.y); gl_FragColor=vec4(.74,.80,.42,a*.42*uK); }' })); reek.frustumCulled=false; reek.renderOrder=4;
  const shell=leafy(u,{ key:'vlieg',options:{ roughness:.35 } }), many=(g,n)=>{ const m=new THREE.InstancedMesh(g,shell,n); m.frustumCulled=false; m.castShadow=true; root.add(m); return m; }, close=many(fly(),NEAR), swarm=many(midge(),MANY); swarm.castShadow=false;
  const flap=new THREE.MeshStandardMaterial({ color:'#eaf6ff',transparent:true,opacity:.46,roughness:.25,side:2,depthWrite:false }); flap.onBeforeCompile=s=>{ s.uniforms.uTime=u.uTime; s.vertexShader='attribute float wiek; uniform float uTime;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float id=float(gl_InstanceID), rest=step(id,3.5), a=mix(.25+.75*sin(uTime*58.+id*2.1),.10+.05*sin(uTime*3.+id),rest); transformed.y+=abs(wiek)*sin(a); transformed.x*=mix(1.,cos(a),.5); }'); }; const veils=new THREE.InstancedMesh(wings(),flap,NEAR); veils.frustumCulled=false; veils.renderOrder=5; root.add(veils);
  if (item.signs) for (const [m,c,x,y,z,a,r] of [['+','#9c8a5c',-3.1,.34,.9,.62,.3],['×','#7f8f4a',2.9,.30,1.5,.58,-.3],['÷','#a5794a',-2.3,.27,2.3,.5,.25]]) { const s=kit.sign(root,c,m,x,y,z,a,.16); s.rotation.y=r; s.traverse(o=>{ o.castShadow=true; }); }

  const O=new THREE.Object3D(), A=V(), B=V(), C=V(), X=V(), Y=V(), Z=V(), M=new THREE.Matrix4(), look=V(), eye=V(), st={ l:0,open:0,r:.5 }; let n=0, first=true;
  viewfinder(scene,w=>{ const s=zoom(st.r), h=u.uHigh.value, slim=smooth(1.15,.6,w), tilt=mix(.47,.34,h), D=9.6*s; look.set(0,mix(.42,.75,h)*mix(s,st.r*.35+.3,.5),mix(-.25,-.1,h)*s); eye.set(look.x,look.y+D*Math.sin(tilt),look.z+D*Math.cos(tilt)); return { eye,look,half:mix(.285,.36,h)*Math.max(1,mix(1.10,1.0,slim)/w),near:.3*s,far:3200 }; });
  return { width:4,height:4,dir:[0,1,1],look:[0,0,0],halo:'#000000',
    set(v) { n=v||(item.signs?45:0); },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; }
      u.uTime.value=t; const lg=n?Math.log10(n):0; st.l+=(lg-st.l)*glide(dt,2.6); if (Math.abs(lg-st.l)<.0008) st.l=lg; st.open+=((n?1:0)-st.open)*glide(dt,2.4); if (Math.abs((n?1:0)-st.open)<.002) st.open=n?1:0;
      const pulse=.5+.5*Math.sin(t*1.3), r=st.r=size(st.l)*mix(1.5,1,st.open), high=u.uHigh.value=smooth(3.55,4.9,st.l), s=zoom(r); u.uOpen.value=st.open*(.985+.015*pulse); u.uFar.value=mix(34*Math.max(1,s*.85),62*s,high); u.uGlade.value=.05/(s*s); plant.scale.set(r*(1+.008*pulse),r*(1+.03*pulse),r*(1+.008*pulse)); plant.rotation.y=.10; plant.position.y=.01; heart.visible=st.open>.25; wood.grow(r,high,9.6*s);
      reek.position.set(0,.25*r,0); reek.scale.set(r*1.7,r*2.5,1); reek.material.uniforms.uK.value=smooth(.6,1,st.open);
      // Vliegen: een paar zitten te smullen, de rest danst eromheen. Ze lijken op elke afstand even groot.
      const body=.36*s, sit=st.open>.9?4:0, air=n?Math.floor(3+2.2*st.l):2, pack=Math.floor(MANY*smooth(1.6,7,st.l)); let k=0;
      for (let i=0; i<4; i++) { const [p,a,b,turn]=SEATS[i], on=smooth(.85,1,st.open)*(i===0||st.l>.35*i?1:0), z=body*mix(.92,.72,i/3)*on; A.copy(onPetal(p,a,b)); Y.copy(onPetal(p,a,b+.12)).sub(A); X.copy(onPetal(p,a+.08,b)).sub(A); C.crossVectors(X,Y).normalize(); if (C.y<0) C.negate(); A.multiply(plant.scale).applyAxisAngle(B.set(0,1,0),.10); const face=turn+.35*Math.sin(t*.5+i*2)*smooth(.3,.9,Math.sin(t*.31+i)); Z.set(Math.sin(face),0,Math.cos(face)); X.crossVectors(C,Z).normalize(); Z.crossVectors(X,C); M.makeBasis(X,C,Z).scale(B.set(z,z*(1+.05*Math.sin(t*7+i*2)),z)).setPosition(A.addScaledVector(C,-.01*r)); if (on<.02) M.makeScale(0,0,0); close.setMatrixAt(k,M); veils.setMatrixAt(k++,M); }
      const orbit=(i,out)=>{ const f=.32+.25*rnd(i*3), a=t*f*(i%2?1:-1)+i*2.4, q=.55+.75*rnd(i*7+1), e=.16*Math.sin(t*2.1+i*3); return out.set(Math.sin(a)*(q+e)*r*1.05,.5*r+(.35+.75*rnd(i*5))*Math.max(r,1.0)*(.75+.25*Math.sin(t*1.1+i*1.7))+.12*s*Math.sin(t*4.3+i),Math.cos(a)*(q+e)*r*1.05); };
      const place=(i,scale,into,at)=>{ orbit(i,A); const keep=t; t+=.06; orbit(i,B); t=keep; B.sub(A); O.position.copy(A); O.rotation.set(-.15+.2*Math.sin(t*5+i),Math.atan2(B.x,B.z),.25*Math.sin(t*3.7+i),'YXZ'); O.scale.setScalar(scale); O.updateMatrix(); into.setMatrixAt(at,O.matrix); };
      for (let i=0; i<air&&k<NEAR; i++) { place(i+3,body*(.72+.3*rnd(i)),close,k); veils.setMatrixAt(k,O.matrix); k++; } close.count=veils.count=k; for (let i=0; i<pack; i++) place(i+40,body*mix(.34,.22,rnd(i*3)),swarm,i); swarm.count=pack; swarm.visible=pack>0; close.instanceMatrix.needsUpdate=veils.instanceMatrix.needsUpdate=swarm.instanceMatrix.needsUpdate=true;
      const w=mix(Math.max(5.5,r*1.7),Math.max(40,r*2.0),high), c=sun.shadow.camera; if (Math.abs(c.right-w)>w*.004) { Object.assign(c,{ left:-w,right:w,top:w,bottom:-w,near:1,far:w*8 }); c.updateProjectionMatrix(); } sun.target.position.set(0,0,0); sun.position.copy(SUN).multiplyScalar(w*4); sun.shadow.normalBias=.004*w;
      mood(root,{ sky:mix(1.15,1.0,high),skyColor:'#cfe0a8',groundColor:'#4b3a26',key:mix(4.6,3.9,high),keyColor:'#fff0c4',rim:.8,rimColor:'#f2ffc0' });
    } };
}
giantFlower.pieces=[...JUNGLE_PARTS,flower,spikes,fly,midge,wings];
