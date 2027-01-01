/* De kikker surft op een platte steen over het bergmeer. Elke plons met kring is één stuiter; het spoor slingert van de overkant naar je toe.
   Met niets getypt zit hij klaar op de steigerpaal. Bij een gekke gok surft hij om de aarde heen en daarna de ruimte in. */
import * as THREE from 'three';
import { join, noise } from '../clay.js';
import { matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { dome, lens } from './optics.js';
import { KEY, POST, SKY, SUN, forest, jetty, ringlets, shared, terrain, water } from './lake.js';
import { frog } from './frog.js';
import { orbit } from './orbit.js';

const mix=(a,b,k)=>a+(b-a)*k, MOST=1500, FINE=[56,280,MOST]; // zoveel plonsen op het meer, daarna de aarde rond; tot FINE[0] zijn ze rijk uitgewerkt, daarna eenvoudiger
const EYE=V(0,7.4,9), TILT=.150, HALF=Math.tan(Math.PI/12), LOW=.380, HIGH=.080; // de camera boven het water, en tussen welke kijkhoeken het spoor ligt

/* ---------- de steen ---------- : plat, rond en glad geslepen, met een ader van kwarts. Straal 1. */
function pebble() {
  const g=new THREE.SphereGeometry(1,64,36), p=g.attributes.position; for (let i=0; i<p.count; i++) { let x=p.getX(i), y=p.getY(i), z=p.getZ(i); const r=Math.hypot(x,z), e=r>1e-6?Math.min(1,r)**.80/r:0; x*=e; z*=e; const w=1+.05*noise(x*1.3+5,1,z*1.3+5)-.03*Math.cos(Math.atan2(x,z)*3+1); p.setXYZ(i,x*w,(Math.sign(y)*Math.abs(y)**.9*.215+.020*(noise(x*2.2+3,y*2+1,z*2.2)-.5))*(1-.10*x),z*w*.86); } g.computeVertexNormals(); return g;
}
function slate(u) {
  const m=new THREE.MeshStandardMaterial({ color:'#ffffff',roughness:.50 }); m.onBeforeCompile=s=>{ s.uniforms.uGrit=u.uGrit; s.vertexShader='varying vec3 vP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvP=position;');
    s.fragmentShader='varying vec3 vP; uniform sampler2D uGrit; float veined;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      vec2 q=vP.xz+vP.y*.6; float a=texture2D(uGrit,q*.19).r, b=texture2D(uGrit,q*.9).g, c=texture2D(uGrit,q*2.9).a, e=texture2D(uGrit,q*.45+.3).r-.5;
      float l1=abs(vP.x*.82+vP.z*.42-.20+e*.22), l2=abs(vP.x*.95+vP.z*.16+.30+e*.15), l3=abs(vP.x*.3-vP.z*.9+.12+e*.4); veined=max(smoothstep(.060+.03*b,.030,l1),max(smoothstep(.020,.008,l2)*.85,smoothstep(.009,.003,l3)*.55*smoothstep(.45,.6,a)));
      vec3 k=mix(vec3(.085,.115,.155),vec3(.235,.275,.325),a*.8+.3*b-.05); k*=.80+.42*c; k=mix(k,vec3(.80,.77,.72)*(.82+.3*b),veined); diffuseColor.rgb*=k;`).replace('#include <roughnessmap_fragment>','float roughnessFactor=mix(roughness,.34,veined)+.22*(texture2D(uGrit,vP.xz*1.6).r-.5);'); }; return m;
}

/* ---------- plons ---------- : een open kroon met vingers, losse druppels en een straal in het midden. Straal 1, onder blauwgroen en boven wit. */
function crown(S,N,drops) {
  const pos=[], idx=[], col=[], low=new THREE.Color('#3f93a6'), top=new THREE.Color('#ffffff'), c=new THREE.Color(), shade=(y,k=1)=>{ c.copy(low).lerp(top,smooth(0,.62,y)).multiplyScalar(k); col.push(c.r,c.g,c.b); };
  const tip=j=>.50+.62*(.5+.5*Math.cos(j/S*tau*(S/4)))*(.72+.5*rnd(Math.floor(j/4+.5)%(S/4)+3));
  for (let i=0; i<=N; i++) for (let j=0; j<=S; j++) { const v=i/N, a=j/S*tau, h=v*tip(j%S), r=.52+.48*v**1.5*(.75+.35*tip(j%S)); pos.push(Math.sin(a)*r,h*1.02-.03,Math.cos(a)*r); shade(h); if (i<N&&j<S) { const p=i*(S+1)+j, q=p+S+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setIndex(idx); g.computeVertexNormals();
  const list=[[g]], drop=(x,y,z,s)=>list.push([new THREE.IcosahedronGeometry(s,N>3?1:0).translate(x,y,z),'#ffffff']);
  for (let k=0; k<drops; k++) { const a=k/drops*tau+.3*rnd(k), r=1.02+.42*rnd(k*3); drop(Math.sin(a)*r,.72+.85*rnd(k*5),Math.cos(a)*r,.045+.055*rnd(k*7)); }
  if (drops) { list.push([new THREE.LatheGeometry([[.24,0],[.12,.16],[.085,.55],[.10,.86],[.0,1.02]].map(p=>new THREE.Vector2(...p)),N>3?12:5),'#dff4f6']); drop(.02,1.28,0,.10); drop(-.05,1.56,.03,.06); }
  return join(list);
}
// Het wit van een plons licht op tegen de zon. De laatste plonsen spatten het hoogst: run loopt langs het spoor.
function froth(run) {
  const m=new THREE.MeshStandardMaterial({ vertexColors:true,side:2,roughness:.35,emissive:'#8fa6bf',emissiveIntensity:.42 });
  m.onBeforeCompile=s=>{ s.uniforms.run=run; s.vertexShader='uniform float run;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float age=run-float(gl_InstanceID), k=age>0.?exp(-age*.55)*smoothstep(0.,.35,age):0.; transformed.y*=1.+.55*k; transformed.xz*=1.+.12*k; }'); }; return m;
}
/* Het boogje van plons naar plons, als een streep druppels. */
function arcs(parent,run) {
  const pos=[], idx=[], N=7; for (let i=0; i<=N; i++) for (let j=0; j<3; j++) { const a=j/3*tau; pos.push(i/N,Math.sin(a),Math.cos(a)); if (i<N) { const p=i*3+j, q=i*3+(j+1)%3; idx.push(p,q,p+3,q,q+3,p+3); } }
  const g=new THREE.InstancedBufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); const from=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4), to=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4); g.setAttribute('a',from); g.setAttribute('b',to); g.instanceCount=0;
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:{ run },vertexShader:`attribute vec4 a, b; uniform float run; varying float t, fresh, dots; void main(){ t=position.x; float age=run-float(gl_InstanceID)-t; fresh=age>0.?exp(-age*.5):0.; vec3 d=b.xyz-a.xyz, p=mix(a.xyz,b.xyz,t); p.y+=4.*t*(1.-t)*a.w; dots=b.w;
      vec3 f=normalize(vec3(d.x,d.y+4.*(1.-2.*t)*a.w,d.z)), s=normalize(cross(f,vec3(0.,1.,.01))), u=cross(s,f); float w=distance(p,cameraPosition)*.0021*(1.+.8*fresh); p+=(s*position.y+u*position.z)*w; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader:'varying float t, fresh, dots; void main(){ if (fract(t*dots)>.58) discard; gl_FragColor=vec4(mix(vec3(1.,.93,.80),vec3(1.),fresh),1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled=false; parent.add(m);
  return { mesh:m,put(i,A,B,h,dots) { from.setXYZW(i,...A,h); to.setXYZW(i,...B,dots); },done(n) { g.instanceCount=n; m.visible=n>0; from.needsUpdate=to.needsUpdate=true; } };
}
// Zijn rode sjaal wappert achter hem aan.
function scarf() {
  const pos=[], idx=[], N=26; for (let i=0; i<=N; i++) for (const s of [-1,1]) { const q=i/N; pos.push(-.16-1.25*q,.02+.30*q,-.18-.25*q+s*(.085+.05*q)*Math.min(1,(1-q)*9+.05)); if (i<N) { const p=i*2; idx.push(p,p+1,p+2,p+1,p+3,p+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

let shapes;
export function* skipping(root,kit,item) {
  const { group,mesh }=kit, scene=root.parent;
  if (!shapes) { const q={}; q.stone=pebble(); yield; q.crowns=[crown(32,4,11),crown(20,3,6),crown(8,2,0)]; yield; q.frog=frog(); yield; q.scarf=scarf(); shapes=q; }
  const u=shared(); dome(root,SKY,u); mood(root,{ sky:1.35,skyColor:'#aebfe0',groundColor:'#7d6a58',key:3.6,keyColor:'#ffc083',rim:2.6,rimColor:'#ffcf96' });
  const [,sun,back]=scene.children.filter(o=>o.isLight); back.position.copy(SUN).multiplyScalar(20).setY(3.4); const face=new THREE.DirectionalLight('#f3e4e6',1.9); face.position.set(1.5,3.4,6); scene.add(face,sun.target);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0005; sun.shadow.normalBias=.012; sun.shadow.radius=3; yield;
  const place=group(root); terrain(place,u); yield; forest(place,u); yield; jetty(place); yield;
  const lake=water(place,u), ripple=ringlets(place,lake,u,MOST), run={ value:0 };

  // De surfer: steen, kikker en sjaal. Maat 1 is de straal van de steen.
  const rider=group(root), rock=slate(u), skin=matte({ roughness:.62 }), stone=mesh(rider,shapes.stone,rock), hop=group(rider,0,.19,-.05); hop.scale.setScalar(1.22);
  const torso=mesh(hop,shapes.frog.body,skin), neck=group(hop,...shapes.frog.neck), head=mesh(neck,shapes.frog.head,skin), eyes=mesh(neck,shapes.frog.eyes,skin);
  const wool=new THREE.MeshStandardMaterial({ color:'#b9221d',side:2,roughness:.8 }), wind={ value:0 }; wool.onBeforeCompile=s=>{ s.uniforms.wind=wind; s.vertexShader='uniform float wind;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n{ float q=clamp((-position.x-.16)/1.25,0.,1.); transformed.y+=q*.16*sin(q*7.-wind); transformed.z+=q*.10*sin(q*5.-wind*.8+1.); }'); };
  const flag=mesh(neck,shapes.scarf,wool), loop=mesh(neck,new THREE.TorusGeometry(.222,.052,10,30).rotateX(Math.PI/2-.25),wool,0,-.055,-.02); loop.scale.set(1,1,.86);
  for (const o of [stone,torso,head,flag,loop]) o.castShadow=o.receiveShadow=true;

  lake.hide.push(rider); const foam=froth(run), splash=shapes.crowns.map((g,i)=>{ const n=FINE[i]; const m=new THREE.InstancedMesh(g,foam,n); m.frustumCulled=false; m.count=0; place.add(m); lake.hide.push(m); return m; }), bows=arcs(place,run); lake.hide.push(bows.mesh);
  let space; // pas gebouwd als iemand zo ver gokt
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ transparent:true,depthTest:false,depthWrite:false,uniforms:{ k:{ value:0 } },vertexShader:'void main(){ gl_Position=vec4(position.xy,0.,1.); }',fragmentShader:'uniform float k; void main(){ gl_FragColor=vec4(1.,.90,.76,k); }' })); veil.frustumCulled=false; veil.renderOrder=20; root.add(veil);

  /* ---------- het spoor ---------- : gelijke stappen op het scherm langs een slinger; hoe meer stuiters, hoe meer bochten. */
  const o=new THREE.Object3D(), RIDE=V(), K=900, line=new Float32Array((K+1)*3); let key='';
  function spot(a,x,out) { const d=EYE.y/Math.tan(a); return out.set(x*Math.hypot(d,EYE.y),0,EYE.z-d); } // a: hoek onder de horizon, x: zijwaarts als tangens
  const P=V(), A=V();
  function lay(n,wide) {
    const id=n+'/'+wide.toFixed(2); if (id===key) return; key=id; const half=HALF*Math.min(1.9,wide)*.86, b=.60*Math.sqrt(n*1.15/Math.max(.9,wide))+.15, span=.40+.60*smooth(-.3,2.9,Math.log10(n));
    // s loopt van dichtbij (0) naar de overkant (1).
    const at=s=>[mix(LOW,HIGH,(s*span)**.80),half*(1-.10*s)*Math.sin(.55-b*Math.PI*s)*mix(.55,1,smooth(0,.9,Math.log10(n)+.1*s))]; let sum=0, px=0, py=0;
    for (let i=0; i<=K; i++) { const [a,x]=at(i/K), near=(a/LOW)**.42; if (i) sum+=Math.hypot(x-px,a-py)/near; px=x; py=a; line[i*3]=a; line[i*3+1]=x; line[i*3+2]=sum; }
    const gap=sum/Math.max(1,n-.4), spots=[]; for (let i=0,k=0; i<n; i++) { const aim=Math.min(sum,i*gap); while (k<K-1&&line[k*3+5]<aim) k++; const c=k*3, q=clamp((aim-line[c+2])/Math.max(1e-6,line[c+5]-line[c+2])), a=mix(line[c],line[c+3],q); spot(a,mix(line[c+1],line[c+4],q),P); spots.push([P.x,0,P.z,a]); }
    // Nummer 0 is de verste plons, de laatste ligt vlak achter de surfer.
    spots.reverse(); const set=splash[FINE.findIndex(q=>n<=q)]; for (const m of splash) m.count=m===set?n:0;
    const sizeOf=([x,,z,a])=>Math.min(.115,gap*.66)*(a/LOW)**.42*Math.hypot(x,EYE.y,EYE.z-z); spots.forEach((q,i)=>{ const r=sizeOf(q); o.position.set(q[0],0,q[2]); o.rotation.set(0,i*2.1,0); o.scale.set(r*.62,r*1.0,r*.62); o.updateMatrix(); set.setMatrixAt(i,o.matrix); ripple.put(i,q[0],q[2],r*1.05); const to=spots[i+1]; if (to) { const d=Math.hypot(to[0]-q[0],to[2]-q[2]); bows.put(i,q.slice(0,3),to.slice(0,3),Math.min(.62*d,r*2.6),Math.max(5,Math.min(15,gap*190))); } });
    set.instanceMatrix.needsUpdate=true; last=spots[n-1]; lastSize=sizeOf(last); ripple.done(n);
  }
  let last=[0,0,0], lastSize=1;

  const view=lens(scene,item,{ near:.06,far:1400,room:1 }), pts=[V(),V()], goal=[V(),V()], s={ turn:0,tilt:.1,l:0,mode:0,fade:0,up:0 }; let n=0, first=true, beat=0;
  const pt=V(), F=V(0,Math.sin(TILT),Math.cos(TILT)), U=V(0,Math.cos(TILT),-Math.sin(TILT));
  return { width:6,height:4,dir:[0,.15,1],look:[0,.5,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      u.uTime.value=t; wind.value=t*7; const k=first?1:glide(dt,4.2), away=n>MOST?1:0;
      // Van het meer naar de ruimte gaat door een lichte waas.
      if (s.mode!==away) { s.fade=dt&&!first?Math.min(1,s.fade+dt*3.4):1; if (s.fade>=1) { if (!dt) s.fade=0; s.mode=away; s.l=Math.log10(Math.max(1,n)); beat=0; first=true; } } else s.fade=dt?Math.max(0,s.fade-dt*2.6):0;
      veil.material.uniforms.k.value=s.fade; veil.visible=s.fade>0; const out=s.mode===1; u.uHigh.value=out?1:0; place.visible=!out; if (out) space??=orbit(root,u); if (space) space.group.visible=out;
      const L=Math.log10(Math.max(1,n)); s.l+=(L-s.l)*(first?1:glide(dt,5)); if (Math.abs(L-s.l)<.0015) s.l=L; view.used=0; const blink=t%4.3; eyes.scale.y=dt&&blink<.15?Math.max(.1,Math.abs(blink-.075)/.075):1;
      if (out) {
        const l=Math.max(3.2,s.l), slim=smooth(1.15,.70,view.wide); space.lay(Math.max(3.5,l),slim); space.frame(view,l,slim); space.turn(t); view.turn=.16; view.tilt=.20; const c=space.count, E=space.onEarth, loose=c-E, total=E/Math.max(60,E/9)+loose+(loose?1.2:0);
        beat=dt?(beat+dt)%total:total*.985; const e=E/Math.max(60,E/9), x=beat<e?beat/e*E:E+(beat-e), big=space.at(loose&&!dt?E+loose*.5:x,pt); space.run.value=x; space.tail.value=beat<e?Math.max(4,E*.03):1.4; rider.position.copy(pt); rider.scale.setScalar(big*(loose?2.6:1.9)); rider.rotation.set(.25,.2+.2*Math.sin(t),-.18); first=false; sun.castShadow=false; return;
      }
      // Camera: eerst dicht bij de paal, daarna hoog boven het meer.
      if (!n) { goal[0].set(POST[0],POST[1]+.335,POST[2]); goal[1].set(POST[0],POST[1]-.10,POST[2]); } else goal.forEach((g,i)=>g.copy(EYE).addScaledVector(F,-10).addScaledVector(U,(i?-10:10)*HALF));
      s.up+=((n?1:0)-s.up)*k; if (Math.abs((n?1:0)-s.up)<.002) s.up=n?1:0; pts.forEach((p,i)=>p.lerp(goal[i],k)); view.turn=.16*(1-s.up); view.tilt=mix(.10,TILT,s.up); for (const p of pts) view.put(p.x,p.y,p.z); first=false;
      const real=n?Math.max(1,s.l===L?n:Math.round(10**s.l)):0;
      if (real) lay(Math.min(MOST,real),view.wide||1.2); else if (key) { key=''; splash.forEach(m=>{ m.count=0; }); ripple.done(0); } const show=real>0; for (const m of splash) m.visible=show&&m.count>0;
      const speed=Math.max(2.6,real/3.2), whole=real/speed+1.1; beat=dt?(beat+dt)%whole:whole-1; run.value=ripple.run.value=dt?beat*speed:real+.6;
      // De surfer zweeft vlak voor de camera en veert mee met de laatste stuiter.
      const wide=Math.min(1.9,view.wide||1), up=Math.abs(Math.sin(t*2.6)); RIDE.copy(EYE).addScaledVector(F,-7.2).addScaledVector(U,-.34+(dt?.34*up-.12:.1)); RIDE.x=.50*wide; A.set(POST[0]-.01,POST[1]+.018,POST[2]); rider.position.lerpVectors(A,RIDE,s.up); rider.scale.setScalar(mix(.155,.86,s.up)); rider.rotation.set(mix(.02,.30+(dt?.10*Math.cos(t*5.2):0),s.up),mix(.20,-.22,s.up),mix(0,.20+(dt?.05*Math.sin(t*2.1):0),s.up));
      if (show) { for (let i=0; i<1; i++) bows.put(real-1,last.slice(0,3),[RIDE.x-.1,RIDE.y-.2,RIDE.z],lastSize*.8,14); bows.done(Math.min(MOST,real)); } else bows.done(0);
      neck.rotation.set(mix(-.06,-.02,s.up)+.03*Math.sin(t*.9),mix(.0,.16,s.up)+.05*Math.sin(t*.6),0);
      sun.castShadow=true; sun.target.position.copy(rider.position); sun.position.copy(rider.position).addScaledVector(KEY,30); const f=mix(.5,2.4,s.up), c=sun.shadow.camera; if (c.right!==f) { Object.assign(c,{ left:-f,right:f,top:f,bottom:-f,near:5,far:60 }); c.updateProjectionMatrix(); }
    } };
}
