/* Een reusachtig vliegtuig, kaal in de grondverf, aan het eind van de middag. Ervoor staat de verf: voor elke kilo van de gok één blik van een kilo.
   Op de top zit een kat. Bij een krankzinnige gok tilt de berg blikken het hele toestel op. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { shine } from '../craft.js';
import { V, rnd } from '../worlds.js';
import { slow } from '../slow.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { smooth } from './diorama.js';
import { glide } from './flow.js';
import { lens } from './optics.js';
import { lean } from './leanparts.js';
import { openair, plain } from './openair.js';
import { jumbo } from './superjumbo.js';
import { tabby, catPieces } from './tabby.js';
import { PAINTS, STEP, TIER, TINS, stack } from './paintcans.js';

const mix=(a,b,k)=>a+(b-a)*k, SUN=V(.10,.46,.80).normalize(), UP=7, NOSE=36;
const SKY=`uniform float uFar; vec3 day(vec3 d){ float h=max(d.y,0.), s=max(0.,dot(normalize(d),normalize(vec3(-.5,.05,-.8)))); vec3 c=mix(hex(255.,206.,138.),hex(246.,170.,128.),smoothstep(0.,.16,h)); c=mix(c,hex(150.,160.,196.),smoothstep(.10,.38,h)); c=mix(c,hex(74.,116.,184.),smoothstep(.30,.85,h)); return c+vec3(.22,.12,.02)*s*s*(1.-smoothstep(0.,.5,h)); }
  float puff(vec2 q){ return texture2D(uGrit,q).r*.58+texture2D(uGrit,q*vec2(2.3,2.7)+.3).g*.28+texture2D(uGrit,q*5.3+.6).r*.14; }
  vec3 heaven(vec3 d){ vec3 c=day(d); float h=d.y, az=atan(d.x,-d.z); vec2 w=vec2(az*.34+uTime*.0008+.35,h*1.7); float n=puff(w), m=puff(w+vec2(.012,-.03)), a=smoothstep(.50,.61,n)*smoothstep(.04,.16,h); c=mix(c,mix(hex(206.,136.,140.),hex(255.,226.,184.),clamp((n-m)*6.+.55,0.,1.)),a*.92);
    float A=.016+.050*texture2D(uGrit,vec2(az*.15,.3)).r, B=.004+.018*texture2D(uGrit,vec2(az*.9+.4,.8)).g; c=mix(c,hex(214.,150.,134.),smoothstep(.0016,-.0016,h-A)*.85); return mix(c,hex(132.,112.,104.),smoothstep(.0014,-.0014,h-B)*.9); }
  vec3 haze(vec3 c,vec3 p){ vec3 d=p-cameraPosition; float t=length(d); return mix(c,day(d/t),1.-exp(-t*t/(uFar*uFar))); }`;
// Beton in platen met gele lijnen, en de zachte schaduw onder het toestel.
const APRON=`vec2 p=vW.xz; float w=length(fwidth(p)), near=smoothstep(.09,.01,w), far=smoothstep(40.,8.,w); vec4 a=texture2D(uGrit,p*.021), b=texture2D(uGrit,p*.19), e=texture2D(uGrit,p*1.7), f=texture2D(uGrit,p*6.1);
  vec3 c=mix(hex(168.,150.,134.),hex(206.,188.,166.),a.r*.5+b.g*.5); c*=.90+.20*mix(.5,e.r,near)+.16*(mix(.5,f.a,near)-.5); float crack=texture2D(uGrit,p*.33).b; c*=1.-.34*smoothstep(.035,.012,crack)*near*smoothstep(.5,.6,a.g);
  vec2 s=abs(fract((p+vec2(1.9,1.5))/6.)-.5)*6.; float g=max(s.x,s.y); c*=1.-.42*smoothstep(2.965-w,2.985,g)*smoothstep(.9,.05,w);
  float line=abs(p.x+3.1+.0008*p.y*p.y); c=mix(c,hex(246.,186.,40.)*(.75+.4*b.r),smoothstep(.16+w,.16-w*.5,line)*smoothstep(.20,.32,e.g+near*0.)*.92);
  vec2 q=mat2(uTurn.x,uTurn.y,-uTurn.y,uTurn.x)*(p-uSpot.xz); float body=length(vec2(max(abs(q.y)-27.,0.),q.x*1.15)), wing=max(abs(q.x)-35.,0.)+abs(q.y+.55*abs(q.x)-4.)*.8, pods=min(length(vec2(abs(q.x)-14.9,(q.y-6.)*.5)),length(vec2(abs(q.x)-25.7,(q.y+2.)*.5)));
  float dim=max(max(smoothstep(8.,1.,body),.75*smoothstep(8.,1.,wing)),.8*smoothstep(4.,.5,pods)); c*=1.-.62*dim*uSpot.y;
  vec3 grass=mix(hex(150.,146.,76.),hex(204.,178.,104.),a.g*.6+b.r*.4); c=mix(c,grass,smoothstep(230.,240.,length(p*vec2(1.,.8)))); diffuseColor.rgb=c;`;
// Grondverf met klinknagels en naden, en spetters en druipers in alle kleuren.
const HULL=`vec3 c=diffuseColor.rgb; bool glass=vGloss>.7&&c.b>c.r*1.8; if (!glass&&c.b>c.r*1.8) c=vec3(.80,.78,.70); if (!glass&&c.r>.25) { c*=vec3(1.,.985,.93); c*=.90+.18*texture2D(uGrit,vL.xy*.06+vL.z*.03).r; }
  if (!glass) { vec2 s=vec2(vL.x/3.6,abs(vL.z)<3.9?atan(vL.z,-vL.y)*2.:vL.z/2.6), f=.5-abs(fract(s)-.5), w=fwidth(s); c*=1.-.16*max((1.-smoothstep(.003,.004+w.x,f.x))*smoothstep(.2,.02,w.x),(1.-smoothstep(.005,.006+w.y,f.y))*smoothstep(.2,.02,w.y));
    vec3 p=vL/3.3, wob=vec3(texture2D(uGrit,vL.xy*.11).r,texture2D(uGrit,vL.zy*.11+.3).g,0.)-.5; float fat=0.; for (int i=0; i<8; i++) { vec3 o=vec3(float(i&1),float((i>>1)&1),float((i>>2)&1)), id=floor(p-.5)+o; float h=fract(sin(dot(id,vec3(12.99,78.23,37.72)))*43758.5), g=fract(h*57.31), k=fract(h*213.7);
      vec3 q=p-id-.5-.30*(vec3(g,k,fract(h*91.7))-.5); float r=(.20+.30*k)*smoothstep(g,g+.05,uWet); if (r<.01) continue; float run=pow(texture2D(uGrit,vec2((vL.x+vL.z)*.17+h,.37)).a,1.5); if (q.y<0.) q.y*=mix(1.,.26,smoothstep(.35,.62,run)); float d=length(q+wob*.34)-r, e=fwidth(d)+.004; c=mix(c,tone(fract(h*917.3)*8.),smoothstep(e,-e,d)); } }
  diffuseColor.rgb=c;`;

const rest=slow(function*() { // landingsgestel, in de maten van het toestel zelf
  const g=lean({ round:.1 })((g,{ box,mesh })=>{ const wheel=(x,y,z,r,w)=>{ for (const [q,a,c] of [[w,r,'#26262b'],[w+.04,r*.56,'#e8e4da']]) { const m=mesh(g,new THREE.CylinderGeometry(a,a,q,24),c,x,y,z); m.rotation.x=Math.PI/2; } };
    box(g,'#d8d5cc',6.4,-UP+1.9,0,.30,3.0,.30); box(g,'#d8d5cc',5.6,-UP+2.6,0,1.9,.16,.16); for (const s of [-1,1]) { wheel(6.4,-UP+.62,s*.48,.62,.42); box(g,'#efece2',6.9,-UP+2.8,s*.72,2.6,1.1,.06); }
    for (const s of [-1,1]) for (const [x,z,n] of [[33.2,6.1,2],[36.6,2.5,3]]) { box(g,'#d8d5cc',x,-UP+2.2,s*z,.5,3.4,.5); box(g,'#a9a69d',x,-UP+.72,s*z,1.7*n-.6,.26,.3); for (let i=0; i<n; i++) for (const e of [-1,1]) wheel(x+(i-(n-1)/2)*1.6,-UP+.70,s*z+e*.72,.70,.5); } }); yield; return g;
});
const airport=slow(function*() { // loodsen en een toren, ver weg
  const g=lean({ round:9 })((g,{ box,mesh })=>{ for (let i=0; i<4; i++) { const x=-210+i*62, m=mesh(g,new THREE.CylinderGeometry(27,27,70,28,1,false,-Math.PI/2,Math.PI),['#b9806c','#c99272','#a9788a','#c08a6a'][i],x,9,-250); m.rotation.x=Math.PI/2; m.rotation.y=0; m.scale.set(1,1,.62); m.rotation.set(-Math.PI/2,0,0); box(g,'#e0b893',x,4.5,-216,54,9,1); box(g,'#6b5260',x,7,-215.2,40,14,.6); for (let k=1; k<5; k++) box(g,'#856878',x-20+k*8,7,-214.8,.5,14,.3); }
    box(g,'#e6cba8',92,17,-260,7,34,7); mesh(g,new THREE.CylinderGeometry(8.5,6,6,10),'#5f6f8c',92,37,-260); box(g,'#f0dcc0',92,41,-260,18,1.4,18); box(g,'#d6a98a',150,6,-262,90,12,24); box(g,'#7d6576',150,6.5,-249.6,84,4,.5); }); yield; return g;
});
const splat=slow(function*() { // plas met een bolle rand
  const pos=[], idx=[], N=46, R=[[.0,.09],[.72,.09],[.90,.065],[.97,.03],[1,0]], edge=a=>.72+.15*Math.sin(a*3+.6)+.11*Math.sin(a*5+2)+.06*Math.sin(a*8+1); R.forEach(([r,y],i)=>{ for (let j=0; j<N; j++) { const a=j/N*tau, e=edge(a); pos.push(Math.sin(a)*e*r,y,Math.cos(a)*e*r); if (i<R.length-1) { const p=i*N+j, q=i*N+(j+1)%N; idx.push(p,p+N,q,q,p+N,q+N); } } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setIndex(idx); g.computeVertexNormals(); const list=[[g,'#ffffff',{ gloss:.9 }]]; for (const [a,d,r] of [[.4,1.02,.10],[1.9,1.06,.07],[2.3,1.18,.045],[4.1,1.0,.09],[5.2,1.14,.06]]) list.push([new THREE.SphereGeometry(r,10,5,0,tau,0,Math.PI/2).scale(1,.45,1).translate(Math.sin(a)*d,0,Math.cos(a)*d),'#ffffff',{ gloss:.9 }]); yield; return join(list);
});
const paw=slow(function*() { const disc=(x,z,r,s=1)=>[new THREE.CircleGeometry(r,10).rotateX(-Math.PI/2).scale(1,1,s).translate(x,0,z),'#ffffff',{ gloss:.5 }]; yield; return join([disc(0,0,.016,.85),disc(-.019,-.016,.0075,1.2),disc(-.007,-.024,.0078,1.2),disc(.007,-.024,.0078,1.2),disc(.019,-.016,.0075,1.2)]); });
const gull=slow(function*() { const v=[], t=(...p)=>v.push(...p.flat()); for (const s of [-1,1]) { t([0,.02,.10],[s*.30,.05,.06],[0,.02,-.08]); t([s*.30,.05,.06],[s*.30,.04,-.08],[0,.02,-.08]); t([s*.30,.05,.06],[s*.72,.02,-.10],[s*.30,.04,-.08]); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(v,3)); g.computeVertexNormals(); yield; return join([[g,'#fff6ea'],[new THREE.SphereGeometry(1,8,6).scale(.055,.05,.20),'#fffaf0'],[new THREE.ConeGeometry(.02,.08,5).rotateX(Math.PI/2).translate(0,0,.22),'#f0a030']]); });

export function paintShop(root,kit) {
  const scene=root.parent, { group,mesh }=kit, own={ uWet:{ value:0 },uFar:{ value:900 },uSpot:{ value:V() },uTurn:{ value:new THREE.Vector2(1,0) } };
  const A=openair('verfplaats',SUN,SKY,own), { u,paint }=A; A.sky(root); mood(root,{ sky:1.75,skyColor:'#ffe6cf',groundColor:'#c08a6c',key:4.3,keyColor:'#ffd29a',rim:1.3,rimColor:'#ffc0a0' });
  const TONE=`vec3 tone(float i){ i=mod(floor(i),8.); ${PAINTS.map((q,i)=>{ const c=new THREE.Color(q); return `if (i<${i}.5) return vec3(${[c.r,c.g,c.b].map(v=>v.toFixed(3))});`; }).join(' ')} return vec3(1.); }`;
  const U='uniform vec3 uSpot; uniform vec2 uTurn;', land=new THREE.Mesh(plain(2600,3.4,56,64),paint({ key:'platform',head:U,options:{ vertexColors:false,roughness:.92 },color:APRON })); land.receiveShadow=true; land.frustumCulled=false; root.add(land);
  mesh(root,airport(),paint({ key:'loods' })).frustumCulled=false;
  const coat=paint({ key:'romp',mirror:.10,options:{ roughness:.5 },head:`uniform float uWet; ${TONE}`,color:HULL }), plane=group(root), body=group(plane); body.rotation.y=Math.PI/2; const J=jumbo(); plane.rotation.order='YXZ';
  const craft=[J.shell,J.lid,rest()].map(g=>{ const m=mesh(body,g,coat,-NOSE,0,0); m.receiveShadow=true; m.frustumCulled=false; return m; });
  const pile=stack(root,paint), O=new THREE.Object3D(), C=new THREE.Color();
  // Plassen op vaste plekken, naar buiten toe steeds groter; paarse pootafdrukken van de kat.
  const wet=paint({ key:'plas',mirror:.22,options:{ roughness:.35,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6 } }), POOLS=Array.from({ length:44 },(_,i)=>{ const r=.34*1.165**i, a=i*2.4+.9; return { r,x:Math.sin(a)*r+.15*r,z:Math.cos(a)*r+.15*r,s:r*(.16+.12*rnd(i+4)) }; }), pools=new THREE.InstancedMesh(splat(),wet,POOLS.length); POOLS.forEach((p,i)=>pools.setColorAt(i,C.set(PAINTS[(i*3+5)%8]))); pools.frustumCulled=false; pools.receiveShadow=true; root.add(pools);
  const steps=new THREE.InstancedMesh(paw(),paint({ key:'poot',mirror:.1,options:{ roughness:.6,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4 } }),15); for (let i=0; i<15; i++) { const k=i/14, x=1.5*(1-k)**1.1+.15*k+.10*Math.sin(k*7), z=.95*(1-k)-.25*Math.sin(k*3.1)+.05, a=Math.atan2(-1.5,-.95)+.35*Math.cos(k*7); O.position.set(x+(i%2?.022:-.022)*Math.cos(a),.0015,z+(i%2?-.022:.022)*Math.sin(a)); O.rotation.set(0,a+Math.PI,0); O.scale.setScalar(.95); O.updateMatrix(); steps.setMatrixAt(i,O.matrix); steps.setColorAt(i,C.set(PAINTS[6])); } steps.frustumCulled=false; root.add(steps);
  const flock=new THREE.InstancedMesh(gull(),paint({ key:'meeuw',options:{ side:2 },vert:'transformed.y+=abs(position.x)*(.22*sin(uTime*7.+float(gl_InstanceID)*2.)+.1);' }),9); flock.frustumCulled=false; root.add(flock);
  const nest=group(root), cat=tabby(nest); nest.scale.setScalar(.165); nest.rotation.y=.62;

  const [,sun]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.radius=3; scene.add(sun.target);
  const view=lens(scene,null??{},{ near:.05,far:5000,room:.97 }), aim=scene.onBeforeRender; let wide=0, fov=0; scene.onBeforeRender=(r,s,c)=>{ fov||=c.fov; c.fov=mix(fov,66,wide); aim(r,s,c); };
  let n=0, l=-.5, first=true;
  return { width:4,height:3,dir:[.56,.1,.83],look:[0,1,0],halo:'#ffcf96',
    set(v) { n=v; },
    update(t,dt) {
      if (first) for (const q of scene.children) if (q.isSprite) q.visible=false;
      const want=n?Math.log(n):-.5; l+=(want-l)*(first?1:glide(dt,2.6)); if (Math.abs(want-l)<.002) l=want; first=false; u.uTime.value=t;
      const now=l===want?n:l<-.2?0:Math.min(Math.max(1,Math.round(Math.exp(l))),999999999), S=now?Math.cbrt(3*Math.exp(Math.max(0,l)))*STEP:0, peak=(pile.show(now,l===want?0:Math.min(1,Math.abs(want-l)*2)*(.25+S*.5)),now?S*TIER/STEP:0), mid=Math.max(0,S/2-STEP/2);
      // De berg duwt het toestel omhoog en neemt het mee naar de top.
      const slim=smooth(1,.62,view.wide||1), c=smooth(Math.log(13),Math.log(50),Math.log(S+.01)), k=smooth(.08,1,c); plane.rotation.set(-.20*Math.sin(Math.PI*c)+k*.025*Math.sin(t*.7),mix(.16,.5,k),k*.035*Math.sin(t*.9+1)); plane.position.set(mix(-10.5-3.5*slim,mid,k),mix(UP,peak+4.1,smooth(0,.55,c)),mix(-47.5,mid,k));
      for (const m of craft) m.castShadow=c>.02; own.uSpot.value.set(plane.position.x,1-smooth(0,.35,c),plane.position.z); own.uTurn.value.set(Math.cos(plane.rotation.y),Math.sin(plane.rotation.y)); own.uWet.value=now?.10+.60*Math.max(0,l)/20.8:0;
      POOLS.forEach((p,i)=>{ const q=now?smooth(.30,.55,(S+.10)/p.r):0; O.position.set(p.x,.0008*p.r,p.z); O.rotation.set(0,i*1.7,0); O.scale.set(p.s*q+1e-5,p.s*.5*q+1e-5,p.s*q+1e-5); O.updateMatrix(); pools.setMatrixAt(i,O.matrix); }); pools.instanceMatrix.needsUpdate=true;
      // De kat zit altijd op de top.
      const seat=pile.top&&now?(pile.top-1)/2*STEP:0; nest.position.set(seat,now?pile.top*TIER-.004:0,seat); nest.visible=S<9; cat.pose({ turn:.45*Math.sin(t*.5)*Math.sin(t*.23+.6)-.05,nod:.10+.10*Math.sin(t*.31),roll:.10*Math.sin(t*.27),shut:Math.sin(t*.9)>.985?1:.12,breath:Math.sin(t*2) });
      const far=smooth(1.2,4,S), back=S*.25+2; flock.visible=far>0; for (let i=0; i<9; i++) { const a=t*(.16+.05*rnd(i))+i*.9, r=(S*.45+3)*(.8+.7*rnd(i+5))+(c>0?20*c:0); O.position.set(mid-back+Math.sin(a)*r,peak*(.55+.65*rnd(i+9))+2+.06*S*Math.sin(t*.5+i),mid-back*1.5+Math.cos(a)*r); O.rotation.set(0,a+Math.PI/2,-.25); O.scale.setScalar(far*Math.min(7,1+S*.10)); O.updateMatrix(); flock.setMatrixAt(i,O.matrix); } flock.instanceMatrix.needsUpdate=true;
      // Kader: de berg met wat lucht, en straks het toestel bovenop.
      const F=Math.pow(.95**6+(2.6*S**.55)**6+(1.22*S)**6,1/6), span=Math.max(1.3,F*1.25+45*c), H=sun.shadow.camera; sun.target.position.set(mid,F*.35,mid); sun.position.copy(sun.target.position).addScaledVector(SUN,span*2.2); Object.assign(H,{ left:-span,right:span,top:span,bottom:-span,near:span*.2,far:span*5 }); H.updateProjectionMatrix(); sun.shadow.bias=-.0007; sun.shadow.normalBias=span*.0022;
      u.uFar.value=Math.max(900,S*24); wide=1-smooth(Math.log(1.2),Math.log(14),Math.log(S+.01)); view.turn=.60; view.tilt=mix(-.02-.03*slim,-.10-.09*slim,wide); view.near=Math.max(.04,S*.05); view.used=0; const R=[Math.cos(.6),-Math.sin(.6)]; for (const s of [-1,1]) { const q=s*mix(.56,.50,slim*wide)*F; view.put(mid+R[0]*q,0,mid+R[1]*q); view.put(mid+R[0]*q,F*.98,mid+R[1]*q); } view.put(S,-.05*F,S);
      if (c>0) { view.put(mid,peak+mix(0,19,c),mid); for (const s of [-1,1]) view.put(mid+R[0]*s*21*c,peak+4*c,mid+R[1]*s*21*c); }
    } };
}
paintShop.pieces=[...catPieces,jumbo,rest,airport,splat,paw,gull,...TINS];
