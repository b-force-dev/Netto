/* Een moederpoes in een zonnige boerenkeuken, met eerst precies zoveel kittens als de gok. Eén kitten krijgt een hele vis voor zichzelf.
   Na een paar honderd is de vloer vol. Dan stijgt de menigte, bij elke stap een stuk hoger: over de stoelen, de tafel, het aanrecht en de vensterbank, met moeder altijd bovenop. De camera blijft dichtbij, zodat het kittens blijven. */
import * as THREE from 'three';
import { Clay, join, orb, wire } from '../clay.js';
import { shine, bake } from '../craft.js';
import { blotTexture, matte } from '../studio.js';
import { V, clamp, rnd } from '../worlds.js';
import { glide } from './flow.js';
import { smooth } from './diorama.js';
import { grit, lens, shadows } from './optics.js';
import { tau } from './kit.js';
import { paint } from './viewpoint.js';
import { bits, slow } from '../slow.js';
import { BACK, CHAIRS, GLASS, SINK, SUN, TABLE, TOP, TUBS, farmkitchen, garden, roomPieces } from './farmkitchen.js';
import { POSES, SHELLS, TILES, album, carpet, catPieces, kitten, kittenFur, tabby } from './tabby.js';

const mix=(a,b,k)=>a+(b-a)*k, SIZE=.84, FURRY=7, FINE=20, SOLID=165, HAIRY=24, MOST=2600;
// Hoe hoog de kittens op een plek staan bij vloed L, in js en in de shader hetzelfde: zachte golven, met een kussen onder de moeder.
const swamp=(x,z,L)=>L+Math.min(1,Math.max(0,(L+.3)*.7))*(.42*Math.sin(x*.55+1.3)*Math.sin(z*.62+.7)+.16*Math.sin(x*1.3+z*.9))+Math.min(.9,.55*Math.max(0,L+.5))*Math.exp(-(x*x+z*z)/3.2);
const PILED='uniform float uLevel; float piled(vec2 p){ return uLevel+clamp((uLevel+.3)*.7,0.,1.)*(.42*sin(p.x*.55+1.3)*sin(p.y*.62+.7)+.16*sin(p.x*1.3+p.y*.9))+min(.9,.55*max(0.,uLevel+.5))*exp(-dot(p,p)/3.2); }\n';
// Van de gok (als macht van tien) naar de vloed: per verdubbeling ruim driekwart hoger, nooit een sprong; ver boven elk denkbaar aantal stopt hij onder de balken.
const level=x=>x<4.3?.7+2.75*(x-2.62):5.32+2.3*(1-Math.exp(-(x-4.3)*1.196));

/* ---------- plaatsen ---------- : elk nummer heeft een vaste plek, niemand zit door een ander heen. */
function* places() {
  const L=[], cell=new Map(), key=(x,z)=>Math.floor(x/.8)*4096+Math.floor(z/.8), body={ sit:[.24,.0],wash:[.25,.02],stand:[.20,.02],walk:[.22,-.02],loaf:[.24,.0],curl:[.32,.02],roll:[.26,-.02],play:[.22,.04],reach:[.24,-.08],peek:[.2,0] };
  const rings=(x,z,a,p,s)=>{ const [r,o]=body[p], u=Math.sin(a), v=Math.cos(a), k=p==='sit'||p==='curl'||p==='reach'||p==='wash'?[0]:[-.17,.16]; return k.map(d=>[x+u*(d+o)*s,z+v*(d+o)*s,r*s]); };
  const put=c=>{ for (const q of c) { const k=key(q[0],q[1]); cell.has(k)?cell.get(k).push(q):cell.set(k,[q]); } };
  const free=c=>c.every(([x,z,r])=>{ for (let i=-1; i<2; i++) for (let j=-1; j<2; j++) for (const [u,v,b] of cell.get(key(x+i*.8,z+j*.8))||[]) if ((x-u)**2+(z-v)**2<(r+b)**2) return false; return true; });
  const solid=(x0,z0,x1,z1)=>{ for (let x=x0; x<=x1+.01; x+=.3) for (let z=z0; z<=z1+.01; z+=.3) put([[x,z,.2]]); }, round=(x,z,r)=>solid(x-r*.8,z-r*.8,x+r*.8,z+r*.8);
  round(0,-.25,.78); solid(-.85,-.7,-.5,.45); for (const q of [TUBS.basket,TUBS.pan]) round(q[0],q[1],q[2]*1.05); round(-9.2,-2.6,.9); for (const [x,z] of CHAIRS) solid(x-.75,z-.8,x+.75,z+.8); const [tx,ty,tz,tw,td]=TABLE; for (const a of [-1,1]) for (const b of [-1,1]) round(tx+a*(tw-.35),tz+b*(td-.35),.3);
  const add=(x,z,a,p,{ y,s=SIZE,order }={})=>{ L.push({ x,z,a,p,s,y:y??.02,up:y!=null,order:order??L.length }); if (y==null) put(rings(x,z,a,p,s)); };
  // De eerste kittens dicht bij hun moeder, elk met iets anders bezig.
  add(1.02,.98,-.28,'sit',{ s:.90 }); add(-1.02,1.22,.55,'loaf'); add(.10,1.38,-.35,'play'); add(1.62,.22,-.95,'wash'); add(-1.72,.52,1.15,'stand'); add(-.42,2.02,.35,'curl'); add(.98,2.0,-.75,'roll'); add(2.12,1.28,-.55,'loaf'); add(-1.62,1.98,.75,'walk'); add(2.52,.30,-1.25,'reach'); add(.30,2.62,2.7,'sit'); add(-2.45,1.22,.4,'sit');
  const extra=[], up=(o,x,y,z,a,p,s)=>extra.push([o,x,z,a,p,y,s]), [bx,bz,br,bh]=TUBS.basket, [px,pz,pr,ph]=TUBS.pan;
  // Kijkers over de rand van de mand en de pan; dan de stoelen, de tafel, het aanrecht, de vensterbank en de balk.
  [[19,.15],[31,-.75],[57,1.0]].forEach(([o,a])=>up(o,bx+Math.sin(a)*(br-.24),bh-.33,bz+Math.cos(a)*(br-.24),a,'peek')); [[25,-.35],[44,.65]].forEach(([o,a])=>up(o,px+Math.sin(a)*(pr-.24),ph-.33,pz+Math.cos(a)*(pr-.24),a,'peek'));
  const [c1,c2]=CHAIRS; up(52,c1[0]-.05,2.13,c1[1]+.0,-.75,'sit'); up(150,c2[0]+.2,2.13,c2[1]+.15,-.6,'loaf'); up(88,-9.2,2.90,-2.6,.7,'loaf');
  const T=[]; for (let i=0; i<900&&T.length<34; i++) { const x=tx+(rnd(i*3)*2-1)*(tw-.4), z=tz+(rnd(i*5)*2-1)*(td-.4); if (Math.hypot(x-tx-.95,z-tz+.75)<.95||T.some(q=>Math.hypot(q[0]-x,q[1]-z)<.56)) continue; T.push([x,z]); } T.sort((a,b)=>b[1]-a[1]).forEach(([x,z],i)=>up(Math.round(41*1.14**i),x,ty,z,-.7+(rnd(i*7)-.5)*1.9,['sit','loaf','curl','sit','wash'][i%5]));
  const mid=(GLASS[0]+GLASS[1])/2; for (let i=0; i<17; i++) { const k=i%2?1:-1, x=mid+k*(2.3+.62*(i>>1)); if (Math.abs(x-mid)<4.8) up(Math.round(70*1.22**i),x,SINK,BACK+1.35+.35*(rnd(i)-.5),(rnd(i*3)-.5)*1.4,['sit','loaf','stand','sit','curl'][i%5]); } for (let i=0; i<7; i++) up(Math.round(64*1.5**i),-.05+[2.9,.4,4.2,1.7,3.6,1.0,2.3][i],GLASS[2],BACK+.42,[.3,-.4,.1,2.9,-.2,.5,.0][i],['sit','loaf','sit','sit','curl','sit','loaf'][i]);
  for (let i=0; i<34; i++) up(Math.round(520*1.05**i),-11.5+((i*13)%34)*.72,TOP-.85,BACK+.55,(rnd(i)-.5)*.8,['sit','loaf','loaf','curl'][i%4]);
  // De rest zoekt zelf een plekje op de vloer, steeds iets verder van de moeder.
  const kinds=['sit','loaf','walk','curl','stand','sit','play','wash','loaf','roll','sit','stand','reach','curl','walk','loaf'], C=[]; for (let i=0; i<44000; i++) { if (i%8000===7999) yield; const x=(rnd(i*3+1)*2-1)*14.5, z=mix(BACK+2.75,14.5,rnd(i*7+2)); if (x<-3.6&&z<STOVEZ) continue; C.push([Math.hypot(x*.62,(z-.6)*(z>.6?.92:1.15))*(1+.95*rnd(i*5)**1.5),x,z,i]); } yield; C.sort((a,b)=>a[0]-b[0]); yield;
  const want=MOST-extra.length; let tried=0; for (const [,x,z,i] of C) { if (L.length>=want) break; if (++tried%1500===0) yield; const p=kinds[Math.floor(16*rnd(i*11+3))], a=(rnd(i*13)-.5)*3.8-x*.08, s=SIZE*(.90+.18*rnd(i*17)); if (free(rings(x,z,a,p,s*(L.length<700?mix(1.42,1.05,L.length/700):1)))) add(x,z,a,p,{ s }); }
  extra.sort((a,b)=>a[0]-b[0]); for (const [o,x,z,a,p,y,s=SIZE] of extra) L.splice(o,0,{ x,z,a,p,y,s,up:true });
  // Waar meubels staan is de vloer leeg; komt de vloed daarboven, dan zitten er ook kittens.
  const near=new Map(), id=(x,z)=>Math.floor(x/.6)*4096+Math.floor(z/.6), clear=(x,z)=>{ for (let i=-1; i<2; i++) for (let j=-1; j<2; j++) for (const [u,v] of near.get(id(x+i*.6,z+j*.6))||[]) if ((x-u)**2+(z-v)**2<.30) return false; return true; }, mark=(x,z)=>{ const k=id(x,z); near.has(k)?near.get(k).push([x,z]):near.set(k,[[x,z]]); }; for (const q of L) if (!q.up) mark(q.x,q.z);
  yield; L.more=[]; for (let i=0; i<9000; i++) { if (i%3000===2999) yield; const x=(rnd(i*3+1)*2-1)*14, z=mix(BACK+.6,12,rnd(i*7+2)); if (Math.hypot(x,z+.2)<.95||!clear(x,z)) continue; mark(x,z); L.more.push({ x,z }); } return L;
}
const STOVEZ=-4.2;
// Een zilveren schaal met een makreel, groter dan het kitten zelf.
const feast=()=>{ const f=new Clay('#8fa3b0',.05); f.tube([[-.66,.20,0],[-.36,.21,.02],[0,.21,.03],[.36,.205,.01],[.62,.20,-.03]],[.05,.135,.165,.125,.035],{ k:.12 }).limb([.62,.20,-.03],[.80,.20,-.17],.032,.012,{ k:.03 }).limb([.62,.20,-.03],[.80,.20,.12],.032,.012,{ k:.03 }).limb([.05,.30,-.12],[.18,.27,-.24],.03,.012,{ k:.04 }).paint([0,.12,.16],[.7,.12,.12],'#f3f1ea',{ soft:.6 }).paint([0,.33,-.05],[.62,.09,.12],'#274b63',{ soft:.5,power:.9 }); for (let i=0; i<11; i++) f.paint([-.40+i*.09,.31,-.03],[.016,.09,.12],'#12222f',{ soft:.6,power:.8 });
  return join([[bake((g,{ lathe,disc,ball })=>{ shine(lathe(g,'#dfe5ea',[[0,.03],[.72,.03],[.86,.10],[.98,.12],[1.0,.14],[.86,.13],[.72,.06],[0,.055]],56),1).scale.z=.62; for (const [x,z] of [[-.30,.34],[.05,.38],[.36,.32]]) { const l=disc(g,'#f6d545',x,.10,z,.13,.035,.13,24); l.rotation.x=.25; } for (let i=0; i<16; i++) ball(g,i%2?'#5f9a45':'#7fb857',-.20+.05*rnd(i)+.12*(i%4),.10,-.40+.05*(i%5)*.6,.045); })],[f.build({ cell:.030,box:[-.82,.0,-.34,.92,.44,.30],shade:.5 }),null,{ gloss:.55 }],[orb(-.55,.235,.085,.030,.030,.014,undefined,12),'#f2efdc',{ gloss:.9 }],[orb(-.55,.235,.096,.016,.016,.008,undefined,10),'#0b0c10',{ gloss:1 }],[wire([[-.44,.30,.09],[-.41,.21,.145],[-.45,.12,.10]],.006,5,10),'#4b5f6c']]); };
// Rond gevlochten kleed.
const braid=()=>paint(1024,1024,x=>{ const tones=['#2f6f7a','#f0dfb4','#2f6f7a','#d9785c','#e9a07e','#3c8088','#2f6f7a','#f0dfb4']; x.fillStyle='#24525c'; x.fillRect(0,0,1024,1024); x.lineCap='round'; for (let k=0; k<26; k++) { const r=502-k*19.4, n=Math.max(6,Math.round(tau*r/17)), c=new THREE.Color(tones[k%8]); if (r<5) break; for (let i=0; i<n; i++) for (const s of [-1,1]) { const a=(i+(s>0?.5:0))/n*tau; x.strokeStyle='#'+c.clone().multiplyScalar(.80+.28*rnd(i*3+k*7+s)).getHexString(); x.lineWidth=8.6; x.beginPath(); x.moveTo(512+Math.cos(a-6/r)*(r+s*7),512+Math.sin(a-6/r)*(r+s*7)); x.lineTo(512+Math.cos(a+6/r)*(r-s),512+Math.sin(a+6/r)*(r-s)); x.stroke(); } } });

const once=f=>{ let v; return ()=>v??=f(); }, names=Object.keys(POSES), FINES=Object.fromEntries(names.map(n=>[n,once(()=>kitten(n))])), LOWS=Object.fromEntries(names.map(n=>[n,once(()=>kitten(n,true))])), pictures=slow(()=>album(Object.fromEntries(names.map(n=>[n,FINES[n]()])),SUN)), quilted=once(()=>carpet(pictures())), meal=once(feast), plait=once(braid), seats=slow(places), youngPieces=[...names.flatMap(n=>[FINES[n],LOWS[n]]),pictures,quilted,meal,seats];
export function kittenFlood(root,kit,item) {
  const scene=root.parent, U={ uGrit:{ value:grit() },uTime:{ value:0 },uLevel:{ value:-4 },uHill:{ value:0 },uEye:{ value:V() } }; scene.fog=null; scene.background=new THREE.Color('#cfe6ea');
  const [hemi,sun,rim]=scene.children.filter(o=>o.isLight); hemi.color.set('#e4f0fb'); hemi.groundColor.set('#c39a78'); hemi.intensity=1.75; sun.color.set('#fff0cf'); sun.intensity=3.3; rim.color.set('#cfeaff'); rim.intensity=1.1; rim.position.set(4,5,-7); scene.add(sun.target);
  scene.userData.shadows=THREE.PCFSoftShadowMap; sun.castShadow=true; sun.shadow.mapSize.set(1024,1024); sun.shadow.bias=-.0006; sun.shadow.normalBias=.03; sun.shadow.radius=3; sun.shadow.camera.near=1; sun.shadow.camera.far=80; sun.shadow.autoUpdate=false;
  // Het tapijt van kittens op de heuvel buiten komt er later bij.
  const hillside={ value:null }, count={ value:0 }, time=U.uTime;
  garden(root,U,hillside); const room=farmkitchen(root), rugMat=new THREE.MeshStandardMaterial({ map:plait(),roughness:.95 }); shadows(rugMat);
  const mat=new THREE.Mesh(new THREE.CylinderGeometry(2.62,2.66,.05,80).translate(0,-.012,.55),[new THREE.MeshStandardMaterial({ color:'#24525c' }),rugMat,rugMat]); mat.receiveShadow=true; root.add(mat);
  const nest=kit.group(root,0,.02,0), mum=tabby(nest); nest.rotation.y=.06;

  // Zonder gok zit de moeder alleen. Alles met kittens wordt daarom pas gemaakt als de keuken er staat.
  const coat=[]; nest.traverse(q=>{ if (q.isInstancedMesh) coat.push([q,q.count]); });
  let spots=[], sets=[], reach=[[-1.5,1.5,1.2,2.05]], many, loose, flood, quilt, Q, bed, dark, dish, ready=false; const DARK=1500;
  function* litter() {
  yield* bits(youngPieces); const fine={}, low={}; for (const n of names) { fine[n]=FINES[n](); low[n]=LOWS[n](); } const art=pictures(), rug=quilted(); spots=seats(); hillside.value=rug; yield;
  /* ---------- kittens ---------- : de dichtste met een echte vacht in lagen, daarna eenvoudiger, ver weg een plaatje. */
  const LIFT='max(0.,piled(spot.xz)-spot.y)', fur=kittenFur({ time,count,lift:LIFT }), old=fur.onBeforeCompile; fur.onBeforeCompile=(s,r)=>{ old.call(fur,s,r); s.uniforms.uLevel=U.uLevel; s.vertexShader=PILED+s.vertexShader; };
  const o=new THREE.Object3D(); for (const [geos,a,b,hair,far] of [[fine,0,FINE],[fine,0,FURRY,true],[low,FINE,SOLID],[low,0,FINE,false,true]]) for (const name of Object.keys(POSES)) { const own=[]; for (let i=a; i<b; i++) if (spots[i].p===name) for (let l=hair?1:0; l<(hair?SHELLS:1); l++) own.push([i,l]); if (!own.length) continue;
    const g=new THREE.BufferGeometry(); for (const k in geos[name].attributes) g.setAttribute(k,geos[name].attributes[k]); g.setIndex(geos[name].index); if (hair) g.setDrawRange(0,geos[name].userData.skin); g.setAttribute('born',new THREE.InstancedBufferAttribute(new Float32Array(own.flatMap(([i,l])=>[i,rnd(i*5+2),l/SHELLS,POSES[name].awake||0])),4));
    const m=new THREE.InstancedMesh(g,fur,own.length); own.forEach(([i],j)=>{ const q=spots[i]; o.position.set(q.x,q.y,q.z); o.rotation.set(0,q.a,0); o.scale.setScalar(q.s); o.updateMatrix(); m.setMatrixAt(j,o.matrix); }); m.castShadow=!hair; m.receiveShadow=true; m.frustumCulled=false; root.add(m); sets.push({ m,own,hair,far:geos===fine?false:far?true:null }); yield; }
  const cards=list=>{ const g=new THREE.PlaneGeometry(1.255,1.255).translate(0,.5275,0), at=new Float32Array(list.length*4), tint=new Float32Array(list.length*3); list.forEach((q,i)=>{ at.set([q.x,q.y,q.z,q.s],i*4); tint.set([q.k,q.t,q.n],i*3); }); const b=new THREE.InstancedBufferGeometry(); b.index=g.index; b.attributes.position=g.attributes.position; b.attributes.uv=g.attributes.uv; b.setAttribute('at',new THREE.InstancedBufferAttribute(at,4)); b.setAttribute('tint',new THREE.InstancedBufferAttribute(tint,3));
    const m=new THREE.Mesh(b,new THREE.ShaderMaterial({ side:2,alphaToCoverage:true,uniforms:{ ...U,map:{ value:art },count },vertexShader:PILED+`attribute vec4 at; attribute vec3 tint; uniform vec3 uEye; uniform float uTime, count; varying vec2 q; varying float k; void main(){ q=vec2((uv.x+tint.x)/${TILES.length.toFixed(1)},uv.y); k=tint.y; float up=tint.z<0.?smoothstep(.0,.25,piled(at.xz)):clamp(count-tint.z,0.,1.); vec3 p=position*at.w*up*(1.+.28*sin(up*3.1416)); p.y+=.012*sin(uTime*2.+tint.y*90.)*uv.y; vec2 f=normalize(uEye.xz-at.xz); p=vec3(p.x*f.y,p.y,-p.x*f.x)+vec3(at.x,max(at.y,piled(at.xz)-.06),at.z); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader:'varying vec2 q; varying float k; uniform sampler2D map; void main(){ vec4 c=texture2D(map,q,-.6); if (c.a<.4) discard; gl_FragColor=vec4(c.rgb*k*mix(.58,1.08,smoothstep(.06,.50,q.y)),1.);\n#include <colorspace_fragment>\n}' })); m.frustumCulled=false; root.add(m); return { show(n) { b.instanceCount=n; m.visible=n>0; } }; };
  const kin=(p,i)=>{ const L=TILES.map(([n],k)=>[n,k]).filter(([n])=>n===p).map(l=>l[1]); return L.length?L[Math.floor(L.length*rnd(i*19))]:0; }; many=cards(spots.slice(SOLID).map((q,i)=>({ ...q,k:kin(q.p,i),t:.86+.24*rnd(i*13),n:i+SOLID })));
  yield; loose=spots.more.map(({ x,z },i)=>({ x,y:-9,z,s:SIZE*(.92+.2*rnd(i*11)),k:Math.floor(TILES.length*rnd(i*5)),t:.86+.24*rnd(i*13),n:-1 })); flood=cards(loose);
  // Onder de vloed ligt een tapijt van kittens, zodat er nergens vloer doorheen schemert.
  quilt=new THREE.PlaneGeometry(32,25,64,50).rotateX(-Math.PI/2).translate(0,0,BACK+12.7); Q=quilt.attributes.position; const QU=quilt.attributes.uv; for (let i=0; i<Q.count; i++) QU.setXY(i,Q.getX(i)*.135,-Q.getZ(i)*.115); bed=new THREE.Mesh(quilt,new THREE.MeshStandardMaterial({ map:rug,roughness:.95,emissive:'#ffffff',emissiveMap:rug,emissiveIntensity:.28 })); bed.receiveShadow=true; bed.visible=false; bed.frustumCulled=false; root.add(bed);
  dark=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({ map:blotTexture(),color:'#3a1608',transparent:true,opacity:.55,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4 }),DARK); for (let i=0; i<DARK; i++) { const q=spots[i]; o.position.set(q.x,q.y+.03,q.z); o.rotation.set(0,q.a,0); o.scale.set(.62,1,.80); if (q.p==='peek') o.scale.setScalar(.001); o.updateMatrix(); dark.setMatrixAt(i,o.matrix); } dark.frustumCulled=false; dark.renderOrder=1; root.add(dark);
  dish=new THREE.Mesh(meal(),matte({ roughness:.5 })); dish.castShadow=dish.receiveShadow=true; dish.position.set(1.42,.03,1.95); dish.rotation.y=.22; root.add(dish);

  reach=[]; { let l=-1.5, r=1.5, f=1.2, h=2.05; for (const q of spots) { if (q.up&&q.p!=='peek') { reach.push([l,r,f,h]); continue; } l=Math.min(l,q.x-.35); r=Math.max(r,q.x+.35); f=Math.max(f,q.z+.35); h=Math.max(h,q.y+.8); reach.push([l,r,f,h]); } }
  seen=level0=''; ready=true;
  }
  const view=lens(scene,item,{ near:.2,far:400,room:.95,after:c=>U.uEye.value.copy(c.position) });
  let want=0, now=0, idle=true, begin=true, solo=0, seen='', frame=null, level0='';
  return { width:7,height:5,dir:[.1,.3,1],look:[0,.5,0],later:[[Infinity,litter]],
    set(n) { idle=!n; want=n?Math.log10(n):0; if (begin) now=want; },
    update(t,dt) {
      if (begin) { const halo=scene.children.find(q=>q.isSprite); if (halo) halo.visible=false; } time.value=t;
      now+=(want-now)*(begin?1:glide(dt,4.2)); if (Math.abs(want-now)<.0012) now=want; const real=idle?0:now===want?Math.round(10**now):10**now, n=Math.min(spots.length,real*(1+7*smooth(2.25,2.9,idle?0:now))), shown=Math.min(spots.length,Math.ceil(n-1e-6)), x=idle?0:now; count.value=n;
      const alone=!idle&&n<1.6?1:0; solo+=(alone-solo)*(begin?1:glide(dt,6)); if (Math.abs(alone-solo)<.004) solo=alone; if (ready) { dish.visible=solo>.01; dish.scale.setScalar(Math.max(.001,solo*.92)); }
      const crowded=real>HAIRY; for (const [q,k] of coat) q.count=crowded?Math.ceil(k*.45):k; // van ver zie je minder lagen vacht
      for (const { m,own,hair,far } of sets) { let c=0; while (!(hair&&shown>HAIRY)&&!(far!==null&&far!==crowded)&&c<own.length&&own[c][0]<shown) c++; m.count=c; m.visible=c>0; } if (ready) { many.show(Math.max(0,shown-SOLID)); dark.count=Math.min(DARK,shown); }
      const L=idle?-4:level(x), key=L.toFixed(3); U.uLevel.value=L; U.uHill.value=smooth(4.6,8.6,x); if (ready&&key!==level0) { level0=key; bed.visible=L>-1.2; if (bed.visible) { for (let i=0; i<Q.count; i++) Q.setY(i,swamp(Q.getX(i),Q.getZ(i),L)-.10); Q.needsUpdate=true; quilt.computeVertexNormals(); } dark.visible=L<-.5; sun.shadow.needsUpdate=true; } flood?.show(L>-.8?loose.length:0);
      nest.position.y=Math.max(.02,swamp(0,0,L)-.12); const swim=Math.max(.02,L+.1); room.gobo.position.y=nest.position.y-.02;

      // Kader: van portret naar de hele keuken, en bij de vloed omhoog mee.
      const e=reach[clamp(shown-1,0,reach.length-1)], slim=smooth(1.05,.70,view.wide), thin=smooth(.62,.40,view.wide), full=smooth(1.9,2.75,x), W=mix(mix(5.0,3.4,slim),2.5,thin), goal=[idle?-1.18:alone?-.95:Math.max(-W,e[0]),idle?1.18:alone?2.35:Math.min(W,e[1]),idle?.55:alone?2.35:Math.min(4.5,e[2]),idle?2.55:2.3,mix(-.20,-.05,smooth(.6,2.6,x)),mix(idle?.045:.17,mix(.26,.34,full),smooth(0,2.2,x))-.20*smooth(3.0,7.4,L)];
      frame??=goal.slice(); goal.forEach((v,i)=>{ frame[i]+=(v-frame[i])*(begin?1:glide(dt,4.4)); }); const [l,r,f,h,turn,tilt]=frame, base=nest.position.y-.02;
      view.turn=turn+.012*Math.sin(t*.16); view.tilt=tilt; view.used=0; const crowd=smooth(3,8,r-l), low=Math.max(0,L);
      for (const a of [l,r]) { view.put(a,low,f); view.put(a,low,-.3); view.put(a*.8,Math.min(h,1.2)+low,-.2); } view.put(0,Math.max(h,base+2.15),0); view.put(0,low-.06,f+.1);
      { const wide=r-l, tall=wide/Math.max(.3,view.wide), used=h*Math.cos(tilt)+(f+.5)*Math.sin(tilt), air=Math.max(0,tall-used)*mix(.60+.32*crowd,.5+.25*crowd,slim)*(1-.8*smooth(2.0,2.7,x)); view.put(0,Math.min(TOP-1.2,base+h+air/Math.cos(tilt)),0); }

      const wink=(t*.19)%1, shut=dt&&wink<.08?Math.sin(wink/.08*Math.PI):0, awe=idle?0:smooth(2.0,3.6,x), look=Math.sin(t*.36); mum.pose({ turn:mix(.10+.34*look*Math.abs(look),mix(.42,.10+.40*look,smooth(0,.5,x)),idle?0:1)*(1-.4*awe),nod:mix(.02,mix(.20,.10,smooth(.3,2,x)),idle?0:1)-.10*awe+.03*Math.sin(t*.7),roll:.05*Math.sin(t*.31)+(alone?.06:0),shut:Math.max(mix(.14,.02,awe),shut),breath:Math.sin(t*1.5) });
      const z=mix(3.6,15,smooth(3,18,r-l)), id=z.toFixed(1)+shown+solo.toFixed(2)+base.toFixed(2); if (id!==seen) { seen=id; Object.assign(sun.shadow.camera,{ left:-z,right:z,top:z*.8,bottom:-z*.8 }); sun.shadow.camera.updateProjectionMatrix(); sun.target.position.set(0,.6+base,z>6?2:.4); sun.position.copy(sun.target.position).addScaledVector(SUN,36); sun.shadow.needsUpdate=true; } begin=false;
    } };
}
// In kleine stappen klaar te zetten terwijl de speler nog typt.
kittenFlood.pieces=[...catPieces,...roomPieces,...youngPieces,plait];
