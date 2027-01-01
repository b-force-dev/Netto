/* De kleine helikopter op Mars, bij een blauwe zonsondergang, op een platte rots naast de sporen van een karretje.
   De gok is zijn gewicht. Een veertje: de ijle wind neemt hem mee. Elke stap zwaarder hangt hij lager, met bollere rotorbladen en meer stof.
   Veel te zwaar: hij staat op de rots, de poten zakken door en de rots breekt.
   Belachelijk zwaar: de planeet krijgt een deuk. */
import * as THREE from 'three';
import { join } from '../clay.js';
import { matte } from '../studio.js';
import { glowTexture } from '../models.js';
import { V, clamp, rnd } from '../worlds.js';
import { tau } from './kit.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { mood } from './growth.js';
import { noise } from './anatomy.js';
import { hull, leg, blade, LEG } from './marscopter.js';

const LOOK=[0,1.32,0], DIR=[.42,.15,1], SUN=V(-.40,.085,-1).normalize(), RAY=V(-.62,.36,-.8).normalize(), LEAN=.86, SLAB=2.35;
const mix=(a,b,k)=>a+(b-a)*k, C=new THREE.Color(), D=new THREE.Color();

/* ---------- lucht ----------
   Op Mars is de schemering bruin en juist rond de zon blauw. De verte lost op in dezelfde som. */
const AIR=`uniform vec3 uSun; vec3 hex(float r,float g,float b){ return pow(vec3(r,g,b)/255.,vec3(2.2)); }
  vec3 air(vec3 d){ float h=max(d.y,0.), s=max(dot(d,uSun),0.), s2=s*s, s8=s2*s2*s2*s2, s32=s8*s8*s8*s8;
    vec3 c=mix(hex(158.,116.,94.),hex(116.,82.,74.),smoothstep(0.,.22,h)); c=mix(c,hex(58.,44.,54.),smoothstep(.14,.62,h));
    c=mix(c,hex(104.,142.,176.),s8*.72); c=mix(c,hex(158.,200.,230.),s32*.8); return c+hex(190.,224.,246.)*pow(s,260.)*.45; }`;
/* De deuk: alles op de grond zakt mee. uWell = diepte, uWide = straal, uRing = opgestuwde ringen en de bolling van de planeet. */
const WELL=`uniform float uWell, uWide, uCrack, uRing; float dip(vec2 p){ float q=1.+dot(p,p)/(uWide*uWide), r=length(p); return -uWell/(q*sqrt(q))-uCrack*(.85*smoothstep(3.1,1.2,r)-.10*smoothstep(2.6,3.3,r)*smoothstep(4.6,3.4,r))+uRing*(.75*sin((r-uWide)*.62)*smoothstep(uWide*.55,uWide*1.3,r)*exp(-r*.022)-r*r*.0024); }`;
function local(m,u,key,{ color='',head='',vertex='',solid=false }={}) {
  const before=m.onBeforeCompile;
  m.onBeforeCompile=(s,r)=>{ before?.call(m,s,r); Object.assign(s.uniforms,u);
    s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vW; ${WELL}`)
      .replace('#include <beginnormal_vertex>',solid?'#include <beginnormal_vertex>':`#include <beginnormal_vertex>
        { vec2 p=position.xz; const vec2 e=vec2(.06,0.); vec2 g=vec2(dip(p+e)-dip(p-e),dip(p+e.yx)-dip(p-e.yx))/.12; objectNormal=normalize(objectNormal/max(objectNormal.y,.05)+vec3(-g.x,0.,-g.y)); }`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>\n${vertex}`)
      .replace('#include <project_vertex>',`vec4 mvPosition=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          mvPosition=instanceMatrix*mvPosition; mvPosition.y+=dip(instanceMatrix[3].xz);
        #else
          ${solid?'':'mvPosition.y+=dip(transformed.xz);'}
        #endif
        vW=(modelMatrix*mvPosition).xyz; mvPosition=viewMatrix*vec4(vW,1.); gl_Position=projectionMatrix*mvPosition;`)
      .replace('#include <worldpos_vertex>','vec4 worldPosition=vec4(vW,1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vW; ${AIR} uniform float uFar; ${head}`).replace('#include <color_fragment>',`#include <color_fragment>\n${color}`)
      .replace('#include <opaque_fragment>',`#include <opaque_fragment>\n{ vec3 v=vW-cameraPosition; float l=length(v); gl_FragColor.rgb=mix(gl_FragColor.rgb,air(normalize(vec3(v.x,max(v.y,.0)+.004*l,v.z))),(1.-exp(-pow(l*uFar,1.5)))*.97); }`); };
  m.customProgramCacheKey=()=>'mars'+key; return m;
}

/* ---------- grond ---------- */
const sheet=(n,draw)=>{ const c=document.createElement('canvas'); c.width=c.height=n; draw(c.getContext('2d'),n); const t=new THREE.CanvasTexture(c); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.anisotropy=8; return t; };
// Zand met korrels en steentjes, elk met een lichte kant en een schaduwkant. Grijs om 128.
const gravel=()=>sheet(512,(x,n)=>{ x.fillStyle='#808080'; x.fillRect(0,0,n,n);
  const at=(a,b,r,f)=>{ for (const p of [0,n,-n]) for (const q of [0,n,-n]) if (a+p>-r&&a+p<n+r&&b+q>-r&&b+q<n+r) f(a+p,b+q); };
  for (let i=0;i<240;i++) { const r=20+50*rnd(i*3), v=rnd(i*7)>.5?255:0; at(rnd(i)*n,rnd(i+300)*n,r,(a,b)=>{ const g=x.createRadialGradient(a,b,0,a,b,r); g.addColorStop(0,`rgba(${v},${v},${v},.10)`); g.addColorStop(1,`rgba(${v},${v},${v},0)`); x.fillStyle=g; x.fillRect(a-r,b-r,2*r,2*r); }); }
  for (let i=0;i<7000;i++) { const v=70+120*rnd(i*3); x.fillStyle=`rgba(${v},${v},${v},.5)`; x.fillRect(rnd(i)*n,rnd(i+8000)*n,1.7,1.7); }
  for (let i=0;i<520;i++) { const r=1.4+5*rnd(i*5)**4; at(rnd(i+50)*n,rnd(i+950)*n,r*3,(a,b)=>{ x.fillStyle='rgba(20,14,14,.42)'; x.beginPath(); x.ellipse(a+r*.5,b+r*.9,r*1.1,r*1.1,0,0,tau); x.fill(); x.fillStyle=`rgba(${150+60*rnd(i)},${150+60*rnd(i)},${150+60*rnd(i)},.95)`; x.beginPath(); x.ellipse(a,b,r,r*.8,rnd(i)*3,0,tau); x.fill(); x.fillStyle='rgba(255,255,255,.4)'; x.beginPath(); x.ellipse(a-r*.3,b-r*.3,r*.5,r*.35,0,0,tau); x.fill(); }); } });
// Afdruk van een wiel: schuine ribben tussen twee opstaande randjes.
const tread=()=>sheet(256,(x,n)=>{ x.clearRect(0,0,n,n); x.fillStyle='rgba(58,26,20,.42)'; x.fillRect(0,n*.14,n,n*.72); for (let i=0;i<8;i++) { x.save(); x.translate((i+.5)*n/8,n/2); x.transform(1,0,.28,1,0,0); x.fillStyle='rgba(34,14,14,.62)'; x.fillRect(-4,-n*.33,9,n*.66); x.fillStyle='rgba(255,206,170,.12)'; x.fillRect(5,-n*.33,5,n*.66); x.restore(); } for (const y of [.1,.86]) { x.fillStyle='rgba(255,210,176,.13)'; x.fillRect(0,n*y,n,n*.045); x.fillStyle='rgba(40,18,16,.4)'; x.fillRect(0,n*(y+.045),n,n*.02); } });
function high(x,z) {
  const r=Math.hypot(x,z), wide=smooth(3,9,r), back=smooth(26,95,r);
  return -.03+wide*(.55*(noise(x*.17+3,1,z*.17)-.5)+.12*(noise(x*.7,4,z*.7)-.5)+.045*Math.sin(z*3.1+x*.9+4*noise(x*.3,2,z*.3))*smooth(.45,.7,noise(x*.13+8,3,z*.13)))*(1-back*.4)+back*(15*noise(x*.016+2,7,z*.016+5)**1.6+2.2*noise(x*.07,9,z*.07)-2.6);
}
function plain() {
  const R=96, S=140, pos=[], col=[], uv=[], idx=[], T=['#9c5238','#c47a50','#7e4030','#d79a6e'].map(k=>new THREE.Color(k));
  for (let i=0;i<=R;i++) for (let j=0;j<S;j++) { const r=230*(i/R)**2.7+i*.035, a=j/S*tau, x=Math.sin(a)*r, z=Math.cos(a)*r, k=.55*noise(x*.4,2,z*.4)+.45*noise(x*1.5,6,z*1.5); pos.push(x,high(x,z),z); uv.push(x,z);
    C.copy(T[0]).lerp(T[1],smooth(.25,.75,k)).lerp(T[2],.6*smooth(.55,.78,noise(x*.12+5,8,z*.12))).lerp(T[3],.35*smooth(.55,.8,noise(x*.9,3,z*.3))); col.push(C.r,C.g,C.b); if (i<R) { const p=i*S+j, q=i*S+(j+1)%S; idx.push(p,p+S,q,q,p+S,q+S); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(col,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const boulder=k=>{ const g=new THREE.IcosahedronGeometry(1,2), p=g.attributes.position, v=V(); for (let i=0;i<p.count;i++) { v.fromBufferAttribute(p,i); const n=.66+.62*noise(v.x*1.2+k*9,v.y*1.2,v.z*1.2)+.16*noise(v.x*3+k,v.y*3,v.z*3); v.multiplyScalar(n); v.y=Math.max(-.35,v.y*.72); p.setXYZ(i,v.x,v.y,v.z); } g.computeVertexNormals(); const N=g.attributes.normal, sum={}, key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(q=>Math.round(q*500)).join(); for (let i=0;i<p.count;i++) (sum[key(i)]??=V()).add(v.fromBufferAttribute(N,i)); for (let i=0;i<p.count;i++) { const m=sum[key(i)].clone().normalize().multiplyScalar(1.5).add(v.fromBufferAttribute(N,i)).normalize(); N.setXYZ(i,m.x,m.y,m.z); } return join([[g,'#ffffff']]); };
function tracks() {
  const line=new THREE.CatmullRomCurve3([[26,78],[15,30],[8.5,9],[6.0,3.6],[4.5,-1.5],[2.4,-6.2],[-2.6,-11],[-7,-18],[-8.6,-30],[-14,-52],[-30,-88]].map(([x,z])=>V(x,0,z))), P=line.getSpacedPoints(560), pos=[], uv=[], idx=[]; let base=0, run=0;
  for (const side of [-1,1]) { run=0; P.forEach((p,i)=>{ const q=P[Math.min(560,i+1)], o=P[Math.max(0,i-1)], l=Math.hypot(q.x-o.x,q.z-o.z), nx=-(q.z-o.z)/l, nz=(q.x-o.x)/l; if (i) run+=p.distanceTo(P[i-1]); for (const s of [-.24,.24]) { const x=p.x+nx*(side*1.05+s), z=p.z+nz*(side*1.05+s); pos.push(x,high(x,z)+.02+.0006*Math.hypot(x,z),z); uv.push(run/1.1,s>0?1:0); } if (i<560) { const a=base+i*2; idx.push(a,a+2,a+1,a+1,a+2,a+3); } }); base+=1122; }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(idx); g.computeVertexNormals(); if (g.attributes.normal.getY(4)<0) { for (let i=0;i<idx.length;i+=3) [idx[i],idx[i+1]]=[idx[i+1],idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } return g;
}
/* De platte rots: stukken die nu nog tegen elkaar liggen. aMid = midden van het stuk; de shader kantelt ze naar binnen als hij breekt. */
function slab() {
  const N=17, S=[], pos=[], nor=[], col=[], mid=[], seed=[]; for (let i=0;i<N;i++) { const a=i*2.4+.4, r=SLAB*.86*Math.sqrt((i+.35)/N); S.push([Math.sin(a)*r+.2*(rnd(i)-.5),Math.cos(a)*r+.2*(rnd(i+9)-.5)]); }
  const rim=Array.from({ length:34 },(_,i)=>{ const a=-(i+.5*rnd(i*3))/34*tau, r=SLAB*(.78+.42*noise(Math.sin(a)*1.5+4,2,Math.cos(a)*1.5)+.07*rnd(i*7)); return [Math.sin(a)*r*1.04,Math.cos(a)*r*.86]; });
  S.forEach(([sx,sz],i)=>{
    let poly=rim; S.forEach(([tx,tz],j)=>{ if (i===j) return; const nx=tx-sx, nz=tz-sz, c=(tx*tx+tz*tz-sx*sx-sz*sz)/2, out=[]; poly.forEach((p,k)=>{ const q=poly[(k+1)%poly.length], a=p[0]*nx+p[1]*nz-c, b=q[0]*nx+q[1]*nz-c; if (a<=0) out.push(p); if (a*b<0) { const t=a/(a-b); out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]); } }); poly=out; });
    const m=poly.reduce((s,p)=>[s[0]+p[0]/poly.length,s[1]+p[1]/poly.length],[0,0]), tone=.92+.16*rnd(i*3), inner=poly.map(p=>[m[0]+(p[0]-m[0])*.965,m[1]+(p[1]-m[1])*.965]), top=.035;
    const tri=(a,b,c,shade)=>{ const u=V(...b).sub(V(...a)), w=V(...c).sub(V(...a)), n=u.cross(w).normalize(); for (const p of [a,b,c]) { pos.push(...p); nor.push(n.x,n.y,n.z); const v=tone*shade*(.84+.32*noise(p[0]*2.3,p[1]*2,p[2]*2.3)); C.set('#b27552').lerp(D.set('#8d5a48'),noise(p[0]*.9+3,1,p[2]*.9)).multiplyScalar(v); col.push(C.r,C.g,C.b); mid.push(m[0],0,m[1]); seed.push(rnd(i*7)); } };
    poly.forEach((p,k)=>{ const q=poly[(k+1)%poly.length], a=inner[k], b=inner[(k+1)%poly.length]; tri([m[0],top,m[1]],[a[0],top,a[1]],[b[0],top,b[1]],1); tri([a[0],top,a[1]],[p[0],top-.035,p[1]],[q[0],top-.035,q[1]],.9); tri([a[0],top,a[1]],[q[0],top-.035,q[1]],[b[0],top,b[1]],.9); tri([p[0],top-.035,p[1]],[p[0],-.42,p[1]],[q[0],-.42,q[1]],.42); tri([p[0],top-.035,p[1]],[q[0],-.42,q[1]],[q[0],top-.035,q[1]],.42); });
  });
  const g=new THREE.BufferGeometry(); for (const [k,l,n] of [['position',pos,3],['normal',nor,3],['color',col,3],['aMid',mid,3],['aSeed',seed,1]]) g.setAttribute(k,new THREE.Float32BufferAttribute(l,n)); if (nor[1]<0) { for (let i=0;i<pos.length;i+=9) for (const l of [pos,nor,col,mid]) for (let k=0;k<3;k++) [l[i+3+k],l[i+6+k]]=[l[i+6+k],l[i+3+k]]; for (const [k,l] of [['position',pos],['normal',nor.map(v=>-v)],['color',col],['aMid',mid]]) g.setAttribute(k,new THREE.Float32BufferAttribute(l,3)); }
  return g;
}

let shapes;
export function blueSunset(root,kit) {
  const scene=root.parent; mood(root,{ sky:1.45,skyColor:'#c9a896',groundColor:'#8a4a34',key:4.2,keyColor:'#cfe4ff',rim:1.15,rimColor:'#ffc9a4' });
  const [,sun,fill]=scene.children.filter(o=>o.isLight); fill.position.set(5,3.5,7); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.02; sun.shadow.radius=3; Object.assign(sun.shadow.camera,{ left:-4.2,right:4.2,top:4.2,bottom:-4.2,near:1,far:40 }); scene.add(sun.target);
  shapes??={ hull:hull(),leg:leg(),blade:blade(),plain:plain(),rocks:[boulder(1),boulder(2),boulder(3)],tracks:tracks(),slab:slab(),gravel:gravel(),tread:tread() };
  const S=shapes, { group,mesh }=kit, world=group(root), u={ uSun:{ value:SUN },uWell:{ value:0 },uWide:{ value:7 },uCrack:{ value:0 },uGrain:{ value:S.gravel },uRing:{ value:0 },uFar:{ value:.0105 } };
  const dome=mesh(world,new THREE.SphereGeometry(1,24,16),new THREE.ShaderMaterial({ side:THREE.BackSide,depthTest:false,depthWrite:false,uniforms:u,vertexShader:'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader:`varying vec3 d; ${AIR} float h2(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec3 v=normalize(d), c=air(v); float s=dot(v,uSun); c+=hex(236.,246.,255.)*(smoothstep(.99955,.99972,s)*1.1+pow(max(s,0.),1400.)*.6);
        float w=sin(v.x*7.+sin(v.y*46.)*.7)*sin(v.y*58.+v.x*3.); c=mix(c,hex(150.,176.,200.),smoothstep(.3,1.,w)*smoothstep(.03,.09,v.y)*smoothstep(.4,.14,v.y)*.16);
        vec2 g=v.xz/(1.+v.y)*46., id=floor(g); vec2 p=fract(g)-.5-(vec2(h2(id),h2(id+9.))-.5)*.7; c+=vec3(.8,.85,1.)*smoothstep(.05,0.,length(p))*step(.86,h2(id+31.))*smoothstep(.2,.6,v.y)*.7;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(h2(gl_FragCoord.xy*.013)-.5)/255.; }` })); dome.frustumCulled=false; dome.renderOrder=-10;
  dome.material.onBeforeCompile=(_,r)=>{ if (r?.shadowMap) { r.shadowMap.enabled=true; r.shadowMap.type=THREE.PCFSoftShadowMap; } }; // de lucht komt als eerste langs, dus daarna doet elk materiaal mee
  // Zand: hetzelfde plaatje in twee maten.
  const soil=local(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:1 }),u,'grond',{ head:'uniform sampler2D uGrain; ',color:`{ float l=length(vW-cameraPosition), a=texture2D(uGrain,vW.xz*.21).r, b=texture2D(uGrain,vW.zx*.031+.4).r; diffuseColor.rgb*=1.+(a-.5)*1.5*smoothstep(70.,5.,l)+(b-.5)*.9; }` });
  const land=mesh(world,S.plain,soil), path=mesh(world,S.tracks,local(new THREE.MeshStandardMaterial({ map:S.tread,transparent:true,depthWrite:false,roughness:1,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4 }),u,'spoor')); land.receiveShadow=path.receiveShadow=true; land.frustumCulled=path.frustumCulled=false; path.renderOrder=1;
  const tilt=`
      { float far=length(aMid.xz), k=uCrack*(1.05-.55*far/${SLAB.toFixed(2)}); vec3 ax=normalize(vec3(aMid.z,0.,-aMid.x)+vec3(aSeed-.5,0.,.5-aSeed)*.6); float an=-k*(.16+.42*aSeed), c=cos(an), s=sin(an); vec3 q=transformed-aMid; q=q*c+cross(ax,q)*s+ax*dot(ax,q)*(1.-c); transformed=aMid*(1.+.07*uCrack)+q; transformed.y+=k*(.16-.22*aSeed)+dip(aMid.xz); }`, depth=(key,vertex='')=>local(new THREE.MeshDepthMaterial({ depthPacking:THREE.RGBADepthPacking }),u,key,{ solid:true,vertex }), shards=m=>{ const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old(s,r); s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 aMid; attribute float aSeed;'); }; return m; };
  const flag=mesh(world,S.slab,local(new THREE.MeshStandardMaterial({ vertexColors:true,roughness:.92,flatShading:false }),u,'rots',{ solid:true,head:'uniform sampler2D uGrain;',color:'diffuseColor.rgb*=1.+(texture2D(uGrain,vW.xz*.33).r-.5)*.9;',vertex:tilt }));
  shards(flag.material); flag.customDepthMaterial=shards(depth('rotsdiepte',tilt)); flag.receiveShadow=flag.castShadow=true; flag.frustumCulled=false;
  const list=[]; for (let i=0;i<900&&list.length<130;i++) { const a=rnd(i)*tau, r=3.1+34*rnd(i*3+1)**1.7, x=Math.sin(a)*r, z=Math.cos(a)*r, s=.06+.42*rnd(i*5)**4*(r>8?1.7:1); if (r<SLAB+.6+s||z>3.4) continue; if ([[8.5,9],[7,6],[6,3.6],[5.2,1],[4.5,-1.5],[3.6,-4],[2.4,-6.2],[0,-8.8],[-2.6,-11],[-5,-14.5],[-7,-18],[-8,-24]].some(([p,q])=>Math.hypot(p-x,q-z)<1.9+s)) continue; list.push([x,z,s,i]); }
  const o=new THREE.Object3D(), deep=depth('steendiepte'), rocky=local(matte({ roughness:.95 }),u,'steen',{ solid:true,head:'uniform sampler2D uGrain;',color:'diffuseColor.rgb*=1.+(texture2D(uGrain,vW.xy*.4+vW.zz*.3).r-.5)*.7;' });
  S.rocks.forEach((g,k)=>{ const mine=list.filter((_,i)=>i%3===k), m=new THREE.InstancedMesh(g,rocky,mine.length); mine.forEach(([x,z,s,i],j)=>{ o.position.set(x,high(x,z)+s*.14,z); o.rotation.set((rnd(i*2)-.5)*.3,i*1.7,(rnd(i)-.5)*.3); o.scale.set(s,s*(.7+.5*rnd(i*9)),s*(.8+.5*rnd(i*4))); o.updateMatrix(); m.setMatrixAt(j,o.matrix); m.setColorAt(j,C.set(['#a05a40','#80463a','#b5714f','#6b3a34'][i%4])); }); m.customDepthMaterial=deep; m.frustumCulled=false; m.receiveShadow=true; m.castShadow=true; world.add(m); });
  const puff=glowTexture(), dust=Array.from({ length:24 },(_,i)=>{ const m=new THREE.Sprite(new THREE.SpriteMaterial({ map:puff,color:i%3?'#d99a72':'#b9b2b4',transparent:true,opacity:0,depthWrite:false })); m.renderOrder=3; world.add(m); return m; });

  // Zachte schaduw recht onder hem: hoe lager, hoe donkerder.
  const spot=mesh(world,new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:puff,color:'#1c0d10',transparent:true,opacity:0,depthWrite:false }),0,.06,0); spot.renderOrder=2;

  /* ---------- helikopter ---------- */
  const skin=matte({ roughness:.6 }), pose=group(world), ship=group(pose), body=mesh(ship,S.hull,skin), legs=[0,1,2,3].map(i=>{ const turn=group(ship,(i<2?1:-1)*.27,.2,(i%3?1:-1)*.27); turn.rotation.y=Math.atan2(i<2?1:-1,i%3?1:-1); return mesh(turn,S.leg,skin); });
  const droop={ value:0 }, carbon=new THREE.MeshStandardMaterial({ color:'#4a4656',roughness:.4,side:THREE.DoubleSide }); carbon.onBeforeCompile=s=>{ s.uniforms.droop=droop; s.vertexShader='uniform float droop;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y-=droop*.3*transformed.x*transformed.x;'); };
  const rotors=[.66,1.16].map((y,k)=>{ const g=group(ship,0,y,0); for (const a of [0,Math.PI]) { const b=mesh(g,S.blade,carbon); b.rotation.y=a; if (k) b.scale.z=-1; } return g; });
  ship.traverse(m=>{ if (m.isMesh) { m.castShadow=true; m.receiveShadow=true; } });
  const haze=new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{ k:{ value:1 } },vertexShader:'varying vec2 q; void main(){ q=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 q; uniform float k; void main(){ float r=length(q), a=.13*smoothstep(.2,.7,r)*(1.-smoothstep(1.98,2.04,r))+.18*smoothstep(1.9,1.99,r)*(1.-smoothstep(2.,2.05,r)); gl_FragColor=vec4(.78,.88,1.,a*k); }' }); for (const y of [.67,1.17]) mesh(ship,new THREE.CircleGeometry(2.1,56).rotateX(-Math.PI/2),haze,0,y,0).renderOrder=4+y;

  // De camera draait om hetzelfde punt; bij een deuk stijgt hij en kijkt in de put.
  const view={ y:LOOK[1],zoom:1,tallY:LOOK[1],tallZoom:1,rise:0,x:0,up:0 }, L=V(), F=V(), D0=V(...DIR).normalize(), L0=V(...LOOK);
  scene.onBeforeRender=(_,s,c)=>{ const d=c.position.distanceTo(L0); if (!(d>.5)) return; F.copy(D0); F.y+=view.rise; F.normalize(); const tall=smooth(1.25,.9,c.aspect); L.set(view.x,mix(view.y,view.tallY,tall),0); c.position.copy(L).addScaledVector(F,d*mix(view.zoom,view.tallZoom,tall)); // in een hoog beeld staat de camera stil en gaat alleen hij op en neer
    L.y+=view.up; c.lookAt(L); c.far=520; c.near=.1; c.updateProjectionMatrix(); c.updateMatrixWorld(true); };

  let n=0, now=3, first=true, spin=.6, last=0, idle=1, power=0; const kph={ yaw:-.45 };
  return { width:5.7,height:4.3,dir:DIR,look:LOOK,halo:'#000000',
    set(v) { n=v; },
    update(t,dt) {
      if (first) { const pool=scene.children.find(q=>q.isSprite); if (pool) pool.visible=false; }
      const k=first||!dt?1:glide(dt,3), goal=n?Math.log10(Math.max(1,n)):now; if (n&&idle>.98&&!first&&dt) now=goal; now+=(goal-now)*k; idle+=((n?0:1)-idle)*k; first=false; const l=now, on=1-idle;
      // De hoogte loopt gelijk op met de gok; ver voorbij het antwoord raakt hij pas de rots.
      const light=on*(1-smooth(.3,2.2,l)), dance=on*(1-smooth(1,4,l)), load=on*Math.min(1,l/4.4), up=on*(4.1*Math.max(0,1-Math.max(0,l-1.35)/3.05)+.25*Math.max(0,1-l/1.35)), flat=on*smooth(4.4,5.3,l), crack=on*smooth(4.75,6.2,l), well=on*smooth(6.1,9,l), air=smooth(.02,.35,up);
      u.uCrack.value=crack; u.uWell.value=9.5*well; u.uWide.value=5.5+5.5*well; u.uRing.value=well*well; u.uFar.value=.0105-.0062*well;
      const lean=mix(LEAN,1.42,Math.max(.72*flat,smooth(.05,1,crack))), hip=LEG*Math.cos(lean)-.2, sunk=crack*.86, base=-u.uWell.value+.045-sunk;
      // Een veertje: hij wiegt schuin op de wind, met zijn poten omhoog.
      const sway=t*.9, drift=light*(.55+.5*Math.sin(sway*.7)), bob=air*(.03+.16*dance)*(Math.sin(t*1.5)+.5*Math.sin(t*2.7))+light*.28*Math.sin(sway*1.3);
      pose.position.set(drift,base+hip+up+bob+light*.05,light*.4*Math.sin(sway*.5)+air*.05*Math.sin(t*.5)); ship.rotation.set(air*(.02+.17*dance)*Math.sin(t*.9+.8)+light*(.55+.35*Math.sin(sway)),kph.yaw+air*.06*Math.sin(t*.31)+light*.8*Math.sin(sway*.37),air*(.02+.2*dance)*Math.sin(t*.7+2.2)+light*(-.85+.4*Math.sin(sway*.8+1))+.12*smooth(.3,1,crack));
      for (const q of legs) q.rotation.x=-lean+.12*air-light*.25;
      const work=on*(1-light)*(1-smooth(.02,.4,crack)); power+=(work-power)*(dt?glide(dt,2.5):1); spin+=Math.min(.05,Math.max(0,t-last))*(17*power+1.4*light); last=t; if (crack>.02) spin+=(.6+Math.PI*Math.round((spin-.6)/Math.PI)-spin)*k; rotors[0].rotation.y=spin; rotors[1].rotation.y=1.25-spin; droop.value=.03-power*(.02+.34*load*load)*(1-flat)+.26*smooth(.1,.8,Math.max(crack,flat*.5)); haze.uniforms.k.value=power;
      // Stof: opgeblazen door de rotors, of meegenomen door de wind.
      const blow=power*(1-Math.min(1,up/3.4))**1.3; dust.forEach((m,i)=>{ const p=((t*(light>.5?.5:.26)+i*.381)%1+1)%1, a=i*2.4; if (light>.3) { m.position.set(-4+8.5*p,.3+2.9*rnd(i),-2.6+3.4*rnd(i+7)); m.scale.set(2.2,.09+.12*rnd(i+3),1); m.material.opacity=.32*light*Math.sin(Math.PI*p); } else { const r=1.1+(1.6+2.4*blow)*p; m.position.set(Math.cos(a)*r,.12+(.3+.9*blow)*p*p,Math.sin(a)*r*.85); m.scale.set((.6+2*p)*(.7+.6*blow),(.3+.9*p)*(.6+.9*blow),1); m.material.opacity=.8*blow*Math.sin(Math.PI*p); } m.visible=m.material.opacity>.004; });
      view.x=drift*.35; spot.material.opacity=on*(1-well)*(.16+.5*(1-Math.min(1,up/4.2))**2)*(1-.6*crack); spot.scale.setScalar(2.6+.5*up); spot.position.x=drift*.6; const sit=q=>mix(mix(LOOK[1],q,on),mix(.75,.4-u.uWell.value,smooth(0,.15,well)),smooth(0,.6,crack)*on), far=q=>mix(mix(1,q,on),1.08+3.1*well,smooth(0,.5,crack)); view.y=sit(1.05+up*.57); view.zoom=far(1.05+.2*up); view.tallY=sit(1.95+.1*up); view.tallZoom=far(1.06+.042*up); view.rise=.17*crack+.36*well; view.up=6.2*well;
      const target=sun.target.position.set(drift*.5,base+.6,0); sun.position.copy(target).addScaledVector(RAY,18);
    },
  };
}
