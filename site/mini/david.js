/* David van Michelangelo, precies zo hoog als de gok. In een sneeuwbol, dan op zijn sokkel onder de koepel, dan met zijn hoofd door het dak,
   als kolos boven de stad en ten slotte op de planeet. Zonder gok zit hij nog half in een ruw blok marmer. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { bake, baking, shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { Body, noise } from './anatomy.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { grit, lens } from './optics.js';
import { clouds, earthPieces, planet, shared } from './earthview.js';
import { AIR, SOIL, SUN, birds, city, hills, tuscany } from './tuscany.js';
import { HALL, KEY, gevel, hall, hallUniforms, lone, marble, outside, rotunda, shaft } from './rotunda.js';
import { david } from './marble.js';
import { portions } from './portions.js';

const mix=(a,b,k)=>a+(b-a)*k, UNIT=4, REST=1.9;
/* Het ruwe blok waar hij nog in vastzit: grof gehakt, met beitelsporen. Zelfde maat als het beeld (1 hoog). */
function* rough(s) {
  const c=new Body('#f6f2ea',.025); c.slab([.02,1.02,-.27],[.98,2.12,.44],.015,{ rot:[.03,.05,.015] }).slab([.27,1.16,-.16],[.50,1.10,.30],.015,{ rot:[.10,-.22,-.05] }).slab([-.30,1.02,-.19],[.36,1.02,.30],.015,{ rot:[.12,.25,.04] }).slab([.03,.36,-.04],[1.04,.86,.72],.015,{ rot:[-.05,.03,.0] }).slab([-.24,.62,.02],[.52,.62,.50],.015,{ rot:[-.20,.12,.16] }).slab([.27,.50,.05],[.48,.60,.50],.015,{ rot:[-.26,-.16,-.10] }).slab([.0,.02,-.03],[1.12,.16,.88],.02);
  c.slab([-.42,2.02,-.20],[.62,.36,.70],.01,{ cut:true,rot:[.2,.3,.62] }).slab([.60,1.0,.22],[.30,.9,.30],.01,{ cut:true,rot:[.1,.7,-.12] }).slab([-.60,.9,.24],[.30,.8,.30],.01,{ cut:true,rot:[.0,-.6,.14] });
  // Breukvlakken: elk stukje steen heeft zijn eigen schuine kant, met hier en daar beitelsporen.
  const chips=new Map(), chip=(i,j,k,q)=>{ const key=((i+64)*128+j+64)*128+k+64+q*4e6; let r=chips.get(key); if (!r) chips.set(key,r=[3,11,19,27].map(n=>noise(i*1.37+n+q,j*1.71+n,k*1.93+q)-.5)); return r; };
  const flake=(x,y,z,s,q)=>{ const u=x/s+.6*noise(x*4,y*4,z*4+q), v=y/s*.8+.6*noise(x*4+9,y*4,z*4+q), w=z/s, i=Math.floor(u), j=Math.floor(v), k=Math.floor(w), r=chip(i,j,k,q); return s*((u-i-.5)*r[0]*1.1+(v-j-.5)*r[1]*1.1+(w-k-.5)*r[2]*1.1+r[3]*.30); };
  return (yield* c.rough((x,y,z)=>{ const w=noise(x*2.2,y*2.2,z*2.2+5), marks=smooth(.50,.62,w)*(Math.abs(((x*.5+y+z*.3)*17+9)%1)-.5)*.012; const X=x*.80+y*.36-z*.48, Y=y*.88-x*.42+z*.10, Z=z*.86+x*.46+y*.2; return flake(X,Y,Z,.36,1)*.40+flake(Y,Z,X,.15,7)*.26+(noise(x*5,y*4,z*5)-.5)*.050+marks+(noise(x*19,y*19,z*19)-.5)*.007; }).sculpt({ cell:.024,box:[-.66,-.10,-.56,.70,2.16,.50],shade:.62,reach:6 })).scale(s,s,s);
}
const tools=()=>baking((g,{ box,rod,group })=>{ // beitel van 22 cm en een ijzeren vuisthamer, liggend
  const c=group(g,0,.010,0); shine(rod(c,'#7f868c',[-.02,0,0],[.15,0,0],.0085),.7); shine(box(c,'#a3aab0',-.045,0,0,.06,.007,.022,.003),.8); shine(rod(c,'#6d7378',[.148,0,0],[.176,0,0],.0115),.6); const m=group(g,.03,.028,-.115); m.rotation.y=.35; rod(m,'#a87443',[-.02,0,0],[.21,-.008,0],.0125); shine(box(m,'#565b61',-.045,0,0,.055,.054,.12,.008),.55);
  },Array.from({ length:26 },(_,i)=>{ // schilfers marmer met rechte breukvlakken
    const a=rnd(i*3)*tau, r=.085+.20*rnd(i*5), s=.004+.011*rnd(i*7)**2, b=new THREE.IcosahedronGeometry(1,1), p=b.attributes.position; for (let k=0; k<p.count; k++) { const x=p.getX(k), y=p.getY(k), z=p.getZ(k), q=.72+.55*noise(x*1.6+i*7,y*1.6,z*1.6); p.setXYZ(k,x*q*1.35,Math.max(-.35,y*q*.62),z*q); } b.computeVertexNormals(); return [b.rotateY(a*3).scale(s,s,s).translate(Math.cos(a)*r+.03,s*.35,Math.sin(a)*r*.8-.03),i%3?'#f4eee2':'#ddd4c4']; }));

// Het beeld en het blok op dezelfde maat: 1 hoog, voeten op 0.
function* figures() { const man=yield* david(); man.computeBoundingBox(); const { min,max }=man.boundingBox, s=1/(max.y-min.y); man.translate(0,-min.y,0).scale(s,s,s); return { man,block:yield* rough(s) }; }
const stock=portions({ figures,tools });
export function sculpture(root,kit,item) {
  const scene=root.parent; for (const o of scene.children.filter(o=>o.isLight)) scene.remove(o); scene.fog=null; scene.userData.shadows=THREE.PCFSoftShadowMap; const empty=()=>new THREE.BufferGeometry();
  const u={ ...shared(),...hallUniforms() }, hemi=new THREE.HemisphereLight('#eef3fb','#c9b79c',1.35), sun=new THREE.DirectionalLight('#fff1da',2.6), rim=new THREE.DirectionalLight('#d8e8ff',.9); rim.position.set(5,5,-6); scene.add(hemi,sun,sun.target,rim);
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.016; sun.shadow.radius=4; sun.shadow.autoUpdate=false; Object.assign(sun.shadow.camera,{ left:-3.6,right:3.6,top:3.6,bottom:-3.6,near:1,far:40 });
  const sky=planet(root,u,{ glsl:AIR,soil:SOIL,at:[43.77,11.26],near:true }), world=kit.group(root), room=hall(world,u), beam=shaft(world,u);
  // Stad, heuvels, gevel en wolken zie je binnen niet; die komen na het eerste beeld (zie more onderaan).
  let far={}, town={ group:{},foot:{} }, shellOut={}, mist={ see() {} };
  const puffs=()=>clouds(root,u,AIR,Array.from({ length:58 },(_,i)=>{ const a=rnd(i*3+2)*tau, r=1500+11000*rnd(i*7+1); return [Math.sin(a)*r,1250+1100*rnd(i*5),Math.cos(a)*r-1500,900+1500*rnd(i*11),i%4]; })); const flock=birds(root,u);
  const man=kit.group(root), statue=lone(empty(),marble(u,{ which:'beeld',roughness:.40,inside:false,veins:.55 })), block=lone(empty(),marble(u,{ which:'ruw',roughness:.86,inside:false,veins:.7 })), base=lone(empty(),marble(u,{ which:'sokkel',roughness:.42,inside:false,veins:.8 })); for (const m of [statue,block,base]) { m.castShadow=m.receiveShadow=true; m.frustumCulled=false; } man.add(statue,block); root.add(base);
  const kitbag=new THREE.Mesh(empty(),matte({ roughness:.6 })); kitbag.castShadow=kitbag.receiveShadow=true; world.add(kitbag);
  const marks=kit.group(world); if (item.signs) ['+','×','='].forEach((m,i)=>{ const q=kit.sign(marks,'#a08c6c',m,(i-1)*.44,0,0,.23,.020); q.rotation.z=0; });
  // Sneeuwbol: glas, voet en vlokken.
  const globe=kit.group(root), stand=()=>bake((g,{ lathe })=>{ lathe(g,'#7a4a2c',[[0,0],[.66,0],[.68,.03],[.66,.07],[.58,.10],[.56,.17],[.52,.20],[0,.20]],56); shine(lathe(g,'#d0a24c',[[.565,.115],[.590,.13],[.575,.155]],56),.7); }), foot=new THREE.Mesh(empty(),matte({ roughness:.45 })), glass=new THREE.Mesh(new THREE.SphereGeometry(.80,48,32).translate(0,.78,0),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ show:{ value:1 } },vertexShader:'varying vec3 n, v; void main(){ vec4 p=modelViewMatrix*vec4(position,1.); n=normalize(normalMatrix*normal); v=normalize(-p.xyz); gl_Position=projectionMatrix*p; }',fragmentShader:`varying vec3 n, v; uniform float show; void main(){ vec3 N=normalize(n); float f=pow(1.-max(dot(N,normalize(v)),0.),3.); vec2 q=N.xy; float w=smoothstep(.02,.0,max(abs(q.x+.47)-.15,abs(q.y-.50)-.17))*(1.-smoothstep(.0,.02,.012-min(abs(q.x+.47),abs(q.y-.50)))); float c=smoothstep(.06,.0,abs(length(q-vec2(.12,-.10))-.80))*smoothstep(.1,.7,q.x)*smoothstep(.3,-.4,q.y); gl_FragColor=vec4(vec3(.93,.97,1.),(.05+.62*f+w*.55+c*.20)*show);
    #include <colorspace_fragment>
  }` })); foot.castShadow=foot.receiveShadow=true; glass.renderOrder=8; globe.add(foot,glass);
  const N=150, fp=new Float32Array(N*3), fs=new Float32Array(N); for (let i=0; i<N; i++) { const a=rnd(i*3)*tau, r=.66*Math.sqrt(rnd(i*5)); fp.set([Math.sin(a)*r,rnd(i*7),Math.cos(a)*r],i*3); fs[i]=rnd(i*11); } const fg=new THREE.BufferGeometry(); fg.setAttribute('position',new THREE.BufferAttribute(fp,3)); fg.setAttribute('seed',new THREE.BufferAttribute(fs,1));
  const snow=new THREE.Points(fg,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,uniforms:{ time:u.time,show:{ value:1 } },vertexShader:'attribute float seed; uniform float time; varying float k; void main(){ float y=fract(position.y-time*(.035+.03*seed)); vec3 p=vec3(position.x+.05*sin(time*.5+seed*40.),.22+1.30*y,position.z+.05*cos(time*.4+seed*30.)); float r=length(vec3(p.x,p.y-.78,p.z)); k=smoothstep(.76,.70,r); vec4 q=modelViewMatrix*vec4(p,1.); gl_PointSize=clamp(140./-q.z*(.5+.6*seed),2.,14.)*step(.01,k); gl_Position=projectionMatrix*q; }',fragmentShader:'varying float k; uniform float show; void main(){ gl_FragColor=vec4(1.,1.,1.,smoothstep(.5,.25,length(gl_PointCoord-.5))*k*.95*show); }' })); snow.frustumCulled=false; snow.renderOrder=7; globe.add(snow); const drift=new THREE.Mesh(new THREE.SphereGeometry(.60,40,12,0,tau,0,Math.PI/2).scale(1,.13,1).translate(0,.185,0),new THREE.MeshStandardMaterial({ color:'#f6f9ff',roughness:.9 })); drift.receiveShadow=true; globe.add(drift);
  // Pannen en puin rond het gat in de koepel.
  const bits=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.28,.7),matte({ roughness:.85 }),64); { const g=bits.geometry, n=g.attributes.position.count; g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3)); g.setAttribute('aGloss',new THREE.BufferAttribute(new Float32Array(n),1)); } const col=new THREE.Color(); for (let i=0; i<64; i++) bits.setColorAt(i,col.set(['#b9603f','#e9dcc0','#a34f33','#cf7a55'][i%4])); bits.castShadow=bits.receiveShadow=true; bits.frustumCulled=false; world.add(bits); const o=new THREE.Object3D();

  const view=lens(scene,item,{ near:.1,far:9000,room:.94 });
  let want=Math.log10(REST*100), now=want, idle=true, free=0, begin=true, glow, seen='', frame=null, dusty=0, shut=0;
  return { width:5,height:7,dir:[0,.1,1],look:[0,1,0],halo:'#fff1d8',
    *start() { for (const f of [...rotunda.pieces,...stock.pieces]) while (!f.step()) yield; const { figures:{ man,block:lump },tools:bag }=stock(); statue.geometry=man; block.geometry=lump; base.geometry=rotunda().plinth; kitbag.geometry=bag; room.fill(); },
    *more() { for (const f of [...tuscany.pieces,...gevel.pieces]) { while (!f.step()) yield; yield; } far=hills(root,u); yield; town=city(root,u); yield; shellOut=outside(world,u,AIR); mist=puffs(); foot.geometry=stand(); for (const q of [far,town.group,shellOut]) q.visible=false; },
    set(n) { idle=!n; want=n?Math.log10(n):Math.log10(REST*100); if (begin) now=want; },
    update(t,dt) {
      glow??=scene.children.find(q=>q.isSprite); if (glow) glow.visible=false; u.time.value=t;
      const k=begin?1:glide(dt,3.4); now+=(want-now)*k; if (Math.abs(want-now)<.0008) now=want; const aim=idle?0:1; free+=(aim-free)*(begin?1:glide(dt,4.2)); if (Math.abs(aim-free)<.004) free=aim;
      const H=10**now/100, P=1.25*Math.max(1,H/2.6)**.72*(1-smooth(8e3,2e5,H)), W=Math.max(.80,.255*H), s=UNIT/H, ball=smooth(.50,.20,H)*free, out=smooth(15,20,H), lift=.185*H*ball;
      u.unit.value=s; u.tall.value=H; u.plinth.value=P; shut=H>23?1:0; /* heel of open, nooit half */ u.shut.value=shut; u.burst.value=smooth(15.4,17.2,H); room.wide.value=W;
      world.scale.setScalar(s); room.group.visible=H<70; shellOut.visible=shut>0&&H<90; beam.see((1-smooth(12,17,H))*smooth(.12,.6,H)); const indoors=idle&&now===want&&view.dist/s<8, land=H>1.6&&!indoors; sky.near(H<120,land); far.visible=town.group.visible=land; for (const q of room.eye) q.visible=!indoors; /* vanaf de vloer zie je alleen muren */ town.foot.value=H>45?W*1.5:0; far.visible&&=H<5.5e3; town.group.visible&&=H<2.5e4;
      mist.see(smooth(220,700,H)*(1-smooth(9e3,3e4,H))); flock.see(smooth(24,60,H)*(1-smooth(2.5e3,7e3,H))); flock.at.value.set(.1,(P+.93*H)*s,.1); flock.span.value.set(1.25,.42,1.0); flock.size.value=.052;
      base.scale.set(W*s,P*s,W*s); base.visible=P/H>.004; man.position.y=(P+lift)*s; man.scale.setScalar(UNIT); man.rotation.y=-.34+.03*Math.sin(t*.22)*free;
      // Het blok brokkelt naar beneden weg zodra er een getal staat.
      block.visible=free<.995; block.scale.set(1+.05*free,Math.max(.001,1-free),1+.05*free); block.position.y=0;
      globe.visible=ball>.01; globe.position.y=P*s; globe.scale.setScalar(UNIT*(.92+.5*(1-ball))); glass.material.uniforms.show.value=snow.material.uniforms.show.value=ball; foot.scale.set(1,Math.max(.01,ball),1); drift.scale.y=Math.max(.01,ball);
      const lay=idle?1:smooth(1.5,1.0,H); kitbag.visible=lay>.01; kitbag.scale.setScalar(Math.max(.001,lay)); if (idle||H>1.4) { kitbag.position.set(.10,P,.60); kitbag.rotation.y=.25; } else { const a=mix(.031,H*mix(.24,.80,ball)+.10,smooth(.02,.10,H)); kitbag.position.set(-a-.045,P,-.030-.10*smooth(.02,.5,H)); kitbag.rotation.y=Math.PI+.30; }
      marks.position.set(0,.55*P,W*.856); marks.scale.setScalar(W/.8);
      // Puin op de koepel, buiten de rand van het gat.
      bits.visible=u.burst.value>.4&&H<34; if (bits.visible) { const key=H.toFixed(1); if (key!==dusty) { dusty=key; for (let i=0; i<64; i++) { const a=rnd(i*3)*tau, r=Math.min(HALL-.2,(.115*H+1.3)+2.6*rnd(i*5)**1.6+.6), y=12.7+Math.sqrt(Math.max(0,(HALL+.95)**2-r*r))+.05, z=.22+.5*rnd(i*7); o.position.set(Math.sin(a)*r,y,Math.cos(a)*r); o.rotation.set(rnd(i*11)*3,a,rnd(i*13)*3); o.scale.set(z,z,z); o.updateMatrix(); bits.setMatrixAt(i,o.matrix); } bits.instanceMatrix.needsUpdate=true; } }
      // Licht: door het oog in de zaal, buiten de middagzon.
      hemi.intensity=mix(1.20,1.05,out); hemi.color.set('#f1f4fa').lerp(col.set('#cfe2ff'),out); hemi.groundColor.set('#b3a89c').lerp(col.set('#9a968c'),out); sun.intensity=mix(2.7,3.2,out); sun.color.set('#fff6e8').lerp(col.set('#fff6e6'),out); const mid=(P+.45*H)*s; sun.target.position.set(0,mid,0); sun.position.copy(KEY).lerp(SUN,out).normalize().multiplyScalar(18).add(sun.target.position); const id=now.toFixed(3)+free.toFixed(2)+Math.round(man.rotation.y*250); if (id!==seen) { seen=id; sun.shadow.needsUpdate=true; }
      // Kader: van sneeuwbol naar zaal, dak, stad en planeet.
      const slim=smooth(1.0,.62,view.wide), wide=smooth(1.2,1.9,view.wide), gulf=smooth(1.5e6,9e6,H), roof=smooth(9,18,H)*(1-smooth(26,70,H)), E=6.371e6;
      const goal=[idle?P-(item.signs?1.42:.95):P*(1-smooth(.10,1.5,H))-.10*H*(1-smooth(.1,1.5,H))-.0*H,(P+lift)+H*(idle?1.27:1.05+.32*ball+.05*out),mix(idle?.62:.40,.52,out)*H+.42*H*ball,idle?-.075:mix(mix(.10,-.03,smooth(.3,2,H)),.15,out)-.06*smooth(1e3,2e5,H)-.05*gulf,idle?.015:mix(-.16,-.10,out)];
      goal[0]/=H; goal[1]/=H; goal[2]/=H; frame??=goal.slice(); goal.forEach((v,i)=>{ frame[i]+=(v-frame[i])*(begin?1:glide(dt,5)); }); const [lo,hi,side,tilt,turn]=frame;
      view.tilt=tilt; view.turn=turn+.012*Math.sin(t*.13); view.used=0; view.put(0,lo*UNIT,0); view.put(0,lo*UNIT,.2*UNIT); view.put(0,hi*UNIT,0); view.put(side*UNIT,(lo+hi)/2*UNIT,0); view.put(-side*UNIT,(lo+hi)/2*UNIT,0);
      if (roof>0) for (const q of [-1,1]) view.put(q*(HALL+2)*s*mix(.1,1,roof)*mix(1,.72,slim),P*s,0);
      if (gulf>0) { view.put(0,-E*s*.95*gulf,0); for (const q of [-1,1]) view.put(q*E*s*.86*gulf,-E*s*.5*gulf,0); }
      view.near=Math.max(.02,view.dist*.03); view.far=Math.max(400,view.dist*60,60000*s*(H>1.6?1:0),60*s); begin=false;
    } };
}
sculpture.pieces=[grit,...earthPieces,...stock.pieces,...rotunda.pieces,...gevel.pieces,...tuscany.pieces];
