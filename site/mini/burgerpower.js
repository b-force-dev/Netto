/* Calorieën als energie: een burger met een stekker erin. Elke calorie brandt precies één lamp van een snoer dat over de toonbank, de kade,
   rond de baai en de heuvel op loopt; daarna gaan de ramen aan, dan de verre steden, en ten slotte is de burger zelf de zon.
   Zonder gok ligt er een dichtgeknoopt pakje in het maanlicht. */
import * as THREE from 'three';
import { bake, shine } from '../craft.js';
import { V, clamp, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, dome, grit, lens, shadows } from './optics.js';
import { tau } from './kit.js';
import { GLOW, SKY, bay, bayPieces } from './nightbay.js';
import { burgerPieces, fullBurger, paper } from './fullburger.js';
import { earthBall } from './planets.js';

const mix=(a,b,k)=>a+(b-a)*k, SUNLIKE=7.15;

// Een oude houten toonbank: vijf planken met nerf, noesten en naden.
function counter(parent,u) {
  const g=bake((g,{ box })=>{ for (let i=0; i<6; i++) box(g,['#8d6040','#7f5538','#946848','#865b3c','#7a5236','#8f6444'][i],0,-.2,1.95-i*.93,26,.4,.915,.035); }), m=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.6 }); shadows(m); const old=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ old(s,r); s.uniforms.uGrit=u.uGrit; s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vW=position;');
    s.fragmentShader=`varying vec3 vW; uniform sampler2D uGrit; float wood(vec2 p,float id){ vec2 q=vec2(p.x*.10+id*.37,p.y*.95+id*.21); q.y+=.10*(texture2D(uGrit,vec2(p.x*.05+id,p.y*.12)).r-.5); return texture2D(uGrit,q*vec2(.55,1.9)).r*.5+texture2D(uGrit,q*vec2(1.3,7.)).g*.5; }\n`+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float id=floor((vW.z+.465)/.93); float w0=wood(vW.xz,id), fine=texture2D(uGrit,vW.xz*vec2(.35,3.1)+id*.3).a; diffuseColor.rgb*=.52+.62*w0+.34*fine; diffuseColor.rgb*=1.-.45*smoothstep(.66,.74,texture2D(uGrit,vW.xz*.11+id*.31).r);')
      .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(.36+.5*w0,.2,1.);').replace('#include <normal_fragment_maps>','{ float e=.012, a=wood(vW.xz+vec2(0.,e),id)-w0; normal=normalize(normal+(viewMatrix*vec4(0.,0.,-a*2.2,0.)).xyz); }'); };
  m.customProgramCacheKey=()=>'toonbank'; const o=new THREE.Mesh(g,m); o.receiveShadow=true; o.castShadow=true; parent.add(o); return o;
}
// Stekker en snoer: van een los eind op de toonbank naar het middelste broodje. De punten schuiven, de vorm blijft.
function lead(parent) {
  const metal=new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.45 }), plug=new THREE.Mesh(bake((g,{ lathe,rod,disc })=>{ shine(lathe(g,'#26242a',[[0,-.17],[.062,-.17],[.088,-.15],[.094,-.05],[.088,.06],[.058,.12],[.040,.19],[.034,.25],[0,.25]],22),.55); for (const y of [.15,.185,.22]) disc(g,'#1b1a1f',0,y,0,.046,.016,.046,14); for (const x of [-.034,.034]) { shine(rod(g,'#d9c08a',[x,-.17,0],[x,-.34,0],.0135),.9); } }),metal); plug.castShadow=true; parent.add(plug);
  const N=64, geo=new THREE.CylinderGeometry(.026,.026,1,7,N,true), rope=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({ color:'#2b2527',roughness:.7 })); rope.castShadow=rope.receiveShadow=true; rope.frustumCulled=false; parent.add(rope); const P=geo.attributes.position, Nn=geo.attributes.normal, c=V(), d=V(), up=V(0,1,0), from=V(), q0=new THREE.Quaternion(), q1=new THREE.Quaternion(), dir=V();
  let last=-1; const END=V(1.58,.04,1.06), IN=V(Math.sin(1.02)*.79,.475,Math.cos(1.02)*.79), axis=V(Math.sin(1.02),.10,Math.cos(1.02)).normalize(), LIE=V(1.32,.095,1.62), flat=V(.55,0,.55).normalize();
  q0.setFromUnitVectors(up,flat); q1.setFromUnitVectors(up,axis);
  return { plug,rope,set(k) { if (Math.abs(k-last)<.0005) return; last=k; plug.position.lerpVectors(LIE,IN,k); plug.position.y+=.35*Math.sin(Math.PI*k); plug.quaternion.slerpQuaternions(q0,q1,k); dir.copy(up).applyQuaternion(plug.quaternion); from.copy(plug.position).addScaledVector(dir,.22);
    const A=from, B=from.clone().addScaledVector(dir,mix(.34,.42,k)), E=END, T=V(mix(1.95,1.62,k),mix(.04,.03,k),mix(1.55,1.62,k)), M=V(mix(1.86,1.42,k),.03,mix(2.0,1.55,k)); if (k<1) B.y=Math.max(B.y,.03); const line=new THREE.CatmullRomCurve3([A,B,M,T,E]); const F=line.computeFrenetFrames(N,false);
    for (let j=0; j<=N; j++) { line.getPointAt(j/N,c); c.y=Math.max(c.y,.027); for (let i=0; i<=7; i++) { const w=i/7*tau, id=j*8+i; d.copy(F.normals[j]).multiplyScalar(Math.cos(w)).addScaledVector(F.binormals[j],Math.sin(w)); P.setXYZ(id,c.x+d.x*.026,c.y+d.y*.026,c.z+d.z*.026); Nn.setXYZ(id,d.x,d.y,d.z); } } P.needsUpdate=Nn.needsUpdate=true; } };
}
// Echte peertjes op de toonbank, met fitting; de gloed zelf zit in nightbay.
function bulbs(parent,world) {
  const near=world.list.filter((p,i)=>p[1]===.155), O=new THREE.Object3D(), glass=new THREE.SphereGeometry(.13,18,14).scale(1,1.08,1), G=new THREE.InstancedMesh(glass,new THREE.MeshPhysicalMaterial({ color:'#c9d4e4',roughness:.05,transparent:true,opacity:.10,clearcoat:1,depthWrite:false }),near.length), cap=bake((g,{ disc,ring })=>{ disc(g,'#2a272c',0,-.165,0,.066,.10,.072,14); disc(g,'#2a272c',0,-.225,0,.03,.04,.05,12); const r=shine(ring(g,'#c6a45c',0,-.115,0,.062,.012),.9); r.rotation.x=Math.PI/2; }), H=new THREE.InstancedMesh(cap,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.5 }),near.length);
  near.forEach((p,i)=>{ const a=rnd(i+4)*tau; O.position.set(p[0],p[1],p[2]); O.rotation.set(Math.PI/2-.12,0,a,'YXZ'); O.rotation.y=a; O.rotation.z=0; O.updateMatrix(); G.setMatrixAt(i,O.matrix); H.setMatrixAt(i,O.matrix); }); H.castShadow=true; H.receiveShadow=true; G.renderOrder=5; G.frustumCulled=H.frustumCulled=false;
  const wire=new THREE.Mesh(new THREE.TubeGeometry(world.lay,150,.024,6),new THREE.MeshStandardMaterial({ color:'#2b2527',roughness:.7 })); wire.position.y=-.073; wire.receiveShadow=wire.castShadow=true; parent.add(H,G,wire);
}
// Touw om de hals van het pakje, met een strik.
function twine(parent) {
  const g=bake((g,{ curve })=>{ const T='#c9a76c', ring=[]; for (let i=0; i<26; i++) { const a=i/26*tau*2; ring.push([Math.sin(a)*.152,1.425+i*.0016,Math.cos(a)*.152]); } curve(g,T,ring,.016); for (const s of [-1,1]) { curve(g,T,[[0,1.44,.16],[s*.12,1.52,.20],[s*.27,1.52,.22],[s*.28,1.42,.23],[s*.14,1.40,.20],[0,1.44,.17]],.014); curve(g,T,[[0,1.44,.17],[s*.07,1.34,.24],[s*.12,1.20,.31],[s*.17,1.08,.42]],.013); } curve(g,T,[[-.03,1.44,.17],[.0,1.47,.19],[.03,1.44,.17],[0,1.41,.19],[-.02,1.44,.18]],.02); }), m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.9 })); m.castShadow=true; m.rotation.y=.18; parent.add(m); return m;
}

/* ---------- de burger als zon ---------- */
const BALL='varying vec3 vN, vW, vL; void main(){ vL=position; vN=normalize(mat3(modelMatrix)*position); vec4 p=modelMatrix*vec4(position,1.); vW=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }';
function heavens(parent,u,mid) {
  const flame=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:`varying vec2 q; void main(){ q=position.xy*4.2; vec4 c=viewMatrix*vec4(${mid.toArray().map(v=>v.toFixed(2)).join(',')},1.); c.xy+=q; c.z-=.75; gl_Position=projectionMatrix*c; }`,
    fragmentShader:`varying vec2 q; uniform sampler2D uGrit; uniform float uTime; ${HEX} void main(){ float r=length(q), a=atan(q.x,q.y)/6.28318; float n=texture2D(uGrit,vec2(a*2.,r*.16-uTime*.03)).r*.6+texture2D(uGrit,vec2(a*5.,r*.30-uTime*.05)+.4).g*.4, m=texture2D(uGrit,vec2(a*9.,r*.10-uTime*.02)+.7).r; float R=.70+.95*pow(n,2.2)+.12*m; float body=smoothstep(R+.34,R-.18,r), corona=exp(-(r-.7)*1.35)*(.42+.55*smoothstep(.35,.7,m)); vec3 c=mix(vec3(1.3,.32,.05),vec3(2.,1.25,.45),smoothstep(R+.1,R-.35,r))*body+vec3(1.,.46,.16)*corona*.85; c*=smoothstep(4.2,2.6,r); gl_FragColor=linearToOutputTexel(vec4(c,1.)); }` })); flame.frustumCulled=false; flame.renderOrder=-2; parent.add(flame);
  const S=new THREE.SphereGeometry(1,40,28), kinds=[[1.75,.115,[176,150,130],[120,96,84],9,0],[2.15,.17,[240,206,140],[214,150,86],3,0],[3.25,.15,[212,104,64],[150,60,40],6,0],[4.35,.46,[230,190,150],[178,112,80],0,1],[5.6,.36,[238,214,160],[200,168,116],0,1],[6.7,.24,[120,200,214],[80,150,196],0,1]];
  const all=kinds.map(([R,r,a,b,f,band],i)=>{ const m=new THREE.Mesh(S,new THREE.ShaderMaterial({ uniforms:u,vertexShader:BALL,fragmentShader:`varying vec3 vN, vW, vL; uniform sampler2D uGrit; uniform float uTime; ${HEX} void main(){ vec3 L=normalize(vec3(${mid.toArray().map(v=>v.toFixed(2)).join(',')})-vW), N=normalize(vN), v=normalize(cameraPosition-vW); ${band?'float q=vL.y*2.1+.10*texture2D(uGrit,vec2(atan(vL.x,vL.z)*.32+uTime*.004,vL.y*.6)).r; float k=texture2D(uGrit,vec2(.3,q*.42)).r*.6+texture2D(uGrit,vec2(atan(vL.x,vL.z)*.16+uTime*.006,q*.9)).g*.4;':`float k=texture2D(uGrit,vL.xy*.31+vL.z*.23).r*.6+texture2D(uGrit,vL.zy*.9+vL.x*.4).g*.4; k+=.12*(texture2D(uGrit,vL.xz*${(f*.3).toFixed(2)}+vL.y).b-.5);`} vec3 c=mix(hex(${b.map(v=>v.toFixed(1)).join(',')}),hex(${a.map(v=>v.toFixed(1)).join(',')}),smoothstep(.34,.64,k)); float d=max(dot(N,L),0.); c=c*(vec3(1.9,1.45,1.0)*d+vec3(.035,.03,.07))+vec3(1.,.55,.3)*pow(1.-max(dot(N,v),0.),3.)*.35*smoothstep(-.2,.6,dot(N,L)); gl_FragColor=linearToOutputTexel(vec4(c,1.)); }` })); m.scale.setScalar(r); parent.add(m); return { m,R,r,a:i*2.17+.5,w:.34/Math.pow(R/1.75,1.5) }; });
  // Ringen om de vijfde, en een gordel van sesamzaad tussen de rode en de grote.
  const ring=new THREE.Mesh(new THREE.RingGeometry(1.35,2.25,72,1).rotateX(-Math.PI/2),new THREE.ShaderMaterial({ uniforms:u,side:2,transparent:true,depthWrite:false,vertexShader:'varying vec3 vL; void main(){ vL=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec3 vL; uniform sampler2D uGrit; ${HEX} void main(){ float r=length(vL.xz), k=texture2D(uGrit,vec2(r*.9,.4)).r; float a=smoothstep(1.35,1.42,r)*smoothstep(2.25,2.15,r)*smoothstep(.30,.55,k+.1)*(1.-smoothstep(.03,.0,abs(r-1.86))); gl_FragColor=linearToOutputTexel(vec4(mix(hex(150.,116.,84.),hex(244.,220.,172.),k)*1.2,a*.9)); }` })); all[4].m.add(ring); ring.rotation.set(.35,0,.22);
  const seed=new THREE.SphereGeometry(1,7,5).scale(.62,.36,1), belt=new THREE.InstancedMesh(seed,new THREE.MeshStandardMaterial({ color:'#ecd6a0',roughness:.55 }),420), O=new THREE.Object3D(); for (let i=0; i<420; i++) { const a=rnd(i*3+1)*tau, R=3.72+.34*(rnd(i+5)+rnd(i+9)-1), s=.018+.02*rnd(i+3)**2; O.position.set(Math.sin(a)*R,(rnd(i+7)-.5)*.16,Math.cos(a)*R); O.rotation.set(rnd(i)*6,rnd(i+1)*6,rnd(i+2)*6); O.scale.setScalar(s); O.updateMatrix(); belt.setMatrixAt(i,O.matrix); } belt.frustumCulled=false; parent.add(belt);
  const light=new THREE.PointLight('#ffb765',26,0,1.4); light.position.copy(mid); parent.add(light);
  const home=earthBall(parent,.17,V(),u.uTime), sun=home.ball.material.uniforms.uSun.value, tip=.34, spot=(R,a,o)=>o.set(Math.sin(a)*R,0,Math.cos(a)*R).applyAxisAngle(V(1,0,0),tip).add(mid); belt.position.copy(mid);
  return { step(t) { for (const p of all) { spot(p.R,p.a+t*p.w,p.m.position); p.m.rotation.y=t*.2+p.a; } spot(2.70,1.05+t*.18,home.all.position); sun.copy(mid).sub(home.all.position).normalize(); home.sync(); belt.rotation.set(tip,t*.045,0); } };
}

export function* burgerPower(root,kit,item) {
  const scene=root.parent, u={ uTime:{ value:0 },uGrit:{ value:grit() },uReach:{ value:-50 },uPower:{ value:0 },uTown:{ value:0 },uWide:{ value:0 },uHot:{ value:0 },uSpace:{ value:0 } }; scene.fog=null;
  dome(root,SKY.replace('vec3 heaven(vec3 d){','uniform float uSpace; vec3 heaven(vec3 d){ if (uSpace>.5) { vec3 sp=d*40., id=floor(sp); float b=fract(sin(dot(id,vec3(12.9898,78.233,37.719)))*43758.5453), e=fract(b*91.7); return hex(8.,8.,22.)+hex(96.,48.,82.)*.35*smoothstep(.42,.8,texture2D(uGrit,vec2(atan(d.x,-d.z)*.3+.2,d.y*.8)).r)+hex(40.,60.,120.)*.3*smoothstep(.45,.8,texture2D(uGrit,vec2(atan(d.x,-d.z)*.4,d.y*.9+.4)).g)+vec3(1.,.95,.88)*smoothstep(.085,.0,length(fract(sp)-.3-.4*vec3(e,fract(e*37.),fract(e*71.)))/(.25+.6*b*b*b))*step(.35,b); }'),u);
  const [hemi,key,rim]=scene.children.filter(o=>o.isLight), here=kit.group(root), space=kit.group(root); key.castShadow=true; key.shadow.mapSize.set(1024,1024); key.shadow.bias=-.0006; key.shadow.normalBias=.012; key.shadow.radius=4; Object.assign(key.shadow.camera,{ left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:1,far:24 }); key.shadow.camera.updateProjectionMatrix(); scene.add(key.target);
  rim.castShadow=true; rim.shadow.mapSize.set(1024,1024); rim.shadow.bias=-.0006; rim.shadow.normalBias=.012; rim.shadow.radius=4; Object.assign(rim.shadow.camera,{ left:-3.4,right:3.4,top:3.4,bottom:-3.4,near:1,far:24 }); rim.shadow.camera.updateProjectionMatrix();
  yield; const world=yield* bay(here,u); counter(here,u); yield; bulbs(here,world); yield; const wrap=paper(here,u); yield; const plug=lead(here), string=twine(here); yield; const burger=yield* fullBurger(root,u); yield; const sky=heavens(space,u,V(0,.62,0)); yield;
  const lamp=new THREE.PointLight('#ffa14a',0,9,1.6); here.add(lamp);
  const see=lens(scene,item,{ near:.1,far:9000,room:.94 }), put=(x,y,z)=>see.put(x,y,z); let n=0, first=true, out=null; const s={ l:0,c:0,open:0 };
  return { width:6,height:4,dir:[.15,.05,1],look:[.6,.9,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const lg=n?Math.log10(Math.max(1,n)):0, k=glide(dt,4); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0008) s.l=lg; const want=n?1:0; s.open+=clamp(want-s.open,-(dt||9)/1.1,(dt||9)/1.1);
      const l=s.l, on=smooth(.62,1,s.open), c=(n&&l===lg?n:10**l)*smooth(.80,1,s.open), orbit=l>SUNLIKE&&s.open>.5; u.uTime.value=t; see.used=0;
      if (orbit!==out) { out=orbit; here.visible=!orbit; space.visible=orbit; u.uSpace.value=orbit?1:0; hemi.color.set(orbit?'#ffb070':'#7f93c8'); hemi.groundColor.set(orbit?'#a04a1c':'#3a3240'); key.color.set(orbit?'#ffcf96':'#ffb469'); rim.color.set(orbit?'#ff9a4a':'#9db8f2'); key.castShadow=rim.castShadow=!orbit; }
      if (!orbit) {
        const pow=smooth(0,1.3,l), wide=smooth(1.05,1.75,see.wide), slim=smooth(1.0,.72,see.wide), warm=on*mix(.30,1,smooth(0,3.2,l)), late=smooth(3.0,6.6,l);
        world.v.uCount.value=c; world.v.uGlim.value=pow; u.uReach.value=world.reach(c); u.uPower.value=on*pow; u.uTown.value=on*clamp(.43*l-1.087); u.uWide.value=on*smooth(4.6,6.9,l); u.uHot.value=on*(mix(.05,.50,smooth(1.2,5,l))+.45*smooth(4.8,7,l))*(1+.05*Math.sin(t*1.9));
        hemi.intensity=mix(.85,1.0,warm)+.35*late; key.position.set(3.4,3.2,4.6); key.target.position.set(.2,.4,0); key.intensity=mix(2.1,3.0,warm)+.7*late; rim.position.set(GLOW.x*9,GLOW.y*9,GLOW.z*9); rim.intensity=2.3; lamp.position.set(1.75,.55,.75); lamp.intensity=on*mix(.5,2.6,smooth(0,1.2,l));
        const o=s.open; wrap.v.uOpen.value=smooth(.05,.72,o); string.visible=o<.16; string.scale.set(1+o*2.4,1-o*1.2,1+o*2.4); burger.position.set(0,.022,0); burger.rotation.y=.35; burger.scale.setScalar(mix(.93,1,smooth(.1,.5,o))); burger.visible=o>.04; plug.set(smooth(.62,1,o));
        see.turn=mix(.13,.05,slim)+.010*Math.sin(t*.16); see.tilt=.052+.006*Math.sin(t*.13); see.near=.3; see.far=9000; const back=.5*smooth(1.2,5,l), top=mix(2.12,2.35,on)+back*.9+.35*slim;
        put(mix(-.92,-1.25,wide)-back*.3,.5,.2); put(mix(2.0,2.55,wide)+back,.4,0); put(.4,top,0); put(.4,-.10-back*.1,1.35);
      } else {
        const q=smooth(SUNLIKE,8.9,l); burger.visible=true; burger.position.set(0,0,0); burger.scale.setScalar(1); burger.rotation.y=.35+t*.10; u.uHot.value=.9; hemi.intensity=1.5; key.position.set(2,3,5); key.target.position.set(0,.6,0); key.intensity=1.7; rim.position.set(-3,2,-4); rim.intensity=2.6; sky.step(t);
        see.turn=.12+.02*Math.sin(t*.1); see.tilt=.20; see.near=.2; see.far=9000; const R=mix(1.6,3.35,q); put(-R,.62,0); put(R,.62,0); put(0,.62+R*.52,0); put(0,.62-R*.52,0); put(0,1.45,0); put(0,-.2,0);
      }
    }};
}
burgerPower.pieces=[grit,...bayPieces,...burgerPieces];
