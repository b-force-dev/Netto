/* De Mona Lisa op een ezel in de werkplaats van Leonardo, zo hoog als de gok. Het schilderij staat altijd even groot in beeld; de ezel, de penselen
   en de kamer groeien en krimpen maar een beetje mee, zodat van 20 tot 700 cm alles gewoon lijkt. Klein: een postzegel met een loep ervoor.
   Groot: een steiger, door het dak, boven de heuvels, en ten slotte kijkt ze over de aardbol heen. */
import * as THREE from 'three';
import { matte } from '../studio.js';
import { V, rnd } from '../worlds.js';
import { smooth } from './diorama.js';
import { clouds, planet, shared } from './earthview.js';
import { glide } from './flow.js';
import { mood } from './growth.js';
import { AIR, RIDGE, RUBBLE, SOIL, SUN, country, far, hills, shard, workshop } from './monahills.js';
import { BACK, EDGE, FOOT, LEAN, LEDGE, TALL, WIDE, airscrew, beams, block, clip, colours, drape, drawing, easel, frame, gleam, hemp, jug, loupe, morning, ornithopter, planks, plaster, scaffold, stampPaper, strand, timber, wall } from './monaworkshop.js';
import { refit } from './narrow.js';
import { lens, shadows } from './optics.js';
import { slow } from '../slow.js';

// Leonardo da Vinci, Mona Lisa (rechtenvrij), foto C2RMF via Wikimedia Commons. Laden vóór het model, zodat de lijst nooit leeg is.
const photo=await new THREE.TextureLoader().loadAsync(new URL('../pics/mona-lisa.webp',import.meta.url).href).catch(()=>null);
if (photo) { photo.colorSpace=THREE.SRGBColorSpace; photo.anisotropy=8; }
const mix=(a,b,k)=>a+(b-a)*k, IDLE=190, ROOF=3.1, BEAM=[.40,-.50,.77], R=6371000;
const part=make=>slow(function* () { yield; return make(); });
const P=Object.fromEntries(Object.entries({ wall,timber,ornithopter,airscrew,colours,jug,easel,clip,block,loupe,frame,stampPaper,drape,hills,workshop,inside:()=>scaffold(5,.055,5.9),outside:()=>scaffold(9,.024,5.3) }).map(([k,f])=>[k,part(f)]));

// Wat achter de aardbol zit, wordt niet getekend. ball = midden en straal in beeld.
function behind(m,uBall,key) { const old=m.onBeforeCompile; m.onBeforeCompile=(s,r)=>{ old?.call(m,s,r); s.uniforms.uBall=uBall; s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWb;').replace('#include <project_vertex>','#include <project_vertex>\nvWb=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWb; uniform vec4 uBall;').replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif (uBall.w>0.) { vec3 a=cameraPosition-uBall.xyz, q=vWb-cameraPosition; float L=length(q); q/=L; float b=dot(a,q), D=b*b-dot(a,a)+uBall.w*uBall.w; if (D>0.&&b<0.&&-b-sqrt(D)<L) discard; }'); }; m.customProgramCacheKey=()=>'monabol'+key; return m; }

export function monaEasel(root,kit,item) {
  const scene=root.parent, { group,mesh,batch }=kit; mood(root,{ sky:1.15,skyColor:'#dfe2f0',groundColor:'#8c5e3a',key:4.6,keyColor:'#ffd79a',rim:1.1,rimColor:'#ffe6c8' }); scene.fog=null; const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.radius=4; sun.shadow.bias=-.0006; scene.add(sun.target,rim.target);
  const skin=matte({ roughness:.72 }); shadows(skin); const put=(p,g,x=0,y=0,z=0,cast=true)=>{ const o=mesh(p,g,skin,x,y,z); o.castShadow=cast; o.receiveShadow=true; return o; };
  /* ---------- binnen ---------- */
  const room=group(root), lit=(o,k)=>new THREE.MeshStandardMaterial({ roughness:.88,emissive:'#ffffff',emissiveIntensity:k,...o }), pl=plaster(), fl=planks(); fl.repeat.set(5,3.4);
  const back=mesh(room,P.wall(),lit({ map:pl,emissiveMap:pl },.16)); back.castShadow=back.receiveShadow=true; const ground=mesh(room,new THREE.PlaneGeometry(68,46).rotateX(-Math.PI/2),lit({ map:fl,emissiveMap:fl,roughness:.62 },.10),0,0,BACK+23); ground.receiveShadow=true; put(room,P.timber()); const view=mesh(room,new THREE.PlaneGeometry(120,60),new THREE.MeshBasicMaterial({ map:morning() }),0,18,-46); view.material.color.setScalar(1.12);
  const linen=matte({ side:THREE.DoubleSide,roughness:.85,emissive:'#7a5a30',emissiveIntensity:.35 }); shadows(linen); const flyer=group(room,6.5,7.9,-6.6), wings=mesh(flyer,P.ornithopter(),linen); wings.castShadow=true; const screw=mesh(room,P.airscrew(),linen,-7.7,2.87,BACK+2.3); screw.castShadow=true;
  const twine=new THREE.MeshStandardMaterial({ map:hemp(),roughness:.95 }); for (const [x,z] of [[-1.5,0],[1.5,0]]) mesh(flyer,strand([x*.2,.8,.4],[x,8.5,z],.035),twine);
  [[-1.9,7.6,.06],[1.3,8.3,-.05],[.1,6.0,.02]].forEach(([x,y,a],k)=>{ const m=mesh(room,new THREE.PlaneGeometry(2.6,1.95),lit({ map:drawing(k) },0),x,y,BACK+.03); m.rotation.z=a; m.receiveShadow=true; });
  const ray=mesh(room,beams(BEAM),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,vertexShader:'varying vec2 q; void main(){ q=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 q; void main(){ float k=smoothstep(1.,.15,q.x)*smoothstep(0.,.12,q.x)*smoothstep(0.,.25,q.y)*smoothstep(1.,.7,q.y); gl_FragColor=vec4(vec3(1.,.80,.50)*k*.17,1.); }' })); ray.renderOrder=6;
  const stand=group(root); put(stand,P.easel()); const grip=put(stand,P.clip()), left=group(root), right=group(root); put(left,P.colours()); put(right,P.jug());
  /* ---------- het schilderij ---------- */
  const uBall={ value:new THREE.Vector4() }, pic=group(root), art=group(pic,0,TALL/2,0), face=o=>behind(new THREE.MeshBasicMaterial(o),uBall,'doek'), picture=mesh(art,new THREE.PlaneGeometry(WIDE,TALL),face(photo?{ map:photo }:{ color:'#6b5a35' }),0,0,.004), gold=behind(new THREE.MeshStandardMaterial({ vertexColors:true,color:'#f2c566',metalness:.92,roughness:.36,envMap:gleam(),envMapIntensity:1.25 }),uBall,'goud'); shadows(gold);
  const rail=mesh(art,P.frame(),gold); rail.castShadow=rail.receiveShadow=true; const paper=mesh(art,P.stampPaper(),new THREE.MeshStandardMaterial({ color:'#fbf5e6',roughness:.8,emissive:'#fbf5e6',emissiveIntensity:.25 })); paper.castShadow=true;
  const velvet=new THREE.MeshStandardMaterial({ color:'#a3182c',roughness:.72,side:THREE.DoubleSide,emissive:'#4a0612',emissiveIntensity:.45 }); shadows(velvet); const cloth=mesh(art,P.drape(),velvet,0,TALL/2+EDGE+.05,.02); cloth.castShadow=cloth.receiveShadow=true;
  // De loep: een stukje van hetzelfde schilderij, vergroot.
  const glass=group(root); put(glass,P.loupe()); const eye=new THREE.CircleGeometry(1.0,48), ZOOM=1.55; { const q=eye.attributes.uv, p=eye.attributes.position; for (let i=0; i<q.count; i++) { const x=p.getX(i), y=p.getY(i), r=Math.hypot(x,y), k=(1-.16*r*r)/ZOOM*1.05; q.setXY(i,.475+x*k/WIDE,.735+y*k/TALL); } } const seen=mesh(glass,eye,new THREE.MeshBasicMaterial(photo?{ map:photo }:{ color:'#6b5a35' }),0,0,-.02); const shineOn=mesh(glass,new THREE.CircleGeometry(1.0,48),new THREE.ShaderMaterial({ transparent:true,depthWrite:false,vertexShader:'varying vec2 q; void main(){ q=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',fragmentShader:'varying vec2 q; void main(){ float r=length(q), a=smoothstep(.78,1.,r)*.30, h=smoothstep(.10,.0,abs(length(q-vec2(.16,-.16))-.93))*smoothstep(.2,.8,dot(normalize(q),vec2(-.7,.7)))*.75; gl_FragColor=vec4(vec3(1.,.97,.90),a+h); }' }),0,0,.02); shineOn.renderOrder=7;
  /* ---------- de steiger ---------- */
  const rig=group(root), low=put(rig,P.inside()), high=put(rig,P.outside()); const hoist=group(rig); for (const s of [-1,1]) { const b=put(hoist,P.block(),s*.85,-.42,-.02); b.scale.setScalar(.34); for (const [a,q] of [[[s*.85-s*.13,-.42,0],[s*.85-s*.13,-1.3,0]],[[s*.85+s*.13,-.42,0],[s*1.86,-1.9,.42]]]) mesh(hoist,strand(a,q,.028),twine).castShadow=true; }
  /* ---------- buiten ---------- */
  const u=shared(), out=group(root), sky=planet(out,u,{ glsl:AIR,soil:SOIL,at:[43.77,11.25] }), land=mesh(out,P.hills(),far(u,{ land:true })); land.frustumCulled=false; const farm=country(out,u), site=group(out); put(site,P.workshop()); const bits=batch(site,shard(),matte({ roughness:.8,side:THREE.DoubleSide }),RUBBLE); bits.mesh.castShadow=true;
  const yard=mesh(site,new THREE.CircleGeometry(60,48).rotateX(-Math.PI/2),new THREE.ShadowMaterial({ color:'#3a2a3c',opacity:.42,transparent:true,depthWrite:false }),0,.05,0); yard.receiveShadow=true; const mist=clouds(out,u,AIR,Array.from({ length:54 },(_,i)=>{ const a=rnd(i*3+2)*6.283, r=1300+15000*rnd(i*7+1); const z=Math.cos(a)*r-1500, f=z>-700; return [Math.sin(a)*r,f?500+400*rnd(i*5):1100+1300*rnd(i*5),z,f?600+700*rnd(i*11):900+1700*rnd(i*11),i%4]; }));
  const see=lens(scene,item,{ near:.2,far:900,room:.95 }); let aim=()=>{}, n=0, first=true, was=null, span=0, seat=V(), torn=-1; refit(scene,see,()=>aim()); const s={ l:Math.log10(IDLE),bare:0,rig:0 };
  function light(r,x,y,z,d) { if (Math.abs(r/span-1)<.02&&seat.distanceTo(sun.target.position)<r*.02) return; span=r; seat.set(x,y,z); sun.target.position.copy(seat); sun.position.copy(seat).addScaledVector(d,r*2); Object.assign(sun.shadow.camera,{ left:-r,right:r,top:r,bottom:-r,near:.02*r,far:r*4 }); sun.shadow.camera.updateProjectionMatrix(); sun.shadow.normalBias=.0022*r; }
  const DAY=V(...BEAM).normalize().negate();
  return { width:4,height:5,dir:[0,.1,1],look:[0,2.4,0],
    set(v) { n=v; },
    update(t,dt) {
      const start=first; if (first) { first=false; const halo=scene.children.find(q=>q.isSprite); if (halo) halo.visible=false; }
      const lg=Math.log10(Math.max(1,n||IDLE)), k=start?1:glide(dt,4.5); s.l+=(lg-s.l)*k; if (Math.abs(lg-s.l)<.0015) s.l=lg; const show=n?1:0; s.bare+=(show-s.bare)*(start?1:glide(dt,6)); if (Math.abs(show-s.bare)<.004) s.bare=show; const l=s.l, open=l>=ROOF, rigged=l>2.78?1:0; s.rig+=(rigged-s.rig)*(start||!n?1:glide(dt,5)); if (Math.abs(rigged-s.rig)<.01) s.rig=rigged; u.time.value=t;
      if (open!==was) { was=open; span=0; for (const o of [room,stand,left,right,glass]) o.visible=!open; out.visible=open; low.visible=!open; high.visible=open; hemi.intensity=open?1.5:1.05; hemi.color.set(open?'#dfe8ff':'#dfe2f0'); sun.intensity=open?3.6:6; rim.intensity=open?.5:1.15; see.near=open?.4:.2; see.far=open?40000:1400; uBall.value.w=0; }
      cloth.visible=s.bare<.995; cloth.scale.set(1+.1*s.bare,Math.max(.001,1-s.bare),1+.6*s.bare); const stamp=l<.5; paper.visible=stamp; rail.visible=!stamp; open?outside(l,t):inside(l,t);
    } };
  function inside(l,t) {
    // p: de kamer en de spullen, e: de ezel. Allebei veel trager dan het schilderij zelf.
    const m=126/10**l, p=m**.42, e=Math.min(1.5,m**.2), tiny=smooth(.85,.5,l), up=s.rig, lean=Math.atan(LEAN); room.scale.setScalar(p); room.position.z=-.6*p; stand.scale.setScalar(e);
    const by=LEDGE*e, edge=rail.visible?EDGE:.2, bz=e*FOOT-LEAN*by+(rail.visible?.22:.1)+.07*e; pic.position.set(0,by,bz); pic.rotation.set(-lean,0,0); pic.scale.setScalar(1); art.position.set(0,TALL/2+edge,0); const top=(TALL+2*edge)*Math.cos(lean); grip.position.set(0,(by+top)/e,FOOT-LEAN*(by+top)/e+.10);
    for (const [g,q,w,z,a] of [[left,-1,1.45,.75,.25],[right,1,1.55,.55,-.2]]) { g.scale.setScalar(p*.92); g.position.set(q*(1.62+w*p),0,z*p+.2); g.rotation.y=a; }
    glass.visible=tiny>.12; glass.scale.setScalar(Math.max(.01,tiny)); glass.position.set(-.05+4*(1-tiny),by+edge+TALL*.735-2.6*(1-tiny),bz+1.35); seen.visible=tiny>.9; screw.rotation.y=.12*t; flyer.rotation.set(.10+.02*Math.sin(t*.5),-.55+.05*Math.sin(t*.23),.10+.03*Math.sin(t*.4)); flyer.position.y=7.9+.06*Math.sin(t*.7);
    rig.visible=up>.01; if (rig.visible) { rig.position.set(0,0,bz-.35); rig.scale.set(1,Math.max(.01,up),1); hoist.position.set(0,5.84,0); }
    sun.color.set('#ffd79a'); rim.position.set(-4,6,9); light(16*p,0,0,-5*p,DAY);
    const w=mix(2.25,1.95,smooth(.6,2.6,l))*(1+.55*smooth(1.7,0,l)), h=(by+top)+mix(.35+1.1*up,.75,smooth(1.8,.3,l)); aim=()=>{ see.used=0; see.turn=-.05+.03*Math.sin(t*.11); see.tilt=.07; const thin=smooth(.75,.3,see.wide); see.put(-mix(w,1.62,thin),0,bz); see.put(mix(w,1.62,thin),0,bz); see.put(0,h,bz); see.put(0,-.35-.25*smooth(1.5,0,l),.9); }; aim();
  }
  function outside(l,t) {
    const h=10**l/100, unit=TALL/h, B=R*unit, over=smooth(8.25,9,l), drop=Math.min(2.4*over,B*1.05), a=Math.acos(1-drop/B), gone=smooth(4.8,5.3,l); u.unit.value=unit; u.origin.value.set(0,0,0); site.scale.setScalar(unit); site.visible=l<5.6; farm.visible=l<6; land.visible=l<5.9; u.cloudy.value=-.16*smooth(6.9,7.4,l)*smooth(8.3,7.9,l); mist.see(smooth(4.3,5.0,l)*smooth(6.6,6.0,l)); sky.visible=true;
    // Vanaf een kilometer of honderd zakt ze achter de aardbol langs, tot ze er net overheen kijkt.
    const z=RIDGE*unit*smooth(5,3.6,l); pic.rotation.set(0,0,-.17*over); pic.scale.setScalar(1); pic.position.set(.63*over,EDGE*(1-over)-drop,z-Math.sin(a)*B*1.12); art.position.set(0,TALL/2,0); uBall.value.set(0,-B,0,l>6.3?B:0);
    rig.visible=gone<.99; rig.position.set(0,-5.8*gone,z-.1); rig.scale.set(1,1,1); hoist.position.set(0,5.24,0);
    const wide=Math.min(WIDE*h/2+.6,8.8); if (Math.abs(wide-torn)>.02) { torn=wide; bits.update(RUBBLE,(o,i)=>{ const x=((i%28+.5)/28*2-1)*wide+.3*(rnd(i)-.5), f=i<28?1:.5; o.position.set(x,7.35+.35*rnd(i*3)*f,RIDGE+.42+.75*rnd(i*7)); o.rotation.set(-1.0*rnd(i*5)-.1,2.4*(rnd(i*11)-.5),1.1*(rnd(i*13)-.5)); o.scale.setScalar(.8+.8*rnd(i*17)); return ['#b4532f','#d98a57','#8f4327','#7a4c28'][i%4]; }); }
    sun.color.set('#ffdca6'); rim.position.set(6,4,6); light(Math.max(3.2,Math.min(14,16*unit)),0,1.8,0,SUN);
    const far=smooth(8,9,l), side=mix(1.75,Math.max(1.75,Math.min(3,B*1.0)),far); aim=()=>{ see.used=0; see.turn=-.05+.02*Math.sin(t*.11); see.tilt=mix(mix(.10,.16,smooth(4,6.5,l)),.10,far); const thin=smooth(.75,.3,see.wide), q=mix(side,1.6,thin*(1-.4*far)); see.put(-q,mix(-.25,-B*1.2,far),0); see.put(q,mix(-.25,-B*1.2,far),0); see.put(0,mix(TALL+mix(1.65,.85,gone),pic.position.y+TALL+.35,over),mix(0,pic.position.z,over)); }; aim();
  }
}
monaEasel.pieces=Object.values(P);
