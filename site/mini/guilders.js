/* Goederen voor Manhattan, 1626: een Hollands schip in een beboste baai, en op het strand een dichte zeekist met ruilwaar eromheen.
   Er ligt precies zoveel zilver als de gok: één munt, een stapeltje, volle kisten. Daarna klopt het volume: het schip zakt diep weg en ten slotte steekt er een zilveren berg boven het eiland uit. */
import * as THREE from 'three';
import { Water, mist } from '../daybreak.js';
import { noise } from '../clay.js';
import { matte } from '../studio.js';
import { V, calm, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { HEX, grit } from './optics.js';
import { BOX, CHEST, SUN, barrel, copper, goods, ground, kettles, inland, openChest, seaChest, shore } from './shore.js';
import { banner, fluyt, gullParts, sheer, waving } from './fluyt.js';

const mix=(a,b,k)=>a+(b-a)*k, R=.095, T=.020, AT=[.15,0,0], TURN=-.10, PER=9.2e-4; // PER: kuub per losse munt
const SHIP=V(-4.4,0,-46);

/* ---------- munten ----------
   Elke munt heeft een vaste plek; de volgorde bepaalt welke kist wanneer volloopt. */
const HOLD=[[-1.22,-1.28,.16,200],[1.86,-1.42,-.22,420],[-3.05,-1.75,.34,900],[3.35,-1.75,-.40,1600]], EXACT=2900;
function layout() {
  const q=new THREE.Quaternion(), e=new THREE.Euler(), up=V(1,1,1), p=V(), m=()=>new THREE.Matrix4().compose(p,q.setFromEuler(e),up), sites=[], c=Math.cos(TURN), s=Math.sin(TURN), top=ground(AT[0],AT[2])+CHEST.h;
  // Op het deksel: stapeltjes, in het midden het hoogst.
  const lid=[], cols=[]; for (let i=0; i<7; i++) for (let j=0; j<4; j++) { const x=(i-3)*.215+.03*(rnd(i*3+j)-.5), z=(j-1.5)*.205+.02*(rnd(i+j*5)-.5); cols.push([x,z,Math.hypot(x-.02,(z+.06)*1.15)]); }
  for (const [x,z,d] of cols) for (let h=0; h<31; h++) lid.push([h+d*21+rnd(x*91+z*37)*2.4,x,z,h]); lid.sort((a,b)=>a[0]-b[0]); const list=[];
  p.set(AT[0]+c*-.30+s*.34,top+R*.97,AT[2]-s*-.30+c*.34); e.set(Math.PI/2-.20,0,0,'YXZ'); e.y=-.40; list.push(m()); // de eerste staat rechtop en blinkt
  for (const [,x,z,h] of lid.slice(0,780)) { const X=x+.010*(rnd(h*3+x*50)-.5), Z=z+.010*(rnd(h*5+z*50)-.5); p.set(AT[0]+c*X+s*Z,top+T*(h+.5),AT[2]-s*X+c*Z); e.set(0,rnd(h+x*9)*6,0); list.push(m()); }
  sites.push({ list,from:0,w:1 });
  HOLD.forEach(([x,z,a,from],k)=>{ const list=[], y=ground(x,z), C=Math.cos(a), S=Math.sin(a), n=380, W=BOX.w/2-.13, D=BOX.d/2-.13; for (let i=0; i<n; i++) { const f=i/n, u=rnd(i*3.1+k)*2-1, v=rnd(i*5.7+k)*2-1, full=smooth(.62,1,f), X=u*W*(1-.55*full), Z=v*D*(1-.55*full), h=.09+f*.42+full*.17*(1-.5*(u*u+v*v)); p.set(x+C*X+S*Z,y+h,z-S*X+C*Z); e.set((rnd(i*7)-.5)*mix(.3,1.0,full)+v*.5*full,rnd(i)*6,(rnd(i*9)-.5)*mix(.3,1.0,full)-u*.5*full); list.push(m()); } sites.push({ list,from,w:1.25 }); });
  { const list=[], x=1.02, z=1.12; for (let i=0; i<700; i++) { const r=(i*PER*.62/.30)**(1/3), a=rnd(i*2.3)*tau, f=Math.sqrt(rnd(i*4.9)), X=Math.cos(a)*r*f*1.25, Z=Math.sin(a)*r*f*.8; p.set(x+X,ground(x+X,z+Z)+.012+r*.36*(1-f),z+Z); e.set(Math.sin(a)*.38*f+(rnd(i*3)-.5)*.5,rnd(i)*6,-Math.cos(a)*.38*f+(rnd(i*8)-.5)*.5); list.push(m()); } sites.push({ list,from:1150,w:1.5 }); }
  const out=[], at=sites.map(()=>0); for (let i=0; i<EXACT; i++) { let best=-1, low=1e9; sites.forEach((q,k)=>{ if (i<q.from||at[k]>=q.list.length) return; const v=at[k]/(q.w*(i-q.from+1)); if (v<low) { low=v; best=k; } }); if (best<0) break; out.push(sites[best].list[at[best]++]); }
  return out;
}
// Zilver: grijs met een spiegeling van lucht, zand en zon. pile: een berg losse munten in plaats van één munt.
function silver(pile) {
  const m=new THREE.MeshStandardMaterial({ color:'#8f949c',roughness:.42 }); m.onBeforeCompile=s=>{ s.uniforms.uGrit={ value:grit() }; s.uniforms.uSun={ value:SUN };
    s.vertexShader='varying vec3 vC, vW; varying float vTop;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>\nvC=position; vTop=step(.5,abs(normal.y));${pile?'vW=(modelMatrix*vec4(position,1.)).xyz;':''}`);
    s.fragmentShader=`uniform sampler2D uGrit; uniform vec3 uSun; varying vec3 vC, vW; varying float vTop; ${HEX} vec2 h22(vec2 p){ return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453); }\n`+s.fragmentShader.replace('#include <normal_fragment_maps>',pile?`#include <normal_fragment_maps>
      float edge=1., far=length(fwidth(vW.xz)), near=smoothstep(.11,.03,far); { vec2 g=vW.xz/.155, id=floor(g); float best=9.; vec2 who=vec2(0.); for (int y=-1; y<2; y++) for (int x=-1; x<2; x++) { vec2 o=id+vec2(x,y), j=h22(o); float r=length(o+.5+.7*(j-.5)-g)-.18*h22(o+7.).x; if (r<best) { best=r; who=o; } }
        vec2 t=h22(who+3.)-.5; vec4 a=texture2D(uGrit,vW.xz*.055), b=texture2D(uGrit,vW.xz*.23), e=texture2D(uGrit,vW.xz*.012); vec3 w=normalize(inverseTransformDirection(normal,viewMatrix)+vec3(t.x,0.,t.y)*1.1*near+vec3(a.a+b.a-1.,0.,a.g+b.r-1.)*mix(1.7,.35,near)+vec3(e.r-.5,0.,e.g-.5)*.5*(1.-near)); w.y=max(w.y,.45); w=normalize(w); normal=normalize((viewMatrix*vec4(w,0.)).xyz); edge=mix(.72+.5*b.r*a.a+.16*e.b,smoothstep(.62,.40,best)*.65+.35,near); diffuseColor.rgb*=edge; }`:`#include <normal_fragment_maps>
      float r=length(vC.xz)/${R}, an=atan(vC.x,vC.z), rim=smoothstep(.80,.86,r)*smoothstep(1.,.94,r), crest=smoothstep(.56,.50,r*(1.+.16*cos(an*4.)))*(.75+.25*cos(an*8.)), edge=mix(.80+.20*cos(an*70.),.66+.52*rim+.46*crest-.24*smoothstep(.05,.0,abs(r-.70)),vTop); diffuseColor.rgb*=edge;`)
      .replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
        { vec3 Vv=normalize(vViewPosition), q=inverseTransformDirection(reflect(-Vv,normal),viewMatrix); vec3 c=mix(hex(255.,224.,178.),hex(188.,202.,218.),smoothstep(.05,.75,q.y)); c=mix(hex(118.,102.,86.),c,smoothstep(-.22,.08,q.y)); c+=hex(255.,214.,150.)*(pow(max(0.,dot(q,uSun)),12.)*1.3+pow(max(0.,dot(q,uSun)),90.)*3.); ${pile?'{ float g=exp2(ceil(log2(length(vViewPosition)*.0034))); vec2 p=vW.xz*vec2(1.,.55)/g, k=h22(floor(p)+5.); float dot_=smoothstep(.50,.18,length(fract(p)-.5)); c*=mix(1.,.80+.40*k.y,1.-near); c+=hex(255.,244.,224.)*smoothstep(.88,1.,k.x)*dot_*3.4*(1.-near*.8); }':''} totalEmissiveRadiance+=c*edge*.40; }`); };
  m.customProgramCacheKey=()=>'zilver'+pile; return m;
}
// Een munt zonder onderkant (die zie je nooit), en erachteraan een grovere voor de schaduw.
function coinShape() {
  const pos=[], nor=[], idx=[], ends=[]; for (const n of [10,4]) { const b=pos.length/3; for (const [y,flat] of [[T/2,1],[T/2,0],[-T/2,0]]) for (let i=0; i<n; i++) { const a=i/n*tau, x=Math.sin(a), z=Math.cos(a); pos.push(x*R,y,z*R); nor.push(flat?0:x,flat,flat?0:z); }
    for (let i=1; i<n-1; i++) idx.push(b,b+i,b+i+1); for (let i=0; i<n; i++) { const j=(i+1)%n; idx.push(b+n+i,b+2*n+i,b+n+j,b+n+j,b+2*n+i,b+2*n+j); } ends.push(idx.length); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3)); g.setIndex(idx); g.setDrawRange(0,ends[0]); g.userData.ends=ends; return g;
}
const cheap=m=>{ const g=m.geometry, [a,b]=g.userData.ends; m.onBeforeShadow=()=>g.setDrawRange(a,b-a); m.onAfterShadow=()=>g.setDrawRange(0,a); return m; };
// Een hoop met een losse rand, straal 1 en hoogte 1.
function mound(seed,N=48,M=20) {
  const pos=[], idx=[]; for (let j=0; j<=M; j++) for (let i=0; i<=N; i++) { const a=(i%N)/N*tau, f=(j/M)**.85, x=Math.cos(a), z=Math.sin(a), r=f*(1+.16*(noise(x*1.6+seed,1,z*1.6)-.5)+.06*(noise(x*5+seed,2,z*5)-.5)), y=Math.max(-.04,(1-(f*f+.006)**.66)*(1+.30*(noise(x*r*3+seed,4,z*r*3)-.5)*smooth(0,.3,f))+.06*(noise(x*r*7,seed,z*r*7)-.5)-(j===M?.04:0)); pos.push(x*r,y,z*r); if (i<N&&j<M) { const p=j*(N+1)+i, q=p+N+1; idx.push(p,p+1,q,p+1,q+1,q); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

export function manhattan(root,kit,item) {
  const scene=root.parent; scene.background=null; scene.fog=new THREE.FogExp2('#f0cd98',.0042);
  const u={ uGrit:{ value:grit() },uSun:{ value:SUN },uTime:{ value:0 },uHill:{ value:V() } }, all=kit.group(root), skin=matte(), put=(g,x,y,z,turn=0,mat=skin,parent=all)=>{ const m=new THREE.Mesh(g,mat); m.position.set(x,y,z); m.rotation.y=turn; m.castShadow=m.receiveShadow=true; parent.add(m); return m; };
  const { dry }=shore(all,u);
  const lake=new Water(all); lake.scene=scene; lake.hide.push(...dry); lake.mesh.renderOrder=-1; lake.mesh.material.fragmentShader=lake.mesh.material.fragmentShader.replace('vec3(.006, .012, .045)','mix(vec3(.030,.115,.120),vec3(.10,.17,.14),smoothstep(-13.,-7.,w.z))');
  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0004; sun.shadow.normalBias=.02; sun.shadow.radius=4; Object.assign(sun.shadow.camera,{ left:-8,right:8,top:6,bottom:-6,near:1,far:60 }); sun.target.position.set(0,.4,-1); scene.add(sun.target); sun.position.copy(SUN).multiplyScalar(26).add(sun.target.position);
  mood(root,{ sky:1.02,skyColor:'#b9c8ea',groundColor:'#9a7450',key:4.9,keyColor:'#ffc27c',rim:.25,rimColor:'#ffe9c8' });

  // Schip, met vlaggen, een lijn naar de wal en zijn lading.
  const ship=kit.group(all,SHIP.x,0,SHIP.z), rock=kit.group(ship); ship.rotation.y=-.52; const { ship:body,sails }=fluyt(); put(body,0,0,0,0,skin,rock); put(sails,0,0,0,0,new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.95,emissive:'#ffcf8c',emissiveIntensity:.46 }),rock); const time={ value:0 }, wind=waving(time), PRINS=['#e8792c','#f6efe0','#2d5596'];
  for (const [g,x,y,z] of [[banner(2.5,1.5,PRINS),-13.0,8.4,0],[banner(3.6,.42,PRINS),-1.78,18.35,0],[banner(2.4,.34,PRINS),5.34,16.2,0]]) put(g,x,y,z,0,wind,rock); put(new THREE.CylinderGeometry(.035,.06,4.6,8),-12.95,7.0,0,0,new THREE.MeshStandardMaterial({ color:'#7a5230' }),rock);
  const bulk=silver(true), cargo=put(mound(3),0,0,0,0,bulk,rock); cargo.visible=false;
  { const a=V(9.0,3.1,-.6).applyAxisAngle(V(0,1,0),ship.rotation.y).add(SHIP), b=V(13.6,2.8,-33); const pts=[]; for (let i=0; i<=16; i++) { const k=i/16; pts.push(V().lerpVectors(a,b,k).setY(mix(a.y,b.y,k)-1.1*(1-(2*k-1)**2))); } const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),40,.045,5),new THREE.MeshStandardMaterial({ color:'#a08a62' })); all.add(m); }

  // Het strand.
  const y0=ground(AT[0],AT[2]), chest=put(seaChest(),AT[0],y0,AT[2],TURN), keg=barrel(), KEG=[1.36,.02]; put(goods(),0,0,0); put(kettles(),0,0,0,0,copper()); put(keg,KEG[0],ground(...KEG)-.01,KEG[1],.6); put(keg,1.86,ground(1.86,-.42)-.01,-.42,2.1);
  const crates=HOLD.map(([x,z,a])=>{ const m=put(openChest(),x,ground(x,z)-.01,z,a); m.visible=false; m.on=0; return m; });
  const spots=layout(), COIN=coinShape(), coins=new THREE.InstancedMesh(COIN,silver(false),spots.length); coins.frustumCulled=false; coins.castShadow=coins.receiveShadow=true; coins.instanceMatrix.setUsage(THREE.DynamicDrawUsage); spots.forEach((m,i)=>coins.setMatrixAt(i,m)); coins.count=0; all.add(cheap(coins));
  const heap=put(mound(8),0,0,0,0,bulk), hill=put(mound(21,84,36),0,0,0,0,bulk); heap.visible=hill.visible=false; hill.castShadow=hill.receiveShadow=false;
  // Losse munten op de huid van de hoop, voor een echte rand.
  const loose=new THREE.InstancedMesh(COIN,coins.material,520), H=heap.geometry.attributes.position, HN=heap.geometry.attributes.normal; loose.frustumCulled=false; loose.receiveShadow=true; loose.visible=false; all.add(cheap(loose));
  const gull=kit.group(all,KEG[0]-.02,ground(...KEG)+.815,KEG[1]), parts=gullParts(); put(parts.rest,0,0,0,0,skin,gull); const neck=kit.group(gull,0,.305,.115), head=put(parts.head,0,0,0,0,skin,neck); head.position.y=.0; gull.scale.setScalar(1.18);
  // Schuimrandje waar het water het strand raakt.
  { const pos=[], own=[], idx=[]; let j=0; for (let x=-30; x<9.2; x+=.35,j++) { let z=-3; while (inland(x,z)>.02&&z>-30) z-=.06; for (const e of [0,1]) { pos.push(x,.022,z+(e?.55:-.75)); own.push(x,e); } if (j) { const a=j*2; idx.push(a-2,a-1,a,a-1,a+1,a); } } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('aE',new THREE.Float32BufferAttribute(own,2)); g.setIndex(idx);
    const m=new THREE.Mesh(g,new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:u,vertexShader:'attribute vec2 aE; varying vec2 e; void main(){ e=aE; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 e; uniform sampler2D uGrit; uniform float uTime; void main(){ float n=texture2D(uGrit,vec2(e.x*.06,e.y*.10+uTime*.004)).r, w=.52+.13*sin(uTime*.55+e.x*.35)+.35*(n-.5), k=smoothstep(.13,.0,abs(e.y-w))*.8+smoothstep(.07,0.,abs(e.y-w+.30))*.35; k*=.55+.9*texture2D(uGrit,e*vec2(.55,.8)).g; gl_FragColor=vec4(1.,.95,.86,clamp(k,0.,.85));\n#include <colorspace_fragment>\n}' })); m.renderOrder=1; all.add(m); lake.hide.push(m); }
  const haze=mist(all,Array.from({ length:15 },(_,i)=>({ from:[-46+92*rnd(i*3+1),.9+1.2*rnd(i),-62-34*rnd(i*5)],go:[5,.2,0],size:[7+5*rnd(i*7),12+5*rnd(i*2)],pace:0,soft:.15 })),{ color:'#fff0d2',shade:'#d9c0a4',rise:.08 }); lake.hide.push(haze.mesh);
  for (const m of all.children) if (m.isMesh&&m!==lake.mesh&&Math.abs(m.position.z)<3&&m.position.z!==0||m===coins||m===loose||m===chest||m===gull) lake.hide.push(m);
  // Op het startscherm zitten er rekentekens in het beslag.
  if (item.signs) { const brass='#d8ab55', on=(mark,x,y,z,size)=>{ const g=kit.sign(chest,brass,mark,x,y,z,size,.03); return g; }; on('×',-.27,.33,CHEST.d/2-.012,.25); on('+',.28,.33,CHEST.d/2-.012,.25); const k=kit.sign(all,brass,'=',KEG[0]-.03,ground(...KEG)+.43,KEG[1]+.285,.20,.03); k.rotation.y=-.1; }

  const s={ now:0,l:-1,sink:0 }, L=V(), M=new THREE.Matrix4(), P=V(), Q=new THREE.Quaternion(), S=V(1,1,1), UP=V(0,1,0), Nn=V(); let n=0, first=true, warm=0, zoom=1, drawn=-1, piled=-1;
  scene.onBeforeRender=(r,q,c)=>{
    if (c===lake.eye) { r.shadowMap.autoUpdate=false; return; } if (!warm) { warm=1; if (!calm()) { lake.turn=1; lake.busy=true; lake.warm(r,c).then(()=>{ lake.busy=false; }); } } if (lake.busy) lake.turn=1;
    const tan=Math.tan(c.fov*Math.PI/360), v=c.view?.enabled&&c.view; let w=c.aspect, tall=1; if (v) { const H=v.fullHeight, x=v.fullWidth/2-v.offsetX, y=H/2-v.offsetY; w=2*Math.min(x,v.fullWidth-x)/H; tall=2*Math.min(y,H-y)/H; }
    const wide=w/tall, narrow=smooth(1.0,.55,wide), half=mix(.345,.42,narrow); zoom=c.zoom; c.zoom=tan*tall/half; const x=mix(.02,-.75,smooth(.9,1.6,wide)); // Bij weinig zilver sta je vlak bij de kist; pas als er kisten bij komen, doe je een paar passen terug.
    const back=n?smooth(2.25,3.5,s.l):1; c.position.set(mix(.06,x,back),mix(1.74,2.42,back),mix(2.5,5.9,back)); L.copy(c.position); L.z-=1; L.y-=mix(.20,.035,back); c.near=.3; c.far=1500; c.lookAt(L); c.updateProjectionMatrix(); c.updateMatrixWorld(true);
  };
  scene.onAfterRender=(r,q,c)=>{ if (c===lake.eye) r.shadowMap.autoUpdate=true; else c.zoom=zoom; }; // de spiegeling mist spullen en mag de schaduwen dus niet hertekenen
  const lay=(want,wide_)=>{ // munten vallen van een klein stukje hoogte op hun plek
    const count=Math.min(want,Math.ceil(s.now),spots.length); for (let i=Math.max(0,Math.min(drawn,Math.floor(s.now-wide_))-1); i<count; i++) { const k=clamp((s.now-i)/wide_), e=spots[i].elements; M.copy(spots[i]); M.elements[13]=e[13]+(1-k)**2*.42; coins.setMatrixAt(i,M); } coins.count=count; coins.instanceMatrix.needsUpdate=true; drawn=count; };
  return { width:4,height:4,dir:[0,.1,1],look:[0,1,0],halo:'#ffdf9a',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; for (const o of scene.children) if (o.isSprite) o.visible=false; }
      u.uTime.value=time.value=t; lake.uniforms.time.value=t*.8; haze.uniforms.time.value=t; if (!dt) lake.turn=0;
      const lg=n?Math.log10(n):-1; s.l+=(lg-s.l)*glide(dt,2.4); if (Math.abs(lg-s.l)<.0008) s.l=lg; const l=s.l;
      const want=Math.min(n,spots.length), span=Math.max(1,want*.10), goal=want?want+span:0; if (s.now>goal) s.now=goal; if (s.now!==goal||coins.count!==want) { s.now+=(goal-s.now)*glide(dt,3)+Math.min(goal-s.now,dt*4); if (goal-s.now<.02) s.now=goal; lay(want,span); }
      crates.forEach((m,i)=>{ const w=n>=HOLD[i][3]?1:0; m.on+=(w-m.on)*glide(dt,5); if (Math.abs(w-m.on)<.01) m.on=w; m.visible=m.on>0; m.scale.setScalar(Math.max(.001,m.on)); });
      // Boven een paar duizend telt het volume, in kuub.
      const many=l>3.3?Math.max(0,10**l-spots.length)*PER:0, inShip=27*(1-Math.exp(-many*.65/27)), onBeach=42*(1-Math.exp(-many*.35/42)), rest=Math.max(0,many-inShip-onBeach);
      if (many!==piled) { piled=many; heap.visible=loose.visible=onBeach>.01; cargo.visible=inShip>.05; hill.visible=rest>.5;
        if (heap.visible) { const b=(onBeach/.92)**(1/3), a=2.3*b, h=.40*b; heap.position.set(-.2-.25*b,ground(0,-2.2-.75*b)-.04,-2.1-.80*b); heap.scale.set(a,h,b); for (let i=0; i<520; i++) { const k=Math.floor(rnd(i*3.7)**.8*(H.count-80)); P.set(H.getX(k)*a,H.getY(k)*h+.012,H.getZ(k)*b).add(heap.position); Nn.set(HN.getX(k)/a+(rnd(i*5)-.5)*.5/b,HN.getY(k)/h,HN.getZ(k)/b+(rnd(i*7)-.5)*.5/b).normalize(); Q.setFromUnitVectors(UP,Nn); loose.setMatrixAt(i,M.compose(P,Q,S)); } loose.instanceMatrix.needsUpdate=true; }
        if (cargo.visible) { const h=inShip/9.4; cargo.position.set(.6,sheer(.52)-.92,0); cargo.scale.set(5.6*Math.min(1,.45+h*.4),h,2.05*Math.min(1,.55+h*.35)); }
        if (hill.visible) { const r=(rest/.44)**(1/3); hill.position.set(20+.04*r,Math.max(0,1.2-.02*r),-64-.98*r); hill.scale.set(r*1.12,r*.40,r); } u.uHill.value.set(hill.position.x,hill.position.z,hill.visible?hill.scale.z*.95:0); }
      const deep=1.45*smooth(2.3,5.0,l); s.sink=deep; ship.position.y=-deep; rock.rotation.x=.012*Math.sin(t*.55)*(1-.5*smooth(3,5,l)); rock.rotation.z=.006*Math.sin(t*.42+1); rock.position.y=.04*Math.sin(t*.6);
      // De meeuw kijkt eerst over het water, dan naar het zilver, en omhoog als het te gek wordt.
      const look=n?1:0; s.look=(s.look??look)+(look-(s.look??look))*glide(dt,3); const k=s.look, high=smooth(2.4,3.6,l); gull.rotation.y=mix(.55,-1.15,k)+.04*Math.sin(t*.4); neck.rotation.set(mix(.02+.05*Math.sin(t*.7),mix(.62,-.25,high)+.07*Math.sin(t*1.1),k),mix(.55*Math.sin(t*.31),-.10+.12*Math.sin(t*.5),k),mix(0,.22*Math.sin(t*.37),k)); gull.position.y=ground(...KEG)+.815;
    } };
}
