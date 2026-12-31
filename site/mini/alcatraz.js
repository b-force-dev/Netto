/* Alcatraz op een mistige avond. Elk verlicht raam is één gevangene, geteld tot in de duizenden. De gevangenis bouwt steeds een stukje bij,
   van een blok op de rots tot het hele eiland één toren is. */
import * as THREE from 'three';
import { V, rnd, clamp } from '../worlds.js';
import { noise } from '../clay.js';
import { bake, shine } from '../craft.js';
import { matte } from '../studio.js';
import { tau } from './kit.js';
import { mood } from './growth.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { lens, mix } from './lens.js';
import { evening, misty, sky, water, mist, hills, bridge, GLSL } from './bay.js';

const STOREY=3.3, STEP=2.15, MOST=15500, EXACT=9000;
/* Blokken: midden x en z, vloer, lengte, diepte, bouwlagen, en hoe snel er verdiepingen bijkomen (0 = begint later). */
const BLOCKS=[
  { x:-8,z:-10,y:27,L:78,D:27,base:5,speed:1.5,late:0 },
  { x:47,z:-13,y:24.5,L:30,D:20,base:4,speed:1.15,late:.5 },
  { x:-66,z:15,y:11,L:46,D:15,base:4,speed:.9,late:3 },
  { x:76,z:8,y:12,L:44,D:15,base:3,speed:.95,late:4 },
  { x:-64,z:-12,y:18,L:32,D:22,base:0,speed:1.3,late:6 },
  { x:-18,z:17,y:17,L:40,D:13,base:0,speed:.62,late:9 },
  { x:24,z:20,y:16,L:32,D:13,base:0,speed:.7,late:11 },
  { x:84,z:-14,y:12,L:34,D:18,base:0,speed:1.15,late:13 },
  { x:4,z:33,y:9,L:62,D:10,base:0,speed:.34,late:19 },
];
const sizeOf=(b,f)=>{ const t=Math.floor(Math.max(0,f-b.base)/11), k=Math.max(.62,1-.065*t); return [b.L*k,b.D*Math.max(.6,k)]; };
let plan;
function design() {
  if (plan) return plan;
  // Alle verdiepingen op bouwvolgorde, met hun ramen aan de twee kanten die je ziet.
  const floors=[]; BLOCKS.forEach((b,i)=>{ for (let f=0; f<320; f++) floors.push({ b,i,f,when:f<b.base?0:b.late+(f-b.base+1)/b.speed }); }); floors.sort((a,b)=>a.when-b.when||a.i-b.i||a.f-b.f);
  const at=[], used=[]; let first=0;
  for (const q of floors) { if (at.length>=MOST) break; const [L,D]=sizeOf(q.b,q.f), y=q.b.y+STOREY*(q.f+.56), n=Math.floor((L-2)/STEP), m=Math.floor((D-2)/STEP); q.from=at.length;
    for (let k=0; k<n; k++) { if (q.i===0&&q.f===2&&k===9) first=at.length; at.push([q.b.x+(k-(n-1)/2)*STEP,y,q.b.z+D/2+.06,0]); }
    for (let k=0; k<m; k++) at.push([q.b.x+L/2+.06,y,q.b.z+(k-(m-1)/2)*STEP,1]); q.to=at.length; used.push(q); }
  // Volgorde waarin de lampen aangaan: willekeurig, maar altijd in een raam dat er bij die gok al is.
  const start=used.filter(q=>q.f<q.b.base).reduce((n,q)=>Math.max(n,q.to),0), room=n=>Math.min(at.length,Math.ceil(Math.cbrt(start**3+(1.02*n)**3))), rank=new Float32Array(at.length).fill(1e9), pool=[]; let have=0;
  for (let n=0; n<at.length; n++) { while (have<room(n)) pool.push(have++); if (!pool.length) { if (have>=at.length) break; pool.push(have++); } const p=n?Math.floor(rnd(n*1.618+.5)*pool.length):pool.indexOf(first), s=pool[p]; pool[p]=pool.at(-1); pool.pop(); rank[s]=n; }
  return plan={ floors:used,at,rank,room,first:at[first] };
}

/* ---------- de rots ---------- */
const groundAt=(x,z)=>{ const a=Math.atan2(x/118,z/50), d=Math.hypot(x/118,z/50)/(1+.10*(noise(Math.sin(a)*2+4,1,Math.cos(a)*2)-.5)+.05*(noise(Math.sin(a)*7,5,Math.cos(a)*7)-.5)); return d; };
function rock() {
  const R=64, N=230, p=[], c=[], idx=[], a=new THREE.Color(), b=new THREE.Color();
  for (let r=0; r<=R; r++) for (let j=0; j<N; j++) {
    const w=j/N*tau, q=(r/R)**.82*1.08, sx=Math.sin(w), sz=Math.cos(w), wob=1+.12*(noise(sx*2+4,1,sz*2)-.5)+.07*(noise(sx*7,5,sz*7)-.5), x=sx*q*wob*118, z=sz*q*wob*50;
    // Klif, een lager terras en daarboven het plateau.
    const crag=noise(x*.09,2,z*.09), fine=noise(x*.3,7,z*.3), low=11.5*smooth(1.0,.90+.05*crag,q), high=mix(0,1,smooth(.70+.07*(crag-.5),.56,Math.hypot((x+4)/110,(z+9)/42)))*15.2;
    let y=-3+3*smooth(1.08,1.0,q)+low+high; const slope=smooth(1.03,.98,q)*smooth(.86,.92,q)+smooth(.0,.35,high/15.2)*smooth(1,.65,high/15.2); y+=(crag-.5)*5*slope+(fine-.5)*2.4*Math.min(1,slope+.12); 
    p.push(x+(fine-.5)*3*slope,y,z+(crag-.5)*4*slope); const green=(1-Math.min(1,slope*1.2))*smooth(.35,.6,noise(x*.06+3,4,z*.08));
    a.set('#8d8073').lerp(b.set('#5a5360'),clamp(1.35*Math.abs(Math.sin(y*1.05+crag*5))*slope+.2*fine)); a.lerp(b.set('#5e7050'),green*.85); a.lerp(b.set('#e6ddd2'),.4*smooth(.62,.8,fine)*slope*smooth(9,2,y)); a.lerp(b.set('#2f3040'),smooth(2.2,.2,y)*.85); c.push(a.r,a.g,a.b);
    if (r<R) { const e=r*N+j, f=r*N+(j+1)%N; idx.push(e,e+N,f,f,e+N,f+N); }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Vaste gebouwen op het eiland: vuurtoren, watertoren, wachttoren, steiger, muren en trappen.
const LAMP=[35,27,9];
const works=()=>bake((g,k)=>{
  const { box,disc,rod,ring,ball }=k, WALL='#b9ad9c', CAP='#8f8580', IRON='#4a4b58', [lx,ly,lz]=LAMP;
  // Vuurtoren.
  box(g,WALL,lx,ly+1.2,lz,9,4,7,.2); box(g,CAP,lx,ly+3.4,lz,9.8,.5,7.8,.1); disc(g,'#d9cfbe',lx,ly+13,lz,2.5,24,1.75,8); for (const y of [6,12,18]) shine(box(g,'#20263c',lx,ly+y,lz+2.15,.7,1.5,.5),.8); disc(g,CAP,lx,ly+25.2,lz,2.9,.6,2.9,20); ring(g,IRON,lx,ly+26.5,lz,2.7,.07).rotation.x=Math.PI/2; for (let i=0; i<12; i++) { const a=i/12*tau; rod(g,IRON,[lx+Math.sin(a)*2.7,ly+25.4,lz+Math.cos(a)*2.7],[lx+Math.sin(a)*2.7,ly+26.5,lz+Math.cos(a)*2.7],.05); if (i%2) rod(g,IRON,[lx+Math.sin(a)*1.45,ly+25.4,lz+Math.cos(a)*1.45],[lx+Math.sin(a)*1.45,ly+28.3,lz+Math.cos(a)*1.45],.07); } disc(g,IRON,lx,ly+28.9,lz,1.75,1.2,.2,16); ball(g,IRON,lx,ly+29.7,lz,.35);
  // Watertoren op poten.
  const [wx,wy,wz]=[-88,12,-6]; for (let i=0; i<6; i++) { const a=i/6*tau, b=a+tau/6, P=(a,y)=>[wx+Math.sin(a)*(5-.09*y),wy+y,wz+Math.cos(a)*(5-.09*y)]; rod(g,IRON,P(a,-3),P(a,19),.28); for (const y of [0,6.5,13]) { rod(g,IRON,P(a,y),P(b,y+6),.09); rod(g,IRON,P(b,y),P(a,y+6),.09); rod(g,IRON,P(a,y+6),P(b,y+6),.12); } } disc(g,'#a9a39c',wx,wy+23.5,wz,5.1,9,5.1,26); disc(g,'#7f7b7c',wx,wy+29.2,wz,5.5,2.4,.4,26); disc(g,'#7f7b7c',wx,wy+18.4,wz,1.0,1.4,5.0,26); rod(g,IRON,[wx,wy-3,wz],[wx,wy+18,wz],.5); for (const y of [20.4,23.5,26.6]) ring(g,'#7f7b7c',wx,wy+y,wz,5.13,.09).rotation.x=Math.PI/2;
  // Wachttoren bij de steiger.
  const [tx,ty,tz]=[-28,2,44]; for (const s of [-1,1]) for (const q of [-1,1]) rod(g,IRON,[tx+s*2.1,ty-4,tz+q*2.1],[tx+s*1.4,ty+13,tz+q*1.4],.2); for (const y of [1,5,9]) for (const s of [-1,1]) { rod(g,IRON,[tx-2,ty+y,tz+s*1.9],[tx+2,ty+y+4,tz+s*1.6],.09); rod(g,IRON,[tx+2,ty+y,tz+s*1.9],[tx-2,ty+y+4,tz+s*1.6],.09); } box(g,CAP,tx,ty+13.2,tz,5,.3,5,.05); shine(box(g,'#26304c',tx,ty+14.9,tz,2.9,1.6,2.9),.9); box(g,WALL,tx,ty+13.9,tz,3.1,1.0,3.1); box(g,CAP,tx,ty+15.9,tz,3.9,.35,3.9,.06); for (const s of [-1,1]) for (const y of [.55,1.1]) { rod(g,IRON,[tx-2.4,ty+13.2+y,tz+s*2.4],[tx+2.4,ty+13.2+y,tz+s*2.4],.05); rod(g,IRON,[tx+s*2.4,ty+13.2+y,tz-2.4],[tx+s*2.4,ty+13.2+y,tz+2.4],.05); }
  // Steiger met palen en een loods.
  box(g,'#6e6467',-58,2.1,51,44,.7,9,.05); for (let i=0; i<10; i++) for (const z of [47.5,54.8]) disc(g,'#4a4450',-78+i*4.5,0,z,.35,6,.35,8); box(g,WALL,-67,5,49.5,13,5,6,.1); box(g,CAP,-67,7.8,49.5,14,.5,7,.08); for (let i=0; i<4; i++) shine(box(g,'#20263c',-71.5+i*3,5.2,52.55,1.4,1.9,.1),.8);
  // Weg omhoog met keermuren.
  const wall=(a,b,h)=>{ const l=Math.hypot(b[0]-a[0],b[2]-a[2]), n=Math.ceil(l/5), t=Math.atan2(b[2]-a[2],b[0]-a[0]), up=Math.atan2(b[1]-a[1],l), e=Math.hypot(l,b[1]-a[1]); for (const [w,H,D,c,Y] of [[e,h,.7,'#8f8580',0],[e+.3,.4,1.2,'#aca194',h/2]]) { const m=box(g,c,(a[0]+b[0])/2,(a[1]+b[1])/2+Y,(a[2]+b[2])/2,w,H,D); m.rotation.order='YZX'; m.rotation.set(0,-t,up); } for (let i=0; i<=n; i++) { const q=i/n, m=box(g,'#9c9188',a[0]+(b[0]-a[0])*q,a[1]+(b[1]-a[1])*q,a[2]+(b[2]-a[2])*q,.7,h+.6,1.3); m.rotation.y=-t; } }; wall([-38,7,43],[24,10.5,40],6); wall([26,13.5,31],[-40,19.5,24],7); wall([40,12,34],[98,11.5,18],5);
  // Heg en agaves langs het plateau.
  for (let i=0; i<80; i++) { const x=-104+208*rnd(i+3), z=(rnd(i+60)-.2)*50, d=groundAt(x,z); if (d>.86||z<8) continue; if (z<14&&x>-52&&x<-10) continue; const Y=Math.hypot((x+4)/110,(z+9)/42)<.6?26.4:11.4, G=new THREE.SphereGeometry(1,14,10), Q=G.attributes.position; for (let j=0; j<Q.count; j++) { const v=V(Q.getX(j),Q.getY(j),Q.getZ(j)), w=.72+.75*noise(v.x*2.6+i,v.y*2.6,v.z*2.6); Q.setXYZ(j,v.x*w,v.y*w,v.z*w); } G.computeVertexNormals(); k.mesh(g,G,['#46583f','#5a6b48','#3b4a3c'][i%3],x,Y,z).scale.set(1.5+1.7*rnd(i),1.2+1.0*rnd(i+9),1.4+1.2*rnd(i+4)); }
});

export function alcatraz(root) {
  const scene=root.parent, u=evening(), P=design();
  sky(root,u);
  mood(root,{ sky:1.15,skyColor:'#8296dc',groundColor:'#3f4168',key:1.75,keyColor:'#b9c6f6',rim:2.6,rimColor:'#ff9a72' });
  const [,moon,rim]=scene.children.filter(o=>o.isLight), S=moon.shadow.camera; rim.position.set(-60,24,-52);
  moon.castShadow=true; moon.shadow.mapSize.set(1024,1024); moon.shadow.bias=-.0008; moon.shadow.normalBias=.5; Object.assign(S,{ left:-135,right:135,top:120,bottom:-120,near:20,far:600 }); S.updateProjectionMatrix(); scene.add(moon.target); moon.position.set(150,210,170); moon.target.position.set(0,20,0);
  hills(root,u); bridge(root,u); const sea=water(root,u);
  const LIT=`{ vec3 d=vWorld-heart; outgoingLight+=diffuseColor.rgb*hex(255.,170.,84.)*glow*1.6*exp(-dot(d,d)/2600.); }`;
  const land=new THREE.Mesh(rock(),misty(new THREE.MeshLambertMaterial({ vertexColors:true }),u,{ light:LIT,colour:`{ float n=texture2D(tex,vec2(vWorld.x+vWorld.z*.6,vWorld.y*1.7)/19.).r, f=texture2D(tex,vec2(vWorld.x+vWorld.z*.6,vWorld.y*1.4+vWorld.z*.4)/4.7).b; diffuseColor.rgb*=.50+.62*n+.42*f; }` })), fixed=new THREE.Mesh(works(),misty(matte(),u,{ light:LIT })); for (const m of [land,fixed]) { m.castShadow=m.receiveShadow=true; root.add(m); }

  // Muren: één doos per stuk toren. Beton met strepen, vocht en een rand per verdieping.
  const TIERS=340, unit=new THREE.BoxGeometry(1,1,1).translate(0,.5,0), walls=new THREE.InstancedMesh(unit,misty(new THREE.MeshLambertMaterial({ color:'#ffffff' }),u,{ light:LIT,colour:`{ vec2 q=abs(vFace.x)>.5?vWorld.zy:vWorld.xy; float n=texture2D(tex,q/vec2(47.,31.)).r, s=texture2D(tex,vec2(q.x/7.,q.y/90.)).r, f=texture2D(tex,q/5.).b;
    vec3 c=mix(hex(150.,136.,124.),hex(206.,190.,166.),.35*n+.65*s); c*=.88+.2*f; float y=fract((vWorld.y-.12)/${STOREY.toFixed(1)}); c*=1.-.0*y; if (vFace.y>.5) c=hex(92.,86.,96.)*(.85+.3*n); diffuseColor.rgb=c; }` }),TIERS); walls.castShadow=walls.receiveShadow=true;
  const caps=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),misty(new THREE.MeshLambertMaterial({ color:'#a4988c' }),u,{ light:LIT }),TIERS*2), booth=new THREE.InstancedMesh(bake((g,k)=>{ k.box(g,'#b9ad9c',0,.9,0,3,1.8,3); shine(k.box(g,'#2a3350',0,2.4,0,2.7,1.3,2.7),.9); for (const s of [-1,1]) for (const q of [-1,1]) k.box(g,'#b9ad9c',s*1.35,2.4,q*1.35,.25,1.4,.25); k.lathe(g,'#6c5a62',[[2.5,3.0],[2.2,3.25],[0,4.7]],4).rotation.y=Math.PI/4; }),fixed.material,BLOCKS.length*4);
  for (const m of [walls,caps,booth]) { m.count=0; m.frustumCulled=false; root.add(m); }

  /* Ramen. rank < lit is een lamp die brandt; de rest is donker glas. */
  const lit={ value:0 }, fresh={ value:1 }, quad=(w,h)=>{ const g=new THREE.InstancedBufferGeometry(), q=new THREE.PlaneGeometry(w,h); g.index=q.index; g.setAttribute('position',q.attributes.position); g.setAttribute('uv',q.attributes.uv); return g; };
  const spot=new THREE.InstancedBufferAttribute(new Float32Array(P.at.flat()),4), rank=new THREE.InstancedBufferAttribute(P.rank,1);
  const panes=quad(1.3,2.1), halos=quad(9,9); for (const g of [panes,halos]) { g.setAttribute('spot',spot); g.setAttribute('rank',rank); g.instanceCount=0; }
  const VERT=push=>`attribute vec4 spot; attribute float rank; uniform float lit,big; varying vec2 vUv; varying float on,s; varying vec3 vWorld; void main(){ vUv=uv; on=step(rank,lit-.5); s=fract(sin(spot.x*12.9+spot.y*78.2+spot.z*37.7)*43758.5); vec3 p=position; ${push} if (spot.w>.5) p=vec3(p.z,p.y,-p.x); vec4 w=modelMatrix*vec4(p+spot.xyz,1.); vWorld=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
  const glass=new THREE.Mesh(panes,new THREE.ShaderMaterial({ uniforms:{ ...u,lit,big:{ value:1 } },vertexShader:VERT(''),fragmentShader:`varying vec2 vUv; varying float on,s; varying vec3 vWorld; ${GLSL}
    void main(){ vec2 q=vUv; float px=fwidth(q.x)*3., bar=1.-.85*(1.-smoothstep(.055,.055+px,abs(fract(q.x*4.+.5)-.5)))*clamp(1.6-px*4.,0.,1.); bar*=1.-.6*(1.-smoothstep(.02,.02+px*.5,abs(q.y-.62)))*clamp(1.6-px*4.,0.,1.);
      vec3 dark=mix(hex(18.,22.,42.),hex(66.,70.,112.),q.y*.6+.25*s); vec3 warm=mix(hex(255.,150.,58.),hex(255.,214.,130.),s)*(1.0+.65*exp(-length((q-vec2(.5,.66))*vec2(1.6,2.2))*2.2));
      vec3 c=mix(dark*bar,warm*bar,on); vec2 e=min(q,1.-q)*vec2(1.3,2.1); float frame=smoothstep(.05,.09,min(e.x,e.y)); c=mix(hex(96.,88.,92.),c,mix(1.,frame,clamp(1.6-px*4.,0.,1.)));
      gl_FragColor=vec4(mix(veil(c,vWorld,1.),c,on*.75),1.);
      #include <colorspace_fragment>
    }` })); glass.frustumCulled=false; root.add(glass);
  const shineU={ value:.5 }, big={ value:1 }, aura=new THREE.Mesh(halos,new THREE.ShaderMaterial({ uniforms:{ ...u,lit,big,power:shineU },transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexShader:VERT('p.xy*=big*on; p.z+=.25;'),fragmentShader:`varying vec2 vUv; varying float on,s; uniform float power; ${GLSL} void main(){ float d=max(0.,1.-length(vUv-.5)*2.); gl_FragColor=vec4(hex(255.,158.,70.)*d*d*d*power*on,1.);
      #include <colorspace_fragment>
    }` })); aura.frustumCulled=false; aura.renderOrder=6; root.add(aura);

  // Bij een heel kleine gok hangt er een touw van lakens uit het raam. Beneden ligt een roeibootje.
  const [fx,fy,fz]=P.first, rope=new THREE.Mesh(bake((g,k)=>{ const C=['#f4ede0','#dfe6f2','#efdcc0']; let y=-1; for (let i=0; i<6; i++) { const x=Math.sin(i*1.3)*.2, X=Math.sin(i*1.3+1.3)*.2, b=k.rod(g,C[i%3],[x,y,.35],[X,y-1.15,.35],.13); b.scale.z=.07; k.ball(g,C[i%3],X,y-1.15,.35,.24,.15,.2); for (const e of [-1,1]) { const c=k.plate(g,C[(i+1)%3],[[0,0],[.34*e,-.16],[.26*e,-.36]],.04,0); c.position.set(X,y-1.15,.4); } y-=1.15; } k.rod(g,C[0],[0,-1,.35],[0,-.7,-.1],.15); }),misty(matte({ emissive:'#6b5140',emissiveIntensity:.6 }),u)); rope.position.set(fx,fy,fz); root.add(rope);
  const boat=new THREE.Mesh(bake((g,k)=>{ const hull=k.ball(g,'#8b5a3a',0,.35,0,2.6,.75,1.0); k.box(g,'#3a2a26',0,.72,0,3.9,.12,1.35,.06); for (const x of [-.8,.7]) k.box(g,'#c79a66',x,.86,0,.4,.1,1.7,.03); for (const s of [-1,1]) k.rod(g,'#d9b78a',[-.2,.95,s*.3],[1.2,.55,s*2.3],.06); }),fixed.material); boat.position.set(-30,-.1,62); boat.rotation.y=.35; root.add(boat);

  // Lichtbundel van de vuurtoren.
  const beam=new THREE.Mesh(new THREE.PlaneGeometry(1,1).translate(.5,0,0),new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 q; varying vec3 w; void main(){ q=vec2(position.x,position.y*2.); vec3 p=vec3(position.x*260.,position.y*(1.6+position.x*34.),0.); w=(modelMatrix*vec4(p,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }',
    fragmentShader:`varying vec2 q; varying vec3 w; ${GLSL} void main(){ float k=texture2D(tex,w.xy/90.+time*.004).r, a=pow(max(0.,1.-q.y*q.y),2.)*pow(1.-q.x,1.6)*(.45+.8*k); gl_FragColor=vec4(hex(255.,226.,176.)*a*.30,1.);
      #include <colorspace_fragment>
    }` })); beam.position.set(LAMP[0],LAMP[1]+27,LAMP[2]); beam.frustumCulled=false; beam.renderOrder=9; root.add(beam);
  const star=new THREE.Mesh(new THREE.SphereGeometry(1.25,14,10),new THREE.MeshBasicMaterial({ color:'#fff3d0' })); star.position.copy(beam.position); root.add(star);
  const back=mist(root,u,[[-260,0,-420,900,90,1.72],[300,0,-520,1000,110,2.66],[-520,0,-1300,1500,95,3.7],[420,0,-1500,1700,110,4.72],[-60,-2,-95,420,46,5.62]]), front=mist(root,u,[[-120,-3,72,240,26,6.42],[130,-3,66,260,28,7.45]]);
  sea.glass.hide.push(back,front,beam);

  const disc=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({ uniforms:u,transparent:true,depthWrite:false,vertexShader:'varying vec2 q; void main(){ q=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:`varying vec2 q; ${GLSL} void main(){ float d=length(q)*3.2, a=smoothstep(1.,.97,d), n=texture2D(tex,q*.42+.2).r*.7+texture2D(tex,q*1.1+.6).r*.3; vec3 c=mix(hex(196.,186.,190.),hex(255.,244.,222.),smoothstep(.36,.60,n)); float h=.42*exp(-max(0.,d-1.)*2.1)*smoothstep(3.2,2.,d); gl_FragColor=vec4(mix(hex(214.,206.,232.),c,a),max(a,h));
      #include <colorspace_fragment>
    }` })); disc.renderOrder=4; disc.frustumCulled=false; root.add(disc);

  const s={ l:0,on:0,near:0,rope:0 }, o=new THREE.Object3D(); let n=0, first=true, seen='', top=45, wide=98, dirty=true;
  // Zoveel ramen bestaan er bij deze gok; de muren lopen steeds iets voor op de ramen.
  function build(count) {
    let i=0, j=0; const high=BLOCKS.map(()=>0), last=BLOCKS.map(()=>-1);
    for (const f of P.floors) { if (f.from>count) break; const k=clamp((count-f.from)/Math.max(1,(f.to-f.from)*.18)); high[f.i]=f.f+k; last[f.i]=f.f; }
    top=0; let b=0;
    BLOCKS.forEach((q,e)=>{ if (high[e]<=0) return; let f=0;
      while (f<high[e]) { const [L,D]=sizeOf(q,f); let g=f; while (g<high[e]&&sizeOf(q,g)[0]===L) g++; const y0=q.y+f*STOREY-(f?0:9), y1=q.y+Math.min(g,high[e])*STOREY+.25; if (i<TIERS) { o.rotation.set(0,0,0); o.position.set(q.x,y0,q.z); o.scale.set(L,y1-y0,D); o.updateMatrix(); walls.setMatrixAt(i++,o.matrix); }
        o.position.set(q.x,y1+.1,q.z); o.scale.set(L+1,.75,D+1); o.updateMatrix(); if (j<TIERS*2) caps.setMatrixAt(j++,o.matrix); f=g; }
      const [L,D]=sizeOf(q,Math.max(0,high[e]-1e-3)), y=q.y+high[e]*STOREY+.6; top=Math.max(top,y+4);
      for (const s of [-1,1]) for (const r of [-1,1]) { o.position.set(q.x+s*(L/2-1.7),y,q.z+r*(D/2-1.7)); o.scale.setScalar(1); o.updateMatrix(); booth.setMatrixAt(b++,o.matrix); } });
    walls.count=i; caps.count=j; booth.count=b; for (const m of [walls,caps,booth]) m.instanceMatrix.needsUpdate=true;
  }
  const shown=v=>v<=EXACT?v:EXACT+(P.at.length-EXACT-700)*(1-Math.exp(-Math.log10(v/EXACT)*.85))/(1-Math.exp(-5.05*.85));
  lens(scene,{ near:4,far:9000,
    fit:h=>{ const c=s.near, W=mix(112,76,h), tall=Math.max(58,top+6), pts=[[-W,0,30],[W,0,26],[-W*.8,14,50],[0,-9,62],[-20,tall,0],[30,tall,0]], one=[[fx-19,fy+9,0],[fx+mix(27,17,h),fy+9,0],[fx-19,fy-11,2],[fx+mix(27,17,h),fy-11,2],[fx,fy-12,3],[fx,fy+mix(17,19,h),0]];
      return { dir:[.30,mix(.105,.085,c)+.04*smooth(100,400,top),1],pts:pts.map((p,i)=>p.map((v,k)=>mix(v,one[i][k],c))),room:1.03 }; },
    after:(c,X,Y)=>{ const d=6000; disc.position.set(X*d*.50,Y*d*.60,-d).applyMatrix4(c.matrixWorld); disc.quaternion.copy(c.quaternion); disc.scale.setScalar(Math.min(X,Y)*d*.72); disc.updateMatrixWorld(); } });
  const calls=scene.onBeforeRender; scene.onBeforeRender=(r,sc,c)=>{ if (sea.glass.busy) return; calls(r,sc,c); const auto=r.shadowMap.autoUpdate; r.shadowMap.autoUpdate=false; r.shadowMap.needsUpdate=dirty; sea.glass.uniforms.seen.value=1; sea.glass.draw(r,sc,c); r.shadowMap.autoUpdate=auto; dirty=false; };

  return { width:220,height:120,dir:[.3,.1,1],look:[0,25,0],
    set(v) { n=v; },
    update(t,dt) {
      if (first) { first=false; const pool=scene.children.find(m=>m.isSprite); if (pool) pool.visible=false; }
      const want=n?Math.log10(n+1):0, k=glide(dt,5), go=(key,to,f=k)=>{ s[key]+=(to-s[key])*f; if (Math.abs(to-s[key])<.0008) s[key]=to; };
      go('l',want,glide(dt,7)); const l=s.l, exact=l===want; go('near',n?1-smooth(.3,1.75,want):0,glide(dt,3)); go('rope',n>0&&n<=3?1:0);
      const v=exact?n:Math.max(n?1:0,Math.round(10**l-1)), on=Math.round(shown(v)), count=P.room(on);
      lit.value=on; panes.instanceCount=count; const key=[count,on].join(); if (key!==seen) { seen=key; build(count); dirty=true; }
      // Losse lampen gloeien stuk voor stuk; bij heel veel lampen neemt één grote gloed het over.
      halos.instanceCount=on&&on<2600?count:0; aura.visible=halos.instanceCount>0; shineU.value=mix(.85,.12,smooth(.3,3.2,l)); big.value=mix(1.25,.6,smooth(.3,2.4,l));
      u.glow.value=.55*smooth(1.2,4.6,l); u.clear.value=170+Math.max(0,top-70)*4.5; u.heart.value.set(0,mix(32,top*.4,smooth(60,300,top)),12);
      rope.visible=s.rope>.01; rope.scale.set(1,Math.max(.01,s.rope),1); boat.position.y=-.1+.12*Math.sin(t*1.1); boat.rotation.z=.03*Math.sin(t*.9);
      u.time.value=t; const a=t*.34+2.55; beam.rotation.y=a; beam.visible=top<118; beam.scale.x=Math.max(.01,1-smooth(66,116,top));
    } };
}
