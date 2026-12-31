/* De auto van bouwstenen rijdt zo hard als de gok. Bij 1 wint een slak, daarna wordt de weg steeds waziger, dan waaien de steentjes eraf,
   stijgt hij op, gloeit hij door de dampkring en schiet hij tussen de sterren door. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { blot } from '../studio.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { lens } from './optics.js';
import { AXLE, LOOSE, P, H, WHEEL, brickModel, jitter } from './brickcar.js';
import { mirrored, stone } from './masonry.js';
import { PERIOD, SUN, ground, scenery, shared, sky, snail } from './parkroad.js';
import { slow } from '../slow.js';

const mix=(a,b,k)=>a+(b-a)*k, SWARM=420, PUFFS=46, STREAKS=70, slug=slow(function*() { return snail(); });
// Bij welke gok (log10) een steentje losraakt: eerst vleugel en rand, het laatst de neus en de bodem.
const looseAt=(x,y,z,i)=>2.62+2.5*clamp(.30*rnd(i*5.3)+.34*smooth(-2.2,2.2,x)+.36*(1-smooth(.3,1.05,y)))+(rnd(i*3.1)<.22?9:0);

export function brickSpeed(root,kit) {
  const scene=root.parent, { group,mesh }=kit, m=brickModel(), u=shared(), O=new THREE.Object3D(), C=new THREE.Color(), [hemi,sun,back]=scene.children.filter(o=>o.isLight);
  mood(root,{ sky:1.35,skyColor:'#d9ecff',groundColor:'#7f9a5a',key:3.5,keyColor:'#fff3dc',rim:.7,rimColor:'#cfe6ff' }); sun.position.copy(SUN).multiplyScalar(14); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.012; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-5,right:5,top:4.5,bottom:-4.5,near:1,far:34 }); scene.add(sun.target);
  const dome_=sky(root,u), world=group(root), land=ground(world,u), { near,far }=scenery(world,u);
  const air=mirrored((x,w,h)=>{ const g=x.createLinearGradient(0,0,0,h); for (const [q,c] of [[0,'#2f74c8'],[.3,'#7fb8ea'],[.48,'#e4f0f6'],[.50,'#8aa070'],[.62,'#6a7466'],[1,'#50545c']]) g.addColorStop(q,c); x.fillStyle=g; x.fillRect(0,0,w,h); x.fillStyle='#ffffff'; for (const [a,b,r,s] of [[40,42,22,7],[60,38,16,7],[120,46,26,6],[190,40,24,8],[210,44,18,6]]) { x.beginPath(); x.ellipse(a,b,r,s,0,0,7); x.fill(); } x.shadowColor='#fff'; x.shadowBlur=10; x.beginPath(); x.arc(98,26,6,0,7); x.fill(); });
  /* ---------- auto ---------- */
  const lac=more=>stone({ envMap:air,roughness:.30,envMapIntensity:.75,...more },{ bump:0,key:'lak'+!!more.vertexColors }), fly=group(root), car=group(fly), skin=lac({}), parts=lac({ vertexColors:true });
  const many=(geo,list,mat)=>{ const q=new THREE.InstancedMesh(geo,mat,list.length); q.frustumCulled=false; q.castShadow=q.receiveShadow=true; car.add(q); list.forEach((b,i)=>q.setColorAt(i,jitter(b.at(-1),i))); return q; };
  const cube=many(new THREE.BoxGeometry(1,1,1),m.bricks,skin), stud=new THREE.CylinderGeometry(.0285,.0285,.022,8,1,true), top=new THREE.CircleGeometry(.0285,8).rotateX(-Math.PI/2).translate(0,.011,0), knob=many(merged(stud,top),m.studs,skin); knob.castShadow=false;
  const gone=m.bricks.map(([x,y,z],i)=>looseAt(x,y,z,i)), where=new Map(); m.bricks.forEach(([x,y,z,n],i)=>{ for (let q=0; q<n; q++) where.set([Math.round((x+(q-(n-1)/2)*P)/P*2),Math.round(y/H*2),Math.round(z/P*2)].join(),i); }); const owner=m.studs.map(([x,y,z])=>gone[where.get([Math.round(x/P*2),Math.round((y-H/2)/H*2),Math.round(z/P*2)].join())]??99);
  let stripped=-1; function strip(l) { if (l===stripped) return; stripped=l; const put=(q,i,x,y,z,a,b,c)=>{ O.position.set(x,y,z); O.rotation.set(0,0,0); O.scale.set(a,b,c); O.updateMatrix(); q.setMatrixAt(i,O.matrix); }; m.bricks.forEach(([x,y,z,n],i)=>{ const k=l<gone[i]?1:1e-4; put(cube,i,x,y,z,(n*P-.0065)*k,(H-.005)*k,(P-.0065)*k); }); m.studs.forEach(([x,y,z],i)=>{ const k=l<owner[i]?1:1e-4; put(knob,i,x,y+.010,z,k,k,k); }); cube.instanceMatrix.needsUpdate=knob.instanceMatrix.needsUpdate=true; }
  const solid=(p,g,mat,x=0,y=0,z=0)=>{ const o=mesh(p,g,mat,x,y,z); o.castShadow=o.receiveShadow=true; return o; }, wing=solid(car,m.extras,parts); solid(car,m.frame,parts);
  const wheels=[], blur=new THREE.MeshBasicMaterial({ color:'#7d8794',transparent:true,opacity:0,depthWrite:false }); for (const x of AXLE) for (const s of [-1,1]) { const g=group(fly,x,WHEEL,s*.80); if (s<0) g.rotation.y=Math.PI; const spin=group(g); solid(spin,m.wheel,parts); mesh(g,new THREE.CircleGeometry(.225,28),blur,0,0,.128); wheels.push([spin,s,g]); }
  const under=blot(root,2.7,1.2,'#1a1e26',.55,.012);
  /* ---------- losse steentjes ---------- */
  const swarm=new THREE.InstancedMesh(m.loose,parts,SWARM); swarm.frustumCulled=false; swarm.castShadow=true; swarm.count=0; root.add(swarm); for (let i=0; i<SWARM; i++) swarm.setColorAt(i,jitter(LOOSE[i%6],i));
  /* ---------- stof, windstrepen, gloed en vlammen ---------- */
  const puff=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,vertexShader:'varying vec2 q; varying float k; void main(){ q=uv-.5; vec4 c=viewMatrix*instanceMatrix[3]; float s=length(instanceMatrix[0].xyz); k=length(instanceMatrix[1].xyz); c.xy+=position.xy*s; gl_Position=projectionMatrix*c; }',fragmentShader:'varying vec2 q; varying float k; void main(){ float r=length(q)*2.; gl_FragColor=vec4(vec3(.90,.84,.72),smoothstep(1.,.0,r)*k*.38); }' }),PUFFS); puff.frustumCulled=false; puff.count=0; puff.renderOrder=4; root.add(puff);
  const streak=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:{ k:{ value:0 } },vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 q; uniform float k; void main(){ gl_FragColor=vec4(vec3(1.),smoothstep(0.,.75,q.x)*smoothstep(1.,.9,q.x)*(1.-abs(q.y-.5)*2.)*k); }' }),STREAKS); streak.frustumCulled=false; root.add(streak);
  const heat={ k:{ value:0 },uT:u.uT }, nose=new THREE.SphereGeometry(1,40,24,0,Math.PI*2,0,Math.PI*.62).rotateZ(-Math.PI/2), glow=mesh(fly,nose,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,uniforms:heat,vertexShader:'varying vec3 n,v,p; void main(){ p=position; vec4 q=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-q.xyz); gl_Position=projectionMatrix*q; }',fragmentShader:'varying vec3 n,v,p; uniform float k,uT; void main(){ float r=pow(1.-abs(dot(normalize(n),normalize(v))),1.7), front=smoothstep(-.42,.85,p.x), a=atan(p.y,p.z), w=.72+.28*sin(a*9.+p.x*8.+uT*21.)*sin(a*4.-uT*13.); vec3 c=mix(vec3(1.,.20,.03),vec3(1.,.78,.36),front); float q=clamp((r*1.15+.06)*w*front*k,0.,.92); gl_FragColor=vec4(mix(c,vec3(1.,.93,.72),q*q*.8),q);\n#include <colorspace_fragment>\n }' }),.35,.60,0); glow.scale.set(2.75,1.35,1.75); glow.renderOrder=6;
  const jets=[-1,1].map(s=>{ const g=mesh(car,new THREE.CylinderGeometry(.13,.02,1,16,8,true).translate(0,-.5,0).rotateZ(-Math.PI/2),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:2,blending:THREE.AdditiveBlending,uniforms:heat,vertexShader:'varying float u; uniform float uT; void main(){ u=-position.x; vec3 p=position; p.yz*=1.+.18*sin(u*22.-uT*40.); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',fragmentShader:'varying float u; void main(){ gl_FragColor=vec4(mix(vec3(.75,.88,1.),vec3(1.,.42,.10),smoothstep(0.,.55,u))*(1.-u)*1.15,1.); }' }),-2.02,.42,s*.34); g.renderOrder=5; return g; });
  const racer=group(root); solid(racer,slug(),stone({ vertexColors:true,roughness:.62 },{ gloss:true,bump:.002,scale:4,key:'slak' })); racer.scale.setScalar(1.12); const drool=blot(racer,.5,.17,'#1a1e26',.5,.010);

  const see=lens(scene,{},{ near:.2,far:4000,room:.97 }); let want=0, lg=0, on=0, first=true, run=0, spin=0, wall=0;
  return { width:7,height:5,dir:[.5,.3,1],look:[0,.6,0],
    set(v) { want=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const L=Math.log10(Math.max(1,want)); lg+=(L-lg)*glide(dt,3.4); if (Math.abs(L-lg)<.003) lg=L; on+=((want?1:0)-on)*glide(dt,4); if (Math.abs((want?1:0)-on)<.004) on=want?1:0; const l=lg;
      const kmh=on*Math.min(10**l,2000), v=kmh/3.6, vis=v<25?v:25+45*(1-Math.exp(-(v-25)/110)); run=(run+vis*dt)%(PERIOD*1000); wall+=vis*dt*.03; spin-=Math.min(vis*dt/WHEEL,1.1);
      const lift=smooth(3.25,4.15,l)*on, high=lift*(1.4+34*smooth(3.5,4.6,l)**2), alt=smooth(3.55,4.75,l)*on, far_=smooth(5.2,7.6,l)*on, warp=smooth(5.6,8.8,l)*on;
      u.uT.value=t; u.uRun.value=run; u.uSmear.value=Math.max(0,vis-3)*.045; u.uAlt.value=alt; u.uFar.value=far_; u.uWarp.value=warp; world.position.y=-high; near.position.x=-(run%PERIOD); far.position.x=-18*Math.sin(wall*.05); world.visible=alt<.32;
      hemi.intensity=mix(1.35,.75,alt); hemi.groundColor.set('#7f9a5a').lerp(C.set('#6fa0e0'),alt); sun.intensity=3.5; back.color.set('#cfe6ff').lerp(C.set('#ff8a4a'),smooth(3.6,4.2,l)*(1-smooth(5.0,5.6,l))).lerp(C.set('#a06aff'),warp); back.intensity=.7+3.4*Math.max(smooth(3.6,4.2,l)*(1-smooth(5.0,5.8,l)),warp*.8)*on; back.position.set(6,1,-5);
      // Houding: even inzakken bij snelheid, neus omhoog bij het opstijgen, rustig zweven in de ruimte.
      const shake=on*(dt?1:0)*smooth(.6,3.2,l)*(1-smooth(4.6,5.6,l)); fly.position.set(0,.5*lift+.10*alt*Math.sin(t*.6)+.008*shake*Math.sin(t*43),.006*shake*Math.sin(t*37)); fly.rotation.set(.10*alt*Math.sin(t*.43),0,.24*lift*(1-.45*alt)+.03*alt*Math.sin(t*.5)-.008*smooth(.8,2.4,l)*on*(1-lift)); car.position.y=-.012*smooth(.8,2.4,l)*on*(1-lift);
      for (const [w,s] of wheels) w.rotation.z=spin*s; blur.opacity=.78*smooth(14,48,vis); under.material.opacity=.55*(1-lift); under.visible=lift<.99; strip(Math.round(l*on*60)/60); wing.visible=l*on<2.95;
      // Steentjes in de slipstroom.
      const f=on*smooth(2.55,3.9,l), many_=Math.round(f*SWARM*(1-.45*far_)); swarm.count=many_; if (many_) { const long=3+5.5*smooth(2.6,4.2,l), broad=.45+.95*smooth(2.6,4.2,l), tilt=fly.rotation.z; for (let i=0; i<many_; i++) { const q=(rnd(i*3.3)+t*(.22+.30*rnd(i+3)))%1, a=i*2.4+t*(.5+.6*rnd(i+8)), r=broad*(.25+.85*q)*Math.sqrt(rnd(i+21)), x=-.4-1.5*rnd(i*7)-long*q**1.2, k=smooth(0,.06,q)*smooth(1,.85,q)*(.75+.5*rnd(i+2)); O.position.set(x,Math.max(lift>.02?-9:.10,.75+.5*q*broad*(1-lift)+Math.cos(a)*r*.8+x*Math.tan(tilt)+fly.position.y),Math.sin(a)*r); O.rotation.set(i+t*(1.2+rnd(i)),i*1.7+t*1.4,i*2.3+t*(.9+rnd(i+5))); O.scale.setScalar(k*.85+1e-4); O.updateMatrix(); swarm.setMatrixAt(i,O.matrix); } swarm.instanceMatrix.needsUpdate=true; }
      const dust=on*smooth(.8,2.5,l)*(1-smooth(0,.35,lift)); puff.count=dust>.01?PUFFS:0; for (let i=0; i<puff.count; i++) { const q=(i/PUFFS+t*(.55+.25*rnd(i)))%1, s=i%2?1:-1; O.position.set(-1.7-q*(2+5*dust),.12+.55*q*(.4+dust),s*(.75+.7*q*rnd(i+5))); O.rotation.set(0,0,0); O.scale.set((.35+1.5*q)*(.5+.7*dust),dust*(1-q)*smooth(0,.08,q)*(.5+.5*rnd(i+9)),1); O.updateMatrix(); puff.setMatrixAt(i,O.matrix); } puff.instanceMatrix.needsUpdate=true;
      const wind=on*smooth(1.1,2.7,l)*(1-smooth(4.6,5.3,l)); streak.visible=wind>.01; streak.material.uniforms.k.value=.42*wind; if (wind>.01) { for (let i=0; i<STREAKS; i++) { const q=(rnd(i*3)+t*(.9+.9*rnd(i+4)))%1, a=rnd(i*7)*6.283, r=1.25+2.6*rnd(i*5), z=Math.cos(a)*r, y=.75+Math.sin(a)*r*.72; O.position.set(6-13*q,y<.12?.12+.5*rnd(i):y,z); O.rotation.set(.0,0,0); O.scale.set((.6+2.6*wind)*(.6+.8*rnd(i+6)),.012+.010*rnd(i),1); O.updateMatrix(); streak.setMatrixAt(i,O.matrix); } streak.instanceMatrix.needsUpdate=true; }
      heat.k.value=smooth(3.45,4.1,l)*(1-smooth(4.9,5.6,l))*on; glow.visible=heat.k.value>.01; const jet=smooth(2.9,3.6,l)*on; for (const [i,j] of jets.entries()) { j.visible=jet>.02; j.scale.set((.9+1.7*jet)*(1+.10*Math.sin(t*31+i*2)),1.15,1.15); }
      // De slak kruipt mee langs de rand en verliest pas als de auto harder gaat.
      const pace=smooth(.10,1.0,l), lead=mix(2.75,-6.5,pace); racer.visible=on>.02&&lead>-6.4; racer.position.set(mix(3.6,lead,on)+(dt?.10*Math.sin(t*.9):0),.0,1.62); racer.scale.set(1.12*(1+.05*Math.sin(t*2.6)),1.12*(1-.02*Math.sin(t*2.6)),1.12);
      see.used=0; const slim=smooth(1.05,.42,see.wide), slug_=on*(1-pace); see.turn=mix(mix(.50,.95,slim),mix(.42,.80,slim),smooth(1,2.6,l)*on)+.02*Math.sin(t*.13); see.tilt=mix(.135,.08,lift)-.03*warp; const w=mix(mix(3.0,1.95,slim),mix(3.6,2.3,slim),smooth(2.4,3.8,l)*on), y0=mix(-.25,-.5,lift), y1=mix(2.05,2.3,lift); for (const s of [-1,1]) { see.put(s*w-.35*smooth(2.4,3.8,l)*on,y0,.6); see.put(s*w*.9,y1,-.5); } see.put(mix(2.4,3.62,slug_),0,mix(.8,1.8,slug_));
    } };
}
function merged(a,b) { const g=new THREE.BufferGeometry(), A=a.attributes, B=b.attributes, n=A.position.count; for (const k of ['position','normal']) { const q=new Float32Array(A[k].array.length+B[k].array.length); q.set(A[k].array); q.set(B[k].array,A[k].array.length); g.setAttribute(k,new THREE.BufferAttribute(q,3)); } g.setIndex([...a.index.array,...[...b.index.array].map(i=>i+n)]); return g; }
brickSpeed.pieces=[brickModel,slug];
