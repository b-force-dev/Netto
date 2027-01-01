/* De snelste tornadowind. Zonder gok is het windstil. De gok is de wind: 1 laat één blaadje dansen, daarna komt een stofhoos,
   dan de tornado met dak, koe en trekker, en ver daarboven gaat het hele erf de lucht in. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { bake } from '../craft.js';
import { wire } from '../clay.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';
import { portions } from './portions.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens, mix } from './lens.js';
import * as P from './prairie.js';

const { AXIS, CEIL, SUN, GLSL }=P;
const END=`gl_FragColor=vec4(col,a);
  #include <colorspace_fragment>
`;
/* Slurf: een gladde koker die in de videokaart zijn vorm, draaiing en zachte rand krijgt.
   size = straal onder, straal boven, hoogte; reach = hoe ver hij uit de wolk hangt; shell = dikte van de laag eromheen. */
function funnel(root,u,own,shell) {
  const g=new THREE.CylinderGeometry(1,1,1,48,56,true).translate(0,.5,0);
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:{ ...u,...own,sunny:{ value:SUN } },transparent:true,depthWrite:false,
    vertexShader:`uniform vec3 size; uniform float reach,time,turn,sway; varying vec3 n,at; varying float v,ang; varying vec3 vWorld;
      void main(){ v=position.y; ang=atan(position.x,position.z);
        float low=1.-reach, y=mix(low,1.,v), thin=mix(1.,smoothstep(0.,.45,v),step(.001,low));
        float r=mix(size.x,size.y*.34,pow(y,.8))+size.y*.66*pow(y,5.); r*=thin*${shell?'1.28':'1.'}*(1.+.045*sin(ang*3.+y*9.-turn*2.)+.03*sin(ang*5.-y*17.-turn*3.));
        vec2 off=sway*vec2(sin(y*3.6+turn*.13)*(1.-y),.5*cos(y*4.4+turn*.17)*(1.-y))*size.z*.13;
        n=vec3(sin(ang),-.25-1.1*pow(y,4.),cos(ang)); at=vec3(position.x*r+off.x,y*size.z,position.z*r+off.y);
        vec4 w=modelMatrix*vec4(at,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying vec3 n,at,vWorld; varying float v,ang; uniform vec3 size,sunny,tint; uniform float reach,power,sand; ${GLSL}
      void main(){ vec3 N=normalize(n), way=normalize(cameraPosition-vWorld); float q=ang/6.2832, y=at.y/size.z, face=abs(dot(normalize(vec3(N.x,0.,N.z)),normalize(vec3(way.x,0.,way.z))));
        float A=texture2D(tex,vec2(q*2.+turn*.16+y*1.2,y*.55-turn*.02)).r, B=texture2D(tex,vec2(q*3.+turn*.24+y*2.1,y*1.1)).g, C=texture2D(tex,vec2(q*7.+turn*.36+y*3.6,y*1.7)).r;
        float k=A*.55+(1.-B)*.25+C*.25, sun=clamp(dot(N,sunny)*.75+.32,0.,1.);
        vec3 col=mix(hex(34.,39.,58.),hex(132.,138.,156.),smoothstep(.30,.80,k)); col=mix(col,tint*(.35+.9*k),max(sand,.6*(1.-smoothstep(.0,.4,y)))); col+=hex(255.,186.,116.)*sun*sun*(.04+.62*smoothstep(.35,.75,k))*(1.-.5*smoothstep(.55,1.,y))*(1.-.45*dim);
        col=mix(col,hex(40.,47.,68.)*(.6+.7*k),smoothstep(.66,1.,y)*(1.-sand)); col=mix(col,haze(-way),.16);
        float a=${shell?'smoothstep(.05,.8,face)*smoothstep(.44,.72,k)*.5':'smoothstep(.02,.36+.3*(1.-smoothstep(.1,.6,y)),face+(k-.5)*.5)*(.93+.2*k)'}; a=clamp(a,0.,1.)*power*mix(smoothstep(1.,.86,v),smoothstep(1.,.42,v+(k-.5)*.5)*smoothstep(1.,.9,v),step(.5,sand))*mix(1.,smoothstep(0.,.2,v),step(.001,1.-reach));
        ${END} }` }));
  m.frustumCulled=false; m.renderOrder=shell?12:10; root.add(m); return m;
}
/* Opgezogen stof: zachte wolken die naar de camera kijken en om de voet draaien. */
function dust(root,u,own,count) {
  const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(2,2); g.index=q.index; g.setAttribute('position',q.attributes.position); g.instanceCount=count;
  g.setAttribute('seed',new THREE.InstancedBufferAttribute(Float32Array.from({ length:count*4 },(_,i)=>rnd(i*1.37+3)),4));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:{ ...u,...own },transparent:true,depthWrite:false,
    vertexShader:`attribute vec4 seed; uniform vec3 ring; uniform float turn,time; varying vec2 at; varying vec4 s; varying float lit,low; varying vec3 vWorld;
      void main(){ at=position.xy; s=seed; float a=seed.x*6.2832-turn*(.9+.5*seed.y), up=seed.z*seed.z, r=ring.x*(.35+.95*seed.y+.35*up); vec3 c=vec3(sin(a)*r,up*ring.y+ring.z*.42,cos(a)*r);
        vec4 w=modelMatrix*vec4(c,1.); vWorld=w.xyz; lit=clamp(.5-.55*sin(a)+.2*cos(a),0.,1.); vec4 e=viewMatrix*w; float t=a+seed.w*6.; vec2 d=mat2(cos(t),sin(t),-sin(t),cos(t))*position.xy*(.6+.6*seed.w); e.xy+=d*ring.z; low=c.y/ring.z+d.y; gl_Position=projectionMatrix*e; }`,
    fragmentShader:`varying vec2 at; varying vec4 s; varying float lit,low; varying vec3 vWorld; uniform float power; uniform vec3 tint; ${GLSL}
      void main(){ float d=1.-dot(at,at); if (d<=0.) discard; float k=texture2D(tex,at*.17+s.xy).r*.7+texture2D(tex,at*.42+s.zw).r*.3; float a=smoothstep(.0,.75,d*.95+(k-.5)*1.5)*power*(.35+.3*s.w)*smoothstep(0.,.55,d)*smoothstep(.0,.55,low);
        vec3 col=mix(tint*.42,tint*1.15+hex(120.,84.,50.)*.2,clamp(lit*.75+(k-.45)*.9+at.y*.1,0.,1.))*(1.-.3*dim); ${END} }` }));
  m.frustumCulled=false; m.renderOrder=11; root.add(m); return m;
}
// Splinters, stro en planken die rondvliegen. De videokaart zet ze op hun plek.
function shards(root,u,own,count) {
  const box=new THREE.BoxGeometry(1,1,1), g=new THREE.InstancedBufferGeometry(); g.index=box.index; g.setAttribute('position',box.attributes.position); g.setAttribute('normal',box.attributes.normal); g.instanceCount=0;
  g.setAttribute('seed',new THREE.InstancedBufferAttribute(Float32Array.from({ length:count*4 },(_,i)=>rnd(i*2.13+7)),4));
  const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ uniforms:{ ...u,...own,sunny:{ value:SUN } },
    vertexShader:`attribute vec4 seed; uniform vec3 field; uniform float turn; varying vec3 n,c; varying vec3 vWorld;
      mat3 spin(float a,float b){ float s=sin(a),o=cos(a),t=sin(b),e=cos(b); return mat3(o,0.,-s,0.,1.,0.,s,0.,o)*mat3(1.,0.,0.,0.,e,t,0.,-t,e); }
      void main(){ float big=pow(seed.w,5.), up=seed.z, a=seed.x*6.2832-turn*(1.1-.5*seed.y), r=field.x*(.6+1.1*seed.y)*(.75+.6*up); vec3 size=mix(vec3(.5,.06,.05),vec3(2.6,.3,.07),big)*field.z;
        mat3 R=spin(turn*(1.+2.*seed.y)+seed.z*9.,turn*(2.*seed.w)+seed.y*9.); vec3 p=R*(position*size)+vec3(sin(a)*r,.6+up*field.y,cos(a)*r); n=R*normal;
        c=seed.w>.93?vec3(.17,.05,.035):seed.w>.7?vec3(.20,.13,.08):seed.w>.4?vec3(.42,.27,.10):vec3(.09,.06,.045); vec4 w=modelMatrix*vec4(p,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader:`varying vec3 n,c,vWorld; uniform vec3 sunny; ${GLSL} void main(){ vec3 col=c*(vec3(.4,.45,.6)+vec3(1.3,1.0,.65)*max(0.,dot(normalize(n),sunny))); float a=1.; ${END} }` }));
  m.frustumCulled=false; root.add(m); return m;
}
// Een esdoornblad met nerven en een steel, dat vlak voor de camera ronddraait.
function* leafShape() { const half=[[0,-.42],[.05,-.30],[.17,-.33],[.30,-.42],[.29,-.31],[.40,-.27],[.35,-.19],[.47,-.10],[.62,-.10],[.55,-.01],[.64,.10],[.51,.10],[.47,.20],[.36,.12],[.24,.08],[.27,.24],[.34,.36],[.23,.35],[.20,.46],[.12,.42],[.06,.55],[0,.72]], pts=[...half,...half.slice(1,-1).reverse().map(([x,y])=>[-x,y])];
  const N=30, p=[], c=[], k=new THREE.Color(), hub=[0,-.34], rib=[[0,.72],[.62,.03],[-.62,.03],[.38,-.38],[-.38,-.38]], n=pts.length;
  const vein=(x,y)=>Math.min(...rib.map(([X,Y])=>{ const dx=X-hub[0], dy=Y-hub[1], q=clamp(((x-hub[0])*dx+(y-hub[1])*dy)/(dx*dx+dy*dy)); return Math.hypot(x-hub[0]-dx*q,y-hub[1]-dy*q)+.02*q; }));
  const RED=new THREE.Color('#c8481f'), GOLD=new THREE.Color('#e88f2e'), PALE=new THREE.Color('#f7cf7a');
  const put=(x,y)=>{ const v=vein(x,y); p.push(x,y,.5*x*x+.30*y*y-.05*Math.min(1,v*9)); k.copy(RED).lerp(GOLD,clamp(1.3-Math.hypot(x,y+.3)*1.25)).lerp(PALE,v<.02?.8:0); c.push(k.r,k.g,k.b); };
  for (let i=0; i<n; i++) { if (i%4===3) yield; const a=pts[i], b=pts[(i+1)%n]; for (let j=0; j<N; j++) for (const [e,f] of [[0,0],[1,1],[1,0],[0,0],[0,1],[1,1]]) { const w=(j+e)/N, q=f; const X=a[0]+(b[0]-a[0])*q, Y=a[1]+(b[1]-a[1])*q; put(hub[0]+(X-hub[0])*w,hub[1]+(Y-hub[1])*w); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.computeVertexNormals();
  yield; const stem=wire([[0,-.36,0],[.03,-.58,.04],[.10,-.80,.13]],.013,5,8).toNonIndexed(), S=stem.attributes.position.count; stem.setAttribute('color',new THREE.Float32BufferAttribute(Array.from({ length:S },()=>new THREE.Color('#a8432a').toArray()).flat(),3)); return merge([g,stem]);
}
const merge=list=>{ const g=new THREE.BufferGeometry(); for (const [k,n] of [['position',3],['normal',3],['color',3]]) g.setAttribute(k,new THREE.Float32BufferAttribute(list.flatMap(q=>[...q.attributes[k].array]),n)); return g; };

const stock=portions({ leaf:leafShape });
export function* twister(root) {
  const on=P.farm();
  const scene=root.parent, u=P.weather(), clod=new THREE.Group();
  P.heaven(root,u); root.add(clod);
  mood(root,{ sky:1.55,skyColor:'#a9bbdc',groundColor:'#8a6a48',key:5.2,keyColor:'#ffd196',rim:.9,rimColor:'#9fb6e6' });
  const [,sun]=scene.children.filter(o=>o.isLight), S=sun.shadow.camera;
  sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.06; sun.shadow.radius=3; Object.assign(S,{ left:-29,right:29,top:29,bottom:-29,near:20,far:150 }); S.updateProjectionMatrix(); scene.add(sun.target);

  const earth=yield* P.land(root,clod,u), skin=P.dusty(matte({ side:THREE.DoubleSide }),u);
  yield; const put=(parent,g,x=0,y=0,z=0,mat=skin)=>{ const m=new THREE.Mesh(g,mat); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; parent.add(m); return m; };
  const [hx,hz]=P.HOUSE, [bx,bz]=P.BARN;
  put(clod,on.house,hx,0,hz); put(clod,on.barn,bx,0,bz); put(clod,on.tower,P.MILL[0],0,P.MILL[1]); put(clod,on.fences); put(clod,on.trunk,P.TREE[0],0,P.TREE[1]);
  const wheel=put(clod,on.wheel,P.MILL[0],P.HUB,P.MILL[1]+.6), foliage=yield* P.leaves(clod,u);
  const inside=(x,z)=>Math.hypot(x,z)<P.rim(Math.atan2(x,z))-.3, free=(x,z)=>P.bare(x,z)>.35&&Math.hypot(x-7.4,z-15.5)>1.7;
  yield* P.wheat(clod,u,2300,(a,b)=>{ const x=(a-.5)*50, z=-13+38*b; return z<-13||!inside(x,z)||!free(x,z)?null:[x,z]; });
  yield* P.wheat(root,u,1500,(a,b)=>{ const z=11+30*b, x=(a-.5)*(74-z*.7); return inside(x,z)||!free(x,z)||z<14&&Math.abs(x)<26?null:[x,z,1.08]; });
  yield; P.shaft(root,u);

  // Waslijn schuin voor het huis.
  const line=new THREE.Group(); line.position.set(-9.8,0,8.2); line.rotation.y=.38; clod.add(line);
  put(line,bake((g,k)=>{ for (const s of [-1,1]) { k.box(g,'#d9cfba',s*4.7,1.35,0,.16,2.7,.16); k.box(g,'#d9cfba',s*4.7,2.55,0,.14,.14,1.2); } k.curve(g,'#efe8da',[[-4.7,2.6,0],[0,2.42,0],[4.7,2.6,0]],.02); }));
  yield; const flap={ value:0 }, cloths=[['#f7f1e4',-3.2,0],['#c23a2b',-.95,1],['#dfe8f2',1.1,0],['#f2dca4',3.6,0]].map(([c,x,kind],i)=>{ const m=P.loose(u,c), b=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ b(s,r); s.uniforms.flap=flap; }; const q=put(line,P.cloth(kind),x,2.45,0,m); q.frustumCulled=false; return q; });

  /* Wat losraakt: rustplek, vanaf welke wind, en de baan om de slurf. */
  yield; const flying=[
    ...cloths.map((m,i)=>({ m,home:m,from:1.78+.07*i,r:12+i*2,y:12+i*3,a:.95+i*tau/4,s:1.5 })),
    { m:put(root,on.cow),rest:[7.4,0,15.5],turn:-1.05,from:2.02,r:17,y:16.5,a:.95-tau/8,s:1.9 },
    { m:put(root,on.tractor),rest:[-1.6,0,1.2],turn:-.45,from:2.14,r:20,y:10.5,a:.95+tau*3/8,s:1.7 },
    { m:put(root,on.houseRoof),rest:[hx,P.WALL+.15,hz],turn:0,from:2.98,r:20,y:19,a:.95-tau*3/8,s:1 },
    { m:put(root,on.barnRoof),rest:[bx,5.35,bz],turn:0,from:2.46,r:21,y:22,a:.95+tau/8,s:.95 },
    // Hoe harder het waait, hoe meer koeien.
    ...[[-4.5,14.5,2.30,15,8,.30],[13.2,10.5,2.64,23,14,.57],[-14.5,11,2.82,17,25,.80],[3.2,8.6,3.16,24,20,.02]].map(([x,z,from,r,y,a],i)=>({ m:put(root,on.cow),rest:[x,0,z],turn:i*1.9,from,r,y,a:.95+a*tau,s:1.7 })),
  ];
  for (const f of flying.slice(0,4)) { const at=line.localToWorld(V(f.m.position.x,2.45,0)); line.updateMatrixWorld(true); at.copy(V(f.m.position.x,2.45,0)).applyMatrix4(line.matrixWorld); f.rest=at.toArray(); f.turn=.38; root.add(f.m); }

  yield;
  // Kleinere kluiten land die ver boven de duizenden ook meegaan.
  const chunks=new THREE.InstancedMesh(earth.chunk,earth.earth.material,6), lids=new THREE.InstancedMesh(earth.top.geometry,earth.top.material,6); for (const m of [chunks,lids]) { m.count=0; m.frustumCulled=false; root.add(m); }

  const own={ sand:{ value:0 },size:{ value:V(4,34,CEIL+3) },reach:{ value:0 },power:{ value:0 },sway:{ value:1 },tint:{ value:new THREE.Color('#a57a50') } };
  const tube=[funnel(root,u,own,0),funnel(root,u,own,1)], cloud={ ring:{ value:V(8,10,5) },power:{ value:0 },tint:{ value:new THREE.Color('#c79b6b') } }, skirt=dust(root,u,cloud,90), bits={ field:{ value:V(10,20,1) } }, wood=shards(root,u,bits,420);
  for (const m of [...tube,skirt,wood]) m.position.set(AXIS[0],0,AXIS[1]);
  // De stofhoos op het erf.
  yield; const small={ sand:{ value:.92 },size:{ value:V(.3,1.6,6) },reach:{ value:1 },power:{ value:0 },sway:{ value:1.1 },tint:{ value:new THREE.Color('#e2b27a') } }, devil=funnel(root,u,small,0), puffs={ ring:{ value:V(1,1,.6) },power:{ value:0 },tint:{ value:new THREE.Color('#eec08a') } }, feet=dust(root,u,puffs,26), straw={ field:{ value:V(1,2,.4) } }, whirl=shards(root,u,straw,60);
  for (const m of [devil,feet,whirl]) m.position.set(2.2,0,10.5);

  const leaf=new THREE.Mesh(stock().leaf,new THREE.MeshLambertMaterial({ vertexColors:true,side:THREE.DoubleSide,emissive:'#6a2a10',emissiveIntensity:.35 })); leaf.visible=false; root.add(leaf);

  const s={ l:0,on:0,leaf:0 }; let n=0, first=true, turn=0, near=0;
  const LOW=[[-17,0,3],[18.5,0,3],[-15,11.5,-2],[14,12.5,-5],[1,15.2,-10],[0,.4,21]], TALL=[[-13.6,0,3],[14.6,0,3],[1,15.4,-10],[8,.2,18],[-9,10,-3]];
  const o=new THREE.Object3D(), at=V(), q=V();
  lens(scene,{ near:1,far:2600,
    fit:h=>{ const l=s.l, up=smooth(1.6,2.3,l), more=smooth(3.5,6.5,l), pts=LOW.map((p,i)=>{ const t=TALL[Math.min(i,4)]; return [mix(p[0],t[0],h)*(1+.32*more),mix(p[1],t[1],h)+(p[1]>5?11*more:0),mix(p[2],t[2],h)]; });
      if (up>0) pts.push([0,mix(15,mix(35,46,h),up)+15*more,-45]); if (more>0) pts.push([0,-3*more,30]);
      return { dir:[-.03,.105-.012*more,1],pts,room:1.02 }; },
    after:(c,X,Y)=>{ if (!leaf.visible) return; const a=near*2.1, z=-9.5; // naast het pad, laag voor het erf
      at.set((.17+.12*Math.cos(a))*X*9.5,(-.42+.10*Math.sin(a*1.31))*Y*9.5,z+.8*Math.sin(a)).applyMatrix4(c.matrixWorld); leaf.position.copy(at); leaf.updateMatrixWorld(); } });

  return { width:30,height:20,dir:[0,.1,1],look:[0,8,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(m=>m.isSprite); if (pool) pool.visible=false; s.on=0; }
      const k=glide(dt,3.4), want=n?Math.log10(Math.max(1,n))+.02:0, go=(key,to,f=k)=>{ s[key]+=(to-s[key])*f; if (Math.abs(to-s[key])<.0015) s[key]=to; };
      go('l',want); go('on',n?1:0); go('leaf',n&&n<16?1:0);
      const l=s.l, blow=s.on*(.02+.98*(1-Math.exp(-((l/2.75)**2.1))));
      const reach=smooth(1.62,2.12,l), wild=smooth(2.0,4.2,l), lift=smooth(3.55,5.6,l), sky=smooth(5.2,8.9,l);
      turn+=dt*(.5+1.5*smooth(1.3,3.2,l)+.7*sky); const T=dt?turn:turn||.6;
      u.time.value=t; u.turn.value=T; u.gust.value=blow; u.swirl.value=.15*s.on*smooth(.8,1.8,l)+.85*smooth(1.7,3.4,l); u.dim.value=.9*smooth(1.5,3.3,l);
      flap.value=smooth(.35,2.1,l)*.95+.03*s.on;
      sun.intensity=5.2*(1-.38*smooth(1.5,3.4,l)); wheel.rotation.z=-T*2.2*smooth(.2,1.6,l)-.2;
      foliage.count=Math.round(1500*(1-.93*smooth(1.7,3.5,l)));

      // Slurf, stof en splinters.
      own.reach.value=Math.max(.02,reach); own.power.value=smooth(1.6,1.8,l); own.size.value.set(1.7+5.0*smooth(1.7,4.1,l)+3.3*smooth(3.4,8.5,l),19+36*wild+9*sky,CEIL+3);
      cloud.power.value=smooth(1.85,2.2,l)*(1-.45*sky); cloud.ring.value.set(5+6*smooth(1.9,3.6,l)+7*sky,4+9*wild+9*sky,3.4+2.6*wild+2.6*sky);
      for (const m of [...tube,skirt]) m.visible=own.power.value>.005; skirt.visible=cloud.power.value>.005;
      bits.field.value.set(8+6*wild+5*sky,10+26*wild,.9+.5*wild); wood.geometry.instanceCount=Math.round(420*smooth(1.9,3.6,l)); wood.visible=wood.geometry.instanceCount>0;
      const d=smooth(.55,1.35,l)*(1-smooth(1.85,2.2,l)), tall=.25+.75*smooth(.6,1.7,l); devil.visible=feet.visible=whirl.visible=d>.004; small.power.value=d*.8; small.size.value.set(.22+.3*tall,1.2+2.6*tall,2+11*tall); puffs.power.value=d; puffs.ring.value.set(.7+1.0*tall,.5+1.6*tall,.5+.7*tall); straw.field.value.set(.6+1.1*tall,1+7*tall,.35+.35*tall); whirl.geometry.instanceCount=Math.round(60*d);

      // Het erf komt los, kantelt en hangt voor de slurf.
      const bob=Math.sin(T*.42); clod.position.set(-1.5*lift,(12+9*sky)*lift+.8*bob*lift,7*lift); clod.rotation.set(.03*lift+.02*bob*lift,-.22*lift,-.085*lift+.03*Math.sin(T*.33)*lift); clod.updateMatrixWorld(true);
      earth.pit.visible=lift>.002; earth.earth.visible=lift>.002;
      const many=Math.round(6*smooth(4.4,7.6,l)); chunks.count=lids.count=many;
      for (let i=0; i<many; i++) { const side=i%2?1:-1, e=smooth(i/7,i/7+.3,smooth(4.2,8,l)); o.position.set(-2+side*(29+9*rnd(i+3)),mix(-14,20+17*rnd(i*3+1)+1.2*Math.sin(T*.4+i*2),e),-44-8*rnd(i+8)); o.rotation.set(.3*Math.sin(T*.3+i),T*.3*side+i,.25*Math.cos(T*.27+i*2)); o.scale.setScalar(.20+.16*rnd(i+5)); o.updateMatrix(); chunks.setMatrixAt(i,o.matrix); lids.setMatrixAt(i,o.matrix); } chunks.instanceMatrix.needsUpdate=lids.instanceMatrix.needsUpdate=true;

      // Van de rustplek met een boog naar de baan om de slurf. Ze draaien even snel, dus ze halen elkaar nooit in.
      flying.forEach((f,i)=>{
        const e=smooth(f.from,f.from+.26,l), a=f.a-T*.5, high=1+.12*wild+.45*sky, wide=1+.12*sky;
        q.set(...f.rest).applyMatrix4(clod.matrixWorld); at.set(AXIS[0]+Math.sin(a)*f.r*wide,f.y*high+1.6*Math.sin(T*.8+i*2),AXIS[1]+Math.cos(a)*f.r*wide);
        f.m.position.lerpVectors(q,at,e); f.m.position.y+=Math.sin(e*Math.PI)*9; f.m.scale.setScalar(mix(1,f.s,e));
        const w=T*(.7+.13*i)+i; f.m.rotation.set(mix(0,.55*Math.sin(w),e)+clod.rotation.x*(1-e),mix(f.turn,f.turn+w,e),mix(0,.7*Math.cos(w*.8),e)+clod.rotation.z*(1-e));
      });

      // Het blaadje.
      leaf.visible=s.leaf>.01; if (dt) near=t; leaf.scale.setScalar(.82*s.leaf); leaf.rotation.set(-.25+.55*Math.sin(near*1.7),.75*Math.sin(near*1.25+.4),near*.9-.5);
      sun.target.position.set(0,clod.position.y,clod.position.z); sun.position.copy(sun.target.position).addScaledVector(SUN,80);
    } };
}
twister.pieces=[...P.farmPieces,...stock.pieces];
