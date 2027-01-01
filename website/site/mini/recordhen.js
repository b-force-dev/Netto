/* De recordkip op haar eieren, in een schuur vol ochtendzon. Ieder ei is één ei: ze kijkt naar haar allereerste, ligt er al snel bovenop,
   en bij heel gekke gokken puilt de schuur uit en zit ze op een berg eieren boven het land. De berg heeft de echte maat van zoveel eieren. */
import * as THREE from 'three';
import { noise } from '../clay.js';
import { V, rnd } from '../worlds.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens } from './optics.js';
import { SOFT, plain } from './openair.js';
import { dress, leghorn } from './leghorn.js';
import { EAVE, SUN, hay, henhouse, morning } from './henhouse.js';

const mix=(a,b,k)=>a+(b-a)*k, D=.166, RISE=.42, INNER=1.02, FULL=2600, MOST=9000, YAW=-.62, PACK=206;
/* Alle plekken liggen vast. key is de grootte van de berg waarbij een ei erbij komt. De eerste eieren liggen vooraan naast de kip; pas later ook onder haar. */
function places() {
  const L=[], c=Math.cos(YAW), s=Math.sin(YAW); for (let l=0; l<13; l++) for (let a=-22; a<=22; a++) for (let b=-22; b<=22; b++) {
    const x=(a+(b&1)*.5+(l&1)*.5)*D+(rnd(a*7+b*13+l)-.5)*.03, z=(b*.866+(l&1)*.289)*D+(rnd(a*3+b*17+l*5)-.5)*.03, y=.075+l*D*.8+(l?.15*(noise(x*2.3+9,l*.2,z*2.3)-.5)+(rnd(a+b*31+l*7)-.5)*.04:0), r=Math.hypot(x,z), R=(y+Math.sqrt(y*y+4*RISE*RISE*r*r))/(2*RISE); if (R>3.1) continue;
    const u=(x*c-z*s)/.44, v=(x*s+z*c)/.56, under=u*u+v*v<1; L.push([x,y,z,R,under?Math.max(INNER+R*.12,R):R+.16*(1-(z*.90+x*-.30)/(r+.05))]); } const gap=q=>q[1]>.12?9:Math.hypot(q[0]+.10,q[2]-.74); L.reduce((a,b)=>gap(b)<gap(a)?b:a)[4]=0; return L.sort((a,b)=>a[4]-b[4]).slice(0,FULL); // het allereerste ei ligt vrij, recht voor haar snavel
}
/* Eén vlakje per ei; de shader rekent er een echte eivorm in uit, met licht en schaduw. axis: richting en donkerte. */
function clutch(parent,W) {
  const g=new THREE.InstancedBufferGeometry(), at=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4), axis=new THREE.InstancedBufferAttribute(new Float32Array(MOST*4),4); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(Array(4).fill([0,1,0]).flat(),3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('at',at); g.setAttribute('axis',axis); g.instanceCount=0;
  const m=W.paint({ key:'ei',options:{ ...SOFT,vertexColors:false,roughness:.5 },vary:'varying vec3 vX,vY,vZ; varying vec2 vQ; varying vec4 vA; varying float vI;',head:'vec3 eggN;',
    vert:'{ vec3 o=at.xyz; vZ=normalize(cameraPosition-o); vX=normalize(cross(vec3(0.,1.,0.),vZ)); vY=cross(vZ,vX); vQ=position.xy*1.34; vA=axis; vI=fract(sin(dot(at.xz,vec2(12.98,78.23)))*437.5); transformed=o+(vX*vQ.x+vY*vQ.y)*at.w; }',
    color:`vec3 A=vec3(dot(vA.xyz,vX),dot(vA.xyz,vY),dot(vA.xyz,vZ)); float k=.38, c=dot(vQ,A.xy), w=1.-.115*c-.02*c*c, qa=1.-k*A.z*A.z, qb=k*c*A.z, qc=dot(vQ,vQ)-k*c*c-w*w, h=qb*qb-qa*qc, aa=max(fwidth(h),1e-3), a=smoothstep(-.6*aa,.6*aa,h); if (a<.02) discard; float z=(qb+sqrt(max(h,0.)))/qa; vec3 P=vec3(vQ,z), n=normalize(P-A*k*dot(P,A)+A*.10); eggN=normalize(vX*n.x+vY*n.y+vZ*n.z);
      vec3 shell=mix(hex(255.,247.,234.),hex(246.,226.,202.),vI*.8); float s=texture2D(uGrit,P.xy*.12+vI*7.).a; shell*=.95+.09*s; diffuseColor.rgb=shell*mix(vec3(.50,.34,.24),vec3(1.),smoothstep(-.95,.35,eggN.y))*vA.w; diffuseColor.a=a;`,normal:'normal=normalize((viewMatrix*vec4(eggN,0.)).xyz);',
    glow:'diffuseColor.rgb*vec3(1.,.72,.44)*.13*pow(clamp(dot(-eggN,SUN)*.5+.62,0.,1.),2.)' });
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='attribute vec4 at, axis;\n'+s.vertexShader; };
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.receiveShadow=true; parent.add(o); return { put(i,x,y,z,s,q,dark) { at.setXYZW(i,x,y,z,s*.0785); const a=rnd(q*3)*tau, e=(rnd(q*5)-.5)*1.5, C=Math.cos(e); axis.setXYZW(i,Math.sin(a)*C,Math.sin(e),Math.cos(a)*C,dark); },done(n) { g.instanceCount=n; at.needsUpdate=axis.needsUpdate=true; } };
}
// De flanken van een heel grote berg: een huid van eieren, tot aan de voet.
function mountain(parent,W) {
  const v={ uR:{ value:1 } }, m=W.paint({ key:'berg',options:{ vertexColors:false,roughness:.6 },own:v,vary:'varying vec3 vN2;',head:'vec3 hill;',vert:`{ float r=length(position.xz), y=${RISE}*(uR-r*r/uR); transformed.y=max(y,-6.)-.09; vN2=normalize(vec3(2.*${RISE}*position.x/uR,1.,2.*${RISE}*position.z/uR)); }`,
    color:`vec2 p=vL.xz/${D}; vec2 s=vec2(1.,1.732), a=mod(p,s)-s*.5, b=mod(p-s*.5,s)-s*.5; vec2 q=dot(a,a)<dot(b,b)?a:b, id=p-q; float w=length(fwidth(p)), f=smoothstep(1.1,.3,w), i=fract(sin(dot(floor(id*2.+.5),vec2(12.98,78.23)))*437.5), r=length(q)/.56; float z=sqrt(max(.02,1.-min(1.,r*r))); hill=normalize(vN2+vec3(q.x,0.,q.y)*1.5*f); float big=texture2D(uGrit,vL.xz*.021).r; diffuseColor.rgb=mix(hex(255.,246.,232.),hex(244.,222.,196.),i*f+(1.-f)*.45)*mix(mix(.74,.95,big),mix(.34,1.,z),f);`,normal:'normal=normalize((viewMatrix*vec4(hill,0.)).xyz);' });
  const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader='uniform float uR;\n'+s.vertexShader; }; const o=new THREE.Mesh(plain(600,3,70,72),m); o.frustumCulled=false; o.receiveShadow=true; parent.add(o); return { mesh:o,v };
}

const bird=slow(leghorn), spots=slow(function*() { return places(); });
export function recordHen(root,kit,item) {
  const scene=root.parent, W=morning(), u=W.u, { group,sign }=kit, [hemi,sun,rim]=scene.children.filter(o=>o.isLight), L=spots(); W.sky(root);
  hemi.color.set('#f6dcc0'); hemi.groundColor.set('#b98350'); hemi.intensity=1.35; sun.color.set('#ffdc9c'); sun.intensity=5.2; rim.color.set('#ffe2b8'); rim.intensity=.85; rim.position.set(-5,5,-9); scene.add(sun.target);
  sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=4; sun.shadow.autoUpdate=false;
  const { barn }=henhouse(root,W), nest=hay(root,W), eggs=clutch(root,W), hill=mountain(root,W), hen=group(root); hen.rotation.y=YAW; const head=dress(hen,bird(),W.paint);
  let want=0, now=0, seen='', R=.8, up=0;
  function lay() {
    const n=now, N=Math.ceil(n-1e-6), few=N<=FULL; let c=0; R=!N?.70:few?Math.max(.98,L[N-1][4]-.04):Math.max(L[FULL-1][4]-.04,(n/PACK)**(1/3));
    if (few) for (let i=0; i<N; i++) { const q=L[i]; if (N>400&&q[3]<R-.45) continue; eggs.put(c++,q[0],q[1],q[2],Math.min(1,Math.max(.05,(n-i)*.5+(now===want?1:.1))),i,mix(1,.62,smooth(.02,.34,R-q[3]))); } // diep in de berg ziet niemand een ei
    else { const reach=Math.min(R,6.4), k=Math.ceil(reach/D)+1; for (let l=0; l<2; l++) for (let a=-k; a<=k; a++) for (let b=-k; b<=k; b++) { const x=(a+(b&1)*.5+l*.5)*D+(rnd(a*7+b*13+l)-.5)*.035, z=(b*.866+l*.289)*D+(rnd(a*3+b*17+l*5)-.5)*.035, r=Math.hypot(x,z); if (r>reach||z<-3.2-reach*.2||c>=MOST) continue; const y=RISE*(R-r*r/R)-l*D*.55+.05*(rnd(a+b*31+l*7)-.5)-.02; if (y<.03) continue; eggs.put(c++,x,y,z,1,a*61+b*7+l,l?.6:1); } }
    eggs.done(c); hill.mesh.visible=R>5.5; hill.v.uR.value=R; nest.ring(Math.min(R,9),!N); nest.mesh.visible=R<11;
    up=R<=INNER?0:Math.max(0,RISE*R*(1-.09/(R*R))-.06)*Math.min(1,(R-INNER)*6); hen.position.y=up;
  }
  if (item.signs) { want=now=46; lay(); [['+',-.30,.96],['×',.34,1.02],['=',.02,1.12]].forEach(([m,x,z],i)=>{ const g=group(root,x,.17,z), e=new THREE.Mesh(new THREE.SphereGeometry(.082,22,16).scale(1,1.26,1),W.paint({ key:'merk',options:{ vertexColors:false,color:'#fbeedb',roughness:.5 } })); e.castShadow=e.receiveShadow=true; g.add(e); g.rotation.set(-.30,x*.3,[.5,-.4,.15][i],'YXZ'); sign(g,'#b98a5a',m,0,.0,.080,.078,.012); }); }
  const see=lens(scene,item,{ near:.3,far:9000,room:.95 }); let first=true, peek=0, lit='', land=1, s=.8;
  return { width:8,height:6,dir:[0,.3,1],look:[0,.6,0],
    set(n) { if (!item.signs) want=n; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      // Kleine aantallen lopen gewoon op, heel grote in gelijke verhoudingen.
      if (first||!dt) now=want; else { const a=Math.log1p(now), b=Math.log1p(want), k=glide(dt,5); now=want<FULL&&now<FULL?now+(want-now)*k:Math.expm1(a+(b-a)*k); if (Math.abs(want-now)<Math.max(.04,want*.002)) now=want; }
      const id=now.toFixed(now<FULL?2:0); if (id!==seen) { seen=id; lay(); }
      u.uTime.value=t; const go=(v,to,q)=>first?to:v+(to-v)*glide(dt,q), burst=up>EAVE-3.4; barn.visible=!burst; land=go(land,burst?0:1,4); u.uDrop.value=burst?up:0; s=go(s,R,6);
      // Rustig ademen en rondkijken; bij één ei buigt ze zich er trots overheen.
      peek=go(peek,want>0&&want<4?1:0,4); hen.scale.set(1+.010*Math.sin(t*1.9),1+.013*Math.sin(t*1.9),1+.006*Math.sin(t*1.9)); const look=.32*Math.sin(t*.45)+.12*Math.sign(Math.sin(t*.9))*Math.min(1,Math.abs(Math.sin(t*.9))*6); head.rotation.set(mix(.04*Math.sin(t*.7),.62+.05*Math.sin(t*1.1),peek),mix(.34+look*.7,.52,peek),.05*Math.sin(t*.53),'YXZ');
      const big=smooth(2.2,6,s), slim=smooth(.75,.4,see.wide), w=mix(mix(Math.max(1.02,s*1.02),Math.max(.66,s*.62),slim),2.9,big), low=mix(0,up-1.15,big); see.near=.3; see.turn=mix(.10,.0,big)+.012*Math.sin(t*.13); see.tilt=mix(.17,.15,big)+.05*smooth(1,2.4,s)*(1-big); see.used=0;
      see.put(-w,mix(.05,low,big),0); see.put(w,mix(.05,low,big),0); see.put(0,up+1.66+.22*(1-big),0); see.put(0,mix(-.02,low,big),mix(Math.max(.95,s*.94),1.6,big)); if (big<1) see.put(0,up+1.66+(1-big)*.12,0);
      const Q=burst?9:mix(9,13,smooth(1.5,8,s)), key=[id,burst,Math.floor(t*4)*(dt?1:0)].join(); if (key!==lit) { lit=key; Object.assign(sun.shadow.camera,{ left:-Q,right:Q,top:Q,bottom:-Q,near:1,far:60 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.position.set(0,burst?up:Math.min(up,5),0); sun.position.copy(sun.target.position).addScaledVector(SUN,32); sun.shadow.needsUpdate=true; }
      first=false;
    } };
}
recordHen.pieces=[bird,spots];
